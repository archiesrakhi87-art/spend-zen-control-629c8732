
# SubSense — Lean MVP

Trustworthy fintech-blue palette (deep navy, indigo, accent #3B82F6, off-white). React + Tailwind v4 + TanStack Start + Lovable Cloud. No bank linking — hero message.

## In scope

1. **Landing** (`/`) — hero: "No bank linking. Ever.", feature grid, 3-column pricing (monthly/annual toggle), social proof, FAQ, footer.
2. **Auth** (`/auth`) — email/password + Google OAuth (via lovable broker + `configure_social_auth`). Signup captures mode (Business vs Personal/Household).
3. **Onboarding** (`/onboarding`) — 3 steps: confirm mode → workspace name → add first subscription (skippable). Progress bar.
4. **App shell** (`/_authenticated/*`) — sidebar, workspace switcher, "Free plan" indicator with upgrade CTA.
5. **Dashboard** — summary cards (monthly, annual projection, upcoming renewals, active subs), 6-month spend trend (Recharts), 30-day renewal strip, friendly empty state.
6. **Subscriptions** — searchable/filterable table: vendor, cost, cycle, category, next renewal, status. Add/edit/delete dialog with zod. Category presets. "Connect email (coming soon)" disabled button.
7. **Insights** — spend-by-category donut, spend-by-owner bar, duplicate vendor flag, top 5 most expensive.
8. **Settings** — profile, notification prefs (stored, delivery stubbed), workspace/member list, data export (JSON), delete account.
9. **Pricing** (`/pricing`) — standalone comparison; upgrade buttons open "Stripe billing coming soon" modal.
10. **Legal** (`/privacy`, `/terms`) — plain-language starter copy with visible "have a lawyer review before production" banner.

## Deferred (stubbed or next pass)

- Stripe checkout/portal/webhooks and real plan-gating enforcement.
- Approvals workflow, cost allocation, CSV/PDF export (Business).
- Household invite emails (member list UI only).
- Email notification delivery (prefs stored; no send).
- Email-receipt parsing (permanent "coming soon").
- Audit log viewer UI (writes exist).
- MFA, SSO/SAML, active-session list.

## Data model (Lovable Cloud, RLS)

- `accounts` (id, name, account_type: business|personal, plan, created_by)
- `app_role` enum + `account_members` (account_id, user_id, role): owner, admin, finance_manager, approver, team_lead, member, household_manager, household_member
- Security-definer `is_account_member()` and `has_account_role()` — avoids recursive RLS
- `subscriptions` (account_id, vendor, cost_cents, currency, billing_cycle, category, owner_user_id, status, next_renewal_date, notes)
- `notification_prefs` (user_id, account_id, channel, threshold_type, threshold_value) — `channel` present so push/SMS add later without schema rework
- `audit_log` (account_id, actor_user_id, action, entity, entity_id, metadata)
- `billing_plans` (code PK, name, price_monthly_cents, price_yearly_cents, limits jsonb) — seeded via migration INSERTs so pricing renders from DB

Every table: explicit GRANTs, RLS on, policies via the security-definer functions. Money as integer cents.

## Technical notes

- TanStack Start with integration-managed `_authenticated/route.tsx` gate. Server fns in `src/lib/*.functions.ts` with `requireSupabaseAuth`. No edge functions.
- Design tokens in `src/styles.css` `@theme inline`; shadcn components use semantic tokens only.
- Recharts, lucide-react, zod, TanStack Query (`ensureQueryData` + `useSuspenseQuery`).
- Per-route head metadata. Root `onAuthStateChange` → `router.invalidate()` + query invalidation. Sign-out follows cache-teardown hygiene.
- Workspace switcher: current account_id in localStorage; every server fn re-verifies membership server-side.

## Build order

1. Enable Lovable Cloud → migration (schema + RLS + GRANTs + seed `billing_plans`).
2. Auth → onboarding → workspace/mode setup.
3. App shell (sidebar, switcher, plan indicator).
4. Subscriptions CRUD.
5. Dashboard + Insights.
6. Settings (prefs, export, delete).
7. Landing + Pricing + Legal.
8. Polish: empty states, skeleton loaders, responsive QA, a11y sweep.
