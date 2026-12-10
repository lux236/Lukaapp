-- "Prepare sale": LL asks (prep_at), Claude fills the sale form in the browser and marks it done (prepared_at)
alter table public.work_leads add column if not exists prep_at timestamptz, add column if not exists prepared_at timestamptz;
