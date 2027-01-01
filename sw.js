// sw.js — عامل الخدمة: تخزين مسبق لكل ملفات التطبيق + تنظيف الكاش القديم + عمل كامل دون إنترنت
// يجب أن يطابق APP_VERSION في index.html: CACHE_VERSION = "energy-gym-v" + APP_VERSION
const CACHE_VERSION = "energy-gym-v1.10.0";
const CACHE_PREFIX = "energy-gym-";
// كل ملفات القشرة: التطبيق ملف واحد (index.html) فيه كل الأنماط والسكربتات والأيقونات،
// مع المانيفست. لا توجد ملفات أخرى في الريبو، فقائمة التخزين المسبق هذه هي القشرة كاملة.
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png",
  "./icon.svg",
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
      // أي كاش قديم بنفس البادئة يُحذف: لا يبقى على الجهاز إلا نسخة واحدة حديثة
      if (key.startsWith(CACHE_PREFIX) && key !== CACHE_VERSION) return caches.delete(key);
      return Promise.resolve(false);
    }));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

async function fetchAndCache(request) {
  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(CACHE_VERSION);
    cache.put(request, response.clone());
  }
  return response;
}

/**
 * قشرة التطبيق: تُقدَّم من الكاش فورًا (يعمل دون إنترنت وبدون انتظار شبكة)،
 * ويُحدَّث الكاش في الخلفية بالنسخة الجديدة إن وُجد اتصال. النسخة الجديدة تصل
 * للجهاز عند تحديث عامل الخدمة (CACHE_VERSION) أو عند أول فتح بعد التحميل الخلفي.
 */
async function shellFirst(request) {
  const cache = await caches.open(CACHE_VERSION);
  const cached = (await cache.match(request)) || (await cache.match("./index.html")) || (await cache.match("index.html"));
  const network = fetchAndCache(request).catch(() => null);
  if (cached) {
    network.catch(() => null);
    return cached;
  }
  const response = await network;
  if (response && response.ok) return response;
  return new Response(
    "<!DOCTYPE html><html lang=\"ar\" dir=\"rtl\"><meta charset=\"utf-8\"><body style=\"font-family:sans-serif;background:#0b1220;color:#e8eefb;padding:32px\"><h1>Energy GYM</h1><p>التطبيق غير متاح دون اتصال بعد. افتحه مرة واحدة وأنت متصل ليتم تخزينه بالكامل.</p></body></html>",
    { headers: { "Content-Type": "text/html;charset=utf-8" }, status: 200 }
  );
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
    event.respondWith(shellFirst(request));
    return;
  }
  event.respondWith(cacheFirst(request));
});
