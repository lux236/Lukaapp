import { createStore, INCOME_CATEGORIES } from "./store.js?v=28";
import { parseReceipt, itemKey, pdfPageText } from "./receipt.js?v=28";
import { buildPlan, planTotal, Timer, mmss, READY } from "./hiit.js?v=28";
import { EXERCISES, RepSession } from "./reps.js?v=28";

const store = createStore();
const $app = document.getElementById("app");
const S = { screen: "home", period: "month", sheet: null, expandCat: null, profile: null, cats: [], exps: [], rules: [], authMode: "in", review: null, scan: null, fin: "exp", incs: [], evs: [], recs: [], wos: [], todos: [], cars: [], carLogs: [], wishes: [], carPart: "engine", cal: null, run: null };

const ICON = {
  cal: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  exp: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 10h20M6 15h4"/></svg>',
  car: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16v-3l2-5h14l2 5v3z"/><circle cx="7.5" cy="16.5" r="1.8"/><circle cx="16.5" cy="16.5" r="1.8"/></svg>',
  wish: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11h11L21 7H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>',
  fit: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/></svg>',
};

/* ---------- helpers ---------- */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const eur = (n) => new Intl.NumberFormat("sl-SI", { style: "currency", currency: S.profile?.currency || "EUR" }).format(Number(n) || 0);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => iso(new Date());
const fmtDate = (s) => new Date(s + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const fmtDay = (s) => { const d = new Date(s + "T12:00:00"); return s === today() ? "Today" : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); };
function toast(msg) { const t = document.getElementById("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 2200); }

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
const catLabel = (id) => { const c = catById(id); if (!c) return "Uncategorised"; const p = c.parent_id && catById(c.parent_id); return p ? `${p.name} › ${c.name}` : c.name; };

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

async function load() {
  S.profile = await store.getProfile();
  S.cats = await store.categories();
  if (await migrateOldCategories()) S.cats = await store.categories();
  if (await ensureIncomeCategories()) S.cats = await store.categories();
  try { S.recs = await store.recurring(); await catchUpRecurring(); } catch (e) { console.error("recurring", e); S.recs = S.recs || []; }
  S.exps = await store.expenses(null, null);
  try { S.incs = await store.incomes(); } catch (e) { console.error("incomes", e); S.incs = []; }
  try { S.evs = await store.events(); } catch (e) { console.error("events", e); S.evs = []; }
  try { S.cars = await store.cars(); S.carLogs = await store.carLogs(); } catch (e) { console.error("car", e); S.cars = []; S.carLogs = []; }
  try { S.wishes = await store.wishes(); } catch (e) { console.error("wishlist", e); S.wishes = []; }
  try { S.todos = await store.todos(); } catch (e) { console.error("todos", e); S.todos = []; }
  try { S.wos = await store.workouts(); } catch (e) { console.error("workouts", e); S.wos = []; }
  S.rules = await store.rules();
  try { S.push = await pushState(); } catch (e) { S.push = "unsupported"; }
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
  const t = today();
  for (const r of S.recs) {
    let done = r.last_done;
    for (let n = 0, d = r.start_date; d <= t && n < 1000; d = occurrence(r.start_date, r.repeat, ++n)) {
      if (done && d <= done) continue;
      try {
        await store.addExpense({ spent_on: d, shop: null, total: r.amount, note: r.note, source: "manual", recurring_id: r.id },
          [{ name: catLabel(r.category_id), amount: r.amount, category_id: r.category_id }]);
      } catch (e) { if (e.code !== "23505") throw e; } // already booked from another device
      done = d;
    }
    if (done !== r.last_done) { await store.updateRecurring(r.id, { last_done: done }); r.last_done = done; }
  }
}

/* ---------- calendar ---------- */
const REPEATS = { none: "None", weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" };
const REMINDS = [[360, "6 hours"], [1440, "1 day"], [4320, "3 days"], [8640, "6 days"], [17280, "12 days"]];
// several reminders per event: shown as tick boxes, stored as minutes before
const remindLabel = (ms) => (ms?.length ? [...ms].sort((a, b) => a - b).map((m) => (REMINDS.find(([k]) => k === m) || [, m + " min"])[1]).join(", ") + " before" : "No reminder");
const remindChecks = (ms) => `<div class="checks">${REMINDS.map(([k, l]) => `<label class="chk"><input type="checkbox" name="remind" value="${k}" ${ms?.includes(k) ? "checked" : ""}>${l}</label>`).join("")}</div>`;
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
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + " took too long")), ms))]);
async function turnOnPush() {
  S.pushErr = null;
  let step = "asking permission";
  try {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") { S.push = perm === "denied" ? "blocked" : "off"; S.pushErr = "Notifications were not allowed (" + perm + ")."; return; }
    step = "starting the background helper";
    let reg = await navigator.serviceWorker.getRegistration();
    if (!reg) reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
    reg = await withTimeout(navigator.serviceWorker.ready, 10000, "Background helper");
    step = "subscribing this phone";
    const key = Uint8Array.from(atob(window.LUKA_CONFIG.vapidPublicKey.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    const sub = (await reg.pushManager.getSubscription()) || (await withTimeout(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }), 20000, "Subscribing"));
    const j = sub.toJSON();
    step = "saving to your profile";
    await store.savePush({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth });
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== S.profile?.tz) S.profile = await store.updateProfile({ tz });
    S.push = "on";
    step = "sending the test";
    const r = await store.testPush();
    toast(r?.sent ? "Reminders are on. Test notification sent." : "Reminders are on");
    if (r && !r.sent) S.pushErr = "Saved, but the test didn't go through" + (r.errs?.length ? " (" + r.errs.join(", ") + ")" : "") + ".";
  } catch (e) {
    console.error(e);
    S.pushErr = `Failed while ${step}: ${e.message || e}`;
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
const todosOn = (day) => S.todos.filter((t) => t.on_date === day).sort((a, b) => (a.done - b.done) || (a.sort_order - b.sort_order));
// hold a to-do for a moment, then drag it up or down to reorder
const drag = { timer: null, el: null, y0: 0, x0: 0 };
document.addEventListener("pointerdown", (ev) => {
  const row = ev.target.closest("[data-drag]"); if (!row || ev.target.closest("input,button")) return;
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
  try { await Promise.all(changed.map((t) => store.updateTodo(t.id, { sort_order: t.sort_order }))); } catch (e) { console.error(e); toast("Couldn't save the new order"); }
}
document.addEventListener("pointerup", endDrag);
document.addEventListener("pointercancel", endDrag);
function calendarView() {
  const c = S.cal;
  const first = new Date(c.y, c.m, 1), n = new Date(c.y, c.m + 1, 0).getDate(), pad = (first.getDay() + 6) % 7;
  const cells = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => `<small>${d}</small>`).concat(Array(pad).fill("<span></span>"));
  for (let d = 1; d <= n; d++) {
    const day = iso(new Date(c.y, c.m, d));
    cells.push(`<button data-day="${day}" aria-pressed="${day === c.sel}" class="${day === today() ? "today" : ""}">${d}<i class="${eventsOn(day).length || S.todos.some((t) => t.on_date === day && !t.done) ? "" : "no"}"></i></button>`);
  }
  const evs = eventsOn(c.sel);
  return `<button class="back" data-go="home">‹ Home</button>
  <div class="top"><button class="chip" data-mon="-1" aria-label="Previous month">‹</button><h1>${first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</h1><button class="chip" data-mon="1" aria-label="Next month">›</button></div>
  <div class="cal">${cells.join("")}</div>
  <div class="label">${fmtDay(c.sel)}</div>
  <div class="list">${evs.length ? evs.map((e) => `<button class="line" data-ev="${e.id}"><span class="val ev-t">${hm(e.at_time) || "All day"}</span><span class="txt"><b>${esc(e.title)}</b>${e.repeat !== "none" ? `<span>↻ ${e.repeat}</span>` : ""}</span></button>`).join("") : `<p class="empty">No events.</p>`}</div>
  <button class="btn ghost" data-act="newev" data-date="${c.sel}">+ Add event</button>
  <div class="label">To-do</div>
  <div class="list" id="todos">${todosOn(c.sel).map((t) => `<div class="line todo${t.done ? " done" : ""}" ${t.done ? "" : `data-drag="${t.id}"`}><input type="checkbox" class="tick" data-act="todotick" data-id="${t.id}" ${t.done ? "checked" : ""} aria-label="Done">
      <span class="txt"><b>${esc(t.title)}</b></span>${t.done ? "" : `<span class="grip" aria-hidden="true">⋮⋮</span>`}
      <button class="mv" data-act="tododel" data-id="${t.id}" aria-label="Delete">×</button></div>`).join("")}</div>
  <form data-form="todo" class="inline"><input id="todo-new" name="title" placeholder="Add a to-do" autocomplete="off" required><button class="btn">Add</button></form>
  <div class="list"><button class="line" data-act="reminders"><span class="txt"><b>Reminders</b><span>New events: ${remindLabel(S.profile?.default_remind_mins).toLowerCase()} · ${S.push === "on" ? "on for this phone" : "off on this phone"}</span></span><span class="val">›</span></button></div>`;
}

/* ---------- fitness: HIIT + warmup ---------- */
const HIIT_KEY = "lukaapp-hiit";
const HIIT_PRESETS = [[40, 20, 8]]; // one-tap splits: low, high, rounds
function hiitSettings() {
  let v = null; try { v = JSON.parse(localStorage.getItem(HIIT_KEY)); } catch (e) {}
  return { warmup: true, low: 50, high: 20, rounds: 8, ...(v || {}) };
}
const woLabel = (w) => (w.kind === "reps" ? `${EXERCISES[w.exercise]?.name || w.exercise} · ${w.reps} reps` : w.kind === "warmup" ? "Warmup 10 min" : `HIIT ${w.low_s}/${w.high_s} × ${w.rounds}${w.warmup ? " + warmup" : ""}`);
const bestReps = (ex) => Math.max(0, ...S.wos.filter((w) => w.kind === "reps" && w.exercise === ex).map((w) => w.reps || 0));
function camView() {
  const ex = EXERCISES[S.cam.kind], best = bestReps(S.cam.kind);
  return `<div class="cam"><video id="c-video" playsinline muted></video><canvas id="c-canvas"></canvas>
    <div class="cam-in">
      <div class="run-top"><button class="back" data-act="camcancel">‹ Cancel</button><span id="c-time">0:00</span></div>
      <div class="run-meta"><span>${esc(ex.name)}</span><span>${best ? "Best " + best : ""}</span></div>
      <div class="run-mid"><div id="c-reps" class="run-big">0</div><div id="c-status" class="cam-status">Starting camera…</div></div>
      <div class="run-ctl" style="grid-template-columns:1fr"><button data-act="camdone">Done</button></div>
    </div></div>`;
}
function startCam(kind) {
  S.cam = { kind }; render();
  const tip = EXERCISES[kind].tip;
  const ses = new RepSession(kind, document.getElementById("c-video"), document.getElementById("c-canvas"), (u) => {
    const el = (id) => document.getElementById(id); if (!el("c-reps")) return;
    if (u.error) { el("c-status").textContent = u.error; return; }
    if (u.loading) { el("c-status").textContent = "Loading the pose tracker (first time takes a few seconds)…"; return; }
    el("c-reps").textContent = u.reps;
    el("c-time").textContent = mmss(Math.floor(u.secs));
    el("c-status").textContent = u.seen ? "" : tip;
  });
  S.cam.session = ses; ses.start();
}
const runTotal = (cfg) => planTotal(buildPlan(cfg)) - READY; // what you actually train
function fitnessView() {
  const h = hiitSettings();
  return `<button class="back" data-go="home">‹ Home</button>
  <div class="top"><h1>HIIT</h1></div>
  <form data-form="hiit" class="card">
    <div class="presets">${HIIT_PRESETS.map(([l, hi, r]) => `<button type="button" class="chip" data-act="preset" data-p="${l},${hi},${r}" aria-pressed="${h.low === l && h.high === hi && h.rounds === r}">${l}/${hi} × ${r}</button>`).join("")}</div>
    <label class="sw" for="h-warm"><span>Warmup first (10 min)</span><input type="checkbox" id="h-warm" name="warmup" ${h.warmup ? "checked" : ""}></label>
    <div class="r3">
      <label class="f">Low (sec)<input id="h-low" name="low" inputmode="numeric" value="${h.low}" required></label>
      <label class="f">High (sec)<input id="h-high" name="high" inputmode="numeric" value="${h.high}" required></label>
      <label class="f">Rounds<input id="h-rounds" name="rounds" inputmode="numeric" value="${h.rounds}" required></label>
    </div>
    <p class="muted" id="h-sum" style="text-align:center;margin:0">Total ${mmss(runTotal(h))}</p>
    <button class="btn">Start</button>
  </form>
  <button class="btn ghost" data-act="warmonly">Warmup only (10 min)</button>
  <div class="label">Count reps with the camera</div>
  <div class="minirow">${Object.entries(EXERCISES).map(([k, e]) => `<button class="mini" data-act="reps" data-ex="${k}"><span class="dot c-fit">${ICON.fit}</span>${e.name}</button>`).join("")}</div>
  <div class="label">Done</div>
  <div class="list">${S.wos.length ? S.wos.slice(0, 30).map((w) => `<button class="line" data-wo="${w.id}"><span class="txt"><b>${esc(woLabel(w))}</b><span>${fmtDay(w.done_on)}</span></span><span class="val">${mmss(w.total_s)}</span></button>`).join("") : `<p class="empty">Finished workouts show up here.</p>`}</div>`;
}
function runView() {
  return `<div class="run ready" id="run"><div class="run-in">
    <div class="run-top"><button class="back" data-act="runstop">‹ Stop</button><span id="r-total"></span></div>
    <div id="r-round" class="run-meta"></div>
    <div class="run-mid"><div id="r-phase" class="run-ph"></div><div id="r-left" class="run-big"></div></div>
    <div id="r-next" class="run-next"></div>
    <div class="run-ctl"><button data-act="runpause" id="r-pause">Pause</button><button data-act="runskip">Skip</button></div>
    ${pipSupported() ? `<button class="run-float" data-act="runfloat">Floating timer (to use with music)</button>` : ""}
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
  g.fillText(st.done ? "DONE" : (paused ? "PAUSED · " : "") + st.ph.name.toUpperCase(), W / 2, 44);
  g.font = "800 150px system-ui, sans-serif";
  g.fillText(st.done ? "✓" : mmss(st.left), W / 2, H / 2 + 22);
  g.font = "700 26px system-ui, sans-serif";
  g.fillText(st.done ? "" : (st.ph.round ? `Round ${st.ph.round}/${S.run.cfg.rounds} · ` : "") + "Left " + mmss(st.totalLeft), W / 2, H - 30);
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
  if (st.done) { el("run").className = "run done"; el("r-phase").textContent = "Done"; el("r-left").textContent = "✓"; el("r-next").textContent = "Well done!"; el("r-total").textContent = ""; el("r-round").textContent = ""; return; }
  const paused = S.run.timer.paused;
  el("run").className = "run " + st.ph.cls + (paused ? " paused" : "");
  el("r-phase").textContent = paused ? "Paused · " + st.ph.name : st.ph.name;
  el("r-left").textContent = mmss(st.left);
  el("r-round").textContent = st.ph.round ? `Round ${st.ph.round} of ${S.run.cfg.rounds}` : "";
  el("r-total").textContent = "Left " + mmss(st.totalLeft);
  el("r-next").textContent = st.next ? `Next: ${st.next.name.toLowerCase()} ${st.next.sec < 60 ? st.next.sec + "s" : mmss(st.next.sec)}` : "Last one!";
}
function startRun(cfg) {
  const plan = buildPlan(cfg);
  const timer = new Timer(plan, paintRun, async () => {
    const hiit = cfg.kind === "hiit";
    const w = { done_on: today(), kind: cfg.kind, warmup: hiit && cfg.warmup, low_s: hiit ? cfg.low : null, high_s: hiit ? cfg.high : null, rounds: hiit ? cfg.rounds : null, total_s: runTotal(cfg) };
    try { S.wos.unshift(await store.addWorkout(w)); } catch (e) { console.error(e); toast("Couldn't save the workout"); }
    setTimeout(() => { if (S.run?.timer === timer) { S.run = null; closePip(); render(); toast("Workout saved"); } }, 3000);
  });
  S.run = { cfg, timer };
  render();
  timer.start();
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.run && !S.run.timer.paused) S.run.timer.wake(); });
document.addEventListener("input", (ev) => {
  const f = ev.target.closest('form[data-form="hiit"]'); if (!f) return;
  const d = new FormData(f), n = (k) => Math.max(0, parseInt(d.get(k), 10) || 0);
  const el = document.getElementById("h-sum"); if (el) el.textContent = "Total " + mmss(runTotal({ warmup: !!d.get("warmup"), low: n("low"), high: n("high"), rounds: n("rounds") }));
});

/* ---------- car ---------- */
// parts you can tap on the drawing; fields are suggestions you fill in (all optional)
const CAR_PARTS = {
  engine: { name: "Engine", at: [60, 114], fields: ["Engine type", "Oil type", "Oil amount", "Battery"], yearly: ["Oil filter", "Air filter"] },
  tires: { name: "Tires", at: [82, 142], fields: ["Size", "Pressure"] },
  body: { name: "Car", at: [160, 58], fields: ["Plate", "VIN", "Color", "Model / year"] },
};
const partFields = (p) => [...p.fields, ...(p.yearly || [])];
const car = () => S.cars[0];
const partLogs = (part) => S.carLogs.filter((l) => l.car_id === car()?.id && l.part === part).sort((a, b) => b.done_on.localeCompare(a.done_on));
function carSvg(sel) {
  const dot = (k, [x, y]) => `<g class="cdot${k === sel ? " sel" : ""}" data-part="${k}" role="button" aria-label="${CAR_PARTS[k].name}"><circle class="ring" cx="${x}" cy="${y}" r="15"/><circle class="dotc" cx="${x}" cy="${y}" r="7"/><circle cx="${x}" cy="${y}" r="20" fill="transparent"/></g>`;
  return `<svg viewBox="0 0 300 180" class="carsvg" aria-label="Your car">
    <path d="M28 136 L34 112 Q38 104 52 102 L96 98 L130 70 Q138 64 150 64 L214 64 Q226 64 234 74 L262 104 Q276 108 276 122 L276 136 Q276 142 270 142 L34 142 Q28 142 28 136Z" class="cbody"/>
    <path d="M134 74 L148 70 L176 70 L176 100 L108 100Z" class="cglass"/>
    <path d="M182 70 L212 70 Q222 70 228 78 L246 100 L182 100Z" class="cglass"/>
    <line x1="178" y1="70" x2="178" y2="140" class="cline"/>
    <circle cx="82" cy="142" r="22" class="ctire"/><circle cx="82" cy="142" r="10" class="crim"/>
    <circle cx="226" cy="142" r="22" class="ctire"/><circle cx="226" cy="142" r="10" class="crim"/>
    ${Object.entries(CAR_PARTS).map(([k, p]) => dot(k, p.at)).join("")}
  </svg>`;
}
function carView() {
  const c = car(), k = S.carPart || "engine", p = CAR_PARTS[k], vals = c?.parts?.[k] || {}, logs = partLogs(k);
  const kv = (f) => `<div class="kv"><span>${esc(f)}</span><span>${esc(vals[f])}</span></div>`;
  const filled = p.fields.filter((f) => vals[f]), yearly = (p.yearly || []).filter((f) => vals[f]);
  return `<button class="back" data-go="home">‹ Home</button>
  <div class="top"><h1>${esc(c?.name || "Car")}</h1></div>
  <div class="carstage">${carSvg(k)}<span class="hint">Tap a dot</span></div>
  <div class="card">
    <div class="rowx"><b class="pname">${p.name}</b><button class="chip" data-act="caredit">Edit</button></div>
    ${filled.length || yearly.length ? filled.map(kv).join("") + (yearly.length ? `<div class="csub">Yearly maintenance</div>` + yearly.map(kv).join("") : "") : `<p class="muted" style="margin:0">Nothing filled in yet. Tap Edit to add details.</p>`}
  </div>
  <div class="label">History · ${p.name}</div>
  <div class="list">${logs.length ? logs.map((l) => `<button class="line" data-carlog="${l.id}"><span class="txt"><b>${esc(l.note)}</b><span>${fmtDate(l.done_on)}${l.km != null ? " · " + l.km.toLocaleString("sl-SI") + " km" : ""}</span></span></button>`).join("") : `<p class="empty">No entries yet, for example "Oil and filter changed".</p>`}</div>
  <button class="btn ghost" data-act="carlognew">+ Add to history</button>`;
}
async function ensureCar() {
  if (S.cars.length) return;
  try { S.cars = [await store.addCar({ name: "My car", parts: {} })]; } catch (e) { console.error("car", e); }
}

/* ---------- wishlist ---------- */
// things to buy: name + optional rough price; ticking one off removes it and offers to log it as an expense
function wishView() {
  const total = S.wishes.reduce((a, w) => a + (Number(w.price) || 0), 0), n = S.wishes.length;
  return `<button class="back" data-go="home">‹ Home</button>
  <div class="top"><h1>Wishlist</h1></div>
  <div class="card"><span class="muted">Still to buy · ${n} item${n === 1 ? "" : "s"}</span><div class="big">${eur(total)}</div></div>
  ${n ? `<div class="label">To buy</div>
  <div class="list">${S.wishes.map((w) => `<div class="line wish"><button class="wtick" data-act="wishbought" data-id="${w.id}" aria-label="Bought ${esc(w.name)}"></button><button class="wname" data-wish="${w.id}"><b>${esc(w.name)}</b></button><span class="val">${w.price == null ? "" : eur(w.price)}</span></div>`).join("")}</div>
  <p class="muted" style="margin:0;text-align:center">Tick the circle when bought. Tap a name to edit.</p>` : `<p class="empty">Nothing on the list yet. Tap + to add what you need.</p>`}`;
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
function header(title, sub) {
  const initial = esc((S.profile?.display_name || "M")[0].toUpperCase());
  return `<div class="top"><div><small>${esc(sub)}</small><h1>${esc(title)}</h1></div><button class="avatar" data-act="profile" aria-label="Profile">${initial}</button></div>`;
}

function homeView() {
  const [f, t] = PERIODS.month[1]();
  const month = inRange(f, t), spent = sum(month);
  const budget = Number(S.profile?.budget ?? S.profile?.monthly_budget) || 0;
  const d = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const nx = nextEvent();
  return `${header("Today", d)}
  ${store.mode === "local" ? `<div class="banner">Demo mode: data is saved only on this device until the online database is connected.</div>` : ""}
  <div class="minirow">
    <button class="mini" data-go="calendar"><span class="dot c-cal">${ICON.cal}</span>Calendar</button>
    <button class="mini" data-go="expenses"><span class="dot c-exp">${ICON.exp}</span>Finance</button>
    <button class="mini" data-go="fitness"><span class="dot c-fit">${ICON.fit}</span>Fitness</button>
    <button class="mini" data-go="car"><span class="dot c-car">${ICON.car}</span>Car</button>
    <button class="mini" data-go="wish"><span class="dot c-wish">${ICON.wish}</span>Wishlist</button>
  </div>
  <div class="label">At a glance</div>
  <div class="list">
    <button class="line" data-go="expenses"><span class="dot c-exp">${ICON.exp}</span>
      <span class="txt"><b>${budget ? `${eur(Math.max(budget - spent, 0))} left` : `${eur(spent)} spent`}</b><span>${budget ? `${eur(spent)} of ${eur(budget)} this month` : "This month"}</span></span>
      <span class="val">${budget ? Math.round((spent / budget) * 100) + "%" : ""}</span></button>
    <button class="line" data-go="calendar"><span class="dot c-cal">${ICON.cal}</span><span class="txt"><b>${nx ? esc(nx.e.title) + " · " + fmtDay(nx.day) + (nx.e.at_time ? " " + hm(nx.e.at_time) : "") : "Nothing coming up"}</b><span>Calendar</span></span></button>
    <button class="line" data-go="fitness"><span class="dot c-fit">${ICON.fit}</span><span class="txt"><b>${S.wos[0] ? woLabel(S.wos[0]) : "No workouts yet"}</b><span>${S.wos[0] ? "Last workout · " + fmtDay(S.wos[0].done_on) : "Fitness"}</span></span></button>
  </div>`;
}

function financeTop(f, t) {
  return `<button class="back" data-go="home">‹ Home</button>
  <div class="top"><h1>Finance</h1>${S.fin === "exp" ? `<button class="chip" data-go="categories">Categories</button>` : ""}</div>
  <div class="seg" role="group" aria-label="Show">${[["exp", "Expenses"], ["inc", "Income"]].map(([k, l]) => `<button data-fin="${k}" aria-pressed="${S.fin === k}">${l}</button>`).join("")}</div>
  <div class="chips" role="group" aria-label="Period">${Object.entries(PERIODS).map(([k, [l]]) => `<button class="chip" data-period="${k}" aria-pressed="${k === S.period}">${l}</button>`).join("")}</div>
  ${S.period === "custom" ? `<div class="row2"><label class="f">From<input type="date" id="from" data-range="from" value="${f}" max="${t}"></label><label class="f">To<input type="date" id="to" data-range="to" value="${t}" min="${f}"></label></div>` : ""}`;
}

function incomeView(f, t, label) {
  const list = incInRange(f, t), total = incSum(list);
  return `${financeTop(f, t)}
  <div class="card"><span class="muted">${label}</span><div class="big">${eur(total)}</div></div>
  ${list.length ? `<div class="label">Income</div>
  <div class="list">${list.map((i) => `<button class="line" data-inc="${i.id}"><span class="txt"><b>${esc(catLabel(i.category_id))}</b><span>${fmtDay(i.received_on)}${i.note ? " · " + esc(i.note) : ""}</span></span><span class="val">${eur(i.amount)}</span></button>`).join("")}</div>` : `<p class="empty">No income in this period.</p>`}`;
}

function expensesView() {
  const [, fn] = PERIODS[S.period];
  const [f, t] = fn();
  const label = S.period === "custom" ? `${fmtDate(f)} – ${fmtDate(t)}` : PERIODS[S.period][0];
  if (S.fin === "inc") return incomeView(f, t, label);
  const income = incSum(incInRange(f, t));
  const list = inRange(f, t);
  const total = sum(list);
  const { sub, top } = byCategory(list);
  const budget = Number(S.profile?.monthly_budget) || 0;
  const tops = parents().map((p) => ({ p, v: top[p.id] || 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  if (top.none) tops.push({ p: { id: "none", name: "Uncategorised", color: "#8a8f8c" }, v: top.none });
  const max = Math.max(...tops.map((x) => x.v), 1);
  return `${financeTop(f, t)}
  <div class="card"><span class="muted">${label}</span><div class="big">${eur(total)}</div>
    ${income > 0 ? `<span class="muted">Income ${eur(income)} · Left ${eur(income - total)}</span>` : ""}
    ${S.period === "month" && budget ? `<div class="bar"><i style="width:${Math.min(100, (total / budget) * 100)}%"></i></div><span class="muted">${eur(budget)} monthly budget</span>` : ""}</div>
  <div class="label">By category</div>
  <div>${tops.length ? tops.map(({ p, v }) => {
      const open = S.expandCat === p.id;
      const subs = p.id === "none" ? [] : [p, ...kids(p.id)].map((c) => ({ c, v: sub[c.id] || 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
      return `<button class="cat-row" data-expand="${p.id}" aria-expanded="${open}"><div class="h"><span><span class="swatch" style="background:${esc(p.color)}"></span>${esc(p.name)}</span><span class="val">${eur(v)}</span></div>
        <div class="bar"><i style="width:${(v / max) * 100}%;background:${esc(p.color)}"></i></div></button>
        ${open ? subs.map(({ c, v: sv }) => `<button class="cat-row sub" data-items="${c.id}" data-only="${c.id === p.id ? 1 : ""}"><div class="h"><span>${c.id === p.id ? "General" : esc(c.name)} <span class="muted">›</span></span><span class="val">${eur(sv)}</span></div></button>`).join("") + (p.id !== "none" ? `<button class="cat-row sub" data-items="${p.id}"><div class="h"><span style="color:var(--accent);font-weight:700">See all ${esc(p.name)} items ›</span></div></button>` : "") : ""}`;
    }).join("") : `<p class="empty">Nothing spent in this period yet.</p>`}</div>
  <div class="label">Expenses</div>
  <div class="list">${list.length ? list.map((e) => `<button class="line" data-exp="${e.id}"><span class="txt"><b>${esc(e.items?.length === 1 ? catLabel(e.items[0].category_id) : e.shop || "Receipt")}</b><span>${fmtDay(e.spent_on)}${e.note ? " · " + esc(e.note) : ""}${e.items?.length > 1 ? " · " + e.items.length + " items" : ""}</span></span><span class="val">${eur(e.total)}</span></button>`).join("") : `<p class="empty">No expenses in this period.</p>`}</div>`;
}

function categoriesView() {
  return `<button class="back" data-go="expenses">‹ Finance</button>
  <h1>Categories</h1>
  <p class="muted">Tap a category to rename it, add a subcategory or delete it.</p>
  <div>${parents().map((p) => `<button class="cat-row" data-cat="${p.id}"><div class="h"><span><span class="swatch" style="background:${esc(p.color)}"></span>${esc(p.name)}</span><span class="muted">${kids(p.id).length || ""}</span></div></button>
     ${kids(p.id).map((k) => `<button class="cat-row sub" data-cat="${k.id}"><div class="h"><span>${esc(k.name)}</span></div></button>`).join("")}`).join("")}</div>
  <form data-form="newtop" class="inline"><input id="newtop" name="name" placeholder="New main category" required><button class="btn">Add</button></form>`;
}

function authView() {
  const up = S.authMode === "up";
  return `<div style="margin-top:12vh;display:flex;flex-direction:column;gap:18px">
    <h1>LukaAPP</h1><p class="muted">${up ? "Create your profile. Each person who uses the app gets their own profile and data." : "Sign in to your profile."}</p>
    <form data-form="auth">
      <label class="f">Email<input id="email" name="email" type="email" autocomplete="email" required></label>
      <label class="f">Password<input id="password" name="password" type="password" minlength="8" autocomplete="${up ? "new-password" : "current-password"}" required></label>
      <button class="btn">${up ? "Create profile" : "Sign in"}</button>
    </form>
    <button class="back" data-act="authswap">${up ? "I already have a profile" : "Create a new profile"}</button></div>`;
}

/* ---------- sheets ---------- */
function catOptions(selected) {
  return parents().map((p) => !kids(p.id).length ? `<option value="${p.id}" ${p.id === selected ? "selected" : ""}>${esc(p.name)}</option>` : `<optgroup label="${esc(p.name)}"><option value="${p.id}" ${p.id === selected ? "selected" : ""}>${esc(p.name)} (general)</option>${kids(p.id).map((k) => `<option value="${k.id}" ${k.id === selected ? "selected" : ""}>${esc(k.name)}</option>`).join("")}</optgroup>`).join("");
}
function sheetHTML() {
  const s = S.sheet; if (!s) return "";
  let body = "";
  if (s.type === "quick") body = `<h2>${s.only === "fin" ? "Finance" : "Log something"}</h2>
    <button class="opt" data-act="newexp"><span class="dot c-exp">${ICON.exp}</span>New expense</button>
    <label class="opt" for="receipt-file"><span class="dot c-exp">${ICON.exp}</span>Scan receipt <span class="muted">(photo, screenshot or PDF)</span></label>
    <button class="opt" data-act="newinc"><span class="dot c-inc">${ICON.exp}</span>New income</button>
    ${s.only ? "" : `<button class="opt" data-act="newev"><span class="dot c-cal">${ICON.cal}</span>New event</button>
    <button class="opt" data-go="car"><span class="dot c-car">${ICON.car}</span>Car: add to history</button>`}`;
  if (s.type === "newexp") {
    const food = kids(parents().find((p) => p.name === "Food")?.id)[0] || parents()[0];
    body = `<h2>New expense</h2><form data-form="exp">
      <input class="amount" id="amount" name="amount" inputmode="decimal" placeholder="0,00 €" required autocomplete="off">
      <label class="f">Category<select id="category" name="category">${catOptions(s.last || food?.id)}</select></label>
      <div class="row2"><label class="f">Date<input id="date" name="date" type="date" value="${today()}" required></label>
      <label class="f">Repeat<select id="repeat" name="repeat">${Object.entries(REPEATS).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label></div>
      <label class="f">Note (optional)<input id="note" name="note"></label>
      <button class="btn">Save expense</button></form>`;
  }
  if (s.type === "newinc") body = `<h2>New income</h2><form data-form="inc">
      <input class="amount" id="amount" name="amount" inputmode="decimal" placeholder="0,00 €" required autocomplete="off">
      <label class="f">Category<select id="category" name="category">${incCats().map((c) => `<option value="${c.id}" ${c.id === S.lastInc ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
      <label class="f">Date<input id="date" name="date" type="date" value="${today()}" required></label>
      <label class="f">Note (optional)<input id="note" name="note"></label>
      <button class="btn">Save income</button></form>`;
  if (s.type === "inc") {
    const i = S.incs.find((x) => x.id === s.id);
    body = `<h2>${eur(i.amount)}</h2><p class="muted">${esc(catLabel(i.category_id))} · ${fmtDay(i.received_on)}${i.note ? " · " + esc(i.note) : ""}</p>
      <button class="btn danger" data-act="delinc" data-id="${i.id}">${s.confirm ? "Tap again to delete" : "Delete"}</button>`;
  }
  if (s.type === "exp") {
    const e = S.exps.find((x) => x.id === s.id);
    const rec = e.recurring_id && S.recs.find((r) => r.id === e.recurring_id);
    body = `<h2>${eur(e.total)}</h2><p class="muted">${fmtDay(e.spent_on)}${rec ? " · Repeats " + REPEATS[rec.repeat].toLowerCase() : ""}${e.note ? " · " + esc(e.note) : ""}</p>
      <div class="list">${(e.items || []).map((i) => `<div class="line"><span class="txt"><b>${esc(e.source === "manual" ? catLabel(i.category_id) : i.name)}</b><span>${esc(catLabel(i.category_id))}</span></span><span class="val">${eur(i.amount)}</span></div>`).join("")}</div>
      ${rec ? `<button class="btn ghost" data-act="stoprec" data-id="${rec.id}">${s.stop ? "Tap again to stop repeating" : "Stop repeating"}</button>` : ""}
      <button class="btn danger" data-act="delexp" data-id="${e.id}">${s.confirm ? "Tap again to delete" : "Delete expense"}</button>`;
  }
  if (s.type === "ev") {
    const e = S.evs.find((x) => x.id === s.id) || { title: "", on_date: s.date, at_time: null, repeat: "none", remind_mins: S.profile?.default_remind_mins || [] };
    body = `<h2>${s.id ? "Edit event" : "New event"}</h2><form data-form="ev">
      <label class="f">Title<input id="title" name="title" value="${esc(e.title)}" required autocomplete="off"></label>
      <div class="row2"><label class="f">Date<input id="date" name="date" type="date" value="${e.on_date}" required></label>
      <label class="f">Time (optional)<input id="time" name="time" type="time" value="${hm(e.at_time)}"></label></div>
      <label class="f">Repeat<select id="repeat" name="repeat">${Object.entries(REPEATS).map(([k, l]) => `<option value="${k}" ${k === e.repeat ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <div class="f">Reminders (before the event)${remindChecks(e.remind_mins)}</div>
      ${e.remind_mins?.length && S.push !== "on" && store.mode === "cloud" ? `<p class="muted">Reminders are off on this phone. Turn them on in Calendar › Reminders.</p>` : ""}
      <button class="btn">Save</button></form>
      ${s.id ? `<button class="btn danger" data-act="delev" data-id="${s.id}">${s.confirm ? "Tap again to delete" : "Delete"}</button>` : ""}`;
  }
  if (s.type === "cat") {
    const c = catById(s.id);
    body = `<h2>${esc(c.name)}</h2>
      <form data-form="rename" class="inline"><input id="rename" name="name" value="${esc(c.name)}" required><button class="btn">Rename</button></form>
      ${c.parent_id ? "" : `<form data-form="newsub" class="inline"><input id="newsub" name="name" placeholder="New subcategory" required><button class="btn">Add</button></form>`}
      <button class="btn danger" data-act="delcat" data-id="${c.id}">${s.confirm ? "Tap again to delete" + (c.parent_id ? "" : " (with subcategories)") : "Delete category"}</button>`;
  }
  if (s.type === "items") {
    const [f, t] = PERIODS[S.period][1]();
    const ids = new Set(s.only ? [s.id] : [s.id, ...kids(s.id).map((k) => k.id)]);
    const agg = {};
    inRange(f, t).filter((e) => e.source !== "manual").forEach((e) => (e.items || []).forEach((i) => {
      if (!ids.has(i.category_id)) return;
      const k = itemKey(i.name) || i.name;
      const a = (agg[k] ||= { name: i.name, qty: 0, times: 0, amount: 0, cat: i.category_id });
      a.qty += Number(i.qty) || 1; a.times += 1; a.amount += Number(i.amount);
    }));
    const rows = Object.values(agg).sort((a, b) => b.amount - a.amount);
    const fmtQty = (q) => (Number.isInteger(q) ? `${q}×` : `${String(Math.round(q * 1000) / 1000).replace(".", ",")} kg`);
    const c = catById(s.id);
    body = `<h2>${esc(s.only ? c.name + " (general)" : catLabel(s.id))}</h2><p class="muted">${esc(PERIODS[S.period][0] === "Choose dates" ? fmtDate(f) + " – " + fmtDate(t) : PERIODS[S.period][0])} · ${eur(rows.reduce((a, r) => a + r.amount, 0))}</p>
      <div class="list">${rows.length ? rows.map((r) => `<div class="line"><span class="txt"><b>${esc(r.name)}</b><span>${fmtQty(r.qty)}${s.only || kids(s.id).length === 0 ? "" : " · " + esc(catById(r.cat)?.name || "")}</span></span><span class="val">${eur(r.amount)}</span></div>`).join("")
        : `<p class="empty">No individual items here yet. Items appear when you scan receipts. Amounts typed in by hand show only as a total.</p>`}</div>`;
  }
  if (s.type === "caredit") {
    const c = car(), k = S.carPart, p = CAR_PARTS[k], vals = c.parts?.[k] || {};
    body = `<h2>${p.name}</h2><form data-form="caredit">
      ${k === "body" ? `<label class="f">Name of the car<input id="car-name" name="__name" value="${esc(c.name)}" autocomplete="off"></label>` : ""}
      ${partFields(p).map((f, i) => `${i === p.fields.length ? `<div class="csub">Yearly maintenance</div>` : ""}<label class="f">${esc(f)}<input id="cf-${i}" name="${esc(f)}" value="${esc(vals[f] || "")}" autocomplete="off"></label>`).join("")}
      <button class="btn">Save</button></form>`;
  }
  if (s.type === "carlognew") {
    const p = CAR_PARTS[S.carPart];
    body = `<h2>${p.name}: add to history</h2><form data-form="carlog">
      <label class="f">What was done<input id="cl-note" name="note" placeholder="${S.carPart === "engine" ? "e.g. Oil and filter changed" : S.carPart === "tires" ? "e.g. Winter tires on" : "e.g. Replaced"}" required autocomplete="off"></label>
      <div class="row2"><label class="f">Date<input id="cl-date" name="date" type="date" value="${today()}" required></label>
      <label class="f">Km (optional)<input id="cl-km" name="km" inputmode="numeric" autocomplete="off"></label></div>
      <button class="btn">Save</button></form>`;
  }
  if (s.type === "wishnew") body = `<h2>New item</h2><form data-form="wishadd">
      <label class="f">What do you need?<input id="wn-name" name="name" required autocomplete="off"></label>
      <label class="f">Rough price (optional)<input id="wn-price" name="price" inputmode="decimal" placeholder="e.g. 25" autocomplete="off"></label>
      <button class="btn">Add</button></form>`;
  if (s.type === "wishbought") {
    const w = S.wishes.find((x) => x.id === s.id);
    body = `<h2>Bought ${esc(w.name)}</h2><p class="muted" style="margin:0">Add it to your expenses?</p><form data-form="wishexp">
      <label class="f">Price you paid<input class="amount" id="wb-price" name="price" inputmode="decimal" placeholder="0,00 €" required autocomplete="off" value="${w.price == null ? "" : String(Number(w.price).toFixed(2)).replace(".", ",")}"></label>
      <button class="btn">Yes, add to expenses</button></form>
      <button class="btn ghost" data-act="wishnoexp">No, just cross it off</button>`;
  }
  if (s.type === "wish") {
    const w = S.wishes.find((x) => x.id === s.id);
    body = `<h2>Edit item</h2><form data-form="wishedit">
      <label class="f">What<input id="we-name" name="name" value="${esc(w.name)}" required autocomplete="off"></label>
      <label class="f">Rough price (optional)<input id="we-price" name="price" inputmode="decimal" value="${w.price == null ? "" : String(w.price).replace(".", ",")}" autocomplete="off"></label>
      <button class="btn">Save</button></form>
      <button class="btn danger" data-act="delwish" data-id="${w.id}">${s.confirm ? "Tap again to remove" : "Remove without buying"}</button>`;
  }
  if (s.type === "carlog") {
    const l = S.carLogs.find((x) => x.id === s.id);
    body = `<h2>${esc(l.note)}</h2><p class="muted">${CAR_PARTS[l.part]?.name || l.part} · ${fmtDate(l.done_on)}${l.km != null ? " · " + l.km.toLocaleString("sl-SI") + " km" : ""}</p>
      <button class="btn danger" data-act="delcarlog" data-id="${l.id}">${s.confirm ? "Tap again to delete" : "Delete"}</button>`;
  }
  if (s.type === "wo") {
    const w = S.wos.find((x) => x.id === s.id);
    body = `<h2>${esc(woLabel(w))}</h2><p class="muted">${fmtDay(w.done_on)} · ${mmss(w.total_s)}</p>
      <button class="btn danger" data-act="delwo" data-id="${w.id}">${s.confirm ? "Tap again to delete" : "Delete"}</button>`;
  }
  if (s.type === "reminders") {
    const st = S.push;
    const status = {
      on: `<p class="muted">Reminders are on for this phone.</p><button class="btn ghost" data-act="testpush">Send a test notification</button>`,
      off: `<button class="btn" data-act="pushon">Turn on reminders on this phone</button>`,
      blocked: `<p class="muted">Notifications are blocked for LukaAPP. Allow them in your phone's settings for this app or site, then come back here.</p>`,
      "ios-install": `<p class="muted">On iPhone, reminders work only from the home screen app: in Safari tap Share › Add to Home Screen, open LukaAPP from there and turn reminders on here.</p>`,
      unsupported: `<p class="muted">This browser can't show notifications. On Android use Chrome; on iPhone add LukaAPP to the home screen.</p>`,
    }[st] || "";
    body = `<h2>Reminders</h2>${store.mode === "cloud" ? status : `<p class="muted">Reminders need the online database.</p>`}
      ${S.pushErr ? `<p class="warn">${esc(S.pushErr)}</p>` : ""}
      <form data-form="reminders">
        <div class="f">Default for new events (before the event)${remindChecks(S.profile?.default_remind_mins)}</div>
        <p class="muted">All-day events count as 8:00.</p>
        <button class="btn">Save</button></form>`;
  }
  if (s.type === "profile") body = `<h2>Profile</h2>
    <form data-form="profile">
      <label class="f">Name<input id="pname" name="name" value="${esc(S.profile?.display_name || "")}" required></label>
      <label class="f">Monthly budget (optional)<input id="pbudget" name="budget" inputmode="decimal" value="${S.profile?.monthly_budget ?? ""}" placeholder="e.g. 900"></label>
      <button class="btn">Save</button></form>
    ${store.mode === "cloud" ? `<button class="btn ghost" data-act="signout">Switch profile / sign out</button>` : `<p class="muted">Profiles become available once the online database is connected.</p>`}`;
  return `<div class="scrim" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">${body}</div>`;
}

/* ---------- receipt scanning ---------- */
let tesseractLoading = null;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve();
  return (tesseractLoading ||= new Promise((ok, fail) => {
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
    sc.onload = ok; sc.onerror = () => { tesseractLoading = null; fail(new Error("Could not load text recognition. Check your internet connection.")); };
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
    sc.onerror = () => { pdfLoading = null; fail(new Error("Could not load the PDF reader. Check your internet connection.")); };
    document.head.appendChild(sc);
  }));
}
const isPdf = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
/** Returns { text } when the PDF has a text layer, otherwise { images } (one canvas per page). */
async function readPdf(file) {
  await loadPdfJs();
  const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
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

async function scanFiles(files) {
  S.sheet = null; S.screen = "scan"; S.scan = { pct: 0, step: "Starting…", error: null }; render();
  try {
    let text = "";
    const toOcr = [];
    for (const f of files) {
      if (!isPdf(f)) { toOcr.push(f); continue; }
      S.scan.step = "Opening PDF…"; render();
      const p = await readPdf(f);
      if (p.text) text += p.text; else toOcr.push(...p.images);
    }
    if (toOcr.length) {
      await loadTesseract();
      S.scan.step = "Preparing text recognition (first time takes a bit longer)…"; render();
      const worker = await window.Tesseract.createWorker("slv", 1, {
        logger: (m) => { if (m.status === "recognizing text") { S.scan.pct = Math.round(m.progress * 100); S.scan.step = "Reading receipt…"; updateScan(); } },
      });
      for (const f of toOcr) text += (await worker.recognize(f)).data.text + "\n";
      await worker.terminate();
    }
    const r = parseReceipt(text);
    if (!r.items.length) throw new Error("I couldn't find any items on this receipt. Try a sharper photo, a screenshot or a PDF from Lidl Plus.");
    const ruleFor = (name) => S.rules.find((x) => x.item_key === itemKey(name) && catById(x.category_id));
    S.review = {
      date: r.date || today(), receiptTotal: r.total,
      items: r.items.map((i) => { const rule = ruleFor(i.name); return { name: i.name, amount: i.amount, qty: i.qty || 1, category_id: rule?.category_id || "", isNew: !rule }; }),
    };
    S.screen = "review";
  } catch (e) { console.error(e); S.scan.error = e.message || String(e); }
  render();
}
function updateScan() { const el = document.getElementById("scan-pct"); if (el) { el.textContent = S.scan.pct + "%"; document.getElementById("scan-bar").style.width = S.scan.pct + "%"; } }

function scanView() {
  const sc = S.scan;
  if (sc.error) return `<h1>Scan receipt</h1><div class="card"><b>That didn't work</b><span class="muted">${esc(sc.error)}</span></div>
    <label class="btn" for="receipt-file" style="text-align:center">Try another file</label><button class="btn ghost" data-go="home">Back to home</button>`;
  return `<h1>Scan receipt</h1><div class="card"><span class="muted">${esc(sc.step)}</span><div class="big" id="scan-pct">${sc.pct}%</div><div class="bar"><i id="scan-bar" style="width:${sc.pct}%;background:var(--accent)"></i></div></div>
    <p class="muted">Everything happens on your phone. Nothing is sent anywhere.</p>`;
}

function reviewView() {
  const r = S.review;
  const sum = Math.round(r.items.reduce((a, i) => a + (Number(i.amount) || 0), 0) * 100) / 100;
  const missing = r.items.filter((i) => !i.category_id).length;
  const off = r.receiptTotal != null && Math.abs(sum - r.receiptTotal) > 0.01;
  const row = (i, idx) => `<div class="rv"><div class="rv-h"><b>${esc(i.name)}</b><input class="rv-amt" inputmode="decimal" data-ri="${idx}" data-rf="amount" value="${String(i.amount.toFixed ? i.amount.toFixed(2) : i.amount).replace(".", ",")}" aria-label="Amount for ${esc(i.name)}"><button class="rv-x" data-act="rvdel" data-i="${idx}" aria-label="Remove ${esc(i.name)}">×</button></div>
    <select data-ri="${idx}" data-rf="category_id" class="${!i.category_id ? "need" : ""}" aria-label="Category for ${esc(i.name)}"><option value="">Which category?</option>${catOptions(i.category_id)}</select></div>`;
  const news = r.items.map((i, idx) => [i, idx]).filter(([i]) => i.isNew), known = r.items.map((i, idx) => [i, idx]).filter(([i]) => !i.isNew);
  return `<button class="back" data-act="rvcancel">‹ Cancel</button>
  <h1>Check receipt</h1>
  <div class="card"><div class="row2"><label class="f">Date<input type="date" id="rv-date" data-rf="date" value="${r.date}"></label><div><span class="muted">Total</span><div class="big">${eur(sum)}</div></div></div>
    ${off ? `<span class="warn">The receipt says ${eur(r.receiptTotal)}. Some line may have been misread, so check the amounts below.</span>` : `<span class="muted">Matches the receipt total.</span>`}</div>
  ${news.length ? `<div class="label">New items · tell me the category once</div><div>${news.map(([i, idx]) => row(i, idx)).join("")}</div>` : ""}
  ${known.length ? `<div class="label">Known items</div><div>${known.map(([i, idx]) => row(i, idx)).join("")}</div>` : ""}
  <button class="btn" data-act="rvsave" ${missing ? "disabled" : ""}>${missing ? `Choose a category for ${missing} item${missing > 1 ? "s" : ""}` : `Save ${eur(sum)}`}</button>`;
}

async function saveReview() {
  const r = S.review;
  const items = r.items.filter((i) => Number(i.amount)).map((i) => ({ name: i.name, amount: Number(i.amount), qty: Number(i.qty) || 1, category_id: i.category_id }));
  const total = items.reduce((a, i) => a + i.amount, 0);
  const row = await store.addExpense({ spent_on: r.date, shop: "Lidl", total, note: null, source: "receipt" }, items);
  for (const i of items) {
    const k = itemKey(i.name), old = S.rules.find((x) => x.item_key === k);
    if (!old || old.category_id !== i.category_id) await store.setRule(k, i.category_id);
  }
  S.rules = await store.rules();
  row.items = items; S.exps.unshift(row); S.exps.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
  S.review = null; S.screen = "expenses"; toast(`Saved receipt · ${eur(total)}`);
}

/* ---------- render ---------- */
function render() {
  let html = "";
  if (S.screen === "auth") html = authView();
  else if (S.screen === "expenses") html = expensesView();
  else if (S.screen === "categories") html = categoriesView();
  else if (S.screen === "calendar") html = calendarView();
  else if (S.screen === "car") html = carView();
  else if (S.screen === "wish") html = wishView();
  else if (S.screen === "fitness") html = S.run ? runView() : S.cam ? camView() : fitnessView();
  else if (S.screen === "scan") html = scanView();
  else if (S.screen === "review") html = reviewView();
  else html = homeView();
  if (!["auth", "scan", "review", "fitness"].includes(S.screen) && !S.run && !S.cam) html += `<button class="fab" data-act="quick" aria-label="Log something">+</button>`;
  $app.innerHTML = html + sheetHTML() + `<input type="file" id="receipt-file" accept="image/*,application/pdf,.pdf" multiple hidden>`;
  const first = $app.querySelector(".sheet input.amount:not(#wb-price), #wn-name"); if (first) first.focus();
  syncBack();
}

/* phone back button: closes an open sheet, otherwise goes back to Home (instead of leaving the app) */
let skipPop = false;
function syncBack() {
  const want = !!S.sheet || !["home", "auth"].includes(S.screen);
  const have = !!history.state?.luka;
  if (want && !have) history.pushState({ luka: 1 }, "");
  else if (!want && have) { skipPop = true; history.back(); }
}
window.addEventListener("popstate", () => {
  if (skipPop) { skipPop = false; return; }
  if (S.run || S.cam) { history.pushState({ luka: 1 }, ""); return; } // timer / camera: use their Stop button
  if (S.sheet) S.sheet = null;
  else { if (S.screen === "review") S.review = null; S.screen = "home"; }
  render();
});

const parseAmount = (v) => Number(String(v).replace(/\s|€/g, "").replace(",", "."));

/* ---------- events ---------- */
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-go],[data-act],[data-period],[data-fin],[data-expand],[data-exp],[data-inc],[data-cat],[data-items],[data-mon],[data-day],[data-ev],[data-wo],[data-part],[data-carlog],[data-wish]"); if (!t) return;
  try {
    if (t.dataset.go === "car") await ensureCar();
    if (t.dataset.go) { S.screen = t.dataset.go; S.sheet = null; if (S.screen === "calendar") S.cal = calMonth(today()); window.scrollTo(0, 0); return render(); }
    if (t.dataset.period) { S.period = t.dataset.period; return render(); }
    if (t.dataset.fin) { S.fin = t.dataset.fin; return render(); }
    if (t.dataset.mon) { const d = new Date(S.cal.y, S.cal.m + +t.dataset.mon, 1); S.cal = calMonth(iso(d).slice(0, 7) === today().slice(0, 7) ? today() : iso(d)); return render(); }
    if (t.dataset.day) { S.cal.sel = t.dataset.day; return render(); }
    if (t.dataset.ev) { S.sheet = { type: "ev", id: t.dataset.ev }; return render(); }
    if (t.dataset.part) { S.carPart = t.dataset.part; return render(); }
    if (t.dataset.wish) { S.sheet = { type: "wish", id: t.dataset.wish }; return render(); }
    if (t.dataset.carlog) { S.sheet = { type: "carlog", id: t.dataset.carlog }; return render(); }
    if (t.dataset.wo) { S.sheet = { type: "wo", id: t.dataset.wo }; return render(); }
    if (t.dataset.inc) { S.sheet = { type: "inc", id: t.dataset.inc }; return render(); }
    if (t.dataset.expand) { S.expandCat = S.expandCat === t.dataset.expand ? null : t.dataset.expand; return render(); }
    if (t.dataset.items) { S.sheet = { type: "items", id: t.dataset.items, only: !!t.dataset.only }; return render(); }
    if (t.dataset.exp) { S.sheet = { type: "exp", id: t.dataset.exp }; return render(); }
    if (t.dataset.cat) { S.sheet = { type: "cat", id: t.dataset.cat }; return render(); }
    const a = t.dataset.act;
    if (a === "close") { S.sheet = null; return render(); }
    if (a === "quick") { // the + button only offers things for the screen you're on
      if (S.screen === "car") S.sheet = { type: "carlognew" };
      else if (S.screen === "wish") S.sheet = { type: "wishnew" };
      else if (S.screen === "calendar") S.sheet = { type: "ev", date: S.cal?.sel || today() };
      else S.sheet = { type: "quick", only: ["expenses", "categories"].includes(S.screen) ? "fin" : null };
      return render();
    }
    if (a === "rvcancel") { S.review = null; S.screen = "home"; return render(); }
    if (a === "rvdel") { S.review.items.splice(+t.dataset.i, 1); if (!S.review.items.length) { S.review = null; S.screen = "home"; } return render(); }
    if (a === "rvsave") { t.disabled = true; await saveReview(); return render(); }
    if (a === "newexp") { S.sheet = { type: "newexp", last: S.lastCat }; return render(); }
    if (a === "newev") { S.sheet = { type: "ev", date: t.dataset.date || today() }; return render(); }
    if (a === "newinc") { S.sheet = { type: "newinc" }; return render(); }
    if (a === "profile") { S.sheet = { type: "profile" }; return render(); }
    if (a === "soon") return toast("Coming in a later step");
    if (a === "authswap") { S.authMode = S.authMode === "up" ? "in" : "up"; return render(); }
    if (a === "signout") { await store.signOut(); S.sheet = null; S.screen = "auth"; return render(); }
    if (a === "delexp") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteExpense(t.dataset.id); S.exps = S.exps.filter((e) => e.id !== t.dataset.id); S.sheet = null; toast("Expense deleted"); return render();
    }
    if (a === "caredit") { S.sheet = { type: "caredit" }; return render(); }
    if (a === "carlognew") { S.sheet = { type: "carlognew" }; return render(); }
    if (a === "delcarlog") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteCarLog(t.dataset.id); S.carLogs = S.carLogs.filter((l) => l.id !== t.dataset.id); S.sheet = null; toast("Entry deleted"); return render();
    }
    if (a === "wishbought") {
      const w = S.wishes.find((x) => x.id === t.dataset.id); if (!w) return;
      S.sheet = { type: "wishbought", id: w.id }; return render();
    }
    if (a === "wishnoexp") { // crossed off without adding to expenses
      const id = S.sheet.id; await store.deleteWish(id); S.wishes = S.wishes.filter((x) => x.id !== id); S.sheet = null; toast("Crossed off"); return render();
    }
    if (a === "delwish") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteWish(t.dataset.id); S.wishes = S.wishes.filter((x) => x.id !== t.dataset.id); S.sheet = null; toast("Removed"); return render();
    }
    if (a === "todotick") {
      const td = S.todos.find((x) => x.id === t.dataset.id); td.done = t.checked; await store.updateTodo(td.id, { done: td.done }); return render();
    }
    if (a === "tododel") { await store.deleteTodo(t.dataset.id); S.todos = S.todos.filter((x) => x.id !== t.dataset.id); toast("To-do deleted"); return render(); }
    if (a === "preset") {
      const [l, hi, r] = t.dataset.p.split(",").map(Number);
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
      set("h-low", l); set("h-high", hi); set("h-rounds", r);
      document.querySelectorAll('[data-act="preset"]').forEach((b) => b.setAttribute("aria-pressed", b === t));
      document.getElementById("h-low").dispatchEvent(new Event("input", { bubbles: true })); return;
    }
    if (a === "reps") { startCam(t.dataset.ex); return; }
    if (a === "camcancel") { S.cam.session?.stop(); S.cam = null; return render(); }
    if (a === "camdone") {
      const ses = S.cam.session, kind = S.cam.kind; ses?.stop(); S.cam = null;
      if (ses && ses.reps > 0) {
        try { S.wos.unshift(await store.addWorkout({ done_on: today(), kind: "reps", exercise: kind, reps: ses.reps, total_s: Math.round(ses.secs) })); toast(`Saved ${ses.reps} reps`); }
        catch (e) { console.error(e); toast("Couldn't save"); }
      } else toast("No reps counted, nothing saved");
      return render();
    }
    if (a === "warmonly") { startRun({ kind: "warmup", warmup: true, low: 0, high: 0, rounds: 0 }); return; }
    if (a === "runpause") { const tm = S.run.timer; if (tm.paused) await tm.resume(); else await tm.pause(); document.getElementById("r-pause").textContent = tm.paused ? "Resume" : "Pause"; tm.tick(); return; }
    if (a === "runskip") { S.run.timer.skip(); return; }
    if (a === "runfloat") { try { await openPip(); toast("Now open your music app"); } catch (e) { console.error(e); toast("Floating timer isn't available on this phone"); } return; }
    if (a === "runstop") {
      if (!S.run.confirm) {
        S.run.confirm = true; t.textContent = "Tap again to stop";
        setTimeout(() => { if (S.run) { S.run.confirm = false; const b = document.querySelector('[data-act="runstop"]'); if (b) b.textContent = "‹ Stop"; } }, 3000);
        return;
      }
      S.run.timer.stop(); S.run = null; closePip(); toast("Stopped. Not saved."); return render();
    }
    if (a === "delwo") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteWorkout(t.dataset.id); S.wos = S.wos.filter((w) => w.id !== t.dataset.id); S.sheet = null; toast("Workout deleted"); return render();
    }
    if (a === "reminders") { S.sheet = { type: "reminders" }; return render(); }
    if (a === "pushon") { t.disabled = true; await turnOnPush(); return render(); }
    if (a === "testpush") {
      t.disabled = true;
      try { const r = await store.testPush(); S.pushErr = r?.sent ? null : "The test didn't go through" + (r?.errs?.length ? " (" + r.errs.join(", ") + ")" : "") + ". Tap Turn on again."; if (r?.sent) toast("Test notification sent"); if (!r?.sent) S.push = "off"; }
      catch (e) { S.pushErr = "Test failed: " + (e.message || e); }
      return render();
    }
    if (a === "stoprec") {
      if (!S.sheet.stop) { S.sheet.stop = true; return render(); }
      await store.deleteRecurring(t.dataset.id); S.recs = S.recs.filter((r) => r.id !== t.dataset.id);
      S.exps.forEach((e) => { if (e.recurring_id === t.dataset.id) e.recurring_id = null; });
      S.sheet = null; toast("Stopped repeating. Past expenses stay."); return render();
    }
    if (a === "delinc") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteIncome(t.dataset.id); S.incs = S.incs.filter((i) => i.id !== t.dataset.id); S.sheet = null; toast("Income deleted"); return render();
    }
    if (a === "delev") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteEvent(t.dataset.id); S.evs = S.evs.filter((e) => e.id !== t.dataset.id); S.sheet = null; toast("Event deleted"); return render();
    }
    if (a === "delcat") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteCategory(t.dataset.id); await load(); S.sheet = null; toast("Category deleted"); return render();
    }
  } catch (e) { console.error(e); toast(e.message || "Something went wrong"); }
});

