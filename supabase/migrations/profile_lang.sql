-- App language per profile: 'en' (English) or 'sl' (Slovenian). Used by the app and by send-reminders.
alter table public.profiles add column if not exists lang text check (lang in ('en', 'sl'));
