import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

/** Monthly billing maintenance: metered usage + grace-period expiry. */
export const Route = createFileRoute("/api/public/cron/report-usage")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authResponse = await authenticateCronRequest(request);
        if (authResponse) return authResponse;
        try {
          const { reportMeteredUsage, expireAllGracePeriods } = await import("@/lib/billing.server");
          const [usage, grace] = await Promise.all([reportMeteredUsage(), expireAllGracePeriods()]);
          return Response.json({ ...usage, ...grace });
        } catch (err) {
          console.error("Usage reporting failed:", err);
          return new Response("Usage reporting failed", { status: 500 });
        }
      },
    },
  },
});