-- Requests at the same moment share one worker, and seven stores at once went over its memory. So one load a minute.
create or replace function private.morning_prices() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  here timestamp := now() at time zone 'Europe/Sofia';
  stores text[] := array['kaufland', 'lidl', 'billa', 'lilly', 'dm', 'pharmacy', 'lito'];
  step int := extract(minute from here)::int;
begin
  -- pg_cron runs in UTC, so the job starts for both summer and winter time and only one of them is 8 o'clock.
  if extract(hour from here) <> 8 then return; end if;
  case
    when step < 7 then perform private.sync_products(stores[step + 1]);
    when step = 7 then perform private.sync_offers('kaufland');
    when step = 8 then perform private.sync_offers('lidl');
    when step = 10 then perform private.update_prices();
    else null;
  end case;
end $$;
select cron.schedule('morning-prices', '0-10 5,6 * * *', 'select private.morning_prices()');
