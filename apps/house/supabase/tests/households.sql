-- Households: nobody sees or changes another household, and the rules of 0033.
\set A '''00000000-0000-4000-8000-00000000000a'''
\set B '''00000000-0000-4000-8000-00000000000b'''
\set C '''00000000-0000-4000-8000-00000000000c'''
insert into auth.users (id, email, raw_app_meta_data) values (:B, 'boris.primer@gmail.com', '{"provider":"google"}'), (:C, 'vera.primer@gmail.com', '{"provider":"google"}');
insert into auth.identities (user_id, provider, identity_data)
  select id, 'google', jsonb_build_object('email', email, 'email_verified', true, 'full_name', initcap(split_part(email, '.', 1)) || ' Primer') from auth.users;

create schema t;
grant usage on schema t to authenticated, anon;
create table t.ids (k text primary key, v uuid);
grant select, insert, update on t.ids to authenticated;
insert into t.ids values ('A', :A), ('B', :B), ('C', :C), ('first', '10000000-0000-4000-8000-000000000001');
create function t.id(k text) returns uuid language sql stable as $$ select v from t.ids where ids.k = id.k $$;
-- Signs in as a person, with an open household or none, as PostgREST does it.
create function t.be(who text, home uuid default null) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', t.id(who), 'role', 'authenticated')::text, false),
    set_config('request.headers', case when home is null then '' else json_build_object('x-household', home)::text end, false) $$;
create function t.ok(what text, yes boolean) returns void language plpgsql as $$ begin if yes is not true then raise exception 'FAILED: %', what; end if; end $$;
create function t.refused(what text, command text) returns void language plpgsql as $$
begin
  execute command;
  raise exception 'FAILED: %', what using errcode = 'P0099';
exception when sqlstate 'P0099' then raise; when others then null;
end $$;

-- Only Google can make an account.
select t.refused('sign-up with a password', $$insert into auth.users (email, raw_app_meta_data) values ('x@gmail.com', '{"provider":"email"}')$$);
select t.ok('no policy depends on the single household', not exists (select from pg_policies where policyname = 'own household' and qual || coalesce(with_check, '') like '%my_household()%'));
select t.ok('every table with a household has a policy', not exists (
  select from pg_attribute a join pg_class c on c.oid = a.attrelid where a.attname = 'household_id' and c.relkind = 'r' and c.relnamespace = 'public'::regnamespace
    and (not c.relrowsecurity or not exists (select from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname))));

set role authenticated;

-- The old household goes on, also for an app that does not send the header yet.
select t.be('A');
select t.ok('old data', (select count(*) from public.tasks) = 1 and public.sync_me());
select t.ok('old owner', (select role from public.members) = 'owner');
select t.ok('old invitation is over', jsonb_array_length(public.my_homes() -> 'invites') = 0 and jsonb_array_length(public.my_homes() -> 'homes') = 1);

-- A stranger sees nothing and makes a household of their own.
select t.be('B');
select t.ok('stranger', not public.sync_me() and public.my_homes() -> 'homes' = '[]' and public.ask_ai() is null);
select t.ok('stranger sees nothing', (select count(*) from public.tasks) + (select count(*) from public.households) + (select count(*) from public.members) + (select count(*) from public.store_products) = 0);
insert into t.ids select 'second', public.create_home(' Второ ', 'villa', 'sky');
select t.be('B', t.id('second'));
insert into public.tasks (title) values ('Задача на Борис');
insert into public.notes (shelf, title) values ('people', 'Майстор');
insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push/boris', 'k', 'a');
insert into storage.objects (bucket_id, name, metadata) values ('documents', t.id('second') || '/a.pdf', '{"size": 1000}');

-- The header of another household opens nothing, and nothing can be written there.
select t.be('B', t.id('first'));
do $$
declare n int; r record;
begin
  for r in select c.relname from pg_attribute a join pg_class c on c.oid = a.attrelid where a.attname = 'household_id' and c.relkind = 'r' and c.relnamespace = 'public'::regnamespace loop
    execute format('select count(*) from public.%I', r.relname) into n;
    perform t.ok('rows of others in ' || r.relname, n = 0);
  end loop;
