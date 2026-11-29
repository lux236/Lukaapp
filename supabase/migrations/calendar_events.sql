-- Calendar: events. Non-destructive, safe to run more than once.
-- Repeats (weekly/monthly/yearly) are computed in the app from on_date.
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  on_date date not null,
  at_time time,
  repeat text not null default 'none' check (repeat in ('none', 'weekly', 'monthly', 'yearly')),
  created_at timestamptz not null default now()
);
create index if not exists events_profile_date on events(profile_id, on_date);
alter table events enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'events' and policyname = 'own events') then
    create policy "own events" on events for all to authenticated
      using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;
