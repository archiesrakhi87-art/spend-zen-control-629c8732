/** Server-only notification evaluator: builds in-app notifications and sends matching emails. */

import {
  DEFAULT_PRICE_INCREASE_PCT,
  DEFAULT_RENEWAL_DAYS_BEFORE,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_TYPES,
  PRICE_CHANGE_LOOKBACK_DAYS,
  THRESHOLD_TYPES,
  type NotificationChannel,
  type NotificationType,
} from "./notifications";
import { formatMoney } from "./format";
import { resolveEmails } from "./members.server";

const RENEWAL_HORIZON_DAYS = 30;

type PrefKey = `${string}:${string}:${NotificationChannel}:${string}`;

type PrefRow = {
  user_id: string;
  account_id: string;
  channel: string;
  threshold_type: string;
  threshold_value: number;
  enabled: boolean;
};

type PendingNotification = {
  account_id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  subscription_id: string;
  event_date: string;
};

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function daysBetween(fromIso: string, toIso: string) {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / 86400000);
}

/** Reads a member's threshold + channel state, falling back to sensible defaults. */
function prefLookup(prefs: PrefRow[]) {
  const map = new Map<PrefKey, PrefRow>();
  for (const p of prefs) {
    map.set(`${p.account_id}:${p.user_id}:${p.channel as NotificationChannel}:${p.threshold_type}`, p);
  }
  return {
    threshold(accountId: string, userId: string, thresholdType: string, fallback: number) {
      const row =
        map.get(`${accountId}:${userId}:${NOTIFICATION_CHANNELS.email}:${thresholdType}`) ??
        map.get(`${accountId}:${userId}:${NOTIFICATION_CHANNELS.inApp}:${thresholdType}`);
      return row ? Number(row.threshold_value) : fallback;
    },
    channelEnabled(accountId: string, userId: string, channel: NotificationChannel, thresholdType: string) {
      const row = map.get(`${accountId}:${userId}:${channel}:${thresholdType}`);
      // No row yet means the member has not opted out — in-app defaults on, email defaults on too.
      return row ? row.enabled : true;
    },
  };
}

/** Sends an email for a notification, silently skipping when email templates are not set up yet. */
async function sendNotificationEmail(to: string, notification: { id: string; type: NotificationType; title: string; body: string }) {
  try {
    const mod: any = await import("@/lib/email-templates/send-email").catch(() => null);
    if (!mod?.sendTemplateEmail) return { sent: false, reason: "email_not_configured" as const };
    const template =
      notification.type === NOTIFICATION_TYPES.renewalReminder ? "renewal-reminder" : "price-increase";
    return await mod.sendTemplateEmail(template, to, {
      templateData: { title: notification.title, body: notification.body },
      idempotencyKey: `${template}-${notification.id}`,
    });
  } catch (err) {
    console.error("Notification email failed:", err);
    return { sent: false, reason: "error" as const };
  }
}

/**
 * Evaluates renewal reminders and price increases for every workspace member,
 * inserts deduped in-app notifications, and emails the newly created ones.
 */
