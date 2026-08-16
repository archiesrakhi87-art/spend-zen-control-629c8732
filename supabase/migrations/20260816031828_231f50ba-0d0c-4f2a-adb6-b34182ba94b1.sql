-- 1. notifications
CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('renewal_reminder','price_increase')),
  title text NOT NULL,
  body text NOT NULL,
  subscription_id uuid REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  event_date date NOT NULL DEFAULT CURRENT_DATE,
  read_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX notifications_dedupe_idx
  ON public.notifications (user_id, type, subscription_id, event_date);
CREATE INDEX notifications_user_unread_idx
  ON public.notifications (user_id, account_id, read_at, created_at DESC);

GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "notifications: self read" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "notifications: self update" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- 2. subscription price history
CREATE TABLE public.subscription_price_history (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  subscription_id uuid NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  old_cost_cents integer NOT NULL,
  new_cost_cents integer NOT NULL,
  changed_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX subscription_price_history_sub_idx
  ON public.subscription_price_history (subscription_id, changed_at DESC);

GRANT SELECT ON public.subscription_price_history TO authenticated;
GRANT ALL ON public.subscription_price_history TO service_role;

ALTER TABLE public.subscription_price_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "price history: members read" ON public.subscription_price_history
  FOR SELECT TO authenticated
  USING (private.is_account_member(auth.uid(), account_id));

CREATE OR REPLACE FUNCTION public.record_subscription_price_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.cost_cents IS DISTINCT FROM OLD.cost_cents THEN
    INSERT INTO public.subscription_price_history (subscription_id, account_id, old_cost_cents, new_cost_cents)
    VALUES (NEW.id, NEW.account_id, OLD.cost_cents, NEW.cost_cents);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_subscriptions_price_history
AFTER UPDATE ON public.subscriptions
FOR EACH ROW EXECUTE FUNCTION public.record_subscription_price_change();