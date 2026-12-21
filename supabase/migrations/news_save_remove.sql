-- News (LL 2026-12-21): save a story into a category, or remove it. Feedback buttons are gone.
alter table public.news_items add column if not exists saved_cat text;
alter table public.news_items add column if not exists removed boolean not null default false;
