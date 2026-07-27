
-- ============ ENUMS ============
CREATE TYPE public.account_type AS ENUM ('business', 'personal');
CREATE TYPE public.app_role AS ENUM (
  'owner','admin','finance_manager','approver','team_lead','member',
  'household_manager','household_member'
);
CREATE TYPE public.billing_cycle AS ENUM ('monthly','quarterly','yearly','weekly','custom');
CREATE TYPE public.subscription_status AS ENUM ('active','paused','cancelled','trial');

-- ============ BILLING PLANS (catalog) ============
CREATE TABLE public.billing_plans (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  audience TEXT NOT NULL CHECK (audience IN ('personal','business')),
  price_monthly_cents INTEGER NOT NULL DEFAULT 0,
  price_yearly_cents INTEGER NOT NULL DEFAULT 0,
  currency TEXT NOT NULL DEFAULT 'USD',
  limits JSONB NOT NULL DEFAULT '{}'::jsonb,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_contact_sales BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.billing_plans TO anon, authenticated;
GRANT ALL ON public.billing_plans TO service_role;
ALTER TABLE public.billing_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "plans public read" ON public.billing_plans FOR SELECT USING (true);

INSERT INTO public.billing_plans (code,name,audience,price_monthly_cents,price_yearly_cents,limits,features,sort_order,is_contact_sales) VALUES
('personal_free','Free','personal',0,0,'{"max_subscriptions":5,"max_members":1}'::jsonb,
  '["Track up to 5 subscriptions","Basic renewal alerts","Single user"]'::jsonb,1,false),
('personal_plus','Plus','personal',499,3900,'{"max_subscriptions":-1,"max_members":4}'::jsonb,
  '["Unlimited subscriptions","Household invites (up to 4)","Spend insights & duplicate detection","Price-increase alerts"]'::jsonb,2,false),
('personal_family','Family','personal',999,8900,'{"max_subscriptions":-1,"max_members":-1}'::jsonb,
  '["Unlimited household members","Exportable reports","Priority support"]'::jsonb,3,false),
('business_starter','Starter','business',1900,19000,'{"max_seats":3}'::jsonb,
  '["Subscription inventory","Renewal alerts","Basic dashboard","Up to 3 admin seats"]'::jsonb,1,false),
('business_growth','Growth','business',4900,49000,'{"max_seats":10}'::jsonb,
  '["Approval workflows","Cost allocation","Exportable reports","Up to 10 seats"]'::jsonb,2,false),
('business_enterprise','Enterprise','business',0,0,'{"max_seats":-1}'::jsonb,
  '["Unlimited seats","SSO (SAML/OIDC)","Dedicated support","Audit log export"]'::jsonb,3,true);

-- ============ ACCOUNTS ============
CREATE TABLE public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  account_type public.account_type NOT NULL,
  plan_code TEXT NOT NULL REFERENCES public.billing_plans(code),
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.accounts TO authenticated;
GRANT ALL ON public.accounts TO service_role;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;

-- ============ ACCOUNT MEMBERS ============
CREATE TABLE public.account_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  display_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (account_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.account_members TO authenticated;
GRANT ALL ON public.account_members TO service_role;
ALTER TABLE public.account_members ENABLE ROW LEVEL SECURITY;

-- ============ SECURITY DEFINER HELPERS ============
CREATE OR REPLACE FUNCTION public.is_account_member(_user_id UUID, _account_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.account_members WHERE user_id=_user_id AND account_id=_account_id);
$$;

CREATE OR REPLACE FUNCTION public.has_account_role(_user_id UUID, _account_id UUID, _roles public.app_role[])
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.account_members
    WHERE user_id=_user_id AND account_id=_account_id AND role = ANY(_roles)
  );
$$;

-- Accounts RLS
CREATE POLICY "accounts: members read" ON public.accounts FOR SELECT TO authenticated
  USING (public.is_account_member(auth.uid(), id));
CREATE POLICY "accounts: creator insert" ON public.accounts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = created_by);
CREATE POLICY "accounts: owners update" ON public.accounts FOR UPDATE TO authenticated
  USING (public.has_account_role(auth.uid(), id, ARRAY['owner','admin']::public.app_role[]))
  WITH CHECK (public.has_account_role(auth.uid(), id, ARRAY['owner','admin']::public.app_role[]));
