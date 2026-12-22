// Food counter: LL's fixed meals built from foods with label values (per 100 g).
// Targets and defaults agreed in the Fitness thread (2,500 kcal, 190 g protein, 2 meals + 1 snack).
const TARGET_LL = { kcal: 2500, protein: 190 };
export let TARGET = TARGET_LL;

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
  bread: { name: "Bread", kcal: 250, p: 8.5, est: true }, // LL's loaf has no label (2026-12-22): typical white/mixed bread
  chicken: { name: "Chicken (raw)", kcal: 103, p: 23 },
  cevap: { name: "Čevapčiči", kcal: 238, p: 16.3 }, // Lidl / Mesarstvo Oblak 1 kg, label 2026-12-22
  beans: { name: "Kidney beans", kcal: 117, p: 8.4 },
  tunaOil: { name: "Tuna in oil (small can)", kcal: 183, p: 24, unit: "pc", per: 52 },
  tunaJuice: { name: "Tuna in own juice (can)", kcal: 111, p: 26, unit: "pc", per: 150 },
  eggs: { name: "Eggs", kcal: 132, p: 12.1, unit: "pc", per: 50 },
  greens: { name: "Lettuce + tomato", kcal: 16, p: 1, unit: "bowl", per: 400 },
  ketchup: { name: "Ketchup", kcal: 102, p: 1.2 },
  peas: { name: "Peas (Freshona can, drained)", kcal: 59, p: 4.3 },
  // LL's smetanova omaka = Pilos cooking cream 10% (123 kcal / 3.1 g per 100 ml) + Freshona peas (140 g drained, 59 kcal / 4.3 g):
  // one batch = 500 ml cream + 1 can peas = 640 g, 698 kcal, 21.5 g protein -> 109 kcal / 3.4 g per 100 g of sauce
  // LL's portion (250 ml cream + 140 g peas = 390 g, 391 kcal, 13.8 g protein) -> 100 kcal / 3.5 g per 100 g
  cream: { name: "Cream sauce with peas", kcal: 100, p: 3.5 },
  // toast meal (LL 2026-12-13): air-fried toast + Nixe tuna pâté + cheese + salami; cheese/salami are estimates until labels
  pate: { name: "Nixe tuna pâté", kcal: 291, p: 13.1 },
  cheese: { name: "Cheese (slices)", kcal: 370, p: 25, slice: 20 }, // Milbona Gouda slices (Lidl), label 2026-12-21
  salami: { name: "Salami", kcal: 400, p: 20, est: true },
  // pizza meal (LL 2026-12-15): pizza + always 100 g added cheese + 50 g dry salami; pizza = generic frozen margherita, LL: ~300 g frozen (280 g baked) until LL sends its label
  pizza: { name: "Pizza", kcal: 204, p: 8.6, unit: "pc", per: 300 }, // Lidl frozen pizza, 300 g, label 2026-12-21
  hazelRoll: { name: "Hazelnut rolls", kcal: 498, p: 4.5, unit: "pc", per: 6.6 }, // Haselnuss Röllchen (Lidl), label 2026-12-22, 1 roll 6.6 g = 33 kcal
  drySalami: { name: "Dry salami", kcal: 393, p: 28.5 }, // LL always says grams (no slice count) // Celjske mesnine Domača salama, label 2026-12-21
  oil: { name: "Oil (+ vinegar, salt)", kcal: 884, p: 0 },
  // her foods (2nd profile, 2026-12-15): generic values marked est until her labels arrive
  riceCake: { name: "Rice cakes", kcal: 387, p: 8, unit: "pc", per: 7.5, est: true },
  honey: { name: "Honey", kcal: 304, p: 0.3 },
  kefir: { name: "Kefir", kcal: 60, p: 3.5, est: true },
  riceNoodles: { name: "Rice noodles (dry)", kcal: 360, p: 6, est: true },
  rice: { name: "Rice, cooked (pouch)", kcal: 150, p: 3, est: true },
  vegMix: { name: "Frozen vegetables", kcal: 30, p: 2, est: true },
  tamari: { name: "Tamari (gluten-free soy sauce)", kcal: 60, p: 10, unit: "ml", est: true },
  potato: { name: "Potatoes", kcal: 77, p: 2 },
  corn: { name: "Corn (can)", kcal: 80, p: 2.5, est: true },
  chickpeas: { name: "Chickpeas (can)", kcal: 120, p: 7, est: true },
  riceMilk: { name: "Rice milk", kcal: 50, p: 0.1, unit: "ml", est: true },
};

