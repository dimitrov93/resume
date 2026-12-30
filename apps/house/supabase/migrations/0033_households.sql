-- One person can be in several households, and anybody with a Google account can make one of their own.
-- Which household a request is for comes in the header "x-household"; row level security checks that the person is in it.

alter table public.households
  add column kind text not null default 'house' check (kind in ('house', 'block', 'villa')),
  add column hue text not null default 'pine' check (hue in ('pine', 'honey', 'sky', 'coral')),
  -- Hidden from everybody but its owners, who can bring it back for 30 days.
  add column deleted_at timestamptz,
  -- How many times a day it can ask the AI. `ai_kept`: the others can't use up this part of the free limit of Google.
  add column ai_limit int not null default 50 check (ai_limit >= 0),
  add column ai_kept boolean not null default false,
  -- For its files.
  add column room_mb int not null default 100 check (room_mb >= 0);
-- Those from before there were others.
update public.households set ai_limit = 200, ai_kept = true, room_mb = 700;
alter table public.households add constraint households_name_check check (char_length(name) between 1 and 40);

alter table public.members
  add column role text not null default 'member' check (role in ('owner', 'member')),
  add column joined_at timestamptz not null default now();
update public.members set role = 'owner';
-- The tasks of a person who leaves become for everybody.
alter table public.tasks drop constraint tasks_assignee_household_id_fkey;
alter table public.members drop constraint members_pkey, drop constraint members_user_id_household_id_key, add primary key (user_id, household_id);
alter table public.tasks add foreign key (assignee, household_id) references public.members (user_id, household_id) on delete set null (assignee);

/* ---------- Which households a request can see ---------- */

create function private.asked_household() returns uuid
language sql stable set search_path = ''
as $$
  select case
    when h is null then null
    when h ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then h::uuid
    -- Something else matches no household.
    else '00000000-0000-0000-0000-000000000000'::uuid
  end from (select nullif(current_setting('request.headers', true), '')::json ->> 'x-household' as h) x
$$;

-- All of mine, or only the one that was asked for. Realtime and the files come without the header.
create function private.my_households() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select m.household_id from public.members m join public.households h on h.id = m.household_id
  where m.user_id = (select auth.uid()) and h.deleted_at is null
    and m.household_id = coalesce(private.asked_household(), m.household_id)
$$;

-- The one that new rows are written to.
create or replace function private.my_household() returns uuid
language sql stable security definer set search_path = ''
as $$
  select m.household_id from public.members m join public.households h on h.id = m.household_id
  where m.user_id = (select auth.uid()) and h.deleted_at is null
    and m.household_id = coalesce(private.asked_household(), m.household_id)
  order by m.joined_at, m.household_id limit 1
$$;

create function private.owned_households() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select m.household_id from public.members m join public.households h on h.id = m.household_id
  where m.user_id = (select auth.uid()) and m.role = 'owner' and h.deleted_at is null
    and m.household_id = coalesce(private.asked_household(), m.household_id)
$$;
revoke all on function private.asked_household(), private.my_households(), private.owned_households() from public, anon;
grant execute on function private.asked_household(), private.my_households(), private.owned_households() to authenticated;

-- Every "own household" policy, whatever tables there are by now.
do $$
declare
  p record;
  one constant text := '( SELECT private.my_household() AS my_household)';
  many constant text := 'any (array(select private.my_households()))';
begin
  for p in select tablename, qual, with_check from pg_policies where schemaname = 'public' and policyname = 'own household' and tablename <> 'member_invites' loop
    execute format('alter policy "own household" on public.%I using (%s)', p.tablename, replace(p.qual, one, many))
      || case when p.with_check is null then '' else format(' with check (%s)', replace(p.with_check, one, many)) end;
  end loop;
  if exists (select from pg_policies where schemaname = 'public' and policyname = 'own household' and tablename <> 'member_invites' and (qual like '%my_household()%' or with_check like '%my_household()%')) then
    raise exception 'A policy was not changed';
  end if;
end $$;

