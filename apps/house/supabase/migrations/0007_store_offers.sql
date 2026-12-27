-- Offers: the promotion price from the official data, and the public offer pages of Kaufland and Lidl,
-- which also have products that the official data leaves out ("web").
alter table public.store_products
  add column promo numeric(8, 2),
  add column source text not null default 'kzp' check (source in ('kzp', 'web'));

create table public.store_offers (
  chain text not null,
  code text not null,
  starts date not null,
  ends date not null,
  price numeric(8, 2),      -- for everybody
  card_price numeric(8, 2), -- with Kaufland Card or Lidl Plus
  primary key (chain, code, starts),
  foreign key (chain, code) references public.store_products (chain, code) on delete cascade
);
alter table public.store_offers enable row level security;
revoke all on public.store_offers from anon, authenticated;
grant select on public.store_offers to authenticated;
grant select, insert, update, delete on public.store_offers to service_role;
create policy "members read" on public.store_offers for select to authenticated using ((select private.my_household()) is not null);

-- Offers change every week, so a product from them stays for 60 days; the official data comes daily.
create or replace view public.products with (security_invoker = true) as
with today as (select (now() at time zone 'Europe/Sofia')::date as day),
newest as (select max(seen_on) as day from public.store_products where source = 'kzp'),
rows as (
  select p.key, p.title, p.category, p.chain, p.price, p.seen_on, o.ends, o.card_price,
    case when least(o.price, case when p.seen_on >= newest.day - 1 then p.promo end) < p.price
      then least(o.price, case when p.seen_on >= newest.day - 1 then p.promo end) end as offer
  from public.store_products p
  cross join today
  cross join newest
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

-- After new offers: a product that the official data also has takes its key, so both become one row.
create function public.tidy_web_products() returns void
language sql security definer set search_path = ''
as $$
  update public.store_products w set key = k.key, category = k.category
  from (select distinct on (split) key, category, split from (
      select key, category, substring(key from position(':' in key) + 1) as split from public.store_products where source = 'kzp'
    ) x order by split, key) k
  where w.source = 'web' and k.split = substring(w.key from position(':' in w.key) + 1) and w.key <> k.key;
  delete from public.store_offers where ends < current_date - 7;
$$;
revoke all on function public.tidy_web_products() from public, anon, authenticated;
grant execute on function public.tidy_web_products() to service_role;

create function private.sync_offers(chain text) returns bigint
language sql security definer set search_path = ''
as $$
  select net.http_post('https://durhhtzsjvlizcnqhbxt.supabase.co/functions/v1/sync-products',
    jsonb_build_object('chain', chain, 'source', 'web', 'token', (select value from private.secrets where name = 'sync_token')),
    timeout_milliseconds => 120000)
$$;
revoke all on function private.sync_offers(text) from public, anon, authenticated;
select cron.schedule('offers-kaufland', '25 3 * * *', $$select private.sync_offers('kaufland')$$),
  cron.schedule('offers-lidl', '30 3 * * *', $$select private.sync_offers('lidl')$$);
