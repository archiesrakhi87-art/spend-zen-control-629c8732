import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Daily notification sweep: renewal reminders + price-increase alerts. */
export const Route = createFileRoute("/api/public/cron/notifications")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authResponse = await authenticateCronRequest(request);
        if (authResponse) return authResponse;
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
