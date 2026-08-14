/** Server-only billing orchestration: checkout, portal, entitlement sync, usage reporting. */
import { stripeRequest, isStripeConfigured, StripeNotConfiguredError } from "./stripe.server";
import { ensurePriceId, meterEventName, type PriceKind } from "./billing-catalog.server";
import {
  FREE_PLAN_BY_AUDIENCE,
  GRACE_STATUSES,
  METERED_FREE_SEATS,
  METERED_FREE_SUBSCRIPTIONS,
} from "./billing-constants";

const GRACE_PERIOD_DAYS = 7;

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
  stripeReady: boolean;
};

export async function getBillingSnapshot(supabase: any, accountId: string): Promise<BillingSnapshot> {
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
    stripeReady: isStripeConfigured(),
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

async function ensureCustomer(db: any, accountId: string, planCode: string, email?: string, name?: string) {
  const { data: existing } = await db
    .from("account_billing")
    .select("customer_id")
    .eq("account_id", accountId)
    .maybeSingle();
  if (existing?.customer_id) return existing.customer_id as string;

  const customer = await stripeRequest<{ id: string }>("/customers", {
    params: { email, name, metadata: { account_id: accountId } },
  });
  await db
    .from("account_billing")
    .upsert({ account_id: accountId, plan_code: planCode, customer_id: customer.id }, { onConflict: "account_id" });
  return customer.id;
}

export async function startCheckout(args: {
  supabase: any;
  userId: string;
  email?: string;
  account_id: string;
  plan_code: string;
  interval: "month" | "year" | "one_time" | "metered";
  origin: string;
}): Promise<{ url: string }> {
  if (!isStripeConfigured()) throw new StripeNotConfiguredError();
  const account = await requireMembership(args.supabase, args.account_id);
  const db = await admin();

  const { data: plan, error } = await db.from("billing_plans").select("*").eq("code", args.plan_code).single();
  if (error || !plan) throw new Error("Unknown plan");
  if (plan.is_contact_sales) throw new Error("This plan is sales-assisted, not self-serve");
  if (plan.audience !== account.account_type) throw new Error("This plan does not match the workspace type");

  const customer = await ensureCustomer(db, args.account_id, account.plan_code, args.email, account.name);

  const lineItems: Array<Record<string, unknown>> = [];
  let mode: "subscription" | "payment" = "subscription";

  if (args.interval === "one_time") {
    mode = "payment";
    lineItems.push({ price: await ensurePriceId(plan, "once", db), quantity: 1 });
  } else if (args.interval === "metered") {
    const kinds: PriceKind[] = plan.metered_seat_price_cents > 0 ? ["metered_seat", "metered"] : ["metered"];
    for (const kind of kinds) lineItems.push({ price: await ensurePriceId(plan, kind, db) });
  } else {
    const kind: PriceKind = args.interval === "year" ? "year" : "month";
    lineItems.push({ price: await ensurePriceId(plan, kind, db), quantity: 1 });
  }

  const metadata = { account_id: args.account_id, plan_code: plan.code, interval: args.interval };
  const session = await stripeRequest<{ url: string }>("/checkout/sessions", {
    params: {
      mode,
      customer,
      client_reference_id: args.account_id,
      line_items: lineItems,
      allow_promotion_codes: true,
      success_url: `${args.origin}/settings?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${args.origin}/pricing?checkout=cancelled`,
      metadata,
      ...(mode === "subscription" ? { subscription_data: { metadata } } : { payment_intent_data: { metadata } }),
    },
  });
  return { url: session.url };
}

/**
 * Reconciles entitlement straight from a completed Checkout Session.
 * Runs when the customer lands back on /settings, so the plan is correct even
 * before (or without) the webhook delivery.
 */
export async function confirmCheckout(
  supabase: any,
  accountId: string,
  sessionId: string,
): Promise<{ plan_code: string | null }> {
  if (!isStripeConfigured()) throw new StripeNotConfiguredError();
  await requireMembership(supabase, accountId);

  const session = await stripeRequest<any>(`/checkout/sessions/${sessionId}`, { method: "GET" });
  const sessionAccount = session?.metadata?.account_id ?? session?.client_reference_id;
  if (sessionAccount !== accountId) throw new Error("Checkout session does not belong to this workspace");
  if (session.status !== "complete") return { plan_code: null };

  const planCode = session.metadata?.plan_code;
  const interval = session.metadata?.interval ?? "month";
  if (!planCode) return { plan_code: null };

  const db = await admin();
  await applyEntitlement(db, accountId, {
    plan_code: planCode,
    customer_id: session.customer,
    subscription_id: session.subscription ?? null,
    status: "active",
    billing_interval: interval,
    is_lifetime: interval === "one_time",
    grace_period_ends_at: null,
    cancel_at_period_end: false,
  });
  return { plan_code: planCode };
}

export async function startPortal(supabase: any, accountId: string, origin: string): Promise<{ url: string }> {
  if (!isStripeConfigured()) throw new StripeNotConfiguredError();
  await requireMembership(supabase, accountId);
  const db = await admin();
  const { data } = await db.from("account_billing").select("customer_id").eq("account_id", accountId).maybeSingle();
  if (!data?.customer_id) throw new Error("No billing account yet — choose a plan first.");
  const session = await stripeRequest<{ url: string }>("/billing_portal/sessions", {
    params: { customer: data.customer_id, return_url: `${origin}/settings` },
  });
  return { url: session.url };
}

/* ------------------------------------------------------------------ */
/* Entitlement sync (called from the signed webhook only)              */
/* ------------------------------------------------------------------ */

async function freePlanFor(db: any, accountId: string) {
  const { data } = await db.from("accounts").select("account_type").eq("id", accountId).maybeSingle();
  return FREE_PLAN_BY_AUDIENCE[data?.account_type ?? "personal"] ?? "personal_free";
}

async function applyEntitlement(
  db: any,
  accountId: string,
  patch: Record<string, unknown> & { plan_code: string },
) {
  await db.from("account_billing").upsert({ account_id: accountId, ...patch }, { onConflict: "account_id" });
  await db.from("accounts").update({ plan_code: patch.plan_code }).eq("id", accountId);
}

/**
 * Queues the receipt / welcome email for a completed purchase. Delivery is
 * handled by the email worker once a sending domain is configured; queueing
 * here keeps the webhook fast and idempotent-ish per subscription/session.
 */
async function queuePurchaseEmail(
  db: any,
  accountId: string,
  args: { plan_code: string; interval: string; reference: string; email?: string | null },
) {
  try {
    let to = args.email ?? null;
    if (!to) {
      const { data } = await db
        .from("account_billing")
        .select("billing_email")
        .eq("account_id", accountId)
        .maybeSingle();
      to = data?.billing_email ?? null;
    }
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
    // Never fail a webhook because of the email queue.
    console.error("Could not queue purchase email:", (err as Error).message);
  }
}

export async function handleStripeEvent(event: any): Promise<void> {
  const db = await admin();
  const object = event?.data?.object ?? {};
  const accountId: string | undefined =
    object?.metadata?.account_id ?? object?.client_reference_id ?? undefined;

  switch (event.type) {
    case "checkout.session.completed": {
      if (!accountId) return;
      const planCode = object.metadata?.plan_code;
      const interval = object.metadata?.interval ?? "month";
      if (!planCode) return;
      await applyEntitlement(db, accountId, {
        plan_code: planCode,
        customer_id: object.customer,
        subscription_id: object.subscription ?? null,
        status: "active",
        billing_interval: interval,
        is_lifetime: interval === "one_time",
        grace_period_ends_at: null,
        cancel_at_period_end: false,
      });
      await queuePurchaseEmail(db, accountId, {
        plan_code: planCode,
        interval,
        reference: object.id,
        email: object.customer_details?.email ?? object.customer_email ?? null,
      });
      return;
    }

    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const id = accountId ?? (await accountFromCustomer(db, object.customer));
      if (!id) return;
      const planCode = object.metadata?.plan_code;
      const status = object.status as string;
      if (status === "canceled" || status === "incomplete_expired") {
        await applyEntitlement(db, id, {
          plan_code: await freePlanFor(db, id),
          status: "canceled",
          subscription_id: null,
          grace_period_ends_at: null,
        });
        return;
      }
      await applyEntitlement(db, id, {
        plan_code: planCode ?? (await currentPlan(db, id)),
        customer_id: object.customer,
        subscription_id: object.id,
        status,
        cancel_at_period_end: Boolean(object.cancel_at_period_end),
        current_period_end: object.current_period_end
          ? new Date(object.current_period_end * 1000).toISOString()
          : null,
        grace_period_ends_at: (GRACE_STATUSES as readonly string[]).includes(status)
          ? new Date(Date.now() + GRACE_PERIOD_DAYS * 86400000).toISOString()
          : null,
      });
      return;
    }

    case "customer.subscription.deleted": {
      const id = accountId ?? (await accountFromCustomer(db, object.customer));
      if (!id) return;
      // Lifetime purchases are never revoked by a subscription ending.
      const { data: row } = await db.from("account_billing").select("is_lifetime").eq("account_id", id).maybeSingle();
      if (row?.is_lifetime) return;
      await applyEntitlement(db, id, {
        plan_code: await freePlanFor(db, id),
        status: "canceled",
        subscription_id: null,
        grace_period_ends_at: null,
      });
      return;
    }

    case "invoice.payment_failed": {
      const id = accountId ?? (await accountFromCustomer(db, object.customer));
      if (!id) return;
      const finalAttempt = object.next_payment_attempt === null;
      if (finalAttempt) {
        // Never suspend — downgrade to Free instead.
        await applyEntitlement(db, id, {
          plan_code: await freePlanFor(db, id),
          status: "downgraded",
          subscription_id: null,
          grace_period_ends_at: null,
        });
      } else {
        await db
          .from("account_billing")
          .update({
            status: "past_due",
            grace_period_ends_at: new Date(Date.now() + GRACE_PERIOD_DAYS * 86400000).toISOString(),
          })
          .eq("account_id", id);
      }
      return;
    }

    case "invoice.payment_succeeded": {
      const id = accountId ?? (await accountFromCustomer(db, object.customer));
      if (!id) return;
      await db
        .from("account_billing")
        .update({ status: "active", grace_period_ends_at: null })
        .eq("account_id", id);
      return;
    }

    default:
      return;
  }
}

