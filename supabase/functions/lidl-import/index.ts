// Lidl Plus receipts -> the food jar's inbox (table lidl_inbox), where Luka or Laura decides per receipt:
// food jar, only Luka or only Laura. Runs every 4 days via pg_cron (migration lidl_import_cron.sql).
// Lidl Plus has no official API: this uses the same endpoints as the Lidl Plus app (as in the open-source
// "lidl-plus" library). If Lidl changes them, the run fails and the app shows the error in the Food jar tab.
// Login: a Lidl refresh token, set once as the Edge Function secret LIDL_REFRESH_TOKEN. If Lidl hands out a
// new refresh token, it is kept in app_secrets ('lidl_refresh_token') and used from then on.
// Security (2026-12-21): only pg_cron may run it: the request must carry header x-cron-secret = app_secrets 'cron_secret'.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { parseReceipt } from "./receipt.js";

const COUNTRY = "SI", LANG = "sl";
const FROM = "2026-12-01"; // LL: start with December 2026, never import older receipts
const JAR = "874ba819-b453-4dbd-9312-7e03f3d350e6"; // Luka + Laura
const AUTH = "https://accounts.lidl.com/connect/token";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const r2 = (n: number) => Math.round(n * 100) / 100;
const num = (v: unknown) => typeof v === "number" ? v : Number(String(v ?? "").replace(/\s/g, "").replace(",", "."));

async function fromCron(req: Request) {
  const got = req.headers.get("x-cron-secret") || "";
  const { data } = await sb.from("app_secrets").select("value").eq("name", "cron_secret").maybeSingle();
  return !!data?.value && got === data.value;
}

async function token() {
  const { data } = await sb.from("app_secrets").select("value").eq("name", "lidl_refresh_token").maybeSingle();
  const refresh = data?.value || Deno.env.get("LIDL_REFRESH_TOKEN");
  if (!refresh) throw new Error("Lidl login missing (LIDL_REFRESH_TOKEN not set)");
  const res = await fetch(AUTH, {
    method: "POST",
    headers: { Authorization: "Basic " + btoa("LidlPlusNativeClient:secret"), "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok || !j.access_token) throw new Error(`Lidl login refused (${res.status} ${j.error || ""})`.trim());
  if (j.refresh_token && j.refresh_token !== refresh) {
    await sb.from("app_secrets").upsert({ name: "lidl_refresh_token", value: j.refresh_token }, { onConflict: "name" });
  }
  return j.access_token as string;
}

// HTML receipt (what the Lidl website shows as text) -> plain lines
const htmlText = (h: string) => h.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(div|p|tr|li|span)>/gi, (m) => (m.toLowerCase() === "</span>" ? " " : "\n"))
  .replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&([sczSCZ])caron;/g, (_, c) => ({ s: "š", c: "č", z: "ž", S: "Š", C: "Č", Z: "Ž" } as any)[c]).replace(/&amp;/g, "&").replace(/&#(\d+);/g, (_, c) => String.fromCharCode(+c)).replace(/[ \t]+/g, " ");

// one ticket's items: structured lines when Lidl sends them, otherwise read the printed receipt text
function itemsOf(t: any) {
  const lines = t.itemsLine || t.items;
  if (Array.isArray(lines) && lines.length && (lines[0].name || lines[0].description)) {
    return lines.map((l: any) => {
      const disc = (l.discounts || []).reduce((a: number, d: any) => a + Math.abs(num(d.amount)), 0);
      const amount = num(l.originalAmount ?? l.extendedAmount ?? l.amount ?? l.currentUnitPrice);
      return { name: String(l.name || l.description).trim(), amount: r2(amount - disc), qty: l.isWeight ? 1 : num(l.quantity) || 1 };
    }).filter((i: any) => i.name && Number.isFinite(i.amount) && i.amount !== 0);
  }
  const html = t.htmlPrintedReceipt || t.printedReceipt || "";
  return html ? parseReceipt(htmlText(html)).items : [];
}

// Lidl's ticket API refuses requests with a made-up "App-Version" header and wants a 2-letter language,
// so only the bearer token and Accept-Language "sl" are sent (tested 2026-12-15).
const TICKETS = "https://tickets.lidlplus.com/api";
async function getJson(url: string, tok: string) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${tok}`, "Accept-Language": LANG }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Lidl ${res.status} on ${new URL(url).pathname.replace(/\/tickets\/.+/, "/tickets/…")}`);
  return res.json();
}

async function run() {
  const tok = await token();
  const { data: have } = await sb.from("lidl_inbox").select("lidl_id");
  const known = new Set((have || []).map((r: any) => r.lidl_id));
  const fresh: any[] = [];
  for (let page = 1; page <= 20; page++) {
    const j = await getJson(`${TICKETS}/v2/${COUNTRY}/tickets?pageNumber=${page}&onlyFavorite=false`, tok);
    const list = j.tickets || j.items || [];
    for (const t of list) if (String(t.date).slice(0, 10) >= FROM && !known.has(String(t.id))) fresh.push(t);
    const last = list[list.length - 1];
    if (!list.length || String(last.date).slice(0, 10) < FROM || page * (j.size || list.length) >= (j.totalCount || 0)) break;
  }
  let added = 0;
  for (const t of fresh) {
    const d = await getJson(`${TICKETS}/v3/${COUNTRY}/tickets/${t.id}`, tok);
    const items = itemsOf(d);
    const total = num(t.totalAmount ?? d.totalAmount) || r2(items.reduce((a: number, i: any) => a + i.amount, 0));
    if (!(total > 0) || !items.length) continue; // returns / empty or unreadable tickets
    const { error } = await sb.from("lidl_inbox").insert({ jar_id: JAR, lidl_id: String(t.id), spent_on: String(t.date || d.date).slice(0, 10), total: r2(total), items });
    if (error && error.code !== "23505") throw error;
    if (!error) added++;
  }
  return added;
}

Deno.serve(async (req) => {
  if (!(await fromCron(req))) return new Response("forbidden", { status: 403 });
  let ok = true, message = "", added = 0;
  try { added = await run(); message = `${added} new`; }
  catch (e) { ok = false; message = String((e as Error).message || e).slice(0, 300); }
  await sb.from("lidl_import_status").upsert({ id: 1, ran_at: new Date().toISOString(), ok, message, added });
  return new Response(JSON.stringify({ ok, message, added }), { headers: { "Content-Type": "application/json" }, status: ok ? 200 : 500 });
});
