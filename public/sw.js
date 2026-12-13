/* NOMORE Service Worker
 * Security rule: Cache ONLY the public application shell and explicitly
 * permitted static assets. NEVER cache private media, signed URLs,
 * or authenticated API/HTML responses.
 */

const CACHE_NAME = "nomore-shell-v2";
const SHARE_INBOX_CACHE = "nomore-share-inbox";
const SHELL_ASSETS = [
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME && key !== SHARE_INBOX_CACHE)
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
  const { request } = event;
  const url = new URL(request.url);

  // Handle Web Share Target POST from Android Gallery / Files
  if (
    request.method === "POST" &&
    url.origin === self.location.origin &&
    url.pathname === "/share-target"
  ) {
    event.respondWith(
      (async () => {
        try {
          const formData = await request.formData();
          const files = formData.getAll("media");
          const shareCache = await caches.open(SHARE_INBOX_CACHE);

          // Clear any stale unconsumed items first
          const existing = await shareCache.keys();
          await Promise.all(existing.map((req) => shareCache.delete(req)));

          let index = 0;
          for (const entry of files) {
            if (entry instanceof File && entry.size > 0) {
              const headers = new Headers({
                "Content-Type": entry.type || "application/octet-stream",
                "X-Share-Filename": encodeURIComponent(entry.name || `shared-${index}`),
              });
              await shareCache.put(
                new Request(`/__nomore_shared__/${Date.now()}-${index}`),
                new Response(entry, { headers })
              );
              index += 1;
            }
          }
        } catch {
          // Proceed to /share-target even if empty
        }
        return Response.redirect("/share-target", 303);
      })()
    );
    return;
  }

  if (request.method !== "GET") return;

  // Never intercept cross-origin requests (R2/B2 signed URLs, Supabase APIs, etc.)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never cache API routes or auth callbacks
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) {
    return;
  }

  // Static Next.js build assets & icons: cache-first
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  // Navigation requests: network-first, fallback to /offline when offline
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cachedOffline = await caches.match("/offline");
        return (
          cachedOffline ||
          new Response("You are offline. Reconnect to access NOMORE.", {
            status: 503,
            headers: { "Content-Type": "text/plain" },
          })
        );
      })
    );
  }
});
