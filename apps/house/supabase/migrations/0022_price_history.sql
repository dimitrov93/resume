-- The price of every product in every store by day. A row is only for a day on which the price was new, so it is also the list of changes.
-- The days before 29 December 2026 come from the official files of those days (kolkostruva.bg/opendata), for the products that were in the catalog then.
create table public.price_history (
  chain text not null,
  key text not null,
  day date not null,
  price numeric(8, 2) not null,
  old numeric(8, 2),                    -- the price before; null for the first one known
  promo boolean not null default false, -- lower than the regular price of that day
  primary key (chain, key, day)
);
create index on public.price_history (key, day);
create index on public.price_history (day);
alter table public.price_history enable row level security;
revoke all on public.price_history from anon, authenticated;
grant select on public.price_history to authenticated;
grant select, insert, update, delete on public.price_history to service_role;
create policy "members read" on public.price_history for select to authenticated using ((select private.my_household()) is not null);

-- Writes down what is new today. It can run again on the same day.
create function private.record_prices() returns int
language plpgsql security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Sofia')::date;
  n int;
begin
  delete from public.price_history where day = today;
  with prices as (
    select s.chain, s.key, min(s.price) as price, min(s.price) < min(p.price) as promo
    from public.store_prices s join public.store_products p using (chain, code)
    group by s.chain, s.key
  )
  insert into public.price_history (chain, key, day, price, old, promo)
  select c.chain, c.key, today, c.price, last.price, coalesce(c.promo, false)
  from prices c
  left join lateral (
    select h.price from public.price_history h where h.chain = c.chain and h.key = c.key order by h.day desc limit 1
  ) last on true
  where last.price is distinct from c.price;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function private.record_prices() from public, anon, authenticated;

-- The changes of a day with the names of the products. `diff` is a part of the old price: -0.25 is 25% cheaper.
create view public.price_changes with (security_invoker = true) as
select h.day, h.chain, h.key, p.title, p.category, h.price, h.old, h.promo,
  round((h.price - h.old) / h.old, 4) as diff, round(abs(h.price - h.old) / h.old, 4) as size
from public.price_history h
cross join lateral (
  select s.title, s.category from public.store_products s where s.key = h.key and s.chain = h.chain order by s.code limit 1
) p
where h.old > 0;

-- How many prices went down and up on every day.
create view public.price_days with (security_invoker = true) as
select day, count(*) filter (where price < old) as down, count(*) filter (where price > old) as up
from public.price_history where old is not null group by day;
revoke all on public.price_changes, public.price_days from anon, authenticated;
grant select on public.price_changes, public.price_days to authenticated;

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
    when step = 9 then perform private.record_prices();
    when step = 10 then perform private.update_prices();
    else null;
  end case;
end $$;
