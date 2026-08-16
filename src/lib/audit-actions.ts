/** Canonical audit action names and their human labels. */

export const AUDIT_ACTIONS = {
  memberInvited: "member.invited",
  memberInviteRevoked: "member.invite_revoked",
  memberJoined: "member.joined",
  memberRoleChanged: "member.role_changed",
  memberRemoved: "member.removed",

  subscriptionCreated: "subscription.created",
  subscriptionUpdated: "subscription.updated",
  subscriptionDeleted: "subscription.deleted",
  subscriptionMarkedUsed: "subscription.marked_used",

  approvalRequested: "approval.requested",
  approvalApproved: "approval.approved",
  approvalDeclined: "approval.declined",
  approvalCancelled: "approval.cancelled",
  approvalThresholdChanged: "approval.threshold_changed",

  billingCheckoutStarted: "billing.checkout_started",
  billingPortalOpened: "billing.portal_opened",
  billingPlanChanged: "billing.plan_changed",

  workspaceDeletionRequested: "workspace.deletion_requested",
  workspaceDeletionCancelled: "workspace.deletion_cancelled",
  notificationPrefChanged: "workspace.notification_pref_changed",
} as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[keyof typeof AUDIT_ACTIONS];

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  [AUDIT_ACTIONS.memberInvited]: "Invitation sent",
  [AUDIT_ACTIONS.memberInviteRevoked]: "Invitation revoked",
  [AUDIT_ACTIONS.memberJoined]: "Member joined",
  [AUDIT_ACTIONS.memberRoleChanged]: "Role changed",
  [AUDIT_ACTIONS.memberRemoved]: "Member removed",
  [AUDIT_ACTIONS.subscriptionCreated]: "Subscription added",
  [AUDIT_ACTIONS.subscriptionUpdated]: "Subscription updated",
  [AUDIT_ACTIONS.subscriptionDeleted]: "Subscription deleted",
  [AUDIT_ACTIONS.subscriptionMarkedUsed]: "Marked as used",
  [AUDIT_ACTIONS.approvalRequested]: "Approval requested",
  [AUDIT_ACTIONS.approvalApproved]: "Request approved",
  [AUDIT_ACTIONS.approvalDeclined]: "Request declined",
  [AUDIT_ACTIONS.approvalCancelled]: "Request cancelled",
  [AUDIT_ACTIONS.approvalThresholdChanged]: "Approval threshold changed",
  [AUDIT_ACTIONS.billingCheckoutStarted]: "Checkout started",
  [AUDIT_ACTIONS.billingPortalOpened]: "Billing portal opened",
  [AUDIT_ACTIONS.billingPlanChanged]: "Plan changed",
  [AUDIT_ACTIONS.workspaceDeletionRequested]: "Workspace deletion requested",
  [AUDIT_ACTIONS.workspaceDeletionCancelled]: "Workspace deletion cancelled",
  [AUDIT_ACTIONS.notificationPrefChanged]: "Notification preference changed",
};

export const AUDIT_CATEGORIES = [
  { value: "all", label: "All activity", prefix: "" },
  { value: "member", label: "Members", prefix: "member." },
  { value: "subscription", label: "Subscriptions", prefix: "subscription." },
  { value: "approval", label: "Approvals", prefix: "approval." },
  { value: "billing", label: "Billing", prefix: "billing." },
  { value: "workspace", label: "Workspace", prefix: "workspace." },
] as const;

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

/** Human-readable group for an action, derived from its "<group>.<verb>" name. */
export function auditActionCategory(action: string): string {
  const match = AUDIT_CATEGORIES.find((c) => c.prefix && action.startsWith(c.prefix));
  return match ? match.label : "Other";
}
