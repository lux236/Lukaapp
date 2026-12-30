// sales-site: server-side reader for LL's sales site (telemach.izracunaj.si).
// Logs in with the Claude-dedicated account from Edge Function secrets SALES_EMAIL / SALES_PASSWORD.
// Caller must send header x-delo-key = app_secrets.delo_key. Never returns credentials.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { parseHTML } from "npm:linkedom@0.18.5";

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
    let p = path, r!: Response, bounced = false;
    for (let hop = 0; hop < 4; hop++) {
      r = await fetch(new URL(p, BASE), { redirect: "manual", headers: { Cookie: jarStr(jar), Accept: accept, "User-Agent": UA } });
      absorb(jar, r);
      const loc = r.headers.get("location") || "";
      if (r.status < 300 || r.status >= 400) break;
      await r.body?.cancel();
      if (/Login/i.test(loc)) { bounced = true; break; }
      const u = new URL(loc, BASE + p);
      if (u.origin !== BASE) return { error: `redirect_offsite` };
      p = u.pathname + u.search;
    }
    if (bounced) continue;
    if (!r.ok) { await r.body?.cancel(); return { error: `http_${r.status} ${p} -> ${r.headers.get("location") || ""}` }; }
    await saveJar(jar);
    return { text: await r.text() };
  }
  return { error: "login_failed" };
}

async function jar0(): Promise<Jar | null> {
  let jar: Jar = JSON.parse((await secret("sales_cookie")) || "{}");
  if (!Object.keys(jar).length) { const l = await login(); if (l.error) return null; jar = l.jar!; }
  return jar;
}
// POST with the current session (call get() first so the session is fresh).
async function post(path: string, body: BodyInit, headers: Record<string, string> = {}) {
  const jar = await jar0();
  if (!jar) return { error: "login_failed" } as const;
  const r = await fetch(BASE + path, { method: "POST", redirect: "manual", body, headers: { ...headers, Cookie: jarStr(jar), "User-Agent": UA } });
  absorb(jar, r);
  await saveJar(jar);
  return { status: r.status, location: r.headers.get("location") || "", text: await r.text() } as const;
}
const unent = (t: string) => t.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;/g, "'");
const tokenOf = (html: string) => html.match(/name="__RequestVerificationToken"[^>]*value="([^"]+)"/)?.[1] || "";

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
      out.push({ id: a[1], name: unent(a[2].trim()), at: m[1], green: /bg-green/.test(m[2]) });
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

