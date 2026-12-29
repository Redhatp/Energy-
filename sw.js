// sw.js — عامل الخدمة: تخزين مسبق لكل الملفات + تنظيف الكاش القديم + عمل كامل دون إنترنت
const CACHE_VERSION = "energy-gym-v1.0.0-3";
const CACHE_PREFIX = "energy-gym-";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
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
