alter table public.recipe_ingredients
  add column if not exists preparation_method text not null default 'unchanged';

alter table public.recipe_ingredients
  drop constraint if exists recipe_ingredients_preparation_method_check;

alter table public.recipe_ingredients
  add constraint recipe_ingredients_preparation_method_check
  check (preparation_method in ('unchanged', 'boil', 'steam', 'pan_fry', 'oven', 'braise', 'grill'));
