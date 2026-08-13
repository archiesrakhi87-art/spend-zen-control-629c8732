# Plan: Connect SpendZen to your own Stripe account (BYOK)

## Goal
Switch SpendZen from managed Stripe to bring-your-own-key Stripe so checkout, customer portal, webhooks, and plan enforcement run against your Stripe account.

## Steps

### 1. Collect Stripe credentials
- Open the BYOK Stripe modal to capture `STRIPE_SECRET_KEY`.
- Add `STRIPE_WEBHOOK_SECRET` through the secrets flow.
- Both values land in Project Settings → Secrets and are available to server code at runtime.

### 2. Verify billing code uses BYOK secrets
- Confirm `src/lib/stripe.server.ts` reads `STRIPE_SECRET_KEY` for API calls and `STRIPE_WEBHOOK_SECRET` for webhook verification.
- Confirm `src/lib/billing-catalog.server.ts` lazily creates Stripe products/prices from the existing `billing_plans` rows so you don't have to hand-create them in Stripe.
- Confirm `src/lib/billing.server.ts` checkout, portal, dunning, and usage-reporting paths use the same REST client.

### 3. Configure the webhook endpoint in Stripe
- URL: `https://spend-zen-control.lovable.app/api/public/webhooks/stripe`
- Method: `POST`
- Events to forward:
  - `checkout.session.completed`
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `invoice.payment_failed`
  - `invoice.payment_succeeded`
- Copy the webhook signing secret and add it as `STRIPE_WEBHOOK_SECRET`.

### 4. Test the live flow
- Create a test-mode price in Stripe or let the app provision one from `billing_plans`.
- Run a test checkout from the pricing page.
- Confirm the webhook updates `account_billing` and `accounts.plan_code`.
- Confirm the customer portal opens and the plan indicator reflects the new plan.

## What you need to do
- Have your Stripe secret key ready (Stripe Dashboard → Developers → API keys → Test or Live secret key).
- Be ready to create the webhook endpoint in Stripe and paste its signing secret.
