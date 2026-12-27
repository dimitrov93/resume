-- History of finished shopping, and recipes whose products can become a shopping list.
-- Finished items leave their list (list_id = null), so deleting a list does not delete its history.
create table public.shopping_trips (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  finished_at timestamptz not null default now(),
  items integer not null default 0,
  total numeric(10, 2),
  created_at timestamptz not null default now(),
  unique (id, household_id)
);
create index on public.shopping_trips (household_id);
alter table public.shopping
  add column trip_id uuid,
  add foreign key (trip_id, household_id) references public.shopping_trips (id, household_id) on delete cascade;
create index on public.shopping (trip_id, household_id);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  servings integer not null default 4 check (servings between 1 and 99),
  notes text not null default '' check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  unique (id, household_id)
);
create index on public.recipes (household_id);
create table public.recipe_items (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  recipe_id uuid not null,
  name text not null check (char_length(name) between 1 and 120),
  qty text not null default '',
  aisle text not null default 'other' check (aisle in ('produce', 'fridge', 'pantry', 'home', 'other')),
  amount numeric(9, 3) not null default 1 check (amount > 0 and amount < 100000),
  unit text not null default 'pc' check (unit in ('pc', 'kg', 'g', 'l', 'ml')),
  price numeric(8, 2) check (price >= 0),
  product_key text,
  chains text[] not null default '{}',
  created_at timestamptz not null default now(),
  foreign key (recipe_id, household_id) references public.recipes (id, household_id) on delete cascade
);
create index on public.recipe_items (recipe_id, household_id);
create index on public.recipe_items (household_id);

alter table public.shopping_trips enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_items enable row level security;
revoke all on public.shopping_trips, public.recipes, public.recipe_items from anon, authenticated;
grant select, insert, update, delete on public.shopping_trips, public.recipes, public.recipe_items to authenticated, service_role;
create policy "own household" on public.shopping_trips for all to authenticated
  using (household_id = (select private.my_household())) with check (household_id = (select private.my_household()));
create policy "own household" on public.recipes for all to authenticated
  using (household_id = (select private.my_household())) with check (household_id = (select private.my_household()));
create policy "own household" on public.recipe_items for all to authenticated
  using (household_id = (select private.my_household())) with check (household_id = (select private.my_household()));
alter publication supabase_realtime add table public.shopping_trips, public.recipes, public.recipe_items;

-- What was already bought becomes history.
with made as (
  insert into public.shopping_trips (household_id, name, finished_at, items, total)
  select s.household_id, coalesce(max(l.name), 'Пазар'), s.bought_at, count(*),
    sum(s.price * s.amount * case when s.unit in ('g', 'ml') then 0.001 else 1 end)
  from public.shopping s left join public.shopping_lists l on l.id = s.list_id
  where s.bought_at is not null
  group by s.household_id, s.bought_at, s.list_id
  returning id, household_id, finished_at
)
update public.shopping s set trip_id = made.id, list_id = null from made
where s.bought_at = made.finished_at and s.household_id = made.household_id;
