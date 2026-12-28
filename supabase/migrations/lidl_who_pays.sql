-- LL 2026-12-28: per Lidl receipt, and per item, say who pays: the jar (shared), only Luka or only Laura; or reject the receipt.
-- items[].who = profile id when that person paid with their own money; missing = shared from the jar.
-- jar_receipts.total = the shared part only (what left the jar). A rejected receipt keeps its items with total 0.
-- Each app rebuilds its own expense from this row when it opens. Answers are remembered per item in jar_item_payers.
alter table public.jar_receipts add column if not exists state text not null default 'new' check (state in ('new', 'ok', 'rejected'));
alter table public.jar_receipts add column if not exists reviewed_by uuid references public.profiles(id) on delete set null;
alter table public.jar_receipts add column if not exists reviewed_at timestamptz;
alter table public.jar_receipts drop constraint if exists jar_receipts_total_check;
alter table public.jar_receipts add constraint jar_receipts_total_check check (total >= 0);
revoke update on public.jar_receipts from anon, authenticated;
grant update (items, total, state, reviewed_by, reviewed_at) on public.jar_receipts to authenticated;
drop policy if exists "member update" on public.jar_receipts;
create policy "member update" on public.jar_receipts for update to authenticated using (public.is_jar_member(jar_id)) with check (public.is_jar_member(jar_id));

create table if not exists public.jar_item_payers (
  jar_id uuid not null references public.jars(id) on delete cascade,
  item_key text not null, -- same as itemKey() in js/receipt.js
  who uuid references public.profiles(id) on delete cascade, -- null = shared
  updated_at timestamptz not null default now(),
  primary key (jar_id, item_key)
);
alter table public.jar_item_payers enable row level security;
revoke all on public.jar_item_payers from anon;
drop policy if exists "member all" on public.jar_item_payers;
create policy "member all" on public.jar_item_payers for all to authenticated using (public.is_jar_member(jar_id)) with check (public.is_jar_member(jar_id));

-- a new receipt starts with what was learned
create or replace function public.lidl_auto_book() returns trigger language plpgsql security definer set search_path to 'public' as $f$
declare by_who uuid; its jsonb;
begin
  if new.status <> 'new' then return new; end if;
  select m.profile_id into by_who from jar_members m join profiles p on p.id = m.profile_id where m.jar_id = new.jar_id order by p.created_at limit 1;
  select coalesce(jsonb_agg(case when pay.who is null then i else i || jsonb_build_object('who', pay.who) end order by o), '[]') into its
    from jsonb_array_elements(public.lidl_jar_items(new.items)) with ordinality t(i, o)
    left join jar_item_payers pay on pay.jar_id = new.jar_id
      and pay.item_key = regexp_replace(translate(upper(i->>'name'), 'čšžćČŠŽĆ', 'CSZCCSZC'), '[^A-Z0-9]', '', 'g');
  insert into jar_receipts (jar_id, added_by, spent_on, total, items)
    values (new.jar_id, by_who, new.spent_on, (select coalesce(sum((i->>'amount')::numeric), 0) from jsonb_array_elements(its) i where i->>'who' is null), its);
  new.status := 'jar'; new.decided_at := now(); new.decided_by := by_who;
  return new;
exception when others then
  raise warning 'lidl_auto_book: %', sqlerrm; -- stays 'new', can still be decided by hand in the app
  return new;
end $f$;
