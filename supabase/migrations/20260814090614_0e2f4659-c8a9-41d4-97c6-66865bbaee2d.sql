-- restore_test_workspace_to_free: revert verification-run entitlement
UPDATE public.account_billing
SET plan_code = 'personal_free', status = 'canceled', subscription_id = NULL, billing_interval = 'month', is_lifetime = false
WHERE account_id = '7c63cab5-e372-48d3-b868-0507258a00e2';

UPDATE public.accounts
SET plan_code = 'personal_free'
WHERE id = '7c63cab5-e372-48d3-b868-0507258a00e2';