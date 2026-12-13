-- Foods LL saved from a label photo (or typed): one tap next time. Non-destructive.
create table if not exists my_foods (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  kcal100 numeric(6,1) not null,
  protein100 numeric(5,1) not null default 0,
  default_g numeric(7,1),
  created_at timestamptz not null default now()
);
create index if not exists my_foods_profile on my_foods(profile_id, created_at);
alter table my_foods enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'my_foods' and policyname = 'own my foods') then
    create policy "own my foods" on my_foods for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;
