# Email receipt parsing

Turn the "coming soon" email receipt scanning card into a working feature: paste (or upload) a receipt email, let AI extract the details, review them, and save as a subscription.

## User flow

1. On Subscriptions (and from the Settings card), click "Import from email receipt".
2. Paste the email text, or drop a `.eml`/`.txt` file — the file is read in the browser and its text fills the same box.
3. Click Parse. AI extracts vendor, amount + currency, billing frequency, next renewal date, and a suggested category.
4. A review dialog shows the extracted fields pre-filled and fully editable, with a confidence note and any fields the AI could not find left blank.
5. If the vendor already exists in the workspace, the dialog offers "Update existing subscription" instead of creating a duplicate.
6. Confirm saves through the existing subscription create/update path, so the free-plan cap and RBAC still apply. Nothing is ever auto-saved.

## Scope notes

- No inbox connection, OAuth, or forwarding address in this step; the parsing pipeline is written so a Gmail/Outlook connector can feed it later.
- The pasted email text is sent to the AI for extraction and is not stored in the database.
- Settings card copy changes from "Coming soon" to describe paste-based import, with automatic inbox scanning noted as a later step.

## Technical plan

- `src/lib/receipt-parsing.functions.ts` — `parseReceiptEmail` server function, `requireSupabaseAuth` middleware, Zod-validated `{ account_id, raw_email }` (length-capped). Verifies workspace membership, then calls the Lovable AI Gateway (`google/gemini-3.6-flash`) with a strict tool/JSON schema matching the existing subscription fields: `vendor`, `cost_cents`, `currency`, `billing_cycle` (monthly/yearly/quarterly/weekly/custom), `category` (from `src/lib/categories.ts`), `next_renewal_date`, `status`, plus `confidence` and `notes`. Nulls allowed for anything absent. Handles 429/402 from the gateway with clear user-facing errors.
- `src/lib/receipt-parsing.ts` — shared result type, `.eml` text extraction helper (strip headers, decode quoted-printable, fall back to raw), and the parse prompt constant.
- `src/components/subscriptions/ImportReceiptDialog.tsx` — two-step dialog (paste/upload → review), reusing the existing subscription form fields and mutation hooks; TanStack Query mutation for the parse call and toast-based error handling.
- Wire an "Import from email" button into `src/routes/_authenticated/subscriptions.tsx` and replace the disabled button in `src/routes/_authenticated/settings.tsx` with one that opens the same dialog.
- No schema migration required.
