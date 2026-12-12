-- Fitness coach: things the coach still needs from the user (label numbers, sides, sport days...).
-- Claude adds rows; the user answers them in Fitness › Still needed. Non-destructive.
create table if not exists coach_needs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  sort_order int not null default 0,
  title text not null,
  hint text,
  kind text not null default 'multi' check (kind in ('label','pick','multi','number')),
  options text[],
  answer jsonb,
  note text,
  done_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists coach_needs_profile on coach_needs(profile_id, sort_order);
alter table coach_needs enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'coach_needs' and policyname = 'own coach needs') then
    create policy "own coach needs" on coach_needs for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;
