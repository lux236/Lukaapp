// Bot (step 1): the coins the bot watches and the lines drawn on each coin's chart. Prices are in USD (USDT).
// A line is a one-off limit buy (amount). DCA zones are separate: a price range (lo..hi, either may be open) and a monthly amount.
// Each buy goes live only after the buy above it has filled. The chart is in botchart.js.

// lines sorted from the highest price down
export const sortLines = (lines) => [...lines].sort((a, b) => Number(b.price) - Number(a.price));

// zones sorted from the highest down: by bottom edge (no bottom = lowest), then by top edge (no top = highest)
const lo_ = (z) => (z.lo == null ? -Infinity : +z.lo), hi_ = (z) => (z.hi == null ? Infinity : +z.hi);
export const sortZones = (zones) => [...zones].sort((a, b) => lo_(b) - lo_(a) || hi_(b) - hi_(a));
export const inZone = (z, price) => (z.lo == null || price >= +z.lo) && (z.hi == null || price < +z.hi);
// monthly DCA that applies at this price: the zone the price is in (the biggest amount if zones overlap), else 0
export function dcaAt(zones, price) {
  return Math.max(0, ...zones.filter((z) => inZone(z, price)).map((z) => Number(z.amount) || 0));
}

// next limit buy: the highest line with an amount that is still below the price
export function nextBuy(lines, price) {
  return sortLines(lines).find((l) => Number(l.amount) > 0 && !l.filled_at && Number(l.price) < price) || null;
}

// USD with sensible decimals for coins worth 0.1 or 100,000
export function usd(n, loc = "en-GB") {
  const v = Number(n) || 0, a = Math.abs(v);
  const o = a >= 1000 || Number.isInteger(v) ? { maximumFractionDigits: 0 } : a >= 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 4 } : { maximumSignificantDigits: 5 };
  return new Intl.NumberFormat(loc, { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", ...o }).format(v);
}

// a number typed by hand: "7,649" or "7.649" = 7.649; "50 371" or "1.234,5" also work.
// With both . and , the last one is the decimal mark; one kind used more than once = thousands.
export function parsePrice(s) {
  let v = String(s ?? "").replace(/[\s$€]/g, "");
  const last = Math.max(v.lastIndexOf("."), v.lastIndexOf(","));
  if (v.includes(".") && v.includes(",")) v = v.slice(0, last).replace(/[.,]/g, "") + "." + v.slice(last + 1);
  else if ((v.match(/[.,]/g) || []).length > 1) v = v.replace(/[.,]/g, "");
  else v = v.replace(",", ".");
  const n = v === "" ? NaN : Number(v);
  return Number.isFinite(n) ? n : NaN;
}

// LL's rules from the chat on 1 Dec 2026, offered once as a starting point (USD).
// lines = limit buys [price, amount]; zones = DCA zones [from, to, monthly amount] (null = no bottom / no top)
export const STARTER = [
  { coin_id: "bitcoin", name: "Bitcoin", symbol: "BTC", lines: [[50371, 200], [42546, 300], [33286, 400]], zones: [[50371, null, 50], [42546, 50371, 75], [null, 42546, 100]] },
  { coin_id: "solana", name: "Solana", symbol: "SOL", lines: [[69.02, 100], [61.24, 200], [49.66, 300]], zones: [[69.02, null, 50], [61.24, 69.02, 75], [null, 61.24, 100]] },
  { coin_id: "chainlink", name: "Chainlink", symbol: "LINK", lines: [[7.649, 100], [5.71, 200]], zones: [] },
  { coin_id: "cardano", name: "Cardano", symbol: "ADA", lines: [[0.10674, 200]], zones: [[0.10674, 0.23782, 40], [null, 0.10674, 80]] },
];
