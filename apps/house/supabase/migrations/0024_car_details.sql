-- What is known about a car: from the registration certificate, a photo, and the official vignette check.
alter table public.cars
  add column plate text not null default '' check (char_length(plate) <= 12),
  add column vin text not null default '' check (char_length(vin) <= 17),
  add column engine text not null default '' check (char_length(engine) <= 60),
  add column power_hp integer check (power_hp > 0),
  -- { url, page, by } from Wikimedia Commons, { path } in the "documents" bucket, or { drawn: true } for the drawing.
  add column photo jsonb check (jsonb_typeof(photo) = 'object'),
  -- What check.bgtoll.bg said last; null when it was not asked or the date was written by hand after that.
  add column vignette_found boolean,
  add column vignette_checked_at timestamptz;
