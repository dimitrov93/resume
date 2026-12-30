-- The children of the household: the weekly program, doctors, medicines, vaccines, measurements, school, memories and contacts.
create table public.kids (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  born date,
  place text not null default '' check (char_length(place) <= 60),
  -- The drawing.
  cut text not null default 'curly' check (cut in ('tails', 'short', 'long', 'curly')),
  hair text not null default 'brown' check (hair in ('brown', 'black', 'blond', 'red')),
  skin text not null default 'light' check (skin in ('light', 'tan', 'dark')),
  shirt text not null default 'leaf' check (shirt in ('coral', 'sky', 'leaf', 'plum')),
  blood text not null default '' check (blood in ('', '0+', 'A+', 'B+', 'AB+', '0-', 'A-', 'B-', 'AB-')),
  -- [{"name", "signs", "help"}]
  allergies jsonb not null default '[]' check (jsonb_typeof(allergies) = 'array'),
  -- {"clothes", "shoes", "hat"}
  sizes jsonb not null default '{}' check (jsonb_typeof(sizes) = 'object'),
  -- What to take the next day: [{"name", "packed"}]
  bag jsonb not null default '[]' check (jsonb_typeof(bag) = 'array'),
  -- The given vaccines by their key in kids.ts, with the day, or "" when the day is not known.
  vaccines jsonb not null default '{}' check (jsonb_typeof(vaccines) = 'object'),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, household_id)
);
create index on public.kids (household_id);

-- Everything written for a child. One table, so that opening the app asks one thing more, not ten; `data` has what only one kind needs.
create table public.kid_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  -- Null is for all children; only a contact can be.
  kid_id uuid,
  kind text not null check (kind in ('plan', 'visit', 'event', 'course', 'measure', 'fee', 'memory', 'person')),
  title text not null check (char_length(title) between 1 and 120),
  note text not null default '' check (char_length(note) <= 1000),
  -- The day of a visit, an event, a measurement or a memory; the first day of a medicine; the last day to pay.
  day date,
  at time,
  -- The last day of a medicine. One that was stopped on its first day ends the day before.
  until date check (until >= day - 1),
  -- The days of the week of an activity, 0 is Monday.
  days smallint[] not null default '{}' check (days <@ '{0,1,2,3,4,5,6}'::smallint[]),
  -- The hours of a medicine, in order.
  hours time[] not null default '{}' check (cardinality(hours) <= 6 and array_position(hours, null) is null),
  -- How many minutes before an activity to say it; null is never.
  remind smallint check (remind between 0 and 240),
  -- Who takes the child: a person of the household, a contact, or '' for nobody.
  who text not null default '' check (char_length(who) <= 60),
  done boolean not null default false,
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  unique (id, household_id),
  foreign key (kid_id, household_id) references public.kids (id, household_id) on delete cascade,
  check (kid_id is not null or kind = 'person'),
  check (kind in ('plan', 'person') or day is not null),
  check (kind not in ('plan', 'visit') or at is not null),
  check (kind <> 'plan' or cardinality(days) > 0),
  check (kind <> 'course' or (until is not null and cardinality(hours) > 0))
);
create index on public.kid_items (household_id);
create index on public.kid_items (kid_id, household_id);
create index on public.kid_items (kind, day);

-- One given dose. It can be written only once, so two people can't both give it.
create table public.kid_doses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  item_id uuid not null,
  day date not null,
  slot smallint not null check (slot between 0 and 5),
  given_by uuid default auth.uid(),
  given_at timestamptz not null default now(),
  unique (item_id, day, slot),
  foreign key (item_id, household_id) references public.kid_items (id, household_id) on delete cascade
);
create index on public.kid_doses (item_id, household_id);
create index on public.kid_doses (household_id, day);

do $$
declare
  t text;
  mine constant text := 'household_id = any (array(select private.my_households()))';
begin
  foreach t in array array['kids', 'kid_items', 'kid_doses'] loop
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own household" on public.%I for all to authenticated using (%s) with check (%s)', t, mine, mine);
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;

alter table public.push_subscriptions add column kids boolean not null default true;

-- What was already said, for a few days, so that nothing is said twice.
create table private.kid_told (
  key text primary key,
  told_at timestamptz not null default now()
);

