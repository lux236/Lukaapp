import { createStore, INCOME_CATEGORIES } from "./store.js?v=166";
import { parseReceipt, parseSpar, itemKey, pdfPageText } from "./receipt.js?v=164";
import { buildPlan, planTotal, Timer, mmss, READY } from "./hiit.js?v=121";
import { EXERCISES, RepSession } from "./reps.js?v=121";
import { WEEK_GOAL, SESSIONS, RULES, SPRINT, weekCount, nextSession, stepOf, setsFor, atTop, dueDates, daysBetween } from "./train.js?v=121";
import { TARGET, MEALS, ADDS, SLOTS, PARTY, planFor, plannedMeals, pickMeal, withCream, dayPlan, mealTotals, amountLabel, amountShort, isEstimate, dayTotals, balance, FOODS, setCoachProfile, coachWho } from "./food.js?v=136";
import { foodPic } from "./foodpics.js?v=135";
import { t, plural, locale, getLang, setLang } from "./i18n.js?v=166";
import { GUIDES, ENGINE_LAYOUT } from "./carguide.js?v=121";
import { DEFAULT_COINS, METALS, RANGES, markets, cachedMarkets, history as priceHistory, search, sparkSvg, chartSvg, CH } from "./charts.js?v=121";
import { sortLines, sortZones, inZone, dcaAt, nextBuy, usd, parsePrice, STARTER } from "./bot.js?v=121";
import { loadLib, mountBotChart } from "./botchart.js?v=121";
import { listen } from "./voice.js?v=140";
import { dragon } from "./dragon.js?v=146";

const RECOVERY = /type=recovery/.test(location.hash); // opened from a "reset password" email (read before Supabase clears the hash)
const store = createStore();
const $app = document.getElementById("app");
const S = { screen: "home", period: "month", sheet: null, expandCat: null, profile: null, cats: [], exps: [], rules: [], authMode: "in", review: null, jarrev: null, jarPayers: [], scan: null, fin: "exp", incs: [], evs: [], recs: [], wos: [], todos: [], cars: [], carLogs: [], wishes: [], ideas: [], bd: "note", news: { items: null, topic: "all", scat: "all", open: {}, err: null }, ai: { items: null, kind: "all", open: {}, err: null }, study: { exams: null, docs: [], exam: null, doc: null, err: null }, carPart: "engine", carMode: "d", job: null, jobOpen: false, hoodSel: null, fuseBox: "engine", fuseSel: null, fuseQ: "", cal: null, run: null, jar: null, jarDeps: [], jarRecs: [], lidl: [], lidlStatus: null, chart: { data: null, err: null, sel: null, range: "7", pts: null }, bot: { coins: [], lines: [], trades: [], status: null, data: null, err: null, sel: null, pts: null, herr: null } };

const ICON = {
  mic: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  news: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="15" height="16" rx="2"/><path d="M18 8h3v10a2 2 0 0 1-2 2"/><path d="M7 8h7M7 12h7M7 16h4"/></svg>',
  study: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7l10-4 10 4-10 4z"/><path d="M6 9v5c0 1.7 2.7 3 6 3s6-1.3 6-3V9"/><path d="M22 7v6"/></svg>',
  cal: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  exp: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 10h20M6 15h4"/></svg>',
  car: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16v-3l2-5h14l2 5v3z"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/></svg>',
  wish: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11h11L21 7H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>',
  bot: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 14h.01M15 14h.01"/></svg>',
  chart: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 6-7"/></svg>',
  idea: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  ai: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  work: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 13h18"/></svg>',
  mail: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 7l9 6 9-6"/></svg>',
  fit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/></svg>',
};

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const eur = (n) => new Intl.NumberFormat("sl-SI", { style: "currency", currency: S.profile?.currency || "EUR" }).format(Number(n) || 0);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => iso(new Date());
const fmtDate = (s) => new Date(s + "T12:00:00").toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
const fmtDay = (s) => { const d = new Date(s + "T12:00:00"); return s === today() ? t("Today") : d.toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" }); };
function toast(msg) { const el = document.getElementById("toast"); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2200); }

const PERIODS = {
  month: ["This month", () => { const d = new Date(); return [iso(new Date(d.getFullYear(), d.getMonth(), 1)), today()]; }],
  last: ["Last month", () => { const d = new Date(); return [iso(new Date(d.getFullYear(), d.getMonth() - 1, 1)), iso(new Date(d.getFullYear(), d.getMonth(), 0))]; }],
  lastyear: ["12 months", () => { const d = new Date(); return [iso(new Date(d.getFullYear() - 1, d.getMonth(), d.getDate() + 1)), today()]; }],
  custom: ["Choose dates", () => [S.from || iso(new Date(new Date().getFullYear(), new Date().getMonth(), 1)), S.to || today()]],
};

const catById = (id) => S.cats.find((c) => c.id === id);
const topOf = (id) => { let c = catById(id); while (c && c.parent_id) c = catById(c.parent_id); return c; };
const isInc = (c) => c.kind === "income"; // rows without kind (older data) are expense categories
const parents = () => S.cats.filter((c) => !c.parent_id && !isInc(c)).sort((a, b) => a.sort_order - b.sort_order);
const incCats = () => S.cats.filter(isInc).sort((a, b) => a.sort_order - b.sort_order);
const kids = (pid) => S.cats.filter((c) => c.parent_id === pid).sort((a, b) => a.sort_order - b.sort_order);
// default category names (Food, Dairy…) are shown in the chosen language; names you typed yourself stay as they are
const cn = (c) => (c ? t(c.name) : "");
const catLabel = (id) => { const c = catById(id); if (!c) return t("Uncategorised"); const p = c.parent_id && catById(c.parent_id); return p ? `${cn(p)} › ${cn(c)}` : cn(c); };

// One-time switch from the first (long) category list to LL's chosen list.
// Keeps Food and Other, turns Fuel into the top-level Gas category, removes the rest.
async function migrateOldCategories() {
  const top = (n) => S.cats.find((c) => !c.parent_id && !isInc(c) && c.name === n);
  if (!top("Transport") && !top("Home supplies")) return false;
  const food = top("Food"), other = top("Other");
  const fuel = S.cats.find((c) => c.name === "Fuel");
  if (fuel) await store.updateCategory(fuel.id, { parent_id: null, name: "Gas", color: "#c7772a", sort_order: 1 });
  for (const c of S.cats.filter((c) => !c.parent_id && !isInc(c) && ![food?.id, other?.id, fuel?.id].includes(c.id))) await store.deleteCategory(c.id);
  if (food) {
    for (const c of S.cats.filter((c) => c.parent_id === food.id)) await store.deleteCategory(c.id);
    await store.updateCategory(food.id, { sort_order: 0, color: "#1f7a5a" });
    const subs = ["Meat", "Dairy", "Drinks", "Carbs", "Spices", "Sweets", "Fruit/veggies"];
    for (let i = 0; i < subs.length; i++) await store.addCategory({ name: subs[i], parent_id: food.id, color: "#1f7a5a", sort_order: i });
  }
  if (!fuel) await store.addCategory({ name: "Gas", parent_id: null, color: "#c7772a", sort_order: 1 });
  await store.addCategory({ name: "Rent", parent_id: null, color: "#3d6fd1", sort_order: 2 });
  await store.addCategory({ name: "Supplies", parent_id: null, color: "#9b59b6", sort_order: 3 });
  if (other) await store.updateCategory(other.id, { sort_order: 4, color: "#8a8f8c" });
  return true;
}

// One-time: give existing profiles the income categories (Salary, Other). Idempotent.
async function ensureIncomeCategories() {
  if (incCats().length) return false;
  try {
    for (let i = 0; i < INCOME_CATEGORIES.length; i++) {
      const [name, color] = INCOME_CATEGORIES[i];
      await store.addCategory({ name, parent_id: null, color, sort_order: i, kind: "income" });
    }
  } catch (e) { console.error("income categories", e); }
  return true;
}

// a "work only" login (work phone) sees just Delo: nothing else is loaded or shown
const workOnly = () => !!S.profile?.work_only;
async function load(keepScreen) {
  S.profile = store.takeProfile?.() || await store.getProfile(); // init() already read it: saves one round trip
  setCoachProfile(S.profile?.id); // 2nd person gets her own meal plan (js/food.js)
  if (S.profile?.lang) setLang(S.profile.lang);
  else if (S.profile) { try { S.profile = await store.updateProfile({ lang: getLang() }); } catch (e) { console.error("lang", e); } }
  if (workOnly()) {
    S.screen = S.screen === "worklead" ? "worklead" : "work";
    await loadWork();
    try { S.push = await pushState(); } catch (e) { S.push = "unsupported"; }
    syncPush();
    return;
  }
  if (!keepScreen) restoreScreen(); // before anything renders, so a refresh stays on the same section
  // Everything below is fetched at the same time (it used to be ~30 requests one after another,
  // which made the app slow to open on a phone). Each part keeps its own fallback on error.
  const soft = (p, what, fb) => p.catch((e) => { console.error(what, e); return fb; });
  const catsP = (async () => {
    S.cats = await store.categories();
    if (await migrateOldCategories()) S.cats = await store.categories();
    if (await ensureIncomeCategories()) S.cats = await store.categories();
  })();
  const recsP = soft(store.recurring(), "recurring", null);
  const expsP = store.expenses(null, null);
  const rest = Promise.all([
    soft(store.incomes(), "incomes", []).then((v) => { S.incs = v; }),
    soft(store.events(), "events", []).then((v) => { S.evs = v; }),
    soft(Promise.all([store.cars(), store.carLogs()]), "car", [[], []]).then(([c, l]) => { S.cars = c; S.carLogs = l; try { S.carId = localStorage.getItem("lukaapp-car"); } catch (e) {} }),
    soft(store.wishes(), "wishlist", []).then((v) => { S.wishes = v; }),
    soft(store.ideas(), "ideas", []).then((v) => { S.ideas = v; }),
    loadMail(),
    loadBot().then(() => loadBotMarkets()),
    soft(store.todos(), "todos", []).then((v) => { S.todos = v; }),
    soft(store.workouts(), "workouts", []).then((v) => { S.wos = v; }),
    soft(store.foodLog(iso(new Date(Date.now() - 62 * 864e5))), "food", []).then((v) => { S.food = v; }),
    soft(store.myFoods(), "my foods", []).then((v) => { S.myFoods = v; }),
    soft(store.needs(), "coach needs", []).then((v) => { S.needs = v; }),
    store.rules().then((v) => { S.rules = v; }),
    soft(store.jar(), "jar", null).then((v) => { S.jar = v; }),
    pushState().catch(() => "unsupported").then((v) => { S.push = v; syncPush(); }),
  ]);
  loadNews().then(() => { if (S.screen === "home") quietRender(); saveSnap(); }); // latest story on Home
  loadAi().then(() => { if (S.screen === "home") quietRender(); saveSnap(); });
  loadWork().then(() => { if (S.screen === "home") quietRender(); saveSnap(); }); // next call on Home
  await catsP;
  S.recs = (await recsP) || S.recs || [];
  S.exps = await expsP;
  try { if (await catchUpRecurring()) S.exps = await store.expenses(null, null); } catch (e) { console.error("recurring", e); }
  await rest;
  try { if (S.jar) await loadJar(); } catch (e) { console.error("jar", e); S.jar = null; }
}

/* ---------- recurring expenses ---------- */
// n-th date of a rule; monthly/yearly keep the start day, or the month's last day if shorter (31st -> 30th/28th)
function occurrence(start, repeat, n) {
  const [y, m, d] = start.split("-").map(Number);
  if (repeat === "weekly") return iso(new Date(y, m - 1, d + 7 * n));
  const mm = repeat === "monthly" ? m - 1 + n : m - 1, yy = repeat === "yearly" ? y + n : y;
  const last = new Date(yy, mm + 1, 0).getDate();
  return iso(new Date(yy, mm, Math.min(d, last)));
}
// Book every due date (up to today) as a normal expense, so totals and lists need no changes.
async function catchUpRecurring() {
  const t = today(); let booked = false;
  for (const r of S.recs) {
    let done = r.last_done;
    for (let n = 0, d = r.start_date; d <= t && n < 1000; d = occurrence(r.start_date, r.repeat, ++n)) {
      if (done && d <= done) continue;
      try {
        await store.addExpense({ spent_on: d, shop: null, total: r.amount, note: r.note, source: "manual", recurring_id: r.id },
          [{ name: catLabel(r.category_id), amount: r.amount, category_id: r.category_id }]);
        booked = true;
      } catch (e) { if (e.code !== "23505") throw e; } // already booked from another device
      done = d;
    }
    if (done !== r.last_done) { await store.updateRecurring(r.id, { last_done: done }); r.last_done = done; }
  }
  return booked;
}

/* ---------- calendar ---------- */
const REPEATS = { none: "None", weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" };
const REMINDS = [[0, "On the day"], [120, "2 hours"], [360, "6 hours"], [1440, "1 day"], [4320, "3 days"], [8640, "6 days"], [17280, "12 days"]];
// several reminders per event: shown as tick boxes, stored as minutes before
// 0 = on the day itself (8 AM for all-day events, at the start time otherwise)
const remindLabel = (ms) => {
  if (!ms?.length) return t("No reminder");
  const before = [...ms].filter((m) => m > 0).sort((a, b) => a - b).map((m) => t((REMINDS.find(([k]) => k === m) || [, "{0} min"])[1], m));
  const parts = [...(ms.includes(0) ? [t("On the day")] : []), ...(before.length ? [t("{0} before", before.join(", "))] : [])];
  return parts.join(", ");
};
const remindChecks = (ms) => `<div class="checks">${REMINDS.map(([k, l]) => `<label class="chk"><input type="checkbox" name="remind" value="${k}" ${ms?.includes(k) ? "checked" : ""}>${t(l)}</label>`).join("")}</div>`;
const readReminds = (form) => [...form.querySelectorAll('input[name="remind"]:checked')].map((i) => Number(i.value));
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// is this phone/browser already subscribed to reminders?
async function pushState() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return isIOS && !installed ? "ios-install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg && (await reg.pushManager.getSubscription());
  return sub && Notification.permission === "granted" ? "on" : "off";
}
// each step reports what failed in the Reminders sheet, so a problem on a phone can be read off the screen
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(t("{0} took too long", t(what)))), ms))]);
const pushKey = () => Uint8Array.from(atob(window.LUKA_CONFIG.vapidPublicKey.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
// This phone's subscription, saved under the signed-in profile. One the server doesn't have for this profile (it was
// dropped as expired, or belongs to another login used on this phone) gets no reminders, so it is replaced by a new one.
async function subscribePush(reg, onSave) {
  let sub = await reg.pushManager.getSubscription();
  if (sub && await store.hasPush(sub.endpoint)) return;
  if (sub) await sub.unsubscribe();
  sub = await withTimeout(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKey() }), 20000, "Subscribing");
  onSave?.();
  const j = sub.toJSON();
  await store.savePush({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
}
// on every open: if notifications are allowed, make sure the server can really reach this phone
let pushSyncing = false;
async function syncPush() {
  if (pushSyncing || store.mode !== "cloud" || !["on", "off"].includes(S.push) || Notification.permission !== "granted") return;
  pushSyncing = true;
  const was = S.push;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg?.active) return;
    await subscribePush(reg);
    S.push = "on";
  } catch (e) {
    console.error("push sync", e);
    S.push = await pushState().catch(() => was); // "off" when this phone has no subscription left; a failed check alone changes nothing
  } finally { pushSyncing = false; }
  if (S.push !== was) quietRender();
}
// shown on Home and Work on a phone that can't get reminders, so it never goes unnoticed
const pushBanner = () => (store.mode === "cloud" && /Android|iPhone|iPad/.test(navigator.userAgent) && ["off", "blocked"].includes(S.push)
  ? `<button class="banner push-off" data-act="reminders">${t("Notifications are off on this phone. Tap to turn them on.")}</button>` : "");
async function turnOnPush() {
  S.pushErr = null;
  let step = "asking permission";
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") { S.push = perm === "denied" ? "blocked" : "off"; S.pushErr = t("Notifications were not allowed ({0}).", perm); return; }
    step = "starting the background helper";
    let reg = await navigator.serviceWorker.getRegistration();
    if (!reg) reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
    reg = await withTimeout(navigator.serviceWorker.ready, 10000, "Background helper");
    step = "subscribing this phone";
    await subscribePush(reg, () => { step = "saving to your profile"; });
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== S.profile?.tz) S.profile = await store.updateProfile({ tz });
    S.push = "on";
    step = "sending the test";
    const r = await store.testPush();
    toast(r?.sent ? t("Reminders are on. Test notification sent.") : t("Reminders are on"));
    if (r && !r.sent) S.pushErr = t("Saved, but the test didn't go through{0}.", r.errs?.length ? " (" + r.errs.join(", ") + ")" : "");
  } catch (e) {
    console.error(e);
    S.pushErr = t("Failed while {0}: {1}", t(step), e.message || e);
  }
}
const hm = (t) => (t ? t.slice(0, 5) : ""); // Supabase returns "HH:MM:SS"
const dnum = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
function occursOn(e, day) {
  if (day < e.on_date) return false;
  if (e.repeat === "weekly") return (dnum(day) - dnum(e.on_date)) % 7 === 0;
  if (e.repeat === "monthly") return day.slice(8) === e.on_date.slice(8);
  if (e.repeat === "yearly") return day.slice(5) === e.on_date.slice(5);
  return day === e.on_date;
}
const eventsOn = (day) => S.evs.filter((e) => occursOn(e, day)).sort((a, b) => (hm(a.at_time) || "").localeCompare(hm(b.at_time) || "") || a.title.localeCompare(b.title));
function nextEvent() {
  const now = new Date(), t = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  for (let i = 0; i < 1500 && S.evs.length; i++) {
    const day = iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    const e = eventsOn(day).find((e) => i > 0 || !e.at_time || hm(e.at_time) >= t);
    if (e) return { e, day };
  }
  return null;
}
const calMonth = (sel) => ({ y: +sel.slice(0, 4), m: +sel.slice(5, 7) - 1, sel });

// to-dos of a day: open ones in your order, ticked-off ones at the bottom
// phone numbers in a to-do title become links: tap opens the dialer (or SMS when the to-do starts with "SMS")
const PHONE_RE = /(\+386[\s\/-]?\d{1,2}|\b0\d{1,2})[\s\/-]?\d{3}[\s\/-]?\d{3,4}\b/g;
const linkPhones = (title) => {
  const sms = /^sms\b/i.test(title.trim());
  return esc(title).replace(PHONE_RE, (m) => `<a class="tel" href="${sms ? "sms" : "tel"}:${m.replace(/[^\d+]/g, "").replace(/^0/, "+386")}">${m}</a>`);
};
const todosOn = (day) => S.todos.filter((t) => t.on_date === day).sort((a, b) => (a.done - b.done) || (a.sort_order - b.sort_order));
// hold a to-do for a moment, then drag it up or down to reorder
const drag = { timer: null, el: null, y0: 0, x0: 0 };
document.addEventListener("pointerdown", (ev) => {
  const row = ev.target.closest("[data-drag]"); if (!row || ev.target.closest("input,button,a")) return;
  drag.x0 = ev.clientX; drag.y0 = ev.clientY;
  drag.timer = setTimeout(() => { drag.el = row; row.classList.add("dragging"); navigator.vibrate?.(15); }, 350);
});
document.addEventListener("pointermove", (ev) => {
  if (!drag.el) { if (drag.timer && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) > 8) { clearTimeout(drag.timer); drag.timer = null; } return; }
  const el = drag.el; el.style.transform = `translateY(${ev.clientY - drag.y0}px)`;
  const prev = el.previousElementSibling, next = el.nextElementSibling;
  const mid = (n) => { const r = n.getBoundingClientRect(); return r.top + r.height / 2; };
  if (next?.dataset.drag && ev.clientY > mid(next)) { const h = next.getBoundingClientRect().height; next.after(el); drag.y0 += h; }
  else if (prev?.dataset.drag && ev.clientY < mid(prev)) { const h = prev.getBoundingClientRect().height; prev.before(el); drag.y0 -= h; }
  el.style.transform = `translateY(${ev.clientY - drag.y0}px)`;
});
document.addEventListener("touchmove", (ev) => { if (drag.el) ev.preventDefault(); }, { passive: false });
document.addEventListener("contextmenu", (ev) => { if (ev.target.closest("[data-drag]")) ev.preventDefault(); });
async function endDrag() {
  clearTimeout(drag.timer); drag.timer = null;
  const el = drag.el; if (!el) return; drag.el = null;
  const ids = [...document.querySelectorAll("#todos [data-drag]")].map((n) => n.dataset.drag);
  const changed = ids.map((id, k) => { const t = S.todos.find((x) => x.id === id); return t.sort_order !== k ? ((t.sort_order = k), t) : null; }).filter(Boolean);
  render();
  try { await Promise.all(changed.map((t) => store.updateTodo(t.id, { sort_order: t.sort_order }))); } catch (e) { console.error(e); toast(t("Couldn't save the new order")); }
}
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);
function calendarView() {
  const c = S.cal;
  const first = new Date(c.y, c.m, 1), n = new Date(c.y, c.m + 1, 0).getDate(), pad = (first.getDay() + 6) % 7;
  const cells = (getLang() === "sl" ? ["Po", "To", "Sr", "Če", "Pe", "So", "Ne"] : ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]).map((d) => `<small>${d}</small>`).concat(Array(pad).fill("<span></span>"));
  for (let d = 1; d <= n; d++) {
    const day = iso(new Date(c.y, c.m, d));
    cells.push(`<button data-day="${day}" aria-pressed="${day === c.sel}" class="${day === today() ? "today" : ""}">${d}<i class="${eventsOn(day).length || S.todos.some((x) => x.on_date === day && !x.done) ? "" : "no"}"></i></button>`);
  }
  const evs = eventsOn(c.sel);
  return `<button class="back" data-go="home">${t("‹ Home")}</button>
  <div class="top"><button class="chip" data-mon="-1" aria-label="${t("Previous month")}">‹</button><h1>${first.toLocaleDateString(locale(), { month: "long", year: "numeric" })}</h1><button class="chip" data-mon="1" aria-label="${t("Next month")}">›</button></div>
  <div class="cal">${cells.join("")}</div>
  <div class="label">${fmtDay(c.sel)}</div>
  <div class="list">${evs.length ? evs.map((e) => `<button class="line" data-ev="${e.id}"><span class="val ev-t">${hm(e.at_time) || t("All day")}</span><span class="txt"><b>${esc(e.title)}</b>${e.repeat !== "none" ? `<span>↻ ${t(REPEATS[e.repeat] || e.repeat).toLowerCase()}</span>` : ""}</span></button>`).join("") : `<p class="empty">${t("No events.")}</p>`}</div>
  <button class="btn ghost" data-act="newev" data-date="${c.sel}">${t("+ Add event")}</button>
  <div class="label">${t("To-do")}</div>
  <div class="list" id="todos">${todosOn(c.sel).map((x) => `<div class="line todo${x.done ? " done" : ""}" ${x.done ? "" : `data-drag="${x.id}"`}><input type="checkbox" class="tick" data-act="todotick" data-id="${x.id}" ${x.done ? "checked" : ""} aria-label="${t("Done")}">
      <span class="txt"><b>${linkPhones(x.title)}</b></span>${x.done ? "" : `<span class="grip" aria-hidden="true">⋮⋮</span>`}
      <button class="mv" data-act="tododel" data-id="${x.id}" aria-label="${t("Delete")}">×</button></div>`).join("")}</div>
  <form data-form="todo" class="inline"><input id="todo-new" name="title" placeholder="${t("Add a to-do")}" autocomplete="off" required><button class="btn">${t("Add")}</button></form>
  <div class="list"><button class="line" data-act="reminders"><span class="txt"><b>${t("Reminders")}</b><span>${t("New events: {0} · {1}", remindLabel(S.profile?.default_remind_mins).toLowerCase(), S.push === "on" ? t("on for this phone") : t("off on this phone"))}</span></span><span class="val">›</span></button></div>`;
}

