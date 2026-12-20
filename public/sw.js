const CACHE_NAME = "anywhere-hub-shell-v56-theme-logo";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=20261220-theme-logo",
  "./app.js?v=20261220-obsidian",
  "./manifest.webmanifest?v=logo-obsidian",
  "./report-worker.js",
  "./startup-selector.css?v=20261206-ui-v3",
  "./lib/startup-core.mjs",
  "./lib/startup-selector.mjs?v=20261015-routing-fix2",
  "./lib/module-package.mjs",
  "./lib/community.mjs?v=4",
  "./icons/startup-ads.png",
  "./lib/arrs.mjs",
  "./lib/attribution.mjs",
  "./lib/bundle-names.mjs",
  "./lib/normalize.mjs",
  "./lib/parser.mjs",
  "./lib/zip.mjs",
  "./icons/anywhere-hub-mark.svg?v=logo-obsidian",
  "./icons/anywhere-hub-mark-light.svg?v=logo-porcelain",
  "./icons/anywhere-hub-180.png?v=logo-obsidian",
  "./icons/anywhere-hub-192.png?v=logo-obsidian",
  "./icons/anywhere-hub-512.png?v=logo-obsidian",
  "./icons/anywhere-hub-maskable.svg?v=logo-obsidian",
  "./icons/anywhere-hub-maskable-512.png?v=logo-obsidian",
];

function putInCache(request, response) {
  if (!response || !response.ok) return Promise.resolve();
  const copy = response.clone();
  return caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
}

function staleWhileRevalidate(event) {
  const network = fetch(event.request)
    .then((response) => {
      if (response.ok) return putInCache(event.request, response).then(() => response);
      return response;
    })
    .catch(() => null);

  event.waitUntil(network);
  event.respondWith(
    caches.match(event.request).then((cached) => cached || network.then((res) => res || Response.error()))
  );
}

function networkFirst(event) {
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith("anywhere-hub-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.searchParams.has("t")) return;

  if (url.origin === self.location.origin) {
    // 仅对只读目录快照 API 启用 SWR，确保二次进站图标与列表 0ms 瞬出且后台静默更新
    if (url.pathname === "/api/catalog/common" || url.pathname === "/api/catalog/mitm") {
      staleWhileRevalidate(event);
      return;
    }
    if (url.pathname.startsWith("/api/")) return;
    if (event.request.mode === "navigate") {
      networkFirst(event);
      return;
    }
    staleWhileRevalidate(event);
    return;
  }

  if (url.hostname === "raw.githubusercontent.com") {
    // 具体规则/模块源码与常用规则索引走 SWR，详情与首屏命中缓存时 0ms 返回并后台校验更新
    if (/\.(?:amod|amrs|arrs)$/i.test(url.pathname) || /\/rules\/common\/index\.json$/i.test(url.pathname)) {
      staleWhileRevalidate(event);
      return;
    }
    networkFirst(event);
    return;
  }

  if (url.hostname === "api.github.com") {
    networkFirst(event);
  }
});