-- Files: the first folder is the household. The room is checked only for new ones.
create function private.has_room(folder text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select from public.households h where h.id::text = folder
    and (select coalesce(sum((o.metadata ->> 'size')::bigint), 0) from storage.objects o where o.bucket_id = 'documents' and o.name like folder || '/%') < h.room_mb * 1048576::bigint)
$$;
revoke all on function private.has_room(text) from public, anon;
grant execute on function private.has_room(text) to authenticated;
alter policy "household files" on storage.objects
  using (bucket_id = 'documents' and (storage.foldername(name))[1] in (select h::text from private.my_households() h))
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] in (select h::text from private.my_households() h) and private.has_room((storage.foldername(name))[1]));

/* ---------- Phones: what one gets is chosen for each household ---------- */

alter table public.push_subscriptions drop constraint push_subscriptions_pkey, add primary key (endpoint, household_id);
alter policy "own phone" on public.push_subscriptions
  using (user_id = (select auth.uid()) and household_id = any (array(select private.my_households())))
  with check (user_id = (select auth.uid()) and household_id = any (array(select private.my_households())));

-- A phone belongs to the person who signed in on it last.
create function private.take_phone() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.push_subscriptions where endpoint = new.endpoint and user_id <> new.user_id;
  return new;
end $$;
create trigger take_phone before insert on public.push_subscriptions for each row execute function private.take_phone();

-- What a function needs to send to a phone. The household is in the link of the notification, and by name for who has more than one.
create function private.phone(s public.push_subscriptions) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'home', s.household_id, 'home_name',
    case when (select count(*) from public.members m join public.households h on h.id = m.household_id where m.user_id = s.user_id and h.deleted_at is null) > 1
      then (select name from public.households where id = s.household_id) end)
$$;
do $$
declare
  f text;
  old text;
  new text;
begin
  foreach f in array array['private.car_reminders(timestamptz)', 'private.pet_reminders(timestamptz)', 'public.take_reminders()'] loop
    old := pg_get_functiondef(f::regprocedure);
    new := regexp_replace(old, 'jsonb_build_object\(''endpoint'', (\w)\.endpoint, ''p256dh'', \1\.p256dh, ''auth'', \1\.auth\)', 'private.phone(\1)');
    if new = old then raise exception '% was not changed', f; end if;
    execute new;
  end loop;
end $$;

-- Nothing about the household comes to who has left it.
create function private.after_leaving() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.push_subscriptions where user_id = old.user_id and household_id = old.household_id;
  update public.reminder_rules set member = null where member = old.user_id and household_id = old.household_id;
  return null;
end $$;
create trigger after_leaving after delete on public.members for each row execute function private.after_leaving();

/* ---------- Invitations ---------- */

alter table public.member_invites drop constraint member_invites_pkey;
alter table public.member_invites
  add column id uuid primary key default gen_random_uuid(),
  alter column email drop not null,
  add column code text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  add column invited_by uuid references auth.users (id) on delete set null,
  add column expires_at timestamptz not null default now() + interval '7 days',
  -- Who opened a link that is not for a known address, and waits for an owner.
  add column guest uuid references auth.users (id) on delete cascade,
  add column guest_name text,
  add column guest_avatar text;
alter table public.member_invites alter column household_id drop default;
create index on public.member_invites (invited_by);
create index on public.member_invites (guest);
-- An address that is in already must not get in again after it has left.
update public.member_invites i set expires_at = now()
  where exists (select from public.members m join auth.users u on u.id = m.user_id where m.household_id = i.household_id and lower(u.email) = i.email);
revoke insert, delete on public.member_invites from authenticated;
alter policy "own household" on public.member_invites
  using (household_id = any (array(select private.owned_households()))) with check (false);

-- Gmail does not care about dots and what is after a plus.
create function private.plain_mail(mail text) returns text
language sql immutable set search_path = ''
as $$
  select case when split_part(m, '@', 2) in ('gmail.com', 'googlemail.com')
    then replace(split_part(split_part(m, '@', 1), '+', 1), '.', '') || '@gmail.com' else m end
  from (select lower(trim(mail)) as m) x
$$;

