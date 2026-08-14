/** Server-only billing orchestration: checkout, portal, entitlement sync, usage reporting. */
import { gatewayFetch, isPaddleConfigured, PaddleNotConfiguredError, currentPaddleEnv, type PaddleEnv } from "./paddle.server";
import { ensurePriceId, type PriceKind } from "./billing-catalog.server";
import {
  FREE_PLAN_BY_AUDIENCE,
  GRACE_STATUSES,
  METERED_FREE_SEATS,
  METERED_FREE_SUBSCRIPTIONS,
  GRACE_PERIOD_DAYS,
} from "./billing-constants";

/** Templates used by the outbound email queue. */
export const EMAIL_TEMPLATES = { purchaseReceipt: "purchase_receipt" } as const;

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

export type BillingSnapshot = {
  plan: Record<string, any> | null;
  billing: Record<string, any> | null;
  usage: { subscriptions: number; seats: number };
  inGracePeriod: boolean;
  paddleReady: boolean;
};

export async function getBillingSnapshot(supabase: any, accountId: string): Promise<BillingSnapshot> {
  // Lazily close out expired grace periods so an unpaid workspace never keeps paid limits.
  await expireGraceIfDue(accountId);

  const { data: account, error } = await supabase
    .from("accounts")
    .select("id, plan_code, account_type")
    .eq("id", accountId)
    .single();
  if (error) throw new Error(error.message);

  const [{ data: plan }, { data: billing }, subs, seats] = await Promise.all([
    supabase.from("billing_plans").select("*").eq("code", account.plan_code).maybeSingle(),
    supabase.from("account_billing").select("*").eq("account_id", accountId).maybeSingle(),
    supabase.from("subscriptions").select("id", { count: "exact", head: true }).eq("account_id", accountId),
    supabase.from("account_members").select("id", { count: "exact", head: true }).eq("account_id", accountId),
  ]);

  const status = billing?.status ?? "active";
  return {
    plan: plan ?? null,
    billing: billing ?? null,
    usage: { subscriptions: subs.count ?? 0, seats: seats.count ?? 0 },
    inGracePeriod: (GRACE_STATUSES as readonly string[]).includes(status),
    paddleReady: isPaddleConfigured(),
  };
}

async function requireMembership(supabase: any, accountId: string) {
  const { data, error } = await supabase
    .from("accounts")
    .select("id, name, account_type, plan_code")
    .eq("id", accountId)
    .single();
  if (error || !data) throw new Error("Workspace not found or access denied");
  return data;
}

async function ensureCustomer(
  env: PaddleEnv,
  db: any,
  accountId: string,
  planCode: string,
  email?: string,
  name?: string,
) {
  const { data: existing } = await db
    .from("account_billing")
    .select("customer_id")
    .eq("account_id", accountId)
    .maybeSingle();
  if (existing?.customer_id) return existing.customer_id as string;

  const result = await gatewayFetch<{ data: { id: string } }>(env, "/customers", {
    body: { email, name },
  });
  await db
    .from("account_billing")
    .upsert({ account_id: accountId, plan_code: planCode, customer_id: result.data.id }, { onConflict: "account_id" });
  return result.data.id;
}

export type CheckoutPayload = {
  priceIds: string[];
  customerEmail?: string;
  customData: { account_id: string };
  successUrl: string;
  cancelUrl: string;
};

