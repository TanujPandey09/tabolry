// Tablory Production-Safe PWA Service Worker
// Security & Data-Integrity Guarantees:
// - NEVER caches /api/*, authenticated HTML, private restaurant data, orders, payments, or mutations.
// - NEVER queues offline orders or payments.
// - Serves the branded /offline fallback ONLY when a navigation request fails while offline.
// - Only caches immutable Next.js static chunks (/_next/static/*) and app icons (/icons/*).
// - Never force-reloads active restaurant tabs during updates; activates cleanly on user consent or next session.

const STATIC_CACHE = "tablory-static-v3";
const PRECACHE_URLS = [
  "/offline",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/assets/logo.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
      .then(() => {
        if (self.location.hostname === "localhost" || self.location.hostname === "127.0.0.1") {
          return self.skipWaiting();
        }
      })
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never intercept or cache API routes
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  // Navigation requests: ALWAYS network-first/network-only (never cache authenticated HTML).
  // Fall back to branded /offline screen only if the network is unreachable.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(async () => {
        const cachedOffline = await caches.match("/offline");
        if (cachedOffline) return cachedOffline;
        return new Response("Offline — please check your internet connection.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      })
    );
    return;
  }

  // Strictly bypass cache for dynamic/authenticated or public menu routes
  if (
    url.pathname.startsWith("/dashboard") ||
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/menu/") ||
    url.pathname.startsWith("/login") ||
    url.pathname.startsWith("/register") ||
    url.pathname.startsWith("/verify-email") ||
    url.pathname.startsWith("/forgot-password") ||
    url.pathname.startsWith("/reset-password")
  ) {
    return;
  }

  // Cache-first ONLY for immutable production Next.js hashed static chunks and static app icons.
  // Never cache /_next/static/ on localhost/127.0.0.1 so next dev / Turbopack HMR chunks stay fresh.
  const isLocalDev = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (
    (!isLocalDev && url.pathname.startsWith("/_next/static/")) ||
    url.pathname.startsWith("/icons/")
  ) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && res.status === 200 && res.type === "basic") {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        });
      })
    );
  }
});
