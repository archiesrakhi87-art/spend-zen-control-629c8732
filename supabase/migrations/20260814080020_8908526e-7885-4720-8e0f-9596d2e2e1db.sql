CREATE TABLE public.account_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  email text NOT NULL,
  role app_role NOT NULL,
  invited_by uuid NOT NULL,
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  status text NOT NULL DEFAULT 'pending',
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  accepted_at timestamptz,
  accepted_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX account_invitations_pending_uniq
  ON public.account_invitations (account_id, lower(email))
  WHERE status = 'pending';

CREATE INDEX account_invitations_email_idx ON public.account_invitations (lower(email));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.account_invitations TO authenticated;
GRANT ALL ON public.account_invitations TO service_role;

ALTER TABLE public.account_invitations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "invites: members read" ON public.account_invitations
  FOR SELECT TO authenticated
  USING (private.is_account_member(auth.uid(), account_id));

CREATE POLICY "invites: admins insert" ON public.account_invitations
  FOR INSERT TO authenticated
  WITH CHECK (
    private.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','household_manager']::app_role[])
    AND invited_by = auth.uid()
  );

CREATE POLICY "invites: admins update" ON public.account_invitations
  FOR UPDATE TO authenticated
  USING (private.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','household_manager']::app_role[]))
  WITH CHECK (private.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','household_manager']::app_role[]));

CREATE POLICY "invites: admins delete" ON public.account_invitations
  FOR DELETE TO authenticated
  USING (private.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','household_manager']::app_role[]));