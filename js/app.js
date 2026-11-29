import { createStore } from "./store.js?v=5";

const store = createStore();
const $app = document.getElementById("app");
const S = { screen: "home", period: "month", sheet: null, expandCat: null, profile: null, cats: [], exps: [], authMode: "in" };

const ICON = {
  cal: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  exp: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="2" y="6" width="20" height="13" rx="3"/><path d="M2 10h20M6 15h4"/></svg>',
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
  lastyear: ["Last 12 months", () => { const d = new Date(); return [iso(new Date(d.getFullYear() - 1, d.getMonth(), d.getDate() + 1)), today()]; }],
  custom: ["Choose dates", () => [S.from || iso(new Date(new Date().getFullYear(), new Date().getMonth(), 1)), S.to || today()]],
};

const catById = (id) => S.cats.find((c) => c.id === id);
const topOf = (id) => { let c = catById(id); while (c && c.parent_id) c = catById(c.parent_id); return c; };
const parents = () => S.cats.filter((c) => !c.parent_id).sort((a, b) => a.sort_order - b.sort_order);
const kids = (pid) => S.cats.filter((c) => c.parent_id === pid).sort((a, b) => a.sort_order - b.sort_order);
const catLabel = (id) => { const c = catById(id); if (!c) return "Uncategorised"; const p = c.parent_id && catById(c.parent_id); return p ? `${p.name} › ${c.name}` : c.name; };

