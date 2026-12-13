import assert from "node:assert/strict";
import { planFor, plannedMeals, balance, dayPlan } from "../js/food.js";
const d = new Date("2026-12-14T12:00:00Z"); let prev = "", sum = 0;
for (let i = 0; i < 28; i++) {
  const x = new Date(d.getTime() + i * 864e5).toISOString().slice(0, 10), p = planFor(x), key = p.meals.join();
  console.log(x, p.meals.slice(1).join(" / ").padEnd(26), "skyr", p.skyr, p.kcal, p.protein, JSON.stringify(p.cook));
  assert.ok(p.skyr % 300 === 0); assert.ok(p.kcal > 2150 && p.kcal < 2650, x); assert.ok(p.protein >= 170, x);
  sum += p.kcal;
  const pm = prev.split(","); assert.ok(p.meals[1] !== pm[1] && p.meals[2] !== pm[2], "repeat " + x); prev = key;
}
console.log("2-week average", Math.round(sum / 28)); assert.ok(sum / 28 < 2500);
console.log("kebab day", dayPlan(["muesli", "kebab", "chickfries"]));
assert.equal(balance([{ eaten_on: "2026-12-07", kcal: 2700 }, { eaten_on: "2026-12-08", kcal: 2400 }], "2026-12-07", "2026-12-13").diff, 100);
console.log("ok");
