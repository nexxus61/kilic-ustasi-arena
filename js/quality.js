/* ============================================================================
 * quality.js — Grafik kalitesi: üç seviyenin ayar tablosu, bu cihazın tercihi, ilk açılıştaki öneri ve
 * Otomatik Kalite Koruması. Tercih oyun kaydına ve buluta girmez; cihazın kendi anahtarında durur.
 * Görünüş oynanışı değiştirmez: yakınlık (zoom) ve uyarılar her seviyede aynıdır. Yalnızca state.js'i import eder.
 * ==========================================================================*/
import { save, isSandbox } from './state.js';

export const DEVICE_KEY = 'kilic_ustasi_device_v1'; // { gfx, guard }
export const LEVELS = ['low', 'med', 'high'];

/* ==================== SEVİYELER ==================== */
/* dpr: CSS pikseli başına en çok tuval pikseli • pixels / floor: tuval bu piksel sayısını aşarsa ölçek en az `floor`a iner
 * maxParticles (FX_CAPACITY'yi aşamaz), pMult: parçacık tavanı ve yoğunluğu • light: ışıyan parçacık ve kılıç izi karışımı
 * halo: karakter, mermi ve lamba ışımaları • trim: kılıç izi, aura ve yörünge süsleri
 * body: rakip gövdesi — 2: parçalar ayrı oynar ve yürürken eğilir, 1: dik durur (yalnızca hamlede eğilir), 0: tek görüntü
 * motes, ghosts: havadaki toz ve atılma gölgesi sayısı • mirror: Ayna zeminindeki yansıma • menuFps: savaş dışında arka plan */
const PROFILES = {
  low:  { id: 'low',  dpr: 1,   pixels: 0.95e6,   floor: 0.8, maxParticles: 56,  pMult: 0.30, light: false, halo: false, trim: false, body: 0, motes: 0,  ghosts: 0, mirror: false, menuFps: 12 },
  med:  { id: 'med',  dpr: 1.5, pixels: 2.1e6,    floor: 1,   maxParticles: 150, pMult: 0.65, light: true,  halo: false, trim: true,  body: 1, motes: 12, ghosts: 4, mirror: false, menuFps: 24 },
  high: { id: 'high', dpr: 2,   pixels: Infinity, floor: 1,   maxParticles: 260, pMult: 1,    light: true,  halo: true,  trim: true,  body: 2, motes: 36, ghosts: 7, mirror: true,  menuFps: 30 }
};

/* ==================== İLK AÇILIŞ ÖNERİSİ ==================== */
/* Ekran kartı yoksa tuvali işlemci çizer. İkisi de açılmıyorsa WebGL kapatılmıştır; bir şey söylenemez. */
function drawsInSoftware() {
  try {
    const open = strict => {
      const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: strict });
      gl?.getExtension?.('WEBGL_lose_context')?.loseContext(); // deneme bağlamı bellekte kalmasın
      return !!gl;
    };
    return !open(true) && open(false);
  } catch { return false; }
}
function readHardware() {
  const nav = navigator, touch = window.matchMedia('(pointer: coarse)').matches;
  return {
    cores: nav.hardwareConcurrency, memory: nav.deviceMemory, touch, software: drawsInSoftware(),
    apple: /iP(hone|ad|od)/.test(nav.userAgent || '') || (touch && /Mac/.test(nav.platform || '')),
    pixels: (window.innerWidth || 0) * (window.innerHeight || 0) * Math.min(window.devicePixelRatio || 1, 2) ** 2
  };
}
/* Tarayıcının söylemediği ipucu (undefined) tek başına seviyeyi düşürmez; telefonda ise temkinli davranılır. */
export function suggestLevel({ cores = 0, memory = 0, touch = false, software = false, apple = false, pixels = 0 } = {}) {
  if (software) return cores >= 8 ? 'med' : 'low';
  if (apple) return pixels > 1.1e6 ? 'high' : 'med'; // iOS çekirdek ve belleği gizler; küçük ekran eski modeldir
  if ((memory && memory <= 2) || (cores && cores <= 2)) return 'low';
  if (touch) return memory >= 8 && cores >= 8 && pixels < 5e6 ? 'high' : 'med';
  return (memory && memory <= 4) || (cores && cores < 4) ? 'med' : 'high';
}