// Coach plan (LL, 2026-12-12/13): the coach decides the day's meals; LL can change any meal for another one of the same slot.
// Eating window from ~15:00. Chicken/čevapčiči are cooked once a day (air fryer) and shared between meals.
// Eggs are never required (LL only has boiled eggs ~40% of the time): salads offer "+ 4 boiled eggs".
// Skyr is not part of a meal: one daily amount in whole 300 g cups tops protein up.
export const MEALS = {
  muesli: { name: "Muesli with milk", icon: "🥣", parts: [{ f: "muesli", n: 160 }, { f: "milk", n: 300 }] },
  chickfries: { name: "Chicken with fries", icon: "🍗", parts: [{ f: "chicken", n: 300 }, { f: "fries", n: 300 }], adds: ["cream", "ketchup"] },
  bolopasta: { name: "Bolognese with pasta", icon: "🍝", parts: [{ f: "bolo", n: 300, bowl: 1 }, { f: "pasta", n: 50 }] },
  bolofries: { name: "Bolognese with fries", icon: "🍟", parts: [{ f: "bolo", n: 300, bowl: 1 }, { f: "fries", n: 130 }], adds: ["ketchup"] },
  cevapfries: { name: "Čevapčiči with fries", icon: "🥙", parts: [{ f: "cevap", n: 240 }, { f: "fries", n: 100 }], adds: ["ketchup"] },
  chickS: { name: "Chicken salad", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "chicken", n: 300 }, { f: "oil", n: 15 }], adds: ["beans", "eggs"] },
  chickbeanS: { name: "Chicken & bean salad", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "chicken", n: 300 }, { f: "beans", n: 255 }, { f: "oil", n: 10 }], adds: ["eggs"] },
  cevapS: { name: "Čevapčiči with salad", icon: "🥙", parts: [{ f: "greens", n: 1 }, { f: "cevap", n: 240 }, { f: "oil", n: 10 }], adds: ["beans"] },
  tunabeanS: { name: "Tuna & bean salad", icon: "🐟", parts: [{ f: "greens", n: 1 }, { f: "tunaJuice", n: 1 }, { f: "beans", n: 255 }, { f: "oil", n: 15 }], adds: ["eggs"] },
  kebab: { name: "Student meal: chicken kebab", icon: "🌯", parts: [{ f: "kebab", n: 1 }] },
  toast: { name: "Quick: toast with pâté, cheese, salami", icon: "🥪", parts: [{ f: "toast", n: 110 }, { f: "pate", n: 95 }, { f: "cheese", n: 40 }, { f: "salami", n: 40 }] },
  pizza: { name: "Pizza + cheese + dry salami", icon: "🍕", parts: [{ f: "pizza", n: 1 }, { f: "cheese", n: 100 }, { f: "drySalami", n: 50 }] },
  quick: { name: "Quick: skyr + muesli", icon: "⏱️", parts: [{ f: "skyr", n: 300 }, { f: "muesli", n: 80 }] },
  // ---- her meals (2nd profile): gluten-free, low lactose, nothing prepared days ahead ----
  // her plan restarted 2026-12-15 (LL): only this meal for now; the l_* meals below are kept as backup, not shown
  l_rc: { name: "Rice cakes", icon: "🍚", parts: [{ f: "riceCake", n: 5 }], adds: ["kefir", "l_cheese", "l_honey", "l_pate", "l_tuna", "l_boiled"] },
  l_salad: { name: "Salad with chicken and beans", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "chicken", n: 200 }, { f: "beans", n: 75 }, { f: "oil", n: 10 }] }, // beans: she eats ~30% of a 255 g can (LL 2026-12-15)
  l_eggs: { name: "Fried eggs + rice cakes", icon: "🍳", parts: [{ f: "eggs", n: 3 }, { f: "riceCake", n: 4 }], adds: ["egg1", "coffee"] },
  l_noodle: { name: "Rice noodle box: chicken + vegetables", icon: "🍜", parts: [{ f: "riceNoodles", n: 100 }, { f: "chicken", n: 200 }, { f: "vegMix", n: 250 }, { f: "tamari", n: 15 }] },
  l_bowl: { name: "Rice bowl: chicken, beans, corn", icon: "🍚", parts: [{ f: "rice", n: 250 }, { f: "chicken", n: 150 }, { f: "beans", n: 100 }, { f: "corn", n: 50 }, { f: "cheese", n: 20 }] },
  l_tray: { name: "Air-fryer tray: potatoes, chicken, vegetables", icon: "🥔", parts: [{ f: "potato", n: 400 }, { f: "chicken", n: 200 }, { f: "vegMix", n: 250 }, { f: "oil", n: 5 }] },
  l_nocook: { name: "No-cook box: rice cakes, tuna, cheese, vegetables", icon: "🥡", parts: [{ f: "riceCake", n: 6 }, { f: "tunaJuice", n: 1 }, { f: "cheese", n: 50 }, { f: "greens", n: 1 }] },
  l_tunaskyr: { name: "Tuna with skyr + rice cakes", icon: "🐟", parts: [{ f: "tunaJuice", n: 1 }, { f: "skyr", n: 250 }, { f: "riceCake", n: 6 }, { f: "cheese", n: 30 }] },
  l_rcch: { name: "Rice cakes with cheese and honey + kefir", icon: "🍯", parts: [{ f: "riceCake", n: 6 }, { f: "cheese", n: 40 }, { f: "honey", n: 25 }, { f: "kefir", n: 150 }], adds: ["coffee"] },
  l_boiled: { name: "Boiled eggs + rice cakes + kefir", icon: "🥚", parts: [{ f: "eggs", n: 3 }, { f: "riceCake", n: 4 }, { f: "kefir", n: 150 }], adds: ["coffee"] },
  l_chickfries: { name: "Chicken with fries and salad", icon: "🍗", parts: [{ f: "chicken", n: 200 }, { f: "fries", n: 250 }, { f: "greens", n: 1 }, { f: "oil", n: 10 }] },
  l_chickcream: { name: "Chicken in cream sauce with peas + rice noodles", icon: "🍲", parts: [{ f: "chicken", n: 200 }, { f: "cream", n: 150 }, { f: "riceNoodles", n: 90 }] },
  l_chicknoodle: { name: "Rice noodles with chicken", icon: "🍜", parts: [{ f: "riceNoodles", n: 100 }, { f: "chicken", n: 200 }, { f: "vegMix", n: 250 }, { f: "tamari", n: 15 }] },
  l_chickS: { name: "Chicken salad with beans + rice", icon: "🥗", parts: [{ f: "greens", n: 1 }, { f: "chicken", n: 200 }, { f: "beans", n: 100 }, { f: "rice", n: 200 }, { f: "oil", n: 10 }], adds: ["corn", "chickpeas"] },
  l_bolo: { name: "Bolognese with rice noodles", icon: "🍝", parts: [{ f: "bolo", n: 300, bowl: 1 }, { f: "riceNoodles", n: 80 }] },
  l_cevap: { name: "Čevapčiči with fries and salad", icon: "🥙", parts: [{ f: "cevap", n: 160 }, { f: "fries", n: 250 }, { f: "greens", n: 1 }] },
};
// LL 2026-12-13: cream sauce replaces part of the fries so the meal keeps its calories (cut fries, not chicken: protein stays)
// 150 g sauce ≈ 195 kcal ≈ 140 g fries; protein: fries -3 g, sauce +4.5 g
// fries taken off = same kcal as the sauce portion (ADDS.cream), rounded to 10 g
export const creamFriesCut = () => Math.round((partKcal(ADDS.cream.part) / FOODS.fries.kcal) * 10) * 10;
export function withCream(parts) { const cut = creamFriesCut(); return parts.map((p) => (p.f === "fries" ? { ...p, n: Math.max(0, p.n - cut) } : p)); }
// what gets cooked: meals of the same family share one batch (LL cooks once and eats it in both evening meals)
export const FAMILY = { chickfries: "chicken", chickS: "chicken", chickbeanS: "chicken", bolopasta: "bolo", bolofries: "bolo", cevapfries: "cevap", cevapS: "cevap" };
// optional extras on a meal: one tap logs them as extra food (per meal)
export const ADDS = {
  egg1: { name: "1 more egg", part: { f: "eggs", n: 1 } },
  coffee: { name: "coffee with rice milk", part: { f: "riceMilk", n: 150 } },
  kefir: { name: "small kefir", part: { f: "kefir", n: 150 } },
  l_cheese: { name: "cheese, 5 slices (~100 g)", part: { f: "cheese", n: 100 } },
  l_honey: { name: "honey 20 g", part: { f: "honey", n: 20 } },
  l_pate: { name: "tuna pâté (1 can)", part: { f: "pate", n: 95 } },
  l_tuna: { name: "tuna in own juice (1 can)", part: { f: "tunaJuice", n: 1 } },
  l_boiled: { name: "3 boiled eggs", part: { f: "eggs", n: 3 } },
  corn: { name: "corn 50 g", part: { f: "corn", n: 50 } },
  chickpeas: { name: "chickpeas 80 g", part: { f: "chickpeas", n: 80 } },
  // LL 2026-12-13: per day 250 ml cream + 1 whole can of peas (140 g), split over the 2 chicken meals = 195 g sauce, ~195 kcal per meal
  cream: { name: "cream sauce with peas", part: { f: "cream", n: 195 } },
  beans: { name: "beans (1 can)", part: { f: "beans", n: 255 } },
  eggs: { name: "4 boiled eggs", part: { f: "eggs", n: 4 } },
  ketchup: { name: "ketchup 30 g", part: { f: "ketchup", n: 30 } },
};
const EVENING = ["chickfries", "bolopasta", "bolofries", "cevapfries", "chickS", "chickbeanS", "cevapS", "tunabeanS", "kebab", "toast", "pizza", "quick"];
const SLOTS_LL = [
  { name: "First meal · ~15:00", opts: ["muesli"] },
  { name: "Second meal · ~18:00", opts: EVENING },
  { name: "Last meal · ~21:00", opts: EVENING },
];
// LL (2026-12-13): one cooked dish a day (chicken, bolognese or čevapčiči), eaten in BOTH evening meals so it's cooked once.
// Two alternating weeks, Monday first; never the same dish two days in a row (also across weeks); čevapčiči 1x a week (fatty).
// C = chicken with fries, B = bolognese (pasta, fries on the 2nd one of the week), V = čevapčiči
const C = ["chickfries", "chickfries"], BP = ["bolopasta", "bolopasta"], BF = ["bolofries", "bolofries"], V = ["cevapfries", "cevapfries"];
export let SLOTS = SLOTS_LL;
const L_OPTS = ["l_rc", "l_salad"];
const SLOTS_L = [{ name: "Meal 1", opts: L_OPTS }, { name: "Meal 2", opts: L_OPTS }];
const SLOTS_L_OLD = [ // backup of her first plan (before the 2026-12-15 restart)
  { name: "Breakfast · ~7:00", opts: ["l_eggs", "l_boiled"] },
  { name: "To take along · midday", opts: ["l_noodle", "l_bowl", "l_tray", "l_nocook", "l_tunaskyr"] },
  { name: "Snack · afternoon", opts: ["l_rcch", "l_boiled", "l_tunaskyr"] },
  { name: "Dinner · evening", opts: ["l_chickfries", "l_chickcream", "l_chicknoodle", "l_chickS", "l_bolo", "l_cevap", "l_noodle", "l_tray"] },
];
const TARGET_L = { kcal: 2400, protein: 120 }; // ~2,500-2,600 burned now (12 h dance + 3x gym, 15 h standing); start a bit lower, raise from late Jan (season)
export const HER_ID = "28365b8a-f586-4c84-9187-7d702a6bac9c";
let who = "ll";
export const coachWho = () => who;
// pick whose plan the app shows (LL = default; her profile gets her own meals and targets)
export function setCoachProfile(id) { who = id === HER_ID ? "l" : "ll"; TARGET = who === "l" ? TARGET_L : TARGET_LL; SLOTS = who === "l" ? SLOTS_L : SLOTS_LL; }
const WEEKS = [
  [C, BP, C, V, C, BF, C],
  [BP, C, BF, C, V, C, BP],
];
// changing one evening meal to a cooked dish of another family changes the other evening meal too (one batch a day)
export function pickMeal(meals, i, id) {
  const out = [...meals]; if (who === "l") { out[i] = id; return out; } out[i] = id; const j = i === 1 ? 2 : i === 2 ? 1 : -1;
  if (j > 0 && FAMILY[id] && FAMILY[out[j]] !== FAMILY[id]) out[j] = id;
  return out;
}
const day0 = (d) => Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 864e5;
const llPlan = (d) => { const n = day0(d); return ["muesli", ...WEEKS[Math.floor((n + 3) / 7) % 2][(n + 3) % 7]]; }; // 1970-01-01 = Thursday
// her day: dinner follows Luka's dish of the day (they eat dinner together), lunch box rotates
const L_LUNCH = ["l_noodle", "l_bowl", "l_tray", "l_nocook", "l_tunaskyr", "l_noodle", "l_bowl"];
const L_CHICKEN = ["l_chickfries", "l_chickcream", "l_chicknoodle", "l_chickS"];
function lPlan(d) {
  const n = day0(d), fam = FAMILY[llPlan(d)[1]];
  const dinner = fam === "bolo" ? "l_bolo" : fam === "cevap" ? "l_cevap" : L_CHICKEN[Math.floor(n / 2) % L_CHICKEN.length];
  let lunch = L_LUNCH[(n + 3) % 7]; if ((lunch === "l_noodle" && dinner === "l_chicknoodle")) lunch = "l_tray";
  return ["l_eggs", lunch, n % 3 === 0 ? "l_boiled" : "l_rcch", dinner];
}
void lPlan; void SLOTS_L_OLD; // old plan kept for reference
export function plannedMeals(d) { return who === "l" ? ["l_rc", "l_salad"] : llPlan(d); }
// what to cook today: totals of chicken / čevapčiči across the day's meals, bolognese per bowl
export function cookList(meals) {
  const sum = {}; for (const id of meals) for (const p of MEALS[id].parts) if (["chicken", "cevap", "bolo"].includes(p.f)) (sum[p.f] ||= []).push(p.n);
  const out = [];
  if (sum.chicken) out.push({ k: "chicken", g: sum.chicken.reduce((a, b) => a + b, 0) });
  if (sum.cevap) out.push({ k: "cevap", g: sum.cevap.reduce((a, b) => a + b, 0) });
  if (sum.bolo) out.push({ k: "bolo", g: sum.bolo[0] });
  return out;
}
// full plan for a list of 3 meal ids: skyr (g) in whole cups, kcal and protein for the day
export function dayPlan(meals) {
  const t = meals.map((id) => mealTotals(MEALS[id].parts));
  const p = t.reduce((a, x) => a + x.protein, 0), k = t.reduce((a, x) => a + x.kcal, 0);
  const skyr = who === "l" ? 0 : 300 * Math.min(2, Math.max(0, Math.ceil((TARGET.protein - 5 - p) / 30)));
  return { meals, cook: cookList(meals), skyr, kcal: Math.round(k + skyr * 0.58), protein: Math.round(p + skyr * 0.1) };
}
export const planFor = (d) => dayPlan(plannedMeals(d));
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
  if (part.f === "riceCake" || part.f === "hazelRoll") return part.n + " pcs";
  if (part.f === "pizza") return part.n + (part.n === 1 ? " pizza" : " pizzas");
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
