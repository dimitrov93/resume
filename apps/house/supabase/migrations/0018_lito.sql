-- Лито, a shop for toys and party things, from its own page.
alter table public.store_products drop constraint store_products_chain_check,
  add constraint store_products_chain_check check (chain in ('kaufland', 'lidl', 'billa', 'lilly', 'dm', 'pharmacy', 'lito'));
alter table public.shopping drop constraint shopping_store_check,
  add constraint shopping_store_check check (store in ('kaufland', 'lidl', 'billa', 'lilly', 'dm', 'pharmacy', 'lito'));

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
      perform private.sync_products(chain) from unnest(array['kaufland', 'lidl', 'billa', 'lilly', 'dm', 'pharmacy', 'lito']) as chain;
    when 5 then
      perform private.sync_offers('kaufland'), private.sync_offers('lidl');
    when 10 then
      perform private.update_prices();
    else null;
  end case;
end $$;

-- The page of Лито always has all it sells, so what is no longer there is sold out and goes away after a few days.
create or replace view public.products with (security_invoker = true) as
with today as (select (now() at time zone 'Europe/Sofia')::date as day),
newest as (select max(seen_on) as day from public.store_products where source = 'kzp'),
rows as (
  select p.key, p.title, p.category, p.chain, p.price, p.seen_on, o.ends, o.card_price,
    case when least(o.price, r.promo) < p.price then least(o.price, r.promo) end as offer
  from public.store_products p
  cross join today
  cross join newest
  left join public.running_promos r on r.chain = p.chain and r.code = p.code
  left join lateral (
    select f.price, f.card_price, f.ends from public.store_offers f
    where f.chain = p.chain and f.code = p.code and today.day between f.starts and f.ends
    order by f.price nulls last limit 1
  ) o on true
  where p.key is not null and p.seen_on >= newest.day - case when p.chain = 'lito' then 3 when p.source = 'web' then 60 else 14 end
)
select key,
  (array_agg(title order by array_position(array['kaufland', 'lidl', 'billa'], chain), title))[1] as title,
  min(category) as category,
  array_agg(distinct chain) as chains,
  min(price) as price,
  max(seen_on) as seen_on,
  case when min(offer) < min(price) then min(offer) end as offer,
  case when min(offer) < min(price) then (array_agg(chain order by offer nulls last))[1] end as offer_chain,
  case when min(offer) < min(price) then (array_agg(ends order by offer nulls last))[1] end as offer_until,
  min(card_price) as card_price,
  (array_agg(chain order by card_price nulls last) filter (where card_price is not null))[1] as card_chain
from rows
group by key;

create or replace view public.store_prices with (security_invoker = true) as
with today as materialized (select (now() at time zone 'Europe/Sofia')::date as day),
newest as materialized (select max(seen_on) as day from public.store_products where source = 'kzp')
select p.chain, p.code, p.key, p.title, p.category,
  coalesce(least(p.price, o.price, r.promo), o.card_price) as price
from public.store_products p
cross join today
cross join newest
left join public.running_promos r on r.chain = p.chain and r.code = p.code
left join lateral (
  select f.price, f.card_price from public.store_offers f
  where f.chain = p.chain and f.code = p.code and today.day between f.starts and f.ends
  order by f.price nulls last limit 1
) o on true
where p.key is not null and p.seen_on >= newest.day - case when p.chain = 'lito' then 3 when p.source = 'web' then 60 else 14 end
  and coalesce(p.price, o.price, o.card_price) is not null;
