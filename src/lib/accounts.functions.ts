import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const listMyAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("account_members")
      .select("role, account:accounts(id, name, account_type, plan_code, created_at, deletion_requested_at)")
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return (data ?? [])
      .filter((r: any) => r.account)
      .map((r: any) => ({ ...r.account, role: r.role }));
  });

const createSchema = z.object({
  name: z.string().trim().min(1).max(80),
  account_type: z.enum(["business", "personal"]),
});

export const createAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => createSchema.parse(d))
  .handler(async ({ data, context }) => {
    const plan_code = data.account_type === "business" ? "business_starter" : "personal_free";
    const { data: acct, error } = await context.supabase
      .from("accounts")
      .insert({ name: data.name, account_type: data.account_type, plan_code, created_by: context.userId })
      .select("id, name, account_type, plan_code")
      .single();
    if (error) throw new Error(error.message);
    const role = data.account_type === "business" ? "owner" : "household_manager";
    const { error: mErr } = await context.supabase
      .from("account_members")
      .insert({ account_id: acct.id, user_id: context.userId, role });
    if (mErr) throw new Error(mErr.message);
    return acct;
  });

export const listAccountMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ account_id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("account_members")
      .select("id, user_id, role, display_name, created_at")
      .eq("account_id", data.account_id)
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return rows ?? [];
  });