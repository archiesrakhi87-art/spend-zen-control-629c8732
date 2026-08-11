import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { planLimitMessage } from "./billing-constants";

const accountIdSchema = z.object({ account_id: z.string().uuid() });

export const listSubscriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => accountIdSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { data: rows, error } = await context.supabase
      .from("subscriptions")
      .select("*")
      .eq("account_id", data.account_id)
      .order("next_renewal_date", { ascending: true, nullsFirst: false });
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

const upsertSchema = z.object({
  id: z.string().uuid().optional(),
  account_id: z.string().uuid(),
  vendor: z.string().trim().min(1).max(120),
  cost_cents: z.number().int().min(0).max(1_000_000_00),
  currency: z.string().length(3).default("USD"),
  billing_cycle: z.enum(["monthly", "yearly", "quarterly", "weekly", "custom"]),
  category: z.string().trim().min(1).max(60),
  status: z.enum(["active", "trial", "paused", "cancelled"]),
  next_renewal_date: z.string().nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export const upsertSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => upsertSchema.parse(d))
  .handler(async ({ data, context }) => {
    const payload = {
      account_id: data.account_id,
      vendor: data.vendor,
      cost_cents: data.cost_cents,
      currency: data.currency,
      billing_cycle: data.billing_cycle,
      category: data.category,
      status: data.status,
      next_renewal_date: data.next_renewal_date || null,
      notes: data.notes || null,
      owner_user_id: context.userId,
      created_by: context.userId,
    };
    if (data.id) {
      const { data: row, error } = await context.supabase
        .from("subscriptions")
        .update(payload)
        .eq("id", data.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return row;
    }
    const { data: row, error } = await context.supabase
      .from("subscriptions")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(planLimitMessage(error.message) ?? error.message);
    return row;
  });

export const deleteSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("subscriptions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const markSubscriptionUsed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("subscriptions")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", data.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });