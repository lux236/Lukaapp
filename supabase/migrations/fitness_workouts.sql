-- Fitness: finished workouts (HIIT / warmup). Non-destructive, safe to run more than once.
create table if not exists workouts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  done_on date not null,
  kind text not null check (kind in ('hiit', 'warmup')),
  warmup boolean not null default false,
  low_s int, high_s int, rounds int,
  total_s int not null,
  created_at timestamptz not null default now()
);
create index if not exists workouts_profile_date on workouts(profile_id, done_on);
alter table workouts enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'workouts' and policyname = 'own workouts') then
    create policy "own workouts" on workouts for all to authenticated
      using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;
