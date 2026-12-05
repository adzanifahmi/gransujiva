/**
 * GRAND SUJIVA â€” PWA SERVICE WORKER (sw.js)
 * Strategi:
 * - API Google Apps Script / POST / domain eksternal: langsung ke jaringan (tidak di-cache SW)
 * - Aset statis gambar/ikon: Cache-First agar instan
 * - HTML/CSS/JS app shell: Network-First dengan fallback cache (update Vercel selalu langsung tampil!)
 */
const CACHE_NAME = 'grand-sujiva-pwa-v2.62';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/logo.png',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(CORE_ASSETS).catch(function () {});
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Jangan pernah intersep API Google Apps Script atau domain pihak ketiga
  if (url.origin !== self.location.origin) return;

  // Ikon & gambar lokal: Cache-First
  if (url.pathname.indexOf('/assets/') !== -1) {
    event.respondWith(
      caches.match(req).then(function (cached) {
        if (cached) return cached;
        return fetch(req).then(function (resp) {
          if (resp && resp.ok) {
            const clone = resp.clone();
            caches.open(CACHE_NAME).then(function (c) { c.put(req, clone); });
          }
          return resp;
        });
      })
    );
    return;
  }

  // HTML, CSS, JS: Network-First agar setiap rilis baru langsung aktif tanpa stuck cache
  event.respondWith(
    fetch(req).then(function (resp) {
      if (resp && resp.ok) {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then(function (c) { c.put(req, clone); });
      }
      return resp;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || caches.match('./index.html');
      });
    })
  );
});
