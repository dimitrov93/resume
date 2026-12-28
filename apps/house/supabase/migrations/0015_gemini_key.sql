-- The key for reading receipts is kept with the other secrets, as 'gemini' in private.secrets; only the functions can ask for it.
create function public.gemini_key() returns text
language sql stable security definer set search_path = ''
as $$ select value from private.secrets where name = 'gemini' $$;
revoke all on function public.gemini_key() from public, anon, authenticated;
grant execute on function public.gemini_key() to service_role;
