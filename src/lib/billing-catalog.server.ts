/** Server-only: lazily provisions Stripe products/prices from the billing_plans catalog. */
import { stripeRequest } from "./stripe.server";

export type PriceKind = "month" | "year" | "once" | "metered" | "metered_seat";

const PRICE_COLUMN: Record<PriceKind, string> = {
  month: "stripe_price_id_month",
  year: "stripe_price_id_year",
  once: "stripe_price_id_once",
  metered: "stripe_price_id_metered",
  metered_seat: "stripe_price_id_metered_seat",
};

const AMOUNT_COLUMN: Record<PriceKind, string> = {
  month: "price_monthly_cents",
  year: "price_yearly_cents",
  once: "price_once_cents",
  metered: "metered_unit_price_cents",
  metered_seat: "metered_seat_price_cents",
};

export type BillingPlanRow = Record<string, any>;

/**
 * Lookup keys of the prices provisioned in the managed payments catalog.
 * These are stable across sandbox and live, so we resolve them at runtime
 * instead of creating new products/prices.
 */
const CATALOG_LOOKUP_KEYS: Record<string, Partial<Record<PriceKind, string>>> = {
  personal_plus: { month: "personal_plus_monthly", year: "personal_plus_yearly" },
  personal_plus_lifetime: { once: "personal_plus_lifetime_once" },
  business: { month: "business_monthly", year: "business_yearly" },
  business_lifetime: { once: "business_lifetime_once" },
};

/** Resolves a catalog price by its lookup key, if one is configured. */
async function findCatalogPriceId(planCode: string, kind: PriceKind): Promise<string | null> {
  const lookupKey = CATALOG_LOOKUP_KEYS[planCode]?.[kind];
  if (!lookupKey) return null;
  const res = await stripeRequest<{ data: Array<{ id: string }> }>(
    `/prices?lookup_keys[0]=${encodeURIComponent(lookupKey)}&limit=1&active=true`,
    { method: "GET" },
  );
  return res.data?.[0]?.id ?? null;
}

/** Meter event names per plan/kind — usage is reported against these. */
export function meterEventName(planCode: string, kind: PriceKind): string {
  return `${planCode}_${kind}`.replace(/[^a-z0-9_]/gi, "_").toLowerCase();
}

/**
 * Stripe API versions from 2025-03-31 require metered prices to be backed by a
 * billing meter, so look one up by event name and create it on first use.
 */
async function ensureMeter(eventName: string, displayName: string): Promise<string> {
  const existing = await stripeRequest<{ data: Array<{ id: string; event_name: string; status: string }> }>(
    "/billing/meters?limit=100",
    { method: "GET" },
  );
  const match = existing.data?.find((m) => m.event_name === eventName && m.status !== "inactive");
  if (match) return match.id;

  const meter = await stripeRequest<{ id: string }>("/billing/meters", {
    params: {
      display_name: displayName,
      event_name: eventName,
      default_aggregation: { formula: "last" },
      customer_mapping: { type: "by_id", event_payload_key: "stripe_customer_id" },
      value_settings: { event_payload_key: "value" },
    },
  });
  return meter.id;
}

async function ensureProduct(plan: BillingPlanRow, admin: any): Promise<string> {
  const existing = plan["stripe_product_id"] as string | undefined;
  if (existing) return existing;
  const product = await stripeRequest<{ id: string }>("/products", {
    params: {
      name: `SpendZen ${plan["name"]} (${plan["audience"]})`,
      description: plan["tagline"] ?? undefined,
      metadata: { plan_code: plan["code"] },
    },
  });
  await admin.from("billing_plans").update({ stripe_product_id: product.id }).eq("code", plan["code"]);
  plan["stripe_product_id"] = product.id;
  return product.id;
}

/** Returns a Stripe price id for the plan/kind, creating it on first use. */
export async function ensurePriceId(plan: BillingPlanRow, kind: PriceKind, admin: any): Promise<string> {
  const column = PRICE_COLUMN[kind];
  const cached = plan[column] as string | null | undefined;
  if (cached) return cached;

  const catalogPriceId = await findCatalogPriceId(String(plan["code"]), kind);
  if (catalogPriceId) {
    await admin.from("billing_plans").update({ [column]: catalogPriceId }).eq("code", plan["code"]);
    plan[column] = catalogPriceId;
    return catalogPriceId;
  }

  const amount = Number(plan[AMOUNT_COLUMN[kind]] ?? 0);
  if (amount <= 0) throw new Error(`Plan ${plan["code"]} has no price configured for "${kind}"`);

  const product = await ensureProduct(plan, admin);
  const currency = String(plan["currency"] ?? "USD").toLowerCase();

  const params: Record<string, unknown> = {
    product,
    currency,
    unit_amount: amount,
    metadata: { plan_code: plan["code"], kind },
  };
  if (kind === "month") params["recurring"] = { interval: "month" };
  if (kind === "year") params["recurring"] = { interval: "year" };
  if (kind === "metered" || kind === "metered_seat") {
    const nickname = kind === "metered_seat" ? "Seats" : "Subscriptions tracked";
    const meter = await ensureMeter(
      meterEventName(String(plan["code"]), kind),
      `SpendZen ${plan["name"]} — ${nickname}`,
    );
    params["recurring"] = { interval: "month", usage_type: "metered", meter };
    params["nickname"] = nickname;
  }

  const price = await stripeRequest<{ id: string }>("/prices", { params });
  await admin.from("billing_plans").update({ [column]: price.id }).eq("code", plan["code"]);
  plan[column] = price.id;
  return price.id;
}