// The shared food jar for Laura's own app Mozgancek (LL 2026-12-28).
// The caller sends her Mozgancek login token. It is checked with the Mozgancek Supabase project (so verify_jwt is off here:
// that token is not from this project), then kasica_api() allows only people listed in jar_external_members, and only the jar.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const MOZ_URL = "https://xvbbrmuzvdtxbniocumj.supabase.co";
const MOZ_KEY = "sb_publishable_Lb9OlLgfbIZ2hGpF7T7SVA_wWsTIgMu"; // public key, same as in Mozgancek's config.js
const ORIGIN = "https://mozgancek.vercel.app";
const cors = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin", "Cache-Control": "no-store" };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const STATUS: Record<string, number> = { forbidden: 403, invalid: 400, not_found: 404, changed: 409 };

async function caller(req: Request) {
  const token = req.headers.get("authorization") || "";
  if (!/^Bearer [A-Za-z0-9._-]{16,8192}$/.test(token)) return null;
  const r = await fetch(MOZ_URL + "/auth/v1/user", { headers: { apikey: MOZ_KEY, Authorization: token }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) { await r.body?.cancel(); return null; }
  const u = await r.json();
  return typeof u.id === "string" && u.email_confirmed_at ? u.id as string : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method" });
  try {
    const raw = await req.text();
    if (raw.length > 50000) return reply(413, { error: "too_large" });
    const id = await caller(req);
    if (!id) return reply(401, { error: "unauthorized" });
    let body: any; try { body = JSON.parse(raw || "{}"); } catch { return reply(400, { error: "invalid" }); }
    const { data, error } = await sb.rpc("kasica_api", { ext: id, action: String(body.action || "get"), args: body.args && typeof body.args === "object" ? body.args : {} });
    if (error) { console.error("kasica", error.code); return reply(400, { error: "invalid" }); }
    return reply(data?.error ? STATUS[data.error] || 400 : 200, data);
  } catch (e) { console.error("kasica", (e as Error).name); return reply(503, { error: "unavailable" }); }
});
