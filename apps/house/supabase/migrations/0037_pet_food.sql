-- What food was bought for a pet, when and for how much.
create table public.pet_food (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household(),
  pet_id uuid not null,
  name text not null check (char_length(name) between 1 and 80),
  bought_on date not null,
  -- The weight of all that was bought; null when it is not known, like the price.
  kg numeric(7, 3) check (kg > 0),
  -- In euro, for all of it.
  price numeric(8, 2) check (price >= 0),
  created_at timestamptz not null default now(),
  foreign key (pet_id, household_id) references public.pets (id, household_id) on delete cascade
);
create index on public.pet_food (pet_id, household_id);
create index on public.pet_food (household_id);

revoke all on public.pet_food from anon, authenticated;
grant select, insert, update, delete on public.pet_food to authenticated, service_role;
alter table public.pet_food enable row level security;
create policy "own household" on public.pet_food for all to authenticated
  using (household_id = any (array(select private.my_households()))) with check (household_id = any (array(select private.my_households())));
alter publication supabase_realtime add table public.pet_food;
