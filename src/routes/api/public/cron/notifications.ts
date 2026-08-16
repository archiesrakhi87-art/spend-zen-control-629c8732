import { createFileRoute } from "@tanstack/react-router";

/** Daily notification sweep: renewal reminders + price-increase alerts. Call with `x-cron-secret: $CRON_SECRET`. */
export const Route = createFileRoute("/api/public/cron/notifications")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env["CRON_SECRET"];
        const provided = request.headers.get("x-cron-secret");
        if (!expected || !provided || provided !== expected) {
          return new Response("Unauthorized", { status: 401 });
        }
        try {
          const { runNotificationSweep } = await import("@/lib/notifications.server");
          return Response.json(await runNotificationSweep());
        } catch (err) {
          console.error("Notification sweep failed:", err);
          return new Response("Notification sweep failed", { status: 500 });
        }
      },
    },
  },
});
