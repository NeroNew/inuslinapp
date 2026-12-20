alter table public.foods add column if not exists notes text;
alter table public.recipe_ingredients add column if not exists is_omitted boolean not null default false;

alter table public.recipe_ingredients drop constraint if exists recipe_ingredients_amount_g_check;
alter table public.recipe_ingredients add constraint recipe_ingredients_amount_g_check check (amount_g > 0 or is_omitted);
