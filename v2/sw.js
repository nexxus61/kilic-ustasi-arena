/* ============================================================================
 * v2/sw.js — Önce ağ, olmazsa önbellek. Kapsamı yalnızca bu klasördür.
 * GitHub Pages dosyaları 10 dakika HTTP önbelleğinde tutar; yarısı eski yarısı yeni dosya karışmasın diye her
 * istek sunucuda doğrulanır (no-cache). Önbellek yalnızca internet yokken okunur.
 * Kayıt, admin doğrulandıktan sonra yapılır: yetkisiz ziyaretçinin cihazında iz kalmaz.
 * ==========================================================================*/
const PREFIX = 'kua2-cache-'; // js/shell/config.js → CACHE_PREFIX ile aynı
const CACHE = `${PREFIX}v1`;  // yalnızca önbelleğin biçimi değişirse artar; dosya değişikliği için artırmak gerekmez

self.addEventListener('install', event => {
  /* Önce ağa bakıldığı için eski-yeni dosya takımı yoktur; beklemeden devreye girmek güvenlidir. */
  event.waitUntil(caches.open(CACHE).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

/* Sorgu ve parça olmadan: aynı dosya tek kopya tutulur. */
const keyOf = url => { const u = new URL(url); return u.origin + u.pathname; };

/* Özel müzikler (assets/audio/) sonradan eklenir; sayfa onları deneyerek bulur (js/shell/music.js). Dosya yoksa veya inemiyorsa yanıt boştur (204): oyuncunun konsoluna 404 düşmez. */
const MUSIC = `${self.registration.scope}assets/audio/`, none = () => new Response(null, { status: 204 });

self.addEventListener('fetch', event => {
  const { request } = event, music = request.url.startsWith(MUSIC);
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return; // Supabase ve v1 buradan geçmez
  event.respondWith((async () => {
    try {
      const response = await fetch(request.url, { cache: 'no-cache', credentials: 'same-origin' });
      if (response.ok) event.waitUntil(remember(keyOf(request.url), response.clone()));
      return music && !response.ok ? none() : response;
    } catch (err) {
      const cache = await openExisting();
      const kept = await cache?.match(keyOf(request.url)) || (request.mode === 'navigate' && await cache?.match(self.registration.scope));
      if (kept) return kept;
      if (music) return none();
      throw err;
    }
  })());
});

/* Önbelleği yalnızca kurulum açar. "v2'yi Bu Cihazdan Kaldır" sildiyse, sayfa kapanana dek yaşayan bu worker onu yeniden kurmaz. */
async function openExisting() { return await caches.has(CACHE) ? caches.open(CACHE) : null; }
async function remember(key, response) { try { await (await openExisting())?.put(key, response); } catch { /* kota dolu: ağ yeter */ } }
