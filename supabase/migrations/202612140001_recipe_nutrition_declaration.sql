-- Store additional EU nutrition declaration values for recipe ingredients.
-- NULL means the source did not provide a value; it is not treated as zero.
alter table public.recipe_ingredients
  add column if not exists saturated_fat_g numeric,
  add column if not exists salt_g numeric;
