// Self-test for bot-live against the real Gate API, built so it can't spend money:
// every order it sends is far too big for the account (Gate refuses it with BALANCE_NOT_ENOUGH) and, for limit
// orders, priced at 1% of the market so it could never fill. Anything that does get placed is cancelled at once.
// Checks: signed GET with query, signed POST (body hash), signed DELETE, order body formats, Earn read.
const KEY = Deno.env.get("GATE_API_KEY") || "", SECRET = Deno.env.get("GATE_API_SECRET") || "";
const BASE = (Deno.env.get("GATE_TEST_BASE") || Deno.env.get("GATE_BASE") || "https://api.gateio.ws").replace(/\/+$/, "").replace(/\/api\/v4$/, ""), PREFIX = "/api/v4";
const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function gate(method: string, path: string, query = "", body?: unknown) {
  const b = body === undefined ? "" : JSON.stringify(body), ts = Math.floor(Date.now() / 1000).toString();
  const payload = hex(await crypto.subtle.digest("SHA-512", enc.encode(b)));
  const k = await crypto.subtle.importKey("raw", enc.encode(SECRET), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const sign = hex(await crypto.subtle.sign("HMAC", k, enc.encode([method, PREFIX + path, query, payload, ts].join("\n"))));
  const r = await fetch(BASE + PREFIX + path + (query ? "?" + query : ""), { method, headers: { Accept: "application/json", "Content-Type": "application/json", KEY, Timestamp: ts, SIGN: sign }, body: b || undefined });
  const t = await r.text(); let j: any = null; try { j = JSON.parse(t); } catch { /* */ }
  return { status: r.status, body: j ?? t.slice(0, 300) };
}
Deno.serve(async () => {
  const out: Record<string, unknown> = { base: BASE };
  const pair = "BTC_USDT";
  const tick = await (await fetch(`${BASE}${PREFIX}/spot/tickers?currency_pair=${pair}`)).json();
  const last = Number(tick?.[0]?.last); out.btc = last;
  const acc = await gate("GET", "/spot/accounts", "currency=USDT"); out.accounts = acc;
  const usdt = Number(acc.body?.[0]?.available) || 0;
  out.open_orders = await gate("GET", "/spot/open_orders", "");
  // the exact limit orders bot-live would send for LL's first lines, only while the account can't pay for them
  // (Gate must answer BALANCE_NOT_ENOUGH, which means the signature, pair, price and size format were all accepted)
  const down = (v: number, d: number) => Math.floor(v * 10 ** d + 1e-9) / 10 ** d;
  const tests: [string, number, number][] = [["BTC_USDT", 50371, 200], ["SOL_USDT", 69.02, 100], ["LINK_USDT", 7.649, 100], ["ADA_USDT", 0.10674, 200]];
  const lims: Record<string, unknown> = {};
  for (const [p, lp0, usd] of tests) {
    if (usdt >= usd) { lims[p] = "skipped: the account could pay for it"; continue; }
    const info = await (await fetch(`${BASE}${PREFIX}/spot/currency_pairs/${p}`)).json();
    const lp = down(lp0, Number(info.precision)), qty = down(usd / lp, Number(info.amount_precision));
    const r = await gate("POST", "/spot/orders", "", { text: "t-lukaapp", currency_pair: p, type: "limit", account: "spot", side: "buy", amount: String(qty), price: String(lp), time_in_force: "gtc" });
    lims[p] = { sent: { price: String(lp), amount: String(qty) }, ...r };
    if (r.status < 300 && r.body?.id) lims[p + "_cancel"] = await gate("DELETE", `/spot/orders/${r.body.id}`, `currency_pair=${p}`);
  }
  out.limit_orders = lims;
  // market buy: amount in USDT, balance + 1,000,000 -> refused for balance
  const mk = await gate("POST", "/spot/orders", "", { text: "t-lukaapp-test", currency_pair: pair, type: "market", account: "spot", side: "buy", amount: String(Math.ceil(usdt + 1_000_000)), time_in_force: "ioc" });
  out.market_order = mk;
  // signed GET/DELETE of an order that doesn't exist -> ORDER_NOT_FOUND means the signature was accepted
  out.get_missing = await gate("GET", "/spot/orders/1", `currency_pair=${pair}`);
  out.delete_missing = await gate("DELETE", "/spot/orders/1", `currency_pair=${pair}`);
  out.earn = await gate("GET", "/earn/uni/lends", "");
  return new Response(JSON.stringify(out, null, 1), { headers: { "Content-Type": "application/json" } });
});
