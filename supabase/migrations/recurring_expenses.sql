-- Recurring expenses. Non-destructive, safe to run more than once.
-- The app creates a normal expense row for each due date (up to today) and records it in last_done.
create table if not exists recurring_expenses (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  category_id uuid references categories(id) on delete set null,
  note text,
  start_date date not null,
  repeat text not null check (repeat in ('weekly', 'monthly', 'yearly')),
  last_done date,
  created_at timestamptz not null default now()
);
create index if not exists recurring_expenses_profile on recurring_expenses(profile_id);
alter table recurring_expenses enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'recurring_expenses' and policyname = 'own recurring') then
    create policy "own recurring" on recurring_expenses for all to authenticated
      using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));
  end if;
end $$;
alter table expenses add column if not exists recurring_id uuid references recurring_expenses(id) on delete set null;
-- one expense per rule per date, so two devices opening the app at once can't double-book
create unique index if not exists expenses_recurring_once on expenses(recurring_id, spent_on) where recurring_id is not null;
