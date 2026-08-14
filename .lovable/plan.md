# Move SpendZen to Lovable-managed Stripe payments

Replace the current bring-your-own-key Stripe wiring with Lovable's built-in Stripe payments, keeping the exact pricing model already agreed (Personal Free / PAYG / Plus monthly, annual, lifetime — Business Free / PAYG / Business monthly, annual, lifetime — Enterprise contact sales).

## What changes for you

- No Stripe secret key to manage. Lovable provisions and manages the Stripe account and keys.
- A test environment is created immediately so you can run checkouts without real money. Accepting live payments requires claiming/verifying the account afterwards.
- Tax handling: since SpendZen is a digital SaaS product, checkout will be set up with Stripe's full compliance handling (Stripe handles tax compliance, fraud, disputes and transaction support for buyers in ~80 countries, +3.5% per transaction). This can be changed per transaction or turned off later.
- Your existing Stripe account, and anything already created in it, is untouched — but the product catalog does not carry over. All plans and prices are recreated on the new account, and any existing test subscriptions become orphaned.

## Steps

1. Run the payment provider eligibility check, confirming the country your business is registered in.
2. Enable Lovable's built-in Stripe payments.
3. Disconnect the old bring-your-own-key Stripe integration from the Payments dashboard, so there is a single source of truth.
4. Recreate the full product catalog on the managed account: Personal Plus monthly/annual/lifetime, Personal PAYG (metered, per subscription), Business monthly/annual/lifetime, Business PAYG (metered, per seat + per subscription), each with the correct SaaS tax code. Prices stay exactly as specified in the pricing model.
5. Store the new price IDs in the `billing_plans` table (no hardcoded prices in the frontend) and clear the stale ones.
6. Rewire the backend to the managed integration: checkout session creation, customer portal, metered usage reporting, and the webhook handler.
7. Re-point the webhook endpoint at the managed account and verify events land in the existing webhook monitoring page.
8. End-to-end test in the test environment: Free → Plus monthly, Free → PAYG (metered), lifetime one-time purchase, portal cancel, and entitlement sync back into the app.

## Technical detail

- `src/lib/stripe.server.ts`, `src/lib/billing-catalog.server.ts` and `src/lib/billing.server.ts` switch from the raw `STRIPE_SECRET_KEY` client to the Lovable-managed Stripe integration; the `billing.functions.ts` server-function surface and the `use-billing.ts` hook keep their current shapes so UI does not change.
- `src/routes/api/public/webhooks/stripe.ts` keeps signature verification, now against the managed webhook secret; `stripe_webhook_events` logging and `/webhooks` page are unchanged.
- Metered plans still need Stripe Billing Meters — the `ensureMeter` provisioning logic is carried over to the managed account.
- Checkout sessions add `managed_payments: { enabled: true }`; `confirmCheckout` reconciliation on return stays as-is.
- Server-side free-tier enforcement (5 subscriptions) and entitlement checks are untouched.

## Open item

Confirm the country your business is registered in — the eligibility check and tax handling depend on it.
