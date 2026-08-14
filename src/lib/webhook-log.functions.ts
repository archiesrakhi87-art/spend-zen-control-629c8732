import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Recent Stripe webhook deliveries — visible to workspace owners/admins only. */
export const listStripeWebhookEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ account_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { listWebhookDeliveries } = await import("./webhook-log.server");
    return listWebhookDeliveries(context.supabase, context.userId, data.account_id);
  });