export async function runNotificationSweep() {
  const db = await admin();
  const today = isoDate(new Date());
  const horizon = isoDate(new Date(Date.now() + RENEWAL_HORIZON_DAYS * 86400000));
  const lookback = new Date(Date.now() - PRICE_CHANGE_LOOKBACK_DAYS * 86400000).toISOString();

  const [{ data: members }, { data: prefs }, { data: subs }, { data: priceChanges }] = await Promise.all([
    db.from("account_members").select("account_id, user_id"),
    db.from("notification_prefs").select("user_id, account_id, channel, threshold_type, threshold_value, enabled"),
    db
      .from("subscriptions")
      .select("id, account_id, vendor, cost_cents, currency, next_renewal_date, status")
      .eq("status", "active")
      .not("next_renewal_date", "is", null)
      .gte("next_renewal_date", today)
      .lte("next_renewal_date", horizon),
    db
      .from("subscription_price_history")
      .select("id, subscription_id, account_id, old_cost_cents, new_cost_cents, changed_at")
      .gte("changed_at", lookback),
  ]);

  const lookup = prefLookup((prefs ?? []) as PrefRow[]);
  const membersByAccount = new Map<string, string[]>();
  for (const m of (members ?? []) as { account_id: string; user_id: string }[]) {
    const list = membersByAccount.get(m.account_id) ?? [];
    list.push(m.user_id);
    membersByAccount.set(m.account_id, list);
  }

  const pending: PendingNotification[] = [];

  for (const sub of (subs ?? []) as any[]) {
    const left = daysBetween(today, sub.next_renewal_date);
    for (const userId of membersByAccount.get(sub.account_id) ?? []) {
      const days = lookup.threshold(
        sub.account_id,
        userId,
        THRESHOLD_TYPES.renewalDaysBefore,
        DEFAULT_RENEWAL_DAYS_BEFORE,
      );
      if (left < 0 || left > days) continue;
      pending.push({
        account_id: sub.account_id,
        user_id: userId,
        type: NOTIFICATION_TYPES.renewalReminder,
        title: `${sub.vendor} renews ${left === 0 ? "today" : `in ${left} day${left === 1 ? "" : "s"}`}`,
        body: `${sub.vendor} renews on ${sub.next_renewal_date} for ${formatMoney(sub.cost_cents, sub.currency)}.`,
        subscription_id: sub.id,
        event_date: sub.next_renewal_date,
      });
    }
  }

  const subById = new Map<string, any>();
  const subIds = ((priceChanges ?? []) as any[]).map((c) => c.subscription_id);
  if (subIds.length > 0) {
    const { data: rows } = await db.from("subscriptions").select("id, vendor, currency").in("id", subIds);
    for (const r of (rows ?? []) as any[]) subById.set(r.id, r);
  }

  for (const change of (priceChanges ?? []) as any[]) {
    if (change.old_cost_cents <= 0 || change.new_cost_cents <= change.old_cost_cents) continue;
    const pct = ((change.new_cost_cents - change.old_cost_cents) / change.old_cost_cents) * 100;
    const sub = subById.get(change.subscription_id);
    const vendor = sub?.vendor ?? "A subscription";
    const currency = sub?.currency ?? "USD";
    for (const userId of membersByAccount.get(change.account_id) ?? []) {
      const minPct = lookup.threshold(
        change.account_id,
        userId,
        THRESHOLD_TYPES.priceIncreasePct,
        DEFAULT_PRICE_INCREASE_PCT,
      );
      if (pct < minPct) continue;
      pending.push({
        account_id: change.account_id,
        user_id: userId,
        type: NOTIFICATION_TYPES.priceIncrease,
        title: `${vendor} went up ${pct.toFixed(0)}%`,
        body: `${vendor} increased from ${formatMoney(change.old_cost_cents, currency)} to ${formatMoney(change.new_cost_cents, currency)}.`,
        subscription_id: change.subscription_id,
        event_date: change.changed_at.slice(0, 10),
      });
    }
  }

  const inApp = pending.filter((n) =>
    lookup.channelEnabled(n.account_id, n.user_id, NOTIFICATION_CHANNELS.inApp, thresholdOf(n.type)),
  );

  if (inApp.length === 0) return { evaluated: pending.length, created: 0, emailed: 0 };

  const { data: created, error } = await db
    .from("notifications")
    .upsert(inApp, { onConflict: "user_id,type,subscription_id,event_date", ignoreDuplicates: true })
    .select("id, account_id, user_id, type, title, body");
  if (error) throw new Error(error.message);

  const fresh = (created ?? []) as any[];
  const emailTargets = fresh.filter((n) =>
    lookup.channelEnabled(n.account_id, n.user_id, NOTIFICATION_CHANNELS.email, thresholdOf(n.type)),
  );
  const emails = await resolveEmails([...new Set(emailTargets.map((n) => n.user_id))]);

  let emailed = 0;
  for (const n of emailTargets) {
    const to = emails.get(n.user_id);
    if (!to) continue;
    const res = await sendNotificationEmail(to, n);
    if (res?.sent) emailed += 1;
  }

  return { evaluated: pending.length, created: fresh.length, emailed };
}

function thresholdOf(type: NotificationType) {
  return type === NOTIFICATION_TYPES.renewalReminder
    ? THRESHOLD_TYPES.renewalDaysBefore
    : THRESHOLD_TYPES.priceIncreasePct;
}
