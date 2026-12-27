-- Amount with a unit (1.5 kg, 200 g, 2 pieces) and an approximate price, so a list can show its total.
-- "amount" replaces "count", which is no longer used.
alter table public.shopping
  add column amount numeric(9, 3) not null default 1 check (amount > 0 and amount < 100000),
  add column unit text not null default 'pc' check (unit in ('pc', 'kg', 'g', 'l', 'ml')),
  add column price numeric(8, 2) check (price >= 0); -- for 1 piece, 1 kg or 1 l; null = not known
update public.shopping set amount = count where count <> 1;
