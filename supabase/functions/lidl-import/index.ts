// Lidl Plus receipts -> the food jar's inbox (table lidl_inbox), where Luka or Laura decides per receipt:
// food jar, only Luka or only Laura.
// Lidl Plus has no official API: this uses the same endpoints as the Lidl Plus app (as in the open-source
// "lidl-plus" library). If Lidl changes them, the run fails and the app shows the error in the Food jar tab.
// Login: a Lidl refresh token, set once as the Edge Function secret LIDL_REFRESH_TOKEN. If Lidl hands out a
// new refresh token, it is kept in app_secrets ('lidl_refresh_token') and used from then on.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { parseReceipt } from "./receipt.js";

const COUNTRY = "SI", LANG = "sl-SI";
const FROM = "2026-12-01"; // LL: start with December 2026, never import older receipts
const JAR = "874ba819-b453-4dbd-9312-7e03f3d350e6"; // Luka + Laura
const AUTH = "https://accounts.lidl.com/connect/token";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const r2 = (n: number) => Math.round(n * 100) / 100;
const num = (v: unknown) => typeof v === "number" ? v : Number(String(v ?? "").replace(/\s/g, "").replace(",", "."));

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
  .replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#(\d+);/g, (_, c) => String.fromCharCode(+c)).replace(/[ \t]+/g, " ");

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

// Lidl refuses requests from Supabase's servers, so LL's PC fetches the receipts (tools/lidl_pc.py, every 4 days)
// and this function only (1) hands the PC a short-lived Lidl access token and the ids it already has, and
// (2) takes the receipts the PC fetched, reads their items and puts them in the inbox.
// Both need the header x-lidl-key = app_secrets 'lidl_pc_key' (a random key kept on LL's PC).
async function pcKey() {
  const { data } = await sb.from("app_secrets").select("value").eq("name", "lidl_pc_key").maybeSingle();
  return data?.value as string | undefined;
}

async function ingest(tickets: any[]) {
  let added = 0;
  for (const d of tickets) {
    const id = String(d.id ?? d.ticketId ?? "");
    const day = String(d.date || "").slice(0, 10);
    if (!id || day < FROM) continue;
    const items = itemsOf(d);
    const total = num(d.totalAmount) || r2(items.reduce((a: number, i: any) => a + i.amount, 0));
    if (!(total > 0)) continue; // returns / empty tickets
    const { error } = await sb.from("lidl_inbox").insert({ jar_id: JAR, lidl_id: id, spent_on: day, total: r2(total), items });
    if (error && error.code !== "23505") throw error;
    if (!error) added++;
  }
  return added;
}

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const key = await pcKey();
  if (!key || req.headers.get("x-lidl-key") !== key) return json({ error: "forbidden" }, 403);
  const body = await req.json().catch(() => ({}));
  if (body.mode === "token") {
    const { data: have } = await sb.from("lidl_inbox").select("lidl_id");
    try { return json({ access_token: await token(), from: FROM, country: COUNTRY, language: LANG, known: (have || []).map((r: any) => r.lidl_id) }); }
    catch (e) { await sb.from("lidl_import_status").upsert({ id: 1, ran_at: new Date().toISOString(), ok: false, message: String((e as Error).message).slice(0, 300), added: 0 }); return json({ error: String((e as Error).message) }, 500); }
  }
  if (body.mode === "ingest") {
    let ok = true, message = "", added = 0;
    if (body.error) { ok = false; message = String(body.error).slice(0, 300); }
    else try { added = await ingest(body.tickets || []); message = `${added} new`; } catch (e) { ok = false; message = String((e as Error).message || e).slice(0, 300); }
    await sb.from("lidl_import_status").upsert({ id: 1, ran_at: new Date().toISOString(), ok, message, added });
    return json({ ok, message, added }, ok ? 200 : 500);
  }
  return json({ error: "unknown mode" }, 400);
});
