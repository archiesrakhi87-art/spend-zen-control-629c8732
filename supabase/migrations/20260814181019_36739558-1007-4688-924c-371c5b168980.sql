-- reset_stripe_ids_for_managed_payments: clear catalog + customer ids from the old payment account
UPDATE public.billing_plans SET
  stripe_product_id = NULL,
  stripe_price_id_month = NULL,
  stripe_price_id_year = NULL,
  stripe_price_id_once = NULL,
  stripe_price_id_metered = NULL,
  stripe_price_id_metered_seat = NULL;

UPDATE public.account_billing SET
  customer_id = NULL,
  subscription_id = NULL;