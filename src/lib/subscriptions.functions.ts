import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { planLimitMessage } from "./billing-constants";
import { loadApprovalContext, needsApproval, notifyApprovers } from "./approvals.server";
import { recordAudit } from "./audit.server";
import { AUDIT_ACTIONS } from "./audit-actions";

const accountIdSchema = z.object({ account_id: z.string().uuid() });

export const listSubscriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(accountIdSchema)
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
  .validator(upsertSchema)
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
      await recordAudit(context.supabase, {
        account_id: data.account_id,
        actor_user_id: context.userId,
        action: AUDIT_ACTIONS.subscriptionUpdated,
        entity: "subscription",
        entity_id: data.id,
        metadata: { vendor: data.vendor, cost_cents: data.cost_cents, status: data.status },
      });
      return { pending: false as const, subscription: row };
    }

    // Business workspaces on an approvals plan route new spend through the queue
    // whenever the requester can't approve it themselves.
    const approval = await loadApprovalContext(context.supabase, data.account_id, context.userId);
    if (needsApproval(approval, data.cost_cents, data.billing_cycle)) {
      const { data: request, error: reqErr } = await context.supabase
        .from("approval_requests")
        .insert({
          account_id: data.account_id,
          requested_by: context.userId,
          vendor: data.vendor,
          cost_cents: data.cost_cents,
          currency: data.currency,
          billing_cycle: data.billing_cycle,
          category: data.category,
          next_renewal_date: data.next_renewal_date || null,
          notes: data.notes || null,
          status: "pending",
        })
        .select("*")
        .single();
      if (reqErr) throw new Error(reqErr.message);

      await notifyApprovers(context.supabase, {
        accountId: data.account_id,
        requesterId: context.userId,
        vendor: data.vendor,
        requestId: request.id,
      });
      await recordAudit(context.supabase, {
        account_id: data.account_id,
        actor_user_id: context.userId,
        action: AUDIT_ACTIONS.approvalRequested,
        entity: "approval_request",
        entity_id: request.id,
        metadata: { vendor: data.vendor, cost_cents: data.cost_cents },
      });
      return { pending: true as const, request };
    }

    const { data: row, error } = await context.supabase
      .from("subscriptions")
      .insert(payload)
      .select()
      .single();
    if (error) throw new Error(planLimitMessage(error.message) ?? error.message);
    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: AUDIT_ACTIONS.subscriptionCreated,
      entity: "subscription",
      entity_id: row.id,
      metadata: { vendor: data.vendor, cost_cents: data.cost_cents, billing_cycle: data.billing_cycle },
    });
    return { pending: false as const, subscription: row };
  });

export const deleteSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: existing } = await context.supabase
      .from("subscriptions")
      .select("id, account_id, vendor, cost_cents")
      .eq("id", data.id)
      .maybeSingle();
    const { error } = await context.supabase.from("subscriptions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    if (existing) {
      await recordAudit(context.supabase, {
        account_id: existing.account_id,
        actor_user_id: context.userId,
        action: AUDIT_ACTIONS.subscriptionDeleted,
        entity: "subscription",
        entity_id: existing.id,
        metadata: { vendor: existing.vendor, cost_cents: existing.cost_cents },
      });
    }
    return { ok: true };
  });

export const markSubscriptionUsed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase
      .from("subscriptions")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", data.id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    await recordAudit(context.supabase, {
      account_id: row.account_id,
      actor_user_id: context.userId,
      action: AUDIT_ACTIONS.subscriptionMarkedUsed,
      entity: "subscription",
      entity_id: row.id,
      metadata: { vendor: row.vendor },
    });
    return row;
  });