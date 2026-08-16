# Approvals workflow + full audit coverage

Turns the Business tier's headline promise into a working feature: subscriptions added by non-approvers go into a queue, approvers accept or decline with a note, and every meaningful action in the workspace lands in the audit log.

## 1. Approval requests

New `approval_requests` table holding the proposed subscription (vendor, cost, cycle, category, renewal date, notes), the requester, status (pending / approved / declined / cancelled), decision maker, decision note and timestamps.

Rules:
- Only Business workspaces on a plan with approvals enabled use the queue. Personal and Free/PAYG workspaces keep the current direct-add behaviour.
- Roles that can approve: Owner, Admin, Finance manager, Approver. Everyone else (Team lead, Member) creates a request instead of a subscription.
- Optional spend threshold per workspace: requests only required above a monthly-equivalent amount (default 0 = always required). Configurable in Settings by Owner/Admin.
- Requesters can cancel their own pending request; approvers can approve or decline with an optional note.
- Approving creates the subscription (plan cap still enforced server-side); declining keeps the record for history.

## 2. Approvals screen

New `/approvals` page in the sidebar, visible only to Business workspaces with the feature:
- Pending tab: card per request with vendor, cost, cycle, requester, submitted date, plus Approve / Decline actions with a note field for approvers.
- History tab: all decided requests with decision, decider and note.
- Non-approvers see their own requests and status only.
- A badge on the sidebar item shows the pending count for approvers.
- Adding a subscription as a non-approver switches the existing dialog's submit into "Submit for approval" with a confirmation toast.
- Plans without approvals see an upgrade prompt instead of the queue.

## 3. Audit coverage

Today only membership events are recorded. Extend `recordAudit` calls to cover:
- Subscriptions: created, updated (with changed fields), deleted, marked used.
- Approvals: requested, approved, declined, cancelled, threshold changed.
- Billing: checkout started, plan changed, cancellation, grace period entered, lifetime purchase (from the webhook handler, attributed to the system when there is no user).
- Workspace: renamed, deletion requested, notification preferences changed.

Audit page updates: labels for the new actions, a type filter (Members / Subscriptions / Approvals / Billing), a date range, and CSV export for plans with export enabled.

## 4. Notifications tie-in

Reuse the existing notifications table so approvers get an in-app notification on a new request and requesters get one on a decision. Email uses the existing preference channels; no new templates beyond a simple approval notice.

## Technical notes

- Migration: `approval_requests` table + `approval_threshold_cents` column on `accounts`, GRANTs for `authenticated` and `service_role`, RLS scoped to workspace membership (read own or all if approver; insert own; update only by approver roles), and an index on `(account_id, status)`.
- New `src/lib/approvals.functions.ts` (auth-protected server fns: list, create, decide, cancel, set threshold) with server-only helpers in `src/lib/approvals.server.ts`; approver-role checks enforced in the handler, not just the UI.
- Role constants extended in `src/lib/roles.ts` (`APPROVER_ROLES`).
- `upsertSubscription` gains a branch that routes to a request when the caller lacks approval rights and the workspace requires it.
- Audit entries written through the existing `recordAudit` helper so nothing new is invented; webhook-side entries use the service-role client with a null actor.
- New route `src/routes/_authenticated/approvals.tsx` with its own `head()` metadata, added to `AppSidebar`.
