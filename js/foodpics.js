// Small food photos next to what was eaten (Fitness › Food plan). Two 4x4 sheets of photos: img/food/1.webp and 2.webp.
// To add a photo: put it in a free cell of a sheet, add its key here, and (for typed-in foods) a word in WORDS.
const SHEETS = [
  ["cevap", "chicken", "fries", "hazelRoll", "muesli", "skyr", "bolo", "greens", "cheese", "salami", "bread", "toast", "pizza", "kebab", "eggs", "tuna"],
  ["beans", "milk", "mince", "ketchup", "peas", "pate", "cake", "chips", "riceCake", "honey", "rice", "riceNoodles", "potato", "corn", "biscuits", "sweets"],
];
const SAME = { drySalami: "salami", tunaOil: "tuna", tunaJuice: "tuna", kefir: "milk", riceMilk: "milk", passata: "ketchup", pasta: "bolo", cream: "peas", vegMix: "peas", chickpeas: "corn" };
const POS = {}; SHEETS.forEach((s, n) => s.forEach((k, i) => { POS[k] = [n + 1, i % 4, i >> 2]; }));
const SKIP = ["oil", "milk", "tamari", "pasta"]; // never the picture of a whole meal
// foods typed in or saved by name: first match wins (Slovenian and English)
const WORDS = [[/kola[čc]|cake|torta|potica/i, "cake"], [/tortilla chips|čips|cips|chips|nachos/i, "chips"], [/keks|pi[šs]kot|biscuit|cookie/i, "biscuits"],
  [/[čc]okolad|chocolate|bonbon|candy|sweets|sladkar/i, "sweets"], [/[čc]evap/i, "cevap"], [/kebab/i, "kebab"], [/pi[šs][čc]an|chicken/i, "chicken"], [/krompir[čc]ek|pomfri|fries/i, "fries"],
  [/krompir|potato/i, "potato"], [/pizza|pica\b/i, "pizza"], [/skyr|jogurt|yogh?urt/i, "skyr"], [/m[uü]sli|muesli|kosmi[čc]/i, "muesli"], [/tuna/i, "tuna"], [/jajc|egg/i, "eggs"],
  [/solat|salad/i, "greens"], [/salam/i, "salami"], [/\bsir\b|cheese/i, "cheese"], [/toast/i, "toast"], [/kruh|bread/i, "bread"], [/bolo[gn]/i, "bolo"], [/fi[žz]ol|beans/i, "beans"], [/vaflji|rice cake/i, "riceCake"], [/\bri[žz]|\brice/i, "rice"], [/mleko|milk/i, "milk"]];
const key = (f) => (POS[f] ? f : SAME[f] || null);
/** Photo keys (0 to 2) for a food_log row. */
export function picsFor(r) {
  const meal = r.meal || "";
  if (meal.startsWith("party:")) return [];
  if (meal.startsWith("single:")) { const k = key(meal.slice(7)); if (k) return [k]; }
  const fs = (r.items || []).map((p) => p.f).filter(Boolean);
  const main = fs.length > 1 ? fs.filter((f) => !SKIP.includes(f)) : fs;
  // a salad shows its meat/fish first, then the greens
  const ks = [...new Set(main.map(key).filter(Boolean))].sort((a, b) => (a === "greens") - (b === "greens"));
  if (ks.length) return ks.includes("greens") ? [ks[0], "greens"].filter((k, i, a) => a.indexOf(k) === i) : ks.slice(0, 2);
  const w = WORDS.find(([re]) => re.test(r.name || "")); return w ? [w[1]] : [];
}
/** The photo tile of a food_log row; foods without a photo get an icon tile of the same size. */
export function foodPic(r) {
  const ks = picsFor(r);
  if (!ks.length) return `<span class="fpic none" aria-hidden="true">${(r.meal || "").startsWith("party:") ? "🎉" : "🍽️"}</span>`;
  return `<span class="fpic" aria-hidden="true">${ks.map((k) => { const [n, x, y] = POS[k]; return `<i style="background-image:url(img/food/${n}.webp);--x:${x};--y:${y}"></i>`; }).join("")}</span>`;
}
