-- LL 2026-12-28: Laura sees and edits the shared food jar in her own app (Mozgancek). Edge function "kasica" checks her Mozgancek login,
-- then calls kasica_api(). Only people listed here get in; delete the row to cut the access.
create table if not exists public.jar_external_members (
  external_id uuid primary key, -- user id in the Mozgancek Supabase project
  jar_id uuid not null references public.jars(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade, -- who that is in the jar
  created_at timestamptz not null default now()
);
alter table public.jar_external_members enable row level security;
revoke all on public.jar_external_members from anon, authenticated;

create or replace function public.kasica_api(ext uuid, action text, args jsonb default '{}') returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare j uuid; me uuid; amt numeric; d date; r jar_receipts; its jsonb; who jsonb; dep jar_deposits; n int; spent numeric;
begin
  select jar_id, profile_id into j, me from jar_external_members where external_id = ext;
  if j is null then return jsonb_build_object('error', 'forbidden'); end if;

  if action = 'deposit' then
    amt := round((args->>'amount')::numeric, 2); d := (args->>'on_date')::date;
    if amt is null or amt <= 0 or amt > 10000 or d is null or d > (now() at time zone 'Europe/Ljubljana')::date or d < date '2026-12-01' then return jsonb_build_object('error', 'invalid'); end if;
    insert into jar_deposits (jar_id, profile_id, amount, on_date) values (j, me, amt, d);
  elsif action = 'delete_deposit' then
    select * into dep from jar_deposits where id = (args->>'id')::uuid and jar_id = j and profile_id = me;
    if dep.id is null then return jsonb_build_object('error', 'not_found'); end if;
    if dep.expense_id is not null then delete from expenses where id = dep.expense_id and profile_id = me; end if;
    delete from jar_deposits where id = dep.id;
  elsif action = 'review' then
    select * into r from jar_receipts where id = (args->>'id')::uuid and jar_id = j for update;
    if r.id is null then return jsonb_build_object('error', 'not_found'); end if;
    if r.reviewed_at is distinct from (args->>'seen')::timestamptz then return jsonb_build_object('error', 'changed'); end if;
    if (args->>'reject')::boolean is true then
      update jar_receipts set state = 'rejected', total = 0, reviewed_by = me, reviewed_at = now() where id = r.id;
    else
      who := args->'who';
      if jsonb_typeof(who) is distinct from 'array' or jsonb_array_length(who) <> jsonb_array_length(r.items)
        or exists (select 1 from jsonb_array_elements_text(who) w where w <> 'jar' and w not in (select profile_id::text from jar_members where jar_id = j))
        then return jsonb_build_object('error', 'invalid'); end if;
      select coalesce(jsonb_agg(case when w = 'jar' then i - 'who' else (i - 'who') || jsonb_build_object('who', w) end order by o), '[]') into its
        from jsonb_array_elements(r.items) with ordinality a(i, o) join jsonb_array_elements_text(who) with ordinality b(w, p) on o = p;
      update jar_receipts set items = its, state = 'ok', reviewed_by = me, reviewed_at = now(),
        total = (select coalesce(round(sum((i->>'amount')::numeric), 2), 0) from jsonb_array_elements(its) i where i->>'who' is null) where id = r.id;
      if (args->>'learn')::boolean is true then
        insert into jar_item_payers (jar_id, item_key, who, updated_at)
          select distinct on (k) j, k, w, now() from (select regexp_replace(translate(upper(i->>'name'), 'čšžćČŠŽĆ', 'CSZCCSZC'), '[^A-Z0-9]', '', 'g') k, (i->>'who')::uuid w, o from jsonb_array_elements(its) with ordinality t(i, o)) x
          where k <> '' order by k, o desc
        on conflict (jar_id, item_key) do update set who = excluded.who, updated_at = now();
      end if;
    end if;
  elsif action <> 'get' then return jsonb_build_object('error', 'invalid');
  end if;

  select count(*) into n from jar_members where jar_id = j;
  select coalesce(sum(total), 0) into spent from jar_receipts where jar_id = j;
  return jsonb_build_object('me', me,
    'left', (select coalesce(sum(amount), 0) from jar_deposits where jar_id = j) - spent,
    'people', (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name, 'balance', round(coalesce((select sum(amount) from jar_deposits x where x.jar_id = j and x.profile_id = p.id), 0) - spent / n, 2)) order by (p.id = me) desc)
      from jar_members m join profiles p on p.id = m.profile_id where m.jar_id = j),
    'deposits', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'by', profile_id, 'amount', amount, 'on', on_date, 'at', created_at)), '[]') from jar_deposits where jar_id = j),
    'receipts', (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'on', x.spent_on, 'total', x.total, 'state', x.state, 'seen', x.reviewed_at, 'at', x.created_at, 'items',
        (select coalesce(jsonb_agg(jsonb_build_object('name', i->>'name', 'amount', (i->>'amount')::numeric, 'qty', coalesce((i->>'qty')::numeric, 1), 'who', coalesce(i->>'who',
           case when x.state = 'new' then (select pay.who::text from jar_item_payers pay where pay.jar_id = j and pay.item_key = regexp_replace(translate(upper(i->>'name'), 'čšžćČŠŽĆ', 'CSZCCSZC'), '[^A-Z0-9]', '', 'g')) end, 'jar')) order by o), '[]')
         from jsonb_array_elements(x.items) with ordinality t(i, o)))), '[]') from jar_receipts x where x.jar_id = j),
    'lidl', (select jsonb_build_object('ok', ok, 'at', ran_at) from lidl_import_status limit 1));
end $f$;
revoke execute on function public.kasica_api(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.kasica_api(uuid, text, jsonb) to service_role;

-- access itself is a row added by hand (this repo is public, so no ids here):
-- insert into jar_external_members (external_id, jar_id, profile_id) values (<her Mozgancek user id>, <jar>, <her profile here>);
