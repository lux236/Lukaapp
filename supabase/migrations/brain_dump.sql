-- Brain dump (LL 2026-12-21): ideas get a section, Notes ('note') or AI ideas & tools ('ai'). Old rows become notes.
alter table public.ideas add column if not exists section text not null default 'note' check (section in ('note', 'ai'));
