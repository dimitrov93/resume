-- What the household pays every month ("Сметки"). `month` is its first day; two payments for one thing in a month are two rows.
create table public.bills (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  -- Subscriptions are shown together as one bill.
  subscription boolean not null default false,
  month date not null check (extract(day from month) = 1),
  amount numeric(10, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);
create index on public.bills (household_id, month);

revoke all on public.bills from anon, authenticated;
grant select, insert, update, delete on public.bills to authenticated, service_role;
alter table public.bills enable row level security;
create policy "own household" on public.bills for all to authenticated
  using (household_id = (select private.my_household()))
  with check (household_id = (select private.my_household()));
alter publication supabase_realtime add table public.bills;
