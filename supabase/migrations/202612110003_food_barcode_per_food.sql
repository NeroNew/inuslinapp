-- Allow each user to save the same Open Food Facts barcode in their own food library.
-- Barcode ownership is determined through foods.owner_id and protected by the existing RLS policies.
alter table public.food_barcodes
  drop constraint if exists food_barcodes_barcode_key;

create unique index if not exists food_barcodes_food_barcode_uidx
  on public.food_barcodes(food_id, barcode);

create index if not exists food_barcodes_barcode_lookup_idx
  on public.food_barcodes(barcode);
