-- data LL types or dictates during the call (label -> value)
alter table public.work_leads add column if not exists filled jsonb not null default '{}'::jsonb;
