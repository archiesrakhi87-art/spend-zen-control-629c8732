import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Daily billing maintenance: downgrade workspaces whose seven-day grace period expired. */
export const Route = createFileRoute("/api/public/cron/expire-grace")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authResponse = await authenticateCronRequest(request);
        if (authResponse) return authResponse;
        try {
          const { expireAllGracePeriods } = await import("@/lib/billing.server");
          return Response.json(await expireAllGracePeriods());
        } catch (err) {
          console.error("Grace-period expiry failed:", err);
          return new Response("Grace-period expiry failed", { status: 500 });
        }
      },
    },
  },
});