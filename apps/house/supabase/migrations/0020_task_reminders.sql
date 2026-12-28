-- Reminders for the tasks: a notification at the chosen hours of the day the task is for.
alter table public.tasks
  add column remind time[] not null default '{}' check (cardinality(remind) <= 6 and array_position(remind, null) is null),
  -- Everything up to this moment is sent or was already in the past when the hours were chosen.
  add column reminded_at timestamptz not null default now();

create function private.restart_reminders() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.due is distinct from old.due or new.remind is distinct from old.remind then new.reminded_at := now(); end if;
  return new;
end $$;
create trigger restart_reminders before update of due, remind on public.tasks
  for each row execute function private.restart_reminders();

-- Every phone chooses what it wants to get.
alter table public.push_subscriptions
  add column prices boolean not null default true,
  add column tasks boolean not null default true;

-- Open tasks with an hour that has come. An hour that was missed by more than 60 minutes is not sent any more.
create function private.due_reminders() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select t.id from public.tasks t
  where t.done_at is null and t.due between current_date - 1 and current_date + 1 and exists (
    select 1 from unnest(t.remind) h
    where (t.due + h) at time zone 'Europe/Sofia' <= now()
      and (t.due + h) at time zone 'Europe/Sofia' > greatest(t.reminded_at, now() - interval '60 minutes'))
$$;

-- Gives every reminder only once: the tasks, each with the phones of the person it is for, or of everybody.
create function public.take_reminders() returns jsonb
language plpgsql volatile security definer set search_path = ''
as $$
declare
  taken jsonb;
begin
  with locked as (
    select t.id from public.tasks t where t.id in (select private.due_reminders()) for update skip locked
  ), sent as (
    update public.tasks t set reminded_at = now() from locked where t.id = locked.id
    returning t.id, t.household_id, t.title, t.note, t.assignee
  )
  select jsonb_agg(jsonb_build_object('id', s.id, 'title', s.title, 'note', s.note, 'phones', (
    select coalesce(jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth)), '[]')
    from public.push_subscriptions p
    where p.household_id = s.household_id and p.tasks and (s.assignee is null or p.user_id = s.assignee)
  ))) into taken from sent s;
  return coalesce(taken, '[]');
end $$;

-- Who in my household has a phone that gets the reminders. The phones themselves stay private.
create function public.reminded_members() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select distinct user_id from public.push_subscriptions where tasks and household_id = (select private.my_household())
$$;

create function private.task_reminders() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from private.due_reminders()) then return; end if;
  perform net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/remind-tasks',
    jsonb_build_object('token', (select value from private.secrets where name = 'sync_token')),
    timeout_milliseconds => 30000);
end $$;

revoke all on function private.restart_reminders(), private.due_reminders(), private.task_reminders(), public.take_reminders(), public.reminded_members() from public, anon, authenticated;
grant execute on function public.take_reminders() to service_role;
grant execute on function public.reminded_members() to authenticated;

-- A task that repeats keeps its hours.
create or replace function public.set_task_done(task_id uuid, is_done boolean) returns void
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
      insert into public.tasks (household_id, title, note, list, due, assignee, repeat, last_done, spawned_from, remind)
      values (t.household_id, t.title, t.note, t.list, (today + step)::date, t.assignee, t.repeat, today, t.id, t.remind);
    end if;
  else
    delete from public.tasks where spawned_from = task_id and done_at is null;
    update public.tasks set done_at = null where id = task_id;
  end if;
end $$;

select cron.schedule('task-reminders', '* * * * *', 'select private.task_reminders()');
-- A job for every minute writes 1440 lines a day in the log of pg_cron; keep a week of its own.
select cron.schedule('task-reminders-log', '30 2 * * *', $$delete from cron.job_run_details where end_time < now() - interval '7 days'
  and jobid = (select jobid from cron.job where jobname = 'task-reminders')$$);