-- Who is signed in, as Google says it. Nothing for an account without a verified Google address.
create function private.google_me() returns table (uid uuid, email text, name text, avatar text)
language sql stable security definer set search_path = ''
as $$
  select i.user_id, lower(g ->> 'email'),
    left(coalesce(nullif(split_part(trim(coalesce(g ->> 'full_name', g ->> 'name', '')), ' ', 1), ''), split_part(g ->> 'email', '@', 1)), 40),
    coalesce(g ->> 'avatar_url', g ->> 'picture', '')
  from auth.identities i cross join lateral (select i.identity_data as g) x
  where i.user_id = auth.uid() and i.provider = 'google' and (g ->> 'email_verified')::boolean
  order by i.last_sign_in_at desc nulls last limit 1
$$;

create function private.owns(home uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select from public.members m join public.households h on h.id = m.household_id
    where m.household_id = home and m.user_id = auth.uid() and m.role = 'owner' and h.deleted_at is null)
$$;
create function private.is_in(home uuid, person uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select from public.members where household_id = home and user_id = person) $$;

-- Sends a notification to all phones of some people.
create function private.tell(people uuid[], home uuid, title text, body text, url text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  phones jsonb;
begin
  select jsonb_agg(p) into phones from (
    select distinct on (s.endpoint) jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'home', home) as p
    from public.push_subscriptions s where s.user_id = any (people)
  ) x;
  if phones is null then return; end if;
  perform net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/tell',
    jsonb_build_object('token', (select value from private.secrets where name = 'sync_token'), 'phones', phones,
      'push', jsonb_build_object('title', title, 'body', body, 'url', url, 'tag', 'home-' || home)),
    timeout_milliseconds => 30000);
end $$;
create function private.owners(home uuid) returns uuid[]
language sql stable security definer set search_path = ''
as $$ select array_agg(user_id) from public.members where household_id = home and role = 'owner' $$;

-- Anybody with a Google account can have one here; only the other ways to sign up are closed.
create or replace function private.require_invite() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(new.raw_app_meta_data ->> 'provider', 'google') <> 'google' then
    raise exception 'Sign-in is only with Google';
  end if;
  return new;
end $$;

/* ---------- What the app calls. A text that comes back is what went wrong; null means done. ---------- */

-- Kept for phones that still have the older app open.
create or replace function public.sync_me() returns boolean
language sql stable security definer set search_path = ''
as $$ select private.my_household() is not null $$;

-- Me, my households, the invitations for me and what I wait for.
create function public.my_homes() returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me record;
begin
  select * into me from private.google_me();
  if me.uid is null then return null; end if;
  update public.members set avatar_url = me.avatar where user_id = me.uid and avatar_url <> me.avatar;
  return jsonb_build_object(
    'name', me.name, 'email', me.email, 'avatar_url', me.avatar,
    'homes', (
      select coalesce(jsonb_agg(jsonb_build_object('id', h.id, 'name', h.name, 'kind', h.kind, 'hue', h.hue, 'role', m.role, 'deleted_at', h.deleted_at,
        'today', (select count(*) from public.tasks t where t.household_id = h.id and t.done_at is null and t.due <= (now() at time zone 'Europe/Sofia')::date),
        'people', (select jsonb_agg(jsonb_build_object('user_id', p.user_id, 'name', p.name, 'avatar_url', p.avatar_url) order by p.joined_at, p.user_id) from public.members p where p.household_id = h.id)
      ) order by h.deleted_at nulls first, m.joined_at, h.id), '[]')
      from public.members m join public.households h on h.id = m.household_id
      where m.user_id = me.uid and (h.deleted_at is null or (m.role = 'owner' and h.deleted_at > now() - interval '30 days'))),
    'invites', (
      select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'name', h.name, 'kind', h.kind, 'hue', h.hue, 'waiting', i.guest is not null,
        'by', (select p.name from public.members p where p.household_id = h.id and p.user_id = i.invited_by)) order by i.created_at), '[]')
      from public.member_invites i join public.households h on h.id = i.household_id
      where h.deleted_at is null and i.expires_at > now() and not private.is_in(h.id, me.uid)
        and (i.guest = me.uid or (i.email is not null and private.plain_mail(i.email) = private.plain_mail(me.email)))));
