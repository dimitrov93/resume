-- The unit and price a household has chosen for a product. They are used every time the product is added.
create table public.product_settings (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  product_key text not null check (char_length(product_key) between 1 and 400),
  unit text not null check (unit in ('pc', 'kg', 'g', 'l', 'ml')),
  price numeric(8, 2) check (price >= 0), -- null = the store price
  created_at timestamptz not null default now(),
  unique (household_id, product_key)
);
alter table public.product_settings enable row level security;
revoke all on public.product_settings from anon, authenticated;
grant select, insert, update, delete on public.product_settings to authenticated, service_role;
create policy "own household" on public.product_settings for all to authenticated
  using (household_id = (select private.my_household())) with check (household_id = (select private.my_household()));
alter publication supabase_realtime add table public.product_settings;
