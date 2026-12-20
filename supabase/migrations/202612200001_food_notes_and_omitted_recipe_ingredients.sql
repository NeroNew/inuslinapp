alter table public.foods add column if not exists notes text;
alter table public.recipe_ingredients add column if not exists is_omitted boolean not null default false;
