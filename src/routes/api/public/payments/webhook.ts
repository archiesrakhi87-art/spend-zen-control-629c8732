import { createFileRoute } from "@tanstack/react-router";
import { verifyWebhook, type PaddleEnv } from "@/lib/paddle.server";

/** Managed payments webhook endpoint (registered automatically by Lovable). */
export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        const env: PaddleEnv = url.searchParams.get("env") === "live" ? "live" : "sandbox";
        const rawBody = await request.text();
        const signatureHeader = request.headers.get("Paddle-Signature");
        const { recordWebhookDelivery } = await import("@/lib/webhook-log.server");

        let event: any;
        try {
          event = await verifyWebhook(rawBody, signatureHeader, env);
        } catch (err) {
          console.error("Payments webhook rejected:", (err as Error).message);
          await recordWebhookDelivery({
            signature_header: signatureHeader,
            signature_valid: false,
            status: "rejected",
            error_message: (err as Error).message,
          });
          return new Response("Invalid signature", { status: 401 });
        }

        const base = {
          event_id: event?.event_id ?? null,
          event_type: event?.event_type ?? null,
          livemode: env === "live",
          signature_header: signatureHeader,
          signature_valid: true,
          account_id: event?.data?.custom_data?.account_id ?? null,
        };

        try {
          const { handlePaddleEvent } = await import("@/lib/billing.server");
          await handlePaddleEvent(event, env);
        } catch (err) {
          console.error("Payments webhook handler failed:", err);
          await recordWebhookDelivery({ ...base, status: "failed", error_message: (err as Error).message });
          return new Response("Handler error", { status: 500 });
        }

        await recordWebhookDelivery({ ...base, status: "processed" });
        return new Response("ok", { status: 200 });
      },
    },
  },
});
