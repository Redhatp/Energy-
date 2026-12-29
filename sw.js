// sw.js — عامل الخدمة: تخزين مسبق لكل الملفات + تنظيف الكاش القديم + عمل كامل دون إنترنت
const CACHE_VERSION = "energy-gym-v1.0.0-3";
const CACHE_PREFIX = "energy-gym-";
const PRECACHE_URLS = [
  "./index.html",
  "./README.md",
  "./css/styles.css",
  "./data/customer-example.csv",
  "./data/customer-example.json",
  "./data/customer-field-mapping.json",
  "./icons/apple-touch-icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg",
  "./js/app.js",
  "./js/core/audit.js",
  "./js/core/auth.js",
  "./js/core/backup.js",
  "./js/core/context.js",
  "./js/core/crypto.js",
  "./js/core/entities.js",
  "./js/core/events.js",
  "./js/core/exporters.js",
  "./js/core/migrations.js",
  "./js/core/permissions.js",
  "./js/core/registry.js",
  "./js/core/repository.js",
  "./js/core/storage.js",
  "./js/core/sync.js",
  "./js/core/util.js",
  "./js/modules/branches/domain.js",
  "./js/modules/branches/module.js",
  "./js/modules/branches/repository.js",
  "./js/modules/branches/seed.js",
  "./js/modules/branches/views.js",
  "./js/modules/dashboard/module.js",
  "./js/modules/expenses/module.js",
  "./js/modules/expenses/repository.js",
  "./js/modules/expenses/seed.js",
  "./js/modules/expenses/views.js",
  "./js/modules/inventory/domain.js",
  "./js/modules/inventory/module.js",
  "./js/modules/inventory/repository.js",
  "./js/modules/inventory/views.js",
  "./js/modules/players/domain.js",
  "./js/modules/players/export.js",
  "./js/modules/players/module.js",
  "./js/modules/players/repository.js",
  "./js/modules/players/views.js",
  "./js/modules/reports/export.js",
  "./js/modules/reports/module.js",
  "./js/modules/reports/reporting.js",
  "./js/modules/reports/views.js",
  "./js/modules/settings/module.js",
  "./js/modules/settings/views.js",
  "./js/modules/staff/module.js",
  "./js/modules/staff/repository.js",
  "./js/modules/staff/views.js",
  "./js/modules/subscriptions/domain.js",
  "./js/modules/subscriptions/module.js",
  "./js/modules/subscriptions/repository.js",
  "./js/modules/subscriptions/seed.js",
  "./js/modules/subscriptions/views.js",
  "./js/ui/components.js",
  "./js/ui/shell.js",
  "./manifest.webmanifest",
  "./package.json",
  "./tests/app-boot.mjs",
  "./tests/check-syntax.mjs",
  "./tests/dom-shim.mjs",
  "./tests/generate-templates.mjs",
  "./tests/selftest.mjs",
  "./tests/ui-smoke.mjs",
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    // تخزين كل ملف على حدة حتى لا يفشل التثبيت كله بسبب ملف واحد
    await Promise.all(PRECACHE_URLS.map(async (url) => {
      try {
        const response = await fetch(url, { cache: "reload" });
        if (response && response.ok) await cache.put(url, response);
      } catch (err) {
        // نتجاهل الملف الفاشل ونكمل الباقي
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => {
      if (key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION) return caches.delete(key);
      return Promise.resolve(false);
    }));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

async function networkFirstNavigation(request) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_VERSION);
      cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cache = await caches.open(CACHE_VERSION);
    const cached = (await cache.match(request)) || (await cache.match("./index.html")) || (await cache.match("index.html"));
    if (cached) return cached;
    return new Response(
      "<!DOCTYPE html><html lang=\"ar\" dir=\"rtl\"><meta charset=\"utf-8\"><body style=\"font-family:sans-serif;background:#0b1220;color:#e8eefb;padding:32px\"><h1>Energy GYM</h1><p>التطبيق غير متاح دون اتصال بعد. افتحه مرة واحدة وأنت متصل ليتم تخزينه بالكامل.</p></body></html>",
      { headers: { "Content-Type": "text/html;charset=utf-8" }, status: 200 }
    );
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type !== "opaque") cache.put(request, response.clone());
    return response;
  } catch (err) {
    const fallback = await cache.match(request, { ignoreSearch: true });
    if (fallback) return fallback;
    throw err;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});