end $$;
select t.refused('row in a household of others', $$insert into public.tasks (title) values ('x')$$);
select t.ok('no rights there', public.my_homes() -> 'homes' -> 0 ->> 'name' = 'Второ' and public.ai_left() is null
  and public.edit_home(t.id('first'), 'x', 'house', 'pine') = 'forbidden' and public.delete_home(t.id('first')) = 'forbidden' and public.restore_home(t.id('first')) = 'forbidden'
  and public.set_person(t.id('first'), t.id('A'), null) = 'forbidden' and public.leave_home(t.id('first')) = 'forbidden' and public.invite(t.id('first'), 'boris.primer@gmail.com') ->> 'problem' = 'forbidden');
select t.be('B');
do $$ declare r record; n int;
begin
  for r in select c.relname from pg_attribute a join pg_class c on c.oid = a.attrelid where a.attname = 'household_id' and c.relkind = 'r' and c.relnamespace = 'public'::regnamespace loop
    execute format('select count(*) from public.%I where household_id <> t.id(''second'')', r.relname) into n;
    perform t.ok('rows of others without the header in ' || r.relname, n = 0);
  end loop;
end $$;
select t.refused('row for a household of others', $$insert into public.tasks (title, household_id) values ('x', t.id('first'))$$);
select t.refused('moving a row to others', $$update public.tasks set household_id = t.id('first')$$);
select t.refused('file for others', $$insert into storage.objects (bucket_id, name) values ('documents', t.id('first') || '/a.pdf')$$);
select t.refused('own role', $$update public.members set role = 'owner'$$);
select t.refused('own membership', $$insert into public.members (user_id, household_id, name) values (t.id('B'), t.id('first'), 'x')$$);
select t.refused('own limit', $$update public.households set ai_limit = 1000$$);
select t.refused('own invitation', $$insert into public.member_invites (email, household_id) values ('boris.primer@gmail.com', t.id('first'))$$);
select t.be('B', 'ffffffff-ffff-4fff-8fff-ffffffffffff');
select t.ok('a header with nothing behind it', (select count(*) from public.tasks) = 0);
select set_config('request.headers', '{"x-household":"junk"}', false);
select t.ok('a header that is no id', (select count(*) from public.tasks) = 0);

-- An invitation for an address: only that person sees it, dots in the address do not matter.
select t.be('A', t.id('first'));
select t.ok('member already', public.invite(t.id('first'), 'ana.primer@gmail.com') ->> 'problem' = 'member');
select t.ok('invite', public.invite(t.id('first'), 'Boris.Primer@gmail.com') ? 'code');
reset role; select t.ok('the invited phone is told', (select count(*) from net.sent where body ->> 'url' like '%/tell') = 1); set role authenticated;
select t.be('C');
select t.ok('not for others', public.my_homes() -> 'invites' = '[]' and (select count(*) from public.member_invites) = 0);
reset role; select set_config('t.code', (select code from public.member_invites where email = 'boris.primer@gmail.com'), false); insert into t.ids select 'invite', id from public.member_invites where email = 'boris.primer@gmail.com'; set role authenticated;
select t.ok('link for another address', public.open_invite(current_setting('t.code')) ->> 'is' = 'wrong' and public.open_invite(current_setting('t.code')) ->> 'mail' = 'bo•••@gmail.com');
select t.ok('cannot answer for another', public.answer_invite(t.id('invite'), true) ->> 'problem' = 'over');
select t.be('B');
select t.ok('mine', public.open_invite(current_setting('t.code')) ->> 'is' = 'mine' and public.my_homes() -> 'invites' -> 0 ->> 'by' = 'Ана');
select t.ok('accept', public.answer_invite(t.id('invite'), true) ->> 'home' = t.id('first')::text);
select t.ok('two households', jsonb_array_length(public.my_homes() -> 'homes') = 2 and jsonb_array_length(public.my_homes() -> 'invites') = 0);
select t.be('B', t.id('first'));
select t.ok('only the open one', (select array_agg(title) from public.tasks) = array['Стара задача'] and (select count(*) from public.members) = 2);
select t.ok('a member has no keys', (select count(*) from public.member_invites) = 0 and public.invite(t.id('first')) ->> 'problem' = 'forbidden' and public.set_person(t.id('first'), t.id('A'), null) = 'forbidden');
insert into public.tasks (title, assignee) values ('За Борис', t.id('B'));
insert into public.reminder_rules (what, days, hour, again, member) values ('all', '{1}', 9, true, t.id('B'));
insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push/boris', 'k', 'a');
select t.be('B', t.id('second'));
select t.ok('the other one', (select array_agg(title) from public.tasks) = array['Задача на Борис'] and (select count(*) from public.push_subscriptions) = 1);
reset role;
select t.ok('name of the household for who has two', (select private.phone(s) ->> 'home_name' from public.push_subscriptions s where endpoint = 'https://push/boris' and household_id = t.id('second')) = 'Второ'
  and (select private.phone(s) ->> 'home_name' from public.push_subscriptions s where endpoint = 'https://push/ana') is null);