document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  const f = ev.target, kind = f.dataset.form, data = Object.fromEntries(new FormData(f));
  const btn = f.querySelector("button"); if (btn) btn.disabled = true;
  try {
    if (kind === "exp") {
      const amount = parseAmount(data.amount);
      if (!(amount > 0)) { toast("Enter an amount, for example 12,50"); return; }
      const note = data.note.trim() || null;
      if (data.repeat && data.repeat !== "none") {
        S.recs.push(await store.addRecurring({ amount, category_id: data.category, note, start_date: data.date, repeat: data.repeat }));
        await catchUpRecurring(); S.exps = await store.expenses(null, null);
        S.lastCat = data.category; S.sheet = null;
        toast(data.date > today() ? `Repeats ${REPEATS[data.repeat].toLowerCase()} from ${fmtDate(data.date)}` : `Saved ${eur(amount)}, repeats ${REPEATS[data.repeat].toLowerCase()}`);
        return render();
      }
      const row = await store.addExpense({ spent_on: data.date, shop: null, total: amount, note, source: "manual" },
        [{ name: catLabel(data.category), amount, category_id: data.category }]);
      row.items = [{ name: catLabel(data.category), amount, category_id: data.category }];
      S.exps.unshift(row); S.exps.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
      S.lastCat = data.category; S.sheet = null; toast(`Saved ${eur(amount)}`);
    }
    if (kind === "inc") {
      const amount = parseAmount(data.amount);
      if (!(amount > 0)) { toast("Enter an amount, for example 1200"); return; }
      const row = await store.addIncome({ received_on: data.date, amount, category_id: data.category || null, note: data.note.trim() || null });
      S.incs.unshift(row); S.incs.sort((a, b) => b.received_on.localeCompare(a.received_on));
      S.lastInc = data.category; S.sheet = null; toast(`Saved income ${eur(amount)}`);
    }
    if (kind === "ev") {
      const ev = { title: data.title.trim(), on_date: data.date, at_time: data.time || null, repeat: data.repeat, remind_mins: readReminds(f) };
      if (!ev.title) { toast("Enter a title"); return; }
      if (S.sheet.id) { const row = await store.updateEvent(S.sheet.id, ev); S.evs = S.evs.map((e) => (e.id === S.sheet.id ? { ...e, ...ev, ...row } : e)); }
      else S.evs.push(await store.addEvent(ev));
      if (S.screen === "calendar") S.cal = calMonth(ev.on_date);
      S.sheet = null; toast("Event saved");
    }
    if (kind === "newtop") { const n = parents().length; await store.addCategory({ name: data.name.trim(), parent_id: null, color: "#5b6670", sort_order: n }); S.cats = await store.categories(); }
    if (kind === "newsub") { const p = catById(S.sheet.id); await store.addCategory({ name: data.name.trim(), parent_id: p.id, color: p.color, sort_order: kids(p.id).length }); S.cats = await store.categories(); S.sheet = null; toast("Subcategory added"); }
    if (kind === "rename") { await store.renameCategory(S.sheet.id, data.name.trim()); S.cats = await store.categories(); S.sheet = null; toast("Renamed"); }
    if (kind === "caredit") {
      const c = car(), k = S.carPart, vals = {};
      partFields(CAR_PARTS[k]).forEach((f) => { const v = (data[f] || "").trim(); if (v) vals[f] = v; });
      const parts = { ...(c.parts || {}), [k]: vals }, fields = { parts };
      if (k === "body" && data.__name?.trim()) fields.name = data.__name.trim();
      await store.updateCar(c.id, fields); Object.assign(c, fields); S.sheet = null; toast("Saved");
    }
    if (kind === "carlog") {
      const km = data.km.trim() ? parseInt(data.km.replace(/\D/g, ""), 10) : null;
      S.carLogs.unshift(await store.addCarLog({ car_id: car().id, part: S.carPart, done_on: data.date, km: Number.isFinite(km) ? km : null, note: data.note.trim() }));
      S.sheet = null; toast("Added to history");
    }
    if (kind === "wishexp") {
      const w = S.wishes.find((x) => x.id === S.sheet.id), amount = parseAmount(data.price);
      if (!(amount > 0)) { toast("Enter the price, for example 12,50"); return; }
      const cat = parents().find((c) => c.name === "Other")?.id || parents()[0]?.id || null, items = [{ name: w.name, amount, category_id: cat }];
      const row = await store.addExpense({ spent_on: today(), shop: null, total: amount, note: w.name, source: "manual" }, items);
      row.items = items; S.exps.unshift(row); S.exps.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
      await store.deleteWish(w.id); S.wishes = S.wishes.filter((x) => x.id !== w.id); S.sheet = null; toast(`Added ${eur(amount)} to expenses`);
    }
    if (kind === "wishadd" || kind === "wishedit") {
      const name = data.name.trim(); if (!name) return;
      const p = data.price.trim() ? parseAmount(data.price) : null;
      if (p != null && !(p >= 0)) { toast("Price like 12,50, or leave it empty"); return; }
      const w = { name, price: p };
      if (kind === "wishedit") { await store.updateWish(S.sheet.id, w); Object.assign(S.wishes.find((x) => x.id === S.sheet.id), w); S.sheet = null; toast("Saved"); }
      else { S.wishes.push(await store.addWish(w)); S.sheet = null; toast(`Added ${name}`); }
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
      if (!(cfg.low >= 0 && cfg.high >= 0 && cfg.low + cfg.high > 0 && cfg.rounds > 0 && cfg.rounds <= 99)) { toast("Enter seconds and rounds, for example 50, 20 and 8"); return; }
      try { localStorage.setItem(HIIT_KEY, JSON.stringify({ warmup: cfg.warmup, low: cfg.low, high: cfg.high, rounds: cfg.rounds })); } catch (e) {}
      startRun(cfg); return;
    }
    if (kind === "reminders") {
      S.profile = await store.updateProfile({ default_remind_mins: readReminds(f) });
      S.sheet = null; toast("Default reminder saved");
    }
    if (kind === "profile") {
      const b = data.budget.trim() ? parseAmount(data.budget) : null;
      S.profile = await store.updateProfile({ display_name: data.name.trim(), monthly_budget: Number.isFinite(b) ? b : null });
      S.sheet = null; toast("Profile saved");
    }
    if (kind === "auth") {
      if (S.authMode === "up") {
        const session = await store.signUp(data.email, data.password);
        if (!session) { toast("Check your email to confirm, then sign in"); S.authMode = "in"; return render(); }
      } else await store.signIn(data.email, data.password);
      await store.init(); await load(); S.screen = "home";
    }
    render();
  } catch (e) { console.error(e); toast(e.message || "Something went wrong"); }
  finally { if (btn) btn.disabled = false; }
});

document.addEventListener("change", (ev) => {
  if (ev.target.id === "receipt-file") { const files = [...ev.target.files]; if (files.length) scanFiles(files); return; }
  const rf = ev.target.dataset?.rf;
  if (rf && S.review) {
    if (rf === "date") S.review.date = ev.target.value || S.review.date;
    else { const it = S.review.items[+ev.target.dataset.ri]; it[rf] = rf === "amount" ? parseAmount(ev.target.value) || 0 : ev.target.value; }
    return render();
  }
  const r = ev.target.dataset?.range; if (!r || !ev.target.value) return;
  S[r] = ev.target.value;
  if (S.from && S.to && S.from > S.to) { if (r === "from") S.to = S.from; else S.from = S.to; }
  render();
});

/* ---------- start ---------- */
(async () => {
  try {
    if (store.mode === "cloud" && !(await store.init())) { S.screen = "auth"; return render(); }
    await load(); render();
  } catch (e) { console.error(e); $app.innerHTML = `<p class="empty">Could not load your data: ${esc(e.message)}</p>`; }
})();

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then((r) => r.update()).catch(() => {});
  // when a new version takes over, reload once so the newest app is shown
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloaded && navigator.serviceWorker.controller) { reloaded = true; location.reload(); } });
}
