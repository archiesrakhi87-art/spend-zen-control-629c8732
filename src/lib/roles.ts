/** Shared role vocabulary for workspace membership. */

export const APP_ROLES = [
  "owner",
  "admin",
  "finance_manager",
  "approver",
  "team_lead",
  "member",
  "household_manager",
  "household_member",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export const ROLE_LABELS: Record<AppRole, string> = {
  owner: "Owner",
  admin: "Admin",
  finance_manager: "Finance manager",
  approver: "Approver",
  team_lead: "Team lead",
  member: "Team member",
  household_manager: "Household manager",
  household_member: "Household member",
};

/** Roles that may invite, change roles and remove members. */
export const MEMBER_ADMIN_ROLES: AppRole[] = ["owner", "admin", "household_manager"];

/** Roles that may read the audit log. */
export const AUDIT_VIEWER_ROLES: AppRole[] = ["owner", "admin", "finance_manager", "household_manager"];

/** Roles that may approve or decline subscription requests. */
export const APPROVER_ROLES: AppRole[] = ["owner", "admin", "finance_manager", "approver"];

/** Roles that may change the workspace approval threshold. */
export const APPROVAL_ADMIN_ROLES: AppRole[] = ["owner", "admin"];

export const BUSINESS_ROLES: AppRole[] = ["admin", "finance_manager", "approver", "team_lead", "member"];
export const PERSONAL_ROLES: AppRole[] = ["household_manager", "household_member"];

export function assignableRoles(accountType: "business" | "personal"): AppRole[] {
  return accountType === "business" ? BUSINESS_ROLES : PERSONAL_ROLES;
}

export function roleLabel(role: string): string {
  return ROLE_LABELS[role as AppRole] ?? role;
}

export function canManageMembers(role?: string | null): boolean {
  return !!role && MEMBER_ADMIN_ROLES.includes(role as AppRole);
}

export function canApproveRequests(role?: string | null): boolean {
  return !!role && APPROVER_ROLES.includes(role as AppRole);
}
