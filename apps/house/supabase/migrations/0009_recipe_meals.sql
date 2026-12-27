-- When a recipe is eaten; null = not said.
alter table public.recipes add column meal text check (meal in ('breakfast', 'lunch', 'snack', 'dinner'));
