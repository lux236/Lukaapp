import assert from "node:assert/strict";
import { mealTotals, MEALS, balance } from "../js/food.js";
for (const m of MEALS) { const t = mealTotals(m.parts); console.log(m.name.padEnd(30), t.kcal, "kcal", t.protein, "g P"); assert.ok(t.kcal > 0); }
assert.equal(mealTotals(MEALS[0].parts).kcal, 583);
const b = balance([{ eaten_on: "2026-12-07", kcal: 2700 }, { eaten_on: "2026-12-08", kcal: 2400 }, { eaten_on: "2026-12-01", kcal: 9000 }], "2026-12-07", "2026-12-13");
assert.equal(b.logged, 2); assert.equal(b.diff, 100);
console.log("ok");
