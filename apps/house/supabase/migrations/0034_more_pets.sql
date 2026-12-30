-- More kinds of pets and colours; small animals are weighed in grams.
alter table public.pets
  drop constraint pets_kind_check,
  add constraint pets_kind_check check (kind in ('dog', 'cat', 'bunny', 'hamster', 'guinea', 'ferret', 'parrot', 'canary', 'fish', 'turtle', 'lizard', 'snake', 'hedgehog', 'chicken', 'duck', 'goat', 'horse', 'other')),
  drop constraint pets_coat_check,
  add constraint pets_coat_check check (coat in ('ginger', 'brown', 'black', 'white', 'grey', 'sand', 'green', 'blue', 'red', 'yellow', 'orange', 'olive'));
alter table public.pet_log alter column kg type numeric(6, 3);