-- What has to be said in the last ten minutes before `now_at`. `who` is for whom; not a person of the household is for everybody.
create function private.kid_reminders(now_at timestamptz) returns table (key text, household_id uuid, kid_id uuid, who text, what jsonb)
language sql stable security definer set search_path = ''
as $$
  with days as (
    select (now_at at time zone 'Europe/Sofia')::date + n as day from generate_series(0, 1) n
  ), said as (
    -- Time to leave for an activity; one day can have another person or be skipped.
    select i.id::text || d.day as key, i.household_id, i.kid_id, coalesce(c.change ->> 'who', i.who) as who, i.created_at,
      (d.day + i.at) at time zone 'Europe/Sofia' - make_interval(mins => i.remind) as moment,
      jsonb_build_object('is', 'plan', 'title', i.title, 'at', to_char(i.at, 'FMHH24:MI'), 'place', i.data ->> 'place') as what
    from public.kid_items i cross join days d
    cross join lateral (select i.data -> 'changes' -> d.day::text as change) c
    where i.kind = 'plan' and i.remind is not null and (extract(isodow from d.day) - 1)::smallint = any (i.days)
      and coalesce(c.change ->> 'off', '') <> 'true'
    union all
    -- A doctor: the evening before and an hour before.
    select i.id::text || i.day || i.at || m.n, i.household_id, i.kid_id, i.who, i.created_at,
      case m.n when 1 then (i.day - 1 + time '18:00') at time zone 'Europe/Sofia' else (i.day + i.at) at time zone 'Europe/Sofia' - interval '1 hour' end,
      jsonb_build_object('is', 'visit', 'title', i.title, 'at', to_char(i.at, 'FMHH24:MI'), 'tomorrow', m.n = 1, 'place', i.data ->> 'place')
    from public.kid_items i cross join (values (1), (2)) m (n)
    where i.kind = 'visit' and not i.done and i.day in (select day from days)
    union all
    select i.id::text || i.day, i.household_id, i.kid_id, '', i.created_at, (i.day - 1 + time '18:00') at time zone 'Europe/Sofia',
      jsonb_build_object('is', 'event', 'title', i.title, 'at', to_char(i.at, 'FMHH24:MI'), 'note', i.note)
    from public.kid_items i where i.kind = 'event' and i.day in (select day from days)
    union all
    select i.id::text || i.day, i.household_id, i.kid_id, '', i.created_at, (i.day - 1 + time '09:00') at time zone 'Europe/Sofia',
      jsonb_build_object('is', 'fee', 'title', i.title)
    from public.kid_items i where i.kind = 'fee' and not i.done and i.day in (select day from days)
    union all
    -- A medicine, unless somebody gave it already.
    select i.id::text || d.day || h.hour, i.household_id, i.kid_id, '', i.created_at, (d.day + h.hour) at time zone 'Europe/Sofia',
      jsonb_build_object('is', 'course', 'title', i.title, 'note', i.note)
    from public.kid_items i cross join days d cross join lateral unnest(i.hours) with ordinality h (hour, n)
    where i.kind = 'course' and d.day between i.day and i.until
      and not exists (select from public.kid_doses g where g.item_id = i.id and g.day = d.day and g.slot = h.n - 1)
    union all
    -- The vaccines of the first years, a week before; the keys and months are those of VACCINES in kids.ts.
    select k.id::text || v.key, k.household_id, k.id, '', k.created_at, ((k.born + make_interval(months => v.months))::date - 7 + time '09:00') at time zone 'Europe/Sofia',
      jsonb_build_object('is', 'vaccine', 'title', v.name)
    from public.kids k cross join (values ('hexa1', 2, 'Шесткомпонентна ваксина'), ('pcv1', 2, 'Ваксина срещу пневмококи'), ('hexa2', 3, 'Шесткомпонентна ваксина'),
      ('hexa3', 4, 'Шесткомпонентна ваксина'), ('pcv2', 4, 'Ваксина срещу пневмококи'), ('pcv3', 12, 'Ваксина срещу пневмококи'),
      ('mmr1', 13, 'Ваксина срещу морбили, паротит и рубеола'), ('penta', 16, 'Петкомпонентна ваксина')) v (key, months, name)
    where k.born > (now_at - interval '18 months')::date and not k.vaccines ? v.key
  )
  select s.key || (s.what ->> 'is'), s.household_id, s.kid_id, s.who, s.what from said s
  where s.moment <= now_at and s.moment > now_at - interval '10 minutes' and s.moment > s.created_at
    and not exists (select from private.kid_told t where t.key = s.key || (s.what ->> 'is'))
$$;

-- Gives every reminder only once, with the phones it is for.
create function public.take_kid_reminders() returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare taken jsonb;
begin
  delete from private.kid_told where told_at < now() - interval '3 days';
  with due as materialized (
    select * from private.kid_reminders(now())
  ), new as (
    insert into private.kid_told (key) select key from due on conflict do nothing returning key
  )
  select jsonb_agg(d.what || jsonb_build_object('key', d.key, 'kid', d.kid_id, 'name', k.name, 'phones', p.phones)) into taken
  from due d join new n on n.key = d.key join public.kids k on k.id = d.kid_id
  cross join lateral (
    select jsonb_agg(private.phone(s)) as phones from public.push_subscriptions s
    where s.household_id = d.household_id and s.kids and (s.user_id::text = d.who
      or not exists (select from public.members m where m.household_id = d.household_id and m.user_id::text = d.who))
  ) p
  where p.phones is not null;
  return coalesce(taken, '[]');
end $$;

create function private.remind_kids() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select from private.kid_reminders(now())) then return; end if;
  perform net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/remind-kids',
    jsonb_build_object('token', (select value from private.secrets where name = 'sync_token')),
    timeout_milliseconds => 30000);
end $$;

revoke all on function private.kid_reminders(timestamptz), public.take_kid_reminders(), private.remind_kids() from public, anon, authenticated;
revoke all on private.kid_told from public, anon, authenticated;
grant execute on function public.take_kid_reminders() to service_role;
select cron.schedule('kid-reminders', '*/5 * * * *', 'select private.remind_kids()');
