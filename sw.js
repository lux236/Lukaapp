// Service worker: lets the app be installed, open fast and open offline.
const CACHE = "lukaapp-v127";
const SHELL = ["./", "manifest.json", "icon.svg", "icon-192.png", "apple-touch-icon.png", "assistant.html", "manifest-assistant.json", "icon-assistant.svg"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
const CDN = "lukaapp-cdn"; // pinned library/font files from other sites: kept across versions
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== CDN).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Speed (2026-12-15): the page itself (index.html / assistant.html) is network first, so a new version is seen
// right away. Every other own file (js, css, icons) comes straight from this version's cache, so opening the app
// doesn't wait for ~15 checks over mobile data. CACHE is renamed on every release (the ?v= bump), which empties it.
// Library and font files from the CDNs are pinned to a version, so they are cache first too.
const CDN_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];
const cacheFirst = (req, name) => caches.match(req).then((hit) => hit || fetch(req).then((r) => {
  if (r.ok || r.type === "opaque") { const copy = r.clone(); caches.open(name).then((c) => c.put(req, copy)); }
  return r;
}));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (u.origin !== location.origin) { if (CDN_HOSTS.includes(u.hostname)) e.respondWith(cacheFirst(e.request, CDN)); return; }
  if (e.request.mode === "navigate" || u.pathname.endsWith(".html") || u.pathname.endsWith("/") || u.pathname.endsWith("sw.js")) {
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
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
