-- The pharmacies, as one store: medicines from the same official file, with the middle price of the chains that report them.
alter table public.store_products drop constraint store_products_chain_check,
  add constraint store_products_chain_check check (chain in ('kaufland', 'lidl', 'billa', 'lilly', 'dm', 'pharmacy'));
alter table public.shopping drop constraint shopping_store_check,
  add constraint shopping_store_check check (store in ('kaufland', 'lidl', 'billa', 'lilly', 'dm', 'pharmacy'));

create or replace function private.morning_prices() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  here timestamp := now() at time zone 'Europe/Sofia';
begin
  -- pg_cron runs in UTC, so the job starts for both summer and winter time and only one of them is 8 o'clock.
  if extract(hour from here) <> 8 then return; end if;
  case extract(minute from here)::int
    when 0 then
      perform private.sync_products(chain) from unnest(array['kaufland', 'lidl', 'billa', 'lilly', 'dm', 'pharmacy']) as chain;
    when 5 then
      perform private.sync_offers('kaufland'), private.sync_offers('lidl');
    when 10 then
      perform private.update_prices();
    else null;
  end case;
end $$;
