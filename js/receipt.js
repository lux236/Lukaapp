// Reads the text of a Lidl Slovenia receipt (from text recognition) into
// { date, total, items: [{ name, amount }] }. Pure functions, no browser APIs,
// so they can be tested with Node (see tests/receipt.test.mjs).
//
// Lidl receipt layout:
//   Artikel            Količina/Cena      EUR
//   PIŠ.PR. FILEJI      4x   6,39     25,56 A     <- item (VAT letter at the end)
//       Lidl Plus popust              -1,36       <- discount for the item above
//   ----------------------------------------
//   Za plačilo:                       35,37       <- total

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, maj: 5, jun: 6, jul: 7, avg: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dec: 12 };

const num = (s) => Number(String(s).replace(/\s/g, "").replace(",", "."));
const round = (n) => Math.round(n * 100) / 100;

// "Euro" amount at the end of a line, optionally followed by a VAT letter (A, B, C...)
const END_AMOUNT = /(-?\d{1,4}[,.]\d{2})\s*([A-E])?\s*[|.]?\s*$/;

/** Normalised key used to remember an item's category ("PIŠ.PR. FILEJI" -> "PISPRFILEJI"). */
export function itemKey(name) {
  return String(name).normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function findDate(text) {
  const iso = (y, m, d) => (y > 2000 && m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null);
  // 29.11.2026 or 29. 11. 2026
  let m = text.match(/\b(\d{1,2})\.\s?(\d{1,2})\.\s?(20\d{2})\b/);
  if (m) return iso(+m[3], +m[2], +m[1]);
  // 9. apr. 2026 (Lidl Plus app header)
  m = text.match(/\b(\d{1,2})\.\s?([a-zčšž]{3})[a-zčšž]*\.?\s?(20\d{2})\b/i);
  if (m && MONTHS[m[2].toLowerCase()]) return iso(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
  return null;
}

export function parseReceipt(text) {
  const lines = String(text).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items = [];
  let total = null;
  let started = lines.every((l) => !/artikel/i.test(l)); // no header found: read from the top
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
    // name = text before "4x" quantity, or before the amount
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

/** Turns the text pieces of one PDF page (pdf.js getTextContent().items) into lines,
 * top to bottom, pieces on the same line joined left to right. */
export function pdfPageText(items) {
  const rows = [];
  for (const it of items) {
    if (!it.str || !it.str.trim()) continue;
    const x = it.transform[4], y = it.transform[5], h = Math.abs(it.transform[3]) || 8;
    let r = rows.find((r) => Math.abs(r.y - y) < h * 0.5);
    if (!r) rows.push((r = { y, parts: [] }));
    r.parts.push([x, it.str.trim()]);
  }
  rows.sort((a, b) => b.y - a.y);
  return rows.map((r) => r.parts.sort((a, b) => a[0] - b[0]).map((p) => p[1]).join(" ")).join("\n");
}

/** Spar receipt (PDF shared from the SPAR plus app): "NAME qty price discount amount VAT" lines, then "SKUPAJ EUR total".
 * Returns null when it is not a Spar receipt, throws "sum" when the items don't add up. Same rules as sparParse() in Mozgancek. */
export function parseSpar(text) {
  const eu = (s) => Number(s.replace(/\./g, "").replace(",", ".")), c = (n) => Math.round(n * 100), items = [];
  let when, total;
  for (const raw of text.split("\n")) {
    const l = raw.replace(/\s+/g, " ").trim(), d = l.match(/nakup dne (\d\d)\. ?(\d\d)\. ?(\d{4}) ob (\d{1,2}):(\d\d)/i);
    if (d) { when = d; continue; }
    if (!when) continue;
    const s = l.match(/^SKUPAJ(?: EUR)? (-?[\d.]*\d,\d\d)/i); if (s) { total = eu(s[1]); break; }
    const m = l.match(/^(.+?) (\d+(?:,\d{1,3})?) (-?[\d.]*\d,\d\d) (-?[\d.]*\d,\d\d) (-?[\d.]*\d,\d\d)(?: [A-E])?$/);
    if (!m) continue;
    const amount = eu(m[5]);
    if (amount > 0) items.push({ name: m[1], qty: eu(m[2]), amount });
    else if (items.length) items.at(-1).amount = (c(items.at(-1).amount) + c(amount)) / 100;
  }
  if (!when || total == null || !items.length) return null;
  if (items.reduce((a, i) => a + c(i.amount), 0) !== c(total)) throw new Error("sum");
  const on = `${when[3]}-${when[2]}-${when[1]}`;
  return { ext: `spar-${on}-${when[4].padStart(2, "0")}${when[5]}-${c(total)}`, on, total, items };
}
