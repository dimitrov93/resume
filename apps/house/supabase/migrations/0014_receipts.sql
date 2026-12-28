-- A finished shopping can come from the photos of a receipt: their paths in the "documents" bucket.
alter table public.shopping_trips add column receipt text[] not null default '{}' check (cardinality(receipt) <= 4);
-- What the receipt says was paid for the whole row. The price for 1 piece or kilogram is rounded, so it can't give this back to the cent.
alter table public.shopping add column paid numeric(10, 2) check (paid >= 0);
