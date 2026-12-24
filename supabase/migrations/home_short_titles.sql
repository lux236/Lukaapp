-- the point of a mail / news story in a few words, for the Home cards (written by Claude's scheduled checks)
alter table public.mail_items add column if not exists short text;
alter table public.news_items add column if not exists short text;
