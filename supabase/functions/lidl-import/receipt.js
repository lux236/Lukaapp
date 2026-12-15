// Copy of parseReceipt from js/receipt.js (the app's Lidl receipt reader), for the lidl-import function.
// Keep in sync when the app's parser changes.
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, maj: 5, jun: 6, jul: 7, avg: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dec: 12 };
const num = (s) => Number(String(s).replace(/\s/g, "").replace(",", "."));
const round = (n) => Math.round(n * 100) / 100;
const END_AMOUNT = /(-?\d{1,4}[,.]\d{2})\s*([A-E])?\s*[|.]?\s*$/;

function findDate(text) {
  const iso = (y, m, d) => (y > 2000 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null);
  let m = text.match(/\b(\d{1,2})\.\s?(\d{1,2})\.\s?(20\d{2})\b/);
  if (m) return iso(+m[3], +m[2], +m[1]);
  m = text.match(/\b(\d{1,2})\.\s?([a-zčšž]{3})[a-zčšž]*\.?\s?(20\d{2})\b/i);
  if (m && MONTHS[m[2].toLowerCase()]) return iso(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
  return null;
}

export function parseReceipt(text) {
  const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items = [];
  let total = null;
  let started = lines.every((l) => !/artikel/i.test(l));
  for (const raw of lines) {
    const line = raw.replace(/^[.,·•\s]+/, "");
    if (!started) { if (/artikel/i.test(line)) started = true; continue; }
    if (/za\s*pla[cč]ilo|^skupaj\s*(za\s*pla)?/i.test(line)) {
      const a = line.match(END_AMOUNT); if (a) total = num(a[1]);
      break;
    }
    if (/^[-=_\s]{6,}$/.test(line)) continue;
    const a = line.match(END_AMOUNT);
    if (!a) continue;
    const amount = num(a[1]);
    const isDiscount = amount < 0 || /popust|znižanje|zni[zž]anje|kupon/i.test(line);
    if (isDiscount) {
      if (items.length) items[items.length - 1].amount = round(items[items.length - 1].amount - Math.abs(amount));
      continue;
    }
    let name = line.slice(0, a.index);
    const q = name.match(/\s(\d+(?:[,.]\d+)?)\s*[xX×]\b/);
    let qty = 1;
    if (q) { qty = num(q[1]); name = name.slice(0, q.index); }
    name = name.replace(/\s+\d+[,.]\d{2}\s*$/, "").replace(/\s{2,}/g, " ").trim();
    if (!name || name.length < 2) continue;
    items.push({ name, amount: round(amount), qty });
  }
  const sum = round(items.reduce((s, i) => s + i.amount, 0));
  return { date: findDate(text), total: total ?? sum, items, sum, matches: total == null || Math.abs(sum - total) < 0.011 };
}
