-- the work-only account's Delo is also visible to (and editable by) the main account that owns it
alter table public.profiles add column if not exists work_owner uuid references public.profiles(id);
create or replace function public.work_profiles() returns setof uuid
  language sql stable security definer set search_path = public as $$
  select auth.uid() union select id from public.profiles where work_owner = auth.uid()
$$;
revoke all on function public.work_profiles() from public, anon;
grant execute on function public.work_profiles() to authenticated;
drop policy if exists "own work leads" on public.work_leads;
create policy "own work leads" on public.work_leads for all
  using (profile_id in (select public.work_profiles())) with check (profile_id in (select public.work_profiles()));
drop policy if exists "own work checks" on public.work_checks;
create policy "own work checks" on public.work_checks for select using (profile_id in (select public.work_profiles()));
