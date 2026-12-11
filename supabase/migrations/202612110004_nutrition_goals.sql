-- Per-user, optional nutrition targets. These are personal tracking preferences, not medical limits.
create table if not exists public.nutrition_goals (
  user_id uuid primary key references auth.users(id) on delete cascade,
  energy_kcal numeric(8,1) not null check (energy_kcal > 0),
  carbohydrates_pct numeric(5,2) not null check (carbohydrates_pct >= 0 and carbohydrates_pct <= 100),
  fat_pct numeric(5,2) not null check (fat_pct >= 0 and fat_pct <= 100),
  protein_pct numeric(5,2) not null check (protein_pct >= 0 and protein_pct <= 100),
  updated_at timestamptz not null default now(),
  constraint nutrition_goals_macros_sum_100 check (carbohydrates_pct + fat_pct + protein_pct = 100)
);

alter table public.nutrition_goals enable row level security;

drop policy if exists "Users can view own nutrition goals" on public.nutrition_goals;
create policy "Users can view own nutrition goals"
  on public.nutrition_goals for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own nutrition goals" on public.nutrition_goals;
create policy "Users can insert own nutrition goals"
  on public.nutrition_goals for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own nutrition goals" on public.nutrition_goals;
create policy "Users can update own nutrition goals"
  on public.nutrition_goals for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.nutrition_goals to authenticated;
