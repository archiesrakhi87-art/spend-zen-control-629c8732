# Fix sign-in on the Vercel deployment

## What the screenshot proves

Google sign-in sent the browser to:

```text
your-project.supabase.co/auth/v1/authorize?provider=google&redirect_to=https%3A%2F%2Fspend-zen-brown.vercel.app%2Fauth
```

`your-project.supabase.co` is the placeholder value from `.env.example`, not the real backend host. So the Vercel build was compiled with placeholder (or missing) Supabase environment variables. `DNS_PROBE_FINISHED_NXDOMAIN` simply means that fake host does not exist.

Note the redirect target is correct (`spend-zen-brown.vercel.app/auth`), so the app code is fine — only the environment is wrong.

## Fix (all done in Vercel + backend settings, no app code changes needed)

### 1. Set the real environment variables in Vercel
In the Vercel project, Settings, Environment Variables, replace the placeholders with the real values for all environments (Production, Preview, Development):

- `VITE_SUPABASE_URL` and `SUPABASE_URL` - the real backend URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_PUBLISHABLE_KEY` - the real publishable key
- `SUPABASE_SERVICE_ROLE_KEY` - server-only
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CRON_SECRET`

The `VITE_` values are baked in at build time, so after saving them you must trigger a **fresh redeploy** with "Use existing build cache" turned OFF. Editing variables alone changes nothing.

### 2. Allow the Vercel origin in the backend auth settings
Even with correct keys, Google sign-in and confirmation/reset emails will bounce unless `https://spend-zen-brown.vercel.app` (and its preview wildcard) is added to the auth redirect allow-list, and the Site URL is set to whichever domain is canonical.

### 3. Point the Stripe webhook at Vercel
If Vercel becomes the canonical deployment, update the Stripe endpoint to `https://spend-zen-brown.vercel.app/api/public/webhooks/stripe` and store its new signing secret as `STRIPE_WEBHOOK_SECRET` in Vercel.

### 4. Verify after redeploy
- Landing page loads with no console error about missing Supabase variables
- Email/password sign-in works
- Google sign-in now goes to the real backend host, not `your-project.supabase.co`
- Dashboard loads subscriptions

## Important caveats about self-hosting this app on Vercel

- `SUPABASE_SERVICE_ROLE_KEY` and the database password are **not retrievable** on Lovable Cloud. Server paths that need service-role access (Stripe webhook writes, admin reconciliation, the usage-report cron) cannot be fully configured on Vercel without them. A truly independent Vercel deployment would need its own backend project, with the schema migrated across.
- Running both the Lovable-published site and the Vercel site against one backend is possible, but only one should be the canonical domain for auth redirects and Stripe webhooks, otherwise sign-in and billing sync will keep flip-flopping.

## What I can change in the codebase

Nothing here is an app bug, so the default is no code change. Optional hardening I can add if you want:

- Fail the build loudly (or show a clear in-app banner) when the Supabase URL still looks like a placeholder, instead of silently redirecting to a dead host.
- Remove the placeholder-looking values from `.env.example` so they can't be copy-pasted into a host by mistake.
