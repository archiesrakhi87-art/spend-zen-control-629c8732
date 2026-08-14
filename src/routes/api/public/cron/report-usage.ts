import { createFileRoute } from "@tanstack/react-router";

/** Monthly billing maintenance: metered usage + grace-period expiry. Call with `x-cron-secret: $CRON_SECRET`. */
export const Route = createFileRoute("/api/public/cron/report-usage")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env["CRON_SECRET"];
        const provided = request.headers.get("x-cron-secret");
        if (!expected || !provided || provided !== expected) {
          return new Response("Unauthorized", { status: 401 });
        }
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