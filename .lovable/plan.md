# Repair the Vercel deployment

## Confirmed diagnosis

The deployed site at `spend-zen-brown.vercel.app` loads successfully through Vercel, including server-rendered routes and static assets. The deployment adapter in `vercel.json` is therefore not the cause.

The deployed browser bundle contains a backend URL belonging to one backend project and a publishable key belonging to a different project. A direct auth configuration request using that exact deployed pair returns `401 Invalid API key`. This prevents sign-in and any authenticated app data from loading.

Also, adding values to a local `.env` file does not update Vercel. Vite embeds `VITE_*` variables during Vercel's build, while server variables are read by Vercel functions at runtime.

## Fix

1. **Correct the Vercel environment variables as one matching set**
   - Set `VITE_SUPABASE_URL` and `SUPABASE_URL` to the same real backend URL.
   - Set `VITE_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_PUBLISHABLE_KEY` to the matching publishable key from that same backend.
   - Apply the values to Production and any Preview environment being tested.
   - Do not copy or combine values from another project/deployment.

2. **Redeploy from a clean build**
   - Trigger a new Vercel deployment with the build cache disabled.
   - This is required because `VITE_*` values are compiled into the browser bundle; changing variables without rebuilding leaves the broken pair in place.

3. **Allow the Vercel auth callback origin**
   - Add `https://spend-zen-brown.vercel.app/auth` to the backend auth redirect allow-list.
   - Keep the app's OAuth callback on `/auth`, which already uses the current origin correctly.

4. **Harden environment validation in code**
   - Extend the existing sign-in environment check so it detects a mismatched backend URL/key before the user is redirected or left on a loading screen.
   - Show a clear deployment-configuration error rather than attempting authentication with an invalid pair.
   - Stop tracking the real `.env` file and keep only the blank `.env.example` template in source control.

5. **Verify the repaired deployment**
   - Confirm the rebuilt browser bundle uses the intended backend host and a matching key without exposing either in logs or chat.
   - Verify email/password and Google sign-in.
   - Verify `/dashboard` loads workspace data and protected server functions no longer remain on skeleton loaders.
   - Separately verify billing/webhook functions only if their Vercel runtime secrets are available; normal auth and RLS-backed app usage do not require a service-role secret.

## Important limitation

The privileged backend key used by webhook reconciliation and certain admin operations is not available from the current managed backend. The normal app, authentication, and user-scoped database access can work on Vercel with the matching publishable credentials, but a fully independent Vercel deployment of every privileged billing/admin path requires a backend where you control that server-only key.
