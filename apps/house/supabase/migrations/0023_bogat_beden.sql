-- Богат Беден, a food store in Montana, from the same official file. Its prices are the same in all its shops.
alter table public.store_products drop constraint store_products_chain_check,
  add constraint store_products_chain_check check (chain in ('kaufland', 'lidl', 'billa', 'bogat', 'lilly', 'dm', 'pharmacy', 'lito'));
alter table public.shopping drop constraint shopping_store_check,
  add constraint shopping_store_check check (store in ('kaufland', 'lidl', 'billa', 'bogat', 'lilly', 'dm', 'pharmacy', 'lito'));

-- Its promotions last a month, like those of the drugstores.
create or replace view public.running_promos with (security_invoker = true) as
with today as materialized (select (now() at time zone 'Europe/Sofia')::date as day),
newest as materialized (select max(seen_on) as day from public.store_products where source = 'kzp')
select p.chain, p.code, p.promo::numeric as promo
from public.store_products p
cross join today
cross join newest
cross join lateral (select case p.chain when 'billa' then 3 else 0 end as shift, case when p.chain in ('lilly', 'dm', 'bogat') then 'month' else 'week' end as period) w
where p.promo is not null and p.seen_on >= newest.day - 1
  and date_trunc(w.period, p.seen_on - w.shift) = date_trunc(w.period, today.day - w.shift)
  and not exists (
    select 1 from public.store_offers f
    where f.chain = p.chain and f.code = p.code and f.ends >= p.seen_on and f.ends < today.day
  );

-- One store more, so what comes after the stores is a minute later.
create or replace function private.morning_prices() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  here timestamp := now() at time zone 'Europe/Sofia';
  stores text[] := array['kaufland', 'lidl', 'billa', 'lilly', 'dm', 'pharmacy', 'lito', 'bogat'];
  step int := extract(minute from here)::int;
begin
  -- pg_cron runs in UTC, so the job starts for both summer and winter time and only one of them is 8 o'clock.
  if extract(hour from here) <> 8 then return; end if;
  case
    when step < 8 then perform private.sync_products(stores[step + 1]);
    when step = 8 then perform private.sync_offers('kaufland');
    when step = 9 then perform private.sync_offers('lidl');
    when step = 10 then perform private.record_prices();
    when step = 11 then perform private.update_prices();
    else null;
  end case;
end $$;
select cron.schedule('morning-prices', '0-11 5,6 * * *', 'select private.morning_prices()');