export async function startCheckout(args: {
  supabase: any;
  userId: string;
  email?: string;
  account_id: string;
  plan_code: string;
  interval: "month" | "year" | "one_time" | "metered";
  origin: string;
  env?: PaddleEnv;
}): Promise<CheckoutPayload> {
  if (!isPaddleConfigured()) throw new PaddleNotConfiguredError();
  const env = args.env ?? currentEnv();
  const account = await requireMembership(args.supabase, args.account_id);
  const db = await admin();

  const { data: plan, error } = await db.from("billing_plans").select("*").eq("code", args.plan_code).single();
  if (error || !plan) throw new Error("Unknown plan");
  if (plan.is_contact_sales) throw new Error("This plan is sales-assisted, not self-serve");
  if (plan.audience !== account.account_type) throw new Error("This plan does not match the workspace type");

  const customer = await ensureCustomer(env, db, args.account_id, account.plan_code, args.email, account.name);

  const priceIds: string[] = [];

  if (args.interval === "one_time") {
    priceIds.push(await ensurePriceId(env, plan, "once", db));
  } else if (args.interval === "metered") {
    const kinds: PriceKind[] = plan.metered_seat_price_cents > 0 ? ["metered_seat", "metered"] : ["metered"];
    for (const kind of kinds) priceIds.push(await ensurePriceId(env, plan, kind, db));
  } else {
    const kind: PriceKind = args.interval === "year" ? "year" : "month";
    priceIds.push(await ensurePriceId(env, plan, kind, db));
  }

  return {
    priceIds,
    customerEmail: args.email,
    customData: { account_id: args.account_id },
    successUrl: `${args.origin}/settings?checkout=success`,
    cancelUrl: `${args.origin}/pricing?checkout=cancelled`,
  };
}

/**
 * Reconciles entitlement after the customer returns from checkout. Webhooks are
 * authoritative, but they can be delayed or dropped, so this pulls the live
 * subscription for the workspace's customer and applies it directly.
 */
export async function confirmCheckout(
  supabase: any,
  accountId: string,
): Promise<{ plan_code: string | null }> {
  if (!isPaddleConfigured()) throw new PaddleNotConfiguredError();
  await requireMembership(supabase, accountId);
  return reconcileFromProvider(accountId);
}