set role authenticated;

-- Leaving: the tasks stay for everybody, the phone is quiet, the only owner chooses who is next.
select t.be('A', t.id('first'));
select t.ok('only owner', public.leave_home(t.id('first')) = 'heir');
select t.be('B', t.id('first'));
select t.ok('leave', public.leave_home(t.id('first')) is null);
select t.ok('nothing is left', (select count(*) from public.tasks) = 0 and (select count(*) from public.push_subscriptions) = 0);
select t.be('A', t.id('first'));
select t.ok('for everybody', (select assignee is null from public.tasks where title = 'За Борис') and (select member is null from public.reminder_rules));

-- A link without an address: one person, and only after an owner agrees.
select set_config('t.code', public.invite(t.id('first')) ->> 'code', false);
select t.be('C');
select t.ok('waits', public.open_invite(current_setting('t.code')) ->> 'is' = 'waiting' and (public.my_homes() -> 'invites' -> 0 ->> 'waiting')::boolean and public.my_homes() -> 'homes' = '[]');
select t.ok('cannot let oneself in', public.answer_invite((public.my_homes() -> 'invites' -> 0 ->> 'id')::uuid, true) ->> 'problem' = 'over'
  and public.answer_guest((public.my_homes() -> 'invites' -> 0 ->> 'id')::uuid, true) = 'over');
select t.be('B');
select t.ok('used link', public.open_invite(current_setting('t.code')) = '{"is":"over"}');
select t.be('A', t.id('first'));
select t.ok('let in', public.answer_guest((select id from public.member_invites where guest is not null), true) is null);
select t.ok('is in', (select count(*) from public.members) = 2);
select t.ok('heir', public.leave_home(t.id('first'), t.id('C')) is null);
select t.be('C', t.id('first'));
select t.ok('new owner', (select role from public.members) = 'owner' and public.leave_home(t.id('first')) = 'alone');

-- An owner takes a person out at once.
select set_config('t.code', public.invite(t.id('first')) ->> 'code', false);
select t.be('A'); select public.open_invite(current_setting('t.code'));
select t.be('C', t.id('first')); select public.answer_guest((select id from public.member_invites where guest is not null), true);
select t.ok('role', public.set_person(t.id('first'), t.id('A'), 'owner') is null and public.set_person(t.id('first'), t.id('A'), 'member') is null);
select t.ok('out', public.set_person(t.id('first'), t.id('A'), null) is null);
select t.be('A'); select t.ok('sees nothing', (select count(*) from public.tasks) = 0 and public.my_homes() -> 'homes' = '[]');

-- An invitation that is over, or stopped.
select t.be('C', t.id('first')); select set_config('t.code', public.invite(t.id('first'), 'ana.primer@gmail.com') ->> 'code', false);
reset role; update public.member_invites set expires_at = now(); set role authenticated;
select t.be('A'); select t.ok('expired', public.open_invite(current_setting('t.code')) = '{"is":"over"}' and public.my_homes() -> 'invites' = '[]');

-- Deleting hides everything from everybody, also from the notifications, and can be undone.
select t.be('B', t.id('second'));
select t.ok('delete', public.delete_home(t.id('second')) is null);
select t.ok('hidden', (select count(*) from public.tasks) = 0 and public.my_homes() -> 'homes' -> 0 ->> 'deleted_at' is not null and public.ask_ai() is null);
select t.refused('writing there', $$insert into public.tasks (title) values ('x')$$);
reset role; select t.ok('quiet', not exists (select from public.push_subscriptions where endpoint = 'https://push/boris')); set role authenticated;
select t.ok('restore', public.restore_home(t.id('second')) is null);
select t.ok('all is back', (select count(*) from public.tasks) = 1 and (select count(*) from public.push_subscriptions) = 1);
select public.delete_home(t.id('second'));
reset role; update public.households set deleted_at = now() - interval '31 days' where id = t.id('second'); set role authenticated;
select t.ok('too late', public.restore_home(t.id('second')) = 'forbidden' and public.my_homes() -> 'homes' = '[]');
reset role;
select private.drop_homes();
select t.ok('asked to clean up', exists (select from net.sent where body ->> 'url' like '%/drop-homes'));
delete from public.households where id = t.id('second');
set role authenticated;

