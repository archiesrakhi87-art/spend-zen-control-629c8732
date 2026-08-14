# Switch SpendZen from Stripe to Paddle

## Current state
- Stripe has been disconnected from the Payments dashboard.
- Paddle is now the active managed payment provider for the project.
- No live subscribers exist, so no customer/subscription data needs migration.

## Goal
Recreate the full SpendZen product catalog and pricing in Paddle, then replace all Stripe-specific code with Paddle equivalents so users can subscribe, manage billing, and have subscriptions synced via webhooks.

## Pricing to recreate (exactly as in project knowledge)

### Personal / Household
- Free — $0 (no Paddle product needed; enforced in app)
- Pay as you go — metered, $0.35 per subscription/month beyond 5 tracked subs
- Plus recurring — $3.59/mo or $26/yr
- Plus lifetime — $35 one-time

### Business / SMB
- Free — $0 (no Paddle product needed; enforced in app)
- Pay as you go — metered, $2.25 per seat/mo + $0.30 per subscription/mo beyond free limits
- Business recurring — $13.50/mo or $134/yr
- Business lifetime — $224 one-time
- Enterprise — "Contact sales" (mailto; no Paddle product)

## Work to do

### 1. Clean up old Stripe artifacts
- Remove Stripe SDK imports, server helpers, webhook route, and checkout hooks.
- Clear stale Stripe product/price references from `billing_plans` and related tables.

### 2. Create Paddle products and prices
- Create products in Paddle sandbox for each paid tier using stable lookup keys.
- Create monthly, annual, and lifetime prices under each product.
- Set up metered prices for PAYG tiers (per subscription, per seat).

### 3. Build Paddle checkout flow
- Add Paddle.js initialization utility.
- Replace Stripe Checkout calls with `Paddle.Checkout.open` overlay.
- Pass the authenticated user's ID in `customData` so webhooks can attribute subscriptions.
- Add the test-mode banner (visible only in sandbox).

### 4. Build Paddle customer portal
- Add a server function that creates a Paddle customer-portal session.
- Replace Stripe Customer Portal links with the Paddle portal URL.

### 5. Implement Paddle webhook handler
- Create `/api/public/payments/webhook` that verifies Paddle signatures.
- Handle `subscription.created`, `subscription.updated`, `subscription.canceled`, `transaction.completed`, and `transaction.payment_failed`.
- Upsert subscription rows into the `subscriptions` table keyed by Paddle subscription ID and environment.
- Enqueue welcome/receipt emails via the existing `outbound_emails` queue.

### 6. Update billing resolution and enforcement
- Replace Stripe price ID resolution with Paddle price ID resolution by lookup key.
- Update `use-billing`, `PlanIndicator`, `BillingSettingsCard`, and pricing page to use Paddle.
- Keep server-side entitlement checks and free-tier limits unchanged.

### 7. Verify
- Run typecheck and build.
- Open the pricing page and confirm each paid plan opens Paddle checkout.
- Trigger a test subscription and confirm the webhook records it.

## Out of scope
- Going live with Paddle (identity verification) — this comes after sandbox testing.
- Migrating any old Stripe test data (none exists).

## Result
SpendZen will use Paddle for all paid plans, supporting one-time, recurring, and metered billing, with self-serve checkout and billing management.
