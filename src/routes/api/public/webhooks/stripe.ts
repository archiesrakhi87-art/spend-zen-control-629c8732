import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/webhooks/stripe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        const { verifyStripeWebhook } = await import("@/lib/stripe.server");

        let event: any;
        try {
          event = await verifyStripeWebhook(rawBody, request.headers.get("stripe-signature"));
        } catch (err) {
          console.error("Stripe webhook rejected:", (err as Error).message);
          return new Response("Invalid signature", { status: 401 });
        }

        try {
          const { handleStripeEvent } = await import("@/lib/billing.server");
          await handleStripeEvent(event);
        } catch (err) {
          console.error("Stripe webhook handler failed:", err);
          return new Response("Handler error", { status: 500 });
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});