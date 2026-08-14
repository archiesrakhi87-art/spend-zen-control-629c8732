-- Queue of transactional emails triggered by billing events (receipt / welcome)
CREATE TABLE public.outbound_emails (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid REFERENCES public.accounts(id) ON DELETE CASCADE,
  to_email text NOT NULL,
  template text NOT NULL,
  subject text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'queued',
  error_message text,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_outbound_emails_status ON public.outbound_emails(status, created_at);

GRANT ALL ON public.outbound_emails TO service_role;

ALTER TABLE public.outbound_emails ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role manages outbound emails"
  ON public.outbound_emails FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');

CREATE TRIGGER trg_outbound_emails_updated
  BEFORE UPDATE ON public.outbound_emails
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();