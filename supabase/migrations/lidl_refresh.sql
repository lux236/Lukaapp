-- "Check Lidl now" in the food jar: a jar member can start the scheduled import by hand, at most once every 10 minutes.
-- It runs the command of the existing cron job, so the import key stays in one place.
alter table public.lidl_import_status add column if not exists asked_at timestamptz;
create or replace function public.lidl_refresh() returns text language plpgsql security definer set search_path to 'public' as $f$
declare c text;
begin
  if not exists (select 1 from jar_members where is_jar_member(jar_id)) then raise exception 'forbidden' using errcode = '42501'; end if;
  update lidl_import_status set asked_at = now() where greatest(asked_at, ran_at) is null or greatest(asked_at, ran_at) < now() - interval '10 minutes';
  if not found then return 'recent'; end if;
  select regexp_replace(command, '\s*where extract\(hour from now\(\).*$', '') into c from cron.job where jobname = 'lukaapp-lidl-import';
  if c is null then return 'off'; end if;
  execute c;
  return 'started';
end $f$;
revoke execute on function public.lidl_refresh() from public, anon;
grant execute on function public.lidl_refresh() to authenticated;
