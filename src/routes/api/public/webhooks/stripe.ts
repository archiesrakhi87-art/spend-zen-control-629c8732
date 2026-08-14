import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/webhooks/stripe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        const signatureHeader = request.headers.get("stripe-signature");
        const { verifyStripeWebhook } = await import("@/lib/stripe.server");
        const { recordWebhookDelivery } = await import("@/lib/webhook-log.server");

        let event: any;
        try {
          event = await verifyStripeWebhook(rawBody, signatureHeader);
        } catch (err) {
          console.error("Stripe webhook rejected:", (err as Error).message);
          await recordWebhookDelivery({
            signature_header: signatureHeader,
            signature_valid: false,
            status: "rejected",
            error_message: (err as Error).message,
          });
          return new Response("Invalid signature", { status: 401 });
        }

        const base = {
          event_id: event?.id ?? null,
          event_type: event?.type ?? null,
          livemode: typeof event?.livemode === "boolean" ? event.livemode : null,
          signature_header: signatureHeader,
          signature_valid: true,
          account_id:
            event?.data?.object?.metadata?.account_id ?? event?.data?.object?.client_reference_id ?? null,
        };

        try {
          const { handleStripeEvent } = await import("@/lib/billing.server");
          await handleStripeEvent(event);
        } catch (err) {
          console.error("Stripe webhook handler failed:", err);
          await recordWebhookDelivery({ ...base, status: "failed", error_message: (err as Error).message });
          return new Response("Handler error", { status: 500 });
        }

        await recordWebhookDelivery({ ...base, status: "processed" });
        return new Response("ok", { status: 200 });
      },
    },
  },
});