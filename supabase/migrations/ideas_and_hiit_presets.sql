-- Ideas section (brainstorm notes, the assistant can add them) + own HIIT presets on the profile. Applied 2026-12-03.
create table if not exists public.ideas (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  text text not null,
  created_at timestamptz default now()
);
alter table public.ideas enable row level security;
create policy "own ideas" on public.ideas for all using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
create index if not exists ideas_profile_idx on public.ideas(profile_id);
alter table public.profiles add column if not exists hiit_presets jsonb default '[]'::jsonb;
