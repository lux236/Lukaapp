// Real-money bot on Gate.io (spot, USDT pairs). Called every 15 minutes by pg_cron (bot_live_cron.sql) and by the app
// right after the off switch. Rules are the same bot_coins/bot_lines as the paper bot.
//  mode "off":  cancels every open bot order on Gate, then does nothing.
//  mode "dry":  reads the Gate account (proves the key works) and saves the orders it WOULD place now as bot_live.plan.
//  mode "live": - checks open orders; marks fills, sends a notification
//               - a line that was moved/changed: its open order is cancelled and placed again at the new price
//               - chain: the highest line with a buy amount that has no filled live order gets ONE open GTC limit buy
//               - DCA (bot_zones: the zone the price is in): on the 23rd (Europe/Ljubljana) or the first run after it that month, one market buy (amount in USDT)
//               - never spends more than cap_usd in total (filled + open orders)
// Key: Edge Function secrets GATE_API_KEY / GATE_API_SECRET (spot trade only, no withdrawal); testnet: GATE_TEST_KEY / GATE_TEST_SECRET. Never stored in the DB.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// GATE_BASE = https://api-testnet.gateapi.io for Gate's testnet (pretend money); unset = the real exchange.
// On testnet it uses the testnet key (GATE_TEST_KEY / GATE_TEST_SECRET), never the real one.
const BASE = (Deno.env.get("GATE_BASE") || "https://api.gateio.ws").replace(/\/+$/, "").replace(/\/api\/v4$/, ""), PREFIX = "/api/v4";
const TESTNET = BASE.includes("testnet");
const KEY = Deno.env.get(TESTNET ? "GATE_TEST_KEY" : "GATE_API_KEY") || "", SECRET = Deno.env.get(TESTNET ? "GATE_TEST_SECRET" : "GATE_API_SECRET") || "";
const TZ = "Europe/Ljubljana", DCA_DAY = 23;
const n = (v: unknown) => Number(v) || 0;
// monthly DCA at this price: the zone (bot_zones) the price is in, lo <= price < hi (null = open); the biggest if they overlap
const dcaAt = (zs: any[], price: number) => Math.max(0, ...zs.filter((z) => (z.lo == null || price >= n(z.lo)) && (z.hi == null || price < n(z.hi))).map((z) => n(z.amount)));
const fmt = (v: number) => "$" + (v >= 1000 ? Math.round(v).toLocaleString("en-US") : v >= 1 ? v.toFixed(2) : v.toPrecision(4));
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

// Gate APIv4 signing: HMAC-SHA512(secret, METHOD\n/api/v4/path\nquery\nsha512hex(body)\ntimestamp)
async function gate(method: string, path: string, query = "", body?: unknown) {
  const b = body === undefined ? "" : JSON.stringify(body), ts = Math.floor(Date.now() / 1000).toString();
  const headers: Record<string, string> = { Accept: "application/json", "Content-Type": "application/json" };
  if (KEY) {
    const payload = hex(await crypto.subtle.digest("SHA-512", enc.encode(b)));
    const k = await crypto.subtle.importKey("raw", enc.encode(SECRET), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
    const sign = hex(await crypto.subtle.sign("HMAC", k, enc.encode([method, PREFIX + path, query, payload, ts].join("\n"))));
    Object.assign(headers, { KEY, Timestamp: ts, SIGN: sign });
  }
  const r = await fetch(BASE + PREFIX + path + (query ? "?" + query : ""), { method, headers, body: b || undefined });
  const txt = await r.text(); let j: any = null; try { j = JSON.parse(txt); } catch { /* */ }
  if (!r.ok) throw new Error(`Gate ${method} ${path} ${r.status}: ${j?.label || ""} ${j?.message || txt.slice(0, 200)}`.trim());
  return j;
}
const pub = async (path: string, query = "") => { const r = await fetch(BASE + PREFIX + path + (query ? "?" + query : ""), { headers: { Accept: "application/json" } }); if (!r.ok) throw new Error(`Gate ${path} ${r.status}`); return r.json(); };

// round down to the pair's decimals
const down = (v: number, d: number) => Math.floor(v * 10 ** d + 1e-9) / 10 ** d;

async function push(profile: string, lang: string | undefined, title: string, body: string) {
  if (TESTNET) title = title.replace("(real)", "(testnet)").replace("(pravi)", "(testnet)");
  const { data: keys } = await sb.from("app_secrets").select("name,value").in("name", ["vapid_public", "vapid_private"]);
  const k = Object.fromEntries((keys || []).map((r) => [r.name, r.value])); if (!k.vapid_public || !k.vapid_private) return;
  webpush.setVapidDetails("https://lux236.github.io/Lukaapp/", k.vapid_public, k.vapid_private);
  const { data: subs } = await sb.from("push_subscriptions").select("*").eq("profile_id", profile);
  for (const s of subs || []) {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body, tag: `botlive-${Date.now()}` }), { TTL: 3600 }); }
    catch (e: any) { console.error("push", e?.statusCode || e?.message); }
  }
}

