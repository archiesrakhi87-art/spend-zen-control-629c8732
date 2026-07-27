REVOKE EXECUTE ON FUNCTION public.is_account_member(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.has_account_role(uuid, uuid, public.app_role[]) FROM anon, public;