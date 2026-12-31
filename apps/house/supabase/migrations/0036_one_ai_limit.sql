-- For now all households share the free limit of Google. A household has a limit of its own only when `ai_limit` is set.
alter table public.households alter column ai_limit drop not null, alter column ai_limit drop default;
update public.households set ai_limit = null, ai_kept = false;

create or replace function private.ai_left_for(home uuid) returns int
language sql stable security definer set search_path = ''
as $$
  with today as (select (now() at time zone 'America/Los_Angeles')::date as day),
  google as (select
    coalesce((select top from private.ai_calls where model = 'gemini-3.5-flash-lite' and top is not null order by day desc limit 1), 500) as top,
    coalesce((select calls from private.ai_calls where model = 'gemini-3.5-flash-lite' and day = (select day from today)), 0) as calls),
  asked as (select a.household_id, a.asked, h.ai_kept from private.ai_asked a join public.households h on h.id = a.household_id where a.day = (select day from today))
  -- Without a limit the first line is null, and `least` leaves it out.
  select greatest(0, least(
    h.ai_limit - coalesce((select a.asked from asked a where a.household_id = h.id), 0),
    google.top - google.calls,
    case when h.ai_kept or not exists (select from public.households k where k.ai_kept and k.deleted_at is null) then google.top - google.calls
      else google.top - (select coalesce(sum(k.ai_limit), 0) from public.households k where k.ai_kept and k.deleted_at is null) - (select coalesce(sum(a.asked), 0) from asked a where not a.ai_kept) end))::int
  from public.households h, google where h.id = home
$$;

create or replace function public.ai_left() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('left', private.ai_left_for(h.id),
    'top', coalesce(h.ai_limit, (select top from private.ai_calls where model = 'gemini-3.5-flash-lite' and top is not null order by day desc limit 1), 500),
    'again', ((now() at time zone 'America/Los_Angeles')::date + 1)::timestamp at time zone 'America/Los_Angeles')
  from public.households h where h.id = private.my_household()
$$;