// the add button in a screen's header (LL 24.12: no floating + any more)
const addChip = () => `<button class="chip" data-act="quick">${t("+ Add")}</button>`;
/* ---------- fitness: HIIT + warmup ---------- */
const HIIT_KEY = "lukaapp-hiit";
const HIIT_PRESETS = [[40, 20, 8], [50, 10, 8]]; // one-tap splits: low, high, rounds; own ones (added by the assistant) live on the profile
const hiitPresets = () => [...HIIT_PRESETS, ...(Array.isArray(S.profile?.hiit_presets) ? S.profile.hiit_presets : [])];
function hiitSettings() {
  let v = null; try { v = JSON.parse(localStorage.getItem(HIIT_KEY)); } catch (e) {}
  return { warmup: true, low: 50, high: 20, rounds: 8, ...(v || {}) };
}
const woLabel = (w) => (w.kind === "strength" ? t(SESSIONS[w.exercise]?.name || "Strength") : w.kind === "reps" ? t("{0} · {1} reps", t(EXERCISES[w.exercise]?.name || w.exercise), w.reps) : w.kind === "warmup" ? t("Warmup 10 min") : t("HIIT {0}/{1} × {2}{3}", w.low_s, w.high_s, w.rounds, w.warmup ? t(" + warmup") : ""));
const bestReps = (ex) => Math.max(0, ...S.wos.filter((w) => w.kind === "reps" && w.exercise === ex).map((w) => w.reps || 0));
function camView() {
  const ex = EXERCISES[S.cam.kind], best = bestReps(S.cam.kind);
  return `<div class="cam"><video id="c-video" playsinline muted></video><canvas id="c-canvas"></canvas>
    <div class="cam-in">
      <div class="run-top"><button class="back" data-act="camcancel">${t("‹ Cancel")}</button><span id="c-time">0:00</span></div>
      <div class="run-meta"><span>${esc(t(ex.name))}</span><span>${best ? t("Best {0}", best) : ""}</span></div>
      <div class="run-mid"><div id="c-reps" class="run-big">0</div><div id="c-status" class="cam-status">${t("Starting camera…")}</div></div>
      <div class="run-ctl" style="grid-template-columns:1fr"><button data-act="camdone">${t("Done")}</button></div>
    </div></div>`;
}
function startCam(kind) {
  S.cam = { kind }; render();
  const tip = t(EXERCISES[kind].tip);
  const ses = new RepSession(kind, document.getElementById("c-video"), document.getElementById("c-canvas"), (u) => {
    const el = (id) => document.getElementById(id); if (!el("c-reps")) return;
    if (u.error) { el("c-status").textContent = t(u.error); return; }
    if (u.loading) { el("c-status").textContent = t("Loading the pose tracker (first time takes a few seconds)…"); return; }
    el("c-reps").textContent = u.reps;
    el("c-time").textContent = mmss(Math.floor(u.secs));
    el("c-status").textContent = u.seen ? "" : tip;
  });
  S.cam.session = ses; ses.start();
}
const runTotal = (cfg) => planTotal(buildPlan(cfg)) - READY; // what you actually train
/* coach "still needed" list: questions/label numbers the fitness coach (Claude) still needs; answered here */
const openNeeds = () => (S.needs || []).filter((n) => !n.done_at);
function needAnswer(n) {
  const a = n.answer || {};
  if (n.kind === "label") return a.kcal != null ? t("{0} kcal · {1} g protein", a.kcal, a.protein ?? "?") : "";
  if (n.kind === "number") return a.value != null ? String(a.value) : "";
  if (n.kind === "text") return a.text || "";
  return (a.choices || []).map((c) => t(c)).join(", ");
}
function needsStrip() {
  const n = openNeeds().length;
  return n ? `<button class="needstrip" data-act="needlist"><span>❓ ${t("{0} things the coach still needs", n)}</span><b>›</b></button>` : "";
}
function needListSheet() {
  const all = S.needs || [], open = openNeeds(), done = all.filter((n) => n.done_at);
  return `<h2>${t("For your coach")}</h2>
    <div class="list">${open.map((n) => `<button class="line need" data-act="need" data-id="${n.id}"><span class="txt"><b>${esc(n.title)}</b></span><span class="val">›</span></button>`).join("") || `<p class="empty">${t("Nothing needed right now.")}</p>`}</div>
    ${done.length ? `<details class="need-done"><summary>${t("Answered ({0})", done.length)}</summary><div class="list">${done.map((n) => `<button class="line" data-act="need" data-id="${n.id}"><span class="txt"><b>${esc(n.title)}</b><span>${esc(needAnswer(n))}${n.note ? " · " + esc(n.note) : ""}</span></span><span class="val">✓</span></button>`).join("")}</div></details>` : ""}`;
}
function needSheet(n) {
  const a = n.answer || {}, picked = a.choices || [];
  let field = "";
  if (n.kind === "label") field = `<div class="r3" style="grid-template-columns:1fr 1fr">
      <label class="f">${t("kcal per 100 g")}<input name="kcal" inputmode="decimal" value="${a.kcal ?? ""}" required autocomplete="off"></label>
      <label class="f">${t("Protein per 100 g")}<input name="protein" inputmode="decimal" value="${a.protein ?? ""}" required autocomplete="off"></label></div>`;
  else if (n.kind === "number") field = `<label class="f">${t("Number")}<input name="value" inputmode="decimal" value="${a.value ?? ""}" required autocomplete="off"></label>`;
  else if (n.kind === "text") field = `<label class="f">${t("Answer")}<textarea name="text" rows="8" required>${esc(a.text || "")}</textarea></label>`;
  else field = `<div class="presets need-opts" data-kind="${n.kind}">${(n.options || []).map((o) => `<button type="button" class="chip" data-act="needopt" data-v="${esc(o)}" aria-pressed="${picked.includes(o)}">${esc(t(o))}</button>`).join("")}</div>`;
  return `<h2>${esc(n.title)}</h2>${n.hint ? `<p class="muted" style="margin:0">${esc(n.hint)}</p>` : ""}
    <form data-form="need">${field}
      <label class="f">${t("Note (optional)")}<input name="note" value="${esc(n.note || "")}" autocomplete="off"></label>
      <button class="btn">${t("Save")}</button></form>`;
}
/* ---------- food counter: fixed meals, daily bars, weekly/monthly balance ---------- */
// the day shown in Food plan: today, or a day picked in Month (any day from the 1st of this month on)
const planDate = () => S.planDay || today();
const foodOn = (d) => (S.food || []).filter((r) => r.eaten_on === d);
const foodToday = () => foodOn(planDate());
function weekStart(d) { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return iso(x); }
function weekLine() {
  const td = today(), b = balance(S.food || [], weekStart(td), iso(new Date(Date.now() - 864e5))); // finished days only
  if (!b.logged) return "";
  return `<span class="wk ${b.diff > 0 ? "over" : ""}">${t("Week")}: ${b.diff > 0 ? "+" : ""}${b.diff} kcal</span>`;
}
function foodBars() {
  const d = dayTotals(foodToday()), left = TARGET.kcal - d.kcal;
  const pct = (v, max) => Math.min(100, Math.round((v / max) * 100));
  return `<div class="card food-card">
    <div class="fbar"><div class="fbar-l"><b>${d.kcal} / ${TARGET.kcal} kcal</b><span class="${left < 0 ? "over" : ""}">${left >= 0 ? t("{0} left", left) : t("{0} over", -left)}</span></div><div class="bar"><i style="width:${pct(d.kcal, TARGET.kcal)}%;background:${left < 0 ? "#ff6b78" : "var(--exp)"}"></i></div></div>
    <div class="fbar"><div class="fbar-l"><b>${d.protein} / ${TARGET.protein} g ${t("protein")}</b>${weekLine()}</div><div class="bar"><i style="width:${pct(d.protein, TARGET.protein)}%;background:var(--accent)"></i></div></div></div>`;
}
// quick "before sport" bar (LL's Rico biscuits, 1 pack 50 g, label 434 kcal / 8 g protein per 100 g)
const QUICK_BAR = { id: "bar", name: "⚡ Energy biscuits (Rico), 1 pack", g: 50, kcal100: 434, p100: 8 };
/* coach plan: planned meals from js/food.js; "Change" picks another meal of the same slot for today (kept on this phone); tick = row in food_log */
function allChoices() { try { return JSON.parse(localStorage.getItem("lukaapp-plan-choice") || "{}"); } catch (e) { return {}; } }
// meals of a day: what was ticked > what LL changed it to > the coach's plan
function mealsOn(d) {
  const c = allChoices()[d] || {}, log = foodOn(d);
  return plannedMeals(d).map((id, i) => { const r = log.find((x) => (x.meal || "").startsWith("plan:" + i + ":")); return (r && MEALS[r.meal.split(":")[2]] ? r.meal.split(":")[2] : null) || c[i] || id; });
}
function todayMeals() { return mealsOn(planDate()); }
const planRow = (key) => foodToday().find((r) => (r.meal || "").startsWith("plan:" + key + ":"));
function tickBtn(row, act, data) { return `<button class="tick${row ? " on" : ""}" data-act="${row ? "planundo" : act}" ${row ? `data-id="${row.id}"` : data} aria-label="${row ? t("Undo") : t("I ate this")}">${row ? "✓" : ""}</button>`; }
const hasCream = (i) => foodToday().some((y) => y.meal === "add:cream:" + i);
// parts of today's meal i: with cream sauce added, part of the fries goes (same calories)
const mealParts = (i, id) => (hasCream(i) ? withCream(MEALS[id].parts) : MEALS[id].parts);
function mealRow(i, id) {
  const m = { ...MEALS[id], parts: mealParts(i, id) }, x = mealTotals(m.parts), row = planRow(i), open = S.mealOpen === i;
  const adds = (m.adds || []).map((k) => { const r = foodToday().find((y) => y.meal === "add:" + k + ":" + i); return `<button class="chip sm${r ? " on" : ""}" data-act="addx" data-k="${k}" data-i="${i}" ${r ? `data-id="${r.id}"` : ""}>${r ? "✓ " : "+ "}${t(ADDS[k].name)}</button>`; }).join("");
  return `<div class="fm-row${row ? " done" : ""}">
    <div class="mr-main"><button class="mr-txt" data-act="mopen" data-i="${i}"><span class="mr-ic">${m.icon}</span><span><b>${esc(t(m.name))}</b><span>${(t(SLOTS[i].name).split(" · ")[1] || "").replace(/(.+)/, "$1 · ")}${x.kcal} kcal · ${Math.round(x.protein)} g ${open ? "▴" : "▾"}</span></span></button>${SLOTS[i].opts.length > 1 && !row ? `<button class="swap" data-act="mchange" data-i="${i}" aria-label="${t("Change meal")}">↻</button>` : ""}${tickBtn(row, "planeat", `data-i="${i}" data-id="${id}"`)}</div>
    ${adds ? `<div class="mr-adds">${adds}</div>` : ""}
    ${open ? `<div class="mr-det">${m.parts.map((p) => `<div><span>${esc(t(FOODS[p.f].name))}${FOODS[p.f].est ? " *" : ""}</span><b>${esc(amountShort(p))}</b></div>`).join("")}</div>` : ""}
  </div>`;
}
// daily creatine (LL 2026-12-14): a tick, logged as a 0 kcal food_log row "creatine"
function creatineRow() {
  const row = foodToday().find((r) => r.meal === "creatine");
  return `<div class="fm-row${row ? " done" : ""}"><div class="mr-main"><span class="mr-txt"><span class="mr-ic">💊</span><span><b>${t("Creatine")}</b><span>${t("every day")}</span></span></span><button class="tick${row ? " on" : ""}" data-act="${row ? "planundo" : "creatine"}" ${row ? `data-id="${row.id}"` : ""} aria-label="${t("Done")}">${row ? "✓" : ""}</button></div></div>`;
}
function skyrRow(g) {
  const row = planRow("skyr");
  return `<div class="fm-row${row ? " done" : ""}"><div class="mr-main"><span class="mr-txt"><span class="mr-ic">🥛</span><span><b>${g === 300 ? t("Skyr: 1 cup") : t("Skyr: {0} cups", g / 300)}</b><span>${t("any time")} · ${Math.round(g * 0.58)} kcal · ${g / 10} g</span></span></span>${tickBtn(row, "skyreat", `data-g="${g}"`)}</div></div>`;
}
function cookText(c) {
  return c.map((x) => x.k === "chicken" ? t("{0} g chicken (air fryer)", x.g) : x.k === "cevap" ? t("{0} g čevapčiči (air fryer)", x.g) : t("bolognese: {0} g per bowl", x.g)).join(" · ");
}
function planBody() {
  const meals = todayMeals(), plan = dayPlan(meals), party = foodToday().find((r) => (r.meal || "").startsWith("party:"));
  const extras = foodToday().filter((r) => r.meal !== "creatine"); // everything eaten that day, ticked plan meals included (LL 2026-12-21)
  const other = S.planDay && S.planDay !== today();
  return `${other ? `<div class="dayhead"><b>📅 ${fmtDay(S.planDay)}</b><button class="chip sm" data-act="plantoday">${t("Back to today")}</button></div>` : ""}${foodBars()}
  ${plan.cook.length ? `<div class="cook">🍳 ${esc(cookText(plan.cook))}</div>` : ""}
  <div class="mlist">${meals.map((id, i) => (i === meals.length - 1 && party ? `<div class="fm-row party"><div class="mr-main"><span class="mr-txt"><span class="mr-ic">🎉</span><span><b>${t("Party tonight")}</b><span>${t("no last meal")}</span></span></span></div></div>` : mealRow(i, id))).join("")}${plan.skyr ? skyrRow(plan.skyr) : ""}${coachWho() === "ll" ? creatineRow() : ""}</div>
  <div class="frow"><button class="chip" data-act="skyrplus">🥛 + ${t("Skyr cup")}</button><button class="chip" data-act="partymenu">🎉 ${t("Party")}</button><button class="chip" data-act="sweets">+ ${t("Other food")}</button><button class="chip" data-go="foodmonth">📅 ${t("Month")}</button></div>
  ${extras.length ? `<div class="list">${extras.map((r) => `<button class="line" data-act="foodrow" data-id="${r.id}">${foodPic(r)}<span class="txt"><b>${esc(r.name)}</b></span><span class="val">${Math.round(r.kcal)} kcal</span></button>`).join("")}</div>` : ""}`;
}
function foodMonthView() {
  // this month from the 1st + next month, one section per month; tap a day to open (and change) it in Food plan
  const td = today(), now = new Date(td + "T12:00:00"), months = [0, 1].map((k) => new Date(now.getFullYear(), now.getMonth() + k, 1));
  const mon = balance(S.food || [], td.slice(0, 7) + "-01", iso(new Date(Date.now() - 864e5)));
  const dayLine = (d) => {
    const p = dayPlan(mealsOn(d)), logged = foodOn(d), eaten = dayTotals(logged), past = d < td;
    return `<button class="line${past ? " past" : ""}${d === td ? " now" : ""}" data-act="planday" data-d="${d}"><span class="txt"><b>${fmtDay(d)}</b><span>${p.meals.slice(1).map((id) => MEALS[id].icon + " " + esc(t(MEALS[id].name))).join("<br>")}</span></span><span class="val">${past && !logged.length ? `<small>${t("not logged")}</small>` : past || (d === td && logged.length) ? `${eaten.kcal} kcal` : `${p.kcal} kcal`}</span></button>`;
  };
  return `<button class="back" data-go="fitness">${t("‹ Fitness")}</button>
  <div class="top"><h1>${t("Month plan")}</h1>${mon.logged ? `<span class="wk ${mon.diff > 0 ? "over" : ""}">${t("Month")}: ${mon.diff > 0 ? "+" : ""}${mon.diff} kcal</span>` : ""}</div>
  ${months.map((m) => { const days = []; for (const d = new Date(m); d.getMonth() === m.getMonth(); d.setDate(d.getDate() + 1)) days.push(iso(d));
    return `<div class="label">${m.toLocaleDateString(locale(), { month: "long", year: "numeric" })}</div><div class="list">${days.map(dayLine).join("")}</div>`; }).join("")}`;
}
function foodSheet(s) {
  if (s.type === "strask") return `<h2>${t(SESSIONS[s.k].name)}</h2><p class="muted" style="margin:0">${t("Did you do every rep of every set?")}</p>
    <div class="list"><button class="line" data-act="strdone" data-k="${s.k}" data-all="1"><span class="txt"><b>✅ ${t("Yes, all reps")}</b><span>${t("Next time: +1 rep")}</span></span></button>
    <button class="line" data-act="strdone" data-k="${s.k}" data-all="0"><span class="txt"><b>➖ ${t("Not all")}</b><span>${t("Next time: same reps")}</span></span></button></div>`;
  if (s.type === "partymenu") return `<h2>🎉 ${t("Party today")}</h2><p class="muted" style="margin:0">${t("One tap for everything at the party. Tonight's last meal is dropped.")}</p>
    <div class="list">${PARTY.map((x) => `<button class="line" data-act="party" data-id="${x.id}"><span class="txt"><b>${t(x.name)}</b></span><span class="val">~${x.kcal} kcal</span></button>`).join("")}</div>`;
  if (s.type === "mchange") {
    const i = s.i, cur = todayMeals()[i];
    return `<h2>${t("Change meal")}</h2><div class="list">${SLOTS[i].opts.map((id) => { const m = MEALS[id], x = mealTotals(m.parts); return `<button class="line" data-act="mpick" data-i="${i}" data-id="${id}"><span class="txt"><b>${m.icon} ${esc(t(m.name))}</b><span>${x.kcal} kcal · ${Math.round(x.protein)} g</span></span><span class="val">${id === cur ? "✓" : ""}</span></button>`; }).join("")}</div>`;
  }
  if (s.type === "sweets") {
    const quick = [QUICK_BAR, ...(S.myFoods || []).map((f) => ({ id: f.id, name: f.name, g: Number(f.default_g) || 100, kcal100: Number(f.kcal100), p100: Number(f.protein100) }))];
    return `<h2>${t("Other food")}</h2>
    <label class="btn photo-btn">📷 ${t("Photo: plate on the scale, or a label")}<input type="file" accept="image/*" capture="environment" data-foodphoto="1" hidden></label>
    <div class="list">${quick.map((q) => `<div class="line qf"><button class="txt" data-act="quickfood" data-id="${q.id}"><b>${esc(t(q.name))}</b><span>${q.g} g · ${Math.round((q.g * q.kcal100) / 100)} kcal</span></button>${q.id !== "bar" ? `<button class="x" data-act="myfooddel" data-id="${q.id}" aria-label="${t("Delete")}">×</button>` : ""}</div>`).join("")}</div>
    <details class="manual"${S.sheet.manual ? " open" : ""}><summary>${t("Type it in")}</summary><form data-form="sweets">
      <label class="f">${t("What was it? (optional)")}<input name="name" autocomplete="off" placeholder="${t("Sweets")}"></label>
      <div class="r3" style="grid-template-columns:1fr 1fr">
        <label class="f">${t("Grams eaten")}<input name="g" inputmode="decimal" required autocomplete="off"></label>
        <label class="f">${t("kcal per 100 g")}<input name="kcal" inputmode="decimal" required autocomplete="off"></label></div>
      <label class="f">${t("Protein per 100 g (optional)")}<input name="p" inputmode="decimal" autocomplete="off"></label>
      <label class="sw"><span>${t("Save for next time")}</span><input type="checkbox" name="save"></label>
      <button class="btn">${t("Add")}</button></form></details>`;
  }
  if (s.type === "photofood") {
    if (s.busy) return `<h2>📷 ${t("Reading the photo…")}</h2><p class="muted">${t("This takes a few seconds.")}</p>`;
    const r = s.res || {};
    return `<h2>📷 ${esc(r.name || t("Food"))}</h2>
    <p class="muted" style="margin:0">${r.kind === "label" ? t("Read from the label") : t("Estimate from the photo")} · ${t(r.sure === "high" ? "sure" : r.sure === "medium" ? "fairly sure" : "not sure")}${r.note ? " · " + esc(r.note) : ""}</p>
    <form data-form="sweets">
      <label class="f">${t("Name")}<input name="name" value="${esc(r.name || "")}" autocomplete="off"></label>
      <div class="r3" style="grid-template-columns:1fr 1fr 1fr">
        <label class="f">${t("Grams")}<input name="g" inputmode="decimal" value="${r.grams || ""}" required autocomplete="off"></label>
        <label class="f">kcal/100 g<input name="kcal" inputmode="decimal" value="${r.kcal100 ?? ""}" required autocomplete="off"></label>
        <label class="f">${t("Protein")}/100 g<input name="p" inputmode="decimal" value="${r.protein100 ?? ""}" autocomplete="off"></label></div>
      <label class="sw"><span>${t("Save for next time")}</span><input type="checkbox" name="save" ${r.kind === "label" ? "checked" : ""}></label>
      <button class="btn">${t("Add")}</button></form>`;
  }
  const r = (S.food || []).find((x) => x.id === s.id); if (!r) return "";
  const items = (r.items || []).map((p) => (p.text ? esc(p.text) : esc(amountLabel(p)))).join("<br>");
  return `<h2>${esc(r.name)}</h2><p class="muted" style="margin:0">${Math.round(r.kcal)} kcal · ${Math.round(r.protein)} g ${t("protein")}</p>${items ? `<p style="margin:0">${items}</p>` : ""}
    <button class="btn danger" data-act="fooddel" data-id="${r.id}">${s.confirm ? t("Tap again to delete") : t("Delete")}</button>`;
}
function fitnessView() {
  const tab = S.fitTab || "plan";
  return `<button class="back" data-go="home">${t("‹ Home")}</button>
  <div class="top"><h1>${t("Fitness")}</h1></div>
  <div class="seg">${(coachWho() === "ll" ? [["plan", "Food plan"], ["train", "Workout"]] : [["plan", "Food plan"]]).map(([k, l]) => `<button data-act="fittab" data-t="${k}" aria-pressed="${tab === k}">${t(l)}</button>`).join("")}</div>
  ${needsStrip()}
  ${tab === "plan" || coachWho() !== "ll" ? planBody() : trainBody()}`;
}
function trainBody() {
  const h = hiitSettings(), wk = weekCount(S.wos || [], weekStart(today())), doneT = (S.wos || []).find((w) => w.kind === "strength" && w.done_on === today());
  const next = nextSession(S.wos || []);
  const dots = (n, goal) => Array.from({ length: goal }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("");
  const ex = (e, step) => `<b>${esc(t(e.n))}</b> <span>${setsFor(e, step).join(" · ")}${e.k === "bss" ? " " + t("per leg") : ""} · ${t(e.load)}${atTop(e, step) && e.start !== e.top ? " · " + t("top reached") : ""}</span>`;
  const sesRow = (key) => {
    const ses = SESSIONS[key], step = stepOf(S.wos || [], key), done = (S.wos || []).find((w) => w.kind === "strength" && w.exercise === key && w.done_on === today()), open = S.trOpen === "str" + key;
    return `<div class="fm-row tses${done ? " done" : ""}"><div class="mr-main"><button class="mr-txt" data-act="topen" data-k="str${key}"><span class="mr-ic">${key === "A" ? "🌳" : "🏠"}</span><span><b>${t(ses.name)}</b><span>${done ? t("done today") : (key === next && !doneT ? dueTxt(due.strength) + " · " : "") + t("2 pairs × 3 · ~25 min")} ${open ? "▴" : "▾"}</span></span></button>${done ? `<button class="tick on" data-wo="${done.id}" aria-label="${t("Done")}">✓</button>` : `<button class="tick" data-act="strask" data-k="${key}" aria-label="${t("Done")}"></button>`}</div>
    ${open ? `<div class="mr-det"><p class="muted" style="margin:0 0 4px">${t(ses.where)}</p>${ses.pairs.map((p, i) => `<div class="pair"><span class="pn">${i + 1}</span><span>${ex(p.a, step)}<br>+ ${ex(p.b, step)}<br><em>${t("rest {0}", p.rest)}</em></span></div>`).join("")}
      <ul class="rules">${RULES.map((r) => `<li>${t(r)}</li>`).join("")}</ul></div>` : ""}</div>`;
  };
  const due = dueDates(S.wos || [], today()), dueTxt = (d) => { const n = daysBetween(today(), d); return n < 0 ? `<em class="late">${t("{0} d late", -n)}</em>` : n === 0 ? `<em class="duenow">${t("due today")}</em>` : t("due {0}", fmtDay(d)); };
  return `<div class="card wgoal"><div class="fbar-l"><b>${t("This week")}</b></div>
    <div class="wg-row"><span>${t("Strength")}</span><span class="dots">${dots(wk.strength, WEEK_GOAL.strength)}</span><b>${wk.strength}/${WEEK_GOAL.strength}</b></div>
    <div class="wg-row"><span>${t("Sprints")}</span><span class="dots">${dots(wk.sprint, WEEK_GOAL.sprint)}</span><b>${wk.sprint}/${WEEK_GOAL.sprint}</b></div></div>
  ${sesRow("A")}${sesRow("B")}
  <div class="fm-row tses"><div class="mr-main"><button class="mr-txt" data-act="topen" data-k="spr"><span class="mr-ic">⚡</span><span><b>${t("Sprints")}</b><span>${dueTxt(due.sprint)} · ${t("10 s / 50 s × 8 · ~20 min")}</span></span></button><button class="btn sm" data-act="sprintgo">${t("Start")}</button></div>
    ${S.trOpen === "spr" ? `<div class="mr-det"><p style="margin:0">${t(SPRINT.text)}</p></div>` : ""}</div>
  <details class="ownhiit"><summary>${t("Own HIIT timer")}</summary>
  <form data-form="hiit" class="card">
    <div class="presets">${hiitPresets().map(([l, hi, r]) => `<button type="button" class="chip" data-act="preset" data-p="${l},${hi},${r}" aria-pressed="${h.low === l && h.high === hi && h.rounds === r}">${l}/${hi} × ${r}</button>`).join("")}</div>
    <div class="r3">
      <label class="f">${t("Low (sec)")}<input id="h-low" name="low" inputmode="numeric" value="${h.low}" required></label>
      <label class="f">${t("High (sec)")}<input id="h-high" name="high" inputmode="numeric" value="${h.high}" required></label>
      <label class="f">${t("Rounds")}<input id="h-rounds" name="rounds" inputmode="numeric" value="${h.rounds}" required></label>
    </div>
    <label class="sw" for="h-warm"><span>${t("Warmup first (10 min)")}</span><input type="checkbox" id="h-warm" name="warmup" ${h.warmup ? "checked" : ""}></label>
    <button class="btn">${t("Start")} · <span id="h-sum">${mmss(runTotal(h))}</span></button>
  </form>
  <div class="minirow">${Object.entries(EXERCISES).map(([k, e]) => `<button class="mini" data-act="reps" data-ex="${k}"><span class="dot c-fit">${ICON.fit}</span>${t(e.name)}</button>`).join("")}</div></details>
  ${S.wos.length ? `<div class="label">${t("Done|list")}</div><div class="list">${S.wos.slice(0, 8).map((w) => `<button class="line" data-wo="${w.id}"><span class="txt"><b>${esc(woLabel(w))}</b><span>${fmtDay(w.done_on)}</span></span><span class="val">${w.total_s ? mmss(w.total_s) : "✓"}</span></button>`).join("")}</div>` : ""}`;
}
function runView() {
  return `<div class="run ready" id="run"><div class="run-in">
    <div class="run-top"><button class="back" data-act="runstop">${t("‹ Stop")}</button><span id="r-total"></span></div>
    <div id="r-round" class="run-meta"></div>
    <div class="run-mid"><div id="r-phase" class="run-ph"></div><div id="r-left" class="run-big"></div></div>
    <div id="r-next" class="run-next"></div>
    <div class="run-ctl"><button data-act="runpause" id="r-pause">${t("Pause")}</button><button data-act="runskip">${t("Skip")}</button></div>
    ${pipSupported() ? `<button class="run-float" data-act="runfloat">${t("Floating timer (to use with music)")}</button>` : ""}
  </div></div>`;
}
/* floating timer: draw the timer on a canvas and show it as a picture-in-picture video */
const PIP_COLORS = { ready: "#5d6a64", warm: "#3d6fd1", low: "#1f7a5a", high: "#c7772a", done: "#1f7a5a" };
const pipSupported = () => !!document.createElement("video").requestPictureInPicture && !!HTMLCanvasElement.prototype.captureStream && document.pictureInPictureEnabled !== false;
const pip = { canvas: null, video: null };
function drawPip(st) {
  const c = pip.canvas; if (!c) return;
  const g = c.getContext("2d"), W = c.width, H = c.height, paused = S.run?.timer.paused;
  g.fillStyle = st.done ? PIP_COLORS.done : PIP_COLORS[st.ph.cls]; g.fillRect(0, 0, W, H);
  if (paused) { g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(0, 0, W, H); }
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "800 34px system-ui, sans-serif";
  g.fillText(st.done ? t("DONE") : (paused ? t("PAUSED · ") : "") + t(st.ph.name).toUpperCase(), W / 2, 44);
  g.font = "800 150px system-ui, sans-serif";
  g.fillText(st.done ? "✓" : mmss(st.left), W / 2, H / 2 + 22);
  g.font = "700 26px system-ui, sans-serif";
  g.fillText(st.done ? "" : (st.ph.round ? t("Round {0}/{1} · ", st.ph.round, S.run.cfg.rounds) : "") + t("Left {0}", mmss(st.totalLeft)), W / 2, H - 30);
}
async function openPip() {
  if (!pip.canvas) {
    pip.canvas = Object.assign(document.createElement("canvas"), { width: 480, height: 320 });
    pip.video = Object.assign(document.createElement("video"), { muted: true, playsInline: true });
    pip.video.srcObject = pip.canvas.captureStream(4);
  }
  drawPip(S.run.timer.state());
  await pip.video.play();
  await pip.video.requestPictureInPicture();
}
function closePip() { if (document.pictureInPictureElement) document.exitPictureInPicture().catch(() => {}); }
function paintRun(st) {
  if (pip.canvas && document.pictureInPictureElement === pip.video) drawPip(st);
  const el = (id) => document.getElementById(id); if (!el("run") || !S.run) return;
  if (st.done) { el("run").className = "run done"; el("r-phase").textContent = t("Done"); el("r-left").textContent = "✓"; el("r-next").textContent = t("Well done!"); el("r-total").textContent = ""; el("r-round").textContent = ""; return; }
  const paused = S.run.timer.paused;
  el("run").className = "run " + st.ph.cls + (paused ? " paused" : "");
  el("r-phase").textContent = paused ? t("Paused · {0}", t(st.ph.name)) : t(st.ph.name);
  el("r-left").textContent = mmss(st.left);
  el("r-round").textContent = st.ph.round ? t("Round {0} of {1}", st.ph.round, S.run.cfg.rounds) : "";
  el("r-total").textContent = t("Left {0}", mmss(st.totalLeft));
  el("r-next").textContent = st.next ? t("Next: {0} {1}", t(st.next.name).toLowerCase(), st.next.sec < 60 ? st.next.sec + " s" : mmss(st.next.sec)) : t("Last one!");
}
function startRun(cfg) {
  const plan = buildPlan(cfg);
  const timer = new Timer(plan, paintRun, async () => {
    const hiit = cfg.kind === "hiit";
    const w = { done_on: today(), kind: cfg.kind, warmup: hiit && cfg.warmup, low_s: hiit ? cfg.low : null, high_s: hiit ? cfg.high : null, rounds: hiit ? cfg.rounds : null, total_s: runTotal(cfg) };
    try { S.wos.unshift(await store.addWorkout(w)); } catch (e) { console.error(e); toast(t("Couldn't save the workout")); }
    setTimeout(() => { if (S.run?.timer === timer) { S.run = null; closePip(); render(); toast(t("Workout saved")); } }, 3000);
  });
  S.run = { cfg, timer };
  render();
  timer.start();
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.run && !S.run.timer.paused) S.run.timer.wake(); });
document.addEventListener("input", (ev) => {
  const wl = ev.target.dataset?.wfill;
  if (ev.target.dataset?.wsec) wsecSet(ev.target.dataset.id, ev.target.dataset.wsec, ev.target.value);
  if (ev.target.classList?.contains("wgrow")) { ev.target.style.height = "auto"; ev.target.style.height = ev.target.scrollHeight + "px"; }
  if (ev.target.id === "wnoans-t") { const a = document.getElementById("wnoans"), l = (S.work || []).find((x) => x.id === a?.dataset.id); if (l) a.href = smsHref(l.phone, workNoAnswerSms(l, ev.target.value)); }
  if (wl && S.screen === "worklead") { const l = (S.work || []).find((x) => x.id === S.workId); if (l) l.filled = { ...(l.filled || {}), [wl]: ev.target.value }; }
  if (S.sheet?.type === "guideedit") { const d = ev.target.dataset; if (d.gf) S.sheet.tools = ev.target.value; if (d.gs) S.sheet.steps[+d.gs].text = ev.target.value; }
  if (ev.target.id === "fuse-q") { S.fuseQ = ev.target.value; const l = document.getElementById("fuse-list"); if (l) l.innerHTML = fuseRows(carGuide().boxes[S.fuseBox], S.fuseQ); }
});
document.addEventListener("input", (ev) => {
  const f = ev.target.closest('form[data-form="hiit"]'); if (!f) return;
  const d = new FormData(f), n = (k) => Math.max(0, parseInt(d.get(k), 10) || 0);
  const el = document.getElementById("h-sum"); if (el) el.textContent = (mmss(runTotal({ warmup: !!d.get("warmup"), low: n("low"), high: n("high"), rounds: n("rounds") })));
});

/* ---------- car ---------- */
// Details mode: parts you can tap on the drawing; fields are suggestions you fill in (all optional)
const CAR_PARTS = {
  engine: { name: "Engine", at: [81, 104], fields: ["Engine type", "Oil type", "Oil amount", "Battery"], yearly: ["Oil filter", "Air filter"] },
  tires: { name: "Tires", at: [61, 140], fields: ["Size", "Pressure"] },
  body: { name: "Car", at: [174, 77], fields: ["Plate", "VIN", "Color", "Model / year"] },
};
// Maintenance mode: parts with jobs (jobs and their guides live in carguide.js)
const MAINT_PARTS = { engine: { name: "Engine", at: [81, 104] }, tires: { name: "Wheels & brakes", at: [61, 140] }, lights: { name: "Lights", at: [22, 112] } };
const partFields = (p) => [...p.fields, ...(p.yearly || [])];
const car = () => S.cars.find((c) => c.id === S.carId) || S.cars[0];
const carGuideKey = () => { const g = car()?.parts?.guide; return g === undefined ? "astra-h" : g; }; // the first car (LL's Astra) has no key
function pickCar(id) { S.carId = id; S.hoodSel = null; S.fuseSel = null; S.job = null; try { localStorage.setItem("lukaapp-car", id); } catch (e) {} }
const partLogs = (part) => S.carLogs.filter((l) => l.car_id === car()?.id && l.part === part).sort((a, b) => b.done_on.localeCompare(a.done_on));
const carParts = () => (S.carMode === "m" ? MAINT_PARTS : CAR_PARTS);
// drawing of LL's car (black Astra H GTC), traced from LL's side photo
function carSvg() {
  const side = carGuide().side;
  if (side) { const [x, y, w, h] = side.box;
    return `<svg viewBox="0 30 300 132" class="carsvg photo" aria-label="${t("Your car")}">
    <defs><radialGradient id="cshadow"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="${x + w / 2}" cy="${y + h - 4}" rx="${w * 0.52}" ry="11" fill="url(#cshadow)"/>
    <image href="${side.img}" x="${x}" y="${y}" width="${w}" height="${h}"/>
  </svg>`; }
  return `<svg viewBox="0 0 300 180" class="carsvg${carGuideKey() === "astra-h" ? "" : " other"}" aria-label="${t("Your car")}">
    <path d="M27.0 143.6 L21.6 140.0 L15.0 126.5 L14.4 117.5 L18.0 107.6 L34.5 99.5 L57.0 89.6 L81.0 80.9 L96.0 75.2 L138.0 62.3 L162.0 56.9 L201.0 55.4 L234.0 58.4 L256.5 66.2 L266.4 76.4 L277.5 89.0 L286.5 93.5 L287.4 102.5 L285.0 114.5 L282.6 128.0 L277.5 134.6 L270.0 135.5 L272.0 137.0 L270.7 131.0 L268.1 125.6 L264.1 121.0 L259.2 117.4 L253.5 115.2 L247.5 114.5 L241.5 115.2 L235.8 117.4 L230.9 121.0 L226.9 125.6 L224.3 131.0 L223.0 137.0 L217.5 143.0 L90.6 143.0 L85.1 137.9 L83.8 131.9 L81.2 126.5 L77.2 121.9 L72.3 118.3 L66.6 116.1 L60.6 115.4 L54.6 116.1 L48.9 118.3 L44.0 121.9 L40.0 126.5 L37.4 131.9 L36.1 137.9 Z" class="abody"/>
    <path d="M83.4 86.6 L96.0 79.4 L135.6 65.0 L198.0 67.4 L198.6 95.6 L111.6 98.6 L101.4 95.6 Z" class="aglass"/><path d="M201.6 68.6 L244.5 67.4 L258.6 77.0 L265.8 89.0 L201.6 95.0 Z" class="aglass"/>
    <path d="M111.6 99.2 L198.6 96.2 L266.4 90.2" class="achrome"/><path d="M199.5 68.0 L199.5 96.8 L194.4 135.5" class="aline"/>
    <ellipse cx="24.6" cy="110.0" rx="7" ry="4.5" class="ahead" transform="rotate(-20 24.6 110.0)"/>
    <ellipse cx="281.4" cy="97.4" rx="5" ry="6" class="atail"/>
    <ellipse cx="106.5" cy="100.4" rx="5" ry="3.5" class="abody"/>
    <circle cx="60.6" cy="140.0" r="22" class="atire"/><circle cx="60.6" cy="140.0" r="14.5" class="arim"/><line x1="60.2" y1="136.5" x2="59.0" y2="126.6" class="aspoke"/><line x1="61.0" y1="136.5" x2="62.2" y2="126.6" class="aspoke"/><line x1="63.8" y1="138.5" x2="72.8" y2="134.3" class="aspoke"/><line x1="64.0" y1="139.3" x2="73.9" y2="137.4" class="aspoke"/><line x1="63.0" y1="142.6" x2="69.8" y2="149.9" class="aspoke"/><line x1="62.3" y1="143.1" x2="67.1" y2="151.8" class="aspoke"/><line x1="58.9" y1="143.1" x2="54.1" y2="151.8" class="aspoke"/><line x1="58.2" y1="142.6" x2="51.4" y2="149.9" class="aspoke"/><line x1="57.2" y1="139.3" x2="47.3" y2="137.4" class="aspoke"/><line x1="57.4" y1="138.5" x2="48.4" y2="134.3" class="aspoke"/><circle cx="60.6" cy="140.0" r="3.2" class="ahub"/><circle cx="247.5" cy="139.1" r="22" class="atire"/><circle cx="247.5" cy="139.1" r="14.5" class="arim"/><line x1="247.1" y1="135.6" x2="245.9" y2="125.7" class="aspoke"/><line x1="247.9" y1="135.6" x2="249.1" y2="125.7" class="aspoke"/><line x1="250.7" y1="137.6" x2="259.7" y2="133.4" class="aspoke"/><line x1="250.9" y1="138.4" x2="260.8" y2="136.5" class="aspoke"/><line x1="249.9" y1="141.7" x2="256.7" y2="149.0" class="aspoke"/><line x1="249.2" y1="142.2" x2="254.0" y2="150.9" class="aspoke"/><line x1="245.8" y1="142.2" x2="241.0" y2="150.9" class="aspoke"/><line x1="245.1" y1="141.7" x2="238.3" y2="149.0" class="aspoke"/><line x1="244.1" y1="138.4" x2="234.2" y2="136.5" class="aspoke"/><line x1="244.3" y1="137.6" x2="235.3" y2="133.4" class="aspoke"/><circle cx="247.5" cy="139.1" r="3.2" class="ahub"/>
  </svg>`;
}
const kmTxt = (l) => fmtDate(l.done_on) + (l.km != null ? " · " + l.km.toLocaleString("sl-SI") + " km" : "");
const logLine = (l, title) => `<button class="line" data-carlog="${l.id}"><span class="txt"><b>${esc(title || l.note)}</b><span>${title ? esc(l.note) : kmTxt(l)}</span></span></button>`;
function carView() {
  const c = car(), m = S.carMode === "m";
  let panel;
  if (!m) {
    // Details: every part at once
    panel = Object.entries(CAR_PARTS).map(([k, p]) => {
      const vals = c?.parts?.[k] || {};
      const kv = (f) => `<div class="kv"><span>${esc(t(f))}</span><span>${esc(vals[f])}</span></div>`;
      const filled = p.fields.filter((f) => vals[f]), yearly = (p.yearly || []).filter((f) => vals[f]);
      return `<div class="card">
    <div class="rowx"><b class="pname">${t(p.name)}</b><button class="chip" data-act="caredit" data-k="${k}">${t("Edit")}</button></div>
    ${filled.length || yearly.length ? filled.map(kv).join("") + (yearly.length ? `<div class="csub">${t("Yearly maintenance")}</div>` + yearly.map(kv).join("") : "") : `<p class="muted" style="margin:0">${t("Nothing filled in yet. Tap Edit to add details.")}</p>`}
  </div>`; }).join("") + `
  ${carGuide().boxes || carGuide().hood ? `<div class="label">${t("Guides")}</div>
  <div class="list">${carGuide().hood ? `<button class="line" data-go="hood"><span class="txt"><b>${t("Under the hood")}</b><span>${t("What is what in the engine bay, on your photo")}</span></span><span class="chev">›</span></button>` : ""}
  ${carGuide().boxes ? `<button class="line" data-go="fuses"><span class="txt"><b>${t("Fuses")}</b><span>${Object.values(carGuide().boxes)[0].byName ? t("What each fuse is for, from the manual") : t("What each fuse is for, on a photo of your fuse box")}</span></span><span class="chev">›</span></button>` : ""}</div>` : ""}`;
  } else {
    // Maintenance: every part's jobs and history at once
    panel = Object.entries(MAINT_PARTS).map(([k, p]) => {
      const jobs = (carGuide()?.jobs || []).filter((j) => j.part === k), logs = partLogs(k);
      return `<div class="label">${t(p.name)}</div>
  <div class="list">${jobs.map((j) => { const last = partLogs("job:" + j.id)[0];
    return `<button class="line" data-job="${j.id}"><span class="txt"><b>${esc(jobName(j))}</b><span>${last ? t("Last done {0}", kmTxt(last)) : t("Not done yet")}</span></span><span class="chev">›</span></button>`; }).join("")}${logs.map((l) => logLine(l)).join("")}</div>
  <button class="link" data-act="carlognew" data-k="${k}">${t("+ Add to history")}</button>`; }).join("");
  }
  return `<button class="back" data-go="home">${t("‹ Home")}</button>
  <div class="top"><h1>${c ? `<button class="tname" data-act="carname" aria-label="${t("Rename car")}">${esc(t(c.name || "Car"))} <span class="pen" aria-hidden="true">✎</span></button>` : esc(t("Car"))}</h1></div>
  <div class="chips">${S.cars.map((x) => `<button class="chip" data-carpick="${x.id}" aria-pressed="${x.id === c?.id}">${esc(t(x.name))}</button>`).join("")}<button class="chip" data-act="caradd">${t("+ Add car")}</button></div>
  <div class="carstage">${carSvg()}</div>
  <div class="seg">${[["d", "Details"], ["m", "Maintenance"]].map(([v, l]) => `<button data-cmode="${v}" aria-pressed="${(S.carMode || "d") === v}">${t(l)}</button>`).join("")}</div>
  ${panel}`;
}
async function ensureCar() {
  if (S.cars.length) return;
  try { S.cars = [await store.addCar({ name: "My car", parts: {} })]; } catch (e) { console.error("car", e); }
}

/* ---------- maintenance jobs: guide + done list ---------- */
const jobName = (j) => (getLang() === "sl" ? j.sl : j.en);
const curJob = () => carGuide()?.jobs.find((j) => j.id === S.job);
// a guide LL wrote in the app (stored per car in parts.guides) wins over the built-in one
const jobGuide = (j) => car()?.parts?.guides?.[j.id] || (getLang() === "sl" && j.guideSl ? j.guideSl : j.guide);
/** Shrinks a photo to at most 1000 px and returns it as a JPEG data URL (stored inside the guide). */
function photoData(file, max = 1000) {
  return new Promise((ok, bad) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL("image/jpeg", 0.72)); };
    img.onerror = () => { URL.revokeObjectURL(url); bad(new Error("photo")); }; img.src = url;
  });
}
function jobView() {
  const j = curJob(); if (!j) { S.screen = "car"; return carView(); }
  const g = jobGuide(j), logs = partLogs("job:" + j.id);
  return `<button class="back" data-go="car">${t("‹ Maintenance")}</button>
  <div class="top"><h1>${esc(jobName(j))}</h1></div>
  <div class="card"><span class="label">${t("Guide · tools")}</span>
    ${g ? `${g.tools?.length ? `<div class="chips">${g.tools.map((x) => `<span class="chip static">${esc(x)}</span>`).join("")}</div>` : ""}
    ${S.jobOpen ? `<ol class="steps">${g.steps.map((st) => `<li><span>${esc(st.text)}${st.photo ? `<img src="${st.photo}" alt="" loading="lazy">` : ""}</span></li>`).join("")}</ol>` : ""}
    <button class="link" data-act="jobmore">${S.jobOpen ? t("Show less") : t("View full guide ›")}</button>`
    : `<p class="muted" style="margin:0">${t("No guide yet.")}</p>`}
    <button class="link" data-act="guideedit">${g ? t("Edit guide") : t("Write a guide")}</button>
  </div>
  <div class="label">${t("Done|car")}</div>
  <div class="list">${logs.length ? logs.map((l) => `<button class="line" data-carlog="${l.id}"><span class="txt"><b>${kmTxt(l)}</b>${l.note ? `<span>${esc(l.note)}</span>` : ""}</span></button>`).join("") : `<p class="empty">${t("Not done yet.")}</p>`}</div>
  <button class="btn" data-act="jobdone">${t("+ I did it today")}</button>
  ${j.yearly ? `<p class="muted">${t("Saving adds \"{0}\" to your calendar 1 year later, with your usual reminders.", jobName(j))}</p>` : ""}`;
}

/* ---------- under the hood: engine bay photo with numbered parts ---------- */
function hoodView() {
  const h = carGuide().hood, sel = h.parts.find((x) => x.n === S.hoodSel), nm = (x) => (getLang() === "sl" ? x.sl : x.en);
  return `<button class="back" data-go="car">${t("‹ Car")}</button>
  <div class="top"><h1>${t("Under the hood")}</h1></div>
  <div class="fscroll"><div class="fstage" style="aspect-ratio:${h.ratio}"><img src="${h.photo}" alt="${t("Engine bay")}">${h.parts.map((x) => `<button class="fpin${x.n === S.hoodSel ? " sel" : ""}" data-hood="${x.n}" style="left:${x.at[0]}%;top:${x.at[1]}%" aria-label="${esc(nm(x))}">${x.n}</button>`).join("")}</div></div>
  ${sel ? `<div class="card finfo"><span class="muted">${sel.n}</span><b>${esc(nm(sel))}</b>${sel.tip ? `<span>${esc(getLang() === "sl" ? sel.tipSl : sel.tip)}</span>` : ""}${sel.fuses && carGuide().boxes ? `<button class="link" data-go="fuses">${t("Open fuses ›")}</button>` : ""}</div>` : `<p class="muted" style="margin:0">${t("Tap a number on the photo.")}</p>`}
  <div class="flist">${h.parts.map((x) => `<button class="frow${x.n === S.hoodSel ? " sel" : ""}" data-hood="${x.n}"><span class="fnum">${x.n}</span><span class="txt">${esc(nm(x))}</span></button>`).join("")}</div>
  <p class="muted">${t("Your photo, seen from the front of the car: the left of the photo is the car's right side.")}</p>`;
}