end $$;

create function public.create_home(home_name text, home_kind text, home_hue text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  me record;
  home uuid;
begin
  select * into me from private.google_me();
  if me.uid is null then raise exception 'No Google account'; end if;
  perform pg_advisory_xact_lock(hashtext(me.uid::text));
  if (select count(*) from public.members where user_id = me.uid and role = 'owner') >= 5 then raise exception 'many'; end if;
  insert into public.households (name, kind, hue) values (trim(home_name), home_kind, home_hue) returning id into home;
  insert into public.members (user_id, household_id, name, avatar_url, role) values (me.uid, home, me.name, me.avatar, 'owner');
  return home;
end $$;

create function public.edit_home(home uuid, home_name text, home_kind text, home_hue text) returns text
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.owns(home) then return 'forbidden'; end if;
  update public.households set name = trim(home_name), kind = home_kind, hue = home_hue where id = home;
  return null;
end $$;

-- The phones of a deleted household, to get its notifications again if it comes back.
create table private.quiet_phones (
  household_id uuid not null references public.households (id) on delete cascade,
  phone jsonb not null
);
create index on private.quiet_phones (household_id);

create function public.delete_home(home uuid) returns text
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.owns(home) then return 'forbidden'; end if;
  update public.households set deleted_at = now() where id = home;
  with gone as (delete from public.push_subscriptions s where s.household_id = home returning s)
  insert into private.quiet_phones select home, to_jsonb((gone).s) from gone;
  return null;
end $$;

create function public.restore_home(home uuid) returns text
language plpgsql security definer set search_path = ''
as $$
begin
  update public.households h set deleted_at = null where h.id = home and h.deleted_at > now() - interval '30 days'
    and exists (select from public.members m where m.household_id = home and m.user_id = auth.uid() and m.role = 'owner');
  if not found then return 'forbidden'; end if;
  insert into public.push_subscriptions select (jsonb_populate_record(null::public.push_subscriptions, q.phone)).* from private.quiet_phones q where q.household_id = home
    on conflict do nothing;
  delete from private.quiet_phones where household_id = home;
  return null;
end $$;

-- The only owner has to say who comes next.
create function public.leave_home(home uuid, heir uuid default null) returns text
language plpgsql security definer set search_path = ''
as $$
begin
  perform from public.households where id = home for update;
  if not private.is_in(home, auth.uid()) then return 'forbidden'; end if;
  if (select count(*) from public.members where household_id = home) = 1 then return 'alone'; end if;
  if heir is not null and private.owns(home) then
    update public.members set role = 'owner' where household_id = home and user_id = heir;
  end if;
  if not exists (select from public.members where household_id = home and role = 'owner' and user_id <> auth.uid()) then return 'heir'; end if;
  delete from public.members where household_id = home and user_id = auth.uid();
  return null;
end $$;

-- An owner makes another person an owner ("owner"), an ordinary member ("member") or takes them out (null).
create function public.set_person(home uuid, person uuid, new_role text) returns text
language plpgsql security definer set search_path = ''
as $$
begin
  perform from public.households where id = home for update;
  if not private.owns(home) or person = auth.uid() then return 'forbidden'; end if;
  if new_role is null then delete from public.members where household_id = home and user_id = person;
  else update public.members set role = new_role where household_id = home and user_id = person;
  end if;
  return null;
end $$;

-- With an address only that person gets in; without one, the first who opens the link, after an owner agrees.
create function public.invite(home uuid, mail text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  clean text := nullif(lower(trim(mail)), '');
  made public.member_invites;
  known uuid[];
begin
  if not private.owns(home) then return '{"problem":"forbidden"}'; end if;
  if clean is not null and clean !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return '{"problem":"mail"}'; end if;
  perform from public.households where id = home for update;
  if clean is not null then
    select array_agg(distinct i.user_id) into known from auth.identities i where i.provider = 'google' and private.plain_mail(i.identity_data ->> 'email') = private.plain_mail(clean);
    if exists (select from public.members m where m.household_id = home and m.user_id = any (known)) then return '{"problem":"member"}'; end if;
  end if;
  -- An older one for the same person, and those that are over.
  delete from public.member_invites i where i.household_id = home and (i.expires_at < now() or private.plain_mail(i.email) = private.plain_mail(clean));
  if (select count(*) from public.member_invites where household_id = home) + (select count(*) from public.members where household_id = home) >= 12 then return '{"problem":"many"}'; end if;
  insert into public.member_invites (household_id, email, invited_by) values (home, clean, auth.uid()) returning * into made;
  if known is not null then
    perform private.tell(known, home, 'Имаш покана', (select p.name || ' те кани в „' || h.name || '“.' from public.households h join public.members p on p.household_id = h.id where h.id = home and p.user_id = auth.uid()), '/?domakinstva=1');
  end if;
  return jsonb_build_object('id', made.id, 'code', made.code);
end $$;

create function public.stop_invite(invite uuid) returns text
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.member_invites i where i.id = invite and private.owns(i.household_id);
  return case when found then null else 'forbidden' end;
end $$;

-- The answer to an invitation for my address. It gives the household I am in now.
create function public.answer_invite(invite uuid, yes boolean) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me record;
  i public.member_invites;
begin
  select * into me from private.google_me();
  delete from public.member_invites x where x.id = invite and x.expires_at > now()
    and (x.guest = me.uid or (x.email is not null and private.plain_mail(x.email) = private.plain_mail(me.email))) and (not yes or x.email is not null)
    and exists (select from public.households h where h.id = x.household_id and h.deleted_at is null)
    returning * into i;
  if i.id is null then return '{"problem":"over"}'; end if;
  if not yes then return '{}'; end if;
  insert into public.members (user_id, household_id, name, avatar_url) values (me.uid, i.household_id, me.name, me.avatar) on conflict do nothing;
  perform private.tell(private.owners(i.household_id), i.household_id, me.name || ' вече е в домакинството', 'Поканата е приета.', '/profil/hora');
  return jsonb_build_object('home', i.household_id);
end $$;

-- What a link leads to: "mine" (an invitation for me), "waiting" (an owner has to agree), "in", "wrong" (for another address) or "over".
create function public.open_invite(invite_code text) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  me record;
  i public.member_invites;
  h public.households;
  host text;
  state text;
begin
  select * into me from private.google_me();
  if me.uid is null then return '{"is":"over"}'; end if;
  select * into i from public.member_invites x where x.code = invite_code and x.expires_at > now() for update;
  select * into h from public.households x where x.id = i.household_id and x.deleted_at is null;
  if h.id is null then return '{"is":"over"}'; end if;
  select p.name into host from public.members p where p.household_id = h.id and p.user_id = i.invited_by;
  if private.is_in(h.id, me.uid) then state := 'in';
  elsif i.email is not null then
    state := case when private.plain_mail(i.email) = private.plain_mail(me.email) then 'mine' else 'wrong' end;
  elsif i.guest is null then
    update public.member_invites set guest = me.uid, guest_name = me.name, guest_avatar = me.avatar where id = i.id;
    perform private.tell(private.owners(h.id), h.id, me.name || ' иска да влезе', 'Дойде с линка за „' || h.name || '“. Познаваш ли този човек?', '/profil/hora');
    state := 'waiting';
  elsif i.guest = me.uid then state := 'waiting';
  -- The link was for one person.
  else return '{"is":"over"}';
  end if;
  return jsonb_build_object('is', state, 'home', h.id, 'name', h.name, 'kind', h.kind, 'hue', h.hue, 'by', host,
    'mail', case when state = 'wrong' then left(i.email, 2) || '•••@' || split_part(i.email, '@', 2) end);
end $$;

-- An owner lets in, or not, the person who came with a link.
create function public.answer_guest(invite uuid, yes boolean) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  i public.member_invites;
  g jsonb;
begin
  delete from public.member_invites x where x.id = invite and x.guest is not null and private.owns(x.household_id) returning * into i;
  if i.id is null then return 'over'; end if;
  if yes then
    insert into public.members (user_id, household_id, name, avatar_url) values (i.guest, i.household_id, i.guest_name, coalesce(i.guest_avatar, '')) on conflict do nothing;
    perform private.tell(array[i.guest], i.household_id, 'Пуснаха те', 'Вече си в „' || (select name from public.households where id = i.household_id) || '“.', '/');
  end if;
  return null;
end $$;

/* ---------- The AI: a daily limit for each household ---------- */

create table private.ai_asked (
  household_id uuid not null references public.households (id) on delete cascade,
  -- The day of Google's free limit, see private.ai_calls.
  day date not null default (now() at time zone 'America/Los_Angeles')::date,
  asked int not null default 0,
  primary key (household_id, day)
);

-- What is left today for a household: of its own limit, of the part for all households without a kept one, and of Google's limit.
create function private.ai_left_for(home uuid) returns int
language sql stable security definer set search_path = ''
as $$
  with today as (select (now() at time zone 'America/Los_Angeles')::date as day),
  google as (select
    coalesce((select top from private.ai_calls where model = 'gemini-3.5-flash-lite' and top is not null order by day desc limit 1), 500) as top,
    coalesce((select calls from private.ai_calls where model = 'gemini-3.5-flash-lite' and day = (select day from today)), 0) as calls),
  asked as (select a.household_id, a.asked, h.ai_kept from private.ai_asked a join public.households h on h.id = a.household_id where a.day = (select day from today))
  select greatest(0, least(
    h.ai_limit - coalesce((select a.asked from asked a where a.household_id = h.id), 0),
    google.top - google.calls,
    case when h.ai_kept then google.top
      else google.top - (select coalesce(sum(k.ai_limit), 0) from public.households k where k.ai_kept and k.deleted_at is null) - (select coalesce(sum(a.asked), 0) from asked a where not a.ai_kept) end))::int
  from public.households h, google where h.id = home
$$;

create or replace function public.ai_left() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('left', private.ai_left_for(h.id), 'top', h.ai_limit,
    'again', ((now() at time zone 'America/Los_Angeles')::date + 1)::timestamp at time zone 'America/Los_Angeles')
  from public.households h where h.id = private.my_household()
$$;

-- Counts one question of my household: "ok", "used" when there are none left today, or null for a stranger.
create function public.ask_ai() returns text
language plpgsql security definer set search_path = ''
as $$
declare
  home uuid := private.my_household();
begin
  if home is null then return null; end if;
  perform pg_advisory_xact_lock(hashtext('ask_ai'));
  if private.ai_left_for(home) <= 0 then return 'used'; end if;
  insert into private.ai_asked as a (household_id, asked) values (home, 1) on conflict (household_id, day) do update set asked = a.asked + 1;
  return 'ok';
end $$;

/* ---------- Households deleted more than 30 days ago go for good, with their files (the function "drop-homes") ---------- */

create function private.drop_homes() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  delete from private.ai_asked where day < current_date - 30;
  if not exists (select from public.households where deleted_at < now() - interval '30 days') then return; end if;
  perform net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/drop-homes',
    jsonb_build_object('token', (select value from private.secrets where name = 'sync_token')),
    timeout_milliseconds => 60000);
end $$;
select cron.schedule('drop-homes', '40 2 * * *', 'select private.drop_homes()');

revoke all on function private.has_room(text), private.take_phone(), private.phone(public.push_subscriptions), private.after_leaving(), private.plain_mail(text), private.google_me(), private.owns(uuid), private.is_in(uuid, uuid),
  private.tell(uuid[], uuid, text, text, text), private.owners(uuid), private.ai_left_for(uuid), private.drop_homes() from public, anon, authenticated;
grant execute on function private.has_room(text) to authenticated;
do $$
declare f regprocedure;
begin
  foreach f in array array['my_homes()', 'create_home(text, text, text)', 'edit_home(uuid, text, text, text)', 'delete_home(uuid)', 'restore_home(uuid)', 'leave_home(uuid, uuid)',
    'set_person(uuid, uuid, text)', 'invite(uuid, text)', 'stop_invite(uuid)', 'answer_invite(uuid, boolean)', 'open_invite(text)', 'answer_guest(uuid, boolean)', 'ask_ai()']::regprocedure[] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

alter publication supabase_realtime add table public.households;
