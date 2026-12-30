-- What a photo of the papers of a car fills in besides its own columns, as `CarPapers` in src/lib/carPaper.ts, and until when the full insurance (каско) is.
alter table public.cars
  add column casco_due date,
  add column papers jsonb not null default '{}' check (jsonb_typeof(papers) = 'object');

-- The same as in 0026, with the full insurance.
create or replace function public.car_reminders() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'plate', c.plate, 'what', d.what, 'due', d.due, 'days', d.due - t.today, 'phones', p.phones)), '[]')
  from public.cars c
  cross join (select (now() at time zone 'Europe/Sofia')::date as today) t
  cross join lateral (values
    ('insurance', c.insurance_due, array[30, 7, 1, 0]),
    ('casco', c.casco_due, array[30, 7, 1, 0]),
    ('inspection', c.inspection_due, array[30, 7, 1, 0]),
    ('vignette', case when c.vignette_found is distinct from false then c.vignette_due end, array[7, 1, 0])
  ) d (what, due, days)
  cross join lateral (
    select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) as phones
    from public.push_subscriptions s where s.household_id = c.household_id and s.cars
  ) p
  where d.due - t.today = any (d.days) and p.phones is not null
$$;
