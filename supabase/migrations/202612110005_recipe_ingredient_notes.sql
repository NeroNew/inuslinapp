alter table public.recipe_ingredients
  add column if not exists note text;
