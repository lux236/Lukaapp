import assert from "node:assert/strict";
import { planFor, balance } from "../js/food.js";
const d = new Date("2026-12-12T12:00:00Z");
for (let i = 0; i < 14; i++) {
  const x = new Date(d.getTime() + i * 864e5).toISOString().slice(0, 10), p = planFor(x);
  console.log(x, p.meals.slice(1).join(" / ").padEnd(26), "skyr", p.skyr, p.kcal, p.protein);
  assert.ok(p.skyr % 300 === 0); assert.ok(p.kcal > 2250 && p.kcal < 2600, x); assert.ok(p.protein >= 170, x);
}
const s = planFor("2026-12-14", true); console.log("student", s); assert.ok(s.kcal < 2600);
assert.equal(balance([{ eaten_on: "2026-12-07", kcal: 2700 }, { eaten_on: "2026-12-08", kcal: 2400 }], "2026-12-07", "2026-12-13").diff, 100);
console.log("ok");
