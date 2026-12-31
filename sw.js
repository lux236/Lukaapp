// Service worker: lets the app be installed, open fast and open offline.
const CACHE = "lukaapp-v166";
const SHELL = ["./", "manifest.json", "icon.svg", "icon-192.png", "apple-touch-icon.png",
  "config.js?v=139", "css/app.css?v=164", "js/app.js?v=166", "js/voice.js?v=140", "js/bot.js?v=121", "js/botchart.js?v=121", "js/carguide.js?v=121", "js/charts.js?v=121", "js/dragon.js?v=146", "js/food.js?v=136", "js/foodpics.js?v=135", "js/hiit.js?v=121", "js/i18n.js?v=166", "js/receipt.js?v=164", "js/reps.js?v=121", "js/store.js?v=166", "js/train.js?v=121", "img/splash/logo.webp", "img/home/planets.webp", "img/home/dragon.webp", "img/home/dragon-body.webp", "img/home/dragon-whiskers.webp", "img/home/dragon-map.png"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())));
const SHARED = "lukaapp-shared"; // what another app shared, until the page reads it
const CDN = "lukaapp-cdn"; // pinned library/font files from other sites: kept across versions
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== CDN && k !== SHARED).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Speed (2026-12-22): everything, the page included, opens straight from this version's cache, with no waiting for
// the network. sw.js is checked on every open; a new version downloads in the background and shows at the next open.
// On every release bump CACHE and the ?v= numbers (here, in the html files and in js/app.js imports).
// Library and font files from the CDNs are pinned to a version, so they are cache first too.
const CDN_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];
const cacheFirst = (req, name) => caches.match(req).then((hit) => hit || fetch(req).then((r) => {
  if (r.ok || r.type === "opaque") { const copy = r.clone(); caches.open(name).then((c) => c.put(req, copy)); }
  return r;
}));
// Android share menu > Lukaverse (manifest share_target): keep it, then open the app
async function shared(req) {
  try {
    const f = await req.formData(), files = f.getAll("files").filter((x) => x.size && x.size < 15e6), c = await caches.open(SHARED);
    for (const k of await c.keys()) await c.delete(k);
    await Promise.all(files.map((x, i) => c.put(`shared/${i}`, new Response(x, { headers: { "Content-Type": x.type, "X-Name": encodeURIComponent(x.name || "") } }))));
    const text = [...new Set([f.get("title"), f.get("text"), f.get("url")].map((x) => (x || "").trim()).filter(Boolean))].join("\n");
    await c.put("shared/info", new Response(JSON.stringify({ text, files: files.length })));
  } catch (err) { console.error("share", err); }
  return Response.redirect(new URL("./?shared=1", self.registration.scope).href, 303);
}
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method === "POST" && u.href === new URL("./share", self.registration.scope).href) return e.respondWith(shared(e.request));
  if (e.request.method !== "GET") return;
  if (u.origin !== location.origin) { if (CDN_HOSTS.includes(u.hostname)) e.respondWith(cacheFirst(e.request, CDN)); return; }
  if (e.request.mode === "navigate" || u.pathname.endsWith(".html") || u.pathname.endsWith("/") || u.pathname.endsWith("sw.js")) {
    if (u.pathname.endsWith("sw.js")) return;
    const page = /\/(index\.html)?$/.test(u.pathname) ? "./" : e.request;
    e.respondWith(caches.open(CACHE).then((c) => c.match(page)).then((hit) => hit || fetch(e.request)));
    return;
  }
  e.respondWith(cacheFirst(e.request, CACHE));
});

// calendar reminders sent by the server (supabase/functions/send-reminders)
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch (_) { d = { title: "Lukaverse", body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || "Lukaverse", { body: d.body || "", tag: d.tag, icon: "icon-192.png", badge: "icon.svg" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => x.url.startsWith(self.registration.scope));
    return c ? c.focus() : self.clients.openWindow(self.registration.scope);
  }));
});
