import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const checkoutSchema = z.object({
  account_id: z.string().uuid(),
  plan_code: z.string().min(1).max(60),
  interval: z.enum(["month", "year", "one_time", "metered"]),
  origin: z.string().url(),
});

/** Current billing state for a workspace (plan catalog row + subscription status). */
export const getAccountBilling = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ account_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { getBillingSnapshot } = await import("./billing.server");
    return getBillingSnapshot(context.supabase, data.account_id);
  });

/** Creates a Stripe Checkout session for a recurring, lifetime, or metered plan. */
export const createCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(checkoutSchema)
  .handler(async ({ data, context }) => {
    const { startCheckout } = await import("./billing.server");
    return startCheckout({
      supabase: context.supabase,
      userId: context.userId,
      email: (context.claims as any)?.email ?? undefined,
      ...data,
    });
  });

/** Creates a Stripe Customer Portal session for self-serve plan management. */
export const confirmCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ account_id: z.string().uuid(), session_id: z.string().min(10).max(200) }))
  .handler(async ({ data, context }) => {
    const { confirmCheckout } = await import("./billing.server");
    return confirmCheckout(context.supabase, data.account_id, data.session_id);
  });

/** Creates a Stripe Customer Portal session for self-serve plan management. */
export const createPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ account_id: z.string().uuid(), origin: z.string().url() }))
  .handler(async ({ data, context }) => {
    const { startPortal } = await import("./billing.server");
    return startPortal(context.supabase, data.account_id, data.origin);
  });