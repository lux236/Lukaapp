-- Food counter: one row per meal/add-on/sweets eaten. Non-destructive.
create table if not exists food_log (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  eaten_on date not null default current_date,
  name text not null,
  meal text,
  kcal numeric(7,1) not null default 0,
  protein numeric(6,1) not null default 0,
  items jsonb,
  created_at timestamptz not null default now()
);
create index if not exists food_log_profile on food_log(profile_id, eaten_on);
alter table food_log enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'food_log' and policyname = 'own food log') then
    create policy "own food log" on food_log for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;