// read-only lead fields (phone, address, e-mail...). Tax and ID document numbers are never returned: only whether they are filled.
const SECRET_FIELD = /tax|davc|davč|document|dokument|osebn|emso|emšo|idnumber|personalid/i;
async function leadFields(ids: string[]) {
  const res: Record<string, unknown> = {};
  for (const id of ids.slice(0, 20)) {
    if (!/^[0-9a-f-]{36}$/.test(id)) continue;
    const r = await get(`/leads/view/${id}`);
    if (r.error) return { error: r.error };
    const { document } = parseHTML(r.text!);
    const out: Record<string, string> = {}, secret: Record<string, boolean> = {}, empty: string[] = [];
    for (const e of [...document.querySelectorAll("input,select,textarea")] as any[]) {
      const name = e.getAttribute("name") || e.getAttribute("id") || "";
      if (!name || /token|^Log|MessageChoices|FamilyActions|NextCall|SnjShown|SoldFix|SoldMob|LeadId|LoadedStamp|Connections\[|ProviderAvailability\[|^ltp_/i.test(name)) continue;
      const type = (e.getAttribute("type") || e.tagName).toLowerCase();
      if (type === "hidden" && !/^Input\./.test(name)) continue;
      let v = e.getAttribute("value") ?? "";
      if (e.tagName === "SELECT") { const o = e.querySelector("option[selected]"); v = o ? (o.textContent || o.getAttribute("value") || "").trim() : ""; }
      if (e.tagName === "TEXTAREA") v = e.textContent || "";
      if (type === "checkbox" || type === "radio") { if (!e.hasAttribute("checked")) continue; v = v || "true"; }
      let label = "";
      const lid = e.getAttribute("id"); if (lid) label = (document.querySelector(`label[for="${lid}"]`)?.textContent || "").trim();
      const key = label ? `${label} (${name})` : name;
      if (SECRET_FIELD.test(name) || SECRET_FIELD.test(label)) { if (!/expir|veljav/i.test(name + label)) { secret[key] = !!String(v).trim(); continue; } }
      if (String(v).trim()) out[key] = unent(String(v).trim()).slice(0, 300); else if (/^Input\./.test(name)) empty.push(key);
    }
    res[id] = { fields: out, empty, secretFilled: secret };
  }
  return { leads: res };
}

// Tax and ID document numbers for LL's own app only (user JWT, never the service key, so Claude never sees them).
// Labelled lead fields are taken as they are; numbers found in the dnevnik are only suggestions LL confirms in the form.
const TAX_NAME = /tax|davč|davc/i, DOC_NAME = /personaldocument|documentnumber|osebn|dokument/i, NOT_DOC = /expir|veljav|type|vrsta|tip/i;
const PLACEHOLDER = /v leadu|dnevnik|pošljem naknadno/i;
// Slovenian tax number check digit: weights 8..2 on the first 7 digits, mod 11
const taxOk = (n: string) => { if (!/^[1-9]\d{7}$/.test(n)) return false; let sum = 0; for (let i = 0; i < 7; i++) sum += +n[i] * (8 - i); const c = 11 - (sum % 11); return c !== 11 && (c === 10 ? 0 : c) === +n[7]; };
async function secretsFor(row: any) {
  const id = row.lead_id;
  const out: { tax: string; doc: string; taxFrom: string; docFrom: string; taxOptions: string[]; docOptions: string[] } = { tax: "", doc: "", taxFrom: "", docFrom: "", taxOptions: [], docOptions: [] };
  if (!/^[0-9a-f-]{36}$/.test(id || "")) return out;
  const r = await get(`/leads/view/${id}`);
  let notes = "";
  if (!r.error) {
    const { document } = parseHTML(r.text!);
    for (const e of [...document.querySelectorAll("input,textarea")] as any[]) {
      const name = e.getAttribute("name") || "";
      if (!/^Input\./.test(name)) continue;
      const lid = e.getAttribute("id");
      const label = lid ? (document.querySelector(`label[for="${lid}"]`)?.textContent || "").trim() : "";
      const v = String(e.tagName === "TEXTAREA" ? e.textContent || "" : e.getAttribute("value") || "").trim();
      if (/Notes/i.test(name)) { notes += "\n" + v; continue; }
      if (!v || PLACEHOLDER.test(v)) continue;
      const both = name + " " + label;
      if (!out.tax && TAX_NAME.test(both)) { out.tax = v; out.taxFrom = "lead"; }
      else if (!out.doc && DOC_NAME.test(both) && !NOT_DOC.test(both)) { out.doc = v; out.docFrom = "lead"; }
    }
  }
  if (!out.tax || !out.doc) {
    const tl: any = await timeline([id]);
    const text = ((tl.timelines?.[id] || []) as any[]).map((i) => String(i.notes || "")).join("\n") + notes;
    const taxes = new Set<string>(), docs = new Set<string>();
    // labelled in the note: "davčna: 12345678", "osebna 123456789"
    for (const m of text.matchAll(/(?:davč\w*|davc\w*|\bDŠ|\bDS)[^0-9A-Za-z]{0,12}(?:SI)?\s?(\d{8})\b/gi)) taxes.add(m[1]);
    for (const m of text.matchAll(/(?:osebn\w*|\bOI\b|potn\w*|dokument\w*)[^0-9A-Za-z]{0,12}([A-Z]{0,2}\s?\d{6,9})\b/gi)) docs.add(m[1].replace(/\s/g, "").toUpperCase());
    const labelled = { tax: [...taxes], doc: [...docs] };
    // numbers that are already something else: phone, numbers to port, receipt / customer no. ("Already have" and the sale)
    const known = new Set<string>();
    for (const x of [...(row.have || []), JSON.stringify(row.sale || {}), row.phone || ""]) for (const m of String(x).matchAll(/\d[\d ]{5,}\d/g)) known.add(m[0].replace(/\s/g, ""));
    // a number glued to letters or a dash (CLB-S1-10045678) or part of a date is never a candidate
    const free = (re: RegExp) => [...text.matchAll(re)].map((m) => m[1]).filter((n) => !known.has(n));
    const tax8 = free(/(?<![\w.\/-])(\d{8})(?![\w.\/-])/g);
    // LL 24.12: Št. kupca always starts with 100, so an unlabelled 100… number is never filled in as tax (only a chip when nothing else is left)
    const not100 = tax8.filter((n) => !n.startsWith("100"));
    if (!labelled.tax.length) { const ok = not100.filter(taxOk); (ok.length === 1 ? ok : not100.length ? not100 : tax8).forEach((n) => taxes.add(n)); }
    // ID (LL 24.12): starts with 00 or IE / ie, 9 characters (00 + 7 digits, IE + 7 digits; IE + 9 digits also taken)
    if (!labelled.doc.length) for (const m of text.matchAll(/(?<![\w.\/-])(00\d{7}|IE\s?\d{7}(?:\d{2})?)(?![\w.\/-])/gi)) { const n = m[1].replace(/\s/g, "").toUpperCase(); if (!known.has(n)) docs.add(n); }
    for (const t of taxes) docs.delete(t);
    // LL 24.12: the format is enough. One 8-digit number left = filled in; with several the check digit decides, else chips LL taps
    if (!out.tax) { out.taxOptions = [...taxes].slice(0, 5); if (labelled.tax.length === 1) { out.tax = labelled.tax[0]; out.taxFrom = "dnevnik"; } else if (out.taxOptions.length === 1 && not100.length) { out.tax = out.taxOptions[0]; out.taxFrom = "dnevnik_guess"; } }
    if (!out.doc) { out.docOptions = [...docs].slice(0, 5); if (labelled.doc.length === 1) { out.doc = labelled.doc[0]; out.docFrom = "dnevnik"; } else if (out.docOptions.length === 1) { out.doc = out.docOptions[0]; out.docFrom = "dnevnik_guess"; } }
  }
  return out;
}

// ---------- writes ----------
async function rowFor(rowId: string, allowed: string[] | null) {
  const { data } = await sb.from("work_leads").select("*").eq("id", rowId).maybeSingle();
  if (!data) return null;
  if (allowed && !allowed.includes(data.profile_id)) return null;
  return data;
}

async function declined(row: any) {
  const id = row.lead_id;
  const tl = await timeline([id]);
  if ((tl as any).error) return tl;
  const items = ((tl as any).timelines[id] || []) as any[];
  const top = items[0];
  if (top && (top.status === "Ne želi" || (top.status === "Prodano" && !/luka\.a1/i.test(top.by || "")))) {
    await sb.from("work_leads").update({ status: "declined", declined_logged_at: new Date().toISOString() }).eq("id", row.id);
    return { ok: true, skipped: top.status };
  }
  const page = await get(`/leads/view/${id}`);
  if (page.error) return { error: page.error };
  const tok = tokenOf(page.text!.slice(page.text!.indexOf('id="logForm"'))) || tokenOf(page.text!);
  const body = new URLSearchParams({ LeadId: id, MessageChoices: "", FamilyActions: "", LogStatusId: "4", NextCallDateTime: "", SnjShownCallAt: "", SoldFixCount: "", SoldMobCount: "", LogNotes: "Ne želi (Luka)", __RequestVerificationToken: tok });
  const r = await post(`/leads/view/${id}?handler=AddLog`, body, { "Content-Type": "application/x-www-form-urlencoded" });
  if ("error" in r) return r;
  const tl2 = await timeline([id]);
  const now = ((tl2 as any).timelines?.[id] || [])[0];
  if (!now || now.status !== "Ne želi") return { error: `status_not_saved (http ${r.status})` };
  await sb.from("work_leads").update({ status: "declined", declined_logged_at: new Date().toISOString() }).eq("id", row.id);
  return { ok: true };
}

const ADDONS: Record<string, string> = { balkan: "a1-addon-balkan-00004", hbo: "a1-addon-hbo-00000003", netflix: "a1-addon-netflix-00002", timeshift: "a1-addon-timeshift-001", voyo: "a1-addon-voyo-000000005", arena: "fa-a1-arena-prem", filmbox: "fa-a1-filmbox-001", pickbox: "fa-a1-pickbox-001", pink: "fa-a1-pink-0001", skyshow: "fa-a1-skyshow-001" };
const OPS: Record<string, string> = { telemach: "Telemach", telekom: "Telekom Slovenije", "telekom slovenije": "Telekom Slovenije", t2: "T2", "t-2": "T2", a1: "A1", bob: "BOB", hot: "HOT" };
const dmy = (v?: string) => { if (!v) return ""; const m = v.match(/(\d{1,2})\s*[.\/]\s*(\d{1,2})\s*[.\/]\s*(\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ""; };

// Structured sale data from work_leads.sale (Claude fills it), topped up from boxes LL filled in the app.
function saleData(row: any) {
  const s: any = JSON.parse(JSON.stringify(row.sale || {}));
  const f = row.filled || {};
  const pick = (re: RegExp) => { for (const [k, v] of Object.entries(f)) if (re.test(k) && String(v).trim()) return String(v).trim(); return ""; };
  s.email ||= pick(/e-?po[sš]ta|email/i);
  s.phone ||= pick(/^telefon/i);
  s.dob = dmy(s.dob) || dmy(pick(/rojstv/i));
  const exp = s.doc_expiry || pick(/veljavnost/i);
  s.doc_expiry = /trajn/i.test(exp || "") ? "trajno" : dmy(exp);
  const miss: string[] = [];
  const need = (v: unknown, label: string) => { if (v === undefined || v === null || String(v).trim() === "") miss.push(label); };
  need(s.first, "Ime"); need(s.last, "Priimek"); need(s.phone, "Telefon");
  if (!s.email && !s.no_email) miss.push("E-pošta");
  need(s.dob, "Datum rojstva"); need(s.doc_expiry, "Veljavnost dokumenta");
  need(s.address, "Naslov"); need(s.house, "Hišna številka"); need(s.postal, "Poštna številka"); need(s.city, "Kraj");
  if (!["mob", "fix", "oboje"].includes(s.mode)) miss.push("Vrsta prodaje (mobilno / internet+TV)");
  if (s.mode === "fix" || s.mode === "oboje") { need(s.fix?.package, "Paket TV"); need(s.fix?.conn, "Priključek"); need(s.fix?.contract_id, "Številka računa za internet / TV"); need(s.fix?.username, "Št. kupca / uporabniško ime / št. pogodbe"); }
  if (s.mode === "mob" || s.mode === "oboje") { need(s.mob?.package, "Mobilni paket"); if (!(s.mob?.numbers?.length || s.mob?.count)) miss.push("Število / številke mobilnih"); for (const n of s.mob?.numbers || []) if (!n.new && n.number) need(n.operator, `Trenutni operater za ${n.number}`); }
  return { s, miss };
}

function formPairs(html: string, action: string) {
  const { document } = parseHTML(html);
  const form = [...document.querySelectorAll("form")].find((f: any) => (f.getAttribute("action") || "").includes(action)) as any;
  if (!form) return null;
  const els = [...form.querySelectorAll("input,select,textarea")] as any[];
  return els.filter((e) => e.getAttribute("name")).map((e) => {
    const type = (e.getAttribute("type") || e.tagName).toLowerCase();
    let value = e.getAttribute("value") ?? "";
    if (e.tagName === "SELECT") { const o = e.querySelector("option[selected]") || e.querySelector("option"); value = o ? (o.getAttribute("value") ?? o.textContent) : ""; }
    if (e.tagName === "TEXTAREA") value = e.textContent || "";
    return { name: e.getAttribute("name"), type, value, checked: e.hasAttribute("checked") };
  });
}

// The site can list the numbers in another order than they were entered. Put its rows in our order (matched by phone number),
// so an operator, receipt number or anything typed there by hand stays with its own number.
function alignNumbers(pairs: any[], numbers: any[]) {
  const RE = /^Input\.PhoneNumberEntries\[(\d+)\]/, d = (x: unknown) => String(x || "").replace(/\D/g, "").replace(/^(00)?386/, "0");
  const rows = [...new Set(pairs.map((p) => p.name.match(RE)?.[1]).filter(Boolean))].map(Number);
  if (!numbers.length || !rows.length) return;
  const phone = (i: number) => d(pairs.find((p) => p.name === `Input.PhoneNumberEntries[${i}].PhoneNumber`)?.value);
  const free = new Set(rows), from: (number | undefined)[] = numbers.map((n) => { const i = n.new || !n.number ? undefined : rows.find((r) => free.has(r) && phone(r) === d(n.number)); if (i !== undefined) free.delete(i); return i; });
  // rows left over: a new number takes one that isn't being ported, then the rest in order; what belonged to another number is cleared
  const ported = (i: number) => pairs.some((p) => p.name === `Input.PhoneNumberEntries[${i}].IsTransferring` && p.type === "checkbox" && p.checked);
  const wipe = new Set<number>();
  numbers.forEach((n, k) => { if (from[k] !== undefined || !free.size) return; const l = [...free], i = l.find((r) => n.new ? !ported(r) : !phone(r)) ?? l[0]; free.delete(i); from[k] = i; if (n.new ? ported(i) : phone(i)) wipe.add(i); });
  const to = new Map<number, number>(); from.forEach((i, k) => { if (i !== undefined) to.set(i, k); });
  let next = numbers.length; for (const i of free) to.set(i, next++);
  for (const p of pairs) {
    const m = p.name.match(RE); if (!m) continue;
    if (wipe.has(+m[1]) && /\.(PhoneNumber|Transfer\w+|ContractIdString)$/.test(p.name)) p.value = "";
    p.name = p.name.replace(RE, `Input.PhoneNumberEntries[${to.get(+m[1])}]`);
  }
}

async function create(row: any, s: any): Promise<{ soldId?: string; error?: string; detail?: string }> {
  const home = await get("/");
  if (home.error) return { error: home.error };
  const h = home.text!;
  let fixOptionTierId: string | null = null, mobileOptionId: string | null = null;
  if (s.mode !== "mob" && s.fix?.package && s.fix?.conn) {
    let name = String(s.fix.package).trim();
    if (s.fix.conn === "5G_A1" && !/^Ultra/i.test(name)) name = "Ultra " + name;
    const re = /<[^>]*data-tier="([^"]+)"[^>]*>/g; let m;
    while ((m = re.exec(h))) {
      const tag = m[0];
      if ((tag.match(/data-name="([^"]*)"/)?.[1] || "").toLowerCase() === name.toLowerCase() && (tag.match(/data-first-code="([^"]*)"/)?.[1] || "").startsWith(s.fix.conn)) { fixOptionTierId = m[1]; break; }
    }
    if (!fixOptionTierId) return { error: "unknown_package", detail: `${name} / ${s.fix.conn}` };
  }
  if (s.mode !== "fix" && s.mob?.package) {
    const blk = h.match(new RegExp(`data-group-id="${String(s.mob.package).trim().replace(/^maxi/i, "Maksi")}"[^>]*>[\\s\\S]*?class="mob-option-data"[^>]*data-id="([^"]+)"`));
    mobileOptionId = blk?.[1] || null;
    if (!mobileOptionId) return { error: "unknown_mobile_package", detail: s.mob.package };
  }
  const count = s.mode === "fix" ? 0 : (s.mob?.numbers?.length || Number(s.mob?.count) || 1);
  const payload = { firstName: s.first, lastName: s.last, email: s.email || "", phoneNumber: s.phone, fixOptionTierId, tvCount: s.mode === "mob" ? 0 : Number(s.fix?.tv ?? 1), smartTvCount: s.mode === "mob" ? 0 : Number(s.fix?.smart_tv ?? 0), selectedFixAddonIds: [], mobileOptionId, phoneNumberCount: count, serviceMode: s.mode, leadId: /^[0-9a-f-]{36}$/.test(row.lead_id || "") ? row.lead_id : null };
  const c = await post("/Calculators/KalkTvNetMob?handler=CreateSold", JSON.stringify(payload), { "Content-Type": "application/json", RequestVerificationToken: tokenOf(h) });
  if ("error" in c) return c;
  let soldId = "";
  try { soldId = JSON.parse(c.text).soldId; } catch { /* */ }
  if (!soldId) return { error: "create_failed", detail: `http ${c.status}: ${c.text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300)}` };
  await sb.from("work_leads").update({ sold_id: soldId }).eq("id", row.id);
  return { soldId };
}

async function prepare(row: any, tax: string, doc: string) {
  const { s, miss } = saleData(row);
  // LL 23.12: enter the sale even when data is missing; only these block it
  const hard = miss.filter((m) => ["Ime", "Priimek", "Telefon"].includes(m) || m.startsWith("Vrsta prodaje"));
  if (hard.length) return { error: "missing", missing: hard };
  if (row.sent_at) return { error: "already_sent", url: `${BASE}/Sold/View?id=${row.sold_id}` };
  let soldId = row.sold_id as string | null;
  if (!soldId) { const c = await create(row, s); if (c.error) return c; soldId = c.soldId!; }
  const url = `${BASE}/Sold/View?id=${soldId}`;
  const v1 = await get(`/Sold/View?id=${soldId}`);
  if (v1.error) return { error: v1.error, url };
  const fin = /Agent Vnesel:/.test(v1.text!) ? { status: "already" } : await post(`/Sold/View?handler=Finish&id=${soldId}`, "", { RequestVerificationToken: tokenOf(v1.text!) });
  const v2 = await get(`/Sold/View?id=${soldId}`);
  if (v2.error) return { error: v2.error, url };
  const pairs = formPairs(v2.text!, "handler=Save");
  if (!pairs) return { error: "no_form", url };
  alignNumbers(pairs, s.mob?.numbers || []);
  const set: Record<string, string> = {};
  const put = (k: string, v: unknown) => { if (v !== undefined && v !== null && String(v).trim() !== "") set[k] = String(v).trim(); };
  put("Input.FirstName", s.first); put("Input.LastName", s.last); put("Input.PhoneNumber", s.phone); put("Input.Email", s.email);
  put("Input.DateOfBirth", s.dob); if (s.doc_expiry !== "trajno") put("Input.DateOfDocumentExpiry", s.doc_expiry);
  put("Input.Address", s.address); put("Input.HouseNumber", s.house); put("Input.PostalCode", s.postal); put("Input.City", s.city);
  if (PLACEHOLDER.test(tax)) tax = "";
  if (PLACEHOLDER.test(doc)) doc = "";
  if (tax) set["Input.TaxNumber"] = tax;
  if (doc) set["Input.PersonalDocumentNumber"] = doc;
  const checks: Record<string, boolean> = { "Input.CustomerHasNoEmail": !s.email && !!s.no_email, "Input.DocumentExpiryIsPermanent": s.doc_expiry === "trajno" };
  const addonIds = new Set<string>();
  if (s.mode !== "mob" && s.fix) {
    set["Input.TvCount"] = String(s.fix.tv ?? 1); set["Input.SmartTvCount"] = String(s.fix.smart_tv ?? 0);
    if (s.fix.contract_id) set["Input.FixContractIdString"] = s.fix.contract_id;
    if (s.fix.username) set["Input.CustomerUsername"] = s.fix.username;
    addonIds.add(ADDONS.voyo);
    for (const a of s.fix.addons || []) addonIds.add(ADDONS[String(a).toLowerCase()] || a);
  }
  (s.mob?.numbers || []).forEach((n: any, i: number) => {
    const p = `Input.PhoneNumberEntries[${i}].`;
    if (n.number) set[p + "PhoneNumber"] = String(n.number).replace(/\s/g, "");
    const port = !n.new && !!n.number;
    checks[p + "IsTransferring"] = port;
    if (port && n.operator) set[p + "TransferOperatorName"] = OPS[String(n.operator).toLowerCase()] || n.operator;
    if (port && n.receipt) set[p + "TransferAccountNumber"] = n.receipt;
  });
  // packages and numbers typed in later go into the same sale: match the options on the sale page
  const notOnSite: string[] = [];
  const { document: d2 } = parseHTML(v2.text!);
  const optVal = (sel: string, test: (t: string) => boolean) => ([...d2.querySelectorAll(`${sel} option`)] as any[]).filter((o) => o.getAttribute("value") && test((o.textContent || "").replace(/\s+/g, " ").trim())).map((o) => o.getAttribute("value") as string);
  const now = (n: string) => pairs.find((p) => p.name === n)?.value || "";
  if (s.mode !== "mob" && s.fix?.package && s.fix?.conn) {
    let name = String(s.fix.package).trim();
    if (s.fix.conn === "5G_A1" && !/^Ultra/i.test(name)) name = "Ultra " + name;
    const v = optVal('select[name="Input.FixOptionTierId"]', (t) => t.startsWith(s.fix.conn) && t.slice(t.indexOf(" - ") + 3).replace(/\s*\([^)]*\)\s*$/, "").toLowerCase() === name.toLowerCase());
    if (v.length) set["Input.FixOptionTierId"] = v.includes(now("Input.FixOptionTierId")) ? now("Input.FixOptionTierId") : v[0]; else notOnSite.push(`Paket TV (ni na strani: ${name} / ${s.fix.conn})`);
  }
  if (s.mode !== "fix" && s.mob) {
    const n = s.mob.numbers?.length || 0;
    if (n) {
      set["Input.PhoneNumberCount"] = String(n);
      for (let i = pairs.length - 1; i >= 0; i--) { const m = pairs[i].name.match(/^Input\.PhoneNumberEntries\[(\d+)\]/); if (m && +m[1] >= n) pairs.splice(i, 1); }
      for (let i = 0; i < n; i++) {
        if (pairs.some((p) => p.name === `Input.PhoneNumberEntries[${i}].PhoneNumber`)) continue;
        for (const k of ["PhoneNumber", "MobileOptionId", "TransferOperatorName", "TransferAccountNumber"]) pairs.push({ name: `Input.PhoneNumberEntries[${i}].${k}`, type: "text", value: "", checked: false });
        pairs.push({ name: `Input.PhoneNumberEntries[${i}].IsTransferring`, type: "checkbox", value: "true", checked: false });
      }
    }
    if (s.mob.package) {
      const g = String(s.mob.package).trim().toLowerCase().replace(/^maxi/, "maksi"), old = now("Input.MobileOptionId");
      const v = optVal("#defaultMobileOptionId", (t) => t.toLowerCase().startsWith(g + " "));
      if (!v.length) notOnSite.push(`Mobilni paket (ni na strani: ${s.mob.package})`);
      else {
        const pick = v.includes(old) ? old : v[0];
        set["Input.MobileOptionId"] = pick;
        for (const p of pairs) if (/^Input\.PhoneNumberEntries\[\d+\]\.MobileOptionId$/.test(p.name) && (!p.value || p.value === old)) set[p.name] = pick;
      }
    }
  }
  // LL 24.12: a missing value stays empty on the site (no filler text); values already on the site stay, old "pošljem naknadno" is cleared.
  const LATER = "pošljem naknadno";
  const holes: [string, string][] = [["Input.Address", "Naslov"], ["Input.HouseNumber", "Hišna številka"], ["Input.City", "Kraj"], ["Input.PostalCode", "Poštna številka"],
    ["Input.TaxNumber", "Davčna številka"], ["Input.PersonalDocumentNumber", "Številka osebnega dokumenta"]];
  if (!s.no_email) holes.push(["Input.Email", "E-pošta"]);
  (s.mob?.numbers || []).forEach((n: any, i: number) => { if (!n.new && n.number) holes.push([`Input.PhoneNumberEntries[${i}].TransferAccountNumber`, `Št. računa za prenos ${n.number}`]); });
  const build = () => {
    const body = new URLSearchParams();
    for (const p of pairs) {
      if (p.type === "checkbox") {
        const on = p.name === "Input.SelectedFixAddonIds" ? (p.checked || addonIds.has(p.value)) : (p.name in checks ? checks[p.name] : p.checked);
        if (on) body.append(p.name, p.value || "true");
      } else body.append(p.name, p.name in set ? set[p.name] : (p.value === LATER ? "" : p.value));
    }
    return body;
  };
  const sv = await post(`/Sold/View?id=${soldId}&handler=Save`, build(), { "Content-Type": "application/x-www-form-urlencoded" });
  if ("error" in sv) return { ...sv, url };
  const v3 = await get(`/Sold/View?id=${soldId}`);
  const p3 = v3.text ? formPairs(v3.text, "handler=Save") || [] : [];
  alignNumbers(p3, s.mob?.numbers || []);
  const val = (n: string) => p3.find((p) => p.name === n)?.value || "";
  const real = (n: string) => { const x = val(n); return x && x !== LATER ? x : ""; };
  const confirmed = () => val("Input.LastName") === s.last && (!s.address || val("Input.Address") === s.address) && (!s.postal || val("Input.PostalCode") === String(s.postal)) && /Agent Vnesel:/.test(v3?.text || "")
    && !p3.some((p) => p.value === LATER)
    && ["Input.FixOptionTierId", "Input.MobileOptionId", "Input.PhoneNumberCount"].every((n) => !(n in set) || val(n) === set[n])
    && (!tax || val("Input.TaxNumber") === tax) && (!doc || val("Input.PersonalDocumentNumber") === doc);
  if (!confirmed()) return { error: `save_not_confirmed (save http ${sv.status}, finish http ${(fin as any).status})`, url };
  await sb.from("work_leads").update({ prepared_at: new Date().toISOString(), prep_at: row.prep_at || new Date().toISOString() }).eq("id", row.id);
  const emptyPkg = [...(s.mode !== "mob" && !val("Input.FixOptionTierId") ? ["Paket TV / priključek"] : []), ...(s.mode !== "fix" && !val("Input.MobileOptionId") ? ["Mobilni paket"] : [])];
  const empty = holes.filter(([n]) => p3.some((p) => p.name === n) && !real(n)).map(([, l]) => l).filter((l) => !/Davčna|osebnega/.test(l));
  return { ok: true, url, soldId, missing: [...new Set([...miss, ...notOnSite, ...emptyPkg, ...empty])], hasTax: !!real("Input.TaxNumber"), hasDoc: !!real("Input.PersonalDocumentNumber") };
}

// "Pošlji na email" on the sale. Only when switched on (app_secrets sales_send_enabled = yes), never twice.
async function send(row: any, soldId: string) {
  const url = `${BASE}/Sold/View?id=${soldId}`;
  if ((await secret("sales_send_enabled")) !== "yes") return { ok: true, url, sent: false, reason: "send_off" };
  const { data: claimed } = await sb.from("work_leads").update({ sent_at: new Date().toISOString() }).eq("id", row.id).is("sent_at", null).select("id");
  if (!claimed?.length) return { error: "already_sent", url };
  const v = await get(`/Sold/View?id=${soldId}`);
  let ok = false, why = v.error || "";
  if (!v.error) {
    const r = await post(`/Sold/View?handler=SendEmail&id=${soldId}`, "", { RequestVerificationToken: tokenOf(v.text!) });
    if (!("error" in r)) { try { const j = JSON.parse(r.text); ok = !!j.success; why = j.error || j.message || ""; } catch { why = `http ${r.status}`; } }
    else why = r.error;
  }
  if (!ok) { await sb.from("work_leads").update({ sent_at: null }).eq("id", row.id); return { error: "send_failed", detail: why, url }; }
  return { ok: true, url, sent: true };
}

async function submit(row: any, tax: string, doc: string) {
  const p: any = await prepare(row, tax, doc);
  if (!p.ok) return p;
  const miss = [...(p.missing || []), ...(p.hasTax ? [] : ["Davčna številka"]), ...(p.hasDoc ? [] : ["Številka osebnega dokumenta"])];
  // entered and saved, but never sent while anything is missing
  if (miss.length) return { ok: true, url: p.url, sent: false, partial: true, missing: miss };
  return await send(row, p.soldId);
}

async function caller(req: Request): Promise<{ service: boolean; allowed: string[] } | null> {
  const key = await secret("delo_key");
  if (key && req.headers.get("x-delo-key") === key) return { service: true, allowed: [] };
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
  if (!jwt) return null;
  const { data } = await sb.auth.getUser(jwt);
  const uid = data?.user?.id;
  if (!uid) return null;
  const { data: owned } = await sb.from("profiles").select("id").eq("work_owner", uid);
  return { service: false, allowed: [uid, ...(owned || []).map((p: any) => p.id)] };
}

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-delo-key", "Access-Control-Allow-Methods": "POST, OPTIONS" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const who = await caller(req);
  if (!who) return new Response("forbidden", { status: 403, headers: CORS });
  let body: any = {};
  try { body = await req.json(); } catch { /* empty */ }
  let result: unknown;
  if (body.action === "secrets") {
    if (who.service) return new Response("forbidden", { status: 403, headers: CORS });
    const row = await rowFor(String(body.row_id || ""), who.allowed);
    result = row ? await secretsFor(row) : { error: "no_row" };
    return new Response(JSON.stringify(result), { headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
  if (["declined", "prepare", "submit"].includes(body.action)) {
    const row = await rowFor(String(body.row_id || ""), who.service ? null : who.allowed);
    if (!row) result = { error: "no_row" };
    else if (body.action === "declined") result = await declined(row);
    else if (body.action === "submit") result = await submit(row, String(body.tax || "").trim(), String(body.doc || "").trim());
    else result = await prepare(row, String(body.tax || "").trim(), String(body.doc || "").trim());
    return new Response(JSON.stringify(result), { headers: { ...CORS, "Content-Type": "application/json" } });
  }
  if (!who.service) return new Response("forbidden", { status: 403, headers: CORS });
  if (body.action === "calendar") result = await calendar(Math.min(Number(body.weeks) || 2, 4));
  else if (body.action === "timeline") result = await timeline(body.ids || []);
  else if (body.action === "probe") {
    const r = await fetch(`${BASE}/Identity/Account/Login`, { redirect: "manual", headers: { "User-Agent": UA } });
    const t = await r.text();
    result = { status: r.status, location: r.headers.get("location"), server: r.headers.get("server"), title: t.match(/<title>([^<]*)/)?.[1], len: t.length, hasToken: t.includes("__RequestVerificationToken"), head: t.slice(0, 300) };
  }
  else if (body.action === "lead") result = await leadFields(body.ids || []);
  else if (body.action === "inspect" && /^[0-9a-f-]{36}$/.test(body.soldId || "")) {
    // read-only look at a sale page; never returns tax / document numbers
    const v = await get(`/Sold/View?id=${body.soldId}`);
    if (v.error) result = v;
    else {
      const { document } = parseHTML(v.text!);
      const forms = [...document.querySelectorAll("form")].map((f: any) => ({ action: f.getAttribute("action"), method: f.getAttribute("method"), id: f.getAttribute("id") }));
      const buttons = [...document.querySelectorAll("button, a.btn, input[type=submit]")].map((b: any) => ({ text: (b.textContent || b.getAttribute("value") || "").trim().slice(0, 60), formaction: b.getAttribute("formaction"), href: b.getAttribute("href"), onclick: (b.getAttribute("onclick") || "").slice(0, 120), dataurl: b.getAttribute("data-url"), id: b.getAttribute("id") }));
      const scripts = [...v.text!.matchAll(/handler=([A-Za-z]+)/g)].map((m) => m[1]);
      const pairs = (formPairs(v.text!, "handler=Save") || []).filter((p) => !/TaxNumber|PersonalDocument/i.test(p.name)).filter((p) => p.type !== "checkbox" || p.checked).map((p) => `${p.name}=${p.type === "hidden" && p.name.includes("Token") ? "…" : p.value}`);
      const around = (re: RegExp) => [...v.text!.matchAll(re)].slice(0, 4).map((m) => v.text!.slice(Math.max(0, m.index! - 700), m.index! + 900).replace(/__RequestVerificationToken[^>]*>/g, "TOKEN>"));
      result = body.snip ? { snip: around(new RegExp(body.snip, "g")) } : { forms, buttons, handlers: [...new Set(scripts)], pairs, agentVnesel: /Agent Vnesel:/.test(v.text!), sensitiveFields: (formPairs(v.text!, "handler=Save") || []).filter((p) => /Tax|Document|Davc|Osebn/i.test(p.name)).map((p) => `${p.name} (${p.type}, ${p.value ? "filled" : "empty"})`) };
    }
  }
  else if (body.action === "ping") { const l = await login(); result = l.error ? { error: l.error } : { ok: true }; }
  else result = { error: "unknown_action" };
  return new Response(JSON.stringify(result), { headers: { ...CORS, "Content-Type": "application/json" } });
});
