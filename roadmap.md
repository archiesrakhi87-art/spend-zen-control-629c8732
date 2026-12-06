# Production readiness

- [x] Confirm scheduled-job configuration and use managed callback authentication.
- [x] Create daily notification, daily grace-expiry, and monthly usage schedules.
- [x] Verify unauthenticated requests are rejected and schedules target the correct endpoints.
- [ ] Publish the updated app, then confirm the first authenticated scheduled run succeeds. Blocker: publishing is user-controlled.
- [ ] Complete a Paddle sandbox purchase in the hosted preview and verify the plan update. Blocker: local checkout rejects its localhost return URL, and the hosted card form requires manual entry.