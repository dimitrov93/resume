-- The official file is from yesterday, so on Monday it still has the promotions that ended on Sunday.
-- A promotional price from it counts only in the same promotional week: from Monday in Kaufland and Lidl, from Thursday in Billa.
-- It also does not count when the store's own offer page says that it is over.
create or replace view public.running_promos with (security_invoker = true) as
with today as materialized (select (now() at time zone 'Europe/Sofia')::date as day),
newest as materialized (select max(seen_on) as day from public.store_products where source = 'kzp')
select p.chain, p.code, p.promo::numeric as promo
from public.store_products p
cross join today
cross join newest
cross join lateral (select case p.chain when 'billa' then 3 else 0 end as shift) w
where p.promo is not null and p.seen_on >= newest.day - 1
  and date_trunc('week', p.seen_on - w.shift) = date_trunc('week', today.day - w.shift)
  and not exists (
    select 1 from public.store_offers f
    where f.chain = p.chain and f.code = p.code and f.ends >= p.seen_on and f.ends < today.day
  );
revoke all on public.running_promos from anon, authenticated;
grant select on public.running_promos to authenticated, service_role;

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
  where p.key is not null and p.seen_on >= newest.day - case p.source when 'web' then 60 else 14 end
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
where p.key is not null and p.seen_on >= newest.day - case p.source when 'web' then 60 else 14 end
  and coalesce(p.price, o.price, o.card_price) is not null;
