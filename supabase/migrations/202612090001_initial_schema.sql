-- Insulinresistenz App – v0.1 initial schema
-- Execute in the SQL Editor of the NEW, separate Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  language text not null default 'de' check (language in ('de', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.foods (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete cascade,
  name text not null,
  brand text,
  source text not null default 'manual' check (source in ('manual', 'open_food_facts', 'import')),
  serving_basis text not null default '100g' check (serving_basis in ('100g', '100ml')),
  energy_kcal numeric(10,2) check (energy_kcal is null or energy_kcal >= 0),
  energy_kj numeric(10,2) check (energy_kj is null or energy_kj >= 0),
  carbohydrates_g numeric(10,3) not null default 0 check (carbohydrates_g >= 0),
  sugars_g numeric(10,3) not null default 0 check (sugars_g >= 0),
  fiber_g numeric(10,3) not null default 0 check (fiber_g >= 0),
  protein_g numeric(10,3) not null default 0 check (protein_g >= 0),
  fat_g numeric(10,3) not null default 0 check (fat_g >= 0),
  saturated_fat_g numeric(10,3) check (saturated_fat_g is null or saturated_fat_g >= 0),
  salt_g numeric(10,3) check (salt_g is null or salt_g >= 0),
  sodium_mg numeric(10,2) check (sodium_mg is null or sodium_mg >= 0),
  ingredients_text text,
  image_url text,
  source_product_url text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists foods_name_search_idx on public.foods using gin (to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(brand, '')));
create index if not exists foods_owner_idx on public.foods(owner_id);

create table if not exists public.food_barcodes (
  id uuid primary key default gen_random_uuid(),
  food_id uuid not null references public.foods(id) on delete cascade,
  barcode text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists food_barcodes_food_idx on public.food_barcodes(food_id);

create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack', 'other')),
  title text,
  eaten_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists meals_owner_eaten_idx on public.meals(owner_id, eaten_at desc);

create table if not exists public.meal_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  meal_id uuid not null references public.meals(id) on delete cascade,
  food_id uuid references public.foods(id) on delete set null,
  food_name_snapshot text not null,
  amount_g numeric(10,2) not null check (amount_g > 0),
  energy_kcal_snapshot numeric(10,2) check (energy_kcal_snapshot is null or energy_kcal_snapshot >= 0),
  carbohydrates_g_snapshot numeric(10,3) not null default 0 check (carbohydrates_g_snapshot >= 0),
  sugars_g_snapshot numeric(10,3) not null default 0 check (sugars_g_snapshot >= 0),
  fiber_g_snapshot numeric(10,3) not null default 0 check (fiber_g_snapshot >= 0),
  protein_g_snapshot numeric(10,3) not null default 0 check (protein_g_snapshot >= 0),
  fat_g_snapshot numeric(10,3) not null default 0 check (fat_g_snapshot >= 0),
  created_at timestamptz not null default now()
);
create index if not exists meal_entries_meal_idx on public.meal_entries(meal_id);
create index if not exists meal_entries_owner_idx on public.meal_entries(owner_id);

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  image_url text,
  servings numeric(8,2) check (servings is null or servings > 0),
  finished_weight_g numeric(10,2) check (finished_weight_g is null or finished_weight_g > 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  food_id uuid references public.foods(id) on delete set null,
  ingredient_name text not null,
  amount_g numeric(10,2) not null check (amount_g > 0),
  energy_kcal numeric(10,2) check (energy_kcal is null or energy_kcal >= 0),
  carbohydrates_g numeric(10,3) not null default 0 check (carbohydrates_g >= 0),
  sugars_g numeric(10,3) not null default 0 check (sugars_g >= 0),
  fiber_g numeric(10,3) not null default 0 check (fiber_g >= 0),
  protein_g numeric(10,3) not null default 0 check (protein_g >= 0),
  fat_g numeric(10,3) not null default 0 check (fat_g >= 0),
  position integer not null default 0
);
create index if not exists recipe_ingredients_recipe_idx on public.recipe_ingredients(recipe_id);
create table if not exists public.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  instruction text not null,
  position integer not null default 0
);
create index if not exists recipe_steps_recipe_idx on public.recipe_steps(recipe_id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.foods enable row level security;
alter table public.food_barcodes enable row level security;
alter table public.meals enable row level security;
alter table public.meal_entries enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.recipe_steps enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "foods_select_shared_or_own" on public.foods for select to authenticated using (owner_id is null or owner_id = auth.uid());
create policy "foods_insert_own" on public.foods for insert to authenticated with check (owner_id = auth.uid());
create policy "foods_update_own" on public.foods for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "foods_delete_own" on public.foods for delete to authenticated using (owner_id = auth.uid());

create policy "food_barcodes_select_visible_foods" on public.food_barcodes for select to authenticated using (
  exists (select 1 from public.foods f where f.id = food_id and (f.owner_id is null or f.owner_id = auth.uid()))
);
create policy "food_barcodes_insert_own_foods" on public.food_barcodes for insert to authenticated with check (
  exists (select 1 from public.foods f where f.id = food_id and f.owner_id = auth.uid())
);
create policy "food_barcodes_update_own_foods" on public.food_barcodes for update to authenticated using (
  exists (select 1 from public.foods f where f.id = food_id and f.owner_id = auth.uid())
) with check (
  exists (select 1 from public.foods f where f.id = food_id and f.owner_id = auth.uid())
);
create policy "food_barcodes_delete_own_foods" on public.food_barcodes for delete to authenticated using (
  exists (select 1 from public.foods f where f.id = food_id and f.owner_id = auth.uid())
);

create policy "meals_crud_own" on public.meals for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "meal_entries_crud_own" on public.meal_entries for all to authenticated using (owner_id = auth.uid()) with check (
  owner_id = auth.uid() and exists (select 1 from public.meals m where m.id = meal_id and m.owner_id = auth.uid())
);
create policy "recipes_crud_own" on public.recipes for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "recipe_ingredients_crud_own" on public.recipe_ingredients for all to authenticated using (
  owner_id = auth.uid() and exists (select 1 from public.recipes r where r.id = recipe_id and r.owner_id = auth.uid())
) with check (
  owner_id = auth.uid() and exists (select 1 from public.recipes r where r.id = recipe_id and r.owner_id = auth.uid())
);
create policy "recipe_steps_crud_own" on public.recipe_steps for all to authenticated using (
  owner_id = auth.uid() and exists (select 1 from public.recipes r where r.id = recipe_id and r.owner_id = auth.uid())
) with check (
  owner_id = auth.uid() and exists (select 1 from public.recipes r where r.id = recipe_id and r.owner_id = auth.uid())
);

-- Nutrition data is descriptive; this schema deliberately defines no medical thresholds.
-- Never expose the Supabase service_role key in browser code.
