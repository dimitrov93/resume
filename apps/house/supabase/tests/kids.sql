-- The children: the same person in two households can't mix them, and every reminder comes once, to the right phones.
insert into t.ids values ('home', gen_random_uuid()), ('kid', gen_random_uuid()), ('plan', gen_random_uuid()), ('course', gen_random_uuid());
insert into public.households (id, name) values (t.id('home'), 'Деца');
insert into public.members (user_id, household_id, name) values (t.id('A'), t.id('home'), 'Ана'), (t.id('C'), t.id('home'), 'Вера');
insert into public.push_subscriptions (endpoint, p256dh, auth, user_id, household_id) values ('https://push/kids-a', 'k', 'a', t.id('A'), t.id('home')), ('https://push/kids-c', 'k', 'a', t.id('C'), t.id('home'));
set role authenticated;
select t.be('A', t.id('home'));
insert into public.kids (id, name, born) values (t.id('kid'), 'Ели', '2026-10-20');
insert into public.kid_items (id, kid_id, kind, title, days, at, remind, who, data) values
  (t.id('plan'), t.id('kid'), 'plan', 'Плуване', '{2}', '17:30', 30, t.id('A')::text, jsonb_build_object('place', 'Басейнът', 'changes', jsonb_build_object('2027-01-13', jsonb_build_object('off', true), '2027-01-20', jsonb_build_object('who', t.id('C')))));
insert into public.kid_items (id, kid_id, kind, title, day, until, hours) values (t.id('course'), t.id('kid'), 'course', 'Сироп', '2027-01-05', '2027-01-07', '{08:00,20:00}');
insert into public.kid_items (kid_id, kind, title, day, at, who) values (t.id('kid'), 'visit', 'Педиатър', '2027-01-08', '10:30', '');
insert into public.kid_doses (item_id, day, slot) values (t.id('course'), '2027-01-05', 0);
select t.refused('a dose twice', $$insert into public.kid_doses (item_id, day, slot) values (t.id('course'), '2027-01-05', 0)$$);
select t.refused('a plan without days', $$insert into public.kid_items (kid_id, kind, title, at) values (t.id('kid'), 'plan', 'x', '10:00')$$);
select t.refused('reminders are not for people', 'select public.take_kid_reminders()');
select t.be('B');
select t.ok('others see no children', (select count(*) from public.kids) + (select count(*) from public.kid_items) + (select count(*) from public.kid_doses) = 0);
select t.refused('nothing for the child of others', $$insert into public.kid_items (kid_id, kind, title, day) values (t.id('kid'), 'memory', 'x', '2027-01-01')$$);
reset role;
update public.kids set created_at = '2026-12-01'; update public.kid_items set created_at = '2026-12-01';
create function t.told(at text) returns text language sql as $$ select string_agg((what ->> 'title') || ' ' || case who when t.id('A')::text then 'A' when t.id('C')::text then 'C' else '-' end, ', ' order by what ->> 'title') from private.kid_reminders((at || ' Europe/Sofia')::timestamptz) $$;
select t.ok('time to leave', t.told('2027-01-06 17:00') = 'Плуване A' and t.told('2027-01-06 17:04') = 'Плуване A');
select t.ok('not early, not late', t.told('2027-01-06 16:59') is null and t.told('2027-01-06 17:10') is null and t.told('2027-01-07 17:00') is null);
select t.ok('skipped once', t.told('2027-01-13 17:00') is null);
select t.ok('another person once', t.told('2027-01-20 17:00') = 'Плуване C');
select t.ok('given already', t.told('2027-01-05 08:00') is null and t.told('2027-01-05 20:00') = 'Сироп -' and t.told('2027-01-08 08:00') is null);
select t.ok('doctor', t.told('2027-01-07 18:00') = 'Педиатър -' and t.told('2027-01-08 09:30') = 'Педиатър -');
select t.ok('vaccine a week before', t.told('2027-01-13 09:00') = 'Шесткомпонентна ваксина -' and t.told('2026-12-13 09:02') = 'Ваксина срещу пневмококи -, Шесткомпонентна ваксина -');
-- Really taken, now.
insert into public.kid_items (kid_id, household_id, kind, title, day, until, hours, created_at)
  select t.id('kid'), t.id('home'), 'course', 'Сега', d, d, array[(now() at time zone 'Europe/Sofia' - interval '1 minute')::time], now() - interval '1 hour' from (select (now() at time zone 'Europe/Sofia' - interval '1 minute')::date) x (d);
create table t.taken as select public.take_kid_reminders() as r;
select t.ok('both phones', (select count(*) from t.taken, jsonb_array_elements(r) e where e ->> 'title' = 'Сега' and e ->> 'name' = 'Ели' and jsonb_array_length(e -> 'phones') = 2) = 1);
select t.ok('only once', public.take_kid_reminders() = '[]');
