// sales-site: server-side reader for LL's sales site (telemach.izracunaj.si).
// Logs in with the Claude-dedicated account from Edge Function secrets SALES_EMAIL / SALES_PASSWORD.
// Caller must send header x-delo-key = app_secrets.delo_key. Never returns credentials.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const BASE = "https://telemach.izracunaj.si";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

type Jar = Record<string, string>;
const jarStr = (j: Jar) => Object.entries(j).map(([k, v]) => `${k}=${v}`).join("; ");
function absorb(j: Jar, r: Response) {
  for (const c of r.headers.getSetCookie()) {
    const [kv] = c.split(";");
    const i = kv.indexOf("=");
    const k = kv.slice(0, i).trim(), v = kv.slice(i + 1).trim();
    if (v === "" || /expires=Thu, 01 Jan 1970/i.test(c)) delete j[k]; else j[k] = v;
  }
}
async function secret(name: string) {
  const { data } = await sb.from("app_secrets").select("value").eq("name", name).maybeSingle();
  return data?.value as string | undefined;
}
async function saveJar(j: Jar) {
  await sb.from("app_secrets").upsert({ name: "sales_cookie", value: JSON.stringify(j) });
}

async function login(): Promise<{ jar?: Jar; error?: string }> {
  const email = Deno.env.get("SALES_EMAIL"), pass = Deno.env.get("SALES_PASSWORD");
  if (!email || !pass) return { error: "missing_secrets" };
  const jar: Jar = {};
  const r1 = await fetch(`${BASE}/Identity/Account/Login`, { redirect: "manual", headers: { "User-Agent": UA } });
  absorb(jar, r1);
  const html = await r1.text();
  const tok = html.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/)?.[1] || html.match(/value="([^"]+)"[^>]*name="__RequestVerificationToken"/)?.[1];
  if (!tok) return { error: `no_token (login page http ${r1.status})` };
  const body = new URLSearchParams({ "Input.Email": email, "Input.Password": pass, "Input.RememberMe": "true", "__RequestVerificationToken": tok });
  const r2 = await fetch(`${BASE}/Identity/Account/Login`, {
    method: "POST", redirect: "manual", body,
    headers: { "Content-Type": "application/x-www-form-urlencoded", Cookie: jarStr(jar), "User-Agent": UA },
  });
  absorb(jar, r2);
  const loc = r2.headers.get("location") || "";
  await r2.body?.cancel();
  if (/2fa|TwoFactor|LoginWith/i.test(loc)) return { error: "two_factor_required" };
  if (/Lockout/i.test(loc)) return { error: "locked_out" };
  if (r2.status !== 302 || /Login/i.test(loc)) return { error: "login_failed" };
  await saveJar(jar);
  return { jar };
}

// GET with session; re-login once if bounced to the login page.
async function get(path: string, accept = "text/html"): Promise<{ text?: string; error?: string }> {
  let jar: Jar = JSON.parse((await secret("sales_cookie")) || "{}");
  for (let attempt = 0; attempt < 2; attempt++) {
    if (!Object.keys(jar).length || attempt === 1) {
      const l = await login();
      if (l.error) return { error: l.error };
      jar = l.jar!;
    }
    const r = await fetch(BASE + path, { redirect: "manual", headers: { Cookie: jarStr(jar), Accept: accept, "User-Agent": UA } });
    absorb(jar, r);
    if (r.status >= 300 && r.status < 400 && /Login/i.test(r.headers.get("location") || "")) { await r.body?.cancel(); continue; }
    if (!r.ok) { await r.body?.cancel(); return { error: `http_${r.status}` }; }
    await saveJar(jar);
    return { text: await r.text() };
  }
  return { error: "login_failed" };
}

function isoWeek(d: Date) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y = t.getUTCFullYear();
  const w = Math.ceil(((t.getTime() - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
  return { y, w };
}

async function calendar(weeks: number) {
  const out: unknown[] = [];
  for (let i = 0; i < weeks; i++) {
    const { y, w } = isoWeek(new Date(Date.now() + i * 7 * 864e5));
    const r = await get(`/MyCalendar?vertical=telecom&scope=mine&year=${y}&week=${w}`);
    if (r.error) return { error: r.error };
    const re = /<td data-dt="([^"]+)"[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/td>/g;
    let m;
    while ((m = re.exec(r.text!))) {
      const a = m[3].match(/href="\/leads\/view\/([0-9a-f-]{36})"[^>]*>([^<]*)<\/a>/);
      if (!a) continue;
      out.push({ id: a[1], name: a[2].trim(), at: m[1], green: /bg-green/.test(m[2]) });
    }
  }
  return { leads: out };
}

async function timeline(ids: string[]) {
  const res: Record<string, unknown> = {};
  for (const id of ids.slice(0, 40)) {
    if (!/^[0-9a-f-]{36}$/.test(id)) continue;
    const r = await get(`/api/leads/${id}/timeline`, "application/json");
    if (r.error) return { error: r.error };
    const j = JSON.parse(r.text!);
    res[id] = (j.items || []).map((i: any) => ({ date: i.date, status: i.statusLabel, notes: i.notes, by: i.sourceUserName }));
  }
  return { timelines: res };
}

Deno.serve(async (req) => {
  const key = await secret("delo_key");
  if (!key || req.headers.get("x-delo-key") !== key) return new Response("forbidden", { status: 403 });
  let body: any = {};
  try { body = await req.json(); } catch { /* empty */ }
  let result: unknown;
  if (body.action === "calendar") result = await calendar(Math.min(Number(body.weeks) || 2, 4));
  else if (body.action === "timeline") result = await timeline(body.ids || []);
  else if (body.action === "probe") {
    const r = await fetch(`${BASE}/Identity/Account/Login`, { redirect: "manual", headers: { "User-Agent": UA } });
    const t = await r.text();
    result = { status: r.status, location: r.headers.get("location"), server: r.headers.get("server"), title: t.match(/<title>([^<]*)/)?.[1], len: t.length, hasToken: t.includes("__RequestVerificationToken"), head: t.slice(0, 300) };
  }
  else if (body.action === "ping") { const l = await login(); result = l.error ? { error: l.error } : { ok: true }; }
  else result = { error: "unknown_action" };
  return new Response(JSON.stringify(result), { headers: { "Content-Type": "application/json" } });
});
