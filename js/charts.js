// Prices and charts from CoinGecko's free public API (no key, works straight from the browser).
// Gold and silver come from tokens backed 1:1 by a troy ounce of metal: PAX Gold and Kinesis Silver.
// Their price follows the metal closely, but it is not the official spot price to the cent.

const API = "https://api.coingecko.com/api/v3";
export const DEFAULT_COINS = ["bitcoin", "solana", "pax-gold", "kinesis-silver"];
// coins shown under a friendlier name (translated in the app)
export const METALS = { "pax-gold": "Gold", "kinesis-silver": "Silver" };
export const RANGES = [["1", "1D"], ["7", "1W"], ["30", "1M"], ["365", "1Y"]];

const CACHE = "lukaapp-charts";
const mem = (() => { try { return JSON.parse(localStorage.getItem(CACHE)) || {}; } catch (e) { return {}; } })();
const keep = () => { try { localStorage.setItem(CACHE, JSON.stringify(mem)); } catch (e) {} };

async function get(path) {
  const r = await fetch(API + path);
  if (r.status === 429) throw new Error("busy");
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.json();
}

// price, 24h change and a 7-day sparkline for every coin in one request
export async function markets(ids, cur, maxAgeMs = 60e3) {
  const key = `m:${cur}:${ids.join(",")}`, c = mem[key];
  if (c && Date.now() - c.at < maxAgeMs) return c;
  const rows = await get(`/coins/markets?vs_currency=${cur}&ids=${ids.map(encodeURIComponent).join(",")}&sparkline=true&price_change_percentage=24h`);
  const out = { at: Date.now(), rows: rows.map((r) => ({ id: r.id, name: r.name, symbol: (r.symbol || "").toUpperCase(), image: r.thumb || r.image, price: r.current_price, ch24: r.price_change_percentage_24h, spark: thin(r.sparkline_in_7d?.price || [], 60) })) };
  mem[key] = out; keep();
  return out;
}
export const cachedMarkets = (ids, cur) => mem[`m:${cur}:${ids.join(",")}`] || null;

// price history for one coin; days = 1, 7, 30 or 365
export async function history(id, cur, days) {
  const key = `h:${cur}:${id}:${days}`, c = mem[key];
  if (c && Date.now() - c.at < (days === "1" ? 5 : 30) * 60e3) return c.pts;
  const d = await get(`/coins/${encodeURIComponent(id)}/market_chart?vs_currency=${cur}&days=${days}`);
  const pts = thin(d.prices || [], 160);
  mem[key] = { at: Date.now(), pts }; keep();
  return pts;
}

export async function search(q) {
  const d = await get(`/search?query=${encodeURIComponent(q)}`);
  return (d.coins || []).slice(0, 12).map((c) => ({ id: c.id, name: c.name, symbol: (c.symbol || "").toUpperCase(), image: c.thumb, rank: c.market_cap_rank }));
}

// keep at most n points (first and last always kept)
function thin(a, n) {
  if (a.length <= n) return a;
  const out = [], step = (a.length - 1) / (n - 1);
  for (let i = 0; i < n; i++) out.push(a[Math.round(i * step)]);
  return out;
}

// numbers only (no [time, price] pairs) -> small inline SVG line
export function sparkSvg(vals, w = 72, h = 26) {
  if (vals.length < 2) return "";
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const d = vals.map((v, i) => `${i ? "L" : "M"}${((i / (vals.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - lo) / span) * (h - 4)).toFixed(1)}`).join("");
  const up = vals[vals.length - 1] >= vals[0];
  return `<svg class="spark ${up ? "up" : "down"}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}

// [time, price] pairs -> big chart. Coordinates are kept so a finger on the chart can read a point.
export const CH = { w: 340, h: 180, pad: 6 };
export function chartSvg(pts) {
  if (pts.length < 2) return "";
  const { w, h, pad } = CH, vals = pts.map((p) => p[1]);
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * w, pad + (1 - (p[1] - lo) / span) * (h - 2 * pad)]);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  const up = vals[vals.length - 1] >= vals[0];
  return `<svg class="chart ${up ? "up" : "down"}" id="chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img">
    <path d="${line}L${w},${h}L0,${h}Z" fill="currentColor" opacity=".12"/>
    <path d="${line}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    <line id="chart-x" x1="0" x2="0" y1="0" y2="${h}" stroke="var(--muted)" stroke-width="1" vector-effect="non-scaling-stroke" visibility="hidden"/>
  </svg>`;
}
