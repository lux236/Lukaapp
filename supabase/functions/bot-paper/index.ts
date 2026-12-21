// Paper-trading bot: pretend money on real prices (CoinGecko, USD). Called every 15 minutes by pg_cron
// (supabase/migrations/bot_paper_cron.sql). For each coin in bot_coins:
//  - limit buys: the highest unfilled line with a buy amount is "live" (each buy goes live after the one
//    above it fills). If the price is at or below it, it fills: at the line price, or at the current price
//    if the price was already below the line when it went live in this same run.
//  - DCA: once a month (Europe/Ljubljana) on DCA_DAY (the 23rd) or the first run after it that month, buys the DCA amount
//    of the DCA zone (bot_zones) the current price is in.
// Every trade is saved in bot_trades and sent as a phone notification. Safe to call more often: a line fills
// once (filled_at) and a month's DCA is bought once (unique bot_coin_id + period).
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const TZ = "Europe/Ljubljana";
const DCA_DAY = 23; // LL, 1 Dec 2026
const n = (v: unknown) => Number(v) || 0;
// monthly DCA at this price: the zone (bot_zones) the price is in, lo <= price < hi (null = open); the biggest if they overlap
const dcaAt = (zs: any[], price: number) => Math.max(0, ...zs.filter((z) => (z.lo == null || price >= n(z.lo)) && (z.hi == null || price < n(z.hi))).map((z) => n(z.amount)));
const fmt = (v: number) => "$" + (v >= 1000 ? Math.round(v).toLocaleString("en-US") : v >= 1 ? v.toFixed(2) : v.toPrecision(4));

async function status(ok: boolean, note: string) {
  await sb.from("bot_status").upsert({ id: 1, ran_at: new Date().toISOString(), ok, note });
}

// Security (2026-12-21): only pg_cron may run it (header x-cron-secret = app_secrets 'cron_secret').
async function fromCron(req: Request) {
  const got = req.headers.get("x-cron-secret") || "";
  const { data } = await sb.from("app_secrets").select("value").eq("name", "cron_secret").maybeSingle();
  return !!data?.value && got === data.value;
}

Deno.serve(async (req) => {
  if (!(await fromCron(req))) return new Response("forbidden", { status: 403 });
  const { data: coins, error } = await sb.from("bot_coins").select("*, profiles(lang)");
  if (error) { await status(false, error.message); return new Response(error.message, { status: 500 }); }
  if (!coins?.length) { await status(true, "no coins"); return new Response("no coins"); }
  const { data: lines } = await sb.from("bot_lines").select("*");
  const { data: zones } = await sb.from("bot_zones").select("*");

  // one price request for every coin
  const ids = [...new Set(coins.map((c) => c.coin_id))];
  let prices: Record<string, number> = {};
  try {
    const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${ids.map(encodeURIComponent).join(",")}&vs_currencies=usd`, { headers: { accept: "application/json" } });
    if (!r.ok) throw new Error("CoinGecko HTTP " + r.status);
    const d = await r.json();
    prices = Object.fromEntries(ids.filter((id) => d[id]?.usd).map((id) => [id, n(d[id].usd)]));
  } catch (e) { await status(false, String((e as Error).message)); return new Response("prices failed", { status: 502 }); }

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); // YYYY-MM-DD
  // period = this month's DCA day, e.g. "2026-12-23"; nothing before that day
  const period = Number(today.slice(8, 10)) >= DCA_DAY ? `${today.slice(0, 7)}-${String(DCA_DAY).padStart(2, "0")}` : null;
  const trades: any[] = [];
  for (const c of coins) {
    const price = prices[c.coin_id]; if (!price) continue;
    const ls = (lines || []).filter((l) => l.bot_coin_id === c.id).sort((a, b) => n(b.price) - n(a.price));
    // limit buys, in chain order
    let first = true;
    for (const l of ls) {
      if (n(l.amount) <= 0 || l.filled_at) continue;
      if (price > n(l.price)) break; // this is the live order and it hasn't been reached
      const at = first ? Math.min(n(l.price), price) : price;
      const { data: claimed } = await sb.from("bot_lines").update({ filled_at: new Date().toISOString(), fill_price: at }).eq("id", l.id).is("filled_at", null).select("id");
      if (!claimed?.length) break; // filled by a parallel run
      trades.push({ c, row: { profile_id: c.profile_id, bot_coin_id: c.id, kind: "limit", price: at, usd: n(l.amount), qty: n(l.amount) / at, line_id: l.id } });
      first = false;
    }
    // monthly DCA
    const dca = dcaAt((zones || []).filter((z) => z.bot_coin_id === c.id), price);
    if (period && dca > 0) trades.push({ c, dca: true, row: { profile_id: c.profile_id, bot_coin_id: c.id, kind: "dca", price, usd: dca, qty: dca / price, period } });
  }

  const done: any[] = [];
  for (const t of trades) {
    const q = t.dca ? sb.from("bot_trades").upsert(t.row, { onConflict: "bot_coin_id,period", ignoreDuplicates: true }).select() : sb.from("bot_trades").insert(t.row).select();
    const { data, error: e } = await q;
    if (e) console.error("trade", e.message); else if (data?.length) done.push(t);
  }

  // phone notifications for new trades
  if (done.length) {
    const { data: keys } = await sb.from("app_secrets").select("name,value").in("name", ["vapid_public", "vapid_private"]);
    const k = Object.fromEntries((keys || []).map((r) => [r.name, r.value]));
    if (k.vapid_public && k.vapid_private) {
      webpush.setVapidDetails("https://lux236.github.io/Lukaapp/", k.vapid_public, k.vapid_private);
      for (const t of done) {
        const sl = t.c.profiles?.lang === "sl", r = t.row;
        const title = sl ? `Bot (namišljeno): ${t.c.name}` : `Bot (paper): ${t.c.name}`;
        const body = t.dca
          ? (sl ? `Mesečni DCA: kupljeno za ${fmt(r.usd)} po ${fmt(r.price)}` : `Monthly DCA: bought ${fmt(r.usd)} at ${fmt(r.price)}`)
          : (sl ? `Limitni nakup izveden: ${fmt(r.usd)} po ${fmt(r.price)}` : `Limit buy filled: ${fmt(r.usd)} at ${fmt(r.price)}`);
        const { data: subs } = await sb.from("push_subscriptions").select("*").eq("profile_id", r.profile_id);
        for (const s of subs || []) {
          try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body, tag: `bot-${r.bot_coin_id}-${r.kind}-${Date.now()}` }), { TTL: 3600 }); }
          catch (err: any) { console.error("push failed", err?.statusCode || err?.message); }
        }
      }
    }
  }
  await status(true, `${coins.length} coins, ${done.length} trades`);
  return new Response(JSON.stringify({ coins: coins.length, trades: done.length }), { headers: { "Content-Type": "application/json" } });
});
