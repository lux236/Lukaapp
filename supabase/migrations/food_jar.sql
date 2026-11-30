-- Shared food jar (Lidl). Non-destructive, safe to run more than once.
-- Two (or more) profiles share one jar. Putting money in = a normal "Other" expense of that person
-- plus a jar_deposits row. A receipt paid from the jar is stored once in jar_receipts (both see it);
-- each member's app books its own half as a personal expense (items in Food categories plus one
-- negative "Other" line), so personal totals don't count the money twice.
create table if not exists jars (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Food jar',
  created_at timestamptz not null default now()
);
create table if not exists jar_members (
  jar_id uuid not null references jars(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  primary key (jar_id, profile_id)
);
create table if not exists jar_receipts (
  id uuid primary key default gen_random_uuid(),
  jar_id uuid not null references jars(id) on delete cascade,
  added_by uuid not null references profiles(id) on delete cascade,
  spent_on date not null,
  total numeric(10,2) not null check (total > 0),
  items jsonb not null default '[]', -- [{name, amount, qty, cat}] cat = category name, so the other person's app can match its own
  created_at timestamptz not null default now()
);
create table if not exists jar_deposits (
  id uuid primary key default gen_random_uuid(),
  jar_id uuid not null references jars(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  on_date date not null,
  expense_id uuid references expenses(id) on delete cascade, -- deleting the expense removes the deposit
  created_at timestamptz not null default now()
);
create index if not exists jar_members_profile on jar_members(profile_id);
create index if not exists jar_receipts_jar on jar_receipts(jar_id, spent_on);
create index if not exists jar_deposits_jar on jar_deposits(jar_id, on_date);

-- personal half of a jar receipt; deleting the jar receipt removes both people's halves
alter table expenses add column if not exists jar_receipt_id uuid references jar_receipts(id) on delete cascade;
create unique index if not exists expenses_jar_once on expenses(profile_id, jar_receipt_id) where jar_receipt_id is not null;

-- membership check without RLS recursion
create or replace function public.is_jar_member(j uuid) returns boolean
  language sql stable security definer set search_path = public as
  $$ select exists (select 1 from jar_members where jar_id = j and profile_id = auth.uid()) $$;
revoke all on function public.is_jar_member(uuid) from public, anon;
grant execute on function public.is_jar_member(uuid) to authenticated;

-- names of the people in my jars (only display_name, nothing else from their profile)
create or replace function public.jar_people() returns table (jar_id uuid, profile_id uuid, display_name text)
  language sql stable security definer set search_path = public as
  $$ select m.jar_id, m.profile_id, p.display_name from jar_members m join profiles p on p.id = m.profile_id
     where public.is_jar_member(m.jar_id) $$;
revoke all on function public.jar_people() from public, anon;
grant execute on function public.jar_people() to authenticated;

alter table jars enable row level security;
alter table jar_members enable row level security;
alter table jar_receipts enable row level security;
alter table jar_deposits enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='jars' and policyname='member jars') then
    create policy "member jars" on jars for select to authenticated using (public.is_jar_member(id));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='jar_members' and policyname='member rows') then
    create policy "member rows" on jar_members for select to authenticated using (public.is_jar_member(jar_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='jar_receipts' and policyname='member read') then
    create policy "member read" on jar_receipts for select to authenticated using (public.is_jar_member(jar_id));
    create policy "member add" on jar_receipts for insert to authenticated with check (added_by = (select auth.uid()) and public.is_jar_member(jar_id));
    create policy "member delete" on jar_receipts for delete to authenticated using (public.is_jar_member(jar_id));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='jar_deposits' and policyname='member read') then
    create policy "member read" on jar_deposits for select to authenticated using (public.is_jar_member(jar_id));
    create policy "own add" on jar_deposits for insert to authenticated with check (profile_id = (select auth.uid()) and public.is_jar_member(jar_id));
    create policy "own delete" on jar_deposits for delete to authenticated using (profile_id = (select auth.uid()));
  end if;
end $$;
-- Linking two people (done once by hand, no screen for it):
-- with j as (insert into jars default values returning id)
-- insert into jar_members select j.id, p.id from j, profiles p where p.id in ('<profile 1>', '<profile 2>');
