-- Every morning at 8 in Bulgaria: load the stores, then put the new prices on the open lists and in the recipes.
grant select on public.store_prices to service_role;
grant select on public.product_settings to service_role;
grant select, update on public.shopping, public.recipe_items to service_role;

create function private.morning_prices() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  here timestamp := now() at time zone 'Europe/Sofia';
begin
  -- pg_cron runs in UTC, so the job starts for both summer and winter time and only one of them is 8 o'clock.
  if extract(hour from here) <> 8 then return; end if;
  case extract(minute from here)::int
    when 0 then
      perform private.sync_products('kaufland'), private.sync_products('lidl'), private.sync_products('billa');
    when 5 then
      perform private.sync_offers('kaufland'), private.sync_offers('lidl');
    when 10 then
      perform private.update_prices();
    else null;
  end case;
end $$;

create function private.update_prices() returns bigint
language sql security definer set search_path = ''
as $$
  select net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/update-prices',
    jsonb_build_object('token', (select value from private.secrets where name = 'sync_token')),
    timeout_milliseconds => 120000)
$$;
revoke all on function private.morning_prices(), private.update_prices() from public, anon, authenticated;

-- It takes the place of the loads at night.
select cron.unschedule(jobname) from cron.job where jobname in ('sync-kaufland', 'sync-lidl', 'sync-billa', 'offers-kaufland', 'offers-lidl');
select cron.schedule('morning-prices', '0,5,10 5,6 * * *', 'select private.morning_prices()');
