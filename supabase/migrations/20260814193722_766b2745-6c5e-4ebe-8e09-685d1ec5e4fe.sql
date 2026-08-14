DROP POLICY IF EXISTS "webhook_log: authenticated no direct access" ON public.payments_webhook_events;
CREATE POLICY "webhook_log: authenticated no direct access" ON public.payments_webhook_events
  FOR SELECT TO authenticated
  USING (false);
