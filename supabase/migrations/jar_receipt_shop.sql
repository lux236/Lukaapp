-- receipts from other shops than Lidl (dm, Spar): shop name, and the shop's own receipt id so nothing is booked twice.
-- kasica_api() also returns 'shop' for each receipt (added next to 'total' in the live function).
alter table public.jar_receipts add column if not exists shop text not null default 'Lidl' check (length(shop) between 1 and 30);
alter table public.jar_receipts add column if not exists ext_id text;
create unique index if not exists jar_receipts_ext_once on public.jar_receipts(shop, ext_id) where ext_id is not null;
