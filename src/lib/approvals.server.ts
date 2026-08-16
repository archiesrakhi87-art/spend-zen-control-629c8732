/** Server-only helpers for the subscription approvals workflow. */

import { APPROVAL_NOTIFICATION_TYPES, type ApprovalContext, type ApprovalRequestRow } from "./approvals";
import { APPROVAL_ADMIN_ROLES, APPROVER_ROLES } from "./roles";
import { monthlyEquivalent } from "./format";

export const APPROVAL_HISTORY_LIMIT = 200;

/** Resolves whether the workspace uses approvals and what the caller may do. */
export async function loadApprovalContext(
  supabase: any,
  accountId: string,
  userId: string,
): Promise<ApprovalContext> {
  const [{ data: account }, { data: membership }] = await Promise.all([
    supabase
      .from("accounts")
      .select("account_type, approval_threshold_cents, plan:billing_plans(has_approvals)")
      .eq("id", accountId)
      .maybeSingle(),
    supabase
      .from("account_members")
      .select("role")
      .eq("account_id", accountId)
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  if (!account) throw new Error("Workspace not found");
  if (!membership) throw new Error("Not a member of this workspace");

  const role = membership.role as string;
  const planHasApprovals = Boolean(account.plan?.has_approvals);
  const accountType = account.account_type as "business" | "personal";

  return {
    enabled: accountType === "business" && planHasApprovals,
    canApprove: (APPROVER_ROLES as string[]).includes(role),
    canConfigure: (APPROVAL_ADMIN_ROLES as string[]).includes(role),
    thresholdCents: Number(account.approval_threshold_cents ?? 0),
    planHasApprovals,
    accountType,
    role,
  };
}

/** True when the caller must file a request instead of creating the subscription directly. */
export function needsApproval(ctx: ApprovalContext, costCents: number, billingCycle: string): boolean {
  if (!ctx.enabled || ctx.canApprove) return false;
  return monthlyEquivalent(costCents, billingCycle) >= ctx.thresholdCents;
}

/** Reads requests visible to the caller, with requester/decider display names resolved. */
export async function listRequests(
  supabase: any,
  accountId: string,
  userId: string,
  canApprove: boolean,
): Promise<ApprovalRequestRow[]> {
  let query = supabase
    .from("approval_requests")
    .select("*")
    .eq("account_id", accountId)
    .order("created_at", { ascending: false })
    .limit(APPROVAL_HISTORY_LIMIT);
  if (!canApprove) query = query.eq("requested_by", userId);

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as ApprovalRequestRow[];
  const { data: members } = await supabase
    .from("account_members")
    .select("user_id, display_name")
    .eq("account_id", accountId);
  const names = new Map<string, string | null>(
    ((members ?? []) as { user_id: string; display_name: string | null }[]).map((m) => [m.user_id, m.display_name]),
  );

  return rows.map((r) => ({
    ...r,
    requester_name: names.get(r.requested_by) ?? null,
    decider_name: r.decided_by ? (names.get(r.decided_by) ?? null) : null,
  }));
}

/** Notifies every approver in the workspace that a request is waiting. */
export async function notifyApprovers(
  supabase: any,
  params: { accountId: string; requesterId: string; vendor: string; requestId: string },
): Promise<void> {
  try {
    const { data: members } = await supabase
      .from("account_members")
      .select("user_id, role")
      .eq("account_id", params.accountId);
    const approvers = ((members ?? []) as { user_id: string; role: string }[]).filter(
      (m) => (APPROVER_ROLES as string[]).includes(m.role) && m.user_id !== params.requesterId,
    );
    if (approvers.length === 0) return;
    await insertNotifications(
      approvers.map((m) => ({
        account_id: params.accountId,
        user_id: m.user_id,
        type: APPROVAL_NOTIFICATION_TYPES.requested,
        title: `Approval needed for ${params.vendor}`,
        body: `A team member asked to add ${params.vendor}. Review it in Approvals.`,
        event_date: new Date().toISOString().slice(0, 10),
      })),
    );
  } catch (err) {
    console.error("Failed to notify approvers:", err);
  }
}

/** Notifies the requester that their request was decided. */
export async function notifyRequester(params: {
  accountId: string;
  requesterId: string;
  vendor: string;
  approved: boolean;
  note?: string | null;
}): Promise<void> {
  try {
    await insertNotifications([
      {
        account_id: params.accountId,
        user_id: params.requesterId,
        type: APPROVAL_NOTIFICATION_TYPES.decided,
        title: `${params.vendor} was ${params.approved ? "approved" : "declined"}`,
        body: params.note
          ? `${params.approved ? "Approved" : "Declined"}: ${params.note}`
          : `Your request to add ${params.vendor} was ${params.approved ? "approved" : "declined"}.`,
        event_date: new Date().toISOString().slice(0, 10),
      },
    ]);
  } catch (err) {
    console.error("Failed to notify requester:", err);
  }
}

/** Notifications are insert-protected for end users, so write them with the service role. */
async function insertNotifications(rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await (supabaseAdmin as any).from("notifications").insert(rows);
}
