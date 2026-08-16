import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { recordAudit } from "./audit.server";
import { AUDIT_ACTIONS } from "./audit-actions";

const accountIdSchema = z.object({ account_id: z.string().uuid() });

const UNUSED_DAYS_DEFAULT = 60;
export const DEFAULT_UNUSED_DAYS = UNUSED_DAYS_DEFAULT;

export const getNotificationPrefs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(accountIdSchema)
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("notification_prefs")
      .select("*")
      .eq("account_id", data.account_id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

const prefSchema = z.object({
  account_id: z.string().uuid(),
  channel: z.string().default("email"),
  threshold_type: z.enum(["renewal_days_before", "price_increase_pct"]),
  threshold_value: z.number(),
  enabled: z.boolean().default(true),
});

export const upsertNotificationPref = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(prefSchema)
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("notification_prefs")
      .upsert(
        {
          user_id: context.userId,
          account_id: data.account_id,
          channel: data.channel,
          threshold_type: data.threshold_type,
          threshold_value: data.threshold_value,
          enabled: data.enabled,
        },
        { onConflict: "user_id,account_id,channel,threshold_type" },
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: AUDIT_ACTIONS.notificationPrefChanged,
      entity: "notification_pref",
      entity_id: row.id,
      metadata: { channel: data.channel, threshold_type: data.threshold_type, value: data.threshold_value, enabled: data.enabled },
    });
    return row;
  });

export const exportMyData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: accounts }, { data: subs }, { data: prefs }, { data: members }] = await Promise.all([
      context.supabase.from("accounts").select("*"),
      context.supabase.from("subscriptions").select("*"),
      context.supabase.from("notification_prefs").select("*"),
      context.supabase.from("account_members").select("*"),
    ]);
    return {
      exported_at: new Date().toISOString(),
      user_id: context.userId,
      accounts: accounts ?? [],
      account_members: members ?? [],
      subscriptions: subs ?? [],
      notification_prefs: prefs ?? [],
    };
  });

export const requestAccountDeletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(accountIdSchema)
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("accounts")
      .update({ deletion_requested_at: new Date().toISOString() })
      .eq("id", data.account_id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: AUDIT_ACTIONS.workspaceDeletionRequested,
      entity: "account",
      entity_id: data.account_id,
    });
    return row;
  });

export const cancelAccountDeletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(accountIdSchema)
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("accounts")
      .update({ deletion_requested_at: null })
      .eq("id", data.account_id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: AUDIT_ACTIONS.workspaceDeletionCancelled,
      entity: "account",
      entity_id: data.account_id,
    });
    return row;
  });