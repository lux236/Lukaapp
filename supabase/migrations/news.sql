-- News section: daily filtered stories (written by Claude's daily brief), LL's feedback taps train the filter. Applied 2026-12-09.
create table if not exists public.news_items (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  day date not null default current_date,
  topic text not null,
  title text not null,
  summary text not null,
  more text,
  strength text,
  strength_label text default 'How strong',
  source text,
  pub_date text,
  url text,
  verdict text check (verdict in ('want','basic','topic','unreliable')),
  sort int default 0,
  created_at timestamptz default now()
);
alter table public.news_items enable row level security;
create policy "own news" on public.news_items for all using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
create index if not exists news_items_profile_day_idx on public.news_items(profile_id, day desc);
