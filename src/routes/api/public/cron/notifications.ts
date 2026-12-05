import { createFileRoute } from "@tanstack/react-router";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";

/**
 * Daily notification sweep: renewal reminders + price-increase alerts.
 * Triggered by Vercel Cron (GET, authorized via the `CRON_SECRET` env var) or
 * manually via POST with an `x-cron-secret: $CRON_SECRET` header.
 */
async function runSweep() {
  try {
    const { runNotificationSweep } = await import("@/lib/notifications.server");
    return Response.json(await runNotificationSweep());
  } catch (err) {
    console.error("Notification sweep failed:", err);
    return new Response("Notification sweep failed", { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/cron/notifications")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        if (!isAuthorizedCronRequest(request)) return new Response("Unauthorized", { status: 401 });
        return runSweep();
      },
      POST: async ({ request }) => {
        if (!isAuthorizedCronRequest(request)) return new Response("Unauthorized", { status: 401 });
        return runSweep();
      },
    },
  },
});
