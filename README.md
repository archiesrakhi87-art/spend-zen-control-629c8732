# Subscription Sense

Build a dual-mode Subscription Spend Management web app called "SpendZen" (rename if you like) that helps both SMBs and individuals/households track, control, and optimize recurring subscription spend — SaaS, OTT, cloud, utilities, and consumer services — from one unified platform, without requiring bank account linking.

Positioning (bake this into the landing page copy): Most subscription trackers force you to connect your bank account to a third party. SubSense doesn't require that — track everything through quick manual entry or optional email-receipt scanning, so you stay in control of what's shared. This is the core selling point on the landing page, not a footnote.

Use React + Tailwind CSS for the frontend and Supabase for auth, database, storage, and row-level security. Integrate Stripe for billing/monetization. The app must feel polished, fast, and trustworthy — this handles people's financial data, so visual confidence and clarity matter as much as functionality.

1. Core Concept & Modes

At signup, the user chooses a mode:

Business mode — for SMB finance managers, admins, approvers, and team leads

Personal/Household mode — for individuals and families

Both modes share the same core engine (subscription inventory, alerts, analytics) but branch into different roles, workflows, and UI framing. Support a clean account-switcher so a user can hold both a business and a personal workspace under one login.

2. User Roles

Business mode: Owner/Admin, Finance Manager, Approver, Team Lead, Team Member — with role-based permissions (RBAC) enforced at the database level, not just the UI.

Personal mode: Household Manager, Household Member — members can be invited by email and see only what they're granted access to.

3. Core Screens

Landing/marketing page — leads with the "no bank-linking required" positioning, clear pricing table, "Start free trial" CTA, social proof section, FAQ.

Onboarding flow — mode selection → account setup → guided first subscription entry (manual or email-connect) → notification preferences. Under 5 steps; show progress. First-run empty state on the dashboard should show a friendly illustration + single clear CTA ("Add your first subscription") rather than a blank table — this is the moment new users decide whether the app is worth their time.

Dashboard (home) — summary cards (total monthly/annual spend, upcoming renewals, potential savings flagged), spend trend chart, renewal calendar strip.

Subscriptions inventory — searchable/filterable table or card view: vendor, cost, billing cycle, category, owner (team/family member), status, next renewal date. Manual add/edit now; email-parsing import stubbed as "coming soon."

Billing analysis / Insights — spend-by-category and spend-by-owner breakdowns, duplicate/unused subscription flags, savings recommendations.

Approval workflow (Business only) — queue of pending subscription requests, approve/deny with notes, full audit history.

Cost allocation & reports (Business only) — assign spend to teams/cost centers, export downloadable reports (CSV/PDF).

Household view (Personal only) — family member list, per-member subscription breakdown, invite-by-email flow.

Settings — profile, notification preferences (see Notifications below), connected email accounts, team/household member management, billing & plan management, privacy controls, data export/delete, session management.

Upgrade/paywall modals — triggered contextually whenever a free-tier user hits a limit.

Legal pages — Privacy Policy and Terms of Service as real, readable pages (not placeholders). Ask Lovable to draft plain-language starting copy covering: what data is collected, how email-parsing permissions are used and revoked, how payment data is handled (via Stripe, never stored directly), data retention and deletion rights, and contact info for privacy requests. Flag clearly in-app that this is starter copy a lawyer should review before real launch.

4. Notifications

Build notification delivery through email (via Supabase + a transactional email provider like Resend) and in-app notifications for MVP. Users configure thresholds (e.g., "alert me 3 days before renewal," "alert me if a subscription increases by more than 10%") in Settings. Leave push/SMS as a documented future enhancement — don't build it now, but structure the notifications table so channel can be added later without a schema rework.

5. Data Model (Supabase)

Tables: accounts (business or personal, with account_type), users, account_members (role, account_id, user_id), subscriptions (vendor, cost, cycle, category, owner_id, account_id, status, next_renewal_date), approval_requests (status, requested_by, approved_by, notes, timestamps), cost_allocations (team/cost_center, subscription_id, amount), household_members, notifications (channel, threshold_type, threshold_value), audit_log, billing_plans, stripe_customers, stripe_subscriptions. Every table holding user data must have Row-Level Security (RLS) policies scoping access to the account/household the row belongs to.

6. MONETIZATION

Monetize through tiered subscription billing via Stripe Billing (Stripe Checkout for new subscriptions, Stripe Customer Portal for self-serve management, Stripe webhooks to sync plan status into Supabase). Store all prices in the database as configurable values, not hardcoded — this lets you adjust for currency/market later without a rebuild.

Pricing tiers

Personal/Household:

Free — track up to 5 subscriptions, basic renewal alerts, single user

Plus — $4.99/mo or $39/yr — unlimited subscriptions, household invites (up to 4), spend insights & duplicate detection, price-increase alerts

Family — $9.99/mo or $89/yr — unlimited household members, exportable reports, priority support

Business/SMB:

Starter — $19/mo (up to 3 admin seats) — inventory, alerts, basic dashboard

Growth — $49/mo (up to 10 seats) — adds approval workflows, cost allocation, exportable reports

Enterprise — custom pricing — unlimited seats, SSO, dedicated support, audit log export; routes to a "Contact Sales" form, not self-serve checkout

Note: figures above are USD placeholders — swap for your actual target market's currency and price sensitivity before launch. If targeting price-sensitive or non-US markets, consider that your "no bank-linking" positioning is already a natural fit there, since it sidesteps the US-centric bank-aggregator requirement most competitors have.

Monetization mechanics

14-day free trial on paid tiers, card required to start a trial (reduces trial abuse, keeps top-of-funnel low-friction via the always-free tier).

