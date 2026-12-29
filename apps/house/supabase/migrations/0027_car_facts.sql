-- The technical data of a model with this engine, as `CarFacts` in src/lib/carFacts.ts; null until it is asked for.
alter table public.cars add column facts jsonb check (jsonb_typeof(facts) = 'object');
