// Data layer. Two backends with the same API:
//  - "cloud": Supabase (online database, one profile per signed-in user)
//  - "local": browser storage, used when config.js has no Supabase keys (demo / offline testing)

export const DEFAULT_CATEGORIES = [
  ["Food", "#1f7a5a", ["Meat", "Dairy", "Drinks", "Carbs", "Spices", "Sweets", "Fruit/veggies"]],
  ["Gas", "#c7772a", []],
  ["Rent", "#3d6fd1", []],
  ["Supplies", "#9b59b6", []],
  ["Other", "#8a8f8c", []],
];
// Income categories are kept apart from expense ones (categories.kind = 'income').
export const INCOME_CATEGORIES = [["Salary", "#1f7a5a"], ["Other", "#8a8f8c"]];

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
const money = (n) => Math.round(Number(n) * 100) / 100;

function seedRows(profileId) {
  const rows = [];
  DEFAULT_CATEGORIES.forEach(([name, color, subs], i) => {
    const id = uid();
    rows.push({ id, profile_id: profileId, parent_id: null, name, color, sort_order: i });
    subs.forEach((s, j) => rows.push({ id: uid(), profile_id: profileId, parent_id: id, name: s, color, sort_order: j }));
  });
  INCOME_CATEGORIES.forEach(([name, color], i) => rows.push({ id: uid(), profile_id: profileId, parent_id: null, name, color, sort_order: i, kind: "income" }));
  return rows;
}

