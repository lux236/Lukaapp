-- Study section: exams per course (e.g. "Midterm 2") and study documents under them. Applied 2026-12-04.
-- Docs are written by Claude / server jobs (Canvas material explained); body is trusted HTML with $math$.
create table if not exists public.study_exams (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  course text not null,
  name text not null,
  at timestamptz,
  place text,
  notes text,
  sort int default 0,
  created_at timestamptz default now()
);
create table if not exists public.study_docs (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  exam_id uuid references public.study_exams(id) on delete cascade,
  title text not null,
  body text not null default '',
  sort int default 0,
  created_at timestamptz default now()
);
alter table public.study_exams enable row level security;
alter table public.study_docs enable row level security;
create policy "own study exams" on public.study_exams for all using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
create policy "own study docs" on public.study_docs for all using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
create index if not exists study_exams_profile_idx on public.study_exams(profile_id);
create index if not exists study_docs_exam_idx on public.study_docs(exam_id);
create index if not exists study_docs_profile_idx on public.study_docs(profile_id);
