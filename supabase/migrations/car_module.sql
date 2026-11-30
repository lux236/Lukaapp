-- Car: one row per car (part details as JSON) and a history log per part. Non-destructive.
create table if not exists cars (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  name text not null default 'My car',
  parts jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create table if not exists car_logs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  car_id uuid not null references cars(id) on delete cascade,
  part text not null,
  done_on date not null,
  km int,
  note text not null,
  created_at timestamptz not null default now()
);
create index if not exists car_logs_car on car_logs(car_id, part, done_on);
alter table cars enable row level security;
alter table car_logs enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'cars' and policyname = 'own cars') then
    create policy "own cars" on cars for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'car_logs' and policyname = 'own car logs') then
    create policy "own car logs" on car_logs for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;