/* ---------- car guides: fuses ---------- */
const carGuide = () => GUIDES[carGuideKey()] || GUIDES.generic;
const ampTxt = (v) => String(v).replace(".", getLang() === "sl" ? "," : ".") + " A";
const fname = (m) => (m && m[0] ? (getLang() === "sl" ? m[1] : m[0]) : t("Not used"));
// what a fuse is for: one meaning, or both manual versions while the engine bay layout is unknown
function fuseMeanings(f) {
  if (!f.a) return [{ m: f.b }];
  if (ENGINE_LAYOUT === "A") return [{ m: f.a }];
  if (ENGINE_LAYOUT === "B") return [{ m: f.b }];
  if (f.a[0] === f.b[0] && f.a[2] === f.b[2]) return [{ m: f.b }];
  return [{ v: "B", m: f.b }, { v: "A", m: f.a }];
}
const fuseCarLine = (f) => f.car == null ? t("Not visible in your photo") : f.car === 0 ? t("Empty in your car") : t("In your car: {0}", ampTxt(f.car));
function fuseInfo(f) {
  const ms = fuseMeanings(f);
  const rated = ms.map((x) => x.m[2]).filter(Boolean);
  const differs = f.car > 0 && rated.length && !rated.some((r) => r.split(" / ").map(Number).includes(f.car));
  return `<div class="card finfo"><span class="muted">${t("Fuse {0}", f.n)}</span>
    ${ms.map((x) => `<div class="fmean">${x.v ? `<span class="fver">${t("Version {0}", x.v)}</span>` : ""}<b>${esc(fname(x.m))}</b>${x.m[2] ? `<span class="amp">${t("Manual: {0}", ampTxt(x.m[2]))}</span>` : ""}</div>`).join("")}
    <span class="muted">${fuseCarLine(f)}</span>
    ${differs ? `<div class="fwarn">${t("The fuse in your car is different from the manual. Worth checking.")}</div>` : ""}</div>`;
}
function fusesByNameView() {
  const g = carGuide(), k = S.fuseBox, box = g.boxes[k], nm = (b) => (getLang() === "sl" ? b.sl : b.en), sel = box.fuses.find((f) => f.n === S.fuseSel);
  return `<button class="back" data-go="car">${t("‹ Car")}</button>
  <div class="top"><h1>${t("Fuses")}</h1></div>
  <div class="chips">${Object.entries(g.boxes).map(([b, x]) => `<button class="chip" data-fbox="${b}" aria-pressed="${b === k}">${esc(nm(x))}</button>`).join("")}</div>
  ${box.photo ? `<div class="fscroll" id="fstage"><div class="fstage" style="aspect-ratio:${box.ratio}"><img src="${box.photo}" alt="">${box.fuses.filter((f) => f.at).map((f) => `<button class="fpin${f.n === S.fuseSel ? " sel" : ""}" data-fuse="${f.n}" style="left:${f.at[0].toFixed(1)}%;top:${f.at[1].toFixed(1)}%" aria-label="${esc(f.name)}">${f.n}</button>`).join("")}</div></div>` : ""}
  ${sel ? `<div class="card finfo"><span class="muted">${sel.n}</span><b>${esc(sel.name)} · ${ampTxt(sel.amps)}</b><span>${esc(getLang() === "sl" ? sel.sl : sel.en)}</span></div>`
    : `<p class="muted" style="margin:0">${t(box.photo ? "The drawing is from the manual. Tap a number, or search below." : "Find the fuse by the name printed on the label inside the fuse box lid.")}</p>`}
  <input id="fuse-q" class="fsearch" type="search" placeholder="${t("What stopped working? e.g. radio")}" value="${esc(S.fuseQ)}" autocomplete="off">
  <div class="flist" id="fuse-list">${fuseRows(box, S.fuseQ)}</div>
  <p class="muted">${t("From the owner's manual, pages {0}. Your car may not have every fuse listed. Always replace a fuse with one of the same amps.", box.pages)}</p>`;
}
const fuseRows = (box, q) => {
  q = q.trim().toLowerCase();
  if (box.byName) { // fuses known only by the name on the box label (no photo yet)
    const rows = box.fuses.filter((f) => !q || (f.name + " " + f.en + " " + f.sl).toLowerCase().includes(q));
    return rows.length ? rows.map((f) => `<button class="frow${f.n === S.fuseSel ? " sel" : ""}" data-fuse="${f.n}"><span class="fnum${f.at ? "" : " off"}">${f.n}</span><span class="txt"><b>${esc(f.name)}</b><span>${esc(getLang() === "sl" ? f.sl : f.en)}</span></span><span class="amp">${ampTxt(f.amps)}</span></button>`).join("")
      : `<p class="empty">${t("Nothing found. Try another word, e.g. \"wiper\" or \"radio\".")}</p>`;
  }
  const hit = (f) => !q || String(f.n) === q || fuseMeanings(f).some((x) => (x.m[0] + " " + x.m[1]).toLowerCase().includes(q));
  const rows = box.fuses.filter(hit).filter((f) => q || fuseMeanings(f).some((x) => x.m[0]) || f.car > 0);
  return rows.length ? rows.map((f) => `<button class="frow${f.n === S.fuseSel ? " sel" : ""}" data-fuse="${f.n}"><span class="fnum${f.car === 0 ? " off" : ""}">${f.n}</span><span class="txt">${fuseMeanings(f).map((x) => `<span>${x.v ? `<i>${x.v}</i> ` : ""}${esc(fname(x.m))}</span>`).join("")}</span><span class="amp">${f.car > 0 ? ampTxt(f.car) : f.car === 0 ? "–" : ""}</span></button>`).join("")
    : `<p class="empty">${t("Nothing found. Try another word, e.g. \"wiper\" or \"radio\".")}</p>`;
};
function fusesView() {
  const g0 = carGuide(); if (!g0.boxes[S.fuseBox]) S.fuseBox = Object.keys(g0.boxes)[0];
  if (g0.boxes[S.fuseBox].byName) return fusesByNameView();
  const g = g0, k = S.fuseBox, box = g.boxes[k], sel = box.fuses.find((f) => f.n === S.fuseSel);
  const pins = box.fuses.filter((f) => f.at).map((f) => `<button class="fpin${f.car === 0 ? " off" : ""}${f.n === S.fuseSel ? " sel" : ""}" data-fuse="${f.n}" style="left:${f.at[0].toFixed(1)}%;top:${f.at[1].toFixed(1)}%" aria-label="${t("Fuse {0}", f.n)}">${f.n}</button>`).join("");
  return `<button class="back" data-go="car">${t("‹ Car")}</button>
  <div class="top"><h1>${t("Fuses")}</h1></div>
  <div class="chips">${["engine", "boot"].map((b) => `<button class="chip" data-fbox="${b}" aria-pressed="${b === k}">${t(b === "engine" ? "Engine bay" : "Boot")}</button>`).join("")}</div>
  <div class="fscroll" id="fstage"><div class="fstage" style="width:${(box.zoom || 1) * 100}%;aspect-ratio:${box.ratio}"><img src="${box.photo}" alt="${t(k === "engine" ? "Engine bay fuse box" : "Boot fuse box")}">${pins}</div></div>
  ${box.zoom ? `<p class="muted" style="margin:-8px 0 0">${t("Swipe the photo sideways to see all of it.")}</p>` : ""}
  ${sel ? fuseInfo(sel) : `<p class="muted" style="margin:0">${t("Tap a number on the photo, or search below.")}</p>`}
  <input id="fuse-q" class="fsearch" type="search" placeholder="${t("What stopped working? e.g. radio")}" value="${esc(S.fuseQ)}" autocomplete="off">
  <div class="flist" id="fuse-list">${fuseRows(box, S.fuseQ)}</div>
  ${k === "engine" && !ENGINE_LAYOUT ? `<p class="muted">${t("Your manual has two layouts for this box (A and B), and your car fits neither fully. Where they differ, both are shown.")}</p>` : ""}
  <p class="muted">${t("From the owner's manual, pages {0}. Always replace a fuse with one of the same amps.", box.pages)}</p>`;
}

