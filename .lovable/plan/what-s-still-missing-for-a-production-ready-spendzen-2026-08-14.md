# What's still missing for a production-ready SpendZen

Billing, auth, subscription inventory, dashboard, insights, pricing, legal pages and the Stripe webhook log are already built. The gaps below are what stand between the current app and a real launch.

## 1. Team & household management (highest priority)
Today a workspace is effectively single-user; roles exist in the database but there is no UI to use them.
- Members page: list members, roles, pending invites.
- Invite by email with a signed invite link and accept flow.
- Change role / remove member, restricted to Owner and Admin.
- Seat counting wired to the paid seat limits already enforced in the database.

## 2. Approval workflow (Business only)
- Request-to-add flow when a non-approver adds a subscription.
- Approvals queue with approve/deny plus a note.
- Full history of each decision, visible to Admins.

## 3. Cost allocation & reports (Business only)
- Cost centers / teams, assign a subscription's spend across them.
- Allocation report by cost center and owner.
- CSV export, and PDF export for the report view.

## 4. Notifications that actually send
Preferences save today, but nothing is delivered.
- Transactional email provider connected for renewal reminders and price-increase alerts.
- Scheduled daily job that evaluates thresholds and queues messages.
- In-app notification centre (bell + unread list) sharing the same notifications table.
- Unsubscribe / per-channel opt-out.

## 5. Audit log
- Record role changes, billing changes, approvals and deletions with actor and timestamp.
- Admin-visible audit page with filters, plus export for Business tiers.

## 6. Account & session security
- Active-session list with revoke.
- Optional MFA (TOTP).
- Password change and email change flows in Settings.
- Rate limiting on auth and public API endpoints.

## 7. Subscription data quality
- Price-change history so increase alerts have something to compare against.
- Duplicate detection surfaced as an action, not just a flag.
- Bulk import from CSV (a realistic stand-in until email scanning ships).
- Currency support if non-USD markets matter.

## 8. Launch operations
- Error monitoring and uptime alerting.
- Scheduled job runner in production for renewals and metered usage reporting.
- Backups / restore check on the database.
- Legal copy reviewed by a lawyer; cookie/consent notice if analytics are added.
- Product analytics on signup, activation and upgrade funnels.
- SEO/OG polish and a real support contact route.

## Suggested build order
1. Members & invites (unblocks seats, household, approvals)
2. Notifications delivery + in-app centre
3. Approvals + audit log
4. Cost allocation + exports
5. Security hardening (sessions, MFA, rate limits)
6. Launch ops and monitoring

## Rough effort
Roughly 8–12 focused build sessions, with 1–2 (members, notifications) being the largest.
