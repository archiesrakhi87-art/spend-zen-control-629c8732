# First production-readiness step

Start with the operational checks that can silently stop renewals and billing maintenance, then verify a real purchase flow in Paddle sandbox.

## Steps
1. Confirm the deployment has the required `CRON_SECRET` and a scheduler invokes the existing daily notification endpoint and monthly usage/grace-period endpoint at the intended cadence.
2. If either is missing, configure it through the supported managed scheduling path without exposing the secret; verify the protected endpoints reject unauthenticated calls and complete successfully when invoked by the scheduler.
3. Run a Paddle sandbox purchase from checkout through webhook processing and verify the selected plan and account access update correctly.
4. Provide a short preview test checklist, including the sandbox test-card guidance and what to confirm in the app.

## Technical details
The repository contains both scheduled-job endpoints, and each requires the `x-cron-secret` header to match `CRON_SECRET`. The live secret and schedule are deployment settings, so they must be checked before claiming these jobs are active. Use sandbox credentials and avoid changing live billing settings during verification.
