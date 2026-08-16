# Notifications delivery + in-app notification centre

Today preferences save but nothing is ever delivered, and there is no notifications table. This builds the full path: an event evaluator, real email sending, and a bell + unread list in the app.

## What you'll get

- **Renewal reminders** — "Netflix renews in 3 days, $15.99" based on each member's saved days-before threshold.
- **Price-increase alerts** — when a subscription's cost rises by more than the saved percentage.
- **In-app notification centre** — bell icon in the app header with an unread badge, dropdown of recent items, mark-as-read / mark-all-read, and links straight to the subscription.
- **Email delivery** for the same events, using Lovable's managed email on your `spend-zen.live` domain, with per-channel opt-out (turn email off, keep in-app on).
- Bounces, complaints and unsubscribes handled automatically; a recipient who unsubscribes stops receiving emails without any extra work.

Delivered/opened tracking is not available on the platform — only sent, bounced, complained and unsubscribed outcomes are recorded.

## Prerequisite

App email needs the sender domain verified. Step one is configuring email on `spend-zen.live` (DNS records added at your registrar). Until that is verified, in-app notifications work fully and email sends are skipped rather than failing.

## Technical plan

### Database (one named migration)

- `notifications` — `id`, `account_id`, `user_id`, `type` (`renewal_reminder` | `price_increase`), `title`, `body`, `subscription_id`, `read_at`, `created_at`, plus a unique dedupe key (`user_id`, `type`, `subscription_id`, `event_date`) so re-runs never duplicate.
- `subscription_price_history` — `id`, `subscription_id`, `account_id`, `old_cost_cents`, `new_cost_cents`, `changed_at`; written by an `AFTER UPDATE` trigger on `subscriptions` when `cost_cents` changes. This gives price-increase alerts something to compare against.
- Extend `notification_prefs` with a `channel` row per channel already supported (`email`, `in_app`) — no schema change needed, just both rows written from Settings.
- GRANTs + RLS for every new table: members read their own notifications (`user_id = auth.uid()`), updates limited to `read_at`; price history readable by account members; `service_role` full access for the evaluator.

### Evaluator

- `src/lib/notifications.server.ts` — `runNotificationSweep()`: loads active subscriptions with prefs per member, computes due renewal reminders and price increases, inserts deduped `notifications` rows, then sends email for each recipient whose `email` channel is enabled.
- New cron route `src/routes/api/public/cron/notifications.ts`, guarded by the existing `x-cron-secret` pattern, daily.

### Email

- `email_domain--scaffold_transactional_email_templates`, then two React Email templates in `src/lib/email-templates/`: `renewal-reminder` and `price-increase`, styled to the SpendZen palette.
- Sends go through the scaffolded `sendTemplateEmail` helper with an idempotency key derived from the notification id.
- `src/routes/lovable/email/events.ts` receiver to record bounces/complaints/unsubscribes against the member (badge in Members, no app-side suppression logic — Lovable enforces that server-side).

### App code

- `src/lib/notifications.functions.ts` — `listNotifications`, `unreadCount`, `markRead`, `markAllRead` (authenticated server fns, RLS-scoped).
- `src/components/app/NotificationBell.tsx` — popover list, unread badge, polling via TanStack Query; mounted in the authenticated layout header.
- Settings notifications card extended with in-app / email channel toggles per alert type, reusing the existing `upsertNotificationPref` call.

## Order of work

1. Email domain setup on `spend-zen.live`
2. Migration (notifications, price history + trigger, RLS/GRANTs)
3. Evaluator + cron route
4. Templates + events receiver
5. Bell UI + settings channel toggles
