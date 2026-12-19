alter table public.recipe_ingredients
  add column if not exists weight_unchanged boolean not null default false;

create table if not exists public.recipe_cooking_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  actual_finished_weight_g numeric not null check (actual_finished_weight_g > 0),
  ingredient_weights_g jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists recipe_cooking_sessions_recipe_created_idx
  on public.recipe_cooking_sessions (recipe_id, created_at desc);

alter table public.recipe_cooking_sessions enable row level security;

drop policy if exists "Users can view own recipe cooking sessions" on public.recipe_cooking_sessions;
create policy "Users can view own recipe cooking sessions"
  on public.recipe_cooking_sessions for select
  using (auth.uid() = owner_id);

drop policy if exists "Users can insert own recipe cooking sessions" on public.recipe_cooking_sessions;
create policy "Users can insert own recipe cooking sessions"
  on public.recipe_cooking_sessions for insert
  with check (auth.uid() = owner_id);

drop policy if exists "Users can delete own recipe cooking sessions" on public.recipe_cooking_sessions;
create policy "Users can delete own recipe cooking sessions"
  on public.recipe_cooking_sessions for delete
  using (auth.uid() = owner_id);
