-- Where a list will be bought and where every price is from.
alter table public.shopping
  add column store text check (store in ('kaufland', 'lidl', 'billa')),
  add column price_from text check (char_length(price_from) <= 200);
alter table public.recipe_items add column price_from text check (char_length(price_from) <= 200);

-- One row per product and store, with today's price in that store. public.products has the lowest of all stores.
create view public.store_prices with (security_invoker = true) as
with today as materialized (select (now() at time zone 'Europe/Sofia')::date as day),
newest as materialized (select max(seen_on) as day from public.store_products where source = 'kzp')
select p.chain, p.code, p.key, p.title, p.category,
  coalesce(least(p.price, o.price, case when p.seen_on >= newest.day - 1 then p.promo end), o.card_price) as price
from public.store_products p
cross join today
cross join newest
left join lateral (
  select f.price, f.card_price from public.store_offers f
  where f.chain = p.chain and f.code = p.code and today.day between f.starts and f.ends
  order by f.price nulls last limit 1
) o on true
where p.key is not null and p.seen_on >= newest.day - case p.source when 'web' then 60 else 14 end
  and coalesce(p.price, o.price, o.card_price) is not null;
revoke all on public.store_prices from anon, authenticated;
grant select on public.store_prices to authenticated;
