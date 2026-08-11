-- 1. Extend the billing plan catalog
ALTER TABLE public.billing_plans
  ADD COLUMN IF NOT EXISTS billing_interval text NOT NULL DEFAULT 'month',
  ADD COLUMN IF NOT EXISTS price_once_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_metered boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS metered_unit text,
  ADD COLUMN IF NOT EXISTS metered_unit_price_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS metered_seat_price_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS subscription_limit integer,
  ADD COLUMN IF NOT EXISTS seat_limit integer,
  ADD COLUMN IF NOT EXISTS household_limit integer,
  ADD COLUMN IF NOT EXISTS has_approvals boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_cost_allocation boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_csv_export boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tagline text,
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS stripe_price_id_month text,
  ADD COLUMN IF NOT EXISTS stripe_price_id_year text,
  ADD COLUMN IF NOT EXISTS stripe_price_id_once text,
  ADD COLUMN IF NOT EXISTS stripe_price_id_metered text,
  ADD COLUMN IF NOT EXISTS stripe_price_id_metered_seat text;

ALTER TABLE public.billing_plans
  DROP CONSTRAINT IF EXISTS billing_plans_billing_interval_check;
ALTER TABLE public.billing_plans
  ADD CONSTRAINT billing_plans_billing_interval_check
  CHECK (billing_interval IN ('month','year','one_time','metered','custom'));

-- 2. Seed / upsert the finalized catalog
INSERT INTO public.billing_plans
  (code, name, audience, tagline, price_monthly_cents, price_yearly_cents, price_once_cents,
   billing_interval, is_metered, metered_unit, metered_unit_price_cents, metered_seat_price_cents,
   subscription_limit, seat_limit, household_limit,
   has_approvals, has_cost_allocation, has_csv_export, is_contact_sales, sort_order, features)
VALUES
  ('personal_free','Free','personal','For individuals getting started',0,0,0,'month',false,NULL,0,0,
    5,1,1,false,false,false,false,10,
    '["Track up to 5 subscriptions","Basic renewal alerts","Single user"]'::jsonb),
  ('personal_payg','Pay as you go','personal','Only pay for what you track',0,0,0,'metered',true,'subscription',35,0,
    NULL,1,1,false,false,false,false,20,
    '["$0.35 per subscription/month after your first 5","No commitment, no monthly minimum","Basic renewal alerts","Cancel anytime"]'::jsonb),
  ('personal_plus','Plus','personal','For individuals who want the full picture',359,2600,0,'month',false,NULL,0,0,
    NULL,1,4,false,false,false,false,30,
    '["Unlimited subscriptions","Household invites (up to 4)","Spend insights & duplicate detection","Price-increase alerts"]'::jsonb),
  ('personal_plus_lifetime','Plus Lifetime','personal','Everything in Plus, forever',0,0,3500,'one_time',false,NULL,0,0,
    NULL,1,4,false,false,false,false,40,
    '["Everything in Plus, forever","One payment, no renewals","Unlimited subscriptions","Household invites (up to 4)"]'::jsonb),
  ('business_free','Free','business','For small teams getting organized',0,0,0,'month',false,NULL,0,0,
    5,1,NULL,false,false,false,false,10,
    '["Track up to 5 subscriptions","1 seat","Basic dashboard"]'::jsonb),
  ('business_payg','Pay as you go','business','Scale seats and subscriptions as you go',0,0,0,'metered',true,'subscription',30,225,
    NULL,NULL,NULL,false,false,false,false,20,
    '["$2.25 per seat/month beyond the free seat","$0.30 per subscription/month after your first 5","Core inventory & renewal alerts","No monthly minimum"]'::jsonb),
  ('business','Business','business','For SMBs with approvals and cost centers',1350,13400,0,'month',false,NULL,0,0,
    NULL,10,NULL,true,true,true,false,30,
    '["Up to 10 seats","Approval workflows","Cost allocation & reporting","CSV/PDF export"]'::jsonb),
  ('business_lifetime','Business Lifetime','business','Everything in Business, forever',0,0,22400,'one_time',false,NULL,0,0,
    NULL,10,NULL,true,true,true,false,40,
    '["Everything in Business, forever","One payment, no renewals","Up to 10 seats","Approvals, cost allocation & export"]'::jsonb),
  ('business_enterprise','Enterprise','business','For larger organizations',0,0,0,'custom',false,NULL,0,0,
    NULL,NULL,NULL,true,true,true,true,50,
    '["Unlimited seats","SSO (SAML/OIDC)","Dedicated support","Audit-log export"]'::jsonb)
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  audience = EXCLUDED.audience,
  tagline = EXCLUDED.tagline,
  price_monthly_cents = EXCLUDED.price_monthly_cents,
  price_yearly_cents = EXCLUDED.price_yearly_cents,
  price_once_cents = EXCLUDED.price_once_cents,
  billing_interval = EXCLUDED.billing_interval,
  is_metered = EXCLUDED.is_metered,
  metered_unit = EXCLUDED.metered_unit,
  metered_unit_price_cents = EXCLUDED.metered_unit_price_cents,
  metered_seat_price_cents = EXCLUDED.metered_seat_price_cents,
  subscription_limit = EXCLUDED.subscription_limit,
  seat_limit = EXCLUDED.seat_limit,
  household_limit = EXCLUDED.household_limit,
  has_approvals = EXCLUDED.has_approvals,
  has_cost_allocation = EXCLUDED.has_cost_allocation,
  has_csv_export = EXCLUDED.has_csv_export,
  is_contact_sales = EXCLUDED.is_contact_sales,
  sort_order = EXCLUDED.sort_order,
  features = EXCLUDED.features,
  is_active = true;

