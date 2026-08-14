# Plan: Deploy SpendZen to Vercel

## Goal
Export SpendZen from Lovable and deploy it as a standalone app on Vercel, keeping Lovable Cloud (Supabase) as the backend and preserving Stripe checkout, customer portal, and webhooks.

## What we know about the current project
- Framework: TanStack Start v1 (React 19, Vite 8, Nitro 3 beta).
- Build config: `vite.config.ts` uses `@lovable.dev/vite-tanstack-config`, which defaults to a Cloudflare Worker target for the server bundle.
- Backend: Lovable Cloud / Supabase (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, service role used server-side).
- Payments: BYOK Stripe (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`).
- Current published URL: `https://spend-zen-control.lovable.app`.

## Steps

### 1. Add Vercel build target to the project
- Install the Vercel Nitro preset dependency (`@nitrojs/vercel` or the equivalent preset for the installed Nitro version).
- Update `vite.config.ts` to set the Nitro preset to `vercel` for production builds while keeping the local dev experience unchanged.
- Verify `src/server.ts` remains the SSR entry point and that the Vercel preset can consume it.

### 2. Prepare environment variables for Vercel
Collect every secret and public env var the app needs and document them for the Vercel dashboard:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- Any other secrets added since the last audit.

### 3. Export the codebase to a Git repository
- Push the project to a GitHub/GitLab/Bitbucket repo that Vercel can connect to, or use the Lovable codebase download/ZIP export.
- Ensure `.env` is not committed; provide a `.env.example` with the keys from step 2.

### 4. Configure the Vercel project
- Import the repo in Vercel.
- Set framework preset to "Other" (TanStack Start is not a built-in template).
- Build command: `bun run build` (or `npm run build`).
- Output directory: leave as default or match the Nitro Vercel preset output.
- Add all environment variables from step 2, marking server-only secrets as "Production" and not exposing them to the browser.

### 5. Update Stripe webhook endpoint
- In Stripe Dashboard, add or update the webhook URL to the Vercel production domain: `https://<vercel-domain>/api/public/webhooks/stripe`.
- Forward the same events: `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`, `invoice.payment_succeeded`.
- Copy the new signing secret and update `STRIPE_WEBHOOK_SECRET` in Vercel.

### 6. Verify the deployment
- Run a typecheck and production build locally with the Vercel preset before pushing.
- After Vercel deploys, smoke-test:
  - Public pages (landing, pricing, auth).
  - Sign-up / sign-in flow against Lovable Cloud.
  - Subscription creation and the 5-subscription free cap.
  - Stripe checkout redirect from the pricing page.
  - Stripe Customer Portal from Settings.
  - Webhook delivery page shows events arriving.

### 7. Update DNS / custom domain (optional)
- If you want to keep `spend-zen-control.lovable.app` traffic, you will either keep the Lovable site published or point a custom domain to Vercel.
- Lovable and Vercel cannot share the same domain; choose one as canonical and redirect or unpublish the other.

## What you need to do
- Decide the canonical domain (Lovable URL vs Vercel URL vs a custom domain).
- Have your Stripe secret key and webhook signing secret ready.
- Have a Vercel account and a Git repo to import.

## Risks / caveats
- TanStack Start v1 + Nitro 3 beta is still evolving; the Vercel preset may require small tweaks to `nitro` config.
- Lovable-specific build plugins in `@lovable.dev/vite-tanstack-config` are tuned for Lovable's sandbox and Cloudflare target; switching targets may surface edge-case build errors.
- You will manage env vars, builds, and deploys outside Lovable from this point forward.
