-- Tried 2026-12-15: lets lidl-import make Lidl requests through pg_net (curl). Lidl's edge refused these too
-- (HTTP/2 stream error from Supabase's network), so the server import is blocked. Service role only.
create or replace function public.lidl_get(url text, tok text) returns bigint
  language sql security definer set search_path = public, net as
  $$ select net.http_get(url := url, headers := jsonb_build_object('Authorization', 'Bearer ' || tok, 'App-Version', '999.99.9', 'Operating-System', 'iOs', 'App', 'com.lidl.eci.lidl.plus', 'Accept-Language', 'sl-SI'), timeout_milliseconds := 30000) $$;
create or replace function public.lidl_result(rid bigint) returns jsonb
  language sql security definer set search_path = public, net as
  $$ select jsonb_build_object('status', status_code, 'body', content, 'err', error_msg) from net._http_response where id = rid $$;
revoke all on function public.lidl_get(text, text) from public, anon, authenticated;
revoke all on function public.lidl_result(bigint) from public, anon, authenticated;
grant execute on function public.lidl_get(text, text) to service_role;
grant execute on function public.lidl_result(bigint) to service_role;
