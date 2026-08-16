import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { recordAudit } from "./audit.server";
import { AUDIT_ACTIONS } from "./audit-actions";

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

/** Prepares Paddle Checkout data for a recurring, lifetime, or metered plan. */
export const createCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(checkoutSchema)
  .handler(async ({ data, context }) => {
    const { startCheckout } = await import("./billing.server");
    const result = await startCheckout({
      supabase: context.supabase,
      userId: context.userId,
      email: (context.claims as any)?.email ?? undefined,
      ...data,
    });
    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: AUDIT_ACTIONS.billingCheckoutStarted,
      entity: "billing",
      entity_id: data.account_id,
      metadata: { plan_code: data.plan_code, interval: data.interval },
    });
    return result;
  });

/** Lightweight confirmation that the user returned from checkout. Webhooks apply the entitlement. */
export const confirmCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ account_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { confirmCheckout } = await import("./billing.server");
    const result = await confirmCheckout(context.supabase, data.account_id);
    if (result?.plan_code) {
      await recordAudit(context.supabase, {
        account_id: data.account_id,
        actor_user_id: context.userId,
        action: AUDIT_ACTIONS.billingPlanChanged,
        entity: "billing",
        entity_id: data.account_id,
        metadata: { plan_code: result.plan_code },
      });
    }
    return result;
  });

/** Creates a Paddle customer-portal session for self-serve plan management. */
export const createPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ account_id: z.string().uuid(), origin: z.string().url() }))
  .handler(async ({ data, context }) => {
    const { startPortal } = await import("./billing.server");
    const result = await startPortal(context.supabase, data.account_id, data.origin);
    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: AUDIT_ACTIONS.billingPortalOpened,
      entity: "billing",
      entity_id: data.account_id,
    });
    return result;
  });
