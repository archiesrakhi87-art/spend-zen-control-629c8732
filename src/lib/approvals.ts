/** Shared approvals vocabulary (browser + server safe). */

export const APPROVAL_STATUSES = ["pending", "approved", "declined", "cancelled"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const APPROVAL_STATUS_LABELS: Record<ApprovalStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  declined: "Declined",
  cancelled: "Cancelled",
};

/** Notification types used by the approvals flow. */
export const APPROVAL_NOTIFICATION_TYPES = {
  requested: "approval_requested",
  decided: "approval_decided",
} as const;

export type ApprovalRequestRow = {
  id: string;
  account_id: string;
  requested_by: string;
  requester_name: string | null;
  vendor: string;
  cost_cents: number;
  currency: string;
  billing_cycle: string;
  category: string;
  next_renewal_date: string | null;
  notes: string | null;
  status: ApprovalStatus;
  decided_by: string | null;
  decider_name: string | null;
  decision_note: string | null;
  decided_at: string | null;
  subscription_id: string | null;
  created_at: string;
};

export type ApprovalContext = {
  /** Workspace uses the approvals queue at all (business + plan feature). */
  enabled: boolean;
  /** Caller may approve or decline. */
  canApprove: boolean;
  /** Caller may change the workspace threshold. */
  canConfigure: boolean;
  /** Monthly-equivalent spend at or above which approval is required. */
  thresholdCents: number;
  planHasApprovals: boolean;
  accountType: "business" | "personal";
  role: string | null;
};
