-- Bills that are the same every month. Their payment for a new month is written by itself.
create table public.monthly_bills (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  subscription boolean not null default false,
  amount numeric(10, 2) not null check (amount > 0),
  -- The last month that was written. A payment deleted after that does not come back.
  filled_to date not null check (extract(day from filled_to) = 1),
  created_at timestamptz not null default now(),
  unique (household_id, name, subscription)
);

revoke all on public.monthly_bills from anon, authenticated;
grant select, insert, update, delete on public.monthly_bills to authenticated, service_role;
alter table public.monthly_bills enable row level security;
create policy "own household" on public.monthly_bills for all to authenticated
  using (household_id = (select private.my_household()))
  with check (household_id = (select private.my_household()));
alter publication supabase_realtime add table public.monthly_bills;

-- Writes the months up to now, for one of them or for all. A month that already has the bill is left as it is.
create function private.fill_monthly_bills(only_id uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  now_month date := date_trunc('month', now() at time zone 'Europe/Sofia')::date;
begin
  insert into public.bills (household_id, name, subscription, month, amount)
  select m.household_id, m.name, m.subscription, s.month::date, m.amount
  from public.monthly_bills m
  cross join lateral generate_series(m.filled_to + interval '1 month', now_month, interval '1 month') as s (month)
  where (only_id is null or m.id = only_id)
    and not exists (
      select 1 from public.bills b
      where b.household_id = m.household_id and b.name = m.name and b.subscription = m.subscription and b.month = s.month::date
    );
  update public.monthly_bills m set filled_to = now_month
  where (only_id is null or m.id = only_id) and m.filled_to < now_month;
end $$;

create function private.fill_new_monthly_bill() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.fill_monthly_bills(new.id);
  return null;
end $$;
create trigger fill_new after insert on public.monthly_bills
  for each row execute function private.fill_new_monthly_bill();

revoke execute on function private.fill_monthly_bills(uuid), private.fill_new_monthly_bill() from public, anon, authenticated;

-- Every day, so that a missed first of the month is made up for.
select cron.schedule('monthly-bills', '5 0 * * *', 'select private.fill_monthly_bills()');
