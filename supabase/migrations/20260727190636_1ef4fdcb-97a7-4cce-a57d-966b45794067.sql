
ALTER TABLE public.subscriptions ADD COLUMN IF NOT EXISTS last_used_at timestamptz;
ALTER TABLE public.accounts ADD COLUMN IF NOT EXISTS deletion_requested_at timestamptz;