// One-time switch from the first (long) category list to LL's chosen list.
// Keeps Food and Other, turns Fuel into the top-level Gas category, removes the rest.
async function migrateOldCategories() {
  const top = (n) => S.cats.find((c) => !c.parent_id && c.name === n);
  if (!top("Transport") && !top("Home supplies")) return false;
  const food = top("Food"), other = top("Other");
  const fuel = S.cats.find((c) => c.name === "Fuel");
  if (fuel) await store.updateCategory(fuel.id, { parent_id: null, name: "Gas", color: "#c7772a", sort_order: 1 });
  for (const c of S.cats.filter((c) => !c.parent_id && ![food?.id, other?.id, fuel?.id].includes(c.id))) await store.deleteCategory(c.id);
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

async function load() {
  S.profile = await store.getProfile();
  S.cats = await store.categories();
  if (await migrateOldCategories()) S.cats = await store.categories();
  S.exps = await store.expenses(null, null);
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

/* ---------- screens ---------- */
function header(title, sub) {
  const initial = esc((S.profile?.display_name || "M")[0].toUpperCase());
  return `<div class="top"><div><small>${esc(sub)}</small><h1>${esc(title)}</h1></div><button class="avatar" data-act="profile" aria-label="Profile">${initial}</button></div>`;
}

function homeView() {
  const [f, t] = PERIODS.month[1]();
  const month = inRange(f, t), spent = sum(month);
  const budget = Number(S.profile?.budget ?? S.profile?.monthly_budget) || 0;
  const last = S.exps[0];
  const d = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return `${header("Today", d)}
  ${store.mode === "local" ? `<div class="banner">Demo mode: data is saved only on this device until the online database is connected.</div>` : ""}
  <div class="minirow">
    <button class="mini" data-act="soon" aria-disabled="true"><span class="dot c-cal">${ICON.cal}</span>Calendar</button>
    <button class="mini" data-go="expenses"><span class="dot c-exp">${ICON.exp}</span>Expenses</button>
    <button class="mini" data-act="soon" aria-disabled="true"><span class="dot c-fit">${ICON.fit}</span>Fitness</button>
  </div>
  <div class="label">At a glance</div>
  <div class="list">
    <button class="line" data-go="expenses"><span class="dot c-exp">${ICON.exp}</span>
      <span class="txt"><b>${budget ? `${eur(Math.max(budget - spent, 0))} left` : `${eur(spent)} spent`}</b><span>${budget ? `${eur(spent)} of ${eur(budget)} this month` : "This month"}</span></span>
      <span class="val">${budget ? Math.round((spent / budget) * 100) + "%" : ""}</span></button>
    <button class="line" data-go="expenses"><span class="dot c-exp">${ICON.exp}</span>
      <span class="txt"><b>${last ? esc(catLabel(last.items?.[0]?.category_id)) : "No expenses yet"}</b><span>${last ? "Last expense · " + fmtDay(last.spent_on) : "Tap + to add your first one"}</span></span>
      <span class="val">${last ? eur(last.total) : ""}</span></button>
    <div class="line" style="cursor:default"><span class="dot c-cal">${ICON.cal}</span><span class="txt"><b>Calendar</b><span>Coming in a later step</span></span></div>
    <div class="line" style="cursor:default"><span class="dot c-fit">${ICON.fit}</span><span class="txt"><b>Fitness</b><span>Coming in a later step</span></span></div>
  </div>`;
}

function expensesView() {
  const [, fn] = PERIODS[S.period];
  const [f, t] = fn();
  const label = S.period === "custom" ? `${fmtDate(f)} – ${fmtDate(t)}` : PERIODS[S.period][0];
  const list = inRange(f, t);
  const total = sum(list);
  const { sub, top } = byCategory(list);
  const budget = Number(S.profile?.monthly_budget) || 0;
  const tops = parents().map((p) => ({ p, v: top[p.id] || 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  if (top.none) tops.push({ p: { id: "none", name: "Uncategorised", color: "#8a8f8c" }, v: top.none });
  const max = Math.max(...tops.map((x) => x.v), 1);
  return `<button class="back" data-go="home">‹ Home</button>
  <div class="top"><h1>Expenses</h1><button class="chip" data-go="categories">Categories</button></div>
  <div class="chips" role="group" aria-label="Period">${Object.entries(PERIODS).map(([k, [l]]) => `<button class="chip" data-period="${k}" aria-pressed="${k === S.period}">${l}</button>`).join("")}</div>
  ${S.period === "custom" ? `<div class="row2"><label class="f">From<input type="date" id="from" data-range="from" value="${f}" max="${t}"></label><label class="f">To<input type="date" id="to" data-range="to" value="${t}" min="${f}"></label></div>` : ""}
  <div class="card"><span class="muted">${label}</span><div class="big">${eur(total)}</div>
    ${S.period === "month" && budget ? `<div class="bar"><i style="width:${Math.min(100, (total / budget) * 100)}%"></i></div><span class="muted">${eur(budget)} monthly budget</span>` : ""}</div>
  <div class="label">By category</div>
  <div>${tops.length ? tops.map(({ p, v }) => {
      const open = S.expandCat === p.id;
      const subs = p.id === "none" ? [] : [p, ...kids(p.id)].map((c) => ({ c, v: sub[c.id] || 0 })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
      return `<button class="cat-row" data-expand="${p.id}" aria-expanded="${open}"><div class="h"><span><span class="swatch" style="background:${esc(p.color)}"></span>${esc(p.name)}</span><span class="val">${eur(v)}</span></div>
        <div class="bar"><i style="width:${(v / max) * 100}%;background:${esc(p.color)}"></i></div></button>
        ${open ? subs.map(({ c, v: sv }) => `<div class="cat-row sub"><div class="h"><span>${c.id === p.id ? "General" : esc(c.name)}</span><span class="val">${eur(sv)}</span></div></div>`).join("") : ""}`;
    }).join("") : `<p class="empty">Nothing spent in this period yet.</p>`}</div>
  <div class="label">Expenses</div>
  <div class="list">${list.length ? list.map((e) => `<button class="line" data-exp="${e.id}"><span class="txt"><b>${esc(e.items?.length === 1 ? catLabel(e.items[0].category_id) : e.shop || "Receipt")}</b><span>${fmtDay(e.spent_on)}${e.note ? " · " + esc(e.note) : ""}${e.items?.length > 1 ? " · " + e.items.length + " items" : ""}</span></span><span class="val">${eur(e.total)}</span></button>`).join("") : `<p class="empty">No expenses in this period.</p>`}</div>`;
}

function categoriesView() {
  return `<button class="back" data-go="expenses">‹ Expenses</button>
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
  if (s.type === "quick") body = `<h2>Log something</h2>
    <button class="opt" data-act="newexp"><span class="dot c-exp">${ICON.exp}</span>New expense</button>
    <button class="opt" disabled><span class="dot c-exp">${ICON.exp}</span>Scan receipt <span class="muted">(next step)</span></button>
    <button class="opt" disabled><span class="dot c-cal">${ICON.cal}</span>New event <span class="muted">(later)</span></button>
    <button class="opt" disabled><span class="dot c-fit">${ICON.fit}</span>New workout <span class="muted">(later)</span></button>`;
  if (s.type === "newexp") {
    const food = kids(parents().find((p) => p.name === "Food")?.id)[0] || parents()[0];
    body = `<h2>New expense</h2><form data-form="exp">
      <input class="amount" id="amount" name="amount" inputmode="decimal" placeholder="0,00 €" required autocomplete="off">
      <label class="f">Category<select id="category" name="category">${catOptions(s.last || food?.id)}</select></label>
      <label class="f">Date<input id="date" name="date" type="date" value="${today()}" required></label>
      <label class="f">Note (optional)<input id="note" name="note"></label>
      <button class="btn">Save expense</button></form>`;
  }
  if (s.type === "exp") {
    const e = S.exps.find((x) => x.id === s.id);
    body = `<h2>${eur(e.total)}</h2><p class="muted">${fmtDay(e.spent_on)}${e.note ? " · " + esc(e.note) : ""}</p>
      <div class="list">${(e.items || []).map((i) => `<div class="line"><span class="txt"><b>${esc(i.name)}</b><span>${esc(catLabel(i.category_id))}</span></span><span class="val">${eur(i.amount)}</span></div>`).join("")}</div>
      <button class="btn danger" data-act="delexp" data-id="${e.id}">${s.confirm ? "Tap again to delete" : "Delete expense"}</button>`;
  }
  if (s.type === "cat") {
    const c = catById(s.id);
    body = `<h2>${esc(c.name)}</h2>
      <form data-form="rename" class="inline"><input id="rename" name="name" value="${esc(c.name)}" required><button class="btn">Rename</button></form>
      ${c.parent_id ? "" : `<form data-form="newsub" class="inline"><input id="newsub" name="name" placeholder="New subcategory" required><button class="btn">Add</button></form>`}
      <button class="btn danger" data-act="delcat" data-id="${c.id}">${s.confirm ? "Tap again to delete" + (c.parent_id ? "" : " (with subcategories)") : "Delete category"}</button>`;
  }
  if (s.type === "profile") body = `<h2>Profile</h2>
    <form data-form="profile">
      <label class="f">Name<input id="pname" name="name" value="${esc(S.profile?.display_name || "")}" required></label>
      <label class="f">Monthly budget (optional)<input id="pbudget" name="budget" inputmode="decimal" value="${S.profile?.monthly_budget ?? ""}" placeholder="e.g. 900"></label>
      <button class="btn">Save</button></form>
    ${store.mode === "cloud" ? `<button class="btn ghost" data-act="signout">Switch profile / sign out</button>` : `<p class="muted">Profiles become available once the online database is connected.</p>`}`;
  return `<div class="scrim" data-act="close"></div><div class="sheet" role="dialog" aria-modal="true">${body}</div>`;
}

/* ---------- render ---------- */
function render() {
  let html = "";
  if (S.screen === "auth") html = authView();
  else if (S.screen === "expenses") html = expensesView();
  else if (S.screen === "categories") html = categoriesView();
  else html = homeView();
  if (S.screen !== "auth") html += `<button class="fab" data-act="quick" aria-label="Log something">+</button>`;
  $app.innerHTML = html + sheetHTML();
  const first = $app.querySelector(".sheet input.amount"); if (first) first.focus();
}

const parseAmount = (v) => Number(String(v).replace(/\s|€/g, "").replace(",", "."));

/* ---------- events ---------- */
document.addEventListener("click", async (ev) => {
  const t = ev.target.closest("[data-go],[data-act],[data-period],[data-expand],[data-exp],[data-cat]"); if (!t) return;
  try {
    if (t.dataset.go) { S.screen = t.dataset.go; S.sheet = null; window.scrollTo(0, 0); return render(); }
    if (t.dataset.period) { S.period = t.dataset.period; return render(); }
    if (t.dataset.expand) { S.expandCat = S.expandCat === t.dataset.expand ? null : t.dataset.expand; return render(); }
    if (t.dataset.exp) { S.sheet = { type: "exp", id: t.dataset.exp }; return render(); }
    if (t.dataset.cat) { S.sheet = { type: "cat", id: t.dataset.cat }; return render(); }
    const a = t.dataset.act;
    if (a === "close") { S.sheet = null; return render(); }
    if (a === "quick") { S.sheet = { type: "quick" }; return render(); }
    if (a === "newexp") { S.sheet = { type: "newexp", last: S.lastCat }; return render(); }
    if (a === "profile") { S.sheet = { type: "profile" }; return render(); }
    if (a === "soon") return toast("Coming in a later step");
    if (a === "authswap") { S.authMode = S.authMode === "up" ? "in" : "up"; return render(); }
    if (a === "signout") { await store.signOut(); S.sheet = null; S.screen = "auth"; return render(); }
    if (a === "delexp") {
      if (!S.sheet.confirm) { S.sheet.confirm = true; return render(); }
      await store.deleteExpense(t.dataset.id); S.exps = S.exps.filter((e) => e.id !== t.dataset.id); S.sheet = null; toast("Expense deleted"); return render();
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
      const row = await store.addExpense({ spent_on: data.date, shop: null, total: amount, note: data.note.trim() || null, source: "manual" },
        [{ name: catLabel(data.category), amount, category_id: data.category }]);
      row.items = [{ name: catLabel(data.category), amount, category_id: data.category }];
      S.exps.unshift(row); S.exps.sort((a, b) => b.spent_on.localeCompare(a.spent_on));
      S.lastCat = data.category; S.sheet = null; toast(`Saved ${eur(amount)}`);
    }
    if (kind === "newtop") { const n = parents().length; await store.addCategory({ name: data.name.trim(), parent_id: null, color: "#5b6670", sort_order: n }); S.cats = await store.categories(); }
    if (kind === "newsub") { const p = catById(S.sheet.id); await store.addCategory({ name: data.name.trim(), parent_id: p.id, color: p.color, sort_order: kids(p.id).length }); S.cats = await store.categories(); S.sheet = null; toast("Subcategory added"); }
    if (kind === "rename") { await store.renameCategory(S.sheet.id, data.name.trim()); S.cats = await store.categories(); S.sheet = null; toast("Renamed"); }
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
