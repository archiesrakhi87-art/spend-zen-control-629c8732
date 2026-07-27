
CREATE SCHEMA IF NOT EXISTS private;

-- Recreate helpers in private schema
CREATE OR REPLACE FUNCTION private.is_account_member(_user_id uuid, _account_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (SELECT 1 FROM public.account_members WHERE user_id=_user_id AND account_id=_account_id);
$$;

CREATE OR REPLACE FUNCTION private.has_account_role(_user_id uuid, _account_id uuid, _roles public.app_role[])
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.account_members
    WHERE user_id=_user_id AND account_id=_account_id AND role = ANY(_roles)
  );
$$;

REVOKE ALL ON FUNCTION private.is_account_member(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.has_account_role(uuid, uuid, public.app_role[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_account_member(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.has_account_role(uuid, uuid, public.app_role[]) TO authenticated, service_role;

-- Drop policies that reference public helpers, then recreate using private helpers

-- account_members
DROP POLICY IF EXISTS "members: admins delete" ON public.account_members;
DROP POLICY IF EXISTS "members: admins manage" ON public.account_members;
DROP POLICY IF EXISTS "members: read same account" ON public.account_members;

CREATE POLICY "members: admins delete" ON public.account_members
FOR DELETE TO authenticated
USING (private.has_account_role(auth.uid(), account_id, ARRAY['owner'::app_role, 'admin'::app_role, 'household_manager'::app_role]));

CREATE POLICY "members: admins manage" ON public.account_members
FOR UPDATE TO authenticated
USING (private.has_account_role(auth.uid(), account_id, ARRAY['owner'::app_role, 'admin'::app_role, 'household_manager'::app_role]))
WITH CHECK (private.has_account_role(auth.uid(), account_id, ARRAY['owner'::app_role, 'admin'::app_role, 'household_manager'::app_role]));

CREATE POLICY "members: read same account" ON public.account_members
FOR SELECT TO authenticated
USING (private.is_account_member(auth.uid(), account_id));

-- accounts
DROP POLICY IF EXISTS "accounts: members read" ON public.accounts;
DROP POLICY IF EXISTS "accounts: owners delete" ON public.accounts;
DROP POLICY IF EXISTS "accounts: owners update" ON public.accounts;

CREATE POLICY "accounts: members read" ON public.accounts
FOR SELECT TO authenticated
USING (private.is_account_member(auth.uid(), id));

CREATE POLICY "accounts: owners delete" ON public.accounts
FOR DELETE TO authenticated
USING (private.has_account_role(auth.uid(), id, ARRAY['owner'::app_role]));

CREATE POLICY "accounts: owners update" ON public.accounts
FOR UPDATE TO authenticated
USING (private.has_account_role(auth.uid(), id, ARRAY['owner'::app_role, 'admin'::app_role]))
WITH CHECK (private.has_account_role(auth.uid(), id, ARRAY['owner'::app_role, 'admin'::app_role]));

-- audit_log
DROP POLICY IF EXISTS "audit: admins read" ON public.audit_log;
DROP POLICY IF EXISTS "audit: members insert" ON public.audit_log;

CREATE POLICY "audit: admins read" ON public.audit_log
FOR SELECT TO authenticated
USING (private.has_account_role(auth.uid(), account_id, ARRAY['owner'::app_role, 'admin'::app_role, 'finance_manager'::app_role]));

CREATE POLICY "audit: members insert" ON public.audit_log
FOR INSERT TO authenticated
WITH CHECK (private.is_account_member(auth.uid(), account_id) AND (actor_user_id = auth.uid()));

-- subscriptions
DROP POLICY IF EXISTS "subs: members delete" ON public.subscriptions;
DROP POLICY IF EXISTS "subs: members insert" ON public.subscriptions;
DROP POLICY IF EXISTS "subs: members read" ON public.subscriptions;
DROP POLICY IF EXISTS "subs: members update" ON public.subscriptions;

CREATE POLICY "subs: members delete" ON public.subscriptions
FOR DELETE TO authenticated
USING (private.is_account_member(auth.uid(), account_id));

CREATE POLICY "subs: members insert" ON public.subscriptions
FOR INSERT TO authenticated
WITH CHECK (private.is_account_member(auth.uid(), account_id));

CREATE POLICY "subs: members read" ON public.subscriptions
FOR SELECT TO authenticated
USING (private.is_account_member(auth.uid(), account_id));

CREATE POLICY "subs: members update" ON public.subscriptions
FOR UPDATE TO authenticated
USING (private.is_account_member(auth.uid(), account_id))
WITH CHECK (private.is_account_member(auth.uid(), account_id));

-- Now drop the public versions
DROP FUNCTION IF EXISTS public.is_account_member(uuid, uuid);
DROP FUNCTION IF EXISTS public.has_account_role(uuid, uuid, public.app_role[]);
