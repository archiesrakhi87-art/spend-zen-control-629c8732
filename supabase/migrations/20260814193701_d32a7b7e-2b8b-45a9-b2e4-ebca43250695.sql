-- 1. Add Paddle price ID columns to the catalog
ALTER TABLE public.billing_plans
  ADD COLUMN IF NOT EXISTS paddle_price_id_month text,
  ADD COLUMN IF NOT EXISTS paddle_price_id_year text,
  ADD COLUMN IF NOT EXISTS paddle_price_id_once text,
  ADD COLUMN IF NOT EXISTS paddle_price_id_metered text,
  ADD COLUMN IF NOT EXISTS paddle_price_id_metered_seat text;

-- 2. Add environment column to account billing (sandbox/live)
ALTER TABLE public.account_billing
  ADD COLUMN IF NOT EXISTS environment text NOT NULL DEFAULT 'sandbox',
  ADD COLUMN IF NOT EXISTS paddle_subscription_id text,
  ADD COLUMN IF NOT EXISTS paddle_transaction_id text;

ALTER TABLE public.account_billing
  DROP CONSTRAINT IF EXISTS account_billing_environment_check;
ALTER TABLE public.account_billing
  ADD CONSTRAINT account_billing_environment_check
  CHECK (environment IN ('sandbox','live'));

-- 3. Update existing billing rows to reflect the new provider
UPDATE public.account_billing SET provider = 'paddle' WHERE provider = 'stripe';

-- 4. Provider-agnostic webhook delivery log
CREATE TABLE IF NOT EXISTS public.payments_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text,
  event_type text,
  livemode boolean,
  account_id uuid REFERENCES public.accounts(id) ON DELETE SET NULL,
  signature_header text,
  signature_valid boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'processed',
  error_message text,
  received_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_webhook_events_received_at
  ON public.payments_webhook_events(received_at DESC);

GRANT SELECT ON public.payments_webhook_events TO authenticated;
GRANT ALL ON public.payments_webhook_events TO service_role;
ALTER TABLE public.payments_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "webhook_log: service role writes" ON public.payments_webhook_events;
CREATE POLICY "webhook_log: service role writes" ON public.payments_webhook_events
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- 5. Seed Paddle price IDs (filled in after products are created in Paddle dashboard/agent tools)
UPDATE public.billing_plans
  SET paddle_price_id_month = 'personal_plus_monthly',
      paddle_price_id_year = 'personal_plus_yearly',
      paddle_price_id_once = 'personal_plus_lifetime'
WHERE code = 'personal_plus';

UPDATE public.billing_plans
  SET paddle_price_id_month = 'business_monthly',
      paddle_price_id_year = 'business_yearly',
      paddle_price_id_once = 'business_lifetime'
WHERE code = 'business';

UPDATE public.billing_plans
  SET paddle_price_id_metered = 'personal_payg'
WHERE code = 'personal_payg';

UPDATE public.billing_plans
  SET paddle_price_id_metered = 'business_payg_subscription',
      paddle_price_id_metered_seat = 'business_payg_seat'
WHERE code = 'business_payg';

UPDATE public.billing_plans
  SET paddle_price_id_once = 'personal_plus_lifetime'
WHERE code = 'personal_plus_lifetime';

UPDATE public.billing_plans
  SET paddle_price_id_once = 'business_lifetime'
WHERE code = 'business_lifetime';
