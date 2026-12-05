import { createFileRoute } from "@tanstack/react-router";
import { isAuthorizedCronRequest } from "@/lib/cron-auth";

/**
 * Billing maintenance sweep: metered usage reporting + grace-period expiry.
 * Triggered by Vercel Cron (GET, authorized via the `CRON_SECRET` env var) or
 * manually via POST with an `x-cron-secret: $CRON_SECRET` header.
 */
async function runSweep() {
  try {
    const { reportMeteredUsage, expireAllGracePeriods } = await import("@/lib/billing.server");
    const [usage, grace] = await Promise.all([reportMeteredUsage(), expireAllGracePeriods()]);
    return Response.json({ ...usage, ...grace });
  } catch (err) {
    console.error("Usage reporting failed:", err);
    return new Response("Usage reporting failed", { status: 500 });
  }
}

export const Route = createFileRoute("/api/public/cron/report-usage")({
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