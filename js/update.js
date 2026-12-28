/* ============================================================================
 * update.js — Yeni sürüm denetimi ve oyuncunun isteğiyle güncelleme. Service
 * worker'ın kendisi sw.js'tedir, kaydını index.html yapar. Hiçbir modülü import
 * etmez, DOM'a ve oyun kaydına dokunmaz.
 * ==========================================================================*/
const CHECK_TIMEOUT_MS = 20000;
const DOWNLOAD_TIMEOUT_MS = 90000;
const ACTIVATE_TIMEOUT_MS = 10000;
const QUIET_CHECK_MS = 60 * 60 * 1000;

const sw = navigator.serviceWorker; // desteklenmiyorsa veya bağlantı güvenli değilse undefined
let controlled = !!sw?.controller;  // false: ilk kurulum, ilk devralma bir güncelleme değildir
let registration = null;
let stale = false;                  // yeni sürüm başka sekmeden devreye girdi, bu sayfa hâlâ eski kodla çalışıyor
let applying = false;
let lastCheck = 0;
let onReady = () => {};

export function isUpdateReady() { return stale || !!(registration?.active && registration.waiting); }

function announce() { if (isUpdateReady() && !applying) onReady(); }

function withTimeout(promise, ms) {
  let timer;
  const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms); });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}
/* Kurulum biter: 'installed' (bekliyor), 'activated' (kendiliğinden devreye girdi) veya 'redundant' (indirilemedi). */
function settled(worker) {
  return new Promise(resolve => {
    const look = () => {
      if (worker.state === 'installing' || worker.state === 'activating') return;
      worker.removeEventListener('statechange', look);
      resolve(worker.state);
    };
    worker.addEventListener('statechange', look);
    look();
  });
}

function watch(reg) {
  if (registration === reg) return;
  registration = reg;
  const follow = () => { if (reg.installing && reg.active) settled(reg.installing).then(announce); };
  reg.addEventListener('updatefound', follow);
  follow(); // indirme bu satırdan önce başlamış olabilir
  announce();
}

export function initUpdate(handler) {
  onReady = handler;
  if (!sw) return;
  sw.addEventListener('controllerchange', () => {
    if (controlled && !applying) { stale = true; announce(); }
    controlled = true;
  });
  sw.ready.then(watch);
}

/* 'ready' | 'current' | 'offline' | 'unreachable' | 'failed' | 'unsupported' */
export async function checkForUpdate() {
  if (!sw) return 'unsupported';
  if (isUpdateReady()) return 'ready'; // dosyaları zaten cihazda: çevrimdışıyken de kurulabilir
  if (navigator.onLine === false) return 'offline';
  try {
    const reg = await sw.getRegistration() || await sw.register('./sw.js', { scope: './' });
    if (reg.active) watch(reg);
    lastCheck = Date.now();
    await withTimeout(reg.update(), CHECK_TIMEOUT_MS);
    if (reg.installing && reg.active) {
      const state = await withTimeout(settled(reg.installing), DOWNLOAD_TIMEOUT_MS);
      if (state === 'redundant') return 'failed';
      if (state === 'activated') stale = true;
    }
    return isUpdateReady() ? 'ready' : 'current';
  } catch {
    return navigator.onLine === false ? 'offline' : 'unreachable';
  }
}

/* Uzun süre kapanmadan arka planda kalan oyunda tarayıcı kendiliğinden bakmaz; dönüşte en çok saatte bir bakılır. */
export function checkQuietly() {
  if (!registration || navigator.onLine === false || Date.now() - lastCheck < QUIET_CHECK_MS) return;
  lastCheck = Date.now();
  registration.update().catch(() => {});
}

/* Bekleyen sürümü devreye alıp sayfayı yeniler. Başaramazsa false döner, oyun eski sürümle sürer. */
export async function applyUpdate() {
  if (applying || !isUpdateReady()) return false;
  applying = true;
  const worker = registration?.waiting;
  if (worker) {
    const active = withTimeout(new Promise(resolve => {
      sw.addEventListener('controllerchange', resolve, { once: true });
      worker.addEventListener('statechange', () => { if (worker.state === 'activated') resolve(); });
    }), ACTIVATE_TIMEOUT_MS);
    worker.postMessage({ type: 'SKIP_WAITING' });
    try { await active; } catch { applying = false; return false; }
  }
  window.location.reload();
  return true;
}
