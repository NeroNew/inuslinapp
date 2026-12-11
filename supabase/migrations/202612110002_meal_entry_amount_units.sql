-- Preserve the unit of a meal ingredient (grams or millilitres).
alter table public.meal_entries
  add column if not exists amount_value numeric(10,2),
  add column if not exists amount_unit text not null default 'g'
    check (amount_unit in ('g', 'ml'));

update public.meal_entries
set amount_value = amount_g
where amount_value is null;

alter table public.meal_entries
  alter column amount_value set not null;
