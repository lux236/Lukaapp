// Food counter: LL's fixed meals built from foods with label values (per 100 g).
// Targets and defaults agreed in the Fitness thread (2,500 kcal, 190 g protein, 2 meals + 1 snack).
export const TARGET = { kcal: 2500, protein: 190 };

// unit: grams by default; "pc" = pieces (g per piece), "bowl" = fixed portion
export const FOODS = {
  muesli: { name: "Protein muesli", kcal: 442, p: 29.2 },
  milk: { name: "Milk 1.5%", kcal: 47, p: 3.4, unit: "ml" },
  skyr: { name: "Skyr", kcal: 58, p: 10 },
  mince: { name: "Minced meat", kcal: 240, p: 17, est: true }, // estimate until LL adds the label
  passata: { name: "Passata", kcal: 24, p: 1.5, unit: "ml" },
  pasta: { name: "Pasta (dry)", kcal: 355, p: 12.5 },
  fries: { name: "Fries (frozen)", kcal: 137, p: 2.2 },
  toast: { name: "Toast", kcal: 279, p: 8.5 },
  chicken: { name: "Chicken (raw)", kcal: 103, p: 23 },
  cevap: { name: "Čevapčiči", kcal: 242, p: 16 },
  beans: { name: "Kidney beans", kcal: 117, p: 8.4 },
  tunaOil: { name: "Tuna in oil (small can)", kcal: 183, p: 24, unit: "pc", per: 52 },
  tunaJuice: { name: "Tuna in own juice (can)", kcal: 111, p: 26, unit: "pc", per: 150 },
  eggs: { name: "Eggs", kcal: 132, p: 12.1, unit: "pc", per: 50 },
  greens: { name: "Lettuce + tomato", kcal: 16, p: 1, unit: "bowl", per: 400 },
  oil: { name: "Oil (+ vinegar, salt)", kcal: 884, p: 0 },
};

// Coach plan (LL, 2026-12-12): the coach decides the day's 3 meals; LL just follows and ticks them.
// Eating window from ~15:00 (intermittent fasting). Each day ≈ 2,300–2,500 kcal and 180+ g protein.
export const MEALS = {
  muesli: { name: "Muesli, milk + skyr", icon: "🥣", parts: [{ f: "muesli", n: 120 }, { f: "milk", n: 300 }, { f: "skyr", n: 300 }] },
  tunabean: { name: "Tuna & bean salad", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "beans", n: 255 }, { f: "tunaJuice", n: 1 }, { f: "oil", n: 15 }] },
  chickbean: { name: "Chicken & bean salad", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "chicken", n: 200 }, { f: "beans", n: 255 }, { f: "oil", n: 10 }] },
  chickegg: { name: "Chicken & egg salad", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "chicken", n: 150 }, { f: "eggs", n: 4 }, { f: "oil", n: 10 }] },
  eggskyr: { name: "Egg salad + skyr", icon: "🥚", parts: [{ f: "greens", n: 1 }, { f: "eggs", n: 4 }, { f: "oil", n: 10 }, { f: "skyr", n: 300 }] },
  chickfries: { name: "Chicken with fries", icon: "🍗", parts: [{ f: "chicken", n: 300 }, { f: "fries", n: 400 }] },
  bolopasta: { name: "Bolognese with pasta", icon: "🍝", parts: [{ f: "mince", n: 150 }, { f: "passata", n: 125 }, { f: "pasta", n: 150 }] },
  bolofries: { name: "Bolognese with fries + skyr", icon: "🍟", parts: [{ f: "mince", n: 150 }, { f: "passata", n: 125 }, { f: "fries", n: 350 }, { f: "skyr", n: 200 }] },
  cevap: { name: "Čevapčiči with fries + skyr", icon: "🥙", parts: [{ f: "cevap", n: 240 }, { f: "fries", n: 200 }, { f: "skyr", n: 200 }] },
};
export const SLOTS = [
  { name: "First meal · ~15:00", opts: ["muesli"] },
  { name: "Second meal · ~18:00", opts: ["chickbean", "tunabean", "chickegg", "eggskyr"] },
  { name: "Last meal · ~21:00", opts: ["chickfries", "bolopasta", "bolofries", "cevap"] },
];
// two weekly templates, alternating by week; [second meal, last meal], Monday first.
// Tuna max 2x a week (mercury), čevapčiči 1x (fatty, less protein), low-protein dinners paired with high-protein salads.
const WEEKS = [
  [["chickbean", "bolopasta"], ["tunabean", "chickfries"], ["chickegg", "bolofries"], ["eggskyr", "chickfries"], ["chickbean", "cevap"], ["tunabean", "chickfries"], ["chickegg", "bolopasta"]],
  [["tunabean", "bolopasta"], ["eggskyr", "chickfries"], ["chickbean", "bolofries"], ["chickegg", "chickfries"], ["tunabean", "cevap"], ["chickbean", "chickfries"], ["chickegg", "bolopasta"]],
];
const day0 = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
// plan for a date "YYYY-MM-DD": meal ids for the 3 slots
export function planFor(d) {
  const n = day0(d), wd = (n + 3) % 7, wk = Math.floor((n + 3) / 7) % 2; // 1970-01-01 was a Thursday
  const [a, b] = WEEKS[wk][wd];
  return ["muesli", a, b];
}
export const grams = (part) => { const fd = FOODS[part.f]; return fd.per ? part.n * fd.per : part.n; };
export const partKcal = (part) => (grams(part) * FOODS[part.f].kcal) / 100;
export const partP = (part) => (grams(part) * FOODS[part.f].p) / 100;
export function mealTotals(parts) {
  return { kcal: Math.round(parts.reduce((s, p) => s + partKcal(p), 0)), protein: Math.round(parts.reduce((s, p) => s + partP(p), 0) * 10) / 10 };
}
export function amountLabel(part) {
  const fd = FOODS[part.f];
  if (fd.unit === "pc" || fd.unit === "bowl") return part.n + " × " + fd.name;
  return part.n + (fd.unit === "ml" ? " ml " : " g ") + fd.name;
}
export const isEstimate = (meal) => meal.parts.some((p) => FOODS[p.f].est);
export function amountShort(part) {
  const fd = FOODS[part.f];
  if (part.f === "greens") return "1 big bowl";
  if (part.f === "eggs") return part.n + " eggs";
  if (fd.unit === "pc") return part.n + (part.n === 1 ? " can" : " cans");
  return part.n + (fd.unit === "ml" ? " ml" : " g");
}
export function dayTotals(rows) {
  return { kcal: Math.round(rows.reduce((s, r) => s + Number(r.kcal || 0), 0)), protein: Math.round(rows.reduce((s, r) => s + Number(r.protein || 0), 0)) };
}
// balance over a period: only days with at least one entry count (an empty day = not logged, not "0 kcal")
export function balance(rows, from, to) {
  const days = {};
  for (const r of rows) if (r.eaten_on >= from && r.eaten_on <= to) (days[r.eaten_on] ||= []).push(r);
  const list = Object.keys(days).sort().map((d) => ({ day: d, ...dayTotals(days[d]) }));
  const kcal = list.reduce((s, d) => s + d.kcal, 0);
  return { days: list, logged: list.length, kcal, diff: kcal - TARGET.kcal * list.length };
}
