-- Products of the 3 stores, from the official open data. The "sync-products" function fills this every night.
create table public.store_products (
  chain text not null check (chain in ('kaufland', 'lidl', 'billa')),
  code text not null,
  name text not null,               -- as the store writes it
  title text not null default '',   -- readable
  key text,                         -- same product in different stores = same key
  category smallint not null,
  price numeric(8, 2),
  seen_on date not null,
  primary key (chain, code)
);
create index on public.store_products (category);
create index on public.store_products (key);
alter table public.store_products enable row level security;
revoke all on public.store_products from anon, authenticated;
grant select on public.store_products to authenticated;
grant select, insert, update, delete on public.store_products to service_role;
create policy "members read" on public.store_products for select to authenticated using ((select private.my_household()) is not null);

-- One row per product; products that have not been listed for 2 weeks are hidden.
create view public.products with (security_invoker = true) as
select key,
  (array_agg(title order by array_position(array['kaufland', 'lidl', 'billa'], chain), title))[1] as title,
  min(category) as category,
  array_agg(distinct chain) as chains,
  min(price) as price,
  max(seen_on) as seen_on
from public.store_products
where key is not null and seen_on >= (select max(seen_on) - 14 from public.store_products)
group by key;
revoke all on public.products from anon, authenticated;
grant select on public.products to authenticated;

create table private.secrets (name text primary key, value text not null);
insert into private.secrets values ('sync_token', encode(extensions.gen_random_bytes(32), 'hex'));
create function public.is_sync_token(token text) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.secrets where name = 'sync_token' and value = token) $$;
revoke all on function public.is_sync_token(text) from public, anon, authenticated;
grant execute on function public.is_sync_token(text) to service_role;

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;
create function private.sync_products(chain text) returns bigint
language sql security definer set search_path = ''
as $$
  select net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/sync-products',
    jsonb_build_object('chain', chain, 'token', (select value from private.secrets where name = 'sync_token')),
    timeout_milliseconds => 120000)
$$;
revoke all on function private.sync_products(text) from public, anon, authenticated;
select cron.schedule('sync-kaufland', '10 3 * * *', $$select private.sync_products('kaufland')$$),
  cron.schedule('sync-lidl', '15 3 * * *', $$select private.sync_products('lidl')$$),
  cron.schedule('sync-billa', '20 3 * * *', $$select private.sync_products('billa')$$);

-- Extra shopping lists. An item without list_id is on the main list.
create table public.shopping_lists (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now(),
  unique (id, household_id)
);
create index on public.shopping_lists (household_id);
alter table public.shopping_lists enable row level security;
revoke all on public.shopping_lists from anon, authenticated;
grant select, insert, update, delete on public.shopping_lists to authenticated, service_role;
create policy "own household" on public.shopping_lists for all to authenticated
  using (household_id = (select private.my_household())) with check (household_id = (select private.my_household()));

alter table public.shopping
  add column list_id uuid,
  add column count integer not null default 1 check (count between 1 and 999),
  add column product_key text,
  add column chains text[] not null default '{}', -- empty = sold in all 3 stores
  add foreign key (list_id, household_id) references public.shopping_lists (id, household_id) on delete cascade;
create index on public.shopping (list_id, household_id);
alter publication supabase_realtime add table public.shopping_lists;
