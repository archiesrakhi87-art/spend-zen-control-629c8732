ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS approval_threshold_cents integer NOT NULL DEFAULT 0;

CREATE TABLE public.approval_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vendor text NOT NULL,
  cost_cents integer NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  billing_cycle billing_cycle NOT NULL DEFAULT 'monthly',
  category text NOT NULL,
  next_renewal_date date,
  notes text,
  status text NOT NULL DEFAULT 'pending',
  decided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decision_note text,
  decided_at timestamp with time zone,
  subscription_id uuid REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT approval_requests_status_check CHECK (status IN ('pending','approved','declined','cancelled'))
);

CREATE INDEX approval_requests_account_status_idx ON public.approval_requests (account_id, status, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.approval_requests TO authenticated;
GRANT ALL ON public.approval_requests TO service_role;

ALTER TABLE public.approval_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Requesters and approvers can read requests"
ON public.approval_requests FOR SELECT TO authenticated
USING (
  (requested_by = auth.uid() AND private.is_account_member(auth.uid(), account_id))
  OR private.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','finance_manager','approver']::app_role[])
);

CREATE POLICY "Members can create their own requests"
ON public.approval_requests FOR INSERT TO authenticated
WITH CHECK (
  requested_by = auth.uid()
  AND private.is_account_member(auth.uid(), account_id)
  AND status = 'pending'
);

CREATE POLICY "Requesters can cancel their pending requests"
ON public.approval_requests FOR UPDATE TO authenticated
USING (requested_by = auth.uid() AND status = 'pending')
WITH CHECK (requested_by = auth.uid() AND status IN ('pending','cancelled'));

CREATE POLICY "Approvers can decide requests"
ON public.approval_requests FOR UPDATE TO authenticated
USING (private.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','finance_manager','approver']::app_role[]))
WITH CHECK (private.has_account_role(auth.uid(), account_id, ARRAY['owner','admin','finance_manager','approver']::app_role[]));

CREATE TRIGGER approval_requests_set_updated_at
BEFORE UPDATE ON public.approval_requests
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();