async function accountFromCustomer(db: any, customerId?: string): Promise<string | null> {
  if (!customerId) return null;
  const { data } = await db.from("account_billing").select("account_id").eq("customer_id", customerId).maybeSingle();
  return data?.account_id ?? null;
}

async function currentPlan(db: any, accountId: string): Promise<string> {
  const { data } = await db.from("accounts").select("plan_code").eq("id", accountId).maybeSingle();
  return data?.plan_code ?? "personal_free";
}

/* ------------------------------------------------------------------ */
/* Metered usage reporting                                             */
/* ------------------------------------------------------------------ */

export async function reportMeteredUsage(): Promise<{ reported: number }> {
  if (!isStripeConfigured()) throw new StripeNotConfiguredError();
  const db = await admin();

  const { data: rows, error } = await db
    .from("account_billing")
    .select("account_id, customer_id, subscription_id, plan_code, plan:billing_plans!inner(is_metered, metered_seat_price_cents)")
    .eq("plan.is_metered", true)
    .not("subscription_id", "is", null);
  if (error) throw new Error(error.message);

  let reported = 0;
  const timestamp = Math.floor(Date.now() / 1000);

  for (const row of rows ?? []) {
    if (!row.customer_id) continue;
    const [subs, seats] = await Promise.all([
      db.from("subscriptions").select("id", { count: "exact", head: true }).eq("account_id", row.account_id),
      db.from("account_members").select("id", { count: "exact", head: true }).eq("account_id", row.account_id),
    ]);

    const billableSubs = Math.max(0, (subs.count ?? 0) - METERED_FREE_SUBSCRIPTIONS);
    const billableSeats = Math.max(0, (seats.count ?? 0) - METERED_FREE_SEATS);

    // Stripe meters replaced legacy usage records: report one meter event per billed dimension.
    const dimensions: Array<[PriceKind, number]> = [["metered", billableSubs]];
    if ((row.plan?.metered_seat_price_cents ?? 0) > 0) dimensions.push(["metered_seat", billableSeats]);

    for (const [kind, value] of dimensions) {
      await stripeRequest("/billing/meter_events", {
        params: {
          event_name: meterEventName(row.plan_code, kind),
          timestamp,
          payload: { stripe_customer_id: row.customer_id, value: String(value) },
        },
        idempotencyKey: `usage_${row.account_id}_${kind}_${new Date().toISOString().slice(0, 10)}`,
      });
      reported += 1;
    }
  }

  return { reported };
}