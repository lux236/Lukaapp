-- Wishlist: things to buy (name + optional rough price). Ticking one off removes it. Non-destructive.
create table if not exists wish_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  price numeric(12,2),
  created_at timestamptz not null default now()
);
create index if not exists wish_items_profile on wish_items(profile_id, created_at);
alter table wish_items enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'wish_items' and policyname = 'own wish items') then
    create policy "own wish items" on wish_items for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;
