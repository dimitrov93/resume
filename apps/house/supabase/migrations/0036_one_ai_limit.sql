-- For now all households share the free limit of Google. `households.ai_limit` and `ai_kept` (0033) are not used.
create or replace function private.ai_left_for(home uuid) returns int
language sql stable security definer set search_path = ''
as $$
  select greatest(0,
    coalesce((select top from private.ai_calls where model = 'gemini-3.5-flash-lite' and top is not null order by day desc limit 1), 500)
    - coalesce((select calls from private.ai_calls where model = 'gemini-3.5-flash-lite' and day = (now() at time zone 'America/Los_Angeles')::date), 0))
  from public.households h where h.id = home
$$;

create or replace function public.ai_left() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('left', private.ai_left_for(h.id),
    'top', coalesce((select top from private.ai_calls where model = 'gemini-3.5-flash-lite' and top is not null order by day desc limit 1), 500),
    'again', ((now() at time zone 'America/Los_Angeles')::date + 1)::timestamp at time zone 'America/Los_Angeles')
  from public.households h where h.id = private.my_household()
$$;
