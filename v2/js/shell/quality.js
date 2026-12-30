/* ============================================================================
 * quality.js — Grafik kalitesi: üç seviyenin ayar tablosu, "Otomatik" seçimi ve Otomatik Kalite Koruması.
 * Seçim yalnızca bu cihazındır (settings portu). Görünüş oynanışı değiştirmez: yakınlık ve uyarılar her seviyede aynıdır,
 * bu yüzden seviyeyi yalnızca çizim katmanı okur.
 * ==========================================================================*/
export const LEVELS = Object.freeze(['low', 'med', 'high']);
export const CHOICES = Object.freeze([...LEVELS, 'auto']);

/* dpr: CSS pikseli başına en çok tuval pikseli • pixels / floor: tuval bu piksel sayısını aşarsa ölçek en az `floor`a iner
 * maxParticles, pMult: parçacık tavanı ve yoğunluğu • light: ışıyan parçacık karışımı • halo: ışımalar • trim: süsler
 * body: rakip gövdesinin ayrıntısı (2: parçalar ayrı oynar, 0: tek görüntü) • menuFps: savaş dışında çizim hızı */
const PROFILES = Object.freeze({
  low:  Object.freeze({ id: 'low',  dpr: 1,   pixels: 0.95e6,   floor: 0.8, maxParticles: 56,  pMult: 0.30, light: false, halo: false, trim: false, body: 0, menuFps: 12 }),
  med:  Object.freeze({ id: 'med',  dpr: 1.5, pixels: 2.1e6,    floor: 1,   maxParticles: 150, pMult: 0.65, light: true,  halo: false, trim: true,  body: 1, menuFps: 24 }),
  high: Object.freeze({ id: 'high', dpr: 2,   pixels: 6e6,      floor: 1,   maxParticles: 260, pMult: 1,    light: true,  halo: true,  trim: true,  body: 2, menuFps: 30 })
});

/* ==================== DONANIM ÖNERİSİ ==================== */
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
export function readHardware() {
  const nav = navigator, touch = window.matchMedia('(pointer: coarse)').matches;
  return {
    cores: nav.hardwareConcurrency, memory: nav.deviceMemory, touch, software: drawsInSoftware(),
    apple: /iP(hone|ad|od)/.test(nav.userAgent || '') || (touch && /Mac/.test(nav.platform || '')),
    pixels: (window.innerWidth || 0) * (window.innerHeight || 0) * Math.min(window.devicePixelRatio || 1, 2) ** 2
  };
}
/* Tarayıcının söylemediği ipucu tek başına seviyeyi düşürmez; telefonda ise temkinli davranılır. */
export function suggestLevel({ cores = 0, memory = 0, touch = false, software = false, apple = false, pixels = 0 } = {}) {
  if (software) return cores >= 8 ? 'med' : 'low';
  if (apple) return pixels > 1.1e6 ? 'high' : 'med'; // iOS çekirdek ve belleği gizler; küçük ekran eski modeldir
  if ((memory && memory <= 2) || (cores && cores <= 2)) return 'low';
  if (touch) return memory >= 8 && cores >= 8 && pixels < 5e6 ? 'high' : 'med';
  return (memory && memory <= 4) || (cores && cores < 4) ? 'med' : 'high';
}

/* ==================== YÖNETİCİ ==================== */
/* Koruma yalnızca "Otomatik"te çalışır; elle seçilen seviye hiç değişmez. Kareler uzun süre yavaş kalırsa efektler hemen bir
 * kademe iner, çözünürlük ise ancak güvenli anda (settle). İkisi birlikte de hızlandırmadıysa sorun çizim değildir (ör. pil
 * tasarrufunun 30 FPS sınırı): kalite geri verilir ve bir daha denenmez. Akıcı kalınca kademe geri çıkar. */
const PACE = { window: 1800, settle: 500, slow: 22, calm: 18.5, gain: 0.9, rise: 6, riseMax: 48 };

/* settings: { get, set } • hardware: donanım ipuçlarını okuyan işlev • onChange: etkin seviye değişti */
export function createQuality({ settings, hardware = readHardware, onChange = () => {} }) {
  let choice = CHOICES.includes(settings.get('gfx')) ? settings.get('gfx') : 'auto';
  let suggested = null; // donanım bir kez okunur
  const pace = {};
  const base = () => LEVELS.indexOf(choice === 'auto' ? (suggested ??= suggest()) : choice);
  const at = steps => PROFILES[LEVELS[Math.max(0, base() - steps)]];

  function suggest() { try { return suggestLevel(hardware()); } catch { return 'med'; } }
  function reset() {
    Object.assign(pace, { wait: PACE.settle, n: 0, sum: 0, steps: 0, sharp: 0, before: 0, proven: false, trial: false, off: false, calm: 0, rise: PACE.rise });
  }
  function restartWindow() { pace.wait = PACE.settle; pace.n = pace.sum = 0; }
  reset();

  return {
    choice: () => choice,
    profile: () => at(pace.steps),
    guarded: () => pace.steps > 0,
    choose(next) {
      if (!CHOICES.includes(next)) return;
      choice = next; settings.set('gfx', next); reset(); onChange();
    },
    /* Her karede; ms: önceki kareden beri geçen süre. */
    frame(ms) {
      if (choice !== 'auto' || pace.off || !(ms > 0) || ms > 250) return; // 250: sekme arkadaydı
      if (pace.wait > 0) { pace.wait -= ms; return; }
      pace.n++; pace.sum += ms;
      if (pace.sum < PACE.window) return;
      const avg = pace.sum / pace.n;
      restartWindow();
      if (pace.trial) { // efekt ve çözünürlük birlikte indi: işe yaradı mı?
        pace.trial = false;
        if (avg > pace.before * PACE.gain) { pace.steps = 0; pace.off = true; onChange(); return; }
        pace.proven = true;
      }
      if (avg > PACE.slow) {
        pace.calm = 0;
        const waiting = !pace.proven && pace.steps > pace.sharp && avg > pace.before * PACE.gain; // önce çözünürlük de denensin
        if (waiting || pace.steps >= base()) return;
        if (!pace.steps) pace.before = avg;
        pace.steps++; onChange();
      } else if (pace.steps > 0 && avg < PACE.calm && ++pace.calm >= pace.rise) {
        pace.calm = 0; pace.rise = Math.min(PACE.riseMax, pace.rise * 2);
        pace.steps--; onChange();
      }
    },
    /* Güvenli an: çözünürlük efektlerin kademesine eşitlenir. Tuval yeniden kurulmalıysa true. */
    settle() {
      const changed = pace.sharp !== pace.steps;
      if (changed && pace.steps > pace.sharp && !pace.proven) pace.trial = true;
      pace.sharp = pace.steps;
      restartWindow();
      return changed;
    },
    /* Tuval pikseli / CSS pikseli. */
    pixelRatio(w, h, screenDpr) {
      const p = at(pace.sharp), ratio = Math.min(screenDpr, p.dpr), over = w * h * ratio * ratio / p.pixels;
      return over > 1 ? Math.max(Math.min(ratio, p.floor), ratio / Math.sqrt(over)) : ratio;
    }
  };
}
