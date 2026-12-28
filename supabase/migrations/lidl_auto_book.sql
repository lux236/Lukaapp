-- LL 2026-12-28: every Lidl receipt books itself into the food jar. Run before lidl_who_pays.sql (which replaces lidl_auto_book()).
create or replace function public.lidl_guess_cat(n text) returns text language sql immutable set search_path to 'public' as $f$
  select case
    when x ~ 'OBUTEV|OBLACIL|MAJIC|NOGAVIC|HLACE|JAKN' then 'Other'
    when x ~ 'CISTIL|TOALET|\mWC\M|KRPE|KRPICE|PERLICE|FOLIJE|VRECK|SVECA|MERILNI|TAPETNI|KUHINJSKE|SVET\.PALIC|ZOBNA|SAMPON|\mMILO\M|DETERG|PRALN|ROBCK|BRISAC' then 'Supplies'
    when x ~ 'KEKSI|COKO|BONBO|\mBON\.|MOUSSE|PUDING|\mMED\M|KRISTALNI SLADKOR|KAKAO|PROTEIN\.PLOSC|MLECNI RIZ|SLADOLED|PISKOT' then 'Food>Sweets'
    when x ~ 'AROMA|V GRAN|ZRNAST|\mKIS\M|\mSOL\M|KETCHUP|JUSNE|ZACIMB|\mPOPER|GORCIC|MAJONEZ' then 'Food>Spices'
    when x ~ 'SKYR|KEFIR|MASLO|MLEKO|MOZZ|GOUDA|SMETANA|JOGURT|\mSIR\M|JAJCA|MARGARINA|SKUTA|EDAM|PARMEZ' then 'Food>Dairy'
    when x ~ '\mKAVA\M|\mCAJ\M|COLA|NAPITEK|SMOOTHIE|\mVODA\M|\mSOK\M|PIVO|\mVINO\M' then 'Food>Drinks'
    when x ~ 'LAZANJ|PIZZA|\mPICA\M|MOKA|KRUH|POMFRIT|KROMPIR|VAFLJI|\mRIZ\M|TESTENIN|SPAGET|TORTILJ|ZEMLJ|TOAST|KOSMIC|MUSLI' then 'Food>Carbs'
    when x ~ 'PISC|\mPIS\.|MESO|CEVAP|SUNKA|TUNIN|TUNA|SALAM|KLOBAS|SLANIN|LOSOS|PURAN|GOVEJ|SVINJ|HRENOV' then 'Food>Meat'
    when x ~ 'FIZOL|KORUZA|CEBULA|CESEN|KUMAR|PARADIZ|SOLATA|ZELENJAVA|CICERIKA|PAP\.|PAPRIKA|OLIVE|HUMMUS|ORESCK|BANAN|JABOLK|POMARAN|MANDARIN|LIMON|KORENJ|BROKOL|GRAH|BUCK|JAGOD|BOROVNIC' then 'Food>Fruit/veggies'
    else 'Food' end
  from (select translate(upper(n), 'čšžćđČŠŽĆĐ', 'CSZCDCSZCD') x) s
$f$;
create or replace function public.lidl_jar_items(src jsonb) returns jsonb language sql stable set search_path to 'public' as $f$
  select coalesce(jsonb_agg(jsonb_build_object('name', nm, 'amount', (i->>'amount')::numeric, 'qty', coalesce((i->>'qty')::numeric, 1), 'cat', public.lidl_guess_cat(nm)) order by o), '[]')
  from (select i, o, trim(split_part(i->>'name', '&quot;', 1)) nm from jsonb_array_elements(src) with ordinality t(i, o)) s
  where (i->>'amount')::numeric > 0
$f$;
create or replace function public.lidl_auto_book() returns trigger language plpgsql security definer set search_path to 'public' as $f$ begin return new; end $f$;
revoke execute on function public.lidl_guess_cat(text), public.lidl_jar_items(jsonb), public.lidl_auto_book() from public, anon, authenticated;
drop trigger if exists lidl_auto_book on public.lidl_inbox;
create trigger lidl_auto_book before insert on public.lidl_inbox for each row execute function public.lidl_auto_book();
