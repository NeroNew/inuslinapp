-- Fix missing SQL privileges for authenticated app users.
-- Row Level Security remains enabled and continues to restrict each user's rows.
grant usage on schema public to authenticated;

grant select, insert, update, delete on table
  public.profiles,
  public.foods,
  public.food_barcodes,
  public.meals,
  public.meal_entries,
  public.recipes,
  public.recipe_ingredients,
  public.recipe_steps
to authenticated;

-- Apply the same safe defaults to future tables created by the postgres role.
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to authenticated;
