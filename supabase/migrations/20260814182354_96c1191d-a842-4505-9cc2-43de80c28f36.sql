-- Reset stale payment catalog references so plans resolve to the managed payment catalog
UPDATE public.billing_plans
SET stripe_product_id = NULL,
    stripe_price_id_month = NULL,
    stripe_price_id_year = NULL,
    stripe_price_id_once = NULL
WHERE code IN ('personal_plus','personal_plus_lifetime','business','business_lifetime');