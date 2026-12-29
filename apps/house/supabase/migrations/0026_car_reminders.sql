-- A notification before the insurance, the inspection or the vignette of a car runs out.
alter table public.push_subscriptions add column cars boolean not null default true;

-- What runs out in exactly so many days that it is time to say it, with the phones of the household that want to know.
-- A vignette can be for a month only, so a month before its end is too early for it.
create function public.car_reminders() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'plate', c.plate, 'what', d.what, 'due', d.due, 'days', d.due - t.today, 'phones', p.phones)), '[]')
  from public.cars c
  cross join (select (now() at time zone 'Europe/Sofia')::date as today) t
  cross join lateral (values
    ('insurance', c.insurance_due, array[30, 7, 1, 0]),
    ('inspection', c.inspection_due, array[30, 7, 1, 0]),
    ('vignette', case when c.vignette_found is distinct from false then c.vignette_due end, array[7, 1, 0])
  ) d (what, due, days)
  cross join lateral (
    select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) as phones
    from public.push_subscriptions s where s.household_id = c.household_id and s.cars
  ) p
  where d.due - t.today = any (d.days) and p.phones is not null
$$;

-- A vignette that was renewed meanwhile, as the official check says.
create function public.save_vignette(car uuid, until date) returns void
language sql security definer set search_path = ''
as $$ update public.cars set vignette_due = until, vignette_found = true, vignette_checked_at = now() where id = car $$;

create function private.remind_cars() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  -- pg_cron runs in UTC, so the job starts for both summer and winter time and only one of them is 9 o'clock.
  if extract(hour from now() at time zone 'Europe/Sofia') <> 9 or public.car_reminders() = '[]' then return; end if;
  perform net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/remind-cars',
    jsonb_build_object('token', (select value from private.secrets where name = 'sync_token')),
    timeout_milliseconds => 60000);
end $$;

revoke all on function public.car_reminders(), public.save_vignette(uuid, date), private.remind_cars() from public, anon, authenticated;
grant execute on function public.car_reminders(), public.save_vignette(uuid, date) to service_role;
select cron.schedule('car-reminders', '0 6,7 * * *', 'select private.remind_cars()');
