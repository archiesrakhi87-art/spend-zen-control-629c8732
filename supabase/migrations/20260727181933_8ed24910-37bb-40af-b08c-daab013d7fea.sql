GRANT EXECUTE ON FUNCTION public.is_account_member(uuid, uuid) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.has_account_role(uuid, uuid, public.app_role[]) TO authenticated, anon;