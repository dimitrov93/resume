-- When to say that something runs out: how many days before, at what hour, on whose phones. One rule for everything ('all')
-- and one of its own for a paper of a car. Without a row it is the default in private.reminder_rule, the same as DEFAULT_RULE in src/lib/expiry.ts.
create table public.reminder_rules (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  car_id uuid references public.cars (id) on delete cascade,
  what text not null check (what in ('all', 'insurance_due', 'casco_due', 'inspection_due', 'vignette_due')),
  -- Empty: no notifications.
  days smallint[] not null check (days <@ array[60, 30, 14, 7, 3, 1, 0]::smallint[]),
  hour smallint not null check (hour between 6 and 22),
  -- After the last day too, every day for a month, until there is a new date.
  again boolean not null,
  -- Whose phones; null is everybody's.
  member uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((what = 'all') = (car_id is null)),
  unique nulls not distinct (household_id, car_id, what)
);
create index on public.reminder_rules (car_id);
create index on public.reminder_rules (member);

revoke all on public.reminder_rules from anon, authenticated;
grant select, insert, update, delete on public.reminder_rules to authenticated, service_role;
alter table public.reminder_rules enable row level security;
create policy "own household" on public.reminder_rules for all to authenticated
  using (household_id = (select private.my_household()))
  with check (household_id = (select private.my_household())
    and (car_id is null or exists (select from public.cars c where c.id = car_id and c.household_id = (select private.my_household()))));
alter publication supabase_realtime add table public.reminder_rules;

-- The rule for a paper: its own, or the one for everything. A vignette can be for a month only, so the common rule does not speak a month before its end.
create function private.reminder_rule(household uuid, car uuid default null, paper text default 'all')
returns table (days smallint[], hour smallint, again boolean, member uuid)
language sql stable security definer set search_path = ''
as $$
  select case when paper = 'vignette_due' and not r.own then array(select d from unnest(r.days) d where d < 30) else r.days end, r.hour, r.again, r.member
  from (
    select x.days, x.hour, x.again, x.member, x.car_id is not null as own, case when x.car_id is null then 1 else 0 end as place
    from public.reminder_rules x
    where x.household_id = household and ((x.car_id = car and x.what = paper) or x.what = 'all')
    union all select array[30, 7, 1, 0]::smallint[], 9::smallint, true, null, false, 2
  ) r
  order by r.place limit 1
$$;

-- Whether it is the hour and the day to say it.
create function private.is_time(due date, days smallint[], hour smallint, again boolean, moment timestamptz) returns boolean
language sql immutable set search_path = ''
as $$
  select extract(hour from moment at time zone 'Europe/Sofia') = hour
    and (due - (moment at time zone 'Europe/Sofia')::date = any (days)
      or (again and days <> '{}' and due - (moment at time zone 'Europe/Sofia')::date between -30 and -1))
$$;

-- What has to be said in this hour about the cars and the documents, with the phones that want to know.
create function private.car_reminders(moment timestamptz) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'name', d.name, 'plate', d.plate, 'what', d.what, 'due', d.due, 'days', d.due - (moment at time zone 'Europe/Sofia')::date, 'phones', p.phones)), '[]')
  from (
    select c.household_id, c.id, c.name, c.plate, x.what, x.due, r.*
    from public.cars c
    cross join lateral (values
      ('insurance', 'insurance_due', c.insurance_due),
      ('casco', 'casco_due', c.casco_due),
      ('inspection', 'inspection_due', c.inspection_due),
      -- When the check found none, only an old one is still worth a word.
      ('vignette', 'vignette_due', case when c.vignette_found is distinct from false or c.vignette_due < (moment at time zone 'Europe/Sofia')::date then c.vignette_due end)
    ) x (what, paper, due)
    cross join lateral private.reminder_rule(c.household_id, c.id, x.paper) r
    union all
    select f.household_id, f.id, f.title, '', 'document', f.expires_on, r.*
    from public.documents f cross join lateral private.reminder_rule(f.household_id) r
  ) d
  cross join lateral (
    select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) as phones
    from public.push_subscriptions s where s.household_id = d.household_id and s.cars and (d.member is null or s.user_id = d.member)
  ) p
  where private.is_time(d.due, d.days, d.hour, d.again, moment) and p.phones is not null
$$;

-- Vaccines and visits need an appointment, so they follow the common rule; the rest is said at 9 on the day.
create function private.pet_reminders(moment timestamptz) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'pet', p.id, 'pet_name', p.name, 'name', c.name, 'days', c.due - (moment at time zone 'Europe/Sofia')::date, 'phones', s.phones)), '[]')
  from public.pet_care c
  join public.pets p on p.id = c.pet_id
  cross join lateral (
    select * from private.reminder_rule(c.household_id) where c.kind in ('vaccine', 'visit')
    union all select array[0]::smallint[], 9::smallint, false, null where c.kind not in ('vaccine', 'visit')
  ) r
  cross join lateral (
    select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) as phones
    from public.push_subscriptions s where s.household_id = c.household_id and s.pets and (r.member is null or s.user_id = r.member)
  ) s
  where private.is_time(c.due, r.days, r.hour, r.again, moment) and s.phones is not null
$$;

create or replace function public.car_reminders() returns jsonb language sql stable security definer set search_path = '' as $$ select private.car_reminders(now()) $$;
create or replace function public.pet_reminders() returns jsonb language sql stable security definer set search_path = '' as $$ select private.pet_reminders(now()) $$;

-- Every hour now: the hour is chosen by people.
create or replace function private.remind_cars() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if public.car_reminders() = '[]' then return; end if;
  perform net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/remind-cars',
    jsonb_build_object('token', (select value from private.secrets where name = 'sync_token')),
    timeout_milliseconds => 60000);
end $$;
create or replace function private.remind_pets() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if public.pet_reminders() = '[]' then return; end if;
  perform net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/remind-pets',
    jsonb_build_object('token', (select value from private.secrets where name = 'sync_token')),
    timeout_milliseconds => 60000);
end $$;

revoke all on function private.car_reminders(timestamptz), private.pet_reminders(timestamptz), private.reminder_rule(uuid, uuid, text), private.is_time(date, smallint[], smallint, boolean, timestamptz) from public, anon, authenticated;
select cron.schedule('car-reminders', '0 * * * *', 'select private.remind_cars()');
select cron.schedule('pet-reminders', '1 * * * *', 'select private.remind_pets()');