Usage-gated paywalls: hitting a limit (6th subscription, household invite, advanced insights) opens an upgrade modal that explains the unlock, not just the block.

Annual billing discount (~2 months free), toggle on pricing page.

Self-serve plan management via Stripe Customer Portal: upgrade, downgrade, cancel, update payment method, view invoices.

Dunning/failed-payment handling: retries, in-app grace-period banner, automatic downgrade to Free (never suspension) if payment ultimately fails.

Seat-based billing for Business tiers.

Referral incentive (optional): one free month for both referrer and referee on a converted signup.

Out of scope for MVP: automated vendor negotiation, cashback, affiliate commissions from cancellations — future revenue streams, not part of this build.

Monetization UI

Pricing page: 3-column comparison, most-popular tier highlighted, monthly/annual toggle.

Cancellation as easy to find as upgrading — no dark patterns.

Persistent, unobtrusive "You're on the Free plan" indicator with one-click upgrade.

7. SECURITY & COMPLIANCE

Authentication: Supabase Auth with email/password + OAuth (Google, Microsoft) for personal users; SSO (SAML/OIDC) as an Enterprise-tier feature for business. Optional MFA.

Authorization: RBAC enforced via Supabase Row-Level Security — never rely on frontend checks alone.

Encryption: TLS 1.2+ in transit, AES-256 at rest.

Email integration security: OAuth tokens only, never raw credentials. Encrypted refresh tokens, one-click disconnect/revoke, minimum read-only scope requested.

Payment data: never store card numbers — all handling through Stripe (PCI-DSS by design); app stores only Stripe customer/subscription IDs.

Audit logging: approval actions, role changes, and billing changes logged with timestamp + actor, visible to Admins/Owners.

Data privacy controls: in-app data export (JSON/CSV) and account deletion, in line with GDPR access/erasure rights. Pair with the Legal pages above.

Input validation & hardening: sanitize all input, CSRF protection, rate-limit auth/API endpoints, secrets in environment variables only.

Session security: short-lived access tokens with refresh rotation, user-visible active-session list with revoke option in Settings.

8. Design & UX Principles

Clean, trustworthy financial-product aesthetic — confident whitespace, one clear accent color, legible data visualization.

Fully responsive; mobile-first for personal/household flows.

WCAG 2.1 AA accessibility: color contrast, keyboard navigation, screen-reader labels.

Meaningful empty states everywhere, not just onboarding (e.g., "No approvals pending" should look intentional, not broken).

Skeleton loaders instead of blank screens while data loads.

Upgrade prompts should read as helpful suggestions, never dead ends.

MVP build order

Auth + mode selection + onboarding (with proper empty states)

Subscription inventory (manual add/edit) + dashboard

Notifications (email + in-app) + billing analysis/insights

Stripe integration: pricing page, checkout, customer portal, webhook sync, plan-gated limits

Business-only: approval workflow + cost allocation

Personal-only: household view + member invites

Settings, data export/delete, audit log, Legal pages

Polish: accessibility, empty states, responsive QA

Leave email-receipt parsing as a stubbed "Connect your email (coming soon)" element — it's the single riskiest piece from a security/compliance standpoint and deserves its own dedicated build pass rather than being rushed into v1.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://spend-zen-control.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5dade8f2-2d85-4280-9a7d-00978a4e139d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Deploy to Vercel

The project is configured to build for Vercel via the `vercel` Nitro preset in `vite.config.ts` and `vercel.json`.

1. Push this repo to GitHub/GitLab/Bitbucket.
2. Import the repo in [Vercel](https://vercel.com).
3. In the Vercel project settings, add every environment variable from `.env.example`, using the **real** values (never the placeholder text). The URL and key must come from the same backend project:
   - `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_SERVICE_ROLE_KEY`
   - `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `CRON_SECRET`
4. Deploy. Vercel will run `bun run build` and use the Nitro Vercel output.
5. Add your Vercel origin (e.g. `https://<your-vercel-domain>`) to the backend's auth **redirect allow-list**, and set the Site URL to whichever domain is canonical. Without this, Google sign-in and confirmation/reset emails bounce back to the wrong host.
6. Update your Stripe webhook endpoint to `https://<your-vercel-domain>/api/public/webhooks/stripe` and copy the new signing secret into Vercel's `STRIPE_WEBHOOK_SECRET`.

### Troubleshooting: sign-in fails on Vercel

If clicking "Continue with Google" lands on `your-project.supabase.co` with
`DNS_PROBE_FINISHED_NXDOMAIN`, the build was compiled with the placeholder
`VITE_SUPABASE_URL` from `.env.example`. Set the real value in Vercel and
redeploy **with the build cache disabled** — `VITE_*` variables are inlined at
build time, so editing them without rebuilding changes nothing.

If the sign-in page reports that the backend URL and publishable key do not
match, one of the `*_URL` values belongs to a different backend project than
the `*_PUBLISHABLE_KEY` values. Replace all four values as one matching set in
Vercel, apply them to the environment being deployed, and redeploy without the
build cache. A local `.env` file is ignored by Vercel and is not uploaded.

If sign-in works but redirects to the wrong domain, the Vercel origin is
missing from the backend auth redirect allow-list (step 5).

Note: Lovable Cloud (Supabase) remains the backend, so auth, database, and storage continue to work on Vercel. `SUPABASE_SERVICE_ROLE_KEY` and the database password are not retrievable on Lovable Cloud, so a fully independent Vercel deployment needs its own backend project. The Lovable-managed site at https://spend-zen-control.lovable.app can stay published or be unpublished once the Vercel domain becomes canonical.
