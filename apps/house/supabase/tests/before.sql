-- A household as it was before 0033, made of invented people.
insert into public.households (id, name) values ('10000000-0000-4000-8000-000000000001', 'Първо');
insert into public.member_invites (email, household_id) values ('ana.primer@gmail.com', '10000000-0000-4000-8000-000000000001');
insert into auth.users (id, email) values ('00000000-0000-4000-8000-00000000000a', 'ana.primer@gmail.com');
insert into public.members (user_id, household_id, name) values ('00000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', 'Ана');
insert into public.tasks (household_id, title, due) values ('10000000-0000-4000-8000-000000000001', 'Стара задача', current_date);
insert into public.push_subscriptions (endpoint, user_id, household_id, p256dh, auth) values ('https://push/ana', '00000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000001', 'k', 'a');
insert into private.secrets values ('test', 'x') on conflict do nothing;
