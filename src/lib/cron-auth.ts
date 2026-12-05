/**
 * Accepts either Vercel Cron's auto-injected `Authorization: Bearer $CRON_SECRET`
 * header (used for the GET requests Vercel Cron Jobs send) or a manual
 * `x-cron-secret: $CRON_SECRET` header (for POSTing from an external scheduler
 * or testing by hand). Both compare against the same `CRON_SECRET` env var.
 */
export function isAuthorizedCronRequest(request: Request): boolean {
  const expected = process.env["CRON_SECRET"];
  if (!expected) return false;

  const bearer = request.headers.get("authorization");
  if (bearer === `Bearer ${expected}`) return true;

  const custom = request.headers.get("x-cron-secret");
  return custom === expected;
}
