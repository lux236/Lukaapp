// Run: node tests/pdf.test.mjs  (needs pdfjs-dist@3.11.174 installed, e.g. npm i --no-save pdfjs-dist@3.11.174)
// Reads a 2-page receipt PDF the same way the app does and checks the parsed items.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { parseReceipt, pdfPageText } from "../js/receipt.js";

const require = createRequire(process.env.PDFJS_DIR ? process.env.PDFJS_DIR + "/" : import.meta.url);
const pdfjs = require("pdfjs-dist/legacy/build/pdf.js");
const data = new Uint8Array(readFileSync(new URL("./fixtures/lidl-long.pdf", import.meta.url)));
const pdf = await pdfjs.getDocument({ data }).promise;
assert.equal(pdf.numPages, 2);
let text = "";
for (let n = 1; n <= pdf.numPages; n++) text += pdfPageText((await (await pdf.getPage(n)).getTextContent()).items) + "\n";
const r = parseReceipt(text);
assert.equal(r.date, "2026-11-28");
assert.equal(r.items.length, 92);
assert.deepEqual(r.items.slice(0, 2).map((i) => [i.name, i.amount, i.qty]), [["MLEKO 3,5% 1L", 1.09, 1], ["PIŠ.PR. FILEJI", 24.2, 4]]);
assert.equal(r.total, 115.29);
assert.equal(r.matches, true);
console.log("pdf tests passed");