/* ---------- inbox (mail Claude checks at 8:00, 10:00, 12:00 and filters with the rules LL taught) ---------- */
async function loadMail() {
  try { const m = await store.mail(); S.mail = m.items || []; S.mailCheck = m.lastCheck; } catch (e) { console.error("mail", e); S.mail = S.mail || []; }
}
const mailNew = () => (S.mail || []).filter((m) => !m.seen_at);
const mailWhen = (ts) => { const d = new Date(ts); return fmtDay(iso(d)) + " " + d.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }); };
function mailLine() {
  const n = mailNew().length;
  return `<button class="line" data-go="inbox"><span class="dot c-mail">${ICON.mail}</span>
    <span class="txt"><b>${n ? plural(n, "new mail", "new mails", "novo sporočilo", "novi sporočili", "nova sporočila", "novih sporočil") : t("No new mail")}</b><span>${S.mailCheck ? t("Inbox · checked {0}", mailWhen(S.mailCheck)) : t("Inbox")}</span></span>
    ${n ? `<span class="val mailn">${n}</span>` : ""}</button>`;
}
// plain text with clickable links, line breaks kept
const linkify = (txt) => esc(txt).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
function mailCard(m) {
  const att = Array.isArray(m.attachments) ? m.attachments : [];
  const imgs = att.filter((a) => a.src), files = att.filter((a) => !a.src);
  return `<div class="card mail${m.seen_at && !m._new ? "" : " new"}">
    <div class="mhead"><b>${esc(m.sender_name || m.sender_email)}</b><span class="muted">${mailWhen(m.received_at)}</span></div>
    ${m.subject ? `<div class="msub">${esc(m.subject)}</div>` : ""}
    ${m.body ? `<div class="mbody">${m.is_summary ? `<span class="label">${t("Summary")}</span> ` : ""}${linkify(m.body)}</div>` : ""}
    ${(m.links || []).length ? `<div class="mlinks">${m.links.map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`).join("")}</div>` : ""}
    ${imgs.map((a) => `<img class="mimg" src="${esc(a.src)}" alt="${esc(a.name || "")}" loading="lazy">`).join("")}
    ${files.length ? `<div class="mfiles">${files.map((a) => `<span class="chip">📎 ${esc(a.name)}</span>`).join("")}</div>` : ""}
    ${m.reply_draft ? `<div class="mreply"><span class="label">${t("Suggested reply")}</span><div class="mbody">${esc(m.reply_draft)}</div>
      <div class="mrow"><button class="chip" data-act="mailcopy" data-id="${m.id}">${t("Copy")}</button>${m.reply_draft_url ? `<a class="chip" href="${esc(m.reply_draft_url)}" target="_blank" rel="noopener">${t("Draft is in Gmail")}</a>` : ""}</div></div>` : ""}
    <div class="mrow">${m.gmail_url ? `<a class="mopen" href="${esc(m.gmail_url)}" target="_blank" rel="noopener">${t("Open in Gmail")}</a>` : "<span></span>"}
      <button class="mdel${S.mailDel === m.id ? " sure" : ""}" data-act="maildel" data-id="${m.id}">${S.mailDel === m.id ? t("Tap again to remove") : t("Remove")}</button></div>
  </div>`;
}
function inboxView() {
  const list = S.mail || [];
  return `<button class="back" data-go="home">${t("‹ Home")}</button>
  <div class="top"><h1>${t("Inbox")}</h1></div>
  <p class="muted" style="margin:0">${t("Checked at 8:00, 10:00 and 12:00. Only mails you said you want to see.")}${S.mailCheck ? " " + t("Last check: {0}", mailWhen(S.mailCheck)) : ""}</p>
  ${list.length ? list.map(mailCard).join("") : `<p class="empty">${t("No mails yet. New ones appear after the next check.")}</p>`}`;
}
async function openInbox() {
  await loadMail();
  if (S.screen === "inbox") render();
  const ids = mailNew().map((m) => m.id);
  if (!ids.length) return;
  try { await store.markMailSeen(ids); } catch (e) { console.error("mail seen", e); }
  // count on Home drops; the cards stay highlighted until the next load
  const now = new Date().toISOString();
  S.mail.forEach((m) => { if (ids.includes(m.id)) { m.seen_at = now; m._new = true; } });
}

/* ---------- work (Delo): customers to call; Claude checks the sales calendar and fills in what data is still missing ---------- */
async function loadWork() {
  try { const w = await store.work(); S.work = w.leads || []; S.workCheck = w.lastCheck; } catch (e) { console.error("work", e); S.work = S.work || []; }
}
const workWhen = (ts) => { if (!ts) return ""; const d = new Date(ts); return (iso(d) === today() ? "" : fmtDay(iso(d)) + " ") + d.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }); };
// the same SMS after every sale: contract by e-mail, SIM cards by post, customer texts back when they arrive (LL presses Send)
function workSms(l) {
  const o = l.offer || "", tv = /TV|internet/i.test(o), mob = /MIO|mobil/i.test(o) || !tv;
  let m = "Pozdravljeni! V kratkem boste po e-pošti prejeli pogodbo.";
  if (mob) m += " Ko jo podpišete, bodo po pošti poslane SIM. Ob prejemu SIM mi prosim sporočite, da uredim prenos vaše številke.";
  if (tv) m += mob ? " Glede priklopa televizije vas bodo obvestili po telefonu." : " Ko jo podpišete, vas bodo glede priklopa obvestili po telefonu.";
  return m + " Lep pozdrav, Luka (A1)";
}
// customer didn't answer: say what the call was about and which data is still needed (LL presses Send).
// Items the customer can't send (package, connection check, notes) and boxes LL already filled are left out.
// Osebni dokument number + validity count as one item. More than 3 items: short text asking when to call back.
const SKIP_ASK = /paket|priklju|preverb|preveri|opomb/i;
function askLabel(x) {
  const b = x.replace(/\s*\(.*?\)\s*/g, " ").trim(), lo = b.toLowerCase();
  if (/davčn/.test(lo)) return "davčno številko";
  if (/osebn|veljavnost/.test(lo)) return "številko in veljavnost osebnega dokumenta";
  if (/rojst/.test(lo)) return "datum rojstva";
  if (/e-po|email|mail/.test(lo)) return "e-poštni naslov";
  if (/število tv|televiz/.test(lo)) return "število televizorjev (in koliko je pametnih)";
  if (/za prenos/.test(lo)) return "številke, ki jih prenašate";
  if (/^račun/.test(lo)) return "sliko zadnjega računa " + b.split(/\s+/).slice(1).join(" ");
  if (/kupca/.test(lo)) return "številko kupca";
  if (/uporabni/.test(lo)) return "uporabniško ime " + b.split(/\s+/).slice(2).join(" ");
  return lo;
}
function workAsks(l) {
  const f = l.filled || {}, out = [];
  for (const x of l.missing || []) { if (SKIP_ASK.test(x) || String(f[x] || "").trim()) continue; const a = askLabel(x).trim(); if (!out.includes(a)) out.push(a); }
  return out;
}
function workNoAnswerSms(l, time) {
  const o = l.offer || "", tv = /TV|internet/i.test(o), mob = /MIO|mobil/i.test(o), asks = workAsks(l);
  if (asks.length > 3) return `Pozdravljeni, klical sem vas glede A1 naročnine. Vas lahko danes ob ${time || "__"} pokličem? Lep pozdrav, Luka (A1)`;
  let m = tv && mob ? "Pozdravljeni, klical sem vas glede naročnine za internet in televizijo ter mobilnih naročnin, ki jih prenašate na A1."
    : tv ? "Pozdravljeni, klical sem vas glede naročnine za internet in televizijo, ki jo prenašate na A1."
    : mob ? "Pozdravljeni, klical sem vas glede prenosa mobilnih naročnin." : "Pozdravljeni, klical sem vas glede A1 naročnine.";
  if (asks.length) m += ` Potreboval bom še ${asks.length > 1 ? asks.slice(0, -1).join(", ") + " in " + asks[asks.length - 1] : asks[0]}.`;
  return m + " Pogodbo vam bom nato poslal po e-pošti. Kdaj imate čas, da se slišiva? Lep pozdrav, Luka (A1)";
}
const nextHour = () => { const d = new Date(Date.now() + 90 * 60e3); return String(d.getHours()).padStart(2, "0") + ":00"; };
const smsHref = (p, body) => "sms:" + String(p || "").replace(/[^\d+]/g, "") + "?body=" + encodeURIComponent(body);
const localDT = (ts) => { const d = ts ? new Date(ts) : new Date(); const p = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const telHref = (p) => "tel:" + String(p || "").replace(/[^\d+]/g, "");
function workView() {
  const list = S.work || [];
  return `${workOnly() ? `<div class="wrow"><button class="chip" data-act="reminders">${t("Reminders")}</button><button class="chip" data-act="signout">${t("Sign out")}</button></div>` : `<button class="back" data-go="home">${t("‹ Home")}</button>`}
  <div class="top"><h1>${t("Work")}</h1></div>
  ${pushBanner()}
  ${S.workCheck ? `<p class="muted" style="margin:0">${t("Checked {0}", mailWhen(S.workCheck))}</p>` : ""}
  ${list.length ? `<div class="list">${list.map((l) => {
    const n = (l.missing || []).length;
    return `<button class="line" data-wlead="${l.id}"><span class="wtime">${esc(workWhen(l.call_at)) || "–"}</span>
      <span class="txt"><b>${esc(l.name)}${l.status === "busy" ? ` <span class="wbusy">${t("In progress")}</span>` : ""}</b><span>${esc(l.offer || "")}</span></span>
      <span class="val ${n ? "wmiss" : "wok"}">${n ? t("Missing {0}", n) : t("All there")}</span></button>`;
  }).join("")}</div>` : `<p class="empty">${t("No customers to call.")}</p>`}`;
}
const CLAUDE_CHAT = "https://claude.ai/code/project/chan_01VqLoqArrPr7LWBnYECekCs?thread=cmsg_01VqLoqArrPr7LWBnYECekCsJEkMPNNtHFncq65VDWtG6M";
// tax / ID number LL types on the customer's page: kept only on this phone until the sale is entered (never in the database)
const WSEC_KEY = "lukaapp-wsec";
function wsecAll() { try { return JSON.parse(localStorage.getItem(WSEC_KEY) || "{}"); } catch (e) { return {}; } }
function wsecGet(id) { return wsecAll()[id] || {}; }
function wsecSet(id, k, v) { const a = wsecAll(); a[id] = { ...(a[id] || {}), [k]: String(v || "").trim() }; if (!a[id].tax && !a[id].doc) delete a[id]; localStorage.setItem(WSEC_KEY, JSON.stringify(a)); }
function wsecClear(id) { const a = wsecAll(); delete a[id]; localStorage.setItem(WSEC_KEY, JSON.stringify(a)); }
// which of the two are already in the lead / dnevnik (the check writes "Davčna številka: v leadu (dnevnik)" into "Already have")
const WSEC_RE = { tax: /davčn/i, doc: /osebn/i };
function wsecInLead(l, k) { return (l.have || []).some((h) => { const i = h.indexOf(": "); return i > 0 && WSEC_RE[k].test(h.slice(0, i)) && h.slice(i + 2).trim(); }); }
// LL 23.12: in the lead / dnevnik (or typed on this phone) -> grey box; really missing -> red, under "Still missing"
function wsecMissing(l) { const v = wsecGet(l.id); return l.sent_at ? [] : ["tax", "doc"].filter((k) => !v[k] && !wsecInLead(l, k)); }
function wsecBox(l, k) {
  const v = wsecGet(l.id), label = k === "tax" ? t("Tax number") : t("ID document number");
  const hint = !v[k] && wsecInLead(l, k) ? `<small class="muted">${t("In the lead / dnevnik: the server takes it from there. Type it only to use a different one.")}</small>` : "";
  return `<div class="wfield${v[k] ? " done" : ""}"><span>${esc(label)}</span><div class="wfrow"><input data-wsec="${k}" data-id="${l.id}" aria-label="${esc(label)}" autocomplete="off" ${k === "tax" ? 'inputmode="numeric"' : ""} value="${esc(v[k] || "")}"></div>${hint}</div>`;
}
// "7.12.2000", "07/12/2000", "7 12 2000", "07122000" or 2000-12-07 -> [day, month, year]; null when it isn't a real date
function readDate(x) {
  const t = String(x || "").trim(), i = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), m = i ? [0, i[3], i[2], i[1]] : t.match(/^(\d{1,2})[\s./,-]+(\d{1,2})[\s./,-]+(\d{4})\.?$/) || t.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3], real = new Date(y, mo - 1, d);
  return y > 1900 && y < 2100 && real.getFullYear() === y && real.getMonth() === mo - 1 && real.getDate() === d ? [d, mo, y] : null;
}
const two = (n) => String(n).padStart(2, "0");
const slashDate = (x) => { const d = readDate(x); return d ? `${two(d[0])}/${two(d[1])}/${d[2]}` : String(x || ""); };
const isoDate = (x) => { const d = readDate(x); return d ? `${d[2]}-${two(d[1])}-${two(d[0])}` : ""; };
// LL's rule: day 0-3 waits for a second digit, 4-9 is a day by itself; month 0-1 waits, 2-9 is a month by itself; then 4 digits for the year.
// Nothing is added while deleting or when the cursor isn't at the end.
function maskDate(v, was = "", at = v.length) {
  if (/\p{L}/u.test(v) || v.length < was.length || at < v.length) return v;
  if (v.length - was.length > 1) { const whole = readDate(v); if (whole) return slashDate(v); } // pasted or dictated in one go
  let out = "", part = 0, cur = "";
  const close = () => { out += cur + "/"; cur = ""; part++; };
  for (const c of v) {
    if (!/\d/.test(c)) { if (part < 2 && cur && cur !== "0") close(); continue; }
    if (part === 2) { if (cur.length < 4) cur += c; continue; }
    const max = part ? 12 : 31, wait = part ? 1 : 3;
    if (cur && +(cur + c) > max) { close(); if (part === 2) { cur = c; continue; } } // "35" can't be a day: 3/ and then 5
    if (cur === "0" && c === "0") continue;
    cur += c;
    if (cur.length === 2 || +cur > (part ? 1 : wait)) close();
  }
  return out + cur;
}
const isDateLabel = (label) => /rojst|veljav/i.test(label) && !/števil|št\./i.test(label);
// one box per missing item: type it in during the call, or tap the mic and say it; saved when you leave the box
function wField(l, label, long) {
  const v = (l.filled || {})[label] || "";
  const attrs = `data-wfill="${esc(label)}" aria-label="${esc(label)}" autocomplete="off"${!long && isDateLabel(label) ? ` data-dmy placeholder="DD/MM/LLLL"${/rojst/i.test(label) ? ' inputmode="numeric"' : ""}` : ""}`;
  return `<div class="wfield${v ? " done" : ""}"><span>${esc(label)}</span><div class="wfrow">
    ${long ? `<textarea ${attrs} class="wgrow" rows="${Math.max(3, String(v).split("\n").length + Math.ceil(String(v).length / 34))}">${esc(v)}</textarea>` : `<input ${attrs} value="${esc(v)}">`}
    <button type="button" class="wcopy" data-act="wcopy" data-label="${esc(label)}" aria-label="${t("Copy")}">⧉</button></div></div>`;
}
// dictated values come with spaces and small letters: "ie 245 368" -> "IE245368", "11122015" -> "11/12/2015"
function tidyDictation(label, text) {
  if (/veljav|rojst|datum/i.test(label)) {
    return slashDate(text);
  }
  if (/uporabni/i.test(label)) return text.replace(/\s+/g, "");
  if (/osebn|davčn|račun|kupca|pogodb/i.test(label)) return text.replace(/\s+/g, "").toUpperCase();
  if (/^[\d\s\-\/.]+$/.test(text)) return text.replace(/\s+/g, "");
  return text;
}
// tax and ID document numbers stay on the phone only (LL's rule): they go straight to the sales site with "Enter sale", never into the database
const WSECRET = /davčn|osebn/i;
const workPublicFill = (f) => Object.fromEntries(Object.entries(f || {}).filter(([k]) => !WSECRET.test(k)));
async function saveWorkFill(l) {
  try { await store.setWorkFill(l.id, workPublicFill(l.filled)); } catch (e) { console.error("work fill", e); toast(t("Not saved")); }
}
// the sale form: Claude's structured sale data, topped up from boxes LL filled and from "Already have"; LL can change any value
const PORT_OPS = ["Telemach", "Telekom Slovenije", "T2", "HOT", "BOB", "A1"];
const portOp = (x) => /telemach/i.test(x || "") ? "Telemach" : /telekom/i.test(x || "") ? "Telekom Slovenije" : /\bt-?2\b/i.test(x || "") ? "T2" : /\bhot\b/i.test(x || "") ? "HOT" : /\bbob\b/i.test(x || "") ? "BOB" : /^a1$/i.test(x || "") ? "A1" : "";
const portCount = (g) => { let n = 0; while (`n${n}_op` in g) n++; return n; };
function workSaleDraft(l) {
  const s = l.sale || {}, f = l.filled || {}, have = l.have || [];
  const pick = (re) => { for (const [k, x] of Object.entries(f)) if (!WSECRET.test(k) && re.test(k) && String(x).trim()) return String(x).trim();
    for (const h of have) { const i = h.indexOf(": "); if (i > 0 && re.test(h.slice(0, i)) && !/v leadu/i.test(h)) return h.slice(i + 2).replace(/\s*\(.*\)\s*$/, "").trim(); } return ""; };
  const d = slashDate;
  const nm = (pick(/^ime/i) || l.name || "").trim(), sp = nm.indexOf(" ");
  const tv = pick(/število tv/i), tvN = (tv.match(/(\d+)\s*navad/) || [])[1], smN = (tv.match(/(\d+)\s*pametn/) || [])[1];
  // numbers to port: from the sale, else from the lead / dnevnik, else the contact number (LL's rule); operator and receipt from "Račun Telemach: CLB-…"
  const bill = have.find((h) => /^račun/i.test(h)) || "", rec = bill.includes(": ") ? bill.slice(bill.indexOf(": ") + 2).replace(/\s*\(.*\)\s*$/, "").trim() : "";
  const op0 = portOp(bill.split(":")[0]) || portOp((have.find((h) => /prenos/i.test(h)) || "").split(":")[0]) || portOp(l.offer);
  const phones = (x) => [...String(x || "").matchAll(/(?<!\d)0\d{2}[\s/-]?\d{3}[\s-]?\d{3}(?!\d)/g)].map((m) => m[0].replace(/\D/g, ""));
  const named = [...have.filter((h) => /prenos/i.test(h.split(":")[0])), ...Object.entries(f).filter(([k]) => /prenos/i.test(k)).map(([, x]) => x)].flatMap(phones);
  const list = s.mob?.numbers?.length ? s.mob.numbers : [...new Set(named.length ? named : phones(s.phone || l.phone || pick(/^telefon/i)))].map((number) => ({ number }));
  const ports = Object.fromEntries((list.length ? list : [{}]).flatMap((n, k) => [[`n${k}_num`, n.number || ""], [`n${k}_op`, n.new ? "new" : portOp(n.operator) || op0], [`n${k}_rec`, n.new ? "" : n.receipt || (!n.operator || portOp(n.operator) === op0 ? rec : "")]]));
  const exp = s.doc_expiry || pick(/veljavnost/i);
  const a0 = s.address || pick(/^naslov|ulica/i), h0 = s.house || pick(/hišn/i), ad = (h0 ? null : splitAddress(a0)) || { address: a0, house: h0 };
  return { first: s.first || (sp > 0 ? nm.slice(0, sp) : nm), last: s.last || (sp > 0 ? nm.slice(sp + 1) : ""), phone: s.phone || pick(/^telefon/i) || l.phone || "",
    email: s.email || pick(/e-?po[sš]ta|email/i), dob: d(s.dob || pick(/rojstv/i)), doc_expiry: /trajn/i.test(exp) ? "trajno" : d(exp),
    address: ad.address, house: ad.house, postal: s.postal || pick(/poštn/i) || ad.postal || "", city: s.city || pick(/^kraj/i) || ad.city || "",
    mode: s.mode || (/MIO/i.test(l.offer || "") && /TV|internet/i.test(l.offer || "") ? "oboje" : /MIO/i.test(l.offer || "") ? "mob" : /TV|internet/i.test(l.offer || "") ? "fix" : ""),
    fpkg: s.fix?.package || pick(/paket tv/i), conn: s.fix?.conn || "", tv: s.fix?.tv ?? tvN ?? "", smart: s.fix?.smart_tv ?? smN ?? "",
    contract: s.fix?.contract_id || rec, cust: s.fix?.username || pick(/kupca|uporabniško|št\. pogodbe|številka pogodbe/i), mpkg: s.mob?.package || ((l.offer || "").match(/\b(Mini|Midi|Maxi|Maksi|Mega)MIO\b/i) || [])[0]?.replace(/^maxi/i, "Maksi") || "", ...ports };
}
// keep what LL already typed in the open sale form before it is drawn again
function keepWorkSaleForm(sh) {
  const f = document.querySelector('[data-form="worksale"]'); if (!f) return;
  sh.form = { ...sh.form, ...Object.fromEntries(new FormData(f)) }; delete sh.form.tax; delete sh.form.doc;
  sh.tax = f.tax.value.trim() || undefined; sh.doc = f.doc.value.trim() || undefined;
}
// A1 Preverba for the address in the open sale form (internet + TV only). Written straight into the page, so typing isn't interrupted.
const pvText = (p) => !p ? "" : p.busy ? t("Checking the address at A1…") : p.ok
  ? t("A1 check: {0}", [[t("A1 optics"), p.optika], ["Ultra + TV", p.ultra], ["RUNE", p.rune], [t("other optics"), p.other]].map(([n, on]) => `${n} ${on ? "✓" : "✗"}`).join(" · "))
  : p.error === "address_not_found" ? t("A1 doesn't know this address. Check the street and postal code.") : t("A1 check gave no answer. Change the address or try again later.");
async function workPreverba(sh) {
  const f = document.querySelector('[data-form="worksale"]'); if (!f || S.sheet !== sh) return;
  const v = (k) => f[k].value.trim(), show = () => { const e = document.getElementById("wpv"); if (e) { e.textContent = pvText(sh.pv); e.hidden = !sh.pv; } };
  const key = [v("address"), v("house"), v("postal"), v("city")].join("|").toLowerCase();
  if (!["fix", "oboje"].includes(v("mode")) || !v("address") || !v("house") || !/^\d{4}$/.test(v("postal"))) { sh.pv = null; sh.pvKey = ""; return show(); }
  if (sh.pvKey === key) return;
  sh.pvKey = key; sh.pv = { busy: true }; show();
  let x; try { x = await store.a1Check({ street: v("address"), house: v("house"), postal: v("postal"), city: v("city") }); } catch (e) { console.error("a1 check", e); }
  if (S.sheet !== sh || sh.pvKey !== key) return;
  sh.pv = x || { error: "no_answer" }; if (!x?.ok) sh.pvKey = x?.error === "address_not_found" ? key : "";
  // fill the connection only when it is empty or was filled by an earlier check; LL's own choice stays
  const c = document.querySelector('[data-form="worksale"] [name="conn"]');
  if (c && x?.ok && (!c.value || c.value === sh.pvConn)) { c.value = x.conn || ""; sh.pvConn = x.conn || ""; if (sh.form) sh.form.conn = c.value; }
  show();
}
// only the fields this sale needs: no TV part for mobile only, no numbers for internet + TV only
function workModeSync() {
  const f = document.querySelector('[data-form="worksale"]'); if (!f) return;
  f.querySelector(".wmobpart").hidden = f.mode.value === "fix"; f.querySelector(".wfixpart").hidden = f.mode.value === "mob";
}
// house number typed (or found) together with the street, e.g. "Dunajska cesta 5a, 1000 Ljubljana": split it into its own fields
const splitAddress = (a) => { const m = String(a || "").trim().match(/^(.*\p{L}.*?)[\s,]+(\d+\s?[a-zčšž]?)(?:\s*,?\s*(\d{4})\s+(\p{L}.*))?$/iu); return m ? { address: m[1].replace(/,$/, ""), house: m[2].replace(/\s/g, ""), postal: m[3] || "", city: (m[4] || "").trim() } : null; };
function workSplitAddress() {
  const f = document.querySelector('[data-form="worksale"]'); if (!f || f.house.value.trim()) return;
  const x = splitAddress(f.address.value); if (!x) return;
  f.address.value = x.address;
  for (const k of ["house", "postal", "city"]) if (x[k] && !f[k].value.trim()) { f[k].value = x[k]; f[k].classList.remove("wempty"); }
}
// typed form -> the sale JSON the sales-site function reads (no tax / ID numbers in it)
function workSaleFromForm(x) {
  const v = (k) => String(x[k] || "").trim(), iso = isoDate;
  const sale = { mode: v("mode") || undefined, first: v("first"), last: v("last"), phone: v("phone").replace(/\s/g, ""), email: v("email"), dob: iso(v("dob")),
    doc_expiry: /trajn/i.test(v("doc_expiry")) ? "trajno" : iso(v("doc_expiry")), address: v("address"), house: v("house"), postal: v("postal"), city: v("city") };
  if (sale.mode === "fix" || sale.mode === "oboje") sale.fix = { package: v("fpkg"), conn: v("conn"), tv: v("tv") === "" ? 1 : +v("tv"), smart_tv: +v("smart") || 0,
    contract_id: v("contract") || undefined, username: v("cust") || undefined };
  if (sale.mode === "mob" || sale.mode === "oboje") sale.mob = { package: v("mpkg"), numbers: Array.from({ length: portCount(x) }, (_, k) => x[`n${k}_op`] === "new" ? { new: true }
    : { number: v(`n${k}_num`).replace(/[^\d+]/g, ""), operator: v(`n${k}_op`), receipt: v(`n${k}_rec`) }).filter((n) => n.new || n.number) };
  return sale;
}
function workLeadView() {
  const l = (S.work || []).find((x) => x.id === S.workId);
  if (!l) return workView();
  const miss = (l.missing || []).filter((x) => !/davčn|osebn/i.test(x)), have = l.have || [];
  const wmiss = wsecMissing(l), wok = l.sent_at ? [] : ["tax", "doc"].filter((k) => !wmiss.includes(k));
  return `<button class="back" data-go="work">${t("‹ Work")}</button>
  <div class="top"><h1>${esc(l.name)}</h1></div>
  <p class="muted" style="margin:0">${l.call_at ? t("Call {0}", workWhen(l.call_at)) + " · " : ""}${esc(l.offer || "")}</p>
  ${l.phone ? `<a class="btn wcall" href="${telHref(l.phone)}">${t("Call {0}", esc(l.phone))}</a>` : ""}
  ${l.phone ? (workAsks(l).length > 3
    ? `<div class="wrow wnoans"><input type="time" id="wnoans-t" value="${nextHour()}" aria-label="${t("Call back at")}"><a class="btn ghost wcall" id="wnoans" data-id="${l.id}" href="${smsHref(l.phone, workNoAnswerSms(l, nextHour()))}">${t("No answer: SMS")}</a></div>`
    : `<a class="btn ghost wcall" href="${smsHref(l.phone, workNoAnswerSms(l))}">${t("No answer: SMS")}</a>`) : ""}
  ${l.phone ? `<a class="btn ghost wcall" href="${smsHref(l.phone, workSms(l))}">${t("SMS after sale")}</a>` : ""}
  <div class="label wmiss">${t("Still missing")}</div>
  ${miss.length || wmiss.length ? `<div class="wbox miss">${miss.map((x) => wField(l, x)).join("")}${wmiss.map((k) => wsecBox(l, k)).join("")}</div>` : `<p class="muted" style="margin:0">${t("Nothing, you have everything.")}</p>`}
  ${wok.length ? `<div class="label">${t("Tax and ID number")}</div><div class="wbox">${wok.map((k) => wsecBox(l, k)).join("")}</div>` : ""}
  ${l.sent_at ? "" : `<p class="muted" style="margin:0">${t("Tax and ID number are kept only on this phone and go into the sale with “Enter sale”.")}</p>`}
  <div class="label">${t("Notes")}</div>
  <div class="wbox">${wField(l, "Opombe", true)}</div>
  <div class="label">${t("Already have")}</div>
  ${have.length ? `<div class="wbox">${have.map((x) => { const v = x.includes(": ") ? x.slice(x.indexOf(": ") + 2) : x, priv = /v leadu/i.test(v); return `<div class="whave"><span>${esc(x)}</span>${priv ? "" : `<button type="button" class="wcopy" data-act="whavecopy" data-v="${esc(v)}" aria-label="${t("Copy")}">⧉</button>`}</div>`; }).join("")}</div>` : `<p class="muted" style="margin:0">–</p>`}
  ${l.sent_at ? `<p class="muted" style="margin:0">${t("Sale entered and sent {0}.", mailWhen(l.sent_at))}</p>`
    : `${l.prepared_at ? `<p class="muted" style="margin:0">${t("Sale entered {0}, not sent yet.", mailWhen(l.prepared_at))}</p>` : ""}<button class="btn" data-act="worksale" data-id="${l.id}">${t("Enter sale")}</button>`}
  ${l.lead_url ? `<a class="chip" href="${esc(l.lead_url)}" target="_blank" rel="noopener" data-act="wleadopen" style="width:fit-content">${t("Open lead")}</a>` : ""}
  <div class="wrow">
    <button class="btn ghost" data-act="workbusy" data-id="${l.id}">${l.status === "busy" ? t("Move call") : t("In progress")}</button>
    <button class="btn ghost" data-act="workno" data-id="${l.id}">${S.workNo === l.id ? t("Tap again: remove") : t("Not interested")}</button>
    <button class="btn" data-act="worksold" data-id="${l.id}">${S.workSold === l.id ? t("Tap again: sold") : t("Sold")}</button>
  </div>
  ${S.workMove === l.id ? `<div class="card wmove"><div class="label" style="margin:0">${t("When will you call?")}</div>
    <input type="datetime-local" id="wmove-at" value="${localDT(l.call_at)}">
    <div class="wrow"><button class="btn ghost" data-act="workmovecancel">${t("Cancel")}</button><button class="btn" data-act="workmove" data-id="${l.id}">${t("Save")}</button></div></div>` : ""}`;
}

/* ---------- wishlist ---------- */
// things to buy: name + optional rough price; ticking one off removes it and offers to log it as an expense
function wishView() {
  const total = S.wishes.reduce((a, w) => a + (Number(w.price) || 0), 0), n = S.wishes.length;
  return `<button class="back" data-go="expenses">${t("‹ Finance")}</button>
  <div class="top"><h1>${t("Wishlist")}</h1>${addChip()}</div>
  <div class="card"><span class="muted">${t("Still to buy · {0}", plural(n, "item", "items", "izdelek", "izdelka", "izdelki", "izdelkov"))}</span><div class="big">${eur(total)}</div></div>
  ${n ? `<div class="label">${t("To buy")}</div>
  <div class="list">${S.wishes.map((w) => `<div class="line wish"><button class="wtick" data-act="wishbought" data-id="${w.id}" aria-label="${t("Bought {0}", esc(w.name))}"></button><button class="wname" data-wish="${w.id}"><b>${esc(w.name)}</b></button><span class="val">${w.price == null ? "" : eur(w.price)}</span></div>`).join("")}</div>
  <p class="muted" style="margin:0;text-align:center">${t("Tick the circle when bought. Tap a name to edit.")}</p>` : `<p class="empty">${t("Nothing on the list yet. Tap + to add what you need.")}</p>`}`;
}

/* ---------- ideas (brainstorm notes; you or the assistant add them) ---------- */
/* ---------- news (daily filtered stories; LL's taps train the filter) ---------- */
// LL 2026-12-21: no more feedback buttons. Each story is Saved (into a category) or Removed (hidden).
// Saving also sets verdict 'want' and removing sets 'topic', so the daily brief keeps learning what LL likes.
const NEWS_CATS = ["Investing", "AI & tech", "Business ideas", "Health & fitness", "Learn later"];
const newsCats = () => [...new Set([...NEWS_CATS, ...(S.news.items || []).map((x) => x.saved_cat).filter(Boolean)])];
const isSaved = (x) => !!x.saved_cat || x.verdict === "want";
async function loadNews() {
  try { S.news.items = await store.news(); S.news.err = null; }
  catch (e) { console.error("news", e); S.news.err = true; S.news.items = S.news.items || []; }
  if (S.screen === "news" && !S.sheet) render();
}
function newsGlance() {
  const it = (S.news.items || []).filter((x) => !x.removed); // always shown: Home has no separate News button any more
  if (!it.length) return `<button class="line" data-go="news"><span class="dot c-news">${ICON.news}</span><span class="txt"><b>${t("No news yet")}</b><span>${t("News")}</span></span></button>`;
  const x = it[0], n = it.filter((i) => i.day === it[0].day).length, tdy = today();
  const when = x.day === tdy ? t("Today") : fmtDay(x.day);
  return `<button class="line" data-go="news"><span class="dot c-news">${ICON.news}</span><span class="txt"><b>${esc(x.title)}</b><span>${t("News")} · ${esc(when)}${n > 1 ? " · " + t("+{0} more", n - 1) : ""}</span></span></button>`;
}
function newsView() {
  const N = S.news, head = `<button class="back" data-go="home">${t("‹ Home")}</button><div class="top"><h1>${t("News")}</h1></div>`;
  if (!N.items) return head + `<p class="empty">${t("Loading…")}</p>`;
  if (!N.items.length) return head + `<p class="empty">${N.err ? t("Could not load. Check your internet connection.") : t("No news yet. New stories come every morning.")}</p>`;
  const live = N.items.filter((x) => !x.removed);
  const topics = [...new Set(live.map((x) => x.topic))];
  const chips = [["all", t("All")], ...topics.map((x) => [x, t(x)]), ["saved", t("Saved")]].map(([k, l]) => `<button class="chip news-chip" data-ntopic="${esc(k)}" aria-pressed="${N.topic === k}">${esc(l)}</button>`).join("");
  const sv = N.topic === "saved";
  const list = live.filter((x) => sv ? isSaved(x) && (N.scat === "all" || (x.saved_cat || "Learn later") === N.scat) : N.topic === "all" || x.topic === N.topic);
  const used = [...new Set(live.filter(isSaved).map((x) => x.saved_cat || "Learn later"))];
  const scats = sv && used.length ? `<div class="nchips">${[["all", t("All saved")], ...used.map((c) => [c, t(c)])].map(([k, l]) => `<button class="chip" data-act="nscat" data-k="${esc(k)}" aria-pressed="${N.scat === k}">${esc(l)}</button>`).join("")}</div>` : "";
  const days = [...new Set(list.map((x) => x.day))];
  const tdy = today(), yd = iso(new Date(Date.now() - 864e5));
  const dayName = (d) => d === tdy ? t("Today") : d === yd ? t("Yesterday") : fmtDay(d);
  const card = (x) => `<div class="ncard"><div class="nmeta"><span class="ntopic">${esc(t(x.topic))}</span><span>${esc([x.source, x.pub_date].filter(Boolean).join(" · "))}</span></div>
    <h2>${esc(x.title)}</h2><p>${esc(x.summary)}</p>
    ${x.more ? (N.open[x.id] ? `<p>${esc(x.more)}</p>` : `<button class="nmore" data-nmore="${x.id}">${t("Read more")}</button>`) : ""}
    ${x.strength ? `<div class="nstr"><b>${esc(t(x.strength_label || "How strong"))}:</b> ${esc(x.strength)}</div>` : ""}
    ${x.url ? `<a class="nlink" href="${esc(x.url)}" target="_blank" rel="noopener">${t("Open source")}</a>` : ""}
    <div class="nbtns2"><button data-act="nsave" data-id="${x.id}" aria-pressed="${isSaved(x)}">${isSaved(x) ? "★ " + esc(t(x.saved_cat || "Learn later")) : "☆ " + t("Save")}</button><button data-act="nremove" data-id="${x.id}">✕ ${t("Remove")}</button></div></div>`;
  return head + `<div class="nchips">${chips}</div>` + scats + (list.length ? days.map((d) => `<div class="label">${esc(dayName(d))}</div>${list.filter((x) => x.day === d).map(card).join("")}`).join("") : `<p class="empty">${t("Nothing here yet.")}</p>`);
}
/* ---------- AI news (LL 2026-12-26): skills, plugins, connectors, features and ideas from Claude's daily AI check ---------- */
const AI_KINDS = [["ideja", "Ideas"], ["znanje", "Ways to work"], ["skill", "Skills"], ["plugin", "Plugins"], ["konektor", "Connectors"], ["funkcija", "New features"], ["varcevanje", "Saving credits"], ["novica", "News"]];
const liveAi = () => (S.ai.items || []).filter((x) => !x.removed);
async function loadAi() {
  try { S.ai.items = await store.aiItems(); S.ai.err = null; }
  catch (e) { console.error("ai", e); S.ai.err = true; S.ai.items = S.ai.items || []; }
  if (S.screen === "ai" && !S.sheet) quietRender();
}
const aiLink = (u, l) => /^https:\/\//.test(u || "") ? `<a class="nlink" href="${esc(u)}" target="_blank" rel="noopener">${l}</a>` : "";
const aiImg = (s) => /^(img\/ai\/|data:image\/)/.test(s?.img || "") ? `<img src="${esc(s.img)}" alt="${esc(s.alt || "")}" loading="lazy">` : "";
function aiCompare(c) {
  if (!c?.a || !c?.b) return "";
  const max = Math.max(Number(c.a.n) || 0, Number(c.b.n) || 0);
  const side = (s) => `<div><b>${esc(s.h || "")}</b>${aiImg(s)}${max && s.n != null ? `<i class="aibar"><i style="width:${Math.max(3, 100 * (Number(s.n) || 0) / max).toFixed(0)}%"></i></i>` : ""}${s.t ? `<span>${esc(s.t)}</span>` : ""}</div>`;
  return `<div class="aicmp">${side(c.a)}${side(c.b)}</div>${c.note ? `<p class="ainote">${esc(c.note)}</p>` : ""}`;
}
function aiView() {
  const A = S.ai, head = `<button class="back" data-go="home">${t("‹ Home")}</button><div class="top"><h1>${t("AI news")}</h1></div>`;
  if (!A.items) return head + `<p class="empty">${t("Loading…")}</p>`;
  const live = liveAi();
  if (!live.length) return head + `<p class="empty">${A.err ? t("Could not load. Check your internet connection.") : t("No news yet. New stories come every morning.")}</p>`;
  const label = Object.fromEntries(AI_KINDS);
  const chips = [["all", t("All")], ...AI_KINDS.filter(([k]) => live.some((x) => x.kind === k)).map(([k, l]) => [k, t(l)]), ["saved", t("Saved")]]
    .map(([k, l]) => `<button class="chip news-chip" data-act="aikind" data-k="${k}" aria-pressed="${A.kind === k}">${esc(l)}</button>`).join("");
  const list = live.filter((x) => A.kind === "all" || (A.kind === "saved" ? x.saved : x.kind === A.kind));
  const tdy = today(), yd = iso(new Date(Date.now() - 864e5));
  const dayName = (d) => d === tdy ? t("Today") : d === yd ? t("Yesterday") : fmtDay(d);
  const card = (x) => {
    const d = x.data || {}, open = A.open[x.id];
    const row = (l, v) => v ? `<p><b>${t(l)}:</b> ${esc(v)}</p>` : "";
    return `<div class="ncard"><div class="nmeta"><span class="ntopic">${esc(t(label[x.kind] || x.kind))}</span><span>${esc([d.maker, d.date && fmtDay(d.date)].filter(Boolean).join(" · "))}</span></div>
    <h2>${esc(x.title)}</h2><p>${esc(d.what || "")}</p>
    ${Array.isArray(d.flow) && d.flow.length ? `<div class="aiflow">${d.flow.map((s) => `<span>${esc(s)}</span>`).join('<i aria-hidden="true">→</i>')}</div>` : ""}
    ${open ? `${aiCompare(d.cmp)}${row("Why", d.why)}${row("Try it", d.how)}
      ${d.copy ? `<div class="aicopy"><code>${esc(d.copy)}</code><button class="chip" data-act="aicopy" data-id="${x.id}">${t("Copy")}</button></div>` : ""}
      ${row("Available", d.avail)}${row("Watch out", d.warn)}${row("Until", d.until && fmtDay(d.until))}
      <div class="ailinks">${aiLink(d.video, t("Watch video"))}${aiLink(d.url, t("Open source"))}</div>`
      : `<button class="nmore" data-act="aimore" data-id="${x.id}">${t("Read more")}</button>`}
    <div class="nbtns2"><button data-act="aisave" data-id="${x.id}" aria-pressed="${!!x.saved}">${x.saved ? "★ " + t("Saved") : "☆ " + t("Save")}</button><button data-act="airemove" data-id="${x.id}">✕ ${t("Remove")}</button></div></div>`;
  };
  return head + `<div class="nchips">${chips}</div>` + (list.length ? [...new Set(list.map((x) => x.day))].map((d) => `<div class="label">${esc(dayName(d))}</div>${list.filter((x) => x.day === d).map(card).join("")}`).join("") : `<p class="empty">${t("Nothing here yet.")}</p>`);
}
/* ---------- study (exams + study documents prepared from Canvas) ---------- */
async function loadStudy() {
  try { const [ex, docs] = await Promise.all([store.studyExams(), store.studyDocs()]); S.study.exams = ex; S.study.docs = docs; S.study.err = null; }
  catch (e) { console.error("study", e); S.study.err = true; S.study.exams = S.study.exams || []; }
  if (S.screen.startsWith("study") && !S.sheet) render();
}
const daysTo = (at) => Math.round((new Date(at.slice(0, 10)) - new Date(today())) / 864e5);
function examWhen(x) {
  if (!x.at) return "";
  const d = new Date(x.at), n = daysTo(iso(d));
  const day = d.toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" }) + " " + d.toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" });
  return day + " · " + (n === 0 ? t("today") : n === 1 ? t("tomorrow") : n > 0 ? t("in {0} days", n) : t("done|exam"));
}
function studyView() {
  const ex = S.study.exams;
  const head = `<button class="back" data-go="home">${t("‹ Home")}</button><div class="top"><h1>${t("Study")}</h1></div>`;
  if (!ex) return head + `<p class="empty">${t("Loading…")}</p>`;
  if (!ex.length) return head + `<p class="empty">${S.study.err ? t("Could not load. Check your internet connection.") : t("No study material yet.")}</p>`;
  const courses = [...new Set(ex.map((x) => x.course))];
  return head + courses.map((c) => `<div class="label">${esc(c)}</div><div class="list">${ex.filter((x) => x.course === c).map((x) => {
    const n = S.study.docs.filter((d) => d.exam_id === x.id).length;
    return `<button class="line" data-sexam="${x.id}"><span class="dot c-study">${ICON.study}</span><span class="txt"><b>${esc(x.name)}</b><span>${esc(examWhen(x))}${n ? " · " + plural(n, "file", "files", "datoteka", "datoteki", "datoteke", "datotek") : ""}</span></span><span class="chev">›</span></button>`;
  }).join("")}</div>`).join("");
}
// Study files that open as a PDF (solution black, explanations blue), LL 8 Dec 2026
const STUDY_PDF = {
  "e6d87471-e984-465a-b42f-5d7558e9c63e": "study/opt-mt2/2022-01.pdf",
  "efb658d3-8101-4d4a-8956-52aa13e776a1": "study/opt-mt2/2022-12.pdf",
  "fbd8c821-53db-43b2-be61-f42222172dcc": "study/opt-mt2/2023-12.pdf",
  "0e0e3eb6-2645-4d63-96df-a363bd448635": "study/opt-mt2/2024-12.pdf",
  "e01b4971-b9f6-4abb-8500-5c32db93cb1e": "study/opt-mt2/2025-12.pdf",
};
function studyExamView() {
  const x = (S.study.exams || []).find((e) => e.id === S.study.exam);
  if (!x) return studyView();
  const docs = S.study.docs.filter((d) => d.exam_id === x.id);
  return `<button class="back" data-go="study">${t("‹ Study")}</button>
  <div class="top"><div><small>${esc(x.course)}</small><h1>${esc(x.name)}</h1></div></div>
  <div class="card"><b>${esc(examWhen(x))}${x.place ? " · " + esc(x.place) : ""}</b>${x.notes ? `<p class="snotes">${esc(x.notes)}</p>` : ""}</div>
  <div class="label">${t("Files")}</div>
  ${docs.length ? `<div class="list">${docs.map((d) => STUDY_PDF[d.id] ? `<a class="line" href="${STUDY_PDF[d.id]}" target="_blank" rel="noopener"><span class="txt"><b>${esc(d.title)}</b><span>PDF</span></span><span class="chev">›</span></a>` : `<button class="line" data-sdoc="${d.id}"><span class="txt"><b>${esc(d.title)}</b></span><span class="chev">›</span></button>`).join("")}</div>` : `<p class="empty">${t("No files yet.")}</p>`}`;
}
function studyDocView() {
  const d = S.study.doc;
  return `<button class="back" data-sexam="${S.study.exam}">${t("‹ Back")}</button>
  ${d ? `<div class="top"><h1>${esc(d.title)}</h1></div><button class="btn sdocpdf" data-act="sdocpdf">${t("Save as PDF")}</button><article class="sdoc" id="sdoc"><h1 class="printonly">${esc(d.title)}</h1>${d.body}</article>` : `<p class="empty">${t("Loading…")}</p>`}`;
}
let katexP = null;
function loadKatex() {
  if (katexP) return katexP;
  const v = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/";
  const css = document.createElement("link"); css.rel = "stylesheet"; css.href = v + "katex.min.css"; document.head.appendChild(css);
  const js = (src) => new Promise((ok, no) => { const el = document.createElement("script"); el.src = src; el.onload = ok; el.onerror = no; document.head.appendChild(el); });
  katexP = js(v + "katex.min.js").then(() => js(v + "contrib/auto-render.min.js")).catch((e) => { katexP = null; throw e; });
  return katexP;
}
async function mathify() {
  const el = document.getElementById("sdoc"); if (!el) return;
  try { await loadKatex(); window.renderMathInElement(el, { delimiters: [{ left: "$$", right: "$$", display: true }, { left: "$", right: "$", display: false }], throwOnError: false }); }
  catch (e) { console.error("katex", e); }
}
async function openStudyDoc(id) {
  S.study.doc = null; S.screen = "studydoc"; window.scrollTo(0, 0); render();
  try { S.study.doc = await store.studyDoc(id); } catch (e) { console.error("studydoc", e); toast(t("Could not load. Check your internet connection.")); }
  if (S.screen === "studydoc") render();
}

// Brain dump (LL 2026-12-21): the ideas table, split into Notes and AI ideas & tools (ideas.section 'note' | 'ai')
const bdSec = (x) => (x.section === "ai" ? "ai" : "note");
function ideasView() {
  const list = S.ideas.filter((x) => bdSec(x) === S.bd), n = list.length;
  const tabs = [["note", "Notes"], ["ai", "AI ideas & tools"]];
  return `<button class="back" data-go="home">${t("‹ Home")}</button>
  <div class="top"><h1>${t("Brain dump")}</h1>${addChip()}</div>
  <div class="seg" role="group" aria-label="${t("Show")}">${tabs.map(([k, l]) => `<button data-act="bdtab" data-k="${k}" aria-pressed="${S.bd === k}">${t(l)} (${S.ideas.filter((x) => bdSec(x) === k).length})</button>`).join("")}</div>
  ${n ? `<div class="list">${list.map((x) => `<button class="line idea" data-idea="${x.id}"><span class="txt"><b>${esc(x.text)}</b><span>${fmtDay(x.created_at.slice(0, 10))}</span></span></button>`).join("")}</div>`
    : `<p class="empty">${t("Nothing here yet. Tap + to write it down, or tell Claude.")}</p>`}`;
}

/* ---------- charts (crypto, gold, silver prices from CoinGecko) ---------- */
const coinIds = () => (S.profile?.chart_coins?.length ? S.profile.chart_coins : DEFAULT_COINS);
// Charts live in the Bot section, so prices are in US dollars like the bot (LL, 4 Dec 2026)
const curCode = () => "usd";
const money = (n) => usd(n);
const pct = (n) => (n == null ? "" : (n >= 0 ? "+" : "−") + Math.abs(n).toLocaleString(locale(), { maximumFractionDigits: Math.abs(n) < 1 ? 2 : 1, minimumFractionDigits: 1 }) + " %");
const coinName = (r) => (METALS[r.id] ? t(METALS[r.id]) : r.name);
const coinSub = (r) => (METALS[r.id] ? t("{0} · 1 oz", r.symbol) : r.symbol);
const chartErr = (e) => (e?.message === "busy" ? t("Too many price requests. Try again in a minute.") : t("Could not load prices. Check your internet connection."));
const coinRow = (id) => S.chart.data?.rows.find((r) => r.id === id);

async function loadMarkets(force) {
  const ids = coinIds();
  if (!S.chart.data) S.chart.data = cachedMarkets(ids, curCode());
  try { S.chart.data = await markets(ids, curCode(), force ? 0 : 60e3); S.chart.err = null; }
  catch (e) { console.error("prices", e); S.chart.err = chartErr(e); }
  if (["charts", "coin"].includes(S.screen) && !S.sheet) render();
}
async function loadHistory() {
  const { sel, range } = S.chart; S.chart.pts = null; S.chart.herr = null;
  try { const pts = await priceHistory(sel, curCode(), range); if (S.chart.sel === sel && S.chart.range === range) S.chart.pts = pts; }
  catch (e) { console.error("history", e); S.chart.herr = chartErr(e); }
  if (S.screen === "coin" && !S.sheet) render();
}

function chartsView() {
  const d = S.chart.data, rows = d ? coinIds().map((id) => d.rows.find((r) => r.id === id)).filter(Boolean) : [];
  const when = d ? new Date(d.at).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }) : "";
  return `<button class="back" data-go="bot">${t("‹ Bot")}</button>
  <div class="top"><h1>${t("Charts")}</h1>${addChip()}</div>
  ${rows.length ? `<div class="list">${rows.map((r) => `<button class="line" data-coin="${esc(r.id)}">
      ${r.image ? `<img class="coin" src="${esc(r.image)}" alt="" width="30" height="30" loading="lazy">` : `<span class="coin"></span>`}
      <span class="txt"><b>${esc(coinName(r))}</b><span>${esc(coinSub(r))}</span></span>
      ${sparkSvg(r.spark)}
      <span class="pr"><b class="val">${money(r.price)}</b><span class="${r.ch24 >= 0 ? "up" : "down"}">${pct(r.ch24)}</span></span></button>`).join("")}</div>
  <p class="muted" style="margin:0;text-align:center">${S.chart.err ? esc(S.chart.err) + " " : ""}${t("Prices from CoinGecko, updated {0}. Line = last 7 days, % = last 24 hours.", when)}</p>`
  : `<p class="empty">${S.chart.err ? esc(S.chart.err) : coinIds().length ? t("Loading prices…") : t("No coins yet. Tap + to add one.")}</p>`}`;
}

function coinView() {
  const r = coinRow(S.chart.sel), pts = S.chart.pts;
  if (!r) return chartsView();
  const first = pts?.[0]?.[1], last = r.price, ch = first ? ((last - first) / first) * 100 : null;
  const vals = pts ? pts.map((p) => p[1]) : [];
  const rangeLabel = RANGES.find(([k]) => k === S.chart.range)[1];
  return `<button class="back" data-go="charts">${t("‹ Charts")}</button>
  <div class="top"><div><small>${esc(coinSub(r))}</small><h1>${esc(coinName(r))}</h1></div></div>
  <div class="card"><div class="big" id="chart-price">${money(last)}</div>
    <span class="muted" id="chart-when">${ch == null ? "&nbsp;" : `<span class="${ch >= 0 ? "up" : "down"}">${pct(ch)}</span> · ${t(rangeLabel)}`}</span>
    <div class="chartbox">${pts ? chartSvg(pts) : `<p class="empty">${S.chart.herr ? esc(S.chart.herr) : t("Loading chart…")}</p>`}</div>
    ${pts ? `<div class="hilo muted"><span>${t("Low {0}", money(Math.min(...vals)))}</span><span>${t("High {0}", money(Math.max(...vals)))}</span></div>` : ""}
    <div class="seg" role="group" aria-label="${t("Time range")}">${RANGES.map(([k, l]) => `<button type="button" data-act="crange" data-r="${k}" aria-pressed="${S.chart.range === k}">${t(l)}</button>`).join("")}</div>
  </div>
  <p class="muted" style="margin:0;text-align:center">${METALS[r.id] ? t("Gold and silver come from tokens backed by one ounce of metal, so the price is very close to, but not exactly, the market price.") + " " : ""}${t("Touch the chart to see a day's price.")}</p>
  <button class="btn danger" data-act="delcoin">${S.chart.confirm ? t("Tap again to remove") : t("Remove from Charts")}</button>`;
}

const coinResults = () => {
  const s = S.sheet;
  if (s.err) return `<p class="muted">${esc(s.err)}</p>`;
  if (!s.res) return s.q ? `<p class="muted">${t("Searching…")}</p>` : `<p class="muted">${t("Type a name or symbol, e.g. Ethereum or XRP.")}</p>`;
  if (!s.res.length) return `<p class="muted">${t("Nothing found.")}</p>`;
  const isBot = s.type === "botadd";
  return `<div class="list">${s.res.map((c) => { const have = isBot ? S.bot.coins.some((b) => b.coin_id === c.id) : coinIds().includes(c.id); return `<button class="line" data-act="${isBot ? "botaddcoin" : "addcoin"}" data-id="${esc(c.id)}" ${have ? "disabled" : ""}>
    ${c.image ? `<img class="coin" src="${esc(c.image)}" alt="" width="30" height="30" loading="lazy">` : `<span class="coin"></span>`}
    <span class="txt"><b>${esc(c.name)}</b><span>${esc(c.symbol)}${c.rank ? " · #" + c.rank : ""}</span></span><span class="val">${have ? t("Added") : "+"}</span></button>`; }).join("")}</div>`;
};
let coinTimer = null;
document.addEventListener("input", (ev) => {
  if (ev.target.id !== "coin-q" || !["coinadd", "botadd"].includes(S.sheet?.type)) return;
  const q = ev.target.value.trim(); S.sheet.q = q; S.sheet.res = null; S.sheet.err = null;
  const paint = () => { const el = document.getElementById("coin-res"); if (el) el.innerHTML = coinResults(); };
  paint(); clearTimeout(coinTimer);
  if (!q) return;
  coinTimer = setTimeout(async () => {
    try { const res = await search(q); if (S.sheet?.q === q) S.sheet.res = res; }
    catch (e) { if (S.sheet?.q === q) S.sheet.err = chartErr(e); }
    if (S.sheet?.q === q) paint();
  }, 450);
});
async function saveCoins(ids) {
  try { S.profile = await store.updateProfile({ chart_coins: ids }); return true; }
  catch (e) { console.error("coins", e); toast(t("Could not save. Try again.")); return false; }
}

// finger (or mouse) on the big chart: show the price and time at that point
function chartPoint(ev) {
  const svg = document.getElementById("chart-svg"), pts = S.chart.pts; if (!svg || !pts) return;
  const b = svg.getBoundingClientRect(), f = Math.min(1, Math.max(0, (ev.clientX - b.left) / b.width));
  const i = Math.round(f * (pts.length - 1)), [tm, v] = pts[i];
  const x = (i / (pts.length - 1)) * CH.w, ln = document.getElementById("chart-x");
  ln.setAttribute("x1", x); ln.setAttribute("x2", x); ln.setAttribute("visibility", "visible");
  document.getElementById("chart-price").textContent = money(v);
  const dt = new Date(tm), short = S.chart.range === "1" || S.chart.range === "7";
  document.getElementById("chart-when").textContent = dt.toLocaleString(locale(), short ? { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" } : { day: "numeric", month: "short", year: "numeric" });
}
document.addEventListener("pointerdown", (ev) => { if (ev.target.closest("#chart-svg")) { S.chart.touch = true; chartPoint(ev); } });
document.addEventListener("pointermove", (ev) => { if (S.chart.touch || (ev.pointerType === "mouse" && ev.target.closest("#chart-svg"))) chartPoint(ev); });
const chartLeave = () => { if (S.screen === "coin" && document.getElementById("chart-svg")) { S.chart.touch = false; render(); } };
document.addEventListener("pointerup", () => { if (S.chart.touch) chartLeave(); });
document.addEventListener("pointercancel", () => { if (S.chart.touch) chartLeave(); });
document.addEventListener("pointerout", (ev) => { if (ev.pointerType === "mouse" && ev.target.closest?.("#chart-svg") && !ev.relatedTarget?.closest?.("#chart-svg")) chartLeave(); });

/* ---------- bot: coins, buy lines and paper trades ---------- */
async function loadBot() {
  await Promise.all([
    Promise.all([store.botCoins(), store.botLines()]).then(([c, l]) => { S.bot.coins = c; S.bot.lines = l; }).catch((e) => { console.error("bot", e); S.bot.coins = []; S.bot.lines = []; }),
    store.botZones().then((z) => { S.bot.zones = z; }).catch((e) => { console.error("bot zones", e); S.bot.zones = []; }),
    Promise.all([store.botTrades(), store.botStatus()]).then(([tr, st]) => { S.bot.trades = tr; S.bot.status = st; }).catch((e) => { console.error("bot trades", e); S.bot.trades = []; }),
    Promise.all([store.botLive(), store.botLiveOrders()]).then(([l, o]) => { S.bot.live = l; S.bot.lorders = l ? o : []; }).catch((e) => { console.error("bot live", e); S.bot.live = null; S.bot.lorders = []; }),
  ]);
}
// real money on Gate.io: mode, limit, what it would do / did. Going live is switched on only after LL says "go".
function botLiveCard() {
  const L = S.bot.live; if (!L) return "";
  const os = S.bot.lorders || [], used = os.filter((o) => o.status === "filled").reduce((a, o) => a + Number(o.filled_usd || 0), 0) + os.filter((o) => o.status === "open").reduce((a, o) => a + Number(o.usd), 0);
  const at = L.ran_at ? new Date(L.ran_at).toLocaleString(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null;
  const chip = { live: t("LIVE"), dry: t("Dry run"), off: t("Off") }[L.mode];
  const what = (p) => p.what === "limit buy" ? t("{0}: limit buy {1} at {2}", esc(p.coin), bUsd(p.usd), bUsd(p.price)) : p.what === "monthly DCA" ? t("{0}: monthly DCA {1}", esc(p.coin), bUsd(p.usd)) : t("{0}: cancel order at {1}", esc(p.coin), bUsd(p.price));
  const st = { open: t("open"), filled: t("bought"), cancelled: t("cancelled"), replaced: t("moved"), failed: t("failed"), placing: t("placing") };
  return `<div class="card livecard ${L.mode}"><div class="lhead"><b>${t("Real money · Gate.io")}</b><span class="lchip">${chip}</span></div>
    <span class="muted">${t("Used {0} of the {1} limit", bUsd(used), bUsd(L.cap_usd))}${L.usdt != null ? " · " + t("USDT on Gate {0}", bUsd(L.usdt)) : ""}</span>
    ${L.mode === "dry" ? `<span class="muted">${t("Dry run: it places no orders. Below is what it would do now.")}</span>` : ""}
    ${L.note ? `<span class="${L.ok ? "muted" : "warn"}">${esc(L.note)}</span>` : ""}
    ${L.mode !== "off" && L.plan?.length ? `<div class="label">${L.mode === "live" ? t("Next") : t("Would place now")}</div><div class="plan">${L.plan.map((p) => `<div><span>${what(p)}</span>${p.why ? `<small class="muted">${esc(p.why)}</small>` : `<small class="ok">${L.mode === "live" ? t("placed") : t("ready")}</small>`}</div>`).join("")}</div>` : ""}
    ${os.length ? `<div class="label">${t("Real orders")}</div><div class="plan">${os.slice(0, 8).map((o) => `<div><span>${esc(o.pair.replace("_USDT", ""))} · ${o.kind === "dca" ? t("Monthly DCA") : t("Limit buy")} ${bUsd(o.usd)}${o.price ? " " + t("at {0}", bUsd(o.price)) : ""}</span><small class="muted">${st[o.status] || o.status}</small></div>`).join("")}</div>` : ""}
    ${at ? `<span class="muted">${t("Last check {0}.", at)}</span>` : ""}
    ${L.mode === "off" ? `<button class="btn ghost" data-act="botlivemode" data-mode="dry">${t("Turn back on as dry run")}</button>`
      : `<button class="btn danger" data-act="botlivemode" data-mode="off">${S.bot.liveConfirm ? t("Tap again: stop and cancel its open orders") : t("Turn off")}</button>`}
  </div>`;
}
// what the paper bot holds of one coin (or all): coins bought, USD put in, USD worth now
function botHold(cid) {
  const ts = S.bot.trades.filter((x) => !cid || x.bot_coin_id === cid);
  let usdIn = 0, worth = 0, qty = 0, priced = true;
  for (const x of ts) { usdIn += Number(x.usd); const c = botCoin(x.bot_coin_id), r = c && botRow(c); if (r) worth += Number(x.qty) * r.price; else priced = false; if (cid) qty += Number(x.qty); }
  return { n: ts.length, usdIn, worth, qty, priced, ch: usdIn ? (worth / usdIn - 1) * 100 : null };
}
// Prices in USD (USDT), from the same CoinGecko API as Charts. See js/bot.js for how lines work.
const bUsd = (n) => usd(n, locale());
const bCash = (n) => new Intl.NumberFormat(locale(), { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(n) || 0);
// limit buys only (lines from before 12 Dec 2026 that only carried a DCA are left out: their DCA is now a zone)
const botLinesOf = (cid) => sortLines(S.bot.lines.filter((l) => l.bot_coin_id === cid && Number(l.amount) > 0));
const botZonesOf = (cid) => sortZones((S.bot.zones || []).filter((z) => z.bot_coin_id === cid));
const zoneName = (z) => z.lo != null && z.hi != null ? `${bUsd(z.lo)} – ${bUsd(z.hi)}` : z.lo != null ? t("Above {0}", bUsd(z.lo)) : z.hi != null ? t("Below {0}", bUsd(z.hi)) : t("Any price");
const botCoin = (cid) => S.bot.coins.find((c) => c.id === cid);
const botRow = (c) => S.bot.data?.rows.find((r) => r.id === c.coin_id);
const liveLine = (ls) => ls.find((l) => Number(l.amount) > 0 && !l.filled_at) || null;
const numIn = (n) => (n == null ? "" : String(Number(n)));
async function loadBotMarkets(force) {
  const ids = S.bot.coins.map((c) => c.coin_id); if (!ids.length) return;
  if (!S.bot.data) S.bot.data = cachedMarkets(ids, "usd");
  try { S.bot.data = await markets(ids, "usd", force ? 0 : 60e3); S.bot.err = null; }
  catch (e) { console.error("bot prices", e); S.bot.err = chartErr(e); }
  if (["bot", "botcoin", "home"].includes(S.screen)) quietRender();
}
async function loadBotHistory() {
  const c = botCoin(S.bot.sel); if (!c) return; S.bot.pts = null; S.bot.herr = null;
  try { const pts = await priceHistory(c.coin_id, "usd", "365"); if (S.bot.sel === c.id) S.bot.pts = pts; }
  catch (e) { console.error("bot history", e); S.bot.herr = chartErr(e); }
  if (S.screen === "botcoin" && !S.sheet) render();
}
const botNote = () => {
  const st = S.bot.status, at = st?.ran_at ? new Date(st.ran_at).toLocaleString(locale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : null;
  return `<div class="banner">${t("Paper mode: pretend money on real prices. The bot checks prices every 15 minutes and runs the DCA on the 23rd of each month.")}${at ? " " + (st.ok ? t("Last check {0}.", at) : t("Last check {0} failed: {1}", at, esc(st.note || ""))) : ""}</div>`;
};
const botHoldCard = (h, big, extra = "") => h.n ? `<div class="card"><span class="muted">${big ? t("Paper portfolio") : t("Paper holdings")}</span><div class="big">${h.priced ? bCash(h.worth) : "–"}</div>${extra}
  <span class="muted">${t("Put in {0}", bCash(h.usdIn))}${h.priced && h.ch != null ? ` · <span class="${h.ch >= 0 ? "up" : "down"}">${pct(h.ch)}</span>` : ""}</span></div>` : "";
function botView() {
  const cs = S.bot.coins;
  return `<button class="back" data-go="home">${t("‹ Home")}</button>
  <div class="top"><h1>${t("Bot")}</h1><span class="ai-top"><button class="chip" data-go="charts">${t("Charts")}</button>${addChip()}</span></div>
  ${botNote()}
  ${botHoldCard(botHold(null), true)}
  ${botLiveCard()}
  ${cs.length ? `<div class="list">${cs.map((c) => {
    const r = botRow(c), ls = botLinesOf(c.id), nb = r ? nextBuy(ls, r.price) : null, dca = r ? dcaAt(botZonesOf(c.id), r.price) : null;
    return `<button class="line" data-botcoin="${c.id}">
      ${r?.image ? `<img class="coin" src="${esc(r.image)}" alt="" width="30" height="30" loading="lazy">` : `<span class="coin"></span>`}
      <span class="txt"><b>${esc(c.name)}</b><span>${r ? (dca ? t("DCA now {0}", bUsd(dca)) : t("No DCA now")) + " · " + bUsd(r.price) : esc(c.symbol || "")}</span></span>
      <span class="pr"><b class="val">${nb ? bUsd(nb.price) : "–"}</b><span>${nb ? t("buy {0}, {1}", bUsd(nb.amount), pct((nb.price / r.price - 1) * 100)) : r ? t("no buy below") : ""}</span></span></button>`;
  }).join("")}</div>
  <p class="muted" style="margin:0;text-align:center">${S.bot.err ? esc(S.bot.err) + " " : ""}${t("Right: the next limit buy and how far the price is from it. Prices in USD.")}</p>`
  : `<p class="empty">${t("No coins yet. Tap + to add one, or start with the rules from our chat.")}</p>
     <button class="btn" data-act="botstarter">${t("Add my rules (BTC, SOL, LINK, ADA)")}</button>`}`;
}
const roundP = (p) => (p >= 1000 ? Math.round(p) : p >= 1 ? Math.round(p * 100) / 100 : Number(p.toPrecision(4)));
// The TradingView-style chart lives outside render(): it is moved into each new render's slot, so zoom and scroll stay.
function syncBotChart() {
  const slot = document.getElementById("bot-tv-slot"), tv = S.bot.tv, c = botCoin(S.bot.sel);
  if (!slot || !c) { if (tv && (!c || !tv.el.isConnected)) { tv.destroy(); S.bot.tv = null; } return; } // no slot but chart on screen = already placed
  const opts = { coin: c, lines: botLinesOf(c.id), zones: botZonesOf(c.id), price: botRow(c)?.price, pts: S.bot.pts };
  if (tv && tv.coinId === c.id) { slot.replaceWith(tv.el); tv.update(opts); if (S.bot.pts) tv.setFallback(S.bot.pts); return; }
  if (tv) { tv.destroy(); S.bot.tv = null; }
  if (!window.LightweightCharts) {
    loadLib().then(() => { S.bot.libErr = false; if (S.screen === "botcoin") syncBotChart(); })
      .catch((e) => { console.error("chart lib", e); S.bot.libErr = true; const s2 = document.getElementById("bot-tv-slot"); if (s2) s2.innerHTML = `<p class="empty">${t("The chart could not load. Check the connection.")}</p>`; });
    return;
  }
  const el = document.createElement("div"); el.className = "tvwrap"; slot.replaceWith(el);
  const api = mountBotChart(el, { ...opts, fmt: bUsd, t, iv: S.bot.iv, range: S.bot.range,
    onRange: (r, iv) => { S.bot.range = r; S.bot.iv = iv; },
    onTap: (p) => { S.sheet = { type: "botpick", price: roundP(p) }; render(); },
    onEdit: (l) => { S.sheet = { type: "botline", id: l.id }; render(); },
    onDelete: (l) => { S.sheet = { type: "botline", id: l.id, confirm: true }; render(); },
    onMove: async (l, price, from) => {
      try { await store.updateBotLine(l.id, { price }); toast(t("Line moved to {0}", bUsd(price))); }
      catch (e) { console.error("move line", e); l.price = from; toast(t("Could not save the line. Try again.")); }
      if (S.screen === "botcoin" && !S.sheet) render();
    } });
  S.bot.tv = { ...api, coinId: c.id };
}
function botCoinView() {
  const c = botCoin(S.bot.sel); if (!c) { S.screen = "bot"; return botView(); }
  const r = botRow(c), ls = botLinesOf(c.id), zs = botZonesOf(c.id);
  return `<button class="back" data-go="bot">${t("‹ Bot")}</button>
  <div class="top"><div><small>${esc(c.symbol || "")} · USD</small><h1>${esc(c.name)}</h1></div></div>
  <div class="card tvcard"><div class="big" id="bot-pr">${r ? bUsd(r.price) : "–"}</div>
    <span class="muted tvwhen" id="bot-when">&nbsp;</span>
    <div id="bot-tv-slot"><p class="empty">${S.bot.libErr ? t("The chart could not load. Check the connection.") : t("Loading chart…")}</p></div>
  </div>
  <p class="muted" style="margin:0;text-align:center">${t("Tap a green line to move or delete it. Hold your finger on empty space to add a limit buy or a DCA zone.")}</p>
  ${(() => { const h = botHold(c.id); return botHoldCard(h, false, `<span class="muted">${h.qty.toLocaleString(locale(), { maximumSignificantDigits: 6 })} ${esc(c.symbol || "")}</span>`); })()}
  <div class="label"><span class="bdot buy"></span>${t("Limit buys")}</div>
  <div class="list">
    ${ls.map((l, i) => `<button class="line" data-botline="${l.id}"><span class="bdot buy ${l.filled_at ? "done" : ""}"></span>
      <span class="txt"><b>${bUsd(l.price)}${r ? ` <small class="muted">${pct((l.price / r.price - 1) * 100)}</small>` : ""}</b>
      <span>${l.filled_at ? t("filled {0} at {1}", fmtDay(l.filled_at.slice(0, 10)), bUsd(l.fill_price)) : liveLine(ls)?.id === l.id ? t("live now") : i ? t("after the one above fills") : ""}</span></span><span class="val">${bUsd(l.amount)}</span><span class="chev">›</span></button>`).join("")}
    <button class="line" data-act="botlinenew"><span class="txt"><b>${t("+ Add limit buy")}</b></span></button>
  </div>
  <div class="label"><span class="bdot dca"></span>${t("DCA zones (monthly, on the 23rd)")}</div>
  <div class="list">
    ${zs.map((z) => `<button class="line" data-botzone="${z.id}"><span class="bdot dca"></span>
      <span class="txt"><b>${zoneName(z)}</b><span>${r && inZone(z, r.price) ? t("price is in this zone now") : ""}</span></span><span class="val">${bUsd(z.amount)}</span><span class="chev">›</span></button>`).join("")}
    <button class="line" data-act="botzonenew"><span class="txt"><b>${t("+ Add DCA zone")}</b></span></button>
  </div>
  ${(() => { const ts = S.bot.trades.filter((x) => x.bot_coin_id === c.id); return ts.length ? `<div class="label">${t("Paper trades")}</div><div class="list">${ts.map((x) => `<div class="line"><span class="txt"><b>${x.kind === "dca" ? t("Monthly DCA") : t("Limit buy")}</b><span>${fmtDay(x.created_at.slice(0, 10))} · ${t("at {0}", bUsd(x.price))}</span></span><span class="val">${bUsd(x.usd)}</span></div>`).join("")}</div>` : ""; })()}
  <button class="btn danger" data-act="botdelcoin">${S.bot.confirm ? t("Tap again to remove") : t("Remove {0} from the bot", esc(c.name))}</button>`;
}

/* ---------- food jar (shared with another profile) ---------- */
// Putting money in = a Food expense of yours. A receipt paid from the jar is saved once for both of you;
// each person's app books its own half: the items (half price) in their categories, plus one negative
// "Food jar" line in Food, so the row adds 0 to your total and only moves money into Dairy, Meat…
const r2 = (n) => Math.round(Number(n) * 100) / 100;
const foodTop = () => parents().find((p) => p.name === "Food") || parents()[0];
const rawLabel = (id) => { const c = catById(id); if (!c) return ""; const p = c.parent_id && catById(c.parent_id); return p ? `${p.name}>${c.name}` : c.name; };
const catByRaw = (l) => S.cats.find((c) => !isInc(c) && rawLabel(c.id) === l);
const jarHalf = (e) => r2((e.items || []).filter((i) => Number(i.amount) > 0).reduce((a, i) => a + Number(i.amount), 0));
const jarName = (pid) => esc((pid === S.profile?.id ? S.profile.display_name : S.jar?.people.find((p) => p.profile_id === pid)?.display_name) || "?");
async function loadJar() {
  [S.jarDeps, S.jarRecs, S.lidl, S.lidlStatus, S.jarPayers] = await Promise.all([store.jarDeposits(S.jar.id), store.jarReceipts(S.jar.id),
    store.lidlInbox(S.jar.id).catch((e) => { console.error("lidl", e); return []; }), store.lidlStatus().catch(() => null), store.jarPayers(S.jar.id).catch(() => [])]);
  // a Lidl receipt that the other person said is only yours: book it as your expense once
  for (const r of S.lidl) if (r.status === "person" && r.for_profile === S.profile?.id && !S.exps.some((e) => e.lidl_inbox_id === r.id)) {
    try { await bookLidlForMe(r, (r.booked_items || r.items).map((i) => ({ ...i, category_id: catByRaw(i.cat)?.id }))); } catch (e) { if (e.code !== "23505") console.error("lidl book", e); }
  }
  for (const r of S.jarRecs) {
    try { await syncJarExp(r); } catch (e) { if (e.code !== "23505") console.error("jar half", e); } // 23505: booked from another device
  }
}
// what a jar receipt means for me: half of every shared item, the full price of items only I pay (item.who = my id,
// my own money), and one negative "Food jar" line for the shared part, which the jar already covered
function jarItems(r, old) {
  if (r.state === "rejected") return [];
  const ruleFor = (name) => S.rules.find((x) => x.item_key === itemKey(name) && catById(x.category_id));
  const food = foodTop(), me = S.profile?.id, had = (name) => old?.items?.find((x) => x.name === name && catById(x.category_id));
  const mine = (r.items || []).filter((i) => !i.who || i.who === me).map((i) => ({ name: i.name, qty: Number(i.qty) || 1, amount: i.who ? r2(i.amount) : r2(Number(i.amount) / 2), shared: !i.who,
    category_id: had(i.name)?.category_id || ruleFor(i.name)?.category_id || catByRaw(i.cat)?.id || food?.id || null })).filter((i) => i.amount);
  const half = r2(mine.reduce((a, i) => a + (i.shared ? i.amount : 0), 0));
  const items = mine.map(({ shared, ...i }) => i);
  if (half) items.push({ name: "Food jar", qty: 1, amount: -half, category_id: food?.id || null });
  return items;
}
const jarSig = (items) => (items || []).map((i) => i.name + "|" + r2(i.amount).toFixed(2)).sort().join("\n");
// my expense for a jar receipt follows the receipt: book it, rebuild it when somebody changed who pays, or remove it
async function syncJarExp(r) {
  const old = S.exps.find((e) => e.jar_receipt_id === r.id), items = jarItems(r, old);
  if (old && items.length && jarSig(old.items) === jarSig(items)) return;
  if (old) { await store.deleteExpense(old.id); S.exps = S.exps.filter((e) => e.id !== old.id); }
  if (!items.length) return;
  const total = r2(items.reduce((a, i) => a + i.amount, 0));
  const row = await store.addExpense({ spent_on: r.spent_on, shop: r.shop || "Lidl", total, note: null, source: "receipt", jar_receipt_id: r.id }, items);
  row.items = items; S.exps.unshift(row); S.exps.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
}
async function bookJarHalf(r) { await syncJarExp(r); return jarHalf(S.exps.find((e) => e.jar_receipt_id === r.id) || {}); }
// items: [{name, amount, qty, category_id?}]; unknown categories fall back to your learned rule, then Food
let jarBusy = false;
async function refreshJar() { // Laura writes into the same jar from her own app (edge function kasica): show it when you come back or open the tab
  if (!S.jar || jarBusy || S.screen === "jarrec" || S.screen === "review") return;
  jarBusy = true;
  try { await loadJar(); if (S.screen === "expenses") quietRender(); } catch (e) { console.error("jar", e); } finally { jarBusy = false; }
}
async function lidlCheck() { // "Check Lidl now": starts the same import as the schedule and waits for its result
  if (S.lidlBusy) return;
  const before = S.lidlStatus?.ran_at || "", had = new Set(S.jarRecs.map((r) => r.id));
  S.lidlBusy = true; render();
  let msg = t("Lidl is taking long. Look again in a minute.");
  try {
    const r = await store.lidlRefresh();
    if (r === "recent") msg = t("Already checked in the last 10 minutes");
    else if (r !== "started") msg = t("Couldn't check Lidl");
    else for (let i = 0; i < 20; i++) {
      await new Promise((ok) => setTimeout(ok, 3000));
      const st = await store.lidlStatus();
      if ((st?.ran_at || "") === before) continue;
      if (S.screen !== "jarrec" && S.screen !== "review") await loadJar(); // do not touch a receipt you are editing
      const n = S.jarRecs.filter((x) => !had.has(x.id)).length;
      msg = !st.ok ? t("Couldn't check Lidl") : n ? t("New receipts: {0}", n) : t("No new Lidl receipts");
      break;
    }
  } catch (e) { console.error("lidl check", e); msg = t("Couldn't check Lidl"); }
  S.lidlBusy = false; if (S.screen === "expenses") quietRender(); toast(msg);
}
async function bookLidlForMe(r, items) {
  const ruleFor = (name) => S.rules.find((x) => x.item_key === itemKey(name) && catById(x.category_id));
  const rows = items.map((i) => ({ name: i.name, amount: r2(i.amount), qty: Number(i.qty) || 1, category_id: i.category_id || ruleFor(i.name)?.category_id || foodTop()?.id || null })).filter((i) => i.amount);
  const total = r2(rows.reduce((a, i) => a + i.amount, 0));
  const row = await store.addExpense({ spent_on: r.spent_on, shop: "Lidl", total, note: null, source: "receipt", lidl_inbox_id: r.id }, rows);
  row.items = rows; S.exps.unshift(row); S.exps.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
  return total;
}
const lidlNew = () => S.lidl.filter((r) => r.status === "new");
function openLidl(id) { // a new Lidl Plus receipt opens in the normal "Check receipt" screen
  const r = S.lidl.find((x) => x.id === id); if (!r) return;
  const ruleFor = (name) => S.rules.find((x) => x.item_key === itemKey(name) && catById(x.category_id));
  S.review = { date: r.spent_on, receiptTotal: Number(r.total), lidl: r.id, who: "jar",
    items: (r.items || []).map((i) => { const rule = ruleFor(i.name); return { name: i.name, amount: Number(i.amount), qty: Number(i.qty) || 1, category_id: rule?.category_id || "", isNew: !rule }; }) };
  S.screen = "review"; window.scrollTo(0, 0);
}
// "12,00 € each · Laura 24,99 €"
function jarSplit(r, n) {
  if (r.state === "rejected") return t("Rejected");
  const own = S.jar.people.map((p) => [p, r2((r.items || []).filter((i) => i.who === p.profile_id).reduce((a, i) => a + Number(i.amount), 0))]).filter(([, x]) => x);
  return [Number(r.total) ? t("{0} each", eur(Number(r.total) / n)) : "", ...own.map(([p, x]) => `${jarName(p.profile_id)} ${eur(x)}`)].filter(Boolean).join(" · ");
}
/* one receipt: who pays each item. New receipts start with what you two answered before for the same item. */
function openJarRec(id) {
  const r = S.jarRecs.find((x) => x.id === id); if (!r) return;
  const known = (name) => S.jarPayers.find((x) => x.item_key === itemKey(name));
  S.jarrev = { id, who: (r.items || []).map((i) => i.who || (r.state === "new" && known(i.name)?.who) || "jar") };
  const w = S.jarrev.who; S.jarrev.part = w.some((x) => x !== w[0]);
  S.sheet = null; S.screen = "jarrec"; window.scrollTo(0, 0);
}
function jarRecView() {
  const v = S.jarrev, r = S.jarRecs.find((x) => x.id === v?.id);
  if (!r) { S.screen = "expenses"; S.fin = "jar"; return expensesView(); }
  const opts = [["jar", t("Shared")], ...S.jar.people.map((p) => [p.profile_id, jarName(p.profile_id)])];
  const seg = (list, cur, act, extra, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([k, l]) => `<button type="button" data-act="${act}" data-w="${k}" ${extra} aria-pressed="${cur === k}">${l}</button>`).join("")}</div>`;
  const part = (k) => r2((r.items || []).reduce((a, i, x) => a + (v.who[x] === k ? Number(i.amount) : 0), 0));
  return `<button class="back" data-act="jarrecback">${t("‹ Food jar")}</button>
  <h1>${t("Who pays?")}</h1>
  <div class="card"><span class="muted">${esc(r.shop || "Lidl")} · ${fmtDay(r.spent_on)}${r.state === "rejected" ? " · " + t("Rejected") : ""}</span><div class="big">${eur((r.items || []).reduce((a, i) => a + Number(i.amount), 0))}</div>
    ${opts.map(([k, l]) => `<span class="muted">${k === "jar" ? t("From the jar") : t("{0}, own money", l)}: <b class="val">${eur(part(k))}</b></span>`).join("")}</div>
  ${seg([["jar", t("Half each")], ...opts.slice(1), ["part", t("Partly")]], v.part ? "part" : v.who[0], "jarall", "", t("Who pays?"))}
  ${v.part ? `<div class="label">${t("Who pays each item?")}</div>
  <div>${(r.items || []).map((i, x) => `<div class="rv"><div class="rv-h"><b>${esc(i.name)}${Number(i.qty) > 1 ? ` <small class="muted">× ${String(i.qty).replace(".", ",")}</small>` : ""}</b><span class="val">${eur(i.amount)}</span></div>${seg(opts, v.who[x], "jarwho", `data-i="${x}"`, t("Who pays for {0}?", esc(i.name)))}</div>`).join("")}</div>`
    : `<div class="list">${(r.items || []).map((i) => `<div class="line"><span class="txt"><b>${esc(i.name)}</b><span>${esc(cn(catByRaw(i.cat)) || t("Food"))}</span></span><span class="val">${eur(i.amount)}</span></div>`).join("")}</div>`}
  <button class="btn" data-act="jarsave">${t("Confirm")}</button>
  ${r.state === "rejected" ? "" : `<button class="btn danger" data-act="jarreject">${v.confirm ? t("Tap again to reject for both of you") : t("Reject receipt")}</button>`}`;
}
async function saveJarRec(reject) {
  const v = S.jarrev, r = S.jarRecs.find((x) => x.id === v.id);
  const items = (r.items || []).map(({ who, ...i }, x) => (v.who[x] === "jar" ? i : { ...i, who: v.who[x] }));
  const total = reject ? 0 : r2(items.reduce((a, i) => a + (i.who ? 0 : Number(i.amount)), 0));
  const fields = { state: reject ? "rejected" : "ok", total, ...(reject ? {} : { items }) };
  await store.updateJarReceipt(r.id, fields); Object.assign(r, fields);
  if (!reject && v.part) { // only item choices teach: one receipt paid by Laura alone doesn't make its skyr hers next time
    const learn = [...new Map(items.map((i) => [itemKey(i.name), i.who || null])).entries()].filter(([k]) => k).map(([item_key, who]) => ({ item_key, who }));
    await store.setJarPayers(S.jar.id, learn);
    S.jarPayers = [...S.jarPayers.filter((x) => !learn.some((l) => l.item_key === x.item_key)), ...learn];
  }
  await syncJarExp(r);
  S.jarrev = null; S.screen = "expenses"; S.fin = "jar"; toast(reject ? t("Receipt rejected") : v.part ? t("Saved. I'll remember it for next time.") : t("Saved"));
}
// LL 2026-12-31: the jar started over with 300 €. Older deposits and receipts stay saved (and in your expenses), but no longer show or count here.
const jarNow = (list, key) => list.filter((x) => x[key] >= (S.jar.start || ""));
// what the jar paid for: food, home supplies (washing powder...), other; items somebody paid alone don't count
function jarSpent() {
  const by = {};
  for (const r of jarNow(S.jarRecs, "spent_on")) if (r.state !== "rejected") for (const i of r.items || []) if (!i.who) { const k = (i.cat || "Food").split(">")[0]; by[k] = (by[k] || 0) + Number(i.amount); }
  const out = ["Food", "Supplies", "Other"].filter((k) => r2(by[k] || 0)).map((k) => `${t(k)} ${eur(r2(by[k]))}`);
  return out.length ? `<span class="muted">${t("Spent")}: ${out.join(" · ")}</span>` : "";
}
function jarView() {
  const deps = jarNow(S.jarDeps, "on_date"), recs = jarNow(S.jarRecs, "spent_on");
  const dep = (pid) => deps.filter((d) => d.profile_id === pid).reduce((a, d) => a + Number(d.amount), 0);
  const spent = recs.reduce((a, r) => a + Number(r.total), 0), n = S.jar.people.length || 1;
  const left = deps.reduce((a, d) => a + Number(d.amount), 0) - spent;
  const signed = (x, txt) => `<span class="val ${x < 0 ? "minus" : x > 0 ? "plus" : ""}">${txt}</span>`; // LL 2026-12-28: plus green, minus red
  const fresh = recs.filter((r) => r.state === "new");
  const hist = [...deps.map((d) => ({ d, on: d.on_date, at: d.created_at })), ...recs.filter((r) => r.state !== "new").map((r) => ({ r, on: r.spent_on, at: r.created_at }))]
    .sort((a, b) => (b.on + b.at).localeCompare(a.on + a.at));
  return `${financeTop()}
  <div class="card"><span class="muted">${t("In the food jar")}</span><div class="big">${eur(left)}</div>
    ${jarSpent()}
    ${S.jar.people.map((p) => { const x = r2(dep(p.profile_id) - spent / n); return `<span class="muted">${jarName(p.profile_id)}: ${signed(x, eur(x))}</span>`; }).join("")}</div>
  <button class="btn" data-act="jardep">${t("Put money in")}</button>
  ${lidlNew().length ? `<div class="label">${t("New Lidl receipts · who pays?")}</div>
  <div class="list">${lidlNew().map((r) => `<button class="line" data-act="lidlopen" data-id="${r.id}"><span class="txt"><b>Lidl</b><span>${fmtDay(r.spent_on)} · ${plural((r.items || []).length, "item", "items", "izdelek", "izdelka", "izdelki", "izdelkov")}</span></span><span class="val">${eur(r.total)} ›</span></button>`).join("")}</div>` : ""}
  ${fresh.length ? `<div class="label">${t("Check these · who pays?")}</div>
  <div class="list">${fresh.map((r) => `<button class="line" data-act="jarrec" data-id="${r.id}"><span class="txt"><b>${t("{0} receipt", esc(r.shop || "Lidl"))}</b><span>${fmtDay(r.spent_on)} · ${plural((r.items || []).length, "item", "items", "izdelek", "izdelka", "izdelki", "izdelkov")}</span></span>${signed(-r.total, (Number(r.total) ? "−" : "") + eur(r.total) + " ›")}</button>`).join("")}</div>` : ""}
  <button class="btn ghost" data-act="lidlcheck" ${S.lidlBusy ? "disabled" : ""}>${S.lidlBusy ? t("Checking Lidl…") : t("Check Lidl now")}</button>
  ${S.lidlStatus?.ran_at ? `<p class="muted" style="margin:0">${S.lidlStatus.ok ? t("Lidl Plus checked {0}", fmtDay(S.lidlStatus.ran_at.slice(0, 10)) + ", " + new Date(S.lidlStatus.ran_at).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" })) : t("Lidl Plus import failed: {0}", esc(S.lidlStatus.message || ""))}</p>` : ""}
  <div class="label">${t("History")}</div>
  <div class="list">${hist.length ? hist.map(({ d, r }) => d
      ? `<button class="line dep" ${d.profile_id === S.profile?.id && d.expense_id ? `data-exp="${d.expense_id}"` : "disabled"}><span class="txt"><b>${t("{0} put money in", jarName(d.profile_id))}</b><span>${fmtDay(d.on_date)}</span></span>${signed(1, "+" + eur(d.amount))}</button>`
      : `<button class="line" data-act="jarrec" data-id="${r.id}"><span class="txt"><b>${t("{0} receipt", esc(r.shop || "Lidl"))}</b><span>${fmtDay(r.spent_on)} · ${jarSplit(r, n)}</span></span>${signed(-r.total, (Number(r.total) ? "−" : "") + eur(r.total))}</button>`).join("")
    : `<p class="empty">${t("Nothing in the jar yet. Tap Put money in, then scan Lidl receipts as paid from the jar.")}</p>`}</div>`;
}

/* ---------- totals ---------- */
function inRange(from, to) { return S.exps.filter((e) => e.spent_on >= from && e.spent_on <= to); }
function byCategory(exps) {
  const sub = {}, top = {};
  exps.forEach((e) => {
    const items = e.items?.length ? e.items : [{ amount: e.total, category_id: null }];
    items.forEach((i) => {
      const k = i.category_id || "none"; sub[k] = (sub[k] || 0) + Number(i.amount);
      const t = topOf(i.category_id); const tk = t ? t.id : "none"; top[tk] = (top[tk] || 0) + Number(i.amount);
    });
  });
  return { sub, top };
}
const sum = (exps) => exps.reduce((a, e) => a + Number(e.total), 0);
const incInRange = (from, to) => S.incs.filter((i) => i.received_on >= from && i.received_on <= to);
const incSum = (incs) => incs.reduce((a, i) => a + Number(i.amount), 0);

/* ---------- screens ---------- */
// language switch (Profile sheet and sign-in screen); saved on the profile so reminders use it too
const langSeg = () => `<div class="f">${t("Language")}<div class="seg" role="group" aria-label="${t("Language")}">${[["en", "English"], ["sl", "Slovenščina"]].map(([k, l]) => `<button type="button" data-act="lang" data-l="${k}" aria-pressed="${getLang() === k}">${l}</button>`).join("")}</div></div>`;
async function changeLang(l) {
  if (l === getLang()) return;
  setLang(l);
  if (S.profile) { try { S.profile = await store.updateProfile({ lang: l }); } catch (e) { console.error("lang", e); } }
}
function header(title, sub) {
  const initial = esc((S.profile?.display_name || "M")[0].toUpperCase());
  return `<div class="top"><div><small>${esc(sub)}</small><h1>${esc(title)}</h1></div><button class="avatar" data-act="profile" aria-label="${t("Profile")}">${initial}</button></div>`;
}

// Home "At a glance": next customer to call (Delo) and how many are still open
function workGlance() {
  const list = S.work || [];
  if (!list.length) return `<button class="line" data-go="work"><span class="dot c-work">${ICON.work}</span><span class="txt"><b>${t("No customers to call.")}</b><span>${t("Work")}</span></span></button>`;
  const now = Date.now() - 30 * 60000, nx = list.find((l) => l.call_at && new Date(l.call_at).getTime() >= now) || list[0];
  return `<button class="line" data-go="work"><span class="dot c-work">${ICON.work}</span>
      <span class="txt"><b>${esc(nx.name)}${nx.call_at ? " · " + esc(workWhen(nx.call_at)) : ""}</b><span>${t("Work")}</span></span>
      <span class="val">${t("{0} to call", list.length)}</span></button>`;
}
/* ---------- Lukaverse home (LL 2026-12-21): "Orbit + cards". 10 sections orbit a Stats button; 6 glass cards show what's next ---------- */
const ORBIT = [["work", "Work", "work"], ["inbox", "Mail", "mail"], ["calendar", "Calendar", "cal"], ["news", "News", "news"], ["expenses", "Finance", "exp"],
  ["fitness", "Fitness", "fit"], ["car", "Car", "car"], ["study", "Study", "study"], ["bot", "Bot", "bot"], ["ideas", "Brain dump", "idea"]];
// icons LL hid from the orbit (2026-12-21); the sections still work. Remove a name here to bring its icon back
const ORBIT_HIDDEN = ["news", "inbox", "bot"];
const SATURN = '<svg class="saturn" viewBox="-84 -84 168 168" aria-hidden="true"><g transform="rotate(-18)"><ellipse rx="76" ry="20"/><ellipse rx="62" ry="15"/></g></svg>';
const STATS_ICON = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';
const liveNews = () => (S.news.items || []).filter((x) => !x.removed);
function nextCall() {
  const list = S.work || []; if (!list.length) return null;
  const now = Date.now() - 30 * 60000;
  return { l: list.find((l) => l.call_at && new Date(l.call_at).getTime() >= now) || list[0], n: list.length };
}
// December (this month) daily averages, from finished days with food logged
function foodMonthAvg() {
  const td = today(), y = iso(new Date(Date.now() - 864e5)), from = td.slice(0, 8) + "01";
  const b = balance(S.food || [], from, y);
  if (!b.logged) return null;
  const p = b.days.reduce((s, d) => s + (d.protein || 0), 0);
  return { kcal: Math.round(b.kcal / b.logged), protein: Math.round(p / b.logged), days: b.logged };
}
function monthSpend() {
  const td = today(), from = td.slice(0, 8) + "01", ex = inRange(from, td);
  const total = ex.reduce((s, e) => s + Number(e.total || 0), 0), top = byCategory(ex).top;
  const big = Object.entries(top).sort((a, b) => b[1] - a[1])[0];
  return { total, big: big ? { name: big[0] === "none" ? t("Other") : catById(big[0])?.name || t("Other"), v: big[1] } : null };
}
// one entry per section: what's next / the key fact (no goals, no bars)
function nextThings() {
  const nc = nextCall(), nx = nextEvent(), mail = mailNew()[0], news = liveNews()[0], ai = liveAi()[0], fa = foodMonthAvg(), idea = S.ideas[0], ms = monthSpend();
  return {
    work: nc ? { big: esc(nc.l.name) + (nc.l.call_at ? " · " + esc(workWhen(nc.l.call_at)) : ""), sub: t("{0} to call", nc.n) } : { big: t("No customers to call."), sub: "" },
    calendar: nx ? { big: esc(nx.e.title) + " · " + fmtDay(nx.day) + (nx.e.at_time ? " " + hm(nx.e.at_time) : ""), sub: t("Next event") } : { big: t("Nothing coming up"), sub: "" },
    inbox: mail ? { big: esc(mail.sender_name || mail.sender_email) + (mail.subject ? ": " + esc(mail.subject) : ""), sub: mailNew().length > 1 ? t("+{0} more", mailNew().length - 1) : t("New email") } : { big: t("No new mail"), sub: "" },
    news: news ? { big: esc(news.title), sub: t("Latest story") } : { big: t("No news yet"), sub: "" },
    ai: ai ? { big: esc(ai.title), sub: t("Latest story") } : { big: t("No news yet"), sub: "" },
    fitness: fa ? { big: t("{0} kcal · {1} g protein", fa.kcal, fa.protein), sub: t("Daily average this month") } : { big: t("No food logged this month"), sub: "" },
    ideas: idea ? { big: esc(idea.text.split("\n")[0]), sub: t("Last idea · tap to open") } : { big: t("No ideas yet"), sub: "" },
    expenses: { big: t("{0} spent this month", eur(ms.total)), sub: ms.big ? t("Most on {0}: {1}", esc(ms.big.name), eur(ms.big.v)) : "" }
  };
}
// Home cards (LL 2026-12-24): one or two short lines each; the longer version stays on the Stats screen
function homeCards() {
  const nc = nextCall(), nx = nextEvent(), mails = mailNew(), mail = mails[0], news = liveNews()[0], ai = liveAi()[0], fa = foodMonthAvg(), ideas = S.ideas.length;
  const upcoming = nc?.l.call_at && new Date(nc.l.call_at).getTime() >= Date.now() - 30 * 60000;
  return {
    work: nc ? { big: plural(nc.n, "customer to call", "customers to call", "stranka za klic", "stranki za klic", "stranke za klic", "strank za klic"), sub: upcoming ? t("Next: {0}", esc(workWhen(nc.l.call_at))) : "" } : { big: t("No calls") },
    calendar: nx ? { big: esc(nx.e.title), sub: fmtDay(nx.day) + (nx.e.at_time ? " " + hm(nx.e.at_time) : "") } : { big: t("Nothing coming up") },
    inbox: mail ? { big: esc(mail.short || (mail.subject || "").replace(/^((re|fwd?|odg)\s*:\s*)+/i, "") || mail.sender_name || mail.sender_email), n: mails.length } : { big: t("No new mail") },
    news: { big: news ? esc(news.short || news.title) : t("No news yet") },
    ai: { big: ai ? esc(ai.title) : t("No news yet") },
    fitness: fa ? { big: `${fa.kcal} kcal · ${fa.protein} g`, sub: t("Daily average") } : { big: t("No food logged") },
    ideas: { big: ideas ? plural(ideas, "idea waiting", "ideas waiting", "ideja čaka", "ideji čakata", "ideje čakajo", "idej čaka") : t("No ideas yet") }
  };
}
function homeView() {
  const d = new Date().toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
  const name = (S.profile?.display_name || "").split(" ")[0];
  const badge = { work: (S.work || []).length, inbox: mailNew().length, fitness: openNeeds().length };
  const shown = ORBIT.filter(([go]) => !ORBIT_HIDDEN.includes(go));
  // a still circle of see-through planets around the Stats sun (LL 2026-12-23): fixed places, nothing moves
  const step = 2 * Math.PI / shown.length, R = 140, size = (i) => [58, 52, 50, 56, 50, 54, 52][i % 7];
  const orb = shown.map(([go, l, ic], i) => {
    const a = i * step - Math.PI / 2, x = Math.cos(a), y = Math.sin(a), n = ORBIT.findIndex(([g]) => g === go);
    return `<button class="orb" data-go="${go}" style="--x:${x.toFixed(4)};--y:${y.toFixed(4)};--s:${size(i)}px;--n:${n}"><span class="orb-i">${go === "expenses" ? SATURN : ""}${ICON[ic]}${badge[go] ? `<i class="nbadge">${badge[go]}</i>` : ""}</span><span class="orb-l">${t(l)}</span></button>`;
  }).join("");
  // the ring stops at each planet's edge, so no line runs behind the glass
  const at = (a) => `${(R + R * Math.cos(a)).toFixed(1)} ${(R + R * Math.sin(a)).toFixed(1)}`;
  const ring = shown.map((_, i) => {
    const a = i * step - Math.PI / 2, gap = (k) => (size(k % shown.length) / 2 + 1) / R;
    return `M${at(a + gap(i))}A${R} ${R} 0 0 1 ${at(a + step - gap(i + 1))}`;
  }).join("");
  const N = homeCards();
  const card = (go, l) => `<button class="gcard" data-go="${go}"><span class="gk">${t(l)}${N[go].n > 1 ? " · " + N[go].n : ""}</span><b>${N[go].big}</b>${N[go].sub ? `<span class="gs">${N[go].sub}</span>` : ""}</button>`;
  return `${header(name ? t("Hi, {0}", name) : "Lukaverse", d)}
  ${store.mode === "local" ? `<div class="banner">${t("Demo mode: data is saved only on this device until the online database is connected.")}</div>` : ""}
  ${pushBanner()}
  <div class="orbit"><svg class="orbit-rings" viewBox="0 0 280 280" aria-hidden="true"><path class="glow" d="${ring}"/><path d="${ring}"/><circle cx="140" cy="140" r="87"/></svg>
    <button class="orb-stats" data-go="stats">${STATS_ICON}<b>${t("Stats")}</b></button>${orb}</div>
  <div class="gcards">${card("work", "Work")}${card("calendar", "Calendar")}${card("inbox", "Mail")}${card("news", "News")}${card("ai", "AI news")}${card("fitness", "Fitness")}${card("ideas", "Brain dump")}</div>`;
}
function statsView() {
  const N = nextThings();
  const rows = [["work", "Work"], ["inbox", "Mail"], ["calendar", "Calendar"], ["news", "News"], ["ai", "AI news"], ["expenses", "Finance"], ["fitness", "Fitness"], ["ideas", "Brain dump"]];
  const ic = { ...Object.fromEntries(ORBIT.map(([g, , i]) => [g, i])), ai: "news" };
  return `<button class="back" data-go="home">${t("‹ Home")}</button><div class="top"><h1>${t("Stats")}</h1></div>
  <p class="muted" style="margin:0">${t("What's next in each section")}</p>
  <div class="srows">${rows.map(([go, l]) => `<button class="srow" ${go === "ideas" && S.ideas[0] ? `data-act="lastidea"` : `data-go="${go}"`}><span class="dot">${ICON[ic[go]]}</span><span class="txt"><span class="gk">${t(l)}</span><b>${N[go].big}</b>${N[go].sub ? `<span class="gs">${N[go].sub}</span>` : ""}</span><span class="chev">›</span></button>`).join("")}</div>`;
}

function financeTop(f, to) {
  const tabs = [["exp", "Expenses"], ["inc", "Income"], ...(S.jar ? [["jar", "Food jar|tab"]] : [])];
  const badge = (k) => (k === "jar" && lidlNew().length ? ` (${lidlNew().length})` : "");
  return `<button class="back" data-go="home">${t("‹ Home")}</button>
  <div class="top"><h1>${t("Finance")}</h1><span class="ai-top"><button class="chip" data-go="wish">${t("Wishlist")}</button>${S.fin === "exp" ? `<button class="chip" data-go="categories">${t("Categories")}</button>` : ""}${addChip()}</span></div>
  <div class="seg" role="group" aria-label="${t("Show")}">${tabs.map(([k, l]) => `<button data-fin="${k}" aria-pressed="${S.fin === k}">${t(l)}${badge(k)}</button>`).join("")}</div>
  ${S.fin === "jar" ? "" : `<div class="chips" role="group" aria-label="${t("Period")}">${Object.entries(PERIODS).map(([k, [l]]) => `<button class="chip" data-period="${k}" aria-pressed="${k === S.period}">${t(l)}</button>`).join("")}</div>
  ${S.period === "custom" ? `<div class="row2"><label class="f">${t("From")}<input type="date" id="from" data-range="from" value="${f}" max="${to}"></label><label class="f">${t("To")}<input type="date" id="to" data-range="to" value="${to}" min="${f}"></label></div>` : ""}`}`;
}

function incomeView(f, to, label) {
  const list = incInRange(f, to), total = incSum(list);
  return `${financeTop(f, to)}
  <div class="card"><span class="muted">${label}</span><div class="big">${eur(total)}</div></div>
  ${list.length ? `<div class="label">${t("Income")}</div>
  <div class="list">${list.map((i) => `<button class="line" data-inc="${i.id}"><span class="txt"><b>${esc(catLabel(i.category_id))}</b><span>${fmtDay(i.received_on)}${i.note ? " · " + esc(i.note) : ""}</span></span><span class="val">${eur(i.amount)}</span></button>`).join("")}</div>` : `<p class="empty">${t("No income in this period.")}</p>`}`;
}

function expensesView() {
  const [, fn] = PERIODS[S.period];
  const [f, to] = fn();
  const label = S.period === "custom" ? `${fmtDate(f)} – ${fmtDate(to)}` : t(PERIODS[S.period][0]);
  if (S.fin === "inc") return incomeView(f, to, label);
  if (S.fin === "jar" && S.jar) return jarView();
  const income = incSum(incInRange(f, to));
  const list = inRange(f, to);
  const total = sum(list);
  const { sub, top } = byCategory(list);
  const budget = Number(S.profile?.monthly_budget) || 0;
  const tops = parents().map((p) => ({ p, v: top[p.id] || 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  if (top.none) tops.push({ p: { id: "none", name: "Uncategorised", color: "#8a8f8c" }, v: top.none }); // cn() translates the name
  const max = Math.max(...tops.map((x) => x.v), 1);
  return `${financeTop(f, to)}
  <div class="card"><span class="muted">${label}</span><div class="big">${eur(total)}</div>
    ${income > 0 ? `<span class="muted">${t("Income {0} · Left {1}", eur(income), eur(income - total))}</span>` : ""}
    ${S.period === "month" && budget ? `<div class="bar"><i style="width:${Math.min(100, (total / budget) * 100)}%"></i></div><span class="muted">${t("{0} monthly budget", eur(budget))}</span>` : ""}</div>
  <div class="label">${t("By category")}</div>
  <div>${tops.length ? tops.map(({ p, v }) => {
      const open = S.expandCat === p.id;
      const subs = p.id === "none" ? [] : [p, ...kids(p.id)].map((c) => ({ c, v: sub[c.id] || 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
      return `<button class="cat-row" data-expand="${p.id}" aria-expanded="${open}"><div class="h"><span><span class="swatch" style="background:${esc(p.color)}"></span>${esc(cn(p))}</span><span class="val">${eur(v)}</span></div>
        <div class="bar"><i style="width:${(v / max) * 100}%;background:${esc(p.color)}"></i></div></button>
        ${open ? subs.map(({ c, v: sv }) => `<button class="cat-row sub" data-items="${c.id}" data-only="${c.id === p.id ? 1 : ""}"><div class="h"><span>${c.id === p.id ? t("General") : esc(cn(c))} <span class="muted">›</span></span><span class="val">${eur(sv)}</span></div></button>`).join("") + (p.id !== "none" ? `<button class="cat-row sub" data-items="${p.id}"><div class="h"><span style="color:var(--accent);font-weight:700">${t("See all {0} items ›", esc(cn(p)))}</span></div></button>` : "") : ""}`;
    }).join("") : `<p class="empty">${t("Nothing spent in this period yet.")}</p>`}</div>
  <div class="label">${t("Expenses")}</div>
  <div class="list">${list.length ? list.map((e) => e.jar_receipt_id ? `<button class="line" data-exp="${e.id}"><span class="txt"><b>${esc(e.shop || "Lidl")}</b><span>${fmtDay(e.spent_on)} · ${t("shared receipt, your share")}</span></span><span class="val">${eur(jarHalf(e))}</span></button>` : `<button class="line" data-exp="${e.id}"><span class="txt"><b>${esc(e.items?.length === 1 ? catLabel(e.items[0].category_id) : e.shop || t("Receipt"))}</b><span>${fmtDay(e.spent_on)}${e.note ? " · " + esc(e.note) : ""}${e.items?.length > 1 ? " · " + plural(e.items.length, "item", "items", "izdelek", "izdelka", "izdelki", "izdelkov") : ""}</span></span><span class="val">${eur(e.total)}</span></button>`).join("") : `<p class="empty">${t("No expenses in this period.")}</p>`}</div>`;
}

function categoriesView() {
  return `<button class="back" data-go="expenses">${t("‹ Finance")}</button>
  <h1>${t("Categories")}</h1>
  <p class="muted">${t("Tap a category to rename it, add a subcategory or delete it.")}</p>
  <div>${parents().map((p) => `<button class="cat-row" data-cat="${p.id}"><div class="h"><span><span class="swatch" style="background:${esc(p.color)}"></span>${esc(cn(p))}</span><span class="muted">${kids(p.id).length || ""}</span></div></button>
     ${kids(p.id).map((k) => `<button class="cat-row sub" data-cat="${k.id}"><div class="h"><span>${esc(cn(k))}</span></div></button>`).join("")}`).join("")}</div>
  <form data-form="newtop" class="inline"><input id="newtop" name="name" placeholder="${t("New main category")}" required><button class="btn">${t("Add")}</button></form>`;
}

function authView() {
  if (S.authMode === "forgot") return `<div style="margin-top:12vh;display:flex;flex-direction:column;gap:18px">
    <h1>Lukaverse</h1><p class="muted">${t("Type your email. We'll send you a link to set a new password.")}</p>
    <form data-form="forgot"><label class="f">${t("Email")}<input name="email" type="email" autocomplete="email" required></label>
      <button class="btn">${t("Send link")}</button></form>
    <button class="back" data-act="authback">${t("Back to sign in")}</button>${langSeg()}</div>`;
  if (S.authMode === "newpw") return `<div style="margin-top:12vh;display:flex;flex-direction:column;gap:18px">
    <h1>Lukaverse</h1><p class="muted">${t("Choose a new password (at least 8 characters).")}</p>
    <form data-form="newpw"><label class="f">${t("New password")}<input name="password" type="password" minlength="8" autocomplete="new-password" required></label>
      <button class="btn">${t("Save password")}</button></form>${langSeg()}</div>`;
  const up = S.authMode === "up";
  return `<div style="margin-top:12vh;display:flex;flex-direction:column;gap:18px">
    <h1>Lukaverse</h1><p class="muted">${up ? t("Create your profile. Each person who uses the app gets their own profile and data.") : t("Sign in to your profile.")}</p>
    <form data-form="auth">
      <label class="f">${t("Email")}<input id="email" name="email" type="email" autocomplete="email" required></label>
      <label class="f">${t("Password")}<input id="password" name="password" type="password" minlength="8" autocomplete="${up ? "new-password" : "current-password"}" required></label>
      <button class="btn">${up ? t("Create profile") : t("Sign in")}</button>
    </form>
    ${up ? "" : `<button class="back" data-act="authforgot">${t("Forgot password?")}</button>`}
    <button class="back" data-act="authswap">${up ? t("I already have a profile") : t("Create a new profile")}</button>
    ${langSeg()}</div>`;
}

/* ---------- sheets ---------- */
function catOptions(selected) {
  return parents().map((p) => !kids(p.id).length ? `<option value="${p.id}" ${p.id === selected ? "selected" : ""}>${esc(cn(p))}</option>` : `<optgroup label="${esc(cn(p))}"><option value="${p.id}" ${p.id === selected ? "selected" : ""}>${esc(t("{0} (general)", cn(p)))}</option>${kids(p.id).map((k) => `<option value="${k.id}" ${k.id === selected ? "selected" : ""}>${esc(cn(k))}</option>`).join("")}</optgroup>`).join("");
}
function sheetHTML() {
  const s = S.sheet; if (!s) return "";
  let body = "";
  if (s.type === "quick") body = `<h2>${s.only === "fin" ? t("Finance") : t("Log something")}</h2>
    <button class="opt" data-act="newexp"><span class="dot c-exp">${ICON.exp}</span>${t("New expense")}</button>
    <label class="opt" for="receipt-file"><span class="dot c-exp">${ICON.exp}</span>${t("Scan receipt")} <span class="muted">${t("(photo, screenshot or PDF)")}</span></label>
    <button class="opt" data-act="newinc"><span class="dot c-inc">${ICON.exp}</span>${t("New income")}</button>
    ${s.only ? "" : `<button class="opt" data-act="newev"><span class="dot c-cal">${ICON.cal}</span>${t("New event")}</button>
    <button class="opt" data-go="car"><span class="dot c-car">${ICON.car}</span>${t("Car: add to history")}</button>`}`;
  if (s.type === "newexp") {
    const food = kids(parents().find((p) => p.name === "Food")?.id)[0] || parents()[0];
    body = `<h2>${t("New expense")}</h2><form data-form="exp">
      <input class="amount" id="amount" name="amount" inputmode="decimal" placeholder="0,00 €" required autocomplete="off">
      <label class="f">${t("Category")}<select id="category" name="category">${catOptions(s.last || food?.id)}</select></label>
      <div class="row2"><label class="f">${t("Date")}<input id="date" name="date" type="date" value="${today()}" required></label>
      <label class="f">${t("Repeat")}<select id="repeat" name="repeat">${Object.entries(REPEATS).map(([k, l]) => `<option value="${k}">${t(l)}</option>`).join("")}</select></label></div>
      <label class="f">${t("Note (optional)")}<input id="note" name="note"></label>
      <button class="btn">${t("Save expense")}</button></form>`;
  }
  if (s.type === "newinc") body = `<h2>${t("New income")}</h2><form data-form="inc">
      <input class="amount" id="amount" name="amount" inputmode="decimal" placeholder="0,00 €" required autocomplete="off">
      <label class="f">${t("Category")}<select id="category" name="category">${incCats().map((c) => `<option value="${c.id}" ${c.id === S.lastInc ? "selected" : ""}>${esc(cn(c))}</option>`).join("")}</select></label>
      <label class="f">${t("Date")}<input id="date" name="date" type="date" value="${today()}" required></label>
      <label class="f">${t("Note (optional)")}<input id="note" name="note"></label>
      <button class="btn">${t("Save income")}</button></form>`;
  if (s.type === "jardep") body = `<h2>${t("Put money in the food jar")}</h2><p class="muted" style="margin:0">${t("Counts as your Food expense.")}</p><form data-form="jardep">
      <input class="amount" id="amount" name="amount" inputmode="decimal" placeholder="0,00 €" required autocomplete="off">
      <label class="f">${t("Date")}<input id="date" name="date" type="date" value="${today()}" required></label>
      <button class="btn">${t("Save")}</button></form>`;
  if (s.type === "inc") {
    const i = S.incs.find((x) => x.id === s.id);
    body = `<h2>${eur(i.amount)}</h2><p class="muted">${esc(catLabel(i.category_id))} · ${fmtDay(i.received_on)}${i.note ? " · " + esc(i.note) : ""}</p>
      <button class="btn danger" data-act="delinc" data-id="${i.id}">${s.confirm ? t("Tap again to delete") : t("Delete")}</button>`;
  }
  if (s.type === "exp") {
    const e = S.exps.find((x) => x.id === s.id);
    const rec = e.recurring_id && S.recs.find((r) => r.id === e.recurring_id);
    if (e.jar_receipt_id) body = `<h2>${eur(jarHalf(e))}</h2><p class="muted">${fmtDay(e.spent_on)} · ${t("{0}, your share of each item:", esc(e.shop || "Lidl"))}</p>
      <div class="list">${(e.items || []).filter((i) => Number(i.amount) > 0).map((i) => `<div class="line"><span class="txt"><b>${esc(i.name)}</b><span>${esc(catLabel(i.category_id))}</span></span><span class="val">${eur(i.amount)}</span></div>`).join("")}</div>
      <button class="btn ghost" data-act="jarrec" data-id="${e.jar_receipt_id}">${t("Change who pays")}</button>`;
    else body = `<h2>${eur(e.total)}</h2><p class="muted">${fmtDay(e.spent_on)}${rec ? " · " + t("Repeats {0}", t(REPEATS[rec.repeat]).toLowerCase()) : ""}${e.note ? " · " + esc(e.note) : ""}</p>
      <div class="list">${(e.items || []).map((i) => `<div class="line"><span class="txt"><b>${esc(e.source === "manual" ? catLabel(i.category_id) : i.name)}</b><span>${esc(catLabel(i.category_id))}</span></span><span class="val">${eur(i.amount)}</span></div>`).join("")}</div>
      ${rec ? `<button class="btn ghost" data-act="stoprec" data-id="${rec.id}">${s.stop ? t("Tap again to stop repeating") : t("Stop repeating")}</button>` : ""}
      <button class="btn danger" data-act="delexp" data-id="${e.id}">${s.confirm ? t("Tap again to delete") : t("Delete expense")}</button>`;
  }
  if (s.type === "ev") {
    const e = S.evs.find((x) => x.id === s.id) || { title: "", on_date: s.date, at_time: null, repeat: "none", remind_mins: S.profile?.default_remind_mins || [] };
    body = `<h2>${s.id ? t("Edit event") : t("New event")}</h2><form data-form="ev">
      <label class="f">${t("Title")}<input id="title" name="title" value="${esc(e.title)}" required autocomplete="off"></label>
      <div class="row2"><label class="f">${t("Date")}<input id="date" name="date" type="date" value="${e.on_date}" required></label>
      <label class="f">${t("Time (optional)")}<input id="time" name="time" type="time" value="${hm(e.at_time)}"></label></div>
      <label class="f">${t("Repeat")}<select id="repeat" name="repeat">${Object.entries(REPEATS).map(([k, l]) => `<option value="${k}" ${k === e.repeat ? "selected" : ""}>${t(l)}</option>`).join("")}</select></label>
      <div class="f">${t("Reminders (before the event)")}${remindChecks(e.remind_mins)}</div>
      ${e.remind_mins?.length && S.push !== "on" && store.mode === "cloud" ? `<p class="muted">${t("Reminders are off on this phone. Turn them on in Calendar › Reminders.")}</p>` : ""}
      <button class="btn">${t("Save")}</button></form>
      ${s.id ? `<button class="btn danger" data-act="delev" data-id="${s.id}">${s.confirm ? t("Tap again to delete") : t("Delete")}</button>` : ""}`;
  }
  if (s.type === "cat") {
    const c = catById(s.id);
    body = `<h2>${esc(cn(c))}</h2>
      <form data-form="rename" class="inline"><input id="rename" name="name" value="${esc(cn(c))}" required><button class="btn">${t("Rename")}</button></form>
      ${c.parent_id ? "" : `<form data-form="newsub" class="inline"><input id="newsub" name="name" placeholder="${t("New subcategory")}" required><button class="btn">${t("Add")}</button></form>`}
      <button class="btn danger" data-act="delcat" data-id="${c.id}">${s.confirm ? (c.parent_id ? t("Tap again to delete") : t("Tap again to delete (with subcategories)")) : t("Delete category")}</button>`;
  }
  if (s.type === "items") {
    const [f, to] = PERIODS[S.period][1]();
    const ids = new Set(s.only ? [s.id] : [s.id, ...kids(s.id).map((k) => k.id)]);
    const agg = {};
    inRange(f, to).filter((e) => e.source !== "manual").forEach((e) => (e.items || []).forEach((i) => {
      if (!ids.has(i.category_id) || Number(i.amount) < 0) return; // < 0: the "Food jar" balancing line
      const k = itemKey(i.name) || i.name;
      const a = (agg[k] ||= { name: i.name, qty: 0, times: 0, amount: 0, cat: i.category_id });
      a.qty += Number(i.qty) || 1; a.times += 1; a.amount += Number(i.amount);
    }));
    const rows = Object.values(agg).sort((a, b) => b.amount - a.amount);
    const fmtQty = (q) => (Number.isInteger(q) ? `${q}×` : `${String(Math.round(q * 1000) / 1000).replace(".", ",")} kg`);
    const c = catById(s.id);
    body = `<h2>${esc(s.only ? t("{0} (general)", cn(c)) : catLabel(s.id))}</h2><p class="muted">${esc(S.period === "custom" ? fmtDate(f) + " – " + fmtDate(to) : t(PERIODS[S.period][0]))} · ${eur(rows.reduce((a, r) => a + r.amount, 0))}</p>
      <div class="list">${rows.length ? rows.map((r) => `<div class="line"><span class="txt"><b>${esc(r.name)}</b><span>${fmtQty(r.qty)}${s.only || kids(s.id).length === 0 ? "" : " · " + esc(cn(catById(r.cat)))}</span></span><span class="val">${eur(r.amount)}</span></div>`).join("")
        : `<p class="empty">${t("No individual items here yet. Items appear when you scan receipts. Amounts typed in by hand show only as a total.")}</p>`}</div>`;
  }
  if (s.type === "caredit") {
    const c = car(), k = S.carPart, p = CAR_PARTS[k], vals = c.parts?.[k] || {};
    body = `<h2>${t(p.name)}</h2><form data-form="caredit">
      ${k === "body" ? `<label class="f">${t("Name of the car")}<input id="car-name" name="__name" value="${esc(t(c.name))}" autocomplete="off"></label>` : ""}
      ${partFields(p).map((f, i) => `${i === p.fields.length ? `<div class="csub">${t("Yearly maintenance")}</div>` : ""}<label class="f">${esc(t(f))}<input id="cf-${i}" name="${esc(f)}" value="${esc(vals[f] || "")}" autocomplete="off"></label>`).join("")}
      <button class="btn">${t("Save")}</button></form>`;
  }
  if (s.type === "caradd") {
    body = `<h2>${t("Add a car")}</h2><form data-form="caradd">
      <label class="f">${t("Name of the car")}<input id="car-add" name="name" placeholder="${t("e.g. Hyundai i20")}" required autocomplete="off"></label>
      <button class="btn">${t("Save")}</button></form>`;
  }
  if (s.type === "carname") {
    const c = car();
    body = `<h2>${t("Name of the car")}</h2><form data-form="carname">
      <label class="f">${t("Name")}<input id="car-rename" name="name" value="${esc(t(c.name))}" required autocomplete="off"></label>
      <button class="btn">${t("Save")}</button></form>`;
  }
  if (s.type === "carlognew") {
    const p = carParts()[S.carPart] || CAR_PARTS.engine;
    body = `<h2>${t("{0}: add to history", t(p.name))}</h2><form data-form="carlog">
      <label class="f">${t("What was done")}<input id="cl-note" name="note" placeholder="${t(S.carPart === "engine" ? "e.g. Oil and filter changed" : S.carPart === "tires" ? "e.g. Winter tires on" : "e.g. Replaced")}" required autocomplete="off"></label>
      <div class="row2"><label class="f">${t("Date")}<input id="cl-date" name="date" type="date" value="${today()}" required></label>
      <label class="f">${t("Km (optional)")}<input id="cl-km" name="km" inputmode="numeric" autocomplete="off"></label></div>
      <button class="btn">${t("Save")}</button></form>`;
  }
  if (s.type === "guideedit") {
    body = `<h2>${t("Guide: {0}", esc(jobName(curJob())))}</h2><form data-form="guide">
      <label class="f">${t("Tools (separate with commas)")}<input name="tools" data-gf="tools" value="${esc(s.tools)}" placeholder="${t("e.g. 17 mm wrench, jack")}" autocomplete="off"></label>
      <div class="label">${t("Steps")}</div>
      ${s.steps.map((st, i) => `<div class="gstep"><span class="fnum">${i + 1}</span><div class="gbody">
        <textarea data-gs="${i}" rows="3" placeholder="${t("What to do in this step")}">${esc(st.text)}</textarea>
        ${st.photo ? `<img src="${st.photo}" alt="">` : ""}
        <div class="chips">${st.photo ? `<button type="button" class="chip" data-act="gphotodel" data-i="${i}">${t("Remove photo")}</button>` : `<label class="chip">${t("Add photo")}<input type="file" accept="image/*" data-gp="${i}" hidden></label>`}
        <button type="button" class="chip" data-act="gstepdel" data-i="${i}">${t("Delete step")}</button></div></div></div>`).join("")}
      <button type="button" class="btn ghost" data-act="gstepadd">${t("+ Add step")}</button>
      <button class="btn">${t("Save")}</button></form>`;
  }
  if (s.type === "jobdone") {
    const j = curJob();
    body = `<h2>${esc(jobName(j))}</h2><form data-form="jobdone">
      <div class="row2"><label class="f">${t("Date")}<input id="jd-date" name="date" type="date" value="${today()}" required></label>
      <label class="f">${t("Km (optional)")}<input id="jd-km" name="km" inputmode="numeric" autocomplete="off"></label></div>
      <label class="f">${t("Note (optional)")}<input id="jd-note" name="note" autocomplete="off"></label>
      <button class="btn">${t("Save")}</button></form>`;
  }
  if (s.type === "coinadd") body = `<h2>${t("Add a coin")}</h2>
      <input id="coin-q" type="search" placeholder="${t("Search, e.g. Ethereum")}" value="${esc(s.q || "")}" autocomplete="off">
      <div id="coin-res">${coinResults()}</div>`;
  if (s.type === "botadd") body = `<h2>${t("Add a coin to the bot")}</h2>
      <input id="coin-q" type="search" placeholder="${t("Search, e.g. Ethereum")}" value="${esc(s.q || "")}" autocomplete="off">
      <div id="coin-res">${coinResults()}</div>`;
  if (s.type === "botpick") body = `<h2>${t("Add at {0}", bUsd(s.price))}</h2>
      <div class="list"><button class="line" data-act="botpickline"><span class="bdot buy"></span><span class="txt"><b>${t("Limit buy")}</b><span>${t("Buy once when the price drops to here")}</span></span><span class="chev">›</span></button>
      <button class="line" data-act="botpickzone"><span class="bdot dca"></span><span class="txt"><b>${t("DCA zone")}</b><span>${t("Buy every month while the price is in a range")}</span></span><span class="chev">›</span></button></div>`;
  if (s.type === "botline") {
    const l = s.id ? S.bot.lines.find((x) => x.id === s.id) : null, c = botCoin(S.bot.sel);
    body = `<h2><span class="bdot buy"></span> ${l ? t("Edit limit buy") : t("New limit buy for {0}", esc(c?.name || ""))}</h2><form data-form="botline">
      <label class="f">${t("Price (USD)")}<input id="bl-price" name="price" inputmode="decimal" required autocomplete="off" value="${esc(l ? numIn(l.price) : s.price != null ? numIn(s.price) : "")}"></label>
      <label class="f">${t("Buy once (USD)")}<input id="bl-amount" ${l ? "data-edit" : ""} name="amount" inputmode="decimal" required autocomplete="off" placeholder="100" value="${esc(l && Number(l.amount) ? numIn(l.amount) : "")}"></label>
      <p class="muted" style="margin:0">${t("Goes live after the limit buy above it fills.")}</p>
      <button class="btn">${t("Save limit buy")}</button></form>
      ${l ? `<button class="btn danger" data-act="botdelline" data-id="${l.id}">${s.confirm ? t("Tap again to delete") : t("Delete limit buy")}</button>` : ""}`;
  }
  if (s.type === "botzone") {
    const z = s.id ? (S.bot.zones || []).find((x) => x.id === s.id) : null, c = botCoin(S.bot.sel);
    body = `<h2><span class="bdot dca"></span> ${z ? t("Edit DCA zone") : t("New DCA zone for {0}", esc(c?.name || ""))}</h2><form data-form="botzone">
      <div class="row2"><label class="f">${t("From (USD)")}<input id="bz-lo" name="lo" inputmode="decimal" autocomplete="off" placeholder="${t("no bottom")}" value="${esc(z ? numIn(z.lo) : s.price != null ? numIn(s.price) : "")}"></label>
      <label class="f">${t("To (USD)")}<input id="bz-hi" name="hi" inputmode="decimal" autocomplete="off" placeholder="${t("no top")}" value="${esc(z ? numIn(z.hi) : "")}"></label></div>
      <label class="f">${t("DCA per month (USD)")}<input id="bz-amt" ${z ? "data-edit" : ""} name="amount" inputmode="decimal" required autocomplete="off" placeholder="50" value="${esc(z ? numIn(z.amount) : "")}"></label>
      <p class="muted" style="margin:0">${t("Buys on the 23rd while the price is inside this range. Leave From empty for no bottom, To empty for no top.")}</p>
      <button class="btn">${t("Save DCA zone")}</button></form>
      ${z ? `<button class="btn danger" data-act="botdelzone" data-id="${z.id}">${s.confirm ? t("Tap again to delete") : t("Delete DCA zone")}</button>` : ""}`;
  }
  if (s.type === "newssave") {
    const x = (S.news.items || []).find((n) => n.id === s.id);
    body = `<h2>${t("Save to…")}</h2>${x ? `<p class="muted" style="margin:0">${esc(x.title)}</p>` : ""}
      ${newsCats().map((c) => `<button class="opt" data-act="nsavecat" data-ncat="${esc(c)}">${x && x.saved_cat === c ? "★" : "☆"} ${esc(t(c))}</button>`).join("")}
      <form data-form="newscat" class="inline"><input id="nc-name" name="name" placeholder="${t("New category")}" required autocomplete="off"><button class="btn">${t("Add")}</button></form>
      ${x && isSaved(x) ? `<button class="btn danger" data-act="nunsave">${t("Unsave")}</button>` : ""}`;
  }
  if (s.type === "ideanew" || s.type === "idea") {
    const x = s.type === "idea" ? S.ideas.find((i) => i.id === s.id) : null;
    body = `<h2>${x ? t("Edit idea") : t("New idea")}</h2><form data-form="${x ? "ideaedit" : "ideaadd"}">
      <label class="f">${t("Idea")}<textarea class="ta" id="id-text" name="text" rows="5" required>${x ? esc(x.text) : ""}</textarea></label>
      <label class="f">${t("Section")}<select id="id-sec" name="section">${[["note", "Notes"], ["ai", "AI ideas & tools"]].map(([k, l]) => `<option value="${k}"${(x ? bdSec(x) : S.bd) === k ? " selected" : ""}>${t(l)}</option>`).join("")}</select></label>
      <button class="btn">${x ? t("Save") : t("Add")}</button></form>
      ${x ? `<button class="btn danger" data-act="delidea" data-id="${x.id}">${s.confirm ? t("Tap again to delete") : t("Delete")}</button>` : ""}`;
  }
  if (s.type === "wishnew") body = `<h2>${t("New item")}</h2><form data-form="wishadd">
      <label class="f">${t("What do you need?")}<input id="wn-name" name="name" required autocomplete="off"></label>
      <label class="f">${t("Rough price (optional)")}<input id="wn-price" name="price" inputmode="decimal" placeholder="${t("e.g. 25")}" autocomplete="off"></label>
      <button class="btn">${t("Add")}</button></form>`;
  if (s.type === "worksale") {
    const l = (S.work || []).find((x) => x.id === s.id), f = l.filled || {};
    const g = (s.form ||= workSaleDraft(l));
    const sec = (re) => { for (const [k, x] of Object.entries(f)) if (re.test(k) && String(x).trim()) return String(x).trim(); return ""; };
    const inp = (k, label, more = "", w = 3) => `<label class="f w${w}">${label}<input name="${k}" autocomplete="off" value="${esc(g[k] ?? "")}" ${more} class="${String(g[k] ?? "").trim() ? "" : "wempty"}"></label>`;
    const sel = (k, label, opts, w = 3) => `<label class="f w${w}">${label}<select name="${k}">${opts.map(([v, txt]) => `<option value="${v}"${String(g[k]) === v ? " selected" : ""}>${esc(txt)}</option>`).join("")}</select></label>`;
    const fd = s.found || {}, FROM = { lead: t("from the lead"), dnevnik: t("from the dnevnik"), dnevnik_guess: t("found in the dnevnik without a label, check it") };
    const secBox = (k, label, more, v) => { v = /v leadu|dnevnik/i.test(v || "") ? "" : (v || ""); const opts = (fd[k + "Options"] || []).filter((o) => o !== v);
      return `<div class="w3 wsecf"><label class="f">${label}<input name="${k}" autocomplete="off" ${more} value="${esc(v)}" class="${v ? "" : "wempty"}"></label>`
        + (v && fd[k] === v && fd[k + "From"] ? `<p class="muted" style="margin:0">${FROM[fd[k + "From"]] || ""}</p>` : "")
        + (opts.length ? `<div class="wrow">${opts.map((o) => `<button type="button" class="chip" data-act="wpick" data-k="${k}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>` : "") + "</div>"; };
    const r = s.res;
    body = `<h2>${t("Enter sale")}: ${esc(l.name)}</h2>
      <p class="muted" style="margin:0">${t("What is empty stays empty on the site. Fill it in here later.")}</p>
      <form data-form="worksale" class="wgrid">
        ${inp("first", t("First name"))}${inp("last", t("Surname"))}
        ${inp("phone", t("Phone"), 'inputmode="tel"')}
        ${secBox("tax", t("Tax number"), 'inputmode="numeric"', s.tax ?? sec(/davčn/i))}
        ${inp("email", t("Email"), 'inputmode="email"', 6)}
        ${inp("address", t("Street"), "", 4)}${inp("house", t("House number"), "", 2)}
        ${inp("postal", t("Postal code"), 'inputmode="numeric"', 2)}${inp("city", t("Town"), "", 4)}
        <p class="muted" id="wpv" style="margin:0"${s.pv ? "" : " hidden"}>${esc(pvText(s.pv))}</p>
        ${secBox("doc", t("ID card no."), "", s.doc ?? sec(/osebn/i))}${inp("dob", t("Date of birth"), 'data-dmy inputmode="numeric" placeholder="17/10/2000"')}
        ${inp("doc_expiry", t("Document valid until"), `data-dmy placeholder="11/11/2029 / ${t("permanent")}"`)}${sel("mode", t("Sale"), [["", "–"], ["mob", t("Mobile only")], ["fix", t("Internet + TV only")], ["oboje", t("Mobile + internet + TV")]])}
        <div class="wpart wmobpart"${g.mode === "fix" ? " hidden" : ""}>${inp("mpkg", t("Mobile package"), 'list="wmpkgs" placeholder="MidiMIO"', 6)}
        ${Array.from({ length: portCount(g) }, (_, k) => `${inp(`n${k}_num`, t("Number to port"), 'inputmode="tel"')}${sel(`n${k}_op`, t("Current operator"), [["", "–"], ...PORT_OPS.map((o) => [o, o]), ["new", t("New number")]])}${inp(`n${k}_rec`, t("Receipt number (e.g. CLB-S1-…)"), "", portCount(g) > 1 ? 4 : 6)}${portCount(g) > 1 ? `<button type="button" class="chip w2 wportx" data-act="wportdel" data-k="${k}">${t("Remove")}</button>` : ""}`).join("")}
        <button type="button" class="chip" data-act="wportadd" style="width:fit-content">${t("+ Add number")}</button></div>
        <div class="wpart wfixpart"${g.mode === "mob" ? " hidden" : ""}>
        ${inp("fpkg", t("TV package"), 'list="wpkgs" placeholder="Xplore TV maxi"')}${sel("conn", t("Connection"), [["", "–"], ["GPON_A1", "A1 optika"], ["5G_A1", "Ultra (5G)"], ["WCA", "WCA"], ["OSO", "OŠO"], ["RUNE", "RUNE"]])}
        ${inp("tv", t("Regular TVs"), 'inputmode="numeric"')}${inp("smart", t("Smart TVs"), 'inputmode="numeric"')}
        ${inp("contract", t("Receipt number for internet / TV"), 'placeholder="CLB-S1-100…"', 6)}
        ${inp("cust", t("Customer no. (Telemach), username (Telekom) or contract no. (T2)"), "", 6)}</div>
        <datalist id="wpkgs"><option value="Xplore TV mini"><option value="Xplore TV maxi"><option value="Xplore TV maxi+"></datalist>
        <datalist id="wmpkgs"><option value="MiniMIO"><option value="MidiMIO"><option value="MaksiMIO"></datalist>
        <p class="muted" style="margin:0">${t("Tax and ID number go straight to the sales site and are not saved in the app.")}</p>
        <div class="wbar">
        ${r ? `<p class="${r.ok ? "" : "wmiss"}" style="margin:0">${esc(r.msg)}</p>${r.url ? `<a class="chip" href="${esc(r.url)}" target="_blank" rel="noopener" style="width:fit-content">${t("Open sale")}</a>` : ""}` : ""}
        ${r?.sent ? "" : `<button class="btn" ${s.busy ? "disabled" : ""}>${s.busy ? t("Entering…") : r?.ok ? t("Save changes on the site") : t("Enter sale")}</button>`}
        </div>
      </form>`;
  }
  if (s.type === "wishbought") {
    const w = S.wishes.find((x) => x.id === s.id);
    body = `<h2>${t("Bought {0}", esc(w.name))}</h2><p class="muted" style="margin:0">${t("Add it to your expenses?")}</p><form data-form="wishexp">
      <label class="f">${t("Price you paid")}<input class="amount" id="wb-price" name="price" inputmode="decimal" placeholder="0,00 €" required autocomplete="off" value="${w.price == null ? "" : String(Number(w.price).toFixed(2)).replace(".", ",")}"></label>
      <button class="btn">${t("Yes, add to expenses")}</button></form>
      <button class="btn ghost" data-act="wishnoexp">${t("No, just cross it off")}</button>`;
  }
  if (s.type === "wish") {
    const w = S.wishes.find((x) => x.id === s.id);
    body = `<h2>${t("Edit item")}</h2><form data-form="wishedit">
      <label class="f">${t("What")}<input id="we-name" name="name" value="${esc(w.name)}" required autocomplete="off"></label>
      <label class="f">${t("Rough price (optional)")}<input id="we-price" name="price" inputmode="decimal" value="${w.price == null ? "" : String(w.price).replace(".", ",")}" autocomplete="off"></label>
      <button class="btn">${t("Save")}</button></form>
      <button class="btn danger" data-act="delwish" data-id="${w.id}">${s.confirm ? t("Tap again to remove") : t("Remove without buying")}</button>`;
  }
  if (s.type === "carlog") {
    const l = S.carLogs.find((x) => x.id === s.id);
    body = `<h2>${esc(l.note || t("Done"))}</h2><p class="muted">${l.part.startsWith("job:") ? esc(jobName(carGuide()?.jobs.find((j) => "job:" + j.id === l.part) || { en: l.part, sl: l.part })) : t(MAINT_PARTS[l.part]?.name || CAR_PARTS[l.part]?.name || l.part)} · ${fmtDate(l.done_on)}${l.km != null ? " · " + l.km.toLocaleString("sl-SI") + " km" : ""}</p>
      <button class="btn danger" data-act="delcarlog" data-id="${l.id}">${s.confirm ? t("Tap again to delete") : t("Delete")}</button>`;
  }
  if (["sweets", "foodrow", "partymenu", "mchange", "photofood", "strask"].includes(s.type)) body = foodSheet(s);
  if (s.type === "needlist") body = needListSheet();
  if (s.type === "need") { const n = (S.needs || []).find((x) => x.id === s.id); if (n) body = needSheet(n); }
  if (s.type === "wo") {
    const w = S.wos.find((x) => x.id === s.id);
    body = `<h2>${esc(woLabel(w))}</h2><p class="muted">${fmtDay(w.done_on)}${w.total_s ? " · " + mmss(w.total_s) : ""}</p>
      <button class="btn danger" data-act="delwo" data-id="${w.id}">${s.confirm ? t("Tap again to delete") : t("Delete")}</button>`;
  }
  if (s.type === "reminders") {
    const st = S.push;
    const status = {
      on: `<p class="muted">${t("Reminders are on for this phone.")}</p><button class="btn ghost" data-act="testpush">${t("Send a test notification")}</button>`,
      off: `<button class="btn" data-act="pushon">${t("Turn on reminders on this phone")}</button>`,
      blocked: `<p class="muted">${t("Notifications are blocked for Lukaverse. Allow them in your phone's settings for this app or site, then come back here.")}</p>`,
      "ios-install": `<p class="muted">${t("On iPhone, reminders work only from the home screen app: in Safari tap Share › Add to Home Screen, open Lukaverse from there and turn reminders on here.")}</p>`,
      unsupported: `<p class="muted">${t("This browser can't show notifications. On Android use Chrome; on iPhone add Lukaverse to the home screen.")}</p>`,
    }[st] || "";
    body = `<h2>${t("Reminders")}</h2>${store.mode === "cloud" ? status : `<p class="muted">${t("Reminders need the online database.")}</p>`}
      ${S.pushErr ? `<p class="warn">${esc(S.pushErr)}</p>` : ""}
      <form data-form="reminders">
        <div class="f">${t("Default for new events (before the event)")}${remindChecks(S.profile?.default_remind_mins)}</div>
        <p class="muted">${t("All-day events count as 8:00.")}</p>
        <button class="btn">${t("Save")}</button></form>`;
  }
  if (s.type === "profile") body = `<h2>${t("Profile")}</h2>
    ${langSeg()}
    <form data-form="profile">
      <label class="f">${t("Name")}<input id="pname" name="name" value="${esc(S.profile?.display_name || "")}" required></label>
      <label class="f">${t("Monthly budget (optional)")}<input id="pbudget" name="budget" inputmode="decimal" value="${S.profile?.monthly_budget ?? ""}" placeholder="${t("e.g. 900")}"></label>
      <button class="btn">${t("Save")}</button></form>
    ${store.mode === "cloud" ? `<button class="btn ghost" data-act="signout">${t("Switch profile / sign out")}</button>` : `<p class="muted">${t("Profiles become available once the online database is connected.")}</p>`}`;
  return `<div class="scrim" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">${body}</div>`;
}

/* ---------- receipt scanning ---------- */
let tesseractLoading = null;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve();
  return (tesseractLoading ||= new Promise((ok, fail) => {
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
    sc.onload = ok; sc.onerror = () => { tesseractLoading = null; fail(new Error(t("Could not load text recognition. Check your internet connection."))); };
    document.head.appendChild(sc);
  }));
}

// PDF receipts: pdf.js reads the text layer directly (exact, fast). A PDF without
// text (a scanned paper receipt) is drawn to images and read like a photo.
const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
let pdfLoading = null;
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve();
  return (pdfLoading ||= new Promise((ok, fail) => {
    const sc = document.createElement("script");
    sc.src = PDFJS + "pdf.min.js";
    sc.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js"; ok(); };
    sc.onerror = () => { pdfLoading = null; fail(new Error(t("Could not load the PDF reader. Check your internet connection."))); };
    document.head.appendChild(sc);
  }));
}
const isPdf = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
/** Returns { text } when the PDF has a text layer, otherwise { images } (one canvas per page). */
async function readPdf(file) {
  await loadPdfJs();
  const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
  let text = "";
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    text += pdfPageText((await page.getTextContent()).items) + "\n";
  }
  if (text.replace(/\s/g, "").length > 20) return { text };
  const images = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n), vp = page.getViewport({ scale: 2.5 });
    const c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
    await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
    images.push(c);
  }
  return { images };
}

