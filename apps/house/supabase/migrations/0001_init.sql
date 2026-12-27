-- Household app. Every row belongs to one household; RLS lets only its members in.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  unique (user_id, household_id)
);
create index on public.members (household_id);

-- One-time codes. Only the hash is stored, and only the "join" edge function reads them.
create table private.invites (
  code_hash text primary key,
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade, -- set = password reset for that member
  expires_at timestamptz not null default now() + interval '30 days',
  used_at timestamptz
);
create index on private.invites (household_id);
create index on private.invites (user_id);

create function private.my_household() returns uuid
language sql stable security definer set search_path = ''
as $$ select household_id from public.members where user_id = (select auth.uid()) $$;
revoke all on function private.my_household() from public, anon;
grant execute on function private.my_household() to authenticated;

create table public.cars (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  name text not null,
  info text not null default '',
  paint text not null default 'light' check (paint in ('light', 'red', 'blue', 'dark', 'amber')),
  km integer check (km >= 0),
  oil_due_km integer check (oil_due_km >= 0),
  oil_interval_km integer not null default 15000 check (oil_interval_km > 0),
  vignette_due date,
  insurance_due date,
  inspection_due date,
  tires text not null default '',
  oil_spec text not null default '',
  spare_tires text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, household_id)
);
create index on public.cars (household_id);

create table public.car_log (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household(),
  car_id uuid not null,
  happened_on date not null default current_date,
  what text not null check (char_length(what) between 1 and 300),
  km integer check (km >= 0),
  created_at timestamptz not null default now(),
  foreign key (car_id, household_id) references public.cars (id, household_id) on delete cascade
);
create index on public.car_log (car_id, household_id);
create index on public.car_log (household_id);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  note text not null default '',
  list text not null default 'house' check (list in ('house', 'home', 'cars')),
  due date,
  assignee uuid, -- null = both
  repeat text check (repeat in ('week', 'month', 'quarter', 'half', 'year')),
  last_done date,
  done_at timestamptz,
  spawned_from uuid references public.tasks (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (assignee, household_id) references public.members (user_id, household_id)
);
create index on public.tasks (household_id, done_at, due);
create index on public.tasks (assignee, household_id);
create index on public.tasks (spawned_from);

create table public.shopping (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  qty text not null default '',
  aisle text not null default 'other' check (aisle in ('produce', 'fridge', 'pantry', 'home', 'other')),
  in_cart boolean not null default false,
  bought_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.shopping (household_id, bought_at);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  shelf text not null check (shelf in ('sizes', 'people', 'readings')),
  title text not null check (char_length(title) between 1 and 120),
  value text not null default '',
  phone text not null default '',
  noted_on date,
  created_at timestamptz not null default now()
);
create index on public.notes (household_id, shelf);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  path text not null unique,
  mime text not null default '',
  size integer not null default 0,
  expires_on date,
  created_at timestamptz not null default now()
);
create index on public.documents (household_id);

-- Finishing a repeating task creates the next one; undoing removes it again.
create function public.set_task_done(task_id uuid, is_done boolean) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  t public.tasks;
  today date := (now() at time zone 'Europe/Sofia')::date;
  step interval;
begin
  select * into t from public.tasks where id = task_id for update;
  if not found or (t.done_at is not null) = is_done then return; end if;
  if is_done then
    update public.tasks set done_at = now() where id = task_id;
    if t.repeat is not null then
      step := case t.repeat when 'week' then interval '7 days' when 'month' then interval '1 month'
        when 'quarter' then interval '3 months' when 'half' then interval '6 months' else interval '1 year' end;
      insert into public.tasks (household_id, title, note, list, due, assignee, repeat, last_done, spawned_from)
      values (t.household_id, t.title, t.note, t.list, (today + step)::date, t.assignee, t.repeat, today, t.id);
    end if;
  else
    delete from public.tasks where spawned_from = task_id and done_at is null;
    update public.tasks set done_at = null where id = task_id;
  end if;
end $$;
revoke all on function public.set_task_done(uuid, boolean) from public, anon;
grant execute on function public.set_task_done(uuid, boolean) to authenticated;

-- Only the "join" function can create accounts: claiming an invite allows one email for a minute.
create table private.allowed_emails (
  email text primary key,
  until timestamptz not null
);

create function private.require_invite() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update private.allowed_emails set until = now() where email = lower(new.email) and until > now();
  if not found then
    raise exception 'Sign-up is by invitation only';
  end if;
  return new;
end $$;
revoke all on function private.require_invite() from public, anon, authenticated;
create trigger require_invite before insert on auth.users
  for each row execute function private.require_invite();

create function public.claim_invite(hash text, for_email text) returns table (household_id uuid, user_id uuid)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  return query update private.invites i set used_at = now()
    where i.code_hash = hash and i.used_at is null and i.expires_at > now()
    returning i.household_id, i.user_id;
  if found then
    insert into private.allowed_emails (email, until) values (lower(for_email), now() + interval '1 minute')
    on conflict (email) do update set until = excluded.until;
  end if;
end $$;
create function public.release_invite(hash text, for_email text) returns void
language sql security definer set search_path = ''
as $$
  update private.invites set used_at = null where code_hash = hash;
  update private.allowed_emails set until = now() where email = lower(for_email);
$$;
revoke all on function public.claim_invite(text, text), public.release_invite(text, text) from public, anon, authenticated;
grant execute on function public.claim_invite(text, text), public.release_invite(text, text) to service_role;

revoke all on all tables in schema public from anon, authenticated;
grant select on public.households, public.members to authenticated;
grant select, insert, update, delete on public.tasks, public.shopping, public.cars, public.car_log, public.notes, public.documents to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;

alter table public.households enable row level security;
alter table public.members enable row level security;
create policy "own household" on public.households for select to authenticated using (id = (select private.my_household()));
create policy "own household" on public.members for select to authenticated using (household_id = (select private.my_household()));

do $$
declare t text;
begin
  foreach t in array array['tasks', 'shopping', 'cars', 'car_log', 'notes', 'documents'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "own household" on public.%I for all to authenticated using (household_id = (select private.my_household())) with check (household_id = (select private.my_household()))', t);
    execute format('alter publication supabase_realtime add table public.%I', t);
  end loop;
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 20971520, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic']);
create policy "household files" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select private.my_household())::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select private.my_household())::text);
