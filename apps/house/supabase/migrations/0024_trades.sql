-- What a repairer does. Only for the shelf `people`; the names and pictures are in src/components/house/trades.ts.
alter table public.notes
  add column trade text check (trade in ('cars', 'heating', 'plumbing', 'electric', 'cooling', 'appliances', 'repairs', 'roof', 'windows', 'furniture', 'locks', 'garden', 'computers', 'other'));