// a Spar receipt goes into the food jar by itself, like Lidl and dm; then you say who pays
async function sparToJar(text) {
  let r; try { r = parseSpar(text); } catch (e) { throw new Error(t("The items don't add up to the total, so this receipt was not saved.")); }
  if (!r) return false;
  const res = await store.addSparReceipt(r);
  if (res === "old") throw new Error(t("Only receipts from {0} on go into the food jar.", S.jar?.start ? fmtDay(S.jar.start) : ""));
  if (res !== "booked" && res !== "known") throw new Error(t("Couldn't save this receipt"));
  await loadJar();
  S.screen = "expenses"; S.fin = "jar"; render();
  toast(res === "known" ? t("This receipt is already in the food jar") : t("Spar receipt added: {0}", eur(r.total)));
  return true;
}
// Android share menu > Lukaverse: receipts (PDF, photo) are read, text and links go to Brain dump notes
async function takeShared() {
  if (new URLSearchParams(location.search).get("shared") !== "1") return;
  history.replaceState(null, "", location.pathname);
  const box = await caches.open("lukaapp-shared"), info = await (await box.match("shared/info"))?.json();
  if (!info) return;
  const files = [];
  for (let i = 0; i < info.files; i++) { const r = await box.match(`shared/${i}`); if (r) files.push(new File([await r.blob()], decodeURIComponent(r.headers.get("X-Name") || ""), { type: r.headers.get("Content-Type") || "" })); }
  for (const k of await box.keys()) await box.delete(k);
  if (files.length) return scanFiles(files);
  if (!info.text) return;
  S.ideas.unshift(await store.addIdea({ text: info.text, section: "note" }));
  S.sheet = null; S.screen = "ideas"; S.bd = "note"; render(); toast(t("Saved to Notes"));
}
async function scanFiles(files) {
  S.sheet = null; S.screen = "scan"; S.scan = { pct: 0, step: t("Starting…"), error: null }; render();
  try {
    let text = "";
    const toOcr = [];
    for (const f of files) {
      if (!isPdf(f)) { toOcr.push(f); continue; }
      S.scan.step = t("Opening PDF…"); render();
      const p = await readPdf(f);
      if (p.text) text += p.text; else toOcr.push(...p.images);
    }
    if (toOcr.length) {
      await loadTesseract();
      S.scan.step = t("Preparing text recognition (first time takes a bit longer)…"); render();
      const worker = await window.Tesseract.createWorker("slv", 1, {
        logger: (m) => { if (m.status === "recognizing text") { S.scan.pct = Math.round(m.progress * 100); S.scan.step = t("Reading receipt…"); updateScan(); } },
      });
      for (const f of toOcr) text += (await worker.recognize(f)).data.text + "\n";
      await worker.terminate();
    }
    if (S.jar && await sparToJar(text)) return;
    const r = parseReceipt(text);
    if (!r.items.length) throw new Error(t("I couldn't find any items on this receipt. Try a sharper photo, a screenshot or a PDF from Lidl Plus."));
    const ruleFor = (name) => S.rules.find((x) => x.item_key === itemKey(name) && catById(x.category_id));
    S.review = {
      date: r.date || today(), receiptTotal: r.total, jar: !!S.jar,
      items: r.items.map((i) => { const rule = ruleFor(i.name); return { name: i.name, amount: i.amount, qty: i.qty || 1, category_id: rule?.category_id || "", isNew: !rule }; }),
    };
    S.screen = "review";
  } catch (e) { console.error(e); S.scan.error = e.message || String(e); }
  render();
}
function updateScan() { const el = document.getElementById("scan-pct"); if (el) { el.textContent = S.scan.pct + "%"; document.getElementById("scan-bar").style.width = S.scan.pct + "%"; } }

