// Bot (step 1): the coins the bot watches and the lines drawn on each coin's chart. Prices are in USD (USDT).
// A line can carry a one-off limit buy (amount) and a DCA amount that applies while the price is below it.
// Each buy goes live only after the buy above it has filled. The chart is in botchart.js.

// lines sorted from the highest price down
export const sortLines = (lines) => [...lines].sort((a, b) => Number(b.price) - Number(a.price));

// DCA that applies at this price: the lowest line still above the price, else the coin's "above all lines" amount
export function dcaAt(coin, lines, price) {
  const above = sortLines(lines).filter((l) => Number(l.price) > price);
  return above.length ? Number(above[above.length - 1].dca) || 0 : Number(coin.dca_above) || 0;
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

// LL's rules from the chat on 1 Dec 2026, offered once as a starting point (USD)
export const STARTER = [
  { coin_id: "bitcoin", name: "Bitcoin", symbol: "BTC", dca_above: 50, lines: [[50371, 200, 75], [42546, 300, 100], [33286, 400, 100]] },
  { coin_id: "solana", name: "Solana", symbol: "SOL", dca_above: 50, lines: [[69.02, 100, 75], [61.24, 200, 100], [49.66, 300, 100]] },
  { coin_id: "chainlink", name: "Chainlink", symbol: "LINK", dca_above: 0, lines: [[7.649, 100, 0], [5.71, 200, 0]] },
  { coin_id: "cardano", name: "Cardano", symbol: "ADA", dca_above: 0, lines: [[0.23782, 0, 40], [0.10674, 200, 80]] },
];
