-- A task can be a list: rows that are ticked one by one. A row can be a product from Пазар; then it is the same thing as
-- the row in public.shopping, so a tick in one place is a tick in the other.
alter table public.tasks add unique (id, household_id);
alter table public.shopping add unique (id, household_id);

create table public.task_rows (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  task_id uuid not null,
  title text not null check (char_length(title) between 1 and 200),
  position integer not null default 0,
  done boolean not null default false,
  -- The row in Пазар; null for a row that is only text, or when somebody took the product out of there.
  shopping_id uuid,
  -- What was put in Пазар, to show it after it is bought and to buy it again.
  product jsonb check (jsonb_typeof(product) = 'object'),
  -- A product of a list that repeats goes in Пазар the day before (private.put_task_products).
  waiting boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (task_id, household_id) references public.tasks (id, household_id) on delete cascade,
  foreign key (shopping_id, household_id) references public.shopping (id, household_id) on delete set null (shopping_id)
);
create index on public.task_rows (household_id);
create index on public.task_rows (task_id, household_id);
create index on public.task_rows (shopping_id, household_id);

revoke all on public.task_rows from anon, authenticated;
grant select, insert, update, delete on public.task_rows to authenticated, service_role;
alter table public.task_rows enable row level security;
create policy "own household" on public.task_rows for all to authenticated
  using (household_id = (select private.my_household()))
  with check (household_id = (select private.my_household()));
alter publication supabase_realtime add table public.task_rows;

-- Taken or bought in Пазар: ticked in the lists too.
create function private.tick_task_rows() returns trigger
language plpgsql set search_path = ''
as $$
begin
  update public.task_rows set done = new.in_cart or new.bought_at is not null
  where shopping_id = new.id and done is distinct from (new.in_cart or new.bought_at is not null);
  return null;
end $$;
create trigger tick_task_rows after update of in_cart, bought_at on public.shopping
  for each row execute function private.tick_task_rows();

create function private.reopen_task(which uuid) returns void
language sql set search_path = ''
as $$
  delete from public.tasks where spawned_from = which and done_at is null;
  update public.tasks set done_at = null where id = which;
$$;

-- Finishing a repeating task creates the next one, with the rows of its list; undoing removes it again.
create or replace function public.set_task_done(task_id uuid, is_done boolean) returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  t public.tasks;
  today date := (now() at time zone 'Europe/Sofia')::date;
  step interval;
  next_id uuid;
begin
  select * into t from public.tasks where id = set_task_done.task_id for update;
  if not found or (t.done_at is not null) = is_done then return; end if;
  if is_done then
    update public.tasks set done_at = now() where id = t.id;
    if t.repeat is not null then
      step := case t.repeat when 'week' then interval '7 days' when 'month' then interval '1 month'
        when 'quarter' then interval '3 months' when 'half' then interval '6 months' else interval '1 year' end;
      insert into public.tasks (household_id, title, note, list, due, assignee, repeat, last_done, spawned_from, remind)
      values (t.household_id, t.title, t.note, t.list, (today + step)::date, t.assignee, t.repeat, today, t.id, t.remind)
      returning id into next_id;
      insert into public.task_rows (household_id, task_id, title, position, product, waiting)
      select r.household_id, next_id, r.title, r.position,
        -- The amount may have been changed in Пазар since.
        case when s.id is null then r.product else r.product || jsonb_build_object('amount', s.amount, 'unit', s.unit, 'store', s.store) end,
        r.product is not null
      from public.task_rows r left join public.shopping s on s.id = r.shopping_id
      where r.task_id = t.id;
    end if;
  else
    perform private.reopen_task(t.id);
    -- What is really bought stays ticked.
    update public.shopping s set in_cart = false
    where s.in_cart and s.bought_at is null and s.id in (select r.shopping_id from public.task_rows r where r.task_id = t.id);
    update public.task_rows r set done = false where r.task_id = t.id and r.done and r.product is null;
  end if;
end $$;

-- The last tick finishes the task; taking one away opens it again.
create function private.follow_task_rows() returns trigger
language plpgsql set search_path = ''
as $$
declare
  finished boolean;
begin
  -- Two people can tick the last two rows at the same moment.
  select done_at is not null into finished from public.tasks where id = new.task_id for update;
  if new.done and not finished and not exists (select 1 from public.task_rows where task_id = new.task_id and not done) then
    perform public.set_task_done(new.task_id, true);
  elsif not new.done and finished then
    perform private.reopen_task(new.task_id);
  end if;
  return null;
end $$;
create trigger follow_task_rows after update of done on public.task_rows
  for each row when (old.done is distinct from new.done) execute function private.follow_task_rows();

-- The products of a list that repeats go in Пазар the day before the list, not right after the last shopping.
create function private.put_task_products() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  r record;
  there uuid;
begin
  for r in
    select w.* from public.task_rows w join public.tasks t on t.id = w.task_id
    where w.waiting and not w.done and t.done_at is null and t.due <= (now() at time zone 'Europe/Sofia')::date + 1
  loop
    select s.id into there from public.shopping s
    where s.household_id = r.household_id and s.bought_at is null and not s.in_cart
      and coalesce(s.product_key, 'basic:' || lower(s.name)) = coalesce(r.product ->> 'product_key', 'basic:' || lower(r.product ->> 'name'))
    limit 1;
    if there is null then
      insert into public.shopping (household_id, name, qty, aisle, amount, unit, price, price_from, product_key, chains, store)
      select r.household_id, p.name, coalesce(p.qty, ''), coalesce(p.aisle, 'other'), coalesce(p.amount, 1), coalesce(p.unit, 'pc'), p.price, p.price_from, p.product_key, coalesce(p.chains, '{}'), p.store
      from jsonb_to_record(r.product) as p (name text, qty text, aisle text, amount numeric, unit text, price numeric, price_from text, product_key text, chains text[], store text)
      returning id into there;
    end if;
    update public.task_rows set shopping_id = there, waiting = false where id = r.id;
  end loop;
end $$;
-- Before the morning prices, so that they get today's.
select cron.schedule('task-products', '10 2 * * *', 'select private.put_task_products()');

-- The reminder of a list says what is left of it.
create or replace function public.take_reminders() returns jsonb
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
  select jsonb_agg(jsonb_build_object('id', s.id, 'title', s.title, 'note', coalesce((
    select 'Остава: ' || string_agg(r.title, ', ' order by r.position) from public.task_rows r where r.task_id = s.id and not r.done
  ), s.note), 'phones', (
    select coalesce(jsonb_agg(jsonb_build_object('endpoint', p.endpoint, 'p256dh', p.p256dh, 'auth', p.auth)), '[]')
    from public.push_subscriptions p
    where p.household_id = s.household_id and p.tasks and (s.assignee is null or p.user_id = s.assignee)
  ))) into taken from sent s;
  return coalesce(taken, '[]');
end $$;

revoke all on function private.tick_task_rows(), private.follow_task_rows(), private.put_task_products(), private.reopen_task(uuid) from public, anon, authenticated;
grant execute on function private.reopen_task(uuid) to authenticated, service_role;

-- The rows that the app shows: of the open tasks and of those finished lately.
create view public.recent_task_rows with (security_invoker = true) as
select r.* from public.task_rows r join public.tasks t on t.id = r.task_id
where t.done_at is null or t.done_at >= now() - interval '3 days';
revoke all on public.recent_task_rows from anon, authenticated;
grant select on public.recent_task_rows to authenticated, service_role;
