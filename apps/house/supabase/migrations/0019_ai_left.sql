-- How many times each AI model was asked today. Google has no way to ask how much of the free quota is left, so the app counts.
-- The quota is for the whole key and its day starts at midnight in California.
create table private.ai_calls (
  day date not null default (now() at time zone 'America/Los_Angeles')::date,
  model text not null,
  calls int not null default 0,
  -- What Google said the limit is, when it was reached.
  top int,
  primary key (model, day)
);

-- One more call; with `reached` Google refused because this daily limit is used up.
create function public.count_ai_call(used_model text, reached int default null) returns void
language sql security definer set search_path = ''
as $$
  insert into private.ai_calls as c (model, calls, top) values (used_model, coalesce(reached, 1), reached)
  on conflict (model, day) do update set
    calls = case when reached is null then c.calls + 1 else greatest(c.calls, reached) end,
    top = coalesce(reached, c.top)
$$;
revoke all on function public.count_ai_call(text, int) from public, anon, authenticated;
grant execute on function public.count_ai_call(text, int) to service_role;

-- How many receipts can still be read today: {"left", "top", "again"}. One receipt is one call, whatever the number of photos.
-- 500 a day is the free limit of the model that reads them, until Google says another.
create function public.ai_left() returns jsonb
language sql stable security definer set search_path = ''
as $$
  with today as (select (now() at time zone 'America/Los_Angeles')::date as day),
  used as (select coalesce((select calls from private.ai_calls where model = 'gemini-3.5-flash-lite' and day = (select day from today)), 0) as calls),
  known as (select coalesce((select top from private.ai_calls where model = 'gemini-3.5-flash-lite' and top is not null order by day desc limit 1), 500) as top)
  select jsonb_build_object('left', greatest(0, top - calls), 'top', top, 'again', (day + 1)::timestamp at time zone 'America/Los_Angeles')
  from today, used, known where private.my_household() is not null
$$;
revoke all on function public.ai_left() from public, anon;
grant execute on function public.ai_left() to authenticated;
