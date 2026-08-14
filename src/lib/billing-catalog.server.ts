/** Server-only: lazily provisions Paddle products/prices from the billing_plans catalog. */
import { gatewayFetch, type PaddleEnv } from "./paddle.server";
import { TRIAL_DAYS } from "./billing-constants";

export type PriceKind = "month" | "year" | "once" | "metered" | "metered_seat";

const PRICE_COLUMN: Record<PriceKind, string> = {
  month: "paddle_price_id_month",
  year: "paddle_price_id_year",
  once: "paddle_price_id_once",
  metered: "paddle_price_id_metered",
  metered_seat: "paddle_price_id_metered_seat",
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
  personal_payg: { metered: "personal_payg_subscription_monthly" },
  business_payg: { metered_seat: "business_payg_seat_monthly", metered: "business_payg_subscription_monthly" },
};

/** Resolves a catalog price by its stable external_id, if one is configured. */
async function findCatalogPriceId(
  env: PaddleEnv,
  planCode: string,
  kind: PriceKind,
): Promise<string | null> {
  const lookupKey = CATALOG_LOOKUP_KEYS[planCode]?.[kind];
  if (!lookupKey) return null;
  const result = await gatewayFetch<{ data?: Array<{ id: string; trial_period?: unknown }> }>(
    env,
    `/prices?external_id=${encodeURIComponent(lookupKey)}`,
  );
  const price = result.data?.[0];
  if (!price) return null;
  // Recurring catalog prices predate trials — backfill the trial on first use.
  if ((kind === "month" || kind === "year") && !price.trial_period) {
    try {
      await gatewayFetch(env, `/prices/${price.id}`, {
        method: "PATCH",
        body: { trial_period: TRIAL_PERIOD },
      });
    } catch (err) {
      console.error("Could not backfill trial period:", (err as Error).message);
    }
  }
  return price.id;
}

const TRIAL_PERIOD = { interval: "day", frequency: TRIAL_DAYS } as const;

async function ensureProduct(
  env: PaddleEnv,
  plan: BillingPlanRow,
  admin: any,
): Promise<string> {
  const existing = plan["paddle_product_id"] as string | undefined;
  if (existing) return existing;

  const product = await gatewayFetch<{ data: { id: string } }>(env, "/products", {
    body: {
      name: `SpendZen ${plan["name"]} (${plan["audience"]})`,
      description: plan["tagline"] ?? undefined,
      tax_category: "standard",
      type: "standard",
    },
  });
  await admin.from("billing_plans").update({ paddle_product_id: product.data.id }).eq("code", plan["code"]);
  plan["paddle_product_id"] = product.data.id;
  return product.data.id;
}

/** Returns a Paddle price id for the plan/kind, resolving from the managed catalog on first use. */
export async function ensurePriceId(
  env: PaddleEnv,
  plan: BillingPlanRow,
  kind: PriceKind,
  admin: any,
): Promise<string> {
  const column = PRICE_COLUMN[kind];
  const cached = plan[column] as string | null | undefined;
  if (cached) return cached;

  const catalogPriceId = await findCatalogPriceId(env, String(plan["code"]), kind);
  if (catalogPriceId) {
    await admin.from("billing_plans").update({ [column]: catalogPriceId }).eq("code", plan["code"]);
    plan[column] = catalogPriceId;
    return catalogPriceId;
  }

  const amount = Number(plan[AMOUNT_COLUMN[kind]] ?? 0);
  if (amount <= 0) throw new Error(`Plan ${plan["code"]} has no price configured for "${kind}"`);

  const productId = await ensureProduct(env, plan, admin);
  const currency = String(plan["currency"] ?? "USD").toUpperCase();

  const body: Record<string, unknown> = {
    product_id: productId,
    unit_price: { amount: String(amount), currency_code: currency },
    tax_mode: "location",
    quantity: { minimum: 1, maximum: 1 },
  };

  if (kind === "month") {
    body["billing_cycle"] = { interval: "month", frequency: 1 };
    body["trial_period"] = TRIAL_PERIOD;
  } else if (kind === "year") {
    body["billing_cycle"] = { interval: "year", frequency: 1 };
    body["trial_period"] = TRIAL_PERIOD;
  } else if (kind === "metered" || kind === "metered_seat") {
    body["billing_cycle"] = { interval: "month", frequency: 1 };
    // Paddle requires a minimum quantity of 1; zero-usage months are handled by
    // pausing the subscription in reportMeteredUsage instead.
    body["quantity"] = { minimum: 1, maximum: 100000 };
  }
  // "once" prices have no billing_cycle in Paddle

  const price = await gatewayFetch<{ data: { id: string } }>(env, "/prices", { body });
  await admin.from("billing_plans").update({ [column]: price.data.id }).eq("code", plan["code"]);
  plan[column] = price.data.id;
  return price.data.id;
}
