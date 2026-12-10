-- a login that sees only the Work/Delo section (LL's work phone)
alter table public.profiles add column if not exists work_only boolean not null default false;