CREATE POLICY "accounts: owners delete" ON public.accounts FOR DELETE TO authenticated
  USING (public.has_account_role(auth.uid(), id, ARRAY['owner']::public.app_role[]));

-- Members RLS
CREATE POLICY "members: read same account" ON public.account_members FOR SELECT TO authenticated
  USING (public.is_account_member(auth.uid(), account_id));
CREATE POLICY "members: self insert (bootstrap)" ON public.account_members FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "members: admins manage" ON public.account_members FOR UPDATE TO authenticated
  USING (public.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','household_manager']::public.app_role[]))
  WITH CHECK (public.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','household_manager']::public.app_role[]));
CREATE POLICY "members: admins delete" ON public.account_members FOR DELETE TO authenticated
  USING (public.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','household_manager']::public.app_role[]));

-- ============ SUBSCRIPTIONS ============
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  vendor TEXT NOT NULL,
  cost_cents INTEGER NOT NULL CHECK (cost_cents >= 0),
  currency TEXT NOT NULL DEFAULT 'USD',
  billing_cycle public.billing_cycle NOT NULL DEFAULT 'monthly',
  category TEXT NOT NULL DEFAULT 'Other',
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status public.subscription_status NOT NULL DEFAULT 'active',
  next_renewal_date DATE,
  notes TEXT,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET DEFAULT DEFAULT '00000000-0000-0000-0000-000000000000'::uuid,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "subs: members read" ON public.subscriptions FOR SELECT TO authenticated
  USING (public.is_account_member(auth.uid(), account_id));
CREATE POLICY "subs: members insert" ON public.subscriptions FOR INSERT TO authenticated
  WITH CHECK (public.is_account_member(auth.uid(), account_id));
CREATE POLICY "subs: members update" ON public.subscriptions FOR UPDATE TO authenticated
  USING (public.is_account_member(auth.uid(), account_id))
  WITH CHECK (public.is_account_member(auth.uid(), account_id));
CREATE POLICY "subs: members delete" ON public.subscriptions FOR DELETE TO authenticated
  USING (public.is_account_member(auth.uid(), account_id));

-- ============ NOTIFICATION PREFS ============
CREATE TABLE public.notification_prefs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  channel TEXT NOT NULL DEFAULT 'email',
  threshold_type TEXT NOT NULL,
  threshold_value NUMERIC NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, account_id, channel, threshold_type)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notification_prefs TO authenticated;
GRANT ALL ON public.notification_prefs TO service_role;
ALTER TABLE public.notification_prefs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "prefs: self manage" ON public.notification_prefs FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============ AUDIT LOG ============
CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.audit_log TO authenticated;
GRANT ALL ON public.audit_log TO service_role;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit: admins read" ON public.audit_log FOR SELECT TO authenticated
  USING (public.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','finance_manager']::public.app_role[]));
CREATE POLICY "audit: members insert" ON public.audit_log FOR INSERT TO authenticated
  WITH CHECK (public.is_account_member(auth.uid(), account_id) AND actor_user_id = auth.uid());

-- ============ TIMESTAMP TRIGGER ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER trg_accounts_updated BEFORE UPDATE ON public.accounts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_subs_updated BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ AUTO-CREATE PERSONAL ACCOUNT ON SIGNUP ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  new_account_id UUID;
  display_nm TEXT;
BEGIN
  display_nm := COALESCE(NEW.raw_user_meta_data->>'full_name',
                         split_part(NEW.email, '@', 1),
                         'My Workspace');
  INSERT INTO public.accounts (name, account_type, plan_code, created_by)
  VALUES (display_nm || '''s Workspace', 'personal', 'personal_free', NEW.id)
  RETURNING id INTO new_account_id;

  INSERT INTO public.account_members (account_id, user_id, role, display_name)
  VALUES (new_account_id, NEW.id, 'household_manager', display_nm);

  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
