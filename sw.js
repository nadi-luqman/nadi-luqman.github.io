// يفتح التطبيق بلا إنترنت، ويبقي الملفات من نسخة واحدة. رقم النسخة تضعه أداة البناء
const BUILD = "20261226174034", CACHE = "luqman-" + BUILD;
const FILES = ["./", "app/app.js?v=" + BUILD, "app/app.css?v=" + BUILD, "logo.svg", "mark.svg", "mark-cream.svg", "bg-light.svg?v=" + BUILD, "bg-dark.svg?v=" + BUILD, "feather.svg?v=" + BUILD, "app-180.png", "app-192.png", "manifest.webmanifest"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, { cache: "reload" }))))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  if (u.searchParams.get("v") === BUILD) return e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
  // الشبكة البطيئة لا تؤخر الفتح: بعد أقل من ثانية تُفتح النسخة المحفوظة
  if (e.request.mode === "navigate") { const net = fetch(e.request); return e.respondWith(Promise.race([net, new Promise(r => setTimeout(r, 700))]).catch(() => null).then(r => r || caches.match("./")).then(r => r || net)); }
  e.respondWith(fetch(e.request).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./"))));
});
