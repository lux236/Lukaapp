// a1-check: A1 "Preverba tehnologije" for one address, used by the Enter sale form (internet + TV sales).
// Caller: a signed-in app user (JWT) or the service key (x-delo-key). Nothing is stored.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const H = { "Accept": "application/json", "Content-Type": "application/json", "User-Agent": "Mozilla/5.0" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-delo-key", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
// compare names without case, accents, dots and double spaces
const norm = (t: string) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[.,-]/g, " ").replace(/\s+/g, " ").trim();

async function allowed(req: Request) {
  const { data } = await sb.from("app_secrets").select("value").eq("name", "delo_key").maybeSingle();
  if (data?.value && req.headers.get("x-delo-key") === data.value) return true;
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
  return !!jwt && !!(await sb.auth.getUser(jwt)).data?.user;
}

async function check(street: string, house: string, postal: string, city: string) {
  const a = await fetch(`https://www.a1.si/o/autocomplete/address/${encodeURIComponent(street)}`, { headers: H, signal: AbortSignal.timeout(12000) });
  if (!a.ok) return { error: "a1_down" };
  const all = ((await a.json()).places || []) as any[];
  const here = all.filter((p) => String(p.POSTNUMBER) === postal);
  const same = here.filter((p) => norm(p.STREETNAME || p.VILLAGE) === norm(street));
  const list = same.length ? same : here;
  const place = list.find((p) => norm(p.VILLAGE) === norm(city)) || (list.length === 1 || same.length ? list[0] : null);
  if (!place) return { error: "address_not_found" };
  const body = JSON.stringify({ street: place.STREETNAME || place.VILLAGE, streetNumber: house.toLowerCase().replace(/\s/g, ""), postalCode: postal, settlement: place.VILLAGE });
  for (let i = 0; i < 2; i++) {
    const r = await fetch("https://www.a1.si/o/api/ips/technology-check/available", { method: "POST", headers: H, body, signal: AbortSignal.timeout(20000) }).catch(() => null);
    const j: any = r?.ok ? await r.json().catch(() => null) : null;
    const tech = (j?.availableTechnologies || []) as any[];
    if (!j?.success || !tech.some((t) => t.available)) continue;
    const has = (n: string) => tech.some((t) => t.technologyName === n && t.available);
    const optika = has("A1 Optika"), rune = has("Rune optika"), other = has("Optika"), ultra = !!j.technologyViewSummary?.wireless_5g_tv;
    // LL's rule: A1 optika always wins; Ultra only when no optics is possible
    return { ok: true, optika, rune, other, ultra, conn: optika ? "GPON_A1" : ultra && !rune && !other ? "5G_A1" : "", street: place.STREETNAME || place.VILLAGE, village: place.VILLAGE };
  }
  return { error: "no_answer" };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!(await allowed(req))) return json({ error: "forbidden" }, 403);
  const b: any = await req.json().catch(() => ({}));
  const v = (k: string) => String(b[k] || "").trim().slice(0, 80);
  if (!v("street") || !v("house") || !/^\d{4}$/.test(v("postal"))) return json({ error: "address_incomplete" });
  try { return json(await check(v("street"), v("house"), v("postal"), v("city"))); }
  catch { return json({ error: "a1_down" }); }
});
