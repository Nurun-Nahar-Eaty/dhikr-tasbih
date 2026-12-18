const CACHE_VERSION = "tasbih-pwa-v1.4-20261218-050337";
const OFFLINE_URL = "./offline.html";

const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./fonts/UthmanicHafs1Ver18.woff2",
  "./js/storage.js",
  "./js/audio-haptics.js",
  "./js/tasbih-beads.js",
  "./js/svg-scenes.js",
  "./js/views.js",
  "./js/app.js",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./data/app-config.json",
  "./data/asmaul_husna_99.json",
  "./data/dhikr.json",
  "./data/game-modes.json",
  "./data/reflection.json",
  "./data/tasbih-beads.json",
  "./data/visual-themes.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) =>
        Promise.all(
          PRECACHE_ASSETS.map((asset) =>
            fetch(new Request(asset, { cache: "reload" })).then((response) => {
              if (!response.ok) {
                throw new Error(`Failed to precache ${asset}: ${response.status}`);
              }
              return cache.put(asset, response);
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION)
            .map((staleKey) => caches.delete(staleKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    // Best-effort cache for optional external fonts while keeping offline fast
    if (url.hostname.includes("fonts.googleapis.com") || url.hostname.includes("fonts.gstatic.com")) {
      event.respondWith(
        caches.match(request).then((cached) => {
          if (cached) return cached;
          return fetch(request)
            .then((response) => {
              if (response && response.ok) {
                const clone = response.clone();
                caches.open(CACHE_VERSION).then((cache) => cache.put(request, clone));
              }
              return response;
            })
            .catch(() => new Response("", { status: 408 }));
        })
      );
    }
    return;
  }

  // Navigation requests: serve cached shell first, fallback to network then offline.html
  if (request.mode === "navigate") {
    event.respondWith(
      caches.match("./index.html").then((cachedShell) => {
        if (cachedShell) {
          fetch(request)
            .then((res) => {
              if (res && res.ok) {
                caches.open(CACHE_VERSION).then((c) => c.put("./index.html", res.clone()));
              }
            })
            .catch(() => {});
          return cachedShell;
        }
        return fetch(request).catch(() => caches.match(OFFLINE_URL));
      })
    );
    return;
  }

  // Cache-first for all static assets & local JSON datasets with stale-while-revalidate refresh
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    })
  );
});
