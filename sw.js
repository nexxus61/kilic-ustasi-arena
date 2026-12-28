/* ============================================================================
 * sw.js — Cache-first service worker.
 * Herhangi bir dosya değiştiğinde VERSION'ın sonundaki sayıyı bir artır:
 * yeni önbellek kurulur, eskisi silinir. Yeni sürüm arka planda iner ve bekler;
 * oyuncu güncelleyince (js/update.js) ya da oyun tamamen kapanınca devreye girer.
 * ==========================================================================*/
const CACHE_PREFIX = 'kilic-ustasi-';
const VERSION = 'kilic-ustasi-v15';
/* v6 ve öncesinin arayüzünde güncelleme düğmesi yoktur: o oyuncular beklemede kalmasın. */
const WITHOUT_UPDATE_BUTTON = /^kilic-ustasi-v[1-6]$/;

const ASSETS = [
  './',
  './index.html',
  './privacy.html',
  './terms.html',
  './manifest.json',
  './css/style.css',
  './css/legal.css',
  './js/config.js',
  './js/icons.js',
  './js/update.js',
  './js/data.js',
  './js/costumes.js',
  './js/intros.js',
  './js/hazards.js',
  './js/draw-kit.js',
  './js/fx.js',
  './js/draw-hero.js',
  './js/draw-enemy.js',
  './js/draw-hazard.js',
  './js/draw-arena.js',
  './js/draw-mirror.js',
  './js/state.js',
  './js/quality.js',
  './js/audio.js',
  './js/passives.js',
  './js/mirror.js',
  './js/renderer.js',
  './js/preview.js',
  './js/game.js',
  './js/wardrobe.js',
  './js/encounter.js',
  './js/cloud.js',
  './js/account.js',
  './js/admin.js',
  './js/ui.js',
  './js/vendor/supabase-js-2.121.0.js',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    /* cache: 'reload' → GitHub Pages'in 10 dakikalık HTTP önbelleğini atla. */
    await cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })));
    if ((await caches.keys()).some(name => WITHOUT_UPDATE_BUTTON.test(name))) await self.skipWaiting();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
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

/* Yalnızca oyunun kendi dosyaları önbellekten sunulur. supabase.co, Google ve diğer tüm
 * dış kökenler ile GET dışı istekler service worker'a hiç uğramadan doğrudan ağa gider. */
function isGameFile(request) {
  return request.method === 'GET'
    && new URL(request.url).origin === self.location.origin
    && request.url.startsWith(self.registration.scope);
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (!isGameFile(request)) return;

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    /* ignoreSearch: Google dönüşündeki `?code=…` aynı sayfayı bulur ve adres çubuğunda kalır; cloud.js oradan okur.
     * `#access_token` parçası isteğe hiç girmez. Yanıtlar önbelleğe yazılmaz, kodlar saklanmaz. */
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
