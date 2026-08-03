# Subly: Billing + Notifications, then Mobile

Order confirmed: real payments first, email notifications second, mobile app last. Keeping the current `.lovable.app` address for now.

## Phase 1 — Real payments (lifetime pricing)

- Turn on Lovable's built-in Stripe payments (no Stripe account setup needed to start; a test environment is created immediately so you can run a full purchase without real money).
- Create the two products as one-time purchases: Household lifetime $20, SMB lifetime $50. Enterprise stays a "Contact sales" form.
- Because these are digital products, set up Stripe with full compliance handling so tax, fraud, disputes and buyer support are handled for you.
- Replace the "Billing is coming soon" modal with a real checkout hand-off from the pricing page and from every usage-gated upgrade prompt.
- Add a webhook that records the purchase against the workspace so the account is permanently marked as paid.
- 1-month free trial: workspaces start in trial with a full-access window and a visible countdown; when it ends without purchase, the workspace drops to the free limits (never locked out).
- Plan gates read from the database, so the 5-subscription free cap, household invites and insights unlock automatically after purchase.
- Add a simple "Purchases / receipts" section in Settings.

## Phase 2 — Email notifications

- Set up a sender domain for outgoing email. This needs a domain you own; until one is added, alerts stay in-app only. If you don't have one yet, tell me and I'll point you to the cheapest route.
- Build the alert templates: renewal reminder, price-increase alert, unused-subscription nudge, purchase receipt, household invite.
- A scheduled daily job checks upcoming renewals and price changes against each user's thresholds in Settings and sends matching emails.
- In-app notification bell with unread state, mirroring every email so nothing depends on inbox delivery.

## Phase 3 — Mobile

You have a phone but no build machine or developer account yet, so we do this in two steps.

Step 1 — Installable app (works this week, no accounts, no fees):
- Add an app manifest and icons so Subly can be installed from the phone browser via "Add to Home Screen". It gets its own icon, launches full-screen with no browser bar, and updates automatically.
- You can test this on your device immediately after I ship it.

Step 2 — Google Play listing (only if you want store presence):
- Requires a one-time $25 Google Play developer account and a build service — a phone alone cannot produce the signed bundle Play requires.
- The build is generated in the cloud (a free GitHub Actions workflow), so no laptop is needed; the resulting file is downloaded from that run and uploaded to the Play Console.
- Play also requires a public privacy policy URL (you have one), a store listing, screenshots, and a data-safety declaration. Review typically takes a few days.
- I'll set up the wrapper and the cloud build workflow when you're ready; connecting GitHub is a prerequisite for that step.

## Technical notes

- Payments via Lovable's managed Stripe integration; product prices stored as database rows, not hardcoded, so amounts and currency can change without a rebuild. Only Stripe customer/purchase IDs are stored — no card data.
- Purchase state syncs through a signed webhook endpoint; entitlement checks are enforced in row-level security and server functions, not just the UI.
- Email through Lovable's managed sending with React email templates; scheduled checks run as a database cron job hitting an internal endpoint.
- Mobile step 1 is a manifest-only install (no service worker), which avoids stale-cache problems. Step 2 uses Capacitor plus a GitHub Actions release build.

## Out of scope for now

Email-receipt parsing, SSO/SAML, push and SMS notifications, custom domain.