-- The AI: all share one limit.
select t.be('B'); select set_config('t.new', public.create_home('Трето', 'block', 'coral')::text, false);
select t.be('B', current_setting('t.new')::uuid);
select t.ok('all of it', (public.ai_left() ->> 'left')::int = 500 and (public.ai_left() ->> 'top')::int = 500 and public.ask_ai() = 'ok');
reset role; insert into private.ai_calls (model, calls) values ('gemini-3.5-flash-lite', 40); set role authenticated;
select t.ok('less for one', (public.ai_left() ->> 'left')::int = 460);
select t.be('C', t.id('first')); select t.ok('less for the other', (public.ai_left() ->> 'left')::int = 460);
-- Limits of their own, when they are set: new households can't use up what is kept for the first.
reset role; delete from private.ai_calls; delete from private.ai_asked;
update public.households set ai_limit = 50; update public.households set ai_limit = 200, ai_kept = true where id = t.id('first');
set role authenticated;
select t.be('B', current_setting('t.new')::uuid);
select t.ok('fifty', (public.ai_left() ->> 'left')::int = 50 and (public.ai_left() ->> 'top')::int = 50);
select public.ask_ai() from generate_series(1, 50);
select t.ok('used', public.ask_ai() = 'used' and (public.ai_left() ->> 'left')::int = 0);
select t.be('C', t.id('first')); select t.ok('not for the first', (public.ai_left() ->> 'left')::int = 200 and public.ask_ai() = 'ok');
reset role; update private.ai_asked set asked = 300 where household_id = current_setting('t.new')::uuid; set role authenticated;
select t.be('A'); select set_config('t.new2', public.create_home('Четвърто', 'block', 'coral')::text, false);
select t.ok('the common part is over', (public.ai_left() ->> 'left')::int = 0);
select t.be('C', t.id('first')); select t.ok('the kept part is there', (public.ai_left() ->> 'left')::int = 199);

-- Not too many, and a full household takes no more files.
select t.be('B'); select public.create_home('x', 'house', 'pine') from generate_series(1, 4);
select t.refused('a sixth household', $$select public.create_home('x', 'house', 'pine')$$);
select t.be('B', current_setting('t.new')::uuid);
insert into storage.objects (bucket_id, name, metadata) values ('documents', current_setting('t.new') || '/big.pdf', '{"size": 104857600}');
select t.refused('no room', $$insert into storage.objects (bucket_id, name) values ('documents', current_setting('t.new') || '/more.pdf')$$);

-- Somebody else on the same phone: the first one's notifications stop there.
select t.be('A', current_setting('t.new2')::uuid);
insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push/shared', 'k', 'a');
select t.be('B', current_setting('t.new')::uuid);
insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push/shared', 'k', 'a') on conflict (endpoint, household_id) do update set p256dh = excluded.p256dh;
reset role;
select t.ok('one person on a phone', (select array_agg(user_id) from public.push_subscriptions where endpoint = 'https://push/shared') = array[t.id('B')]);
set role authenticated; select t.be('A'); select public.create_home('y', 'house', 'pine'); reset role;
insert into public.members (user_id, household_id, name) values (t.id('A'), current_setting('t.new')::uuid, 'Ана');
set role authenticated; select t.be('A', current_setting('t.new')::uuid);
insert into public.push_subscriptions (endpoint, p256dh, auth) values ('https://push/shared', 'k2', 'a') on conflict (endpoint, household_id) do update set p256dh = excluded.p256dh;
reset role;
select t.ok('also in the same household', (select array_agg(user_id) from public.push_subscriptions where endpoint = 'https://push/shared') = array[t.id('A')]);
select private.car_reminders(now()), private.pet_reminders(now()), public.take_reminders();

-- Without signing in there is nothing at all.
set role anon;
select t.refused('anon tasks', 'select * from public.tasks');
select t.refused('anon my_homes', 'select public.my_homes()');
