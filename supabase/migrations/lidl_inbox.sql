-- Lidl Plus import: new receipts land in a shared inbox of the food jar. Non-destructive, safe to run again.
-- The server function lidl-import fills it (service role). Luka or Laura then picks per receipt:
-- jar (shared, half each), person (only one of them) or skip. When it is for the other person, their app
-- books it as their own expense next time it opens (expenses.lidl_inbox_id keeps it to once).
create table if not exists lidl_inbox (
  id uuid primary key default gen_random_uuid(),
  jar_id uuid not null references jars(id) on delete cascade,
  lidl_id text not null unique, -- Lidl Plus ticket id
  spent_on date not null,
  total numeric(10,2) not null,
  items jsonb not null default '[]', -- [{name, amount, qty}] as read from Lidl (discounts already subtracted)
  status text not null default 'new' check (status in ('new', 'jar', 'person', 'skip')),
  for_profile uuid references profiles(id) on delete set null, -- status 'person': whose expense it is
  booked_items jsonb, -- status 'person': [{name, amount, qty, cat}] chosen by whoever decided
  decided_by uuid references profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists lidl_inbox_jar on lidl_inbox(jar_id, status, spent_on);
alter table lidl_inbox enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='lidl_inbox' and policyname='member read') then
    create policy "member read" on lidl_inbox for select to authenticated using (public.is_jar_member(jar_id));
    create policy "member decide" on lidl_inbox for update to authenticated using (public.is_jar_member(jar_id)) with check (public.is_jar_member(jar_id));
  end if;
end $$;
-- members may only change the decision columns, never the receipt itself
revoke update on lidl_inbox from authenticated;
grant update (status, for_profile, booked_items, decided_by, decided_at) on lidl_inbox to authenticated;

alter table expenses add column if not exists lidl_inbox_id uuid references lidl_inbox(id) on delete set null;
create unique index if not exists expenses_lidl_once on expenses(profile_id, lidl_inbox_id) where lidl_inbox_id is not null;

-- run log of the importer (one row), read by the app to show "last checked"
create table if not exists lidl_import_status (
  id int primary key default 1 check (id = 1),
  ran_at timestamptz, ok boolean, message text, added int
);
alter table lidl_import_status enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='lidl_import_status' and policyname='read') then
    create policy "read" on lidl_import_status for select to authenticated using (true);
  end if;
end $$;
