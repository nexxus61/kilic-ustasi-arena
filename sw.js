/* ============================================================================
 * sw.js — Cache-first service worker.
 * Herhangi bir dosya değiştiğinde VERSION'ın sonundaki sayıyı bir artır:
 * yeni önbellek kurulur, eskisi silinir.
 * ==========================================================================*/
const CACHE_PREFIX = 'kilic-ustasi-';
const VERSION = 'kilic-ustasi-v5';

const ASSETS = [
  './',
  './index.html',
  './privacy.html',
  './terms.html',
  './manifest.json',
  './css/style.css',
  './css/legal.css',
  './js/data.js',
  './js/state.js',
  './js/audio.js',
  './js/renderer.js',
  './js/game.js',
  './js/ui.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    /* cache: 'reload' → GitHub Pages'in 10 dakikalık HTTP önbelleğini atla. */
    await cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    /* github.io kökeni diğer projelerle ortaktır: yalnızca bu oyunun önbelleklerini sil. */
    const names = await caches.keys();
    await Promise.all(names
      .filter(name => name.startsWith(CACHE_PREFIX) && name !== VERSION)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    try {
      return await fetch(request);
    } catch (err) {
      /* Çevrimdışı ve önbellekte yok: sayfa isteğiyse oyunu aç. */
      if (request.mode === 'navigate') {
        const page = await cache.match('./index.html');
        if (page) return page;
      }
      throw err;
    }
  })());
});
