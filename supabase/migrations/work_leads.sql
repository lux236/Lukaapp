-- Work (Delo): customers to call, filled by Claude's scheduled check of LL's sales calendar.
-- Claude writes rows server-side; the app reads them and only changes the status.
-- status: 'call' = still to call, 'busy' = in progress (stays, with a tag), 'sold' = hidden (kept so the check doesn't add it again).
create table if not exists work_leads (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  lead_id text not null,
  name text not null,
  phone text,
  call_at timestamptz,
  offer text,
  have text[] not null default '{}',
  missing text[] not null default '{}',
  lead_url text,
  status text not null default 'call' check (status in ('call', 'busy', 'sold')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, lead_id)
);
create index if not exists work_leads_profile on work_leads(profile_id, status, call_at);
alter table work_leads enable row level security;
create table if not exists work_checks (
  profile_id uuid primary key references profiles(id) on delete cascade,
  last_check_at timestamptz
);
alter table work_checks enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'work_leads' and policyname = 'own work leads') then
    create policy "own work leads" on work_leads for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'work_checks' and policyname = 'own work checks') then
    create policy "own work checks" on work_checks for select to authenticated using (profile_id = (select auth.uid()));
  end if;
end $$;
-- notified_at: when the call notification went out (send-reminders: 2 h before, or the day before from 14:00 for calls before 9:00). notify_on is unused.
alter table work_leads add column if not exists notify_on date;
alter table work_leads add column if not exists notified_at timestamptz;
