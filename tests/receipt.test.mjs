// Run: node tests/receipt.test.mjs
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { parseReceipt, itemKey } from "../js/receipt.js";

const r = parseReceipt(readFileSync(new URL("./fixtures/lidl-plus-1.txt", import.meta.url), "utf8"));
assert.equal(r.date, "2026-04-09");
assert.equal(r.total, 35.37);
assert.deepEqual(r.items.map((i) => [i.name, i.amount]), [
  ["PIS.PR. FILEJI", 24.2],
  ["MLETO MESANO MESO", 5.52],
  ["PISC.STEGNA IK", 5.65],
]);
assert.equal(r.matches, true);
assert.equal(itemKey("PIŠ.PR. FILEJI"), itemKey("PIS.PR. FILEJI"));

// paper-style receipt with a dated footer and a B VAT line
const p = parseReceipt(`Artikel Količina/Cena EUR
MLEKO 3,5% 1L 1,09 A
BANANE 0,812 x 1,29 1,05 A
WC PAPIR 8/1 3,49 B
Popust -0,50
-----------------
Za plačilo: 5,13
29.11.2026 18:40`);
assert.equal(p.date, "2026-11-29");
assert.deepEqual(p.items.map((i) => [i.name, i.amount]), [["MLEKO 3,5% 1L", 1.09], ["BANANE", 1.05], ["WC PAPIR 8/1", 2.99]]);
assert.equal(p.matches, true);
console.log("receipt tests passed");