function scanView() {
  const sc = S.scan;
  if (sc.error) return `<h1>${t("Scan receipt")}</h1><div class="card"><b>${t("That didn't work")}</b><span class="muted">${esc(sc.error)}</span></div>
    <label class="btn" for="receipt-file" style="text-align:center">${t("Try another file")}</label><button class="btn ghost" data-go="home">${t("Back to home")}</button>`;
  return `<h1>${t("Scan receipt")}</h1><div class="card"><span class="muted">${esc(sc.step)}</span><div class="big" id="scan-pct">${sc.pct}%</div><div class="bar"><i id="scan-bar" style="width:${sc.pct}%;background:var(--accent)"></i></div></div>
    <p class="muted">${t("Everything happens on your phone. Nothing is sent anywhere.")}</p>`;
}

function reviewView() {
  const r = S.review;
  const sum = Math.round(r.items.reduce((a, i) => a + (Number(i.amount) || 0), 0) * 100) / 100;
  const missing = r.items.filter((i) => !i.category_id).length;
  const off = r.receiptTotal != null && Math.abs(sum - r.receiptTotal) > 0.01;
  const row = (i, idx) => `<div class="rv"><div class="rv-h"><b>${esc(i.name)}</b><input class="rv-amt" inputmode="decimal" data-ri="${idx}" data-rf="amount" value="${String(i.amount.toFixed ? i.amount.toFixed(2) : i.amount).replace(".", ",")}" aria-label="${t("Amount for {0}", esc(i.name))}"><button class="rv-x" data-act="rvdel" data-i="${idx}" aria-label="${t("Remove {0}", esc(i.name))}">×</button></div>
    <select data-ri="${idx}" data-rf="category_id" class="${!i.category_id ? "need" : ""}" aria-label="${t("Category for {0}", esc(i.name))}"><option value="">${t("Which category?")}</option>${catOptions(i.category_id)}</select></div>`;
  const news = r.items.map((i, idx) => [i, idx]).filter(([i]) => i.isNew), known = r.items.map((i, idx) => [i, idx]).filter(([i]) => !i.isNew);
  return `<button class="back" data-act="rvcancel">${t("‹ Cancel")}</button>
  <h1>${t("Check receipt")}</h1>
  <div class="card"><div class="row2"><label class="f">${t("Date")}<input type="date" id="rv-date" data-rf="date" value="${r.date}"></label><div><span class="muted">${t("Total")}</span><div class="big">${eur(sum)}</div></div></div>
    ${off ? `<span class="warn">${t("The receipt says {0}. Some line may have been misread, so check the amounts below.", eur(r.receiptTotal))}</span>` : `<span class="muted">${t("Matches the receipt total.")}</span>`}</div>
  ${news.length ? `<div class="label">${t("New items · tell me the category once")}</div><div>${news.map(([i, idx]) => row(i, idx)).join("")}</div>` : ""}
  ${known.length ? `<div class="label">${t("Known items")}</div><div>${known.map(([i, idx]) => row(i, idx)).join("")}</div>` : ""}
  ${r.lidl ? `<div class="f">${t("Who pays?")}<div class="seg" role="group" aria-label="${t("Who pays?")}">${[["jar", t("Food jar|tab")], ...S.jar.people.map((p) => [p.profile_id, t("Only {0}", jarName(p.profile_id))])].map(([k, l]) => `<button type="button" data-act="rvwho" data-w="${k}" aria-pressed="${r.who === k}">${l}</button>`).join("")}</div></div>`
    : S.jar ? `<label class="chk"><input type="checkbox" id="rv-jar" data-rf="jar" ${r.jar ? "checked" : ""}>${t("Paid from the food jar (you each pay half)")}</label>` : ""}
  <button class="btn" data-act="rvsave" ${missing ? "disabled" : ""}>${missing ? t("Choose a category for {0}", plural(missing, "item", "items", "izdelek", "izdelka", "izdelke", "izdelkov")) : t("Save {0}", eur(sum))}</button>
  ${r.lidl ? `<button class="btn ghost" data-act="lidlskip">${S.review.skip ? t("Tap again to skip (already logged)") : t("Skip, already logged")}</button>` : ""}`;
}

