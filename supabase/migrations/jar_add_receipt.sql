-- LukaAPP: a jar member adds a Spar receipt read from its PDF (same checks, categories and duplicate guard as the other shops)
create or replace function public.jar_add_receipt(p_ext text, p_on date, p_total numeric, p_items jsonb) returns text language plpgsql security definer set search_path to 'public' as $f$
begin
  if not exists (select 1 from jar_members where is_jar_member(jar_id)) then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_on < date '2026-12-01' then return 'old'; end if;
  return book_shop_receipt('Spar', p_ext, p_on, p_total, p_items);
end $f$;
revoke execute on function public.jar_add_receipt(text, date, numeric, jsonb) from public, anon;
grant execute on function public.jar_add_receipt(text, date, numeric, jsonb) to authenticated;
