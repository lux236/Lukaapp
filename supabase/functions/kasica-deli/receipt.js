// Copied from js/receipt.js (parseSpar, pdfPageText). Change both.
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