/* ---------------- local backend ---------------- */
class LocalStore {
  constructor() {
    this.mode = "local";
    this.key = "lukaapp-local-v1";
    let d = null;
    try { d = JSON.parse(localStorage.getItem(this.key)); } catch (e) {}
    this.d = d || { profile: { id: "local", display_name: "Me", currency: "EUR", monthly_budget: null }, categories: [], expenses: [], items: [], rules: [], incomes: [], events: [], recurring: [], workouts: [], todos: [], cars: [], carLogs: [], wishes: [] };
    this.d.incomes ||= []; // older saved demo data has no incomes yet
    this.d.events ||= []; // ...nor events
    this.d.recurring ||= []; // ...nor recurring expenses
    this.d.workouts ||= []; // ...nor workouts
    this.d.todos ||= []; // ...nor to-dos
    this.d.cars ||= []; this.d.carLogs ||= []; this.d.wishes ||= []; // ...nor the car
    this.d.jarDeps ||= []; this.d.jarRecs ||= []; this.d.lidl ||= []; // food jar: only used when d.jar is set (demo/tests)
    if (!this.d.categories.length) { this.d.categories = seedRows("local"); this.save(); }
  }
  save() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch (e) {} }
  async session() { return { user: { id: "local", email: null } }; }
  async getProfile() { return this.d.profile; }
  async updateProfile(p) { Object.assign(this.d.profile, p); this.save(); return this.d.profile; }
  async categories() { return [...this.d.categories]; }
  async addCategory(c) { const row = { id: uid(), profile_id: "local", sort_order: 99, ...c }; this.d.categories.push(row); this.save(); return row; }
  async renameCategory(id, name) { const c = this.d.categories.find(x => x.id === id); if (c) c.name = name; this.save(); }
  async updateCategory(id, fields) { const c = this.d.categories.find(x => x.id === id); if (c) Object.assign(c, fields); this.save(); }
  async deleteCategory(id) {
    const ids = new Set([id, ...this.d.categories.filter(c => c.parent_id === id).map(c => c.id)]);
    this.d.categories = this.d.categories.filter(c => !ids.has(c.id));
    this.d.items.forEach(i => { if (ids.has(i.category_id)) i.category_id = null; });
    this.d.rules = this.d.rules.filter(r => !ids.has(r.category_id));
    this.d.incomes.forEach(i => { if (ids.has(i.category_id)) i.category_id = null; });
    this.save();
  }
  async expenses(from, to) {
    return this.d.expenses.filter(e => (!from || e.spent_on >= from) && (!to || e.spent_on <= to))
      .map(e => ({ ...e, items: this.d.items.filter(i => i.expense_id === e.id) }))
      .sort((a, b) => (b.spent_on + b.created_at).localeCompare(a.spent_on + a.created_at));
  }
  async addExpense(e, items) {
    const row = { id: uid(), profile_id: "local", source: "manual", created_at: new Date().toISOString(), ...e, total: money(e.total) };
    this.d.expenses.push(row);
    items.forEach(i => this.d.items.push({ id: uid(), expense_id: row.id, profile_id: "local", ...i, amount: money(i.amount) }));
    this.save(); return row;
  }
  async deleteExpense(id) { this.d.expenses = this.d.expenses.filter(e => e.id !== id); this.d.items = this.d.items.filter(i => i.expense_id !== id); this.d.jarDeps = this.d.jarDeps.filter(d => d.expense_id !== id); this.save(); }
  async incomes() { return [...this.d.incomes].sort((a, b) => (b.received_on + b.created_at).localeCompare(a.received_on + a.created_at)); }
  async addIncome(i) { const row = { id: uid(), profile_id: "local", created_at: new Date().toISOString(), ...i, amount: money(i.amount) }; this.d.incomes.push(row); this.save(); return row; }
  async deleteIncome(id) { this.d.incomes = this.d.incomes.filter(i => i.id !== id); this.save(); }
  async events() { return [...this.d.events]; }
  async addEvent(e) { const row = { id: uid(), profile_id: "local", created_at: new Date().toISOString(), ...e }; this.d.events.push(row); this.save(); return row; }
  async updateEvent(id, fields) { const e = this.d.events.find(x => x.id === id); if (e) Object.assign(e, fields); this.save(); return e; }
  async deleteEvent(id) { this.d.events = this.d.events.filter(e => e.id !== id); this.save(); }
  async cars() { return [...this.d.cars]; }
  async addCar(c) { const row = { id: uid(), profile_id: "local", name: "My car", parts: {}, created_at: new Date().toISOString(), ...c }; this.d.cars.push(row); this.save(); return row; }
  async updateCar(id, fields) { const c = this.d.cars.find(x => x.id === id); if (c) Object.assign(c, fields); this.save(); }
  async carLogs() { return [...this.d.carLogs]; }
  async addCarLog(l) { const row = { id: uid(), profile_id: "local", created_at: new Date().toISOString(), ...l }; this.d.carLogs.push(row); this.save(); return row; }
  async deleteCarLog(id) { this.d.carLogs = this.d.carLogs.filter(l => l.id !== id); this.save(); }
  async wishes() { return [...this.d.wishes]; }
  async myFoods() { return [...(this.d.myFoods ||= [])]; }
  async addMyFood(x) { const row = { id: uid(), profile_id: "local", created_at: new Date().toISOString(), ...x }; (this.d.myFoods ||= []).push(row); this.save(); return row; }
  async deleteMyFood(id) { this.d.myFoods = (this.d.myFoods ||= []).filter((r) => r.id !== id); this.save(); }
  async foodPhoto() { return { error: "offline" }; }
  async foodLog(from) { return [...(this.d.food ||= [])].filter((r) => r.eaten_on >= from).sort((a, b) => a.created_at.localeCompare(b.created_at)); }
  async addFood(x) { const row = { id: uid(), profile_id: "local", created_at: new Date().toISOString(), ...x }; (this.d.food ||= []).push(row); this.save(); return row; }
  async deleteFood(id) { this.d.food = (this.d.food ||= []).filter((r) => r.id !== id); this.save(); }
  async needs() { return [...(this.d.needs ||= [])].sort((a, b) => a.sort_order - b.sort_order); }
  async updateNeed(id, fields) { const x = (this.d.needs ||= []).find((i) => i.id === id); if (x) Object.assign(x, fields); this.save(); }
  async ideas() { return [...(this.d.ideas ||= [])].sort((a, b) => b.created_at.localeCompare(a.created_at)); }
  async addIdea(x) { const row = { id: uid(), profile_id: "local", created_at: new Date().toISOString(), ...x }; (this.d.ideas ||= []).push(row); this.save(); return row; }
  async updateIdea(id, fields) { const x = (this.d.ideas ||= []).find((i) => i.id === id); if (x) Object.assign(x, fields); this.save(); }
  async deleteIdea(id) { this.d.ideas = (this.d.ideas || []).filter((i) => i.id !== id); this.save(); }
  async news() { return [...(this.d.news ||= [])].sort((a, b) => b.day.localeCompare(a.day) || a.sort - b.sort); }
  async setNewsVerdict(id, verdict) { const x = (this.d.news ||= []).find((n) => n.id === id); if (x) x.verdict = verdict; this.save(); }
  async updateNews(id, fields) { const x = (this.d.news ||= []).find((n) => n.id === id); if (x) Object.assign(x, fields); this.save(); }
  async aiItems() { return [...(this.d.ai ||= [])].sort((a, b) => b.day.localeCompare(a.day) || b.score - a.score); }
  async updateAi(id, fields) { const x = (this.d.ai ||= []).find((n) => n.id === id); if (x) Object.assign(x, fields); this.save(); }
  async studyExams() { return [...(this.d.studyExams ||= [])]; }
  async studyDocs() { return [...(this.d.studyDocs ||= [])]; }
  async studyDoc(id) { return (this.d.studyDocs || []).find((d) => d.id === id); }
  async mail() { return { items: [], lastCheck: null }; }
  async work() { return { leads: [], lastCheck: null }; }
  async setWorkStatus() {}
  async moveWork() {}
  async setWorkFill() {}
  async prepWork() { return null; }
  async salesSite() { throw new Error("offline"); }
  async a1Check() { throw new Error("offline"); }
  async setWorkSale() {}
  async markMailSeen() {}
  async deleteMail() {}
  async addWish(w) { const row = { id: uid(), profile_id: "local", created_at: new Date().toISOString(), ...w }; this.d.wishes.push(row); this.save(); return row; }
  async updateWish(id, fields) { const w = this.d.wishes.find(x => x.id === id); if (w) Object.assign(w, fields); this.save(); }
  async deleteWish(id) { this.d.wishes = this.d.wishes.filter(w => w.id !== id); this.save(); }
  // bot: coins + buy lines (demo copy)
  async botCoins() { return [...(this.d.botCoins ||= [])]; }
  async addBotCoin(c) { const row = { id: uid(), profile_id: "local", dca_above: 0, created_at: new Date().toISOString(), ...c }; (this.d.botCoins ||= []).push(row); this.save(); return row; }
  async updateBotCoin(id, fields) { const c = (this.d.botCoins ||= []).find(x => x.id === id); if (c) Object.assign(c, fields); this.save(); }
  async deleteBotCoin(id) { this.d.botCoins = (this.d.botCoins || []).filter(c => c.id !== id); this.d.botLines = (this.d.botLines || []).filter(l => l.bot_coin_id !== id); this.d.botZones = (this.d.botZones || []).filter(z => z.bot_coin_id !== id); this.save(); }
  async botLines() { return [...(this.d.botLines ||= [])]; }
  async addBotLine(l) { const row = { id: uid(), profile_id: "local", amount: 0, dca: 0, created_at: new Date().toISOString(), ...l }; (this.d.botLines ||= []).push(row); this.save(); return row; }
  async updateBotLine(id, fields) { const l = (this.d.botLines ||= []).find(x => x.id === id); if (l) Object.assign(l, fields); this.save(); }
  async deleteBotLine(id) { this.d.botLines = (this.d.botLines || []).filter(l => l.id !== id); this.save(); }
  async botZones() { return [...(this.d.botZones ||= [])]; }
  async addBotZone(z) { const row = { id: uid(), profile_id: "local", lo: null, hi: null, amount: 0, created_at: new Date().toISOString(), ...z }; (this.d.botZones ||= []).push(row); this.save(); return row; }
  async updateBotZone(id, fields) { const z = (this.d.botZones ||= []).find(x => x.id === id); if (z) Object.assign(z, fields); this.save(); }
  async deleteBotZone(id) { this.d.botZones = (this.d.botZones || []).filter(z => z.id !== id); this.save(); }
  async botTrades() { return [...(this.d.botTrades ||= [])]; }
  async botStatus() { return this.d.botStatus || null; }
  async botLive() { return null; } // real money needs the online database
  async botLiveOrders() { return []; }
  async setBotLiveMode() {}
  async runBotLive() {}
  async todos() { return [...this.d.todos]; }
  async addTodo(t) { const row = { id: uid(), profile_id: "local", done: false, created_at: new Date().toISOString(), ...t }; this.d.todos.push(row); this.save(); return row; }
  async updateTodo(id, fields) { const t = this.d.todos.find(x => x.id === id); if (t) Object.assign(t, fields); this.save(); }
  async deleteTodo(id) { this.d.todos = this.d.todos.filter(t => t.id !== id); this.save(); }
  async workouts() { return [...this.d.workouts].sort((a, b) => b.created_at.localeCompare(a.created_at)); }
  async addWorkout(w) { const row = { id: uid(), profile_id: "local", created_at: new Date().toISOString(), ...w }; this.d.workouts.push(row); this.save(); return row; }
  async deleteWorkout(id) { this.d.workouts = this.d.workouts.filter(w => w.id !== id); this.save(); }
  async recurring() { return [...this.d.recurring]; }
  async addRecurring(r) { const row = { id: uid(), profile_id: "local", created_at: new Date().toISOString(), last_done: null, ...r, amount: money(r.amount) }; this.d.recurring.push(row); this.save(); return row; }
  async updateRecurring(id, fields) { const r = this.d.recurring.find(x => x.id === id); if (r) Object.assign(r, fields); this.save(); }
  async deleteRecurring(id) { this.d.recurring = this.d.recurring.filter(r => r.id !== id); this.d.expenses.forEach(e => { if (e.recurring_id === id) e.recurring_id = null; }); this.save(); }
  async rules() { return [...this.d.rules]; }
  async setRule(item_key, category_id) {
    const r = this.d.rules.find(x => x.item_key === item_key);
    if (r) r.category_id = category_id; else this.d.rules.push({ id: uid(), profile_id: "local", item_key, category_id });
    this.save();
  }
  async jar() { return this.d.jar || null; }
  async jarDeposits() { return [...this.d.jarDeps].sort((a, b) => b.on_date.localeCompare(a.on_date)); }
  async addJarDeposit(x) { const row = { id: uid(), profile_id: "local", created_at: new Date().toISOString(), ...x, amount: money(x.amount) }; this.d.jarDeps.push(row); this.save(); return row; }
  async jarReceipts() { return [...this.d.jarRecs].sort((a, b) => b.spent_on.localeCompare(a.spent_on)); }
  async addJarReceipt(x) { const row = { id: uid(), added_by: "local", created_at: new Date().toISOString(), ...x, total: money(x.total) }; this.d.jarRecs.push(row); this.save(); return row; }
  async updateJarReceipt(id, fields) { const r = this.d.jarRecs.find(x => x.id === id); if (r) Object.assign(r, fields); this.save(); }
  async jarPayers() { return [...(this.d.jarPayers || [])]; }
  async setJarPayers(jarId, rows) { this.d.jarPayers = [...(this.d.jarPayers || []).filter(x => !rows.some(r => r.item_key === x.item_key)), ...rows]; this.save(); }
  async lidlInbox() { return this.d.lidl.filter(r => r.status === "new" || r.status === "person").sort((a, b) => b.spent_on.localeCompare(a.spent_on)); }
  async decideLidl(id, fields) { const r = this.d.lidl.find(x => x.id === id); if (r) Object.assign(r, fields); this.save(); }
  async lidlStatus() { return this.d.lidlStatus || null; }
  async lidlRefresh() { return this.d.lidlRefresh || "started"; }
  async addSparReceipt(r) {
    if (this.d.jarRecs.some((x) => x.ext_id === r.ext)) return "known";
    await this.addJarReceipt({ ext_id: r.ext, shop: "Spar", spent_on: r.on, total: r.total, items: r.items, state: "new" }); return "booked";
  }
  async hasPush() { return false; }
  async savePush() { throw new Error("Reminders need the online database"); }
  async testPush() {}
  async signOut() {}
}

