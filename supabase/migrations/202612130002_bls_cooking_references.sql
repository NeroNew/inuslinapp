-- BLS 4.0 reference selection for recipe ingredients.
-- Cooked profiles apply only when the entered ingredient amount is explicitly
-- identified as cooked weight. No yield or retention factor is inferred.
alter table public.recipe_ingredients
  add column if not exists bls_cooking_pair_id text,
  add column if not exists nutrition_weight_basis text not null default 'raw';

alter table public.recipe_ingredients
  drop constraint if exists recipe_ingredients_nutrition_weight_basis_check;
alter table public.recipe_ingredients
  add constraint recipe_ingredients_nutrition_weight_basis_check
  check (nutrition_weight_basis in ('raw', 'cooked'));

alter table public.recipe_ingredients
  drop constraint if exists recipe_ingredients_bls_pair_basis_check;
alter table public.recipe_ingredients
  add constraint recipe_ingredients_bls_pair_basis_check
  check (bls_cooking_pair_id is null or nutrition_weight_basis = 'cooked');

comment on column public.recipe_ingredients.bls_cooking_pair_id is
  'Optional manually selected BLS 4.0 raw/cooked reference pair; see src/data/blsCookingReferences.ts.';
comment on column public.recipe_ingredients.nutrition_weight_basis is
  'Whether amount_g describes raw or cooked ingredient weight. Cooked basis requires an explicitly selected matching BLS cooked reference profile.';
