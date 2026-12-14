const CACHE = "compras-v6";
const SHELL = [
  "./",
  "./index.html",
  "./site.webmanifest",
  "./favicon.ico",
  "./favicon.svg",
  "./favicon-96x96.png",
  "./apple-touch-icon.png",
  "./web-app-manifest-192x192.png",
  "./web-app-manifest-512x512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Dados do Supabase não passam pelo cache: o app guarda a lista localmente.
  if (url.hostname.endsWith("supabase.co")) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Com internet: pega a versão mais nova e atualiza o cache.
      const res = await fetch(req);
      if (res && res.status === 200) {
        cache.put(req, res.clone());
      }
      return res;
    } catch (e) {
      // Sem internet: usa o que está guardado, ignorando ?v=... no endereço.
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === "navigate") {
        const page = await cache.match("./index.html", { ignoreSearch: true });
        if (page) return page;
      }
      return Response.error();
    }
  })());
});
