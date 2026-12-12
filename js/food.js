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
  oil: { name: "Oil", kcal: 884, p: 0 },
};

// Fixed meals: one tap adds the whole meal with these amounts (n = g/ml, or pieces for pc/bowl).
// LL picks meals to land near the daily target; no editing of weights (LL's choice, 2026-12-12).
export const MEALS = [
  { id: "muesli", name: "Muesli with milk", icon: "🥣", parts: [{ f: "muesli", n: 100 }, { f: "milk", n: 300 }] },
  { id: "bolo-pasta", name: "Bolognese with pasta", icon: "🍝", parts: [{ f: "mince", n: 150 }, { f: "passata", n: 125 }, { f: "pasta", n: 120 }] },
  { id: "bolo-fries", name: "Bolognese with fries", icon: "🍟", parts: [{ f: "mince", n: 150 }, { f: "passata", n: 125 }, { f: "fries", n: 250 }] },
  { id: "chicken-fries", name: "Chicken with fries", icon: "🍗", parts: [{ f: "chicken", n: 250 }, { f: "fries", n: 200 }] },
  { id: "cevap", name: "Čevapčiči with fries", icon: "🥙", parts: [{ f: "cevap", n: 240 }, { f: "fries", n: 200 }] },
  { id: "salad", name: "Salad (lettuce, tomato, oil)", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "oil", n: 10 }] },
  { id: "eggs", name: "+ 4 eggs", icon: "🥚", add: true, parts: [{ f: "eggs", n: 4 }] },
  { id: "tuna-oil", name: "+ tuna in oil (small can)", icon: "🐟", add: true, parts: [{ f: "tunaOil", n: 1 }] },
  { id: "tuna-juice", name: "+ tuna in own juice (can)", icon: "🐟", add: true, parts: [{ f: "tunaJuice", n: 1 }] },
  { id: "chicken", name: "+ chicken 200 g", icon: "🍗", add: true, parts: [{ f: "chicken", n: 200 }] },
  { id: "beans", name: "+ beans (1 can)", icon: "🫘", add: true, parts: [{ f: "beans", n: 255 }] },
  { id: "skyr", name: "+ skyr (1 cup)", icon: "🥛", add: true, parts: [{ f: "skyr", n: 300 }] },
];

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
