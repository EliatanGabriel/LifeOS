/* Service worker minimalista e seguro.
   - NÃO cacheia chunks/assets da app (evita servir código velho / "module factory not available").
   - Só mostra página offline quando uma navegação falha sem rede. */
const OFFLINE_URL = "/offline.html";
const CACHE = "lifeos-offline-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll([OFFLINE_URL])).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (event.request.mode !== "navigate") return; // só intercepta navegações
  event.respondWith(
    fetch(event.request).catch(() => caches.match(OFFLINE_URL).then((r) => r || Response.error()))
  );
});
