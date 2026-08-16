import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadApprovalContext, listRequests, notifyApprovers, notifyRequester } from "./approvals.server";
import { recordAudit } from "./audit.server";
import { AUDIT_ACTIONS } from "./audit-actions";
import { planLimitMessage } from "./billing-constants";

const accountInput = z.object({ account_id: z.string().uuid() });

export const getApprovalOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(accountInput)
  .handler(async ({ data, context }) => {
    const ctx = await loadApprovalContext(context.supabase, data.account_id, context.userId);
    const requests = ctx.enabled
      ? await listRequests(context.supabase, data.account_id, context.userId, ctx.canApprove)
      : [];
    return { context: ctx, requests, myUserId: context.userId };
  });

export const createApprovalRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    accountInput.extend({
      vendor: z.string().trim().min(1).max(120),
      cost_cents: z.number().int().min(0).max(1_000_000_00),
      currency: z.string().length(3).default("USD"),
      billing_cycle: z.enum(["monthly", "yearly", "quarterly", "weekly", "custom"]),
      category: z.string().trim().min(1).max(60),
      next_renewal_date: z.string().nullable().optional(),
      notes: z.string().max(1000).nullable().optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const ctx = await loadApprovalContext(context.supabase, data.account_id, context.userId);
    if (!ctx.enabled) throw new Error("Approvals aren't enabled for this workspace.");

    const { data: row, error } = await context.supabase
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
    if (error) throw new Error(error.message);

    await notifyApprovers(context.supabase, {
      accountId: data.account_id,
      requesterId: context.userId,
      vendor: data.vendor,
      requestId: row.id,
    });
    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: AUDIT_ACTIONS.approvalRequested,
      entity: "approval_request",
      entity_id: row.id,
      metadata: { vendor: data.vendor, cost_cents: data.cost_cents, billing_cycle: data.billing_cycle },
    });

    return row;
  });

export const decideApprovalRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    accountInput.extend({
      request_id: z.string().uuid(),
      decision: z.enum(["approved", "declined"]),
      note: z.string().trim().max(500).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const ctx = await loadApprovalContext(context.supabase, data.account_id, context.userId);
    if (!ctx.canApprove) throw new Error("You don't have permission to decide approval requests.");

    const { data: request, error: readErr } = await context.supabase
      .from("approval_requests")
      .select("*")
      .eq("id", data.request_id)
      .eq("account_id", data.account_id)
      .maybeSingle();
    if (readErr) throw new Error(readErr.message);
    if (!request) throw new Error("Request not found");
    if (request.status !== "pending") throw new Error("This request has already been decided.");

    let subscriptionId: string | null = null;
    if (data.decision === "approved") {
      const { data: sub, error: subErr } = await context.supabase
        .from("subscriptions")
        .insert({
          account_id: data.account_id,
          vendor: request.vendor,
          cost_cents: request.cost_cents,
          currency: request.currency,
          billing_cycle: request.billing_cycle,
          category: request.category,
          status: "active",
          next_renewal_date: request.next_renewal_date,
          notes: request.notes,
          owner_user_id: request.requested_by,
          created_by: context.userId,
        })
        .select("id")
        .single();
      if (subErr) throw new Error(planLimitMessage(subErr.message) ?? subErr.message);
      subscriptionId = sub.id;
    }

    const { error: updErr } = await context.supabase
      .from("approval_requests")
      .update({
        status: data.decision,
        decided_by: context.userId,
        decision_note: data.note || null,
        decided_at: new Date().toISOString(),
        subscription_id: subscriptionId,
      })
      .eq("id", data.request_id);
    if (updErr) throw new Error(updErr.message);

    await notifyRequester({
      accountId: data.account_id,
      requesterId: request.requested_by,
      vendor: request.vendor,
      approved: data.decision === "approved",
      note: data.note ?? null,
    });
    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: data.decision === "approved" ? AUDIT_ACTIONS.approvalApproved : AUDIT_ACTIONS.approvalDeclined,
      entity: "approval_request",
      entity_id: data.request_id,
      metadata: { vendor: request.vendor, note: data.note ?? null, subscription_id: subscriptionId },
    });

    return { ok: true, subscription_id: subscriptionId };
  });

export const cancelApprovalRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(accountInput.extend({ request_id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: request } = await context.supabase
      .from("approval_requests")
      .select("id, vendor, status, requested_by")
      .eq("id", data.request_id)
      .eq("account_id", data.account_id)
      .maybeSingle();
    if (!request) throw new Error("Request not found");
    if (request.requested_by !== context.userId) throw new Error("You can only cancel your own requests.");
    if (request.status !== "pending") throw new Error("This request has already been decided.");

    const { error } = await context.supabase
      .from("approval_requests")
      .update({ status: "cancelled" })
      .eq("id", data.request_id);
    if (error) throw new Error(error.message);

    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: AUDIT_ACTIONS.approvalCancelled,
      entity: "approval_request",
      entity_id: data.request_id,
      metadata: { vendor: request.vendor },
    });
    return { ok: true };
  });

export const setApprovalThreshold = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(accountInput.extend({ threshold_cents: z.number().int().min(0).max(1_000_000_00) }))
  .handler(async ({ data, context }) => {
    const ctx = await loadApprovalContext(context.supabase, data.account_id, context.userId);
    if (!ctx.canConfigure) throw new Error("Only owners and admins can change the approval threshold.");

    const { error } = await context.supabase
      .from("accounts")
      .update({ approval_threshold_cents: data.threshold_cents })
      .eq("id", data.account_id);
    if (error) throw new Error(error.message);

    await recordAudit(context.supabase, {
      account_id: data.account_id,
      actor_user_id: context.userId,
      action: AUDIT_ACTIONS.approvalThresholdChanged,
      entity: "account",
      entity_id: data.account_id,
      metadata: { from: ctx.thresholdCents, to: data.threshold_cents },
    });
    return { ok: true, threshold_cents: data.threshold_cents };
  });