async function run(st: any) {
  const pid = st.profile_id, now = new Date().toISOString();
  const save = (f: Record<string, unknown>) => sb.from("bot_live").update({ ran_at: new Date().toISOString(), ...f }).eq("profile_id", pid);
  if (!KEY || !SECRET) return save({ ok: false, note: TESTNET ? "No testnet key yet (GATE_TEST_KEY / GATE_TEST_SECRET)." : "No Gate key yet (GATE_API_KEY / GATE_API_SECRET)." });
  const { data: prof } = await sb.from("profiles").select("lang").eq("id", pid).single();
  const sl = prof?.lang === "sl", T = (en: string, si: string) => (sl ? si : en);
  const note = (t: string) => notes.push(t), notes: string[] = [];
  const upd = (id: string, f: Record<string, unknown>) => sb.from("bot_live_orders").update({ ...f, updated_at: new Date().toISOString() }).eq("id", id);

  const { data: orders } = await sb.from("bot_live_orders").select("*").eq("profile_id", pid);
  const open = (orders || []).filter((o) => o.status === "open");

  // 1. sync open orders with Gate (fills, cancels made on Gate by hand)
  for (const o of open) {
    try {
      const g = await gate("GET", `/spot/orders/${o.gate_id}`, `currency_pair=${o.pair}`);
      if (g.status === "closed" || g.status === "cancelled") {
        const fq = n(g.filled_amount) || (n(g.amount) - n(g.left)), fu = n(g.filled_total), filled = g.finish_as === "filled" || (g.status === "closed" && fq > 0);
        Object.assign(o, { status: filled ? "filled" : "cancelled", filled_qty: fq, filled_usd: fu, avg_price: n(g.avg_deal_price) || (fq ? fu / fq : null) });
        await upd(o.id, { status: o.status, filled_qty: fq, filled_usd: fu, avg_price: o.avg_price, note: filled ? null : T("Cancelled on Gate", "Preklicano na Gate") });
        if (filled) await push(pid, prof?.lang, T("Bot (real): limit buy filled", "Bot (pravi): limitni nakup izveden"), `${o.pair.replace("_USDT", "")}: ${fmt(fu)} @ ${fmt(o.avg_price)}`);
      }
    } catch (e) { note(String((e as Error).message)); }
  }

  // 2. off: cancel every open bot order, stop
  if (st.mode === "off") {
    let k = 0;
    for (const o of open.filter((o) => o.status === "open")) {
      try { await gate("DELETE", `/spot/orders/${o.gate_id}`, `currency_pair=${o.pair}`); await upd(o.id, { status: "cancelled", note: T("Bot turned off", "Bot izklopljen") }); k++; }
      catch (e) { note(String((e as Error).message)); }
    }
    return save({ ok: !notes.length, note: notes.join(" | ") || (k ? T(`Off. Cancelled ${k} open bot order(s) on Gate.`, `Izklopljen. Preklicanih ${k} odprtih naročil na Gate.`) : T("Off. No open bot orders.", "Izklopljen. Ni odprtih naročil bota.")), plan: null });
  }

  // account: USDT available (also proves the key works)
  let usdt = 0;
  try { const acc = await gate("GET", "/spot/accounts", "currency=USDT"); usdt = n(acc?.[0]?.available); }
  catch (e) { return save({ ok: false, note: String((e as Error).message) }); }
  const usdt0 = usdt; // the real balance (a dry run only pretends to spend it)

  const { data: coins } = await sb.from("bot_coins").select("*").eq("profile_id", pid);
  const { data: lines } = await sb.from("bot_lines").select("*").eq("profile_id", pid);
  const { data: zones } = await sb.from("bot_zones").select("*").eq("profile_id", pid);
  const list = orders || [];
  // money already committed: filled + still open
  let used = list.filter((o) => o.status === "filled").reduce((a, o) => a + n(o.filled_usd), 0) + list.filter((o) => o.status === "open").reduce((a, o) => a + n(o.usd), 0);
  const cap = n(st.cap_usd), plan: any[] = [], live = st.mode === "live";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const period = Number(today.slice(8, 10)) >= DCA_DAY ? `${today.slice(0, 7)}-${String(DCA_DAY).padStart(2, "0")}` : null;

  for (const c of coins || []) {
    const pair = `${String(c.symbol || "").toUpperCase()}_USDT`;
    let info: any, price = 0;
    try { info = await pub(`/spot/currency_pairs/${pair}`); price = n((await pub("/spot/tickers", `currency_pair=${pair}`))?.[0]?.last); }
    catch { note(`${pair}: ${T("not on Gate", "ni na Gate")}`); continue; }
    if (info.trade_status && info.trade_status !== "tradable") { note(`${pair}: ${info.trade_status}`); continue; }
    const pp = n(info.precision), ap = n(info.amount_precision), minQ = n(info.min_quote_amount), minB = n(info.min_base_amount);
    const ls = (lines || []).filter((l) => l.bot_coin_id === c.id).sort((a, b) => n(b.price) - n(a.price));
    const mine = list.filter((o) => o.bot_coin_id === c.id);

    // lines moved, changed or deleted: cancel their open order (it is placed again below at the new price)
    for (const o of mine.filter((o) => o.status === "open" && o.kind === "limit")) {
      const l = ls.find((x) => x.id === o.line_id);
      if (l && n(l.price) === n(o.line_price) && n(l.amount) === n(o.line_amount)) continue;
      if (!live) { plan.push({ coin: c.name, pair, what: "cancel", price: n(o.price), usd: n(o.usd), why: l ? "line changed" : "line deleted" }); continue; }
      try { await gate("DELETE", `/spot/orders/${o.gate_id}`, `currency_pair=${pair}`); o.status = "replaced"; used -= n(o.usd); await upd(o.id, { status: "replaced" }); }
      catch (e) { note(String((e as Error).message)); }
    }

    // chain: the highest buy line not yet bought for real (a line cancelled by hand on Gate is skipped until it is edited)
    const done = (l: any) => mine.some((o) => o.line_id === l.id && (o.status === "filled" || (o.status === "cancelled" && n(o.line_price) === n(l.price) && n(l.amount) === n(o.line_amount))));
    const nextL = ls.find((l) => n(l.amount) > 0 && !done(l));
    if (nextL && !mine.some((o) => o.line_id === nextL.id && o.status === "open")) {
      const lp = down(n(nextL.price), pp), usd = n(nextL.amount), qty = down(usd / lp, ap);
      const why = qty < minB || qty * lp < minQ ? T("below Gate minimum", "pod minimumom Gate") : used + usd > cap ? T(`over the ${fmt(cap)} limit`, `nad omejitvijo ${fmt(cap)}`) : usdt < usd ? T("not enough USDT", "premalo USDT") : "";
      plan.push({ coin: c.name, pair, what: "limit buy", price: lp, usd, qty, now: price, why: why || null });
      if (live && !why) {
        const { data: row } = await sb.from("bot_live_orders").insert({ profile_id: pid, bot_coin_id: c.id, line_id: nextL.id, kind: "limit", pair, price: lp, usd, qty, line_price: n(nextL.price), line_amount: usd }).select().single();
        try {
          const g = await gate("POST", "/spot/orders", "", { text: "t-lukaapp", currency_pair: pair, type: "limit", account: "spot", side: "buy", amount: String(qty), price: String(lp), time_in_force: "gtc" });
          await upd(row.id, { gate_id: String(g.id), status: "open" }); used += usd; usdt -= usd;
          await push(pid, prof?.lang, T("Bot (real): limit buy placed", "Bot (pravi): limitni nakup oddan"), `${c.name}: ${fmt(usd)} @ ${fmt(lp)}`);
        } catch (e) { note(String((e as Error).message)); await upd(row.id, { status: "failed", note: String((e as Error).message).slice(0, 300) }); }
      }
      else if (!why) { used += usd; usdt -= usd; } // dry run: count it, so the plan respects the limit and the balance
    }

    // monthly DCA: market buy for the DCA that applies at the current price
    const dca = dcaAt((zones || []).filter((z) => z.bot_coin_id === c.id), price);
    if (dca > 0) {
      const why = !period ? T(`waits for the ${DCA_DAY}rd`, `čaka na ${DCA_DAY}.`) : mine.some((o) => o.period === period) ? T("done this month", "ta mesec že izveden") : dca < minQ ? T("below Gate minimum", "pod minimumom Gate") : used + dca > cap ? T(`over the ${fmt(cap)} limit`, `nad omejitvijo ${fmt(cap)}`) : usdt < dca ? T("not enough USDT", "premalo USDT") : "";
      plan.push({ coin: c.name, pair, what: "monthly DCA", usd: dca, now: price, why: why || null });
      if (live && !why) {
        // the unique (coin, period) row is the claim: a second run can't buy the same month again
        const { data: row, error } = await sb.from("bot_live_orders").insert({ profile_id: pid, bot_coin_id: c.id, kind: "dca", pair, usd: dca, period }).select().single();
        if (!error && row) {
          try {
            const g = await gate("POST", "/spot/orders", "", { text: "t-lukaapp", currency_pair: pair, type: "market", account: "spot", side: "buy", amount: String(dca), time_in_force: "ioc" });
            const fq = n(g.filled_amount) || n(g.amount) - n(g.left), fu = n(g.filled_total);
            await upd(row.id, { gate_id: String(g.id), status: g.status === "closed" || fu > 0 ? "filled" : "open", filled_qty: fq, filled_usd: fu, avg_price: n(g.avg_deal_price) || (fq ? fu / fq : null) });
            used += dca; usdt -= dca;
            await push(pid, prof?.lang, T("Bot (real): monthly DCA", "Bot (pravi): mesečni DCA"), `${c.name}: ${fmt(fu || dca)} @ ${fmt(n(g.avg_deal_price) || price)}`);
          } catch (e) { note(String((e as Error).message)); await upd(row.id, { status: "failed", note: String((e as Error).message).slice(0, 300) }); }
        }
      }
      else if (!why) { used += dca; usdt -= dca; } // dry run: count it too
    }
  }
  const tn = TESTNET ? T("TESTNET (pretend money on Gate).", "TESTNET (namišljen denar na Gate).") : "";
  return save({ ok: !notes.length, note: [tn, notes.join(" | ")].filter(Boolean).join(" ") || null, usdt: live ? usdt : usdt0, plan });
}

// Security (2026-12-21): runs only for pg_cron (header x-cron-secret = app_secrets 'cron_secret')
// or a signed-in LukaAPP user (the app calls it right after the off switch); the public anon key alone is refused.
async function allowed(req: Request) {
  const got = req.headers.get("x-cron-secret") || "";
  if (got) { const { data } = await sb.from("app_secrets").select("value").eq("name", "cron_secret").maybeSingle(); if (data?.value && got === data.value) return true; }
  const t = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!t) return false;
  const { data: u } = await sb.auth.getUser(t);
  return !!u?.user;
}

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!(await allowed(req))) return new Response("forbidden", { status: 403, headers: CORS });
  const { data: rows, error } = await sb.from("bot_live").select("*");
  if (error) return new Response(error.message, { status: 500 });
  const out: unknown[] = [];
  for (const st of rows || []) {
    try { await run(st); out.push({ profile: st.profile_id, mode: st.mode }); }
    catch (e) { console.error(e); await sb.from("bot_live").update({ ran_at: new Date().toISOString(), ok: false, note: String((e as Error).message).slice(0, 500) }).eq("profile_id", st.profile_id); }
  }
  return new Response(JSON.stringify(out), { headers: { ...CORS, "Content-Type": "application/json" } });
});