-- 3. Migrate accounts off retired plan codes, then retire them
UPDATE public.accounts SET plan_code = 'personal_plus' WHERE plan_code = 'personal_family';
UPDATE public.accounts SET plan_code = 'business_free' WHERE plan_code IN ('business_starter','business_growth');
DELETE FROM public.billing_plans WHERE code IN ('personal_family','business_starter','business_growth');

-- 4. Billing state per account (written only by the payment webhook / service role)
CREATE TABLE IF NOT EXISTS public.account_billing (
  account_id uuid PRIMARY KEY REFERENCES public.accounts(id) ON DELETE CASCADE,
  plan_code text NOT NULL REFERENCES public.billing_plans(code),
  provider text NOT NULL DEFAULT 'stripe',
  customer_id text,
  subscription_id text,
  status text NOT NULL DEFAULT 'active',
  billing_interval text NOT NULL DEFAULT 'month',
  is_lifetime boolean NOT NULL DEFAULT false,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  grace_period_ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.account_billing TO authenticated;
GRANT ALL ON public.account_billing TO service_role;
ALTER TABLE public.account_billing ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "billing: members read" ON public.account_billing;
CREATE POLICY "billing: members read" ON public.account_billing
  FOR SELECT TO authenticated
  USING (private.is_account_member(auth.uid(), account_id));

DROP TRIGGER IF EXISTS trg_account_billing_updated ON public.account_billing;
CREATE TRIGGER trg_account_billing_updated
  BEFORE UPDATE ON public.account_billing
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_account_billing_customer ON public.account_billing(customer_id);
CREATE INDEX IF NOT EXISTS idx_account_billing_subscription ON public.account_billing(subscription_id);

-- 5. Server-side plan cap enforcement
CREATE OR REPLACE FUNCTION public.enforce_subscription_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  lim integer;
  current_count integer;
BEGIN
  SELECT p.subscription_limit INTO lim
  FROM public.accounts a
  JOIN public.billing_plans p ON p.code = a.plan_code
  WHERE a.id = NEW.account_id;

  IF lim IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO current_count
  FROM public.subscriptions s
  WHERE s.account_id = NEW.account_id;

  IF current_count >= lim THEN
    RAISE EXCEPTION 'PLAN_LIMIT_SUBSCRIPTIONS: this workspace''s plan allows only % subscriptions', lim
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_subscriptions_plan_limit ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_plan_limit
  BEFORE INSERT ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.enforce_subscription_limit();

CREATE OR REPLACE FUNCTION public.enforce_seat_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  lim integer;
  current_count integer;
BEGIN
  SELECT COALESCE(p.seat_limit, p.household_limit) INTO lim
  FROM public.accounts a
  JOIN public.billing_plans p ON p.code = a.plan_code
  WHERE a.id = NEW.account_id;

  IF lim IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO current_count
  FROM public.account_members m
  WHERE m.account_id = NEW.account_id;

  IF current_count >= lim THEN
    RAISE EXCEPTION 'PLAN_LIMIT_SEATS: this workspace''s plan allows only % members', lim
      USING ERRCODE = 'check_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_account_members_seat_limit ON public.account_members;
CREATE TRIGGER trg_account_members_seat_limit
  BEFORE INSERT ON public.account_members
  FOR EACH ROW EXECUTE FUNCTION public.enforce_seat_limit();