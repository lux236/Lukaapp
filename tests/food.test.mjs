import assert from "node:assert/strict";
import { MEALS, mealTotals, planFor, balance } from "../js/food.js";
const d = new Date("2026-12-12T12:00:00Z");
for (let i = 0; i < 30; i++) {
  const x = new Date(d.getTime() + i * 864e5).toISOString().slice(0, 10), p = planFor(x);
  const t = p.map((id) => mealTotals(MEALS[id].parts)), k = t.reduce((s, y) => s + y.kcal, 0), pr = Math.round(t.reduce((s, y) => s + y.protein, 0));
  console.log(x, new Date(x).toUTCString().slice(0, 3), p.join(" / ").padEnd(36), k, pr);
  assert.ok(k > 2200 && k < 2550, x); assert.ok(pr >= 175, x);
}
assert.deepEqual(planFor("2026-12-14").slice(1), planFor("2026-12-28").slice(1)); // 2-week cycle
const b = balance([{ eaten_on: "2026-12-07", kcal: 2700 }, { eaten_on: "2026-12-08", kcal: 2400 }], "2026-12-07", "2026-12-13");
assert.equal(b.diff, 100);
console.log("ok");
