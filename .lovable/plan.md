# Subly — Production Readiness & Mobile Roadmap

## Current status

- Web app is **published and publicly accessible** at `https://spend-zen-control.lovable.app` with public visibility.
- Security scan is clean (0 findings across all scanners as of last run).
- Core MVP is functional: landing, auth, onboarding, dashboard, subscription inventory, insights, settings, pricing, privacy, terms.
- Billing is currently **stubbed**: the pricing page shows "$20 lifetime" and "$50 lifetime" plans, but clicking the CTA opens a "Billing is coming soon" modal. Stripe is not connected yet.

## What is still missing to be a "live running" production web app

A published URL is live, but a production-ready SaaS needs a few more layers. Here is the checklist in priority order:

### 1. Real billing & monetization
- Connect Stripe Checkout + Customer Portal so the "Start 1-month free trial" buttons actually charge.
- Create Stripe products/prices for:
  - Household Lifetime ($20)
  - Business Lifetime ($50)
  - Enterprise (custom)
- Build webhook handler (`/api/public/stripe-webhook`) to sync subscription status, trial end, and cancellations into the `billing_plans` / `stripe_subscriptions` table.
- Enforce plan limits at the server level (e.g. block the 6th subscription on Free, gate household invites, etc.).
- Show dunning/grace-period banner if payment fails.

### 2. Email delivery for notifications
- The notification preferences UI stores thresholds, but no emails are sent.
- Add a transactional email provider (Resend, SendGrid, or Postmark) and a server function that sends renewal and price-increase alerts.
- Add a Supabase cron job or database function that triggers the send function daily.

### 3. Missing business-mode features
- Approval workflow: request queue, approve/deny with notes.
- Cost allocation & reporting: assign spend to teams/cost centers, export CSV/PDF.
- These are listed in the plan but not yet implemented.

### 4. Missing personal-mode features
- Household invite by email flow.
- Per-member subscription breakdown.
- The member list UI exists but invitations are not wired.

### 5. Legal copy review
- Privacy and Terms pages are present but flagged as starter copy. Before real launch, have a lawyer review them.

### 6. Operational essentials
- Custom domain (optional but recommended for trust): `spend-zen-control.lovable.app` is fine for testing, but most users expect a branded domain.
- Google Analytics / privacy-friendly analytics (optional).
- Error monitoring (Sentry or similar) and uptime alerting.
- Backups and data-retention policy.
- Rate limiting on auth endpoints (currently relies on Supabase defaults).
- SEO meta tags and sitemap are mostly present; add a sitemap/robots.txt if you want search indexing.

### 7. GitHub sync
- The project is not yet connected to GitHub. Connect it via the Lovable editor: **Plus (+) menu → GitHub → Connect project** so you have source control outside Lovable.

## Mobile version options

Subly is a web app built with React + Tailwind. There are three ways to make it mobile:

### Option A: PWA / installable web app (fastest, recommended for MVP)
- Add a web app manifest (`public/manifest.json`) and `apple-touch-icon`.
- Ensure the app is fully responsive (it already uses mobile-first Tailwind classes).
- Users "install" it from the browser on Android or iOS — no Play Store required.
- Pros: same codebase, no app store fees, instant updates.
- Cons: no native push notifications on iOS without extra work, not discoverable in the Play Store.

### Option B: Native wrapper with Capacitor
- Use Ionic Capacitor to wrap the existing web app into an Android `.apk` / `.aab` and iOS `.ipa`.
- You keep the React web code and add a thin native shell.
- Pros: can be listed on Google Play Store and App Store, access to native features if needed later.
- Cons: requires a developer account, build tooling, and app store review.

### Option C: Native app from scratch (not recommended now)
- Build React Native or Flutter separately. This duplicates the product and is overkill for the current MVP.

## Where to download the mobile version

- **PWA (Option A):** there is no download link. Users open the published URL in Chrome/Safari, tap the menu, and choose "Add to Home screen" or "Install app".
- **Capacitor wrapper (Option B):** you build the `.aab` file locally or in CI, then upload it to Google Play Console. Users download it from the Play Store; you do not host the file yourself.

## Process to launch on Google Play Store

If you choose Capacitor (Option B), the typical flow is:

1. **Register a Google Play Developer account** at `https://play.google.com/console` — one-time $25 fee.
2. **Wrap the app with Capacitor** in your local checkout:
   - `npm install @capacitor/core @capacitor/cli @capacitor/android`
   - `npx cap init Subly com.subly.app`
   - `npx cap add android`
   - `npx cap copy && npx cap open android`
3. **Build a signed release bundle** in Android Studio:
   - Generate/upload a signing key.
   - Build → Generate Signed App Bundle (`.aab`).
4. **Create the Play Store listing** in Google Play Console:
   - App name, description, screenshots, feature graphic, privacy policy URL (`https://yourdomain.com/privacy`), content rating, target countries, pricing.
5. **Upload the `.aab` to the internal/closed testing track** first.
6. **Test on real devices**, then promote to production.
7. **Publish**. Google usually reviews within a few days.
8. **For updates:** bump the version, rebuild the `.aab`, and upload a new release. App updates are not automatic like a website.

## Recommended next steps

1. Decide whether you want a mobile app at all for MVP, or whether the PWA install flow is enough.
2. If you want Play Store distribution, choose Capacitor and connect the project to GitHub first.
3. Before any real traffic, connect Stripe so payments actually work.
4. Add transactional email so notifications are real.
5. Have a lawyer review the Privacy/Terms pages.

## Questions to decide before we start building

- Do you want to ship the mobile app as a PWA, Capacitor wrapper, or both?
- Should we prioritize Stripe billing and email notifications before the mobile app?
- Do you have a Google Play Developer account and an Android machine or CI service to build the signed bundle?
- Do you want a custom domain (e.g. `subly.app`) before launch, or keep the `.lovable.app` URL for now?