async function saveReview() {
  const r = S.review;
  const items = r.items.filter((i) => Number(i.amount)).map((i) => ({ name: i.name, amount: Number(i.amount), qty: Number(i.qty) || 1, category_id: i.category_id }));
  const total = items.reduce((a, i) => a + i.amount, 0);
  for (const i of items) {
    const k = itemKey(i.name), old = S.rules.find((x) => x.item_key === k);
    if (!old || old.category_id !== i.category_id) await store.setRule(k, i.category_id);
  }
  S.rules = await store.rules();
  if (r.lidl) { // from the Lidl Plus inbox: jar, only me, or only the other person
    const lr = S.lidl.find((x) => x.id === r.lidl);
    if (r.who === "jar") {
      const jr = await store.addJarReceipt({ state: "ok", jar_id: S.jar.id, spent_on: r.date, total, items: items.map((i) => ({ name: i.name, amount: i.amount, qty: i.qty, cat: rawLabel(i.category_id) })) });
      S.jarRecs.unshift(jr); S.jarRecs.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
      await store.decideLidl(lr.id, { status: "jar" }); lr.status = "jar";
      const half = await bookJarHalf(jr);
      S.review = null; S.screen = "expenses"; S.fin = "jar"; toast(t("Paid from the jar · your half {0}", eur(half))); return;
    }
    const booked = items.map((i) => ({ name: i.name, amount: i.amount, qty: i.qty, cat: rawLabel(i.category_id) }));
    await store.decideLidl(lr.id, { status: "person", for_profile: r.who, booked_items: booked }); Object.assign(lr, { status: "person", for_profile: r.who, booked_items: booked });
    if (r.who === S.profile?.id) await bookLidlForMe({ ...lr, spent_on: r.date }, items);
    S.review = null; S.screen = "expenses"; S.fin = "jar"; toast(t("Saved for {0} · {1}", jarName(r.who), eur(total))); return;
  }
  if (r.jar && S.jar) {
    const jr = await store.addJarReceipt({ state: "ok", jar_id: S.jar.id, spent_on: r.date, total, items: items.map((i) => ({ name: i.name, amount: i.amount, qty: i.qty, cat: rawLabel(i.category_id) })) });
    S.jarRecs.unshift(jr); S.jarRecs.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
    const half = await bookJarHalf(jr);
    S.review = null; S.screen = "expenses"; S.fin = "jar"; toast(t("Paid from the jar · your half {0}", eur(half))); return;
  }
  const row = await store.addExpense({ spent_on: r.date, shop: "Lidl", total, note: null, source: "receipt" }, items);
  row.items = items; S.exps.unshift(row); S.exps.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
  S.review = null; S.screen = "expenses"; toast(t("Saved receipt · {0}", eur(total)));
}

const low = (x) => String(x || "").trim().toLowerCase();

/* ---------- render ---------- */
function render(quiet = false) {
  let html = "";
  if (workOnly() && !["work", "worklead", "auth"].includes(S.screen)) S.screen = "work";
  if (workOnly() && S.sheet && S.sheet.type !== "reminders") S.sheet = null;
  if (S.screen === "auth") html = authView();
  else if (S.screen === "expenses") html = expensesView();
  else if (S.screen === "categories") html = categoriesView();
  else if (S.screen === "calendar") html = calendarView();
  else if (S.screen === "car") html = carView();
  else if (S.screen === "fuses") html = carGuide().boxes ? fusesView() : carView();
  else if (S.screen === "job") html = jobView();
  else if (S.screen === "hood") html = carGuide()?.hood ? hoodView() : carView();
  else if (S.screen === "wish") html = wishView();
  else if (S.screen === "ideas") html = ideasView();
  else if (S.screen === "stats") html = statsView();
  else if (S.screen === "news") html = newsView();
  else if (S.screen === "ai") html = aiView();
  else if (S.screen === "study") html = studyView();
  else if (S.screen === "studyexam") html = studyExamView();
  else if (S.screen === "studydoc") html = studyDocView();
  else if (S.screen === "inbox") html = inboxView();
  else if (S.screen === "work") html = workView();
  else if (S.screen === "worklead") html = workLeadView();
  else if (S.screen === "charts") html = chartsView();
  else if (S.screen === "coin") html = coinView();
  else if (S.screen === "bot") html = botView();
  else if (S.screen === "botcoin") html = botCoinView();
  else if (S.screen === "food") { S.screen = "fitness"; S.fitTab = "plan"; html = fitnessView(); }
  else if (S.screen === "foodmonth") html = foodMonthView();
  else if (S.screen === "fitness") html = S.run ? runView() : S.cam ? camView() : fitnessView();
  else if (S.screen === "scan") html = scanView();
  else if (S.screen === "review") html = reviewView();
  else if (S.screen === "jarrec") html = jarRecView();
  else html = homeView();
  $app.classList.toggle("quiet", quiet); $app.classList.toggle("onhome", S.screen === "home" && !workOnly()); dragon($app.classList.contains("onhome"));
  $app.innerHTML = html + sheetHTML() + `<input type="file" id="receipt-file" accept="image/*,application/pdf,.pdf" multiple hidden>`;
  const first = $app.querySelector(".sheet input.amount:not(#wb-price), #wn-name, #coin-q, #bl-amount:not([data-edit]), #bz-amt:not([data-edit])"); if (first) first.focus();
  $app.querySelectorAll("textarea.wgrow").forEach((x) => { x.style.height = "auto"; x.style.height = x.scrollHeight + "px"; });
  syncBack();
  syncBotChart();
  if (S.screen === "studydoc") mathify();
  if (S.screen !== "auth") try { sessionStorage.setItem("lukaapp-where", JSON.stringify({ screen: S.screen, fitTab: S.fitTab, fin: S.fin })); } catch (e) {}
}

/* refresh keeps you on the same section (LL 2026-12-15). sessionStorage survives a reload but not closing the app,
   so opening the app fresh still starts on Home. Detail screens fall back to their section (their selection isn't kept). */
const PARENT = { worklead: "work", coin: "charts", botcoin: "bot", studyexam: "study", studydoc: "study", fuses: "car", job: "car", hood: "car", scan: "home", review: "home", jarrec: "expenses", food: "fitness", auth: "home" };
function restoreScreen() {
  if (workOnly()) return;
  let w; try { w = JSON.parse(sessionStorage.getItem("lukaapp-where")); } catch (e) {}
  if (!w?.screen || w.screen === "home") return;
  S.screen = PARENT[w.screen] || w.screen;
  if (w.fitTab) S.fitTab = w.fitTab;
  if (w.fin) S.fin = w.fin;
  if (S.screen === "calendar") S.cal = calMonth(today());
}
// the same loading the menu buttons do when a section is opened
function screenOpened() {
  if (S.screen === "charts") loadMarkets();
  if (S.screen === "inbox") openInbox();
  if (S.screen === "work") loadWork().then(() => { if (S.screen === "work") render(); });
  if (S.screen === "study") loadStudy();
  if (S.screen === "news") loadNews();
  if (S.screen === "ai") loadAi();
  if (S.screen === "bot") loadBotMarkets();
}

/* phone back button: closes an open sheet, otherwise goes back to Home (instead of leaving the app) */
let skipPop = false;
function syncBack() {
  const want = !!S.sheet || !["home", "auth", ...(workOnly() ? ["work"] : [])].includes(S.screen);
  const have = !!history.state?.luka;
  if (want && !have) history.pushState({ luka: 1 }, "");
  else if (!want && have) { skipPop = true; history.back(); }
}
window.addEventListener("popstate", () => {
  if (skipPop) { skipPop = false; return; }
  if (S.run || S.cam) { history.pushState({ luka: 1 }, ""); return; } // timer / camera: use their Stop button
  if (S.sheet) S.sheet = null;
  else { if (S.screen === "review") S.review = null; S.screen = ["fuses", "job", "hood"].includes(S.screen) ? "car" : S.screen === "coin" ? "charts" : ["botcoin", "charts"].includes(S.screen) ? "bot" : ["wish", "jarrec"].includes(S.screen) ? "expenses" : S.screen === "worklead" ? "work" : "home"; }
  if (S.screen === "bot") { loadBot().then(() => { if (S.screen === "bot" && !S.sheet) render(); }); loadBotMarkets(); }
  render();
});

const parseAmount = (v) => Number(String(v).replace(/\s|€/g, "").replace(",", "."));

/* ---------- events ---------- */
document.addEventListener("click", async (ev) => {
  const tg = ev.target.closest("[data-go],[data-act],[data-period],[data-fin],[data-expand],[data-exp],[data-inc],[data-cat],[data-items],[data-mon],[data-day],[data-ev],[data-wo],[data-part],[data-carlog],[data-wish],[data-wlead],[data-fuse],[data-fbox],[data-cmode],[data-job],[data-hood],[data-coin],[data-carpick],[data-botcoin],[data-botline],[data-botzone],[data-sexam],[data-sdoc],[data-ntopic],[data-nmore],[data-nv]"); if (!tg) return;
  try {
    if (tg.dataset.go === "car") await ensureCar();
    if (tg.dataset.go) { S.screen = tg.dataset.go; S.sheet = null; if (S.screen === "fitness") S.planDay = null; if (S.screen === "foodmonth") setTimeout(() => document.querySelector(".list .line.now")?.scrollIntoView({ block: "center" }), 0); if (S.screen === "calendar") S.cal = calMonth(today()); window.scrollTo(0, 0); render(); if (S.screen === "charts") loadMarkets(); if (S.screen === "inbox") openInbox(); if (S.screen === "work") loadWork().then(() => { if (S.screen === "work") render(); }); if (S.screen === "study") loadStudy(); if (S.screen === "news") loadNews(); if (S.screen === "ai") loadAi(); if (S.screen === "bot" || S.screen === "botcoin") { loadBot().then(() => { if (["bot", "botcoin"].includes(S.screen) && !S.sheet) render(); }); loadBotMarkets(); } return; }
    if (tg.dataset.botcoin) { if (S.bot.sel !== tg.dataset.botcoin) S.bot.range = null; S.bot.sel = tg.dataset.botcoin; S.bot.confirm = false; S.screen = "botcoin"; window.scrollTo(0, 0); render(); return loadBotHistory(); }
    if (tg.dataset.ntopic) { S.news.topic = tg.dataset.ntopic; return render(); }
    if (tg.dataset.nmore) { S.news.open[tg.dataset.nmore] = true; return render(); }
    if (tg.dataset.nv) {
      const [id, v] = tg.dataset.nv.split("|"), x = (S.news.items || []).find((n) => n.id === id);
      if (!x) return;
      const nv = x.verdict === v ? null : v, old = x.verdict; x.verdict = nv; render();
      try { await store.setNewsVerdict(id, nv); } catch (e) { console.error("news verdict", e); x.verdict = old; render(); toast(t("Could not save. Try again.")); }
      return;
    }
    if (tg.dataset.sexam) { S.study.exam = tg.dataset.sexam; S.screen = "studyexam"; window.scrollTo(0, 0); return render(); }
    if (tg.dataset.sdoc) return openStudyDoc(tg.dataset.sdoc);
    if (tg.dataset.botline) { S.sheet = { type: "botline", id: tg.dataset.botline }; return render(); }
    if (tg.dataset.botzone) { S.sheet = { type: "botzone", id: tg.dataset.botzone }; return render(); }
    if (tg.dataset.coin) { S.chart.sel = tg.dataset.coin; S.chart.confirm = false; S.screen = "coin"; window.scrollTo(0, 0); render(); return loadHistory(); }
    if (tg.dataset.period) { S.period = tg.dataset.period; return render(); }
    if (tg.dataset.fin) { S.fin = tg.dataset.fin; if (S.fin === "jar") refreshJar(); return render(); }
    if (tg.dataset.mon) { const d = new Date(S.cal.y, S.cal.m + +tg.dataset.mon, 1); S.cal = calMonth(iso(d).slice(0, 7) === today().slice(0, 7) ? today() : iso(d)); return render(); }
    if (tg.dataset.day) { S.cal.sel = tg.dataset.day; return render(); }
    if (tg.dataset.ev) { S.sheet = { type: "ev", id: tg.dataset.ev }; return render(); }
    if (tg.dataset.part) { S.carPart = tg.dataset.part; return render(); }
    if (tg.dataset.carpick) { pickCar(tg.dataset.carpick); return render(); }
    if (tg.dataset.cmode) { S.carMode = tg.dataset.cmode; return render(); }
    if (tg.dataset.job) { S.job = tg.dataset.job; S.jobOpen = false; S.screen = "job"; window.scrollTo(0, 0); return render(); }
    if (tg.dataset.hood) { const n = +tg.dataset.hood; S.hoodSel = S.hoodSel === n ? null : n; render(); if (tg.closest(".flist")) document.querySelector(".fscroll")?.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (tg.dataset.fbox) { S.fuseBox = tg.dataset.fbox; S.fuseSel = null; return render(); }
    if (tg.dataset.fuse) {
      const n = +tg.dataset.fuse, fromList = !!tg.closest("#fuse-list");
      S.fuseSel = S.fuseSel === n && !fromList ? null : n; render();
      if (fromList) document.getElementById("fstage")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (tg.dataset.wlead) { S.workId = tg.dataset.wlead; S.workSold = null; S.workNo = null; S.screen = "worklead"; window.scrollTo(0, 0); return render(); }
    if (tg.dataset.wish) { S.sheet = { type: "wish", id: tg.dataset.wish }; return render(); }
    if (tg.dataset.idea) { S.sheet = { type: "idea", id: tg.dataset.idea }; return render(); }
    if (tg.dataset.carlog) { S.sheet = { type: "carlog", id: tg.dataset.carlog }; return render(); }
    if (tg.dataset.wo) { S.sheet = { type: "wo", id: tg.dataset.wo }; return render(); }
    if (tg.dataset.inc) { S.sheet = { type: "inc", id: tg.dataset.inc }; return render(); }
    if (tg.dataset.expand) { S.expandCat = S.expandCat === tg.dataset.expand ? null : tg.dataset.expand; return render(); }
    if (tg.dataset.items) { S.sheet = { type: "items", id: tg.dataset.items, only: !!tg.dataset.only }; return render(); }
    if (tg.dataset.exp) { S.sheet = { type: "exp", id: tg.dataset.exp }; return render(); }
    if (tg.dataset.cat) { S.sheet = { type: "cat", id: tg.dataset.cat }; return render(); }
    const a = tg.dataset.act;
    if (a === "close") { S.sheet = null; return render(); }
    if (a === "quick") { // the add button only offers things for the screen you're on
      if (S.screen === "car") S.sheet = { type: "carlognew" };
      else if (S.screen === "wish") S.sheet = { type: "wishnew" };
      else if (S.screen === "ideas") S.sheet = { type: "ideanew" };
      else if (S.screen === "charts") S.sheet = { type: "coinadd", q: "" };
      else if (S.screen === "bot") S.sheet = { type: "botadd", q: "" };
      else if (S.screen === "calendar") S.sheet = { type: "ev", date: S.cal?.sel || today() };
      else if (S.screen === "expenses" && S.fin === "jar" && S.jar) S.sheet = { type: "jardep" };
      else S.sheet = { type: "quick", only: ["expenses", "categories"].includes(S.screen) ? "fin" : null };
      return render();
    }
    if (a === "crange") { S.chart.range = tg.dataset.r; render(); return loadHistory(); }
    if (a === "addcoin") {
      const id = tg.dataset.id; if (coinIds().includes(id)) return;
      const name = S.sheet?.res?.find((c) => c.id === id)?.name || id;
      if (!(await saveCoins([...coinIds(), id]))) return;
      S.sheet = null; render(); toast(t("Added {0}", name)); return loadMarkets(true);
    }
    if (a === "botaddcoin") {
      const id = tg.dataset.id; if (S.bot.coins.some((b) => b.coin_id === id)) return;
      const c = S.sheet?.res?.find((x) => x.id === id) || { name: id, symbol: "" };
      const row = await store.addBotCoin({ coin_id: id, name: c.name, symbol: c.symbol || null });
      S.bot.coins.push(row); S.sheet = null; S.bot.sel = row.id; S.screen = "botcoin"; render(); toast(t("Added {0}", c.name));
      loadBotMarkets(true); return loadBotHistory();
    }
    if (a === "botstarter") {
      tg.disabled = true;
      for (const s of STARTER) {
        if (S.bot.coins.some((b) => b.coin_id === s.coin_id)) continue;
        const row = await store.addBotCoin({ coin_id: s.coin_id, name: s.name, symbol: s.symbol }); S.bot.coins.push(row);
        for (const [price, amount] of s.lines) S.bot.lines.push(await store.addBotLine({ bot_coin_id: row.id, price, amount }));
        for (const [lo, hi, amount] of s.zones) (S.bot.zones ||= []).push(await store.addBotZone({ bot_coin_id: row.id, lo, hi, amount }));
      }
      render(); toast(t("Rules added")); return loadBotMarkets(true);
    }
    if (a === "botlivemode") {
      const mode = tg.dataset.mode;
      if (mode === "off" && !S.bot.liveConfirm) { S.bot.liveConfirm = true; return render(); }
      S.bot.liveConfirm = false; tg.disabled = true;
      try { await store.setBotLiveMode(mode); S.bot.live.mode = mode; toast(mode === "off" ? t("Bot turned off") : t("Dry run on")); render(); await store.runBotLive(); }
      catch (e) { console.error("bot live mode", e); toast(t("Could not change it. Try again.")); }
      await loadBot(); if (S.screen === "bot" && !S.sheet) render(); return;
    }
    if (a === "botlinenew") { S.sheet = { type: "botline" }; return render(); }
    if (a === "botzonenew") { S.sheet = { type: "botzone" }; return render(); }
    if (a === "botpickline") { S.sheet = { type: "botline", price: S.sheet.price }; return render(); }
    if (a === "botpickzone") { S.sheet = { type: "botzone", price: S.sheet.price }; return render(); }
    if (a === "botdelzone") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; tg.textContent = t("Tap again to delete"); return; } // no re-render: the sheet stays where it is
      await store.deleteBotZone(tg.dataset.id); S.bot.zones = (S.bot.zones || []).filter((x) => x.id !== tg.dataset.id); S.sheet = null; toast(t("DCA zone deleted")); return render();
    }
    if (a === "botdelline") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; tg.textContent = t("Tap again to delete"); return; } // no re-render: the sheet stays where it is
      await store.deleteBotLine(tg.dataset.id); S.bot.lines = S.bot.lines.filter((x) => x.id !== tg.dataset.id); S.sheet = null; toast(t("Limit buy deleted")); return render();
    }
    if (a === "botdelcoin") {
      if (!S.bot.confirm) { S.bot.confirm = true; return render(); }
      const id = S.bot.sel; await store.deleteBotCoin(id);
      S.bot.coins = S.bot.coins.filter((x) => x.id !== id); S.bot.lines = S.bot.lines.filter((x) => x.bot_coin_id !== id); S.bot.zones = (S.bot.zones || []).filter((x) => x.bot_coin_id !== id);
      S.bot.confirm = false; S.screen = "bot"; toast(t("Removed")); return render();
    }
    if (a === "sdocpdf") {
      // Print only the document; in the print dialog "Save as PDF" makes the file (LL, 7 Dec 2026)
      const was = document.title; document.title = S.study.doc?.title || was;
      document.body.classList.add("printing-sdoc"); window.print();
      setTimeout(() => { document.body.classList.remove("printing-sdoc"); document.title = was; }, 500);
      return;
    }
    if (a === "delcoin") {
      if (!S.chart.confirm) { S.chart.confirm = true; return render(); }
      if (!(await saveCoins(coinIds().filter((x) => x !== S.chart.sel)))) return;
      S.chart.confirm = false; S.screen = "charts"; render(); toast(t("Removed")); return loadMarkets(true);
    }
    if (a === "rvcancel") { const back = S.review?.lidl; S.review = null; S.screen = back ? "expenses" : "home"; return render(); }
    if (a === "rvdel") { S.review.items.splice(+tg.dataset.i, 1); if (!S.review.items.length) { S.review = null; S.screen = "home"; } return render(); }
    if (a === "lidlcheck") return lidlCheck();
    if (a === "lidlopen") { openLidl(tg.dataset.id); return render(); }
    if (a === "rvwho") { S.review.who = tg.dataset.w; return render(); }
    if (a === "lidlskip") {
      if (!S.review.skip) { S.review.skip = true; return render(); }
      const lr = S.lidl.find((x) => x.id === S.review.lidl); await store.decideLidl(lr.id, { status: "skip" }); lr.status = "skip";
      S.review = null; S.screen = "expenses"; S.fin = "jar"; toast(t("Skipped")); return render();
    }
    if (a === "rvsave") { tg.disabled = true; await saveReview(); return render(); }
    if (a === "jardep") { S.sheet = { type: "jardep" }; return render(); }
    if (a === "jarrec") { openJarRec(tg.dataset.id); return render(); }
    if (a === "jarrecback") { S.jarrev = null; S.screen = "expenses"; S.fin = "jar"; return render(); }
    if (a === "jarall") { const v = S.jarrev; v.part = tg.dataset.w === "part"; if (!v.part) v.who = v.who.map(() => tg.dataset.w); return quietRender(); }
    if (a === "jarwho") { S.jarrev.who[+tg.dataset.i] = tg.dataset.w; return quietRender(); }
    if (a === "jarsave") { tg.disabled = true; await saveJarRec(false); return render(); }
    if (a === "jarreject") { if (!S.jarrev.confirm) { S.jarrev.confirm = true; return quietRender(); } tg.disabled = true; await saveJarRec(true); return render(); }
    if (a === "newexp") { S.sheet = { type: "newexp", last: S.lastCat }; return render(); }
    if (a === "newev") { S.sheet = { type: "ev", date: tg.dataset.date || today() }; return render(); }
    if (a === "newinc") { S.sheet = { type: "newinc" }; return render(); }
    if (a === "profile") { S.sheet = { type: "profile" }; return render(); }
    if (a === "soon") return toast(t("Coming in a later step"));
    if (a === "lang") { await changeLang(tg.dataset.l); return render(); }
    if (a === "authforgot") { S.authMode = "forgot"; return render(); }
    if (a === "authback") { S.authMode = "in"; return render(); }
    if (a === "authswap") { S.authMode = S.authMode === "up" ? "in" : "up"; return render(); }
    if (a === "signout") { clearSnap(); await store.signOut(); S.sheet = null; S.screen = "auth"; return render(); }
    if (a === "delexp") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteExpense(tg.dataset.id); S.exps = S.exps.filter((e) => e.id !== tg.dataset.id); S.jarDeps = S.jarDeps.filter((d) => d.expense_id !== tg.dataset.id); S.sheet = null; toast(t("Expense deleted")); return render();
    }
    if (a === "caredit") { if (tg.dataset.k) S.carPart = tg.dataset.k; S.sheet = { type: "caredit" }; return render(); }
    if (a === "caradd") { S.sheet = { type: "caradd" }; return render(); }
    if (a === "carname") { S.sheet = { type: "carname" }; return render(); }
    if (a === "carlognew") { if (tg.dataset.k) S.carPart = tg.dataset.k; S.sheet = { type: "carlognew" }; return render(); }
    if (a === "jobmore") { S.jobOpen = !S.jobOpen; return render(); }
    if (a === "jobdone") { S.sheet = { type: "jobdone" }; return render(); }
    if (a === "guideedit") { const g = jobGuide(curJob()) || {}; S.sheet = { type: "guideedit", tools: (g.tools || []).join(", "), steps: (g.steps || []).map((x) => ({ text: x.text || "", photo: x.photo || null })) }; if (!S.sheet.steps.length) S.sheet.steps.push({ text: "", photo: null }); return render(); }
    if (a === "gstepadd") { S.sheet.steps.push({ text: "", photo: null }); render(); document.querySelector(`[data-gs="${S.sheet.steps.length - 1}"]`)?.focus(); return; }
    if (a === "gstepdel") { S.sheet.steps.splice(+tg.dataset.i, 1); return render(); }
    if (a === "gphotodel") { S.sheet.steps[+tg.dataset.i].photo = null; return render(); }
    if (a === "delcarlog") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteCarLog(tg.dataset.id); S.carLogs = S.carLogs.filter((l) => l.id !== tg.dataset.id); S.sheet = null; toast(t("Entry deleted")); return render();
    }
    if (a === "mailcopy") {
      const m = (S.mail || []).find((x) => x.id === tg.dataset.id); if (!m) return;
      try { await navigator.clipboard.writeText(m.reply_draft); toast(t("Reply copied")); } catch (e) { toast(t("Could not copy")); }
      return;
    }
    if (a === "whavecopy") { try { await navigator.clipboard.writeText(tg.dataset.v || ""); toast(t("Copied")); } catch (e) { toast(t("Could not copy")); } return; }
    // open the lead in its own window on the computer (phones just open a new tab)
    // Android: open in the real Chrome app (its own window), not the in-app tab that covers Lukaverse, so both can be side by side
    if (a === "wleadopen") { ev.preventDefault(); const href = tg.getAttribute("href");
      if (/Android/i.test(navigator.userAgent)) { location.href = "intent://" + href.replace(/^https?:\/\//, "") + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(href) + ";end"; return; }
      const w = window.open(href, "_blank", "popup,width=1200,height=900"); if (!w) window.open(href, "_blank"); return; }
    if (a === "wmic" || a === "wcopy") {
      const l = (S.work || []).find((x) => x.id === S.workId), label = tg.dataset.label; if (!l) return;
      if (a === "wcopy") { try { await navigator.clipboard.writeText((l.filled || {})[label] || ""); toast(t("Copied")); } catch (e) { toast(t("Could not copy")); } return; }
      if (S.workMic) { S.workMicStop?.(); return; }
      const box = () => document.querySelector(`[data-wfill="${CSS.escape(label)}"]`);
      S.workMic = label; render();
      S.workMicStop = listen("sl", (text) => { const b = box(); if (b) b.value = text; }, async (text) => {
        S.workMic = null; S.workMicStop = null;
        text = text.trim();
        if (text) {
          text = tidyDictation(label, text);
          l.filled = { ...(l.filled || {}), [label]: text };
          await saveWorkFill(l);
        }
        if (S.screen === "worklead") render();
      }, (err) => { if (err !== "no-speech" && err !== "aborted") toast(t("Microphone: {0}", err)); });
      return;
    }
    if (a === "worksale") {
      const loc = wsecGet(tg.dataset.id), sh = S.sheet = { type: "worksale", id: tg.dataset.id, tax: loc.tax || undefined, doc: loc.doc || undefined }; render(); workPreverba(sh);
      // tax / ID number from the lead or dnevnik: the server reads them for this phone only, nothing is saved
      try { const x = await store.salesSite({ action: "secrets", row_id: sh.id }); if (S.sheet === sh && x && !x.error) { keepWorkSaleForm(sh); sh.found = x; sh.tax ||= x.tax || undefined; sh.doc ||= x.doc || undefined; render(); } }
      catch (e) { console.error("work secrets", e); }
      return;
    }
    if (a === "wportadd" || a === "wportdel") {
      const sh = S.sheet; if (sh?.type !== "worksale") return; keepWorkSaleForm(sh);
      const g = sh.form, n = portCount(g), cols = ["num", "op", "rec"];
      if (a === "wportadd") { g[`n${n}_num`] = ""; g[`n${n}_op`] = g[`n${n - 1}_op`] === "new" ? "" : g[`n${n - 1}_op`] || ""; g[`n${n}_rec`] = g[`n${n - 1}_rec`] || ""; }
      else { for (let k = +tg.dataset.k; k < n - 1; k++) for (const c of cols) g[`n${k}_${c}`] = g[`n${k + 1}_${c}`]; for (const c of cols) delete g[`n${n - 1}_${c}`]; }
      return render();
    }
    if (a === "wpick") { const sh = S.sheet; if (sh?.type === "worksale") { keepWorkSaleForm(sh); sh[tg.dataset.k] = tg.dataset.v; render(); } return; }
    if (a === "workprep") {
      const l = (S.work || []).find((x) => x.id === tg.dataset.id); if (!l) return;
      // Claude can only be woken by a message in its chat: copy the request and open that chat, LL pastes and sends
      try { navigator.clipboard.writeText(t("Prepare sale: {0}", l.name)).catch(() => {}); } catch (e) {}
      window.open(CLAUDE_CHAT, "_blank");
      toast(t("Copied. Paste it in the Claude chat and send."));
      try { await store.setWorkFill(l.id, workPublicFill(l.filled)); l.prep_at = await store.prepWork(l.id); } catch (e) { console.error("work prep", e); toast(t("Not saved")); }
      return render();
    }
    // "In progress" asks for the new call time; saving it moves the call (and its reminder) in the app
    if (a === "workbusy") { S.workMove = S.workMove === tg.dataset.id ? null : tg.dataset.id; return render(); }
    if (a === "workmovecancel") { S.workMove = null; return render(); }
    if (a === "workmove") {
      const l = (S.work || []).find((x) => x.id === tg.dataset.id), v = document.getElementById("wmove-at")?.value; if (!l) return;
      if (!v) return toast(t("Pick a day and time"));
      const at = new Date(v).toISOString();
      try { await store.moveWork(l.id, at); l.status = "busy"; l.call_at = at; S.workMove = null; S.work.sort((x, y) => (x.call_at || "").localeCompare(y.call_at || "")); toast(t("Call moved to {0}", workWhen(at))); }
      catch (e) { console.error("work move", e); toast(t("Not saved")); }
      return render();
    }
    if (a === "workbusy" || a === "worksold" || a === "workno") {
      const id = tg.dataset.id, l = (S.work || []).find((x) => x.id === id); if (!l) return;
      if (a === "worksold" && S.workSold !== id) { S.workSold = id; S.workNo = null; return render(); }
      if (a === "workno" && S.workNo !== id) { S.workNo = id; S.workSold = null; return render(); }
      // "Not interested": the row is hidden here; at the next check Claude writes "Ne želi" into the lead's activity log
      const status = a === "worksold" ? "sold" : a === "workno" ? "declined" : "busy";
      try {
        await store.setWorkStatus(id, status); S.workSold = null; S.workNo = null;
        if (status === "sold" || status === "declined") { S.work = S.work.filter((x) => x.id !== id); S.screen = "work"; toast(status === "sold" ? t("Sold") : t("Removed. Writing “Ne želi” into the lead…")); }
        if (status === "declined") store.salesSite({ action: "declined", row_id: id }).then((r) => toast(r?.ok ? t("“Ne želi” is in the lead.") : t("Couldn't write it into the lead. Claude will do it at the next check.")))
          .catch(() => toast(t("Couldn't write it into the lead. Claude will do it at the next check.")));
        else { l.status = "busy"; toast(t("In progress")); }
      } catch (e) { console.error("work status", e); toast(t("Not saved")); }
      return render();
    }
    if (a === "maildel") {
      const id = tg.dataset.id;
      if (S.mailDel !== id) { S.mailDel = id; return render(); }
      S.mailDel = null;
      try { await store.deleteMail(id); S.mail = S.mail.filter((x) => x.id !== id); toast(t("Removed from Inbox")); } catch (e) { console.error("mail del", e); toast(t("Could not remove")); }
      return render();
    }
    if (a === "wishbought") {
      const w = S.wishes.find((x) => x.id === tg.dataset.id); if (!w) return;
      S.sheet = { type: "wishbought", id: w.id }; return render();
    }
    if (a === "wishnoexp") { // crossed off without adding to expenses
      const id = S.sheet.id; await store.deleteWish(id); S.wishes = S.wishes.filter((x) => x.id !== id); S.sheet = null; toast(t("Crossed off")); return render();
    }
    if (a === "aikind") { S.ai.kind = tg.dataset.k; return render(); }
    if (a === "aimore") { S.ai.open[tg.dataset.id] = true; return render(); }
    if (a === "aicopy") { try { await navigator.clipboard.writeText((S.ai.items || []).find((n) => n.id === tg.dataset.id)?.data?.copy || ""); toast(t("Copied")); } catch (e) { toast(t("Could not copy")); } return; }
    if (a === "aisave" || a === "airemove") {
      const x = (S.ai.items || []).find((n) => n.id === tg.dataset.id); if (!x) return;
      const f = a === "aisave" ? { saved: !x.saved } : { removed: true, saved: false }, old = { saved: x.saved, removed: x.removed };
      Object.assign(x, f); render();
      try { await store.updateAi(x.id, f); toast(t(a === "airemove" ? "Removed" : f.saved ? "Saved" : "Unsaved")); } catch (e) { console.error("ai save", e); Object.assign(x, old); render(); toast(t("Could not save. Try again.")); }
      return;
    }
    if (a === "nscat") { S.news.scat = tg.dataset.k; return render(); }
    if (a === "nsave") { S.sheet = { type: "newssave", id: tg.dataset.id }; return render(); }
    if (a === "nsavecat" || a === "nunsave") {
      const x = (S.news.items || []).find((n) => n.id === S.sheet.id); if (!x) return;
      const f = a === "nunsave" ? { saved_cat: null, verdict: null } : { saved_cat: tg.dataset.ncat, verdict: "want" };
      const old = { saved_cat: x.saved_cat, verdict: x.verdict }; Object.assign(x, f); S.sheet = null; render();
      try { await store.updateNews(x.id, f); toast(a === "nunsave" ? t("Unsaved") : t("Saved to {0}", t(f.saved_cat))); } catch (e) { console.error("news save", e); Object.assign(x, old); render(); toast(t("Could not save. Try again.")); }
      return;
    }
    if (a === "nremove") {
      const x = (S.news.items || []).find((n) => n.id === tg.dataset.id); if (!x) return;
      const f = { removed: true, verdict: x.verdict === "want" ? x.verdict : "topic", saved_cat: null }, old = { removed: x.removed, verdict: x.verdict, saved_cat: x.saved_cat };
      Object.assign(x, f); render();
      try { await store.updateNews(x.id, f); toast(t("Removed")); } catch (e) { console.error("news remove", e); Object.assign(x, old); render(); toast(t("Could not save. Try again.")); }
      return;
    }
    if (a === "lastidea") { const x = S.ideas[0]; if (!x) return; S.screen = "ideas"; S.bd = bdSec(x); S.sheet = { type: "idea", id: x.id }; window.scrollTo(0, 0); return render(); }
    if (a === "bdtab") { S.bd = tg.dataset.k === "ai" ? "ai" : "note"; return render(); }
    if (a === "delidea") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteIdea(tg.dataset.id); S.ideas = S.ideas.filter((x) => x.id !== tg.dataset.id); S.sheet = null; toast(t("Idea deleted")); return render();
    }
    if (a === "delwish") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteWish(tg.dataset.id); S.wishes = S.wishes.filter((x) => x.id !== tg.dataset.id); S.sheet = null; toast(t("Removed")); return render();
    }
    if (a === "todotick") {
      const td = S.todos.find((x) => x.id === tg.dataset.id); td.done = tg.checked; await store.updateTodo(td.id, { done: td.done }); return render();
    }
    if (a === "tododel") { await store.deleteTodo(tg.dataset.id); S.todos = S.todos.filter((x) => x.id !== tg.dataset.id); toast(t("To-do deleted")); return render(); }
    if (a === "preset") {
      const [l, hi, r] = tg.dataset.p.split(",").map(Number);
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
      set("h-low", l); set("h-high", hi); set("h-rounds", r);
      document.querySelectorAll('[data-act="preset"]').forEach((b) => b.setAttribute("aria-pressed", b === tg));
      document.getElementById("h-low").dispatchEvent(new Event("input", { bubbles: true })); return;
    }
    if (a === "reps") { startCam(tg.dataset.ex); return; }
    if (a === "planeat") {
      const i = +tg.dataset.i, id = tg.dataset.id, m = MEALS[id], parts = mealParts(i, id), x = mealTotals(parts); tg.disabled = true;
      try { S.food.push(await store.addFood({ eaten_on: planDate(), name: t(m.name), meal: "plan:" + i + ":" + id, kcal: x.kcal, protein: x.protein, items: parts })); toast(t("Added {0} kcal", x.kcal)); }
      catch (e) { console.error(e); toast(t("Couldn't save")); }
      return render();
    }
    if (a === "planundo") { await store.deleteFood(tg.dataset.id); S.food = S.food.filter((r) => r.id !== tg.dataset.id); return render(); }
    if (a === "topen") { S.trOpen = S.trOpen === tg.dataset.k ? null : tg.dataset.k; return render(); }
    if (a === "sprintgo") { startRun({ kind: "hiit", warmup: SPRINT.warmup, low: SPRINT.low, high: SPRINT.high, rounds: SPRINT.rounds }); return; }
    if (a === "strask") { S.sheet = { type: "strask", k: tg.dataset.k }; return render(); }
    if (a === "strdone") {
      tg.disabled = true; S.sheet = null;
      try { S.wos.unshift(await store.addWorkout({ done_on: today(), kind: "strength", exercise: tg.dataset.k, reps: +tg.dataset.all, total_s: 0 })); toast(+tg.dataset.all ? t("Saved: +1 rep next time") : t("Saved: same reps next time")); }
      catch (e) { console.error(e); toast(t("Couldn't save the workout")); }
      return render();
    }
    if (a === "fittab") { S.fitTab = tg.dataset.t; return render(); }
    if (a === "needlist") { S.sheet = { type: "needlist" }; return render(); }
    if (a === "mopen") { const i = +tg.dataset.i; S.mealOpen = S.mealOpen === i ? null : i; return render(); }
    if (a === "mchange") { S.sheet = { type: "mchange", i: +tg.dataset.i }; return render(); }
    if (a === "mpick") {
      let all = {}; try { all = JSON.parse(localStorage.getItem("lukaapp-plan-choice") || "{}"); } catch (e) {}
      const d = planDate(), c = {}; pickMeal(todayMeals(), +tg.dataset.i, tg.dataset.id).forEach((id, j) => { if (j) c[j] = id; });
      all = Object.fromEntries(Object.entries(all).filter(([k]) => k >= iso(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)))); all[d] = c;
      try { localStorage.setItem("lukaapp-plan-choice", JSON.stringify(all)); } catch (e) {}
      S.sheet = null; return render();
    }
    if (a === "partymenu") { S.sheet = { type: "partymenu" }; return render(); }
    if (a === "party") {
      const x = PARTY.find((y) => y.id === tg.dataset.id); tg.disabled = true;
      try { S.food.push(await store.addFood({ eaten_on: planDate(), name: "🎉 " + t(x.name), meal: "party:" + x.id, kcal: x.kcal, protein: x.p, items: [{ text: t("Estimate for the whole party") }] })); toast(t("Added {0} kcal", x.kcal)); }
      catch (e) { console.error(e); toast(t("Couldn't save")); }
      S.sheet = null; return render();
    }
    if (a === "quickfood") {
      const id = tg.dataset.id, f = id === "bar" ? QUICK_BAR : (() => { const m = S.myFoods.find((x) => x.id === id); return m && { name: m.name, g: Number(m.default_g) || 100, kcal100: Number(m.kcal100), p100: Number(m.protein100) }; })();
      if (!f) return;
      const kcal = Math.round((f.g * f.kcal100) / 100), protein = Math.round((f.g * f.p100) / 10) / 10;
      try { S.food.push(await store.addFood({ eaten_on: planDate(), name: t(f.name), meal: "quick", kcal, protein, items: [{ text: f.g + " g" }] })); toast(t("Added {0} kcal", kcal)); } catch (e) { console.error(e); toast(t("Couldn't save")); }
      S.sheet = null; return render();
    }
    if (a === "myfooddel") { await store.deleteMyFood(tg.dataset.id); S.myFoods = S.myFoods.filter((x) => x.id !== tg.dataset.id); return render(); }
    if (a === "addx") {
      if (tg.dataset.id) { await store.deleteFood(tg.dataset.id); S.food = S.food.filter((r) => r.id !== tg.dataset.id); return render(); }
      const k = tg.dataset.k, ad = ADDS[k], x = mealTotals([ad.part]); tg.disabled = true;
      // meal already ticked with full fries: log only the difference, so the day still matches "less fries"
      const done = k === "cream" && planRow(tg.dataset.i);
      if (done) { const id = done.meal.split(":")[2], full = mealTotals(MEALS[id].parts), cut = mealTotals(withCream(MEALS[id].parts)); x.kcal -= full.kcal - cut.kcal; x.protein = Math.round((x.protein - (full.protein - cut.protein)) * 10) / 10; }
      try { S.food.push(await store.addFood({ eaten_on: planDate(), name: "+ " + t(ad.name), meal: "add:" + k + ":" + tg.dataset.i, kcal: x.kcal, protein: x.protein, items: [ad.part] })); toast(t("Added {0} kcal", x.kcal)); }
      catch (e) { console.error(e); toast(t("Couldn't save")); }
      return render();
    }
    if (a === "creatine") {
      tg.disabled = true;
      try { S.food.push(await store.addFood({ eaten_on: planDate(), name: t("Creatine"), meal: "creatine", kcal: 0, protein: 0, items: [] })); } catch (e) { console.error(e); toast(t("Couldn't save")); }
      return render();
    }
    if (a === "skyrplus") {
      tg.disabled = true;
      try { S.food.push(await store.addFood({ eaten_on: planDate(), name: t("Skyr {0} g", 300) + " (" + t("extra") + ")", meal: "skyr+", kcal: 174, protein: 30, items: [{ f: "skyr", n: 300 }] })); toast(t("Added {0} kcal", 174)); } catch (e) { console.error(e); toast(t("Couldn't save")); }
      return render();
    }
    if (a === "skyreat") {
      const g = +tg.dataset.g; tg.disabled = true;
      try { S.food.push(await store.addFood({ eaten_on: planDate(), name: t("Skyr {0} g", g), meal: "plan:skyr:" + g, kcal: Math.round(g * 0.58), protein: g / 10, items: [{ f: "skyr", n: g }] })); toast(t("Added {0} kcal", Math.round(g * 0.58))); }
      catch (e) { console.error(e); toast(t("Couldn't save")); }
      return render();
    }
    if (a === "planday") { const d = tg.dataset.d; S.planDay = d === today() ? null : d; S.screen = "fitness"; S.fitTab = "plan"; S.mealOpen = null; window.scrollTo(0, 0); return render(); }
    if (a === "plantoday") { S.planDay = null; return render(); }
    if (a === "monthday") { S.monthOpen = S.monthOpen === tg.dataset.d ? null : tg.dataset.d; return render(); }
    if (a === "sweets") { S.sheet = { type: "sweets" }; return render(); }
    if (a === "foodrow") { S.sheet = { type: "foodrow", id: tg.dataset.id }; return render(); }
    if (a === "fooddel") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteFood(tg.dataset.id); S.food = S.food.filter((r) => r.id !== tg.dataset.id); S.sheet = null; toast(t("Deleted")); return render();
    }
    if (a === "need") { S.sheet = { type: "need", id: tg.dataset.id }; return render(); }
    if (a === "needopt") {
      const box = tg.closest(".need-opts"), on = tg.getAttribute("aria-pressed") !== "true";
      if (box.dataset.kind === "pick") box.querySelectorAll(".chip").forEach((b) => b.setAttribute("aria-pressed", "false"));
      tg.setAttribute("aria-pressed", String(on)); return;
    }
    if (a === "camcancel") { S.cam.session?.stop(); S.cam = null; return render(); }
    if (a === "camdone") {
      const ses = S.cam.session, kind = S.cam.kind; ses?.stop(); S.cam = null;
      if (ses && ses.reps > 0) {
        try { S.wos.unshift(await store.addWorkout({ done_on: today(), kind: "reps", exercise: kind, reps: ses.reps, total_s: Math.round(ses.secs) })); toast(t("Saved {0} reps", ses.reps)); }
        catch (e) { console.error(e); toast(t("Couldn't save")); }
      } else toast(t("No reps counted, nothing saved"));
      return render();
    }
    if (a === "warmonly") { startRun({ kind: "warmup", warmup: true, low: 0, high: 0, rounds: 0 }); return; }
    if (a === "runpause") { const tm = S.run.timer; if (tm.paused) await tm.resume(); else await tm.pause(); document.getElementById("r-pause").textContent = tm.paused ? t("Resume") : t("Pause"); tm.tick(); return; }
    if (a === "runskip") { S.run.timer.skip(); return; }
    if (a === "runfloat") { try { await openPip(); toast(t("Now open your music app")); } catch (e) { console.error(e); toast(t("Floating timer isn't available on this phone")); } return; }
    if (a === "runstop") {
      if (!S.run.confirm) {
        S.run.confirm = true; tg.textContent = t("Tap again to stop");
        setTimeout(() => { if (S.run) { S.run.confirm = false; const b = document.querySelector('[data-act="runstop"]'); if (b) b.textContent = t("‹ Stop"); } }, 3000);
        return;
      }
      S.run.timer.stop(); S.run = null; closePip(); toast(t("Stopped. Not saved.")); return render();
    }
    if (a === "delwo") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteWorkout(tg.dataset.id); S.wos = S.wos.filter((w) => w.id !== tg.dataset.id); S.sheet = null; toast(t("Workout deleted")); return render();
    }
    if (a === "reminders") { S.sheet = { type: "reminders" }; return render(); }
    if (a === "pushon") { tg.disabled = true; await turnOnPush(); return render(); }
    if (a === "testpush") {
      tg.disabled = true;
      try { const r = await store.testPush(); S.pushErr = r?.sent ? null : t("The test didn't go through{0}. Tap Turn on again.", r?.errs?.length ? " (" + r.errs.join(", ") + ")" : ""); if (r?.sent) toast(t("Test notification sent")); if (!r?.sent) S.push = "off"; }
      catch (e) { S.pushErr = t("Test failed: {0}", e.message || e); }
      return render();
    }
    if (a === "stoprec") {
      if (!S.sheet.stop) { S.sheet.stop = true; return render(); }
      await store.deleteRecurring(tg.dataset.id); S.recs = S.recs.filter((r) => r.id !== tg.dataset.id);
      S.exps.forEach((e) => { if (e.recurring_id === tg.dataset.id) e.recurring_id = null; });
      S.sheet = null; toast(t("Stopped repeating. Past expenses stay.")); return render();
    }
    if (a === "delinc") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteIncome(tg.dataset.id); S.incs = S.incs.filter((i) => i.id !== tg.dataset.id); S.sheet = null; toast(t("Income deleted")); return render();
    }
    if (a === "delev") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteEvent(tg.dataset.id); S.evs = S.evs.filter((e) => e.id !== tg.dataset.id); S.sheet = null; toast(t("Event deleted")); return render();
    }
    if (a === "delcat") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteCategory(tg.dataset.id); await load(); S.sheet = null; toast(t("Category deleted")); return render();
    }
  } catch (e) { console.error(e); toast(e.message || t("Something went wrong")); }
});

