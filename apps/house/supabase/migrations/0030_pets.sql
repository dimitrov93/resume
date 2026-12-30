-- The pets of the household: what they need again and again, medicines by doses, and what was done.
create table public.pets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  kind text not null default 'dog' check (kind in ('dog', 'cat', 'bunny', 'other')),
  coat text not null default 'ginger' check (coat in ('ginger', 'brown', 'black', 'white', 'grey')),
  breed text not null default '',
  born date,
  chip text not null default '',
  food text not null default '',
  allergy text not null default '',
  vet text not null default '',
  vet_phone text not null default '',
  -- {"path": …} in the bucket "documents"; without it the drawing is shown.
  photo jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, household_id)
);
create index on public.pets (household_id);

-- A vaccine, drops, a pill, a visit or grooming, with the day it is needed again.
create table public.pet_care (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household(),
  pet_id uuid not null,
  kind text not null check (kind in ('vaccine', 'drops', 'pill', 'visit', 'grooming')),
  name text not null check (char_length(name) between 1 and 80),
  note text not null default '',
  last_on date not null,
  every_months smallint not null default 0 check (every_months between 0 and 60),
  -- Null when it is not needed again.
  due date,
  created_at timestamptz not null default now(),
  foreign key (pet_id, household_id) references public.pets (id, household_id) on delete cascade
);
create index on public.pet_care (pet_id, household_id);
create index on public.pet_care (household_id);

-- A medicine for some days, a few times a day.
create table public.pet_courses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household(),
  pet_id uuid not null,
  name text not null check (char_length(name) between 1 and 80),
  dose text not null default '',
  times smallint not null check (times between 1 and 3),
  starts_on date not null,
  -- A course that was stopped on its first day ends the day before.
  ends_on date not null check (ends_on >= starts_on - 1),
  created_at timestamptz not null default now(),
  unique (id, household_id),
  foreign key (pet_id, household_id) references public.pets (id, household_id) on delete cascade
);
create index on public.pet_courses (pet_id, household_id);
create index on public.pet_courses (household_id);

-- One given dose. It can be written only once, so two people can't both give it.
create table public.pet_doses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household(),
  course_id uuid not null,
  day date not null,
  slot smallint not null check (slot between 0 and 2),
  given_by uuid default auth.uid(),
  given_at timestamptz not null default now(),
  unique (course_id, day, slot),
  foreign key (course_id, household_id) references public.pet_courses (id, household_id) on delete cascade
);
create index on public.pet_doses (course_id, household_id);
create index on public.pet_doses (household_id, day);

-- What was done and when; a weighing has `kg`.
create table public.pet_log (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household(),
  pet_id uuid not null,
  happened_on date not null,
  what text not null check (char_length(what) between 1 and 300),
  kg numeric(5, 2) check (kg > 0),
  done_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (pet_id, household_id) references public.pets (id, household_id) on delete cascade
);
create index on public.pet_log (pet_id, household_id);
create index on public.pet_log (household_id);

do $$
declare t text;
begin
  foreach t in array array['pets', 'pet_care', 'pet_courses', 'pet_doses', 'pet_log'] loop
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own household" on public.%I for all to authenticated using (household_id = (select private.my_household())) with check (household_id = (select private.my_household()))', t);
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;

-- A notification on the day; for what needs an appointment, a week before too.
alter table public.push_subscriptions add column pets boolean not null default true;

create function public.pet_reminders() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'pet', p.id, 'pet_name', p.name, 'name', c.name, 'days', c.due - t.today, 'phones', s.phones)), '[]')
  from public.pet_care c
  join public.pets p on p.id = c.pet_id
  cross join (select (now() at time zone 'Europe/Sofia')::date as today) t
  cross join lateral (
    select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) as phones
    from public.push_subscriptions s where s.household_id = c.household_id and s.pets
  ) s
  where (c.due = t.today or (c.kind in ('vaccine', 'visit') and c.due = t.today + 7)) and s.phones is not null
$$;

create function private.remind_pets() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  -- pg_cron runs in UTC, so the job starts for both summer and winter time and only one of them is 9 o'clock.
  if extract(hour from now() at time zone 'Europe/Sofia') <> 9 or public.pet_reminders() = '[]' then return; end if;
  perform net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/remind-pets',
    jsonb_build_object('token', (select value from private.secrets where name = 'sync_token')),
    timeout_milliseconds => 60000);
end $$;

revoke all on function public.pet_reminders(), private.remind_pets() from public, anon, authenticated;
grant execute on function public.pet_reminders() to service_role;
select cron.schedule('pet-reminders', '1 6,7 * * *', 'select private.remind_pets()');
