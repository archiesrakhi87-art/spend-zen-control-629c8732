import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { listAudit } from "./audit.server";

export const listAuditLog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ account_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: membership } = await context.supabase
      .from("account_members")
      .select("role")
      .eq("account_id", data.account_id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!membership) throw new Error("Not a member of this workspace");
    const { AUDIT_VIEWER_ROLES } = await import("./roles");
    if (!(AUDIT_VIEWER_ROLES as string[]).includes(membership.role)) {
      return { authorized: false as const, entries: [] };
    }
    return { authorized: true as const, entries: await listAudit(context.supabase, data.account_id) };
  });