/* ---------------- cloud backend (Supabase) ---------------- */
class CloudStore {
  constructor(url, key) {
    this.mode = "cloud";
    this.sb = window.supabase.createClient(url, key);
  }
  async session() {
    const { data, error } = await this.sb.auth.getSession();
    if (error && error.name === "AuthRetryableFetchError") throw error; // offline: still signed in
    return data.session;
  }
  async signIn(email, password) { const { error } = await this.sb.auth.signInWithPassword({ email, password }); if (error) throw error; }
  async signUp(email, password) {
    const { data, error } = await this.sb.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname } }); if (error) throw error;
    return data.session; // null when email confirmation is required
  }
  async signOut() { await this.sb.auth.signOut(); }
  // forgotten password: Supabase mails a link back to the app; opening it signs in and the app asks for a new password
  async resetPassword(email) { const { error } = await this.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); if (error) throw error; }
  async setPassword(password) { const { error } = await this.sb.auth.updateUser({ password }); if (error) throw error; }
  get userId() { return this._uid; }
  async init() {
    const s = await this.session(); if (!s) return false;
    this._uid = s.user.id;
    let { data: p } = await this.sb.from("profiles").select("*").eq("id", this._uid).maybeSingle();
    if (!p) {
      const r = await this.sb.from("profiles").insert({ id: this._uid, display_name: (s.user.email || "Me").split("@")[0] }).select().single();
      if (r.error) throw r.error; p = r.data;
      const seeded = seedRows(this._uid);
      // insert parents first, then children
      const e1 = await this.sb.from("categories").insert(seeded.filter(c => !c.parent_id)); if (e1.error) throw e1.error;
      const e2 = await this.sb.from("categories").insert(seeded.filter(c => c.parent_id)); if (e2.error) throw e2.error;
    }
    this._p0 = p;
    return true;
  }
  async q(p) { const { data, error } = await p; if (error) throw error; return data; }
  takeProfile() { const p = this._p0; this._p0 = null; return p; } // the profile init() just read, used once on start
  async getProfile() { return this.q(this.sb.from("profiles").select("*").eq("id", this._uid).single()); }
  async updateProfile(p) { return this.q(this.sb.from("profiles").update(p).eq("id", this._uid).select().single()); }
  async categories() { return this.q(this.sb.from("categories").select("*").order("sort_order")); }
  async addCategory(c) { return this.q(this.sb.from("categories").insert({ profile_id: this._uid, sort_order: 99, ...c }).select().single()); }
  async renameCategory(id, name) { await this.q(this.sb.from("categories").update({ name }).eq("id", id)); }
  async updateCategory(id, fields) { await this.q(this.sb.from("categories").update(fields).eq("id", id)); }
  async deleteCategory(id) { await this.q(this.sb.from("categories").delete().eq("id", id)); }
  async expenses(from, to) {
    let q = this.sb.from("expenses").select("*, items:expense_items(*)").order("spent_on", { ascending: false }).order("created_at", { ascending: false });
    if (from) q = q.gte("spent_on", from);
    if (to) q = q.lte("spent_on", to);
    return this.q(q);
  }
  async addExpense(e, items) {
    const row = await this.q(this.sb.from("expenses").insert({ profile_id: this._uid, ...e, total: money(e.total) }).select().single());
    if (items.length) await this.q(this.sb.from("expense_items").insert(items.map(i => ({ ...i, amount: money(i.amount), expense_id: row.id, profile_id: this._uid }))));
    return row;
  }
  async deleteExpense(id) { await this.q(this.sb.from("expenses").delete().eq("id", id)); }
  async incomes() { return this.q(this.sb.from("incomes").select("*").order("received_on", { ascending: false }).order("created_at", { ascending: false })); }
  async addIncome(i) { return this.q(this.sb.from("incomes").insert({ profile_id: this._uid, ...i, amount: money(i.amount) }).select().single()); }
  async deleteIncome(id) { await this.q(this.sb.from("incomes").delete().eq("id", id)); }
  async events() { return this.q(this.sb.from("events").select("*").order("on_date")); }
  async addEvent(e) { return this.q(this.sb.from("events").insert({ profile_id: this._uid, ...e }).select().single()); }
  async updateEvent(id, fields) { return this.q(this.sb.from("events").update(fields).eq("id", id).select().single()); }
  async deleteEvent(id) { await this.q(this.sb.from("events").delete().eq("id", id)); }
  async cars() { return this.q(this.sb.from("cars").select("*").order("created_at")); }
  async addCar(c) { return this.q(this.sb.from("cars").insert({ profile_id: this._uid, ...c }).select().single()); }
  async updateCar(id, fields) { await this.q(this.sb.from("cars").update(fields).eq("id", id)); }
  async carLogs() { return this.q(this.sb.from("car_logs").select("*").order("done_on", { ascending: false })); }
  async addCarLog(l) { return this.q(this.sb.from("car_logs").insert({ profile_id: this._uid, ...l }).select().single()); }
  async deleteCarLog(id) { await this.q(this.sb.from("car_logs").delete().eq("id", id)); }
  async wishes() { return this.q(this.sb.from("wish_items").select("*").order("created_at")); }
  async myFoods() { return this.q(this.sb.from("my_foods").select("*").order("created_at")); }
  async addMyFood(x) { return this.q(this.sb.from("my_foods").insert({ profile_id: this._uid, ...x }).select().single()); }
  async deleteMyFood(id) { await this.q(this.sb.from("my_foods").delete().eq("id", id)); }
  async foodPhoto(body) { const { data, error } = await this.sb.functions.invoke("food-photo", { body }); if (error) throw error; return data; }
  async foodLog(from) { return this.q(this.sb.from("food_log").select("*").gte("eaten_on", from).order("created_at")); }
  async addFood(x) { return this.q(this.sb.from("food_log").insert({ profile_id: this._uid, ...x }).select().single()); }
  async deleteFood(id) { await this.q(this.sb.from("food_log").delete().eq("id", id)); }
  async needs() { return this.q(this.sb.from("coach_needs").select("*").order("sort_order")); }
  async updateNeed(id, fields) { await this.q(this.sb.from("coach_needs").update(fields).eq("id", id)); }
  async ideas() { return this.q(this.sb.from("ideas").select("*").order("created_at", { ascending: false })); }
  async addIdea(x) { return this.q(this.sb.from("ideas").insert({ profile_id: this._uid, ...x }).select().single()); }
  async updateIdea(id, fields) { await this.q(this.sb.from("ideas").update(fields).eq("id", id)); }
  async deleteIdea(id) { await this.q(this.sb.from("ideas").delete().eq("id", id)); }
  async news() { return this.q(this.sb.from("news_items").select("*").order("day", { ascending: false }).order("sort").limit(150)); }
  async setNewsVerdict(id, verdict) { await this.q(this.sb.from("news_items").update({ verdict }).eq("id", id)); }
  async updateNews(id, fields) { await this.q(this.sb.from("news_items").update(fields).eq("id", id)); }
  async aiItems() { return this.q(this.sb.from("ai_items").select("*").eq("removed", false).order("day", { ascending: false }).order("score", { ascending: false }).order("title").limit(300)); }
  async updateAi(id, fields) { await this.q(this.sb.from("ai_items").update(fields).eq("id", id)); }
  async studyExams() { return this.q(this.sb.from("study_exams").select("*").order("at", { ascending: true, nullsFirst: false })); }
  async studyDocs() { return this.q(this.sb.from("study_docs").select("id,exam_id,title,sort,created_at").order("sort")); }
  async studyDoc(id) { return this.q(this.sb.from("study_docs").select("*").eq("id", id).single()); }
  // Inbox: mails Claude picked out at the 8/10/12 checks (written server-side); the app only reads them and marks them seen
  async mail() {
    const items = await this.q(this.sb.from("mail_items").select("*").order("received_at", { ascending: false }).limit(60));
    const chk = await this.q(this.sb.from("mail_checks").select("last_check_at").maybeSingle());
    return { items, lastCheck: chk?.last_check_at || null };
  }
  async deleteMail(id) { await this.q(this.sb.from("mail_items").delete().eq("id", id)); }
  // Work (Delo): customers to call, written by Claude's check of the sales calendar; the app only changes the status
  async work() {
    const leads = await this.q(this.sb.from("work_leads").select("*").not("status", "in", "(sold,declined)").order("call_at", { ascending: true, nullsFirst: false }));
    const chk = await this.q(this.sb.from("work_checks").select("last_check_at").maybeSingle());
    return { leads, lastCheck: chk?.last_check_at || null };
  }
  // new call time: status "in progress", and clear notified_at so the 2-hour reminder fires again for the new time
  async moveWork(id, callAt) { await this.q(this.sb.from("work_leads").update({ status: "busy", call_at: callAt, notified_at: null, updated_at: new Date().toISOString() }).eq("id", id)); }
  async setWorkStatus(id, status) { await this.q(this.sb.from("work_leads").update({ status, updated_at: new Date().toISOString() }).eq("id", id)); }
  async prepWork(id) { const at = new Date().toISOString(); await this.q(this.sb.from("work_leads").update({ prep_at: at, updated_at: at }).eq("id", id)); return at; }
  async setWorkSale(id, sale) { await this.q(this.sb.from("work_leads").update({ sale, updated_at: new Date().toISOString() }).eq("id", id)); }
  async salesSite(body) { const { data, error } = await this.sb.functions.invoke("sales-site", { body }); if (error) throw error; return data; }
  async a1Check(body) { const { data, error } = await this.sb.functions.invoke("a1-check", { body }); if (error) throw error; return data; }
  async setWorkFill(id, filled) { await this.q(this.sb.from("work_leads").update({ filled, updated_at: new Date().toISOString() }).eq("id", id)); }
  async markMailSeen(ids) { if (ids.length) await this.q(this.sb.from("mail_items").update({ seen_at: new Date().toISOString() }).in("id", ids)); }
  async addWish(w) { return this.q(this.sb.from("wish_items").insert({ profile_id: this._uid, ...w }).select().single()); }
  async updateWish(id, fields) { await this.q(this.sb.from("wish_items").update(fields).eq("id", id)); }
  async deleteWish(id) { await this.q(this.sb.from("wish_items").delete().eq("id", id)); }
  async botCoins() { return this.q(this.sb.from("bot_coins").select("*").order("created_at")); }
  async addBotCoin(c) { return this.q(this.sb.from("bot_coins").insert({ profile_id: this._uid, ...c }).select().single()); }
  async updateBotCoin(id, fields) { await this.q(this.sb.from("bot_coins").update(fields).eq("id", id)); }
  async deleteBotCoin(id) { await this.q(this.sb.from("bot_coins").delete().eq("id", id)); }
  async botLines() { return this.q(this.sb.from("bot_lines").select("*").order("price", { ascending: false })); }
  async addBotLine(l) { return this.q(this.sb.from("bot_lines").insert({ profile_id: this._uid, ...l }).select().single()); }
  async updateBotLine(id, fields) { await this.q(this.sb.from("bot_lines").update(fields).eq("id", id)); }
  async deleteBotLine(id) { await this.q(this.sb.from("bot_lines").delete().eq("id", id)); }
  // DCA zones: a price range (lo..hi, null = open) and a monthly DCA amount
  async botZones() { return this.q(this.sb.from("bot_zones").select("*").order("created_at")); }
  async addBotZone(z) { return this.q(this.sb.from("bot_zones").insert({ profile_id: this._uid, ...z }).select().single()); }
  async updateBotZone(id, fields) { await this.q(this.sb.from("bot_zones").update(fields).eq("id", id)); }
  async deleteBotZone(id) { await this.q(this.sb.from("bot_zones").delete().eq("id", id)); }
  async botTrades() { return this.q(this.sb.from("bot_trades").select("*").order("created_at", { ascending: false })); }
  async botStatus() { const { data } = await this.sb.from("bot_status").select("*").maybeSingle(); return data || null; }
  // real money on Gate: the row exists only for a profile with a Gate key; the app may switch it only to off or dry
  async botLive() { const { data } = await this.sb.from("bot_live").select("*").maybeSingle(); return data || null; }
  async botLiveOrders() { return this.q(this.sb.from("bot_live_orders").select("*").order("created_at", { ascending: false }).limit(50)); }
  async setBotLiveMode(mode) { const { error } = await this.sb.from("bot_live").update({ mode, updated_at: new Date().toISOString() }).eq("profile_id", this._uid); if (error) throw error; }
  async runBotLive() { const { error } = await this.sb.functions.invoke("bot-live", { body: {} }); if (error) throw error; }
  async todos() { return this.q(this.sb.from("todos").select("*").order("on_date").order("sort_order")); }
  async addTodo(t) { return this.q(this.sb.from("todos").insert({ profile_id: this._uid, ...t }).select().single()); }
  async updateTodo(id, fields) { await this.q(this.sb.from("todos").update(fields).eq("id", id)); }
  async deleteTodo(id) { await this.q(this.sb.from("todos").delete().eq("id", id)); }
  async workouts() { return this.q(this.sb.from("workouts").select("*").order("created_at", { ascending: false }).limit(200)); }
  async addWorkout(w) { return this.q(this.sb.from("workouts").insert({ profile_id: this._uid, ...w }).select().single()); }
  async deleteWorkout(id) { await this.q(this.sb.from("workouts").delete().eq("id", id)); }
  async recurring() { return this.q(this.sb.from("recurring_expenses").select("*")); }
  async addRecurring(r) { return this.q(this.sb.from("recurring_expenses").insert({ profile_id: this._uid, ...r, amount: money(r.amount) }).select().single()); }
  async updateRecurring(id, fields) { await this.q(this.sb.from("recurring_expenses").update(fields).eq("id", id)); }
  async deleteRecurring(id) { await this.q(this.sb.from("recurring_expenses").delete().eq("id", id)); }
  // food jar shared with another profile (linked by hand in the database, see migrations/food_jar.sql)
  async jar() {
    const people = await this.q(this.sb.rpc("jar_people"));
    if (!people?.length) return null;
    const [j] = await this.q(this.sb.from("jars").select("start_on").eq("id", people[0].jar_id));
    return { id: people[0].jar_id, start: j?.start_on || "", people: people.filter(p => p.jar_id === people[0].jar_id) };
  }
  async jarDeposits(jarId) { return this.q(this.sb.from("jar_deposits").select("*").eq("jar_id", jarId).order("on_date", { ascending: false }).order("created_at", { ascending: false })); }
  async addJarDeposit(x) { return this.q(this.sb.from("jar_deposits").insert({ profile_id: this._uid, ...x, amount: money(x.amount) }).select().single()); }
  async jarReceipts(jarId) { return this.q(this.sb.from("jar_receipts").select("*").eq("jar_id", jarId).order("spent_on", { ascending: false }).order("created_at", { ascending: false })); }
  async addJarReceipt(x) { return this.q(this.sb.from("jar_receipts").insert({ added_by: this._uid, ...x, total: money(x.total) }).select().single()); }
  async updateJarReceipt(id, fields) { await this.q(this.sb.from("jar_receipts").update({ ...fields, reviewed_by: this._uid, reviewed_at: new Date().toISOString() }).eq("id", id)); }
  // who pays which item, learned from your answers (who = null: shared)
  async jarPayers(jarId) { return this.q(this.sb.from("jar_item_payers").select("item_key, who").eq("jar_id", jarId)); }
  async setJarPayers(jarId, rows) { if (rows.length) await this.q(this.sb.from("jar_item_payers").upsert(rows.map(r => ({ jar_id: jarId, ...r, updated_at: new Date().toISOString() })), { onConflict: "jar_id,item_key" })); }
  // Lidl Plus receipts imported by the server (function lidl-import) waiting for a decision, plus ones decided for a person
  async lidlInbox(jarId) { return this.q(this.sb.from("lidl_inbox").select("*").eq("jar_id", jarId).in("status", ["new", "person"]).order("spent_on", { ascending: false })); }
  async decideLidl(id, fields) { await this.q(this.sb.from("lidl_inbox").update({ ...fields, decided_by: this._uid, decided_at: new Date().toISOString() }).eq("id", id)); }
  async lidlStatus() { return this.q(this.sb.from("lidl_import_status").select("*").maybeSingle()); }
  async addSparReceipt(r) { return this.q(this.sb.rpc("jar_add_receipt", { p_ext: r.ext, p_on: r.on, p_total: r.total, p_items: r.items })); }
  async lidlRefresh() { return this.q(this.sb.rpc("lidl_refresh")); } // "started", "recent" (checked in the last 10 minutes) or "off"
  async hasPush(endpoint) { return (await this.q(this.sb.from("push_subscriptions").select("id").eq("profile_id", this._uid).eq("endpoint", endpoint))).length > 0; }
  async savePush(p) { await this.q(this.sb.from("push_subscriptions").upsert({ profile_id: this._uid, ...p }, { onConflict: "endpoint" })); }
  async testPush() { const { data, error } = await this.sb.functions.invoke("send-reminders", { body: { test: true } }); if (error) throw error; return data; }
  async rules() { return this.q(this.sb.from("item_rules").select("*")); }
  async setRule(item_key, category_id) {
    await this.q(this.sb.from("item_rules").upsert({ profile_id: this._uid, item_key, category_id }, { onConflict: "profile_id,item_key" }));
  }
}

export function createStore() {
  const cfg = window.LUKA_CONFIG || {};
  if (cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase) return new CloudStore(cfg.supabaseUrl, cfg.supabaseAnonKey);
  return new LocalStore();
}
