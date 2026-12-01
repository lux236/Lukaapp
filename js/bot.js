// Bot (step 1): the coins the bot watches and the lines drawn on each coin's chart. Prices are in USD (USDT).
// A line can carry a one-off limit buy (amount) and a DCA amount that applies while the price is below it.
// Each buy goes live only after the buy above it has filled. Nothing trades yet: this file only reads the rules.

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

// [time, price] pairs + the coin's lines -> chart with the lines drawn across, scaled so every line is in view
export const BC = { w: 340, h: 220, pad: 8, lab: 64 };
export function botChart(pts, lines, fmt) {
  if (pts.length < 2) return { svg: "", priceAt: () => null };
  const { w, h, pad, lab } = BC, vals = pts.map((p) => p[1]), lp = lines.map((l) => Number(l.price));
  let lo = Math.min(...vals, ...lp), hi = Math.max(...vals, ...lp);
  const m = (hi - lo) * 0.06 || hi * 0.05; lo = Math.max(0, lo - m); hi += m;
  const cw = w - lab, y = (v) => pad + (1 - (v - lo) / (hi - lo)) * (h - 2 * pad);
  const xy = pts.map((p, i) => [(i / (pts.length - 1)) * cw, y(p[1])]);
  const line = xy.map(([x, yy], i) => `${i ? "L" : "M"}${x.toFixed(1)},${yy.toFixed(1)}`).join("");
  const [lx, ly] = xy[xy.length - 1];
  let g = "", prev = -99;
  sortLines(lines).forEach((l) => {
    const yy = y(Number(l.price)), buy = Number(l.amount) > 0, col = buy ? "var(--bot-buy)" : "var(--muted)";
    const ty = Math.max(yy, prev + 17); prev = ty; // keep labels of close lines from overlapping
    g += `<line x1="0" x2="${cw}" y1="${yy.toFixed(1)}" y2="${yy.toFixed(1)}" stroke="${col}" stroke-width="1.5" ${buy ? "" : 'stroke-dasharray="5 4"'}/>
      <rect x="${cw + 3}" y="${(ty - 8).toFixed(1)}" width="${lab - 3}" height="16" rx="5" fill="${col}"/>
      <text x="${cw + 3 + (lab - 3) / 2}" y="${(ty + 3.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--bg)">${fmt(l.price)}</text>`;
  });
  const svg = `<svg class="botchart" id="bot-svg" viewBox="0 0 ${w} ${h}" role="img">
    <path d="${line}L${cw},${h}L0,${h}Z" fill="var(--accent)" opacity=".1"/>
    <path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="3.5" fill="var(--accent)"/>${g}</svg>`;
  return { svg, priceAt: (fy) => hi - ((fy * h - pad) / (h - 2 * pad)) * (hi - lo) };
}

// LL's rules from the chat on 1 Dec 2026, offered once as a starting point (USD)
export const STARTER = [
  { coin_id: "bitcoin", name: "Bitcoin", symbol: "BTC", dca_above: 50, lines: [[50371, 200, 75], [42546, 300, 100], [33286, 400, 100]] },
  { coin_id: "solana", name: "Solana", symbol: "SOL", dca_above: 50, lines: [[69.02, 100, 75], [61.24, 200, 100], [49.66, 300, 100]] },
  { coin_id: "chainlink", name: "Chainlink", symbol: "LINK", dca_above: 0, lines: [[7.649, 100, 0], [5.71, 200, 0]] },
  { coin_id: "cardano", name: "Cardano", symbol: "ADA", dca_above: 0, lines: [[0.23782, 0, 40], [0.10674, 200, 80]] },
];
