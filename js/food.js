// Food counter: LL's fixed meals built from foods with label values (per 100 g).
// Targets and defaults agreed in the Fitness thread (2,500 kcal, 190 g protein, 2 meals + 1 snack).
export const TARGET = { kcal: 2500, protein: 190 };

// unit: grams by default; "pc" = pieces (g per piece), "bowl" = fixed portion
export const FOODS = {
  muesli: { name: "Protein muesli", kcal: 442, p: 29.2 },
  milk: { name: "Milk 1.5%", kcal: 47, p: 3.4, unit: "ml" },
  skyr: { name: "Skyr", kcal: 58, p: 10 },
  mince: { name: "Minced meat", kcal: 240, p: 17, est: true }, // estimate until LL adds the label
  // LL's pan bolognese (1 kg mince + 1 l passata + oil, sometimes beans) ≈ 2.8 kcal total / ~1.75 kg cooked; estimate, weighed in the bowl
  bolo: { name: "Bolognese, cooked", kcal: 160, p: 10.5, est: true },
  kebab: { name: "Chicken kebab (student meal)", kcal: 800, p: 45, unit: "pc", per: 100, est: true }, // per piece, rough estimate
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

// Coach plan (LL, 2026-12-12): the coach decides the day's meals; LL just follows and ticks them.
// Eating window from ~15:00. Cook once, eat twice: one batch (chicken/čevapčiči) is split in halves for the 2 later meals.
// Eggs are never required (LL only has boiled eggs ~40% of the time): the salad card offers "+ 4 boiled eggs".
// Skyr is not part of a meal: the app shows one daily amount that tops protein up to the target.
export const MEALS = {
  muesli: { name: "Muesli with milk", icon: "🥣", parts: [{ f: "muesli", n: 170 }, { f: "milk", n: 300 }] },
  chickbeanS: { name: "Chicken & bean salad", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "chicken", n: 250, half: 1 }, { f: "beans", n: 255 }, { f: "oil", n: 10 }] },
  chicktoastS: { name: "Chicken salad", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "chicken", n: 250, half: 1 }, { f: "oil", n: 10 }] },
  tunabeanS: { name: "Tuna & bean salad", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "tunaJuice", n: 1 }, { f: "beans", n: 255 }, { f: "oil", n: 15 }] },
  cevapS: { name: "Čevapčiči with salad", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "cevap", n: 240, half: 1 }, { f: "oil", n: 10 }] },
  kebab: { name: "Student meal: chicken kebab", icon: "🌯", parts: [{ f: "kebab", n: 1 }] },
  chickfries: { name: "Chicken with fries", icon: "🍗", parts: [{ f: "chicken", n: 250, half: 1 }, { f: "fries", n: 300 }] },
  chickfries2: { name: "Chicken with fries", icon: "🍗", parts: [{ f: "chicken", n: 250, half: 1 }, { f: "fries", n: 450 }] },
  chickfriesS: { name: "Chicken, fries + salad", icon: "🍗", parts: [{ f: "chicken", n: 250 }, { f: "fries", n: 100 }, { f: "greens", n: 1 }, { f: "oil", n: 10 }] },
  bolopasta: { name: "Bolognese with pasta", icon: "🍝", parts: [{ f: "bolo", n: 300, bowl: 1 }, { f: "pasta", n: 60 }] },
  cevapfries: { name: "Čevapčiči with fries", icon: "🥙", parts: [{ f: "cevap", n: 240, half: 1 }, { f: "fries", n: 100 }] },
};
export const SLOTS = [{ name: "First meal · ~15:00" }, { name: "Second meal · ~18:00" }, { name: "Last meal · ~21:00" }];
// day types: [second meal, last meal, what to cook]; low-protein bolognese only once a day, tuna max 2x/week, čevapčiči 1x/week
export const DAYS = {
  chicken: { meals: ["chickbeanS", "chickfries"], cook: "Air-fry 500 g raw chicken: half for each meal." },
  chicktoast: { meals: ["chicktoastS", "chickfries2"], cook: "Air-fry 500 g raw chicken: half for each meal." },
  bolo: { meals: ["tunabeanS", "bolopasta"], cook: "Bolognese day: weigh 300 g in your bowl." },
  cevap: { meals: ["cevapS", "cevapfries"], cook: "Air-fry 1 pack of čevapčiči (480 g): half for each meal.", skyr: 300 }, // fatty day: 1 cup keeps kcal in range
};
// school days: the second meal can be the student kebab; the evening then needs its own chicken
export const STUDENT = { meals: ["kebab", "chickfriesS"], cook: "Air-fry 250 g raw chicken for the evening." };
// two weekly templates, alternating by week, Monday first
const WEEKS = [
  ["chicken", "bolo", "bolo", "chicktoast", "cevap", "chicken", "chicktoast"],
  ["chicktoast", "bolo", "bolo", "chicken", "cevap", "chicktoast", "chicken"],
];
const day0 = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
export function dayType(d) { const n = day0(d); return WEEKS[Math.floor((n + 3) / 7) % 2][(n + 3) % 7]; } // 1970-01-01 = Thursday
// full plan for a date: { meals: [3 ids], cook, skyr (g), kcal, protein }
export function planFor(d, student = false) {
  const day = student ? STUDENT : DAYS[dayType(d)], meals = ["muesli", ...day.meals];
  const t = meals.map((id) => mealTotals(MEALS[id].parts));
  const p = t.reduce((a, x) => a + x.protein, 0), k = t.reduce((a, x) => a + x.kcal, 0);
  // skyr in whole cups of 300 g (LL eats a full cup): at least 1, at most 2 (within 5 g of the target is enough)
  const skyr = day.skyr || 300 * Math.min(2, Math.max(1, Math.ceil((TARGET.protein - 5 - p) / 30)));
  return { meals, cook: day.cook, skyr, kcal: Math.round(k + skyr * 0.58), protein: Math.round(p + skyr * 0.1) };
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
  if (part.f === "kebab") return "1";
  if (part.half) return part.n + " g (half)";
  if (part.bowl) return part.n + " g in the bowl";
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

// Party: one tap, rough estimate for the whole party (pizza, snacks, sweets, a drink or two). LL won't log party food item by item.
export const PARTY = [
  { id: "light", name: "Light party", kcal: 800, p: 25 },
  { id: "normal", name: "Normal party", kcal: 1500, p: 45 },
  { id: "big", name: "Big party", kcal: 2500, p: 70 },
];