/* ==================== CİHAZIN TERCİHİ ==================== */
function readDevice() {
  try { return JSON.parse(localStorage.getItem(DEVICE_KEY)) || {}; } catch { return {}; }
}
/* v1.3.3 ve öncesinde seviye oyun kaydındaydı (save.gfx): o oyuncunun ayarı aynen sürer. Alan kayıtta değişmeden kalır. */
function firstLevel() {
  if (save.updatedAt > 0) return save.gfx;
  try { return suggestLevel(readHardware()); } catch { return 'med'; }
}
let level = 'high', guard = true;
let kept = null; // cihazda yazılı olan: Sandbox'tan çıkınca buna dönülür
function loadDevice() {
  const raw = readDevice(), known = LEVELS.includes(raw.gfx);
  level = known ? raw.gfx : firstLevel(); guard = raw.guard !== false;
  if (known) kept = { gfx: level, guard }; else keep(); // öneri ilk açılışta bir kez yapılır
}
function keep() {
  if (isSandbox()) return;
  kept = { gfx: level, guard };
  try { localStorage.setItem(DEVICE_KEY, JSON.stringify(kept)); } catch { /* depolama kapalı: ayar bu oturumda geçerli */ }
}
export const gfxLevel = () => level;
export const guardOn = () => guard;
/* Yeni seçim taze bir başlangıçtır: korumanın o ana kadarki kararı silinir. */
export function setGfx(next) { if (!LEVELS.includes(next)) return; level = next; keep(); resetPace(); }
export function setGuard(on) { guard = !!on; keep(); resetPace(); }
export function restoreDevice() { if (kept) { level = kept.gfx; guard = kept.guard; resetPace(); } }
/* Ayar başka sekmede değişti. */
export function rereadDevice() { if (!isSandbox()) { loadDevice(); resetPace(); } }

/* ==================== OTOMATİK KALİTE KORUMASI ==================== */
/* Savaşta kareler uzun süre 60 FPS'in altında kalırsa efektler bir kademe iner. Efekt değişimi hiçbir şeyi yeniden kurmaz,
 * takılma yaratmaz; çözünürlük ise yalnızca güvenli anda (savaş başı, duraklatma, bölüm sonu) aynı kademeye iner.
 * İkisi birlikte de hızlandırmadıysa sorun çizim değildir (ör. pil tasarrufunun 30 FPS sınırı): kalite geri verilir ve bir daha
 * denenmez. Uzun süre akıcı kalınca kademe geri çıkar; yeniden kasarsa sonraki deneme iki kat bekler. */
const PACE = { window: 1800, settle: 500, slow: 22, calm: 18.5, gain: 0.9, rise: 6, riseMax: 48 };
const pace = {};
let onGuard = () => {};
export function bindGuard(fn) { onGuard = fn; }
export function resetPace() {
  Object.assign(pace, { wait: PACE.settle, n: 0, sum: 0, steps: 0, sharp: 0, before: 0, proven: false, trial: false, off: false, calm: 0, rise: PACE.rise });
}
function restartWindow() { pace.wait = PACE.settle; pace.n = pace.sum = 0; }
const rank = () => LEVELS.indexOf(level);
/* steps: efektlerin, sharp: çözünürlüğün indiği kademe sayısı. */
export function gfxProfile() { return PROFILES[LEVELS[Math.max(0, rank() - pace.steps)]]; }
export const guardSteps = () => pace.steps;

/* Savaşta her karede; ms: önceki kareden beri geçen süre. */
export function guardPace(ms) {
  if (!guard || pace.off || !(ms > 0) || ms > 250) return; // 250: sekme arkadaydı
  if (pace.wait > 0) { pace.wait -= ms; return; }
  pace.n++; pace.sum += ms;
  if (pace.sum < PACE.window) return;
  const avg = pace.sum / pace.n;
  restartWindow();
  if (pace.trial) { // efekt ve çözünürlük birlikte indi: işe yaradı mı?
    pace.trial = false;
    if (avg > pace.before * PACE.gain) { pace.steps = 0; pace.off = true; onGuard(0); return; }
    pace.proven = true;
  }
  if (avg > PACE.slow) {
    pace.calm = 0;
    const waiting = !pace.proven && pace.steps > pace.sharp && avg > pace.before * PACE.gain; // önce çözünürlük de denensin
    if (waiting || pace.steps >= rank()) return;
    if (!pace.steps) pace.before = avg;
    pace.steps++; onGuard(pace.steps);
  } else if (pace.steps > 0 && avg < PACE.calm && ++pace.calm >= pace.rise) {
    pace.calm = 0; pace.rise = Math.min(PACE.riseMax, pace.rise * 2);
    pace.steps--; onGuard(pace.steps);
  }
}
/* Güvenli an: çözünürlük kademesi efektlerinkine eşitlenir. Tuvalin yeniden kurulması gerekiyorsa true döner. */
export function settlePace() {
  const changed = pace.sharp !== pace.steps;
  if (changed && pace.steps > pace.sharp && !pace.proven) pace.trial = true;
  pace.sharp = pace.steps;
  restartWindow();
  return changed;
}

/* Tuval pikseli / CSS pikseli. */
export function pixelRatio(w, h, screenDpr) {
  const p = PROFILES[LEVELS[Math.max(0, rank() - pace.sharp)]], ratio = Math.min(screenDpr, p.dpr), over = w * h * ratio * ratio / p.pixels;
  return over > 1 ? Math.max(Math.min(ratio, p.floor), ratio / Math.sqrt(over)) : ratio;
}

resetPace();
loadDevice();
