-- Store post-preparation weights and shared cooked-weight groups for recipe ingredients.
alter table public.recipe_ingredients
  add column if not exists post_cooking_weight_g numeric,
  add column if not exists weight_group_id integer;

alter table public.recipe_ingredients
  drop constraint if exists recipe_ingredients_weight_group_id_check;
alter table public.recipe_ingredients
  add constraint recipe_ingredients_weight_group_id_check
  check (weight_group_id is null or weight_group_id between 1 and 3);

comment on column public.recipe_ingredients.post_cooking_weight_g is
  'Final measured weight of this ingredient, or the shared final weight for its assigned group.';
comment on column public.recipe_ingredients.weight_group_id is
  'Optional shared cooked-weight group (1-3); the group weight is counted once in recipe finished weight.';
