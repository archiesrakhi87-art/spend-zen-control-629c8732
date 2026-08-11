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
    params["recurring"] = { interval: "month", usage_type: "metered", aggregate_usage: "last_during_period" };
    params["nickname"] = kind === "metered_seat" ? "Seats" : "Subscriptions tracked";
  }

  const price = await stripeRequest<{ id: string }>("/prices", { params });
  await admin.from("billing_plans").update({ [column]: price.id }).eq("code", plan["code"]);
  plan[column] = price.id;
  return price.id;
}