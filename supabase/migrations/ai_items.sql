-- AI news section (LL 2026-12-26): new skills, plugins, connectors, features and ideas, written by Claude's daily AI check.
-- data holds: maker, date, what, why, how, source, url, flow[], cmp{a,b,note}, video, copy, avail, warn, until
create table if not exists public.ai_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null,
  day date not null default current_date,
  kind text not null,
  score int not null default 3,
  title text not null,
  data jsonb not null default '{}',
  saved boolean not null default false,
  removed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (profile_id, slug)
);
alter table public.ai_items enable row level security;
create policy "own ai items" on public.ai_items for all to authenticated using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
create index if not exists ai_items_profile_day_idx on public.ai_items(profile_id, day desc);
