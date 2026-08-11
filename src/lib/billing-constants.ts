/** Shared, non-secret billing constants. Safe to import from the browser. */

export const PLAN_CODES = {
  personalFree: "personal_free",
  personalPayg: "personal_payg",
  personalPlus: "personal_plus",
  personalPlusLifetime: "personal_plus_lifetime",
  businessFree: "business_free",
  businessPayg: "business_payg",
  business: "business",
  businessLifetime: "business_lifetime",
  businessEnterprise: "business_enterprise",
} as const;

export const FREE_PLAN_BY_AUDIENCE: Record<string, string> = {
  personal: PLAN_CODES.personalFree,
  business: PLAN_CODES.businessFree,
};

/** Units included before metered billing starts. */
export const METERED_FREE_SUBSCRIPTIONS = 5;
export const METERED_FREE_SEATS = 1;

export const ENTERPRISE_MAILTO = "mailto:hello@spendzen.app?subject=Enterprise%20inquiry";

/** sessionStorage key used to resume a checkout started from the public pricing page. */
export const PENDING_CHECKOUT_KEY = "spendzen.pending_checkout";

export const BILLING_INTERVALS = ["month", "year", "one_time", "metered", "custom"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export type CheckoutInterval = "month" | "year" | "one_time" | "metered";

/** Statuses that mean the workspace is in a payment-failure grace period. */
export const GRACE_STATUSES = ["past_due", "unpaid"] as const;

export const PLAN_LIMIT_ERRORS = {
  subscriptions: "PLAN_LIMIT_SUBSCRIPTIONS",
  seats: "PLAN_LIMIT_SEATS",
} as const;

export const PLAN_LIMIT_MESSAGES = {
  [PLAN_LIMIT_ERRORS.subscriptions]:
    "You've reached your plan's subscription limit. Upgrade to keep adding subscriptions.",
  [PLAN_LIMIT_ERRORS.seats]: "You've reached your plan's member limit. Upgrade to add more people.",
} as const;

export function planLimitMessage(message: string): string | null {
  for (const key of Object.values(PLAN_LIMIT_ERRORS)) {
    if (message.includes(key)) return PLAN_LIMIT_MESSAGES[key];
  }
  return null;
}