/** Pulls the current subscription state from the provider and applies entitlement. */
export async function reconcileFromProvider(accountId: string): Promise<{ plan_code: string | null }> {
  const db = await admin();
  const { data: row } = await db
    .from("account_billing")
    .select("customer_id, is_lifetime")
    .eq("account_id", accountId)
    .maybeSingle();
  if (!row?.customer_id || row.is_lifetime) return { plan_code: null };

  try {
    const result = await gatewayFetch<{ data?: any[] }>(
      currentEnv(),
      `/subscriptions?customer_id=${encodeURIComponent(row.customer_id)}&status=active,trialing,past_due&per_page=20`,
    );
    const sub = (result.data ?? [])
      .slice()
      .sort((a, b) => String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")))[0];
    if (!sub) return { plan_code: null };

    const priceExternalId = externalPriceId(sub.items?.[0]);
    if (!priceExternalId) return { plan_code: null };

    const planCode = await planCodeFromPrice(db, priceExternalId);
    await applyEntitlement(db, accountId, {
      plan_code: planCode,
      provider: "paddle",
      customer_id: row.customer_id,
      subscription_id: sub.id,
      status: sub.status,
      billing_interval: await intervalFromPrice(db, priceExternalId),
      is_lifetime: false,
      current_period_end: periodEnd(sub),
      cancel_at_period_end: (sub.scheduled_change ?? sub.scheduledChange)?.action === "cancel",
      grace_period_ends_at: null,
    });
    return { plan_code: planCode };
  } catch (err) {
    console.error("Checkout reconcile failed:", (err as Error).message);
    return { plan_code: null };
  }
}

export async function startPortal(
  supabase: any,
  accountId: string,
  origin: string,
  env?: PaddleEnv,
): Promise<{ url: string }> {
  if (!isPaddleConfigured()) throw new PaddleNotConfiguredError();
  await requireMembership(supabase, accountId);
  const targetEnv = env ?? currentEnv();
  const db = await admin();
  const { data } = await db.from("account_billing").select("customer_id, subscription_id").eq("account_id", accountId).maybeSingle();
  if (!data?.customer_id) throw new Error("No billing account yet — choose a plan first.");

  const result = await gatewayFetch<{ data: { urls: { general?: { overview?: string } } } }>(
    targetEnv,
    "/customer-portal-sessions",
    {
      body: {
        customer_id: data.customer_id,
        ...(data.subscription_id ? { subscription_ids: [data.subscription_id] } : {}),
      },
    },
  );
  const url = result.data?.urls?.general?.overview;
  if (!url) throw new Error("Paddle did not return a portal URL.");
  return { url };
}

/* ------------------------------------------------------------------ */
/* Entitlement sync (called from the signed webhook only)              */
/* ------------------------------------------------------------------ */

async function freePlanFor(db: any, accountId: string) {
  const { data } = await db.from("accounts").select("account_type").eq("id", accountId).maybeSingle();
  return FREE_PLAN_BY_AUDIENCE[data?.account_type ?? "personal"] ?? "personal_free";
}

/**
 * Drops a workspace to its Free plan once the payment-failure grace period has
 * elapsed. Runs on every billing read and from the scheduled reconcile job.
 */
export async function expireGraceIfDue(accountId: string): Promise<boolean> {
  const db = await admin();
  const { data: row } = await db
    .from("account_billing")
    .select("status, grace_period_ends_at, is_lifetime")
    .eq("account_id", accountId)
    .maybeSingle();
  if (!row || row.is_lifetime) return false;
  if (!(GRACE_STATUSES as readonly string[]).includes(row.status)) return false;
  if (!row.grace_period_ends_at || new Date(row.grace_period_ends_at).getTime() > Date.now()) return false;

  await applyEntitlement(db, accountId, {
    plan_code: await freePlanFor(db, accountId),
    status: "canceled",
    grace_period_ends_at: null,
    current_period_end: null,
    cancel_at_period_end: false,
  });
  return true;
}

/** Batch variant used by the scheduled job. */
export async function expireAllGracePeriods(): Promise<{ downgraded: number }> {
  const db = await admin();
  const { data: rows } = await db
    .from("account_billing")
    .select("account_id")
    .in("status", GRACE_STATUSES as unknown as string[])
    .not("grace_period_ends_at", "is", null)
    .lt("grace_period_ends_at", new Date().toISOString());

  let downgraded = 0;
  for (const row of rows ?? []) {
    if (await expireGraceIfDue(row.account_id)) downgraded += 1;
  }
  return { downgraded };
}

async function applyEntitlement(
  db: any,
  accountId: string,
  patch: Record<string, unknown> & { plan_code: string },
) {
  await db.from("account_billing").upsert({ account_id: accountId, ...patch }, { onConflict: "account_id" });
  await db.from("accounts").update({ plan_code: patch.plan_code }).eq("id", accountId);
}

async function queuePurchaseEmail(
  db: any,
  accountId: string,
  args: { plan_code: string; interval: string; reference: string; email?: string | null },
) {
  try {
    const to = args.email ?? null;
    if (!to) return;

    const { data: existing } = await db
      .from("outbound_emails")
      .select("id")
      .eq("account_id", accountId)
      .eq("template", EMAIL_TEMPLATES.purchaseReceipt)
      .contains("payload", { reference: args.reference })
      .maybeSingle();
    if (existing) return;

    const { data: plan } = await db
      .from("billing_plans")
      .select("name")
      .eq("code", args.plan_code)
      .maybeSingle();
    const planName = plan?.name ?? args.plan_code;

    await db.from("outbound_emails").insert({
      account_id: accountId,
      to_email: to,
      template: EMAIL_TEMPLATES.purchaseReceipt,
      subject: `Your SpendZen ${planName} plan is active`,
      payload: {
        reference: args.reference,
        plan_code: args.plan_code,
        plan_name: planName,
        interval: args.interval,
      },
    });
  } catch (err) {
    console.error("Could not queue purchase email:", (err as Error).message);
  }
}

/**
 * Paddle delivers raw JSON in snake_case (`custom_data`); the SDK camel-cases it.
 * Accept either so the handler works regardless of how the event was parsed.
 */
function accountIdFromEvent(data: any): string | undefined {
  return data?.custom_data?.account_id ?? data?.customData?.account_id ?? undefined;
}

function externalPriceId(item: any): string | undefined {
  return (
    item?.price?.import_meta?.external_id ??
    item?.price?.importMeta?.externalId ??
    item?.price?.external_id ??
    undefined
  );
}

function customerIdFromEvent(data: any): string | undefined {
  return data?.customer_id ?? data?.customerId ?? data?.customer?.id ?? undefined;
}

function periodEnd(data: any): string | null {
  return data?.current_billing_period?.ends_at ?? data?.currentBillingPeriod?.endsAt ?? null;
}

/** Resolves the billing interval from the catalog row rather than guessing from the id. */
async function intervalFromPrice(db: any, priceExternalId: string): Promise<"month" | "year"> {
  const { data } = await db
    .from("billing_plans")
    .select("code")
    .eq("paddle_price_id_year", priceExternalId)
    .limit(1);
  if (data?.length) return "year";
  return /year|annual/i.test(priceExternalId) ? "year" : "month";
}

export async function handlePaddleEvent(event: any, env: PaddleEnv): Promise<void> {
  const db = await admin();
  const data = event?.data ?? {};

  switch (event.event_type) {
    case "subscription.created": {
      const accountId = accountIdFromEvent(data);
      if (!accountId) {
        console.error("No account_id in subscription.created customData");
        return;
      }
      const item = data.items?.[0];
      const priceExternalId = externalPriceId(item);
      if (!priceExternalId) {
        console.warn("Skipping subscription: missing external_id", {
          rawPriceId: item?.price?.id,
          rawProductId: item?.product?.id,
        });
        return;
      }

      const planCode = await planCodeFromPrice(db, priceExternalId);
      const interval = await intervalFromPrice(db, priceExternalId);
      await applyEntitlement(db, accountId, {
        plan_code: planCode,
        provider: "paddle",
        customer_id: customerIdFromEvent(data) ?? null,
        subscription_id: data.id,
        status: data.status,
        billing_interval: interval,
        is_lifetime: false,
        current_period_end: periodEnd(data),
        cancel_at_period_end: false,
        grace_period_ends_at: null,
      });
      await queuePurchaseEmail(db, accountId, {
        plan_code: planCode,
        interval,
        reference: data.id,
        email: data.customer?.email ?? null,
      });
      return;
    }

    case "subscription.updated": {
      const accountId =
        (await accountIdFromSubscription(db, data.id)) ??
        accountIdFromEvent(data) ??
        (await accountIdFromCustomer(db, customerIdFromEvent(data)));
      if (!accountId) return;

      if (data.status === "canceled") {
        await applyEntitlement(db, accountId, {
          plan_code: await freePlanFor(db, accountId),
          status: "canceled",
          subscription_id: null,
          grace_period_ends_at: null,
        });
        return;
      }

      const planCode = await currentPlan(db, accountId);
      const grace = data.status === "past_due" ? new Date(Date.now() + GRACE_PERIOD_DAYS * 86400000).toISOString() : null;
      await applyEntitlement(db, accountId, {
        plan_code: planCode,
        status: data.status,
        subscription_id: data.id,
        current_period_end: periodEnd(data),
        cancel_at_period_end:
          (data.scheduled_change ?? data.scheduledChange)?.action === "cancel",
        grace_period_ends_at: grace,
      });
      return;
    }

    case "subscription.canceled": {
      const accountId =
        (await accountIdFromSubscription(db, data.id)) ?? accountIdFromEvent(data);
      if (!accountId) return;
      const { data: row } = await db.from("account_billing").select("is_lifetime").eq("account_id", accountId).maybeSingle();
      if (row?.is_lifetime) return;
      await applyEntitlement(db, accountId, {
        plan_code: await freePlanFor(db, accountId),
        status: "canceled",
        subscription_id: null,
        grace_period_ends_at: null,
      });
      return;
    }

    case "transaction.completed": {
      // Renewals carry no custom_data, so fall back to the stored customer/subscription.
      const accountId =
        accountIdFromEvent(data) ??
        (await accountIdFromSubscription(db, data.subscription_id ?? data.subscriptionId)) ??
        (await accountIdFromCustomer(db, customerIdFromEvent(data)));
      if (!accountId) return;
      // One-time (lifetime) purchases do not create a subscription.
      const isRenewal =
        data.origin === "subscription_recurring_charge" ||
        Boolean(data.subscription_id ?? data.subscriptionId);
      if (isRenewal) {
        await db
          .from("account_billing")
          .update({ status: "active", grace_period_ends_at: null })
          .eq("account_id", accountId);
        return;
      }
      const item = data.items?.[0];
      const priceExternalId = externalPriceId(item);
      if (!priceExternalId || !priceExternalId.includes("lifetime")) return;
      const planCode = await planCodeFromPrice(db, priceExternalId);
      await applyEntitlement(db, accountId, {
        plan_code: planCode,
        provider: "paddle",
        customer_id: customerIdFromEvent(data) ?? null,
        subscription_id: null,
        status: "active",
        billing_interval: "one_time",
        is_lifetime: true,
        current_period_end: null,
        cancel_at_period_end: false,
        grace_period_ends_at: null,
      });
      await queuePurchaseEmail(db, accountId, {
        plan_code: planCode,
        interval: "one_time",
        reference: data.id,
        email: data.customer?.email ?? (await customerEmail(db, customerIdFromEvent(data))),
      });
      return;
    }

    case "transaction.payment_failed": {
      const accountId =
        accountIdFromEvent(data) ?? (await accountIdFromCustomer(db, customerIdFromEvent(data)));
      if (!accountId) return;
      await db
        .from("account_billing")
        .update({ status: "past_due", grace_period_ends_at: new Date(Date.now() + GRACE_PERIOD_DAYS * 86400000).toISOString() })
        .eq("account_id", accountId);
      return;
    }

    default:
      return;
  }
}

async function accountIdFromSubscription(db: any, subscriptionId?: string): Promise<string | null> {
  if (!subscriptionId) return null;
  const { data } = await db.from("account_billing").select("account_id").eq("subscription_id", subscriptionId).maybeSingle();
  return data?.account_id ?? null;
}

async function accountIdFromCustomer(db: any, customerId?: string): Promise<string | null> {
  if (!customerId) return null;
  const { data } = await db.from("account_billing").select("account_id").eq("customer_id", customerId).maybeSingle();
  return data?.account_id ?? null;
}

/** Paddle webhooks never include the customer email — fetch it when a receipt is queued. */
async function customerEmail(_db: any, customerId?: string): Promise<string | null> {
  if (!customerId) return null;
  try {
    const result = await gatewayFetch<{ data?: { email?: string } }>(
      currentEnv(),
      `/customers/${customerId}`,
    );
    return result.data?.email ?? null;
  } catch {
    return null;
  }
}

async function currentPlan(db: any, accountId: string): Promise<string> {
  const { data } = await db.from("accounts").select("plan_code").eq("id", accountId).maybeSingle();
  return data?.plan_code ?? "personal_free";
}

async function planCodeFromPrice(db: any, priceExternalId: string): Promise<string> {
  // Map price external id back to plan code by matching the stored price lookup keys.
  // Several plans can share an id (e.g. the lifetime price), so prefer the most
  // specific match instead of failing on multiple rows.
  const { data } = await db
    .from("billing_plans")
    .select("code, price_once_cents, is_metered")
    .or(
      `paddle_price_id_month.eq.${priceExternalId},paddle_price_id_year.eq.${priceExternalId},paddle_price_id_once.eq.${priceExternalId},paddle_price_id_metered.eq.${priceExternalId},paddle_price_id_metered_seat.eq.${priceExternalId}`,
    );
  const rows = (data ?? []) as Array<{ code: string; price_once_cents: number }>;
  if (rows.length === 1) return rows[0].code;
  if (rows.length > 1) {
    const lifetime = priceExternalId.includes("lifetime");
    const match = rows.find((r) => (lifetime ? r.price_once_cents > 0 : r.price_once_cents === 0));
    if (match) return match.code;
    return rows[0].code;
  }
  // Fallback: derive from the price external id.
  if (priceExternalId.startsWith("business")) {
    return priceExternalId.includes("lifetime") ? "business_lifetime" : "business";
  }
  if (priceExternalId.startsWith("personal_plus")) {
    return priceExternalId.includes("lifetime") ? "personal_plus_lifetime" : "personal_plus";
  }
  if (priceExternalId.startsWith("personal_payg")) return "personal_payg";
  if (priceExternalId.startsWith("business_payg")) return "business_payg";
  return "personal_free";
}

export function currentEnv(): PaddleEnv {
  return currentPaddleEnv();
}

/* ------------------------------------------------------------------ */
/* Metered usage reporting                                             */
/* ------------------------------------------------------------------ */

export async function reportMeteredUsage(env?: PaddleEnv): Promise<{ reported: number; paused: number }> {
  if (!isPaddleConfigured()) throw new PaddleNotConfiguredError();
  const targetEnv = env ?? currentEnv();
  const db = await admin();

  const { data: rows, error } = await db
    .from("account_billing")
    .select("account_id, customer_id, subscription_id, status, plan_code, plan:billing_plans!inner(is_metered, metered_seat_price_cents)")
    .eq("plan.is_metered", true)
    .not("subscription_id", "is", null)
    .eq("provider", "paddle");
  if (error) throw new Error(error.message);

  let reported = 0;
  let paused = 0;

  for (const row of rows ?? []) {
    if (!row.subscription_id) continue;
    const [subs, seats] = await Promise.all([
      db.from("subscriptions").select("id", { count: "exact", head: true }).eq("account_id", row.account_id),
      db.from("account_members").select("id", { count: "exact", head: true }).eq("account_id", row.account_id),
    ]);

    const billableSubs = Math.max(0, (subs.count ?? 0) - METERED_FREE_SUBSCRIPTIONS);
    const billableSeats = Math.max(0, (seats.count ?? 0) - METERED_FREE_SEATS);

    const subscription = await gatewayFetch<{ data: { status?: string; items: Array<{ price: { import_meta?: { external_id?: string }; external_id?: string }; quantity: number; id?: string }> } }>(
      targetEnv,
      `/subscriptions/${row.subscription_id}`,
    );

    // Paddle enforces a minimum quantity of 1, so a workspace under the free
    // limits is billed nothing by pausing the subscription instead.
    const nothingBillable = billableSubs === 0 && billableSeats === 0;
    const providerStatus = subscription.data?.status;
    if (nothingBillable) {
      if (providerStatus !== "paused") {
        await gatewayFetch(targetEnv, `/subscriptions/${row.subscription_id}/pause`, {
          body: { effective_from: "next_billing_period" },
        });
        paused += 1;
      }
      continue;
    }
    if (providerStatus === "paused") {
      await gatewayFetch(targetEnv, `/subscriptions/${row.subscription_id}/resume`, {
        body: { effective_from: "immediately" },
      });
    }

    const updates: Array<{ item_id: string; quantity: number }> = [];
    for (const item of subscription.data?.items ?? []) {
      const priceExternalId = item.price?.import_meta?.external_id ?? item.price?.external_id;
      if (!priceExternalId) continue;
      if (priceExternalId.includes("subscription")) {
        updates.push({ item_id: item.id ?? "", quantity: Math.max(1, billableSubs) });
      } else if (priceExternalId.includes("seat")) {
        updates.push({ item_id: item.id ?? "", quantity: Math.max(1, billableSeats) });
      }
    }

    if (updates.length) {
      await gatewayFetch(targetEnv, `/subscriptions/${row.subscription_id}`, {
        method: "PATCH",
        body: { items: updates, proration_billing_mode: "prorated_next_billing_period" },
      });
      reported += updates.length;
    }
  }

  return { reported, paused };
}