document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = ev.target, kind = f.dataset.form, data = Object.fromEntries(new FormData(f));
  const btn = f.querySelector("button"); if (btn) btn.disabled = true;
  try {
    // one press: the server enters the sale (with tax + ID numbers straight from here) and sends it by email; never twice
    if (kind === "worksale") {
      const sh = S.sheet, l = (S.work || []).find((x) => x.id === sh.id); if (!l) return;
      sh.form = { ...data }; delete sh.form.tax; delete sh.form.doc;
      sh.tax = data.tax; sh.doc = data.doc; sh.busy = true; sh.res = null; render();
      const ERR = { missing: t("Missing: {0}"), already_sent: t("This sale was already sent."), unknown_package: t("Package not found on the sales site: {0}"), unknown_mobile_package: t("Mobile package not found: {0}"), send_failed: t("Entered, but sending failed: {0}"), create_failed: t("The sales site refused the sale: {0}") };
      let r;
      try { const sale = workSaleFromForm(data); await store.setWorkSale(l.id, sale); l.sale = sale;
        r = await store.salesSite({ action: "submit", row_id: l.id, tax: (data.tax || "").trim(), doc: (data.doc || "").trim() }); }
      catch (e) { console.error("work sale", e); r = { error: String(e.message || e) }; }
      sh.busy = false;
      if (r?.ok) {
        const now = new Date().toISOString(); l.prepared_at = now; if (r.sent) l.sent_at = now;
        wsecClear(l.id);
        if (r.sent) { l.filled = workPublicFill(l.filled); sh.tax = sh.doc = ""; }
        sh.res = { ok: true, sent: !!r.sent, url: r.url, msg: r.sent ? t("Entered and sent by email.") : r.missing?.length ? t("Entered on the sales site, not sent. Still missing: {0}", r.missing.join(", ")) : t("Entered on the sales site. Sending by email is still switched off.") };
      } else {
        if (r?.url) l.prepared_at ||= new Date().toISOString();
        const e = r?.error || "?", d = r?.missing ? r.missing.join(", ") : (r?.detail || "");
        sh.res = { ok: false, url: r?.url, msg: ERR[e] ? ERR[e].replace("{0}", d) : t("Not done: {0}", `${e}${d ? " " + d : ""}`) };
      }
      return render();
    }
    if (kind === "sweets") {
      const num = (v) => { const x = parseFloat(String(v || "").replace(",", ".")); return isFinite(x) ? x : null; };
      const g = num(data.g), k = num(data.kcal), pr = num(data.p) || 0;
      if (!(g > 0) || k == null) { toast(t("Enter numbers, for example 250")); return; }
      const name = (data.name || "").trim() || t("Sweets");
      if (data.save === "on") { try { (S.myFoods ||= []).push(await store.addMyFood({ name, kcal100: k, protein100: pr, default_g: g })); } catch (e) { console.error(e); } }
      const row = await store.addFood({ eaten_on: planDate(), name, meal: "sweets", kcal: Math.round((g * k) / 100), protein: Math.round((g * pr) / 10) / 10, items: [{ text: t("{0} g · {1} kcal per 100 g", g, k) }] });
      S.food.push(row); S.sheet = null; toast(t("Added {0} kcal", Math.round(row.kcal))); return render();
    }
    if (kind === "need") {
      const n = S.needs.find((x) => x.id === S.sheet.id); if (!n) return;
      const num = (v) => { const x = parseFloat(String(v).replace(",", ".")); return isFinite(x) ? x : null; };
      let answer;
      if (n.kind === "label") { answer = { kcal: num(data.kcal), protein: num(data.protein) }; if (answer.kcal == null || answer.protein == null) { toast(t("Enter numbers, for example 250")); return; } }
      else if (n.kind === "number") { answer = { value: num(data.value) }; if (answer.value == null) { toast(t("Enter numbers, for example 250")); return; } }
      else if (n.kind === "text") { answer = { text: (data.text || "").trim() }; if (!answer.text) return; }
      else { answer = { choices: [...f.querySelectorAll('.chip[aria-pressed="true"]')].map((b) => b.dataset.v) }; if (!answer.choices.length) { toast(t("Tap at least one option")); return; } }
      const fields = { answer, note: data.note.trim() || null, done_at: new Date().toISOString() };
      await store.updateNeed(n.id, fields); Object.assign(n, fields);
      S.sheet = null; toast(t("Saved")); return render();
    }
    if (kind === "botline") {
      const price = parsePrice(data.price), amount = parsePrice(data.amount);
      if (!(price > 0)) { toast(t("Enter a price, for example 50371")); return; }
      if (!(amount > 0)) { toast(t("Amounts must be numbers, for example 100")); return; }
      const fields = { price, amount }, id = S.sheet.id;
      if (id) { await store.updateBotLine(id, fields); Object.assign(S.bot.lines.find((x) => x.id === id), fields); }
      else S.bot.lines.push(await store.addBotLine({ bot_coin_id: S.bot.sel, ...fields }));
      S.sheet = null; toast(t("Saved")); return render();
    }
    if (kind === "botzone") {
      const lo = data.lo.trim() ? parsePrice(data.lo) : null, hi = data.hi.trim() ? parsePrice(data.hi) : null, amount = parsePrice(data.amount);
      if ((lo != null && !(lo > 0)) || (hi != null && !(hi > 0))) { toast(t("Enter a price, for example 50371")); return; }
      if (lo != null && hi != null && !(hi > lo)) { toast(t("To must be higher than From")); return; }
      if (!(amount > 0)) { toast(t("Amounts must be numbers, for example 100")); return; }
      const fields = { lo, hi, amount }, id = S.sheet.id;
      if (id) { await store.updateBotZone(id, fields); Object.assign(S.bot.zones.find((x) => x.id === id), fields); }
      else (S.bot.zones ||= []).push(await store.addBotZone({ bot_coin_id: S.bot.sel, ...fields }));
      S.sheet = null; toast(t("Saved")); return render();
    }
    if (kind === "exp") {
      const amount = parseAmount(data.amount);
      if (!(amount > 0)) { toast(t("Enter an amount, for example 12,50")); return; }
      const note = data.note.trim() || null;
      if (data.repeat && data.repeat !== "none") {
        S.recs.push(await store.addRecurring({ amount, category_id: data.category, note, start_date: data.date, repeat: data.repeat }));
        await catchUpRecurring(); S.exps = await store.expenses(null, null);
        S.lastCat = data.category; S.sheet = null;
        const rep = t(REPEATS[data.repeat]).toLowerCase();
        toast(data.date > today() ? t("Repeats {0} from {1}", rep, fmtDate(data.date)) : t("Saved {0}, repeats {1}", eur(amount), rep));
        return render();
      }
      const row = await store.addExpense({ spent_on: data.date, shop: null, total: amount, note, source: "manual" },
        [{ name: catLabel(data.category), amount, category_id: data.category }]);
      row.items = [{ name: catLabel(data.category), amount, category_id: data.category }];
      S.exps.unshift(row); S.exps.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
      S.lastCat = data.category; S.sheet = null; toast(t("Saved {0}", eur(amount)));
    }
    if (kind === "jardep") {
      const amount = parseAmount(data.amount);
      if (!(amount > 0)) { toast(t("Enter an amount, for example 12,50")); return; }
      const food = foodTop(), items = [{ name: "Food jar", amount, category_id: food?.id || null }];
      const row = await store.addExpense({ spent_on: data.date, shop: null, total: amount, note: t("Food jar"), source: "manual" }, items);
      row.items = items; S.exps.unshift(row); S.exps.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
      S.jarDeps.unshift(await store.addJarDeposit({ jar_id: S.jar.id, amount, on_date: data.date, expense_id: row.id }));
      S.jarDeps.sort((a, b) => b.on_date.localeCompare(a.on_date)); S.sheet = null; toast(t("Put {0} in the jar", eur(amount)));
    }
    if (kind === "inc") {
      const amount = parseAmount(data.amount);
      if (!(amount > 0)) { toast(t("Enter an amount, for example 1200")); return; }
      const row = await store.addIncome({ received_on: data.date, amount, category_id: data.category || null, note: data.note.trim() || null });
      S.incs.unshift(row); S.incs.sort((a, b) => b.received_on.localeCompare(a.received_on));
      S.lastInc = data.category; S.sheet = null; toast(t("Saved income {0}", eur(amount)));
    }
    if (kind === "ev") {
      const ev = { title: data.title.trim(), on_date: data.date, at_time: data.time || null, repeat: data.repeat, remind_mins: readReminds(f) };
      if (!ev.title) { toast(t("Enter a title")); return; }
      if (S.sheet.id) { const row = await store.updateEvent(S.sheet.id, ev); S.evs = S.evs.map((e) => (e.id === S.sheet.id ? { ...e, ...ev, ...row } : e)); }
      else S.evs.push(await store.addEvent(ev));
      if (S.screen === "calendar") S.cal = calMonth(ev.on_date);
      S.sheet = null; toast(t("Event saved"));
    }
    if (kind === "newtop") { const n = parents().length; await store.addCategory({ name: data.name.trim(), parent_id: null, color: "#5b6670", sort_order: n }); S.cats = await store.categories(); }
    if (kind === "newsub") { const p = catById(S.sheet.id); await store.addCategory({ name: data.name.trim(), parent_id: p.id, color: p.color, sort_order: kids(p.id).length }); S.cats = await store.categories(); S.sheet = null; toast(t("Subcategory added")); }
    if (kind === "rename") { await store.renameCategory(S.sheet.id, data.name.trim()); S.cats = await store.categories(); S.sheet = null; toast(t("Renamed")); }
    if (kind === "caredit") {
      const c = car(), k = S.carPart, vals = {};
      partFields(CAR_PARTS[k]).forEach((f) => { const v = (data[f] || "").trim(); if (v) vals[f] = v; });
      const parts = { ...(c.parts || {}), [k]: vals }, fields = { parts };
      if (k === "body" && data.__name?.trim()) fields.name = data.__name.trim();
      await store.updateCar(c.id, fields); Object.assign(c, fields); S.sheet = null; toast(t("Saved"));
    }
    if (kind === "caradd") {
      const name = data.name.trim();
      if (name) { const c = await store.addCar({ name, parts: { guide: "generic" } }); S.cars.push(c); pickCar(c.id); }
      S.sheet = null; toast(t("Car added"));
    }
    if (kind === "carname") {
      const c = car(), name = data.name.trim();
      if (name) { await store.updateCar(c.id, { name }); c.name = name; }
      S.sheet = null; toast(t("Saved"));
    }
    if (kind === "guide") {
      const c = car(), j = curJob(), guides = { ...(c.parts?.guides || {}) };
      const tools = S.sheet.tools.split(",").map((x) => x.trim()).filter(Boolean);
      const steps = S.sheet.steps.map((x) => ({ text: x.text.trim(), ...(x.photo ? { photo: x.photo } : {}) })).filter((x) => x.text || x.photo);
      if (tools.length || steps.length) guides[j.id] = { tools, steps }; else delete guides[j.id];
      const parts = { ...(c.parts || {}), guides };
      await store.updateCar(c.id, { parts }); c.parts = parts; S.sheet = null; S.jobOpen = true; toast(t("Guide saved"));
    }
    if (kind === "jobdone") {
      const j = curJob(), km = data.km.trim() ? parseInt(data.km.replace(/\D/g, ""), 10) : null;
      S.carLogs.unshift(await store.addCarLog({ car_id: car().id, part: "job:" + j.id, done_on: data.date, km: Number.isFinite(km) ? km : null, note: data.note.trim() }));
      if (j.yearly) {
        const d = new Date(data.date + "T12:00:00"); d.setFullYear(d.getFullYear() + 1);
        const mins = S.profile?.default_remind_mins?.length ? S.profile.default_remind_mins : [8640, 4320, 1440];
        S.evs.push(await store.addEvent({ title: `${jobName(j)} (${car()?.name || "Car"})`, on_date: iso(d), at_time: null, repeat: "none", remind_mins: mins }));
        toast(t("Saved. Added to your calendar for {0}", fmtDate(iso(d))));
      } else toast(t("Saved"));
      S.sheet = null;
    }
    if (kind === "carlog") {
      const km = data.km.trim() ? parseInt(data.km.replace(/\D/g, ""), 10) : null;
      S.carLogs.unshift(await store.addCarLog({ car_id: car().id, part: S.carPart, done_on: data.date, km: Number.isFinite(km) ? km : null, note: data.note.trim() }));
      S.sheet = null; toast(t("Added to history"));
    }
    if (kind === "wishexp") {
      const w = S.wishes.find((x) => x.id === S.sheet.id), amount = parseAmount(data.price);
      if (!(amount > 0)) { toast(t("Enter the price, for example 12,50")); return; }
      const cat = parents().find((c) => c.name === "Other")?.id || parents()[0]?.id || null, items = [{ name: w.name, amount, category_id: cat }];
      const row = await store.addExpense({ spent_on: today(), shop: null, total: amount, note: w.name, source: "manual" }, items);
      row.items = items; S.exps.unshift(row); S.exps.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
      await store.deleteWish(w.id); S.wishes = S.wishes.filter((x) => x.id !== w.id); S.sheet = null; toast(t("Added {0} to expenses", eur(amount)));
    }
    if (kind === "newscat") {
      const cat = data.name.trim(); const x = (S.news.items || []).find((n) => n.id === S.sheet.id); if (!cat || !x) return;
      const f = { saved_cat: cat.slice(0, 40), verdict: "want" }; Object.assign(x, f); S.sheet = null;
      await store.updateNews(x.id, f); toast(t("Saved to {0}", f.saved_cat));
    }
    if (kind === "ideaadd" || kind === "ideaedit") {
      const text = data.text.trim(); if (!text) return;
      const section = data.section === "ai" ? "ai" : "note";
      if (kind === "ideaedit") { await store.updateIdea(S.sheet.id, { text, section }); Object.assign(S.ideas.find((x) => x.id === S.sheet.id), { text, section }); toast(t("Saved")); }
      else { S.ideas.unshift(await store.addIdea({ text, section })); toast(t("Idea saved")); }
      S.bd = section;
      S.sheet = null;
    }
    if (kind === "wishadd" || kind === "wishedit") {
      const name = data.name.trim(); if (!name) return;
      const p = data.price.trim() ? parseAmount(data.price) : null;
      if (p != null && !(p >= 0)) { toast(t("Price like 12,50, or leave it empty")); return; }
      const w = { name, price: p };
      if (kind === "wishedit") { await store.updateWish(S.sheet.id, w); Object.assign(S.wishes.find((x) => x.id === S.sheet.id), w); S.sheet = null; toast(t("Saved")); }
      else { S.wishes.push(await store.addWish(w)); S.sheet = null; toast(t("Added {0}", name)); }
    }
    if (kind === "todo") {
      const title = data.title.trim(); if (!title) return;
      const day = S.cal.sel, n = S.todos.filter((x) => x.on_date === day).length;
      S.todos.push(await store.addTodo({ on_date: day, title, sort_order: n }));
      render(); document.getElementById("todo-new")?.focus(); return;
    }
    if (kind === "hiit") {
      const n = (k) => parseInt(data[k], 10);
      const cfg = { kind: "hiit", warmup: !!data.warmup, low: n("low"), high: n("high"), rounds: n("rounds") };
      if (!(cfg.low >= 0 && cfg.high >= 0 && cfg.low + cfg.high > 0 && cfg.rounds > 0 && cfg.rounds <= 99)) { toast(t("Enter seconds and rounds, for example 50, 20 and 8")); return; }
      try { localStorage.setItem(HIIT_KEY, JSON.stringify({ warmup: cfg.warmup, low: cfg.low, high: cfg.high, rounds: cfg.rounds })); } catch (e) {}
      startRun(cfg); return;
    }
    if (kind === "reminders") {
      S.profile = await store.updateProfile({ default_remind_mins: readReminds(f) });
      S.sheet = null; toast(t("Default reminder saved"));
    }
    if (kind === "profile") {
      const b = data.budget.trim() ? parseAmount(data.budget) : null;
      S.profile = await store.updateProfile({ display_name: data.name.trim(), monthly_budget: Number.isFinite(b) ? b : null });
      S.sheet = null; toast(t("Profile saved"));
    }
    if (kind === "forgot") {
      await store.resetPassword(data.email.trim());
      toast(t("Email sent. Open the link in it on this phone.")); S.authMode = "in"; return render();
    }
    if (kind === "newpw") {
      await store.setPassword(data.password);
      toast(t("Password saved")); S.authMode = "in"; await store.init(); S.screen = "home"; await load();
    }
    if (kind === "auth") {
      if (S.authMode === "up") {
        const session = await store.signUp(data.email, data.password);
        if (!session) { toast(t("Check your email to confirm, then sign in")); S.authMode = "in"; return render(); }
      } else await store.signIn(data.email, data.password);
      await store.init(); S.screen = "home"; await load();
    }
    render();
  } catch (e) { console.error(e); toast(e.message || t("Something went wrong")); }
  finally { if (btn) btn.disabled = false; }
});

// dates in Work: the slashes appear by themselves while typing
document.addEventListener("input", (ev) => { const e = ev.target; if (e.matches?.("[data-dmy]")) { const x = maskDate(e.value, e.dataset.was ?? e.defaultValue, e.selectionStart); if (x !== e.value) e.value = x; e.dataset.was = e.value; } }, true);
// the red edge goes away as soon as the box has something in it
document.addEventListener("input", (ev) => { if (ev.target.closest?.('[data-form="worksale"]') && ev.target.matches("input,textarea")) ev.target.classList.toggle("wempty", !ev.target.value.trim()); });
document.addEventListener("change", (ev) => {
  if (S.sheet?.type === "worksale" && ev.target.matches?.("[data-dmy]")) ev.target.value = slashDate(ev.target.value), ev.target.classList.toggle("wempty", !readDate(ev.target.value) && !/trajn/i.test(ev.target.value)); // red also when it isn't a real date
  if (S.sheet?.type === "worksale" && ev.target.name === "conn") S.sheet.pvConn = null; // picked by hand: a later A1 check must not change it
  if (S.sheet?.type === "worksale" && ev.target.name === "mode") workModeSync();
  const po = S.sheet?.type === "worksale" && ev.target.name?.match(/^n(\d+)_op$/); // another operator = another bill: drop a receipt number copied from the other number
  if (po) { const f = ev.target.form, rc = f[`n${po[1]}_rec`]; for (let k = 0; f[`n${k}_op`]; k++) if (k !== +po[1] && rc.value && f[`n${k}_rec`].value === rc.value && f[`n${k}_op`].value !== ev.target.value) { rc.value = ""; rc.classList.add("wempty"); } }
  if (S.sheet?.type === "worksale" && ev.target.name === "address") workSplitAddress();
  if (S.sheet?.type === "worksale" && ["address", "house", "postal", "city", "mode"].includes(ev.target.name)) return void workPreverba(S.sheet);
  if (ev.target.dataset?.wfill && S.screen === "worklead") { const l = (S.work || []).find((x) => x.id === S.workId); if (l) saveWorkFill(l); return; }
  if (ev.target.dataset?.foodphoto) {
    const file = ev.target.files[0]; if (!file) return;
    S.sheet = { type: "photofood", busy: true }; render();
    photoData(file, 1400).then(async (d) => {
      const res = await store.foodPhoto({ image: { mime: "image/jpeg", data: d.split(",")[1] }, lang: getLang() });
      if (!res || res.error) { const e = res?.error; toast(e === "limit" || e === "busy" ? t("The free AI is busy. Try again in a minute.") : t("Couldn't read that photo")); S.sheet = { type: "sweets", manual: true }; return render(); }
      if (S.sheet?.type === "photofood") { S.sheet = { type: "photofood", res }; render(); }
    }).catch((e) => { console.error(e); toast(t("Couldn't read that photo")); S.sheet = { type: "sweets", manual: true }; render(); });
    return;
  }
  if (ev.target.id === "receipt-file") { const files = [...ev.target.files]; if (files.length) scanFiles(files); return; }
  if (ev.target.dataset?.gp && S.sheet?.type === "guideedit") {
    const i = +ev.target.dataset.gp, file = ev.target.files[0]; if (!file) return;
    photoData(file).then((d) => { if (S.sheet?.steps?.[i]) { S.sheet.steps[i].photo = d; render(); } }).catch(() => toast(t("Couldn't read that photo")));
    return;
  }
  const rf = ev.target.dataset?.rf;
  if (rf && S.review) {
    if (rf === "date") S.review.date = ev.target.value || S.review.date;
    else if (rf === "jar") S.review.jar = ev.target.checked;
    else { const it = S.review.items[+ev.target.dataset.ri]; it[rf] = rf === "amount" ? parseAmount(ev.target.value) || 0 : ev.target.value; }
    return render();
  }
  const r = ev.target.dataset?.range; if (!r || !ev.target.value) return;
  S[r] = ev.target.value;
  if (S.from && S.to && S.from > S.to) { if (r === "from") S.to = S.from; else S.from = S.to; }
  render();
});

/* ---------- instant start (2026-12-22) ----------
   The last seen data is kept on the phone, so the app opens at once and refreshes itself in the background.
   It belongs to one signed-in user and is wiped on sign out. */
const SNAP = "lukaapp-snap", SNAP_V = 1;
const SNAP_KEYS = ["profile", "cats", "exps", "rules", "incs", "evs", "recs", "wos", "todos", "cars", "carLogs", "carId", "wishes", "ideas", "food", "myFoods", "needs", "mail", "mailCheck", "work", "workCheck", "jar", "jarDeps", "jarRecs", "lidl", "lidlStatus", "jarPayers", "push"];
const BOT_KEYS = ["coins", "lines", "zones", "trades", "status", "live", "lorders"];
const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
function clearSnap() { snapOn = false; try { localStorage.removeItem(SNAP); } catch (e) {} }
let snapOn = false; // only after a complete load, so half-loaded data is never kept
function saveSnap() {
  if (!snapOn || store.mode !== "cloud" || !S.profile) return;
  try { localStorage.setItem(SNAP, JSON.stringify({ v: SNAP_V, uid: store.userId, s: pick(S, SNAP_KEYS), bot: pick(S.bot, BOT_KEYS), news: S.news.items, ai: S.ai.items })); }
  catch (e) { try { localStorage.removeItem(SNAP); } catch (_) {} } // storage full: next start is just a normal one
}
// the user Supabase has signed in on this phone (read without waiting for the network)
function signedInId() {
  try { return JSON.parse(localStorage.getItem(`sb-${new URL(window.LUKA_CONFIG.supabaseUrl).hostname.split(".")[0]}-auth-token`))?.user?.id || null; } catch (e) { return null; }
}
function openSnap() {
  if (store.mode !== "cloud" || RECOVERY) return false;
  try {
    const d = JSON.parse(localStorage.getItem(SNAP)), uid = signedInId();
    if (!d || d.v !== SNAP_V || !uid || d.uid !== uid) return false;
    Object.assign(S, d.s); Object.assign(S.bot, d.bot); S.news.items = d.news || null; S.ai.items = d.ai || null;
    store._uid = uid;
    setCoachProfile(S.profile.id); if (S.profile.lang) setLang(S.profile.lang);
    restoreScreen(); render();
    return true;
  } catch (e) { console.error("snapshot", e); return false; }
}
// fresh data arrived: update what is on screen without the fade, and never under an open sheet or while typing
function quietRender() {
  const f = document.activeElement;
  if (S.sheet || S.run || S.cam || (f && $app.contains(f) && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName))) return;
  render(true);
}
// counts changes the user makes, so a background refresh that started earlier can't hide them
let writes = 0;
for (let o = Object.getPrototypeOf(store); o && o !== Object.prototype; o = Object.getPrototypeOf(o))
  for (const k of Object.getOwnPropertyNames(o)) if (/^(add|update|delete|rename|set|move|mark|decide|prep)[A-Z]/.test(k) && typeof o[k] === "function" && !Object.hasOwn(store, k))
    store[k] = (...a) => { writes++; return Promise.resolve(o[k].apply(store, a)).finally(() => { writes++; }); };

/* ---------- start ---------- */
// a refresh keeps the old back-button entry; drop it so the first render doesn't "go back" out of the app
if (history.state?.luka) history.replaceState(null, "");
// the full-screen picture stays at least 0.6 s after opening, so it is seen and does not just flicker
const hideSplash = () => { const el = document.getElementById("splash"); if (el) setTimeout(() => { el.classList.add("off"); setTimeout(() => el.remove(), 300); }, Math.max(0, 600 - performance.now())); };
(async () => {
  const instant = openSnap();
  if (instant) hideSplash();
  try {
    if (store.mode === "cloud" && !(await store.init())) { clearSnap(); S.sheet = null; S.screen = "auth"; return render(); }
    if (RECOVERY) { history.replaceState(null, "", location.pathname); S.screen = "auth"; S.authMode = "newpw"; return render(); }
    const w = writes; await load(instant);
    if (instant && writes !== w) await load(true); // something was changed meanwhile: read once more
    snapOn = true; saveSnap();
    instant ? quietRender() : render();
    screenOpened();
    takeShared().catch((e) => { console.error("shared", e); toast(t("Couldn't open what you shared")); });
  } catch (e) {
    console.error(e);
    if (instant) toast(t("Could not load your data: {0}", e.message)); // offline: the last seen data stays on screen
    else $app.innerHTML = `<p class="empty">${esc(t("Could not load your data: {0}", e.message))}</p>`;
  } finally { hideSplash(); }
})();
// keep the newest data for the next start (e.g. a meal logged just before closing the app)
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") saveSnap(); else refreshJar(); });

// A new version is downloaded in the background and used the next time the app opens (it used to reload the page mid-use).
if ("serviceWorker" in navigator && location.protocol === "https:")
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((r) => r.update()).catch(() => {});
