/* ============================================================================
 * audio.js — Prosedürel Web Audio motoru. Ses dosyası yoktur; her tını osilatör ve gürültüden üretilir.
 * Zincir: ses → ana kazanç → sınırlayıcı → çıkış. Aynı anda en çok MAX_VOICES kaynak çalar.
 * iOS sesi yalnızca dokunuşta açar; telefon araması ve kilitten sonra da yeniden dokunuş ister (unlock).
 * Sahne efektlerinin tarifleri scene-sfx.js'tedir. İki sahne müziği (music.js) ayrı bir kazançtan aynı zincire girer: ses kapalıyken o da susar.
 * ==========================================================================*/
import { SCENE_SFX } from './scene-sfx.js';

const MAX_VOICES = 24;
const KIND_GAP = 0.035; // aynı tür ses en erken bu kadar sonra yeniden başlar (sn)
const MASTER = 0.72;    // sınırlayıcının kendi yükseltmesini dengeler
const UNLOCK_MS = 1500;

/* [tür, frekans, son frekans, süre, yükseklik, gecikme, yükselme]. 'noise': bant geçiren süzgeçten geçen gürültü.
 * urgent: yer yoksa sıradan bir sesi susturur. */
const RECIPES = {
  dokun: { parts: [['triangle', 420, 300, 0.045, 0.026, 0, 0.002]] }, // menü düğmesi
  vurus: { parts: [['triangle', 180, 110, 0.10, 0.060], ['noise', 700, 320, 0.07, 0.050]] },
  kritik: { urgent: true, parts: [['sine', 210, 52, 0.17, 0.115, 0, 0.003], ['noise', 5200, 2600, 0.055, 0.100, 0, 0.002], ['square', 1560, 780, 0.075, 0.026, 0, 0.003]] },
  clash: { urgent: true, parts: [
    ['noise', 6200, 3600, 0.06, 0.140, 0, 0.001], ['sine', 1244, 1236, 0.62, 0.062, 0, 0.002], ['sine', 2089, 2077, 0.50, 0.046, 0, 0.002],
    ['triangle', 3322, 3300, 0.36, 0.028, 0, 0.002], ['sine', 190, 70, 0.14, 0.080, 0, 0.002]
  ] },
  savurus: { parts: [['noise', 1500, 620, 0.10, 0.045, 0, 0.02]] },
  savurus_agir: { parts: [['noise', 1100, 380, 0.17, 0.070, 0, 0.04]] },
  agir: { urgent: true, parts: [['sine', 160, 46, 0.18, 0.130, 0, 0.003], ['noise', 2400, 700, 0.09, 0.090, 0, 0.002]] },
  blok: { parts: [['noise', 5200, 3000, 0.05, 0.070, 0, 0.001], ['sine', 1480, 1440, 0.20, 0.040, 0, 0.002]] },
  kalkan_kir: { urgent: true, parts: [['noise', 3600, 500, 0.30, 0.150, 0, 0.002], ['sine', 980, 300, 0.24, 0.060, 0, 0.002], ['sine', 130, 40, 0.30, 0.130, 0, 0.003]] },
  savustur: { urgent: true, parts: [['noise', 5600, 3400, 0.05, 0.110, 0, 0.001], ['sine', 1318, 1310, 0.34, 0.055, 0, 0.002], ['sine', 1976, 1968, 0.26, 0.036, 0, 0.002]] },
  atil: { parts: [['noise', 700, 2300, 0.14, 0.055, 0, 0.02]] },
  kusursuz: { urgent: true, parts: [['sine', 880, 1320, 0.16, 0.060, 0, 0.004], ['sine', 1760, 1760, 0.40, 0.045, 0.07, 0.004]] },
  iyiles: { parts: [['sine', 660, 880, 0.16, 0.040, 0, 0.01], ['sine', 990, 990, 0.22, 0.026, 0.06, 0.01]] },
  don: { urgent: true, parts: [['noise', 420, 2200, 0.26, 0.110, 0, 0.05], ['sine', 120, 70, 0.22, 0.080, 0, 0.004]] },
  kilit: { urgent: true, parts: [['square', 720, 700, 0.055, 0.022, 0, 0.002]] },   // uyarı kilitlendi: kaçma anı kulaktan da gelir
  kilit_ok: { urgent: true, parts: [['triangle', 1180, 1240, 0.07, 0.045, 0, 0.002]] },
  tetik: { parts: [['square', 310, 250, 0.05, 0.026, 0, 0.002], ['noise', 2600, 1800, 0.04, 0.040, 0, 0.002]] }, // tuzak uyardı
  diken: { parts: [['noise', 4200, 2200, 0.09, 0.080, 0, 0.001], ['sine', 150, 70, 0.14, 0.080, 0, 0.002]] },
  yildirim: { urgent: true, parts: [['noise', 6800, 900, 0.22, 0.120, 0, 0.001], ['sawtooth', 210, 60, 0.18, 0.050, 0, 0.002]] },
  ates: { parts: [['noise', 380, 900, 0.90, 0.090, 0, 0.08]] },
  patla: { urgent: true, parts: [['noise', 900, 240, 0.24, 0.130, 0, 0.002], ['sine', 130, 46, 0.22, 0.110, 0, 0.003]] },   // tepkimeler
  catirti: { urgent: true, parts: [['noise', 6400, 1600, 0.12, 0.100, 0, 0.001], ['square', 940, 320, 0.09, 0.026, 0.02, 0.002]] },
  eri: { parts: [['noise', 1600, 420, 0.32, 0.075, 0, 0.02], ['sawtooth', 160, 80, 0.20, 0.024, 0, 0.01]] },
  don_buz: { parts: [['sine', 1760, 1174, 0.26, 0.036, 0, 0.003], ['sine', 2637, 2093, 0.30, 0.022, 0.03, 0.003], ['noise', 5200, 2600, 0.08, 0.040, 0, 0.002]] },
  cekim: { parts: [['sine', 220, 660, 0.20, 0.060, 0, 0.02], ['triangle', 880, 1320, 0.14, 0.026, 0.05, 0.004]] },
  kalkan: { parts: [['sine', 520, 780, 0.14, 0.040, 0, 0.006], ['triangle', 1040, 1040, 0.18, 0.022, 0.05, 0.006]] },
  davul: { parts: [['sine', 128, 62, 0.16, 0.050, 0, 0.003], ['sine', 128, 62, 0.14, 0.034, 0.17, 0.003], ['noise', 900, 300, 0.05, 0.016, 0, 0.002]] },
  ulti_hazir: { urgent: true, parts: [['triangle', 659, 659, 0.18, 0.050], ['triangle', 988, 988, 0.34, 0.050, 0.09], ['sine', 1976, 1976, 0.30, 0.022, 0.16]] },
  ulti_basla: { urgent: true, parts: [['sawtooth', 110, 330, 0.40, 0.050, 0, 0.08], ['noise', 500, 2600, 0.40, 0.060, 0, 0.12]] },
  firtina: { urgent: true, parts: [['noise', 600, 2400, 0.55, 0.120, 0, 0.04], ['sine', 150, 80, 0.40, 0.080, 0, 0.01]] },
  yargi: { urgent: true, parts: [['noise', 5200, 700, 0.30, 0.150, 0, 0.001], ['sine', 110, 32, 0.50, 0.160, 0, 0.003], ['triangle', 1318, 1310, 0.40, 0.040, 0, 0.002]] },
  siginak: { urgent: true, parts: [['sine', 392, 392, 0.60, 0.055, 0, 0.03], ['sine', 587, 587, 0.70, 0.045, 0.06, 0.03], ['noise', 1800, 600, 0.30, 0.040, 0, 0.03]] },
  hamle: { parts: [['noise', 900, 300, 0.16, 0.070, 0, 0.01]] },
  yere_vur: { parts: [['sine', 96, 38, 0.26, 0.140, 0, 0.003], ['noise', 700, 200, 0.16, 0.080, 0, 0.002]] },
  ok_at: { parts: [['noise', 3000, 1100, 0.07, 0.060, 0, 0.002], ['triangle', 430, 170, 0.08, 0.050, 0, 0.002]] },
  yara: { urgent: true, parts: [['sine', 140, 42, 0.24, 0.160, 0, 0.003], ['noise', 1300, 400, 0.12, 0.110, 0, 0.002]] },
  sersem: { parts: [['triangle', 620, 380, 0.22, 0.040, 0, 0.004]] },
  olum: { parts: [['noise', 1100, 180, 0.22, 0.080, 0, 0.003], ['triangle', 240, 62, 0.20, 0.070, 0, 0.003]] },
  temiz: { urgent: true, parts: [['triangle', 523, 523, 0.30, 0.050], ['triangle', 659, 659, 0.32, 0.050, 0.09], ['triangle', 784, 784, 0.46, 0.055, 0.18]] },
  altin: { urgent: true, parts: [['sine', 1568, 1568, 0.10, 0.045], ['sine', 2093, 2093, 0.24, 0.045, 0.07], ['triangle', 784, 784, 0.34, 0.040, 0.02]] },
  dovme: { urgent: true, parts: [['noise', 4800, 2800, 0.05, 0.110, 0, 0.001], ['sine', 1180, 1170, 0.42, 0.055, 0, 0.002], ['sine', 1870, 1860, 0.30, 0.035, 0, 0.002], ['sine', 150, 60, 0.14, 0.090, 0, 0.003]] },
  ustalik: { urgent: true, parts: [['triangle', 587, 587, 0.22, 0.050], ['triangle', 880, 880, 0.26, 0.050, 0.08], ['sine', 1175, 1175, 0.46, 0.045, 0.16]] },
  cakil: { urgent: true, parts: [['sine', 82, 30, 0.42, 0.170, 0, 0.003], ['noise', 520, 140, 0.30, 0.120, 0, 0.003]] },
  halka: { urgent: true, parts: [['sine', 70, 34, 0.55, 0.150, 0, 0.004], ['noise', 300, 1700, 0.60, 0.075, 0, 0.05]] },
  ofke: { urgent: true, parts: [['sawtooth', 92, 58, 0.70, 0.060, 0, 0.05], ['sawtooth', 139, 86, 0.62, 0.040, 0.03, 0.05], ['noise', 420, 180, 0.60, 0.090, 0, 0.04]] },
  cagri: { urgent: true, parts: [['triangle', 196, 196, 0.34, 0.060, 0, 0.03], ['triangle', 294, 294, 0.44, 0.060, 0.16, 0.03]] },
  boss_olum: { urgent: true, parts: [['sine', 120, 28, 0.90, 0.170, 0, 0.003], ['noise', 900, 110, 0.80, 0.120, 0, 0.004], ['triangle', 392, 392, 0.40, 0.045, 0.30], ['triangle', 587, 587, 0.60, 0.045, 0.44]] },
  yenilgi: { urgent: true, parts: [['triangle', 330, 311, 0.34, 0.060], ['triangle', 262, 247, 0.40, 0.060, 0.18], ['sine', 98, 60, 0.70, 0.110, 0.32]] }
};
export const SOUNDS = Object.freeze(Object.keys(RECIPES));
const recipeOf = name => (Object.hasOwn(RECIPES, name) ? RECIPES[name] : Object.hasOwn(SCENE_SFX, name) ? SCENE_SFX[name] : null);

export function createAudio({ hidden = () => document.hidden, Context = window.AudioContext || window.webkitAudioContext } = {}) {
  let ctx = null, master = null, bed = null, noise = null, muted = false, woke = null; // bed: müziğin kazancı • woke: bağlam çalışmaya başladı (ambience.js)
  const voices = [];           // çalan kaynaklar, eskiden yeniye
  const startedAt = new Map(); // tür → son başlangıç
  const running = () => ctx?.state === 'running';

  function build() {
    ctx = new Context();
    voices.length = 0; startedAt.clear();
    master = ctx.createGain(); master.gain.value = MASTER;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8; limiter.knee.value = 4; limiter.ratio.value = 20;
    limiter.attack.value = 0.002; limiter.release.value = 0.12;
    master.connect(limiter); limiter.connect(ctx.destination);
    bed = ctx.createGain(); bed.gain.value = muted ? 0 : 1; bed.connect(master);
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    /* resume() tamamlanmadan arka plana geçildiyse bağlam sonradan açılabilir: geri kapat. */
    ctx.onstatechange = () => { if (!running()) return; if (hidden()) suspend(); else woke?.(); };
  }
  /* Kullanıcı dokunuşunun içinden çağrılır. Dönen: ses çalabiliyor mu. */
  async function unlock() {
    if (!Context || hidden()) return false;
    try {
      if (!ctx || ctx.state === 'closed') build(); // sistem kapattıysa yenisi kurulur
      if (!running()) await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, UNLOCK_MS))]);
    } catch { /* ses desteklenmiyor */ }
    return running();
  }
  function suspend() { if (running()) ctx.suspend().catch(() => {}); }

  function release(v) {
    const i = voices.indexOf(v);
    if (i >= 0) voices.splice(i, 1);
    v.src.onended = null;
    for (const n of v.nodes) n.disconnect();
  }
  function admit(kind, need, urgent) {
    const t = ctx.currentTime, last = startedAt.get(kind);
    if (last !== undefined && t - last < KIND_GAP) return false;
    while (voices.length + need > MAX_VOICES) {
      const old = urgent && (voices.find(v => !v.urgent) || voices[0]);
      if (!old) return false;
      try { old.src.stop(); } catch { /* henüz başlamamış */ }
      release(old);
    }
    startedAt.set(kind, t);
    return true;
  }
  function voice([type, from, to, dur, vol, delay = 0, attack = 0.008], urgent) {
    const t = ctx.currentTime + delay, g = ctx.createGain(), nodes = [g];
    let src, pitch;
    if (type === 'noise') {
      src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.Q.value = 0.9; pitch = f.frequency;
      src.connect(f); f.connect(g); nodes.push(f);
    } else { src = ctx.createOscillator(); src.type = type; pitch = src.frequency; src.connect(g); }
    nodes.push(src);
    pitch.setValueAtTime(from, t);
    if (to !== from) pitch.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    g.connect(master);
    const v = { src, nodes, urgent, gain: g.gain };
    voices.push(v);
    src.onended = () => release(v); // biten düğüm zincirde asılı kalmasın
    src.start(t); src.stop(t + dur + 0.02);
  }

  /* Bütün zincir `after` sonra susar, `hold` boyunca hiçbir şey duyulmaz (müzik de), sonra geri açılır. */
  function silence([after, hold]) {
    const g = master.gain, t = ctx.currentTime + after; g.cancelScheduledValues(ctx.currentTime); // üst üste binen iki sessizlikte ilkinin açılışı ikincisini delmesin
    g.setValueAtTime(MASTER, t); g.linearRampToValueAtTime(0, t + 0.02); g.setValueAtTime(0, t + 0.02 + hold); g.linearRampToValueAtTime(MASTER, t + 0.06 + hold);
  }

  /* Atlanan sahnenin uzun sesleri altındaki ekrana taşmaz: çalan her şey `sec` içinde söner, yarıda kalan sessizlik kalkar. Müziğe dokunmaz. */
  function fade(sec = 0.25) {
    if (!running()) return; const t = ctx.currentTime, now = p => { const was = p.value; p.cancelScheduledValues(t); p.setValueAtTime(was, t); return p; };
    now(master.gain).linearRampToValueAtTime(MASTER, t + 0.02); for (const v of [...voices]) try { now(v.gain).linearRampToValueAtTime(0, t + sec); v.src.stop(t + sec); } catch { /* çoktan bitti */ }
  }

  return {
    unlock, suspend, fade,
    /* Ortam sesleri aynı bağlama buradan bağlanır; sessizken ve bağlam uyurken null. */
    host: () => (running() && !muted ? { ctx, out: master } : null), onRun(fn) { woke = fn; },
    /* Müzik dosyasını açar. Bağlam yoksa veya dosya çözülemiyorsa null; hata fırlatmaz. */
    async decode(bytes) { try { return ctx ? await ctx.decodeAudioData(bytes) : null; } catch { return null; } },
    /* Müziği döngüyle çalar. Dönen: { level(yükseklik), stop(sönme süresi) }; ses çalışmıyorsa null */
    loop(buffer, vol) {
      if (!buffer || !running()) return null;
      try {
        const src = ctx.createBufferSource(), g = ctx.createGain(), at = (v, sec) => { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(v, t + sec); };
        src.buffer = buffer; src.loop = true; src.connect(g); g.connect(bed); g.gain.value = 0; src.start(); at(vol, 0.8); src.onended = () => { src.disconnect(); g.disconnect(); };
        return { level: v => at(v, 1.2), stop(sec = 1.2) { try { at(0, sec); src.stop(ctx.currentTime + sec + 0.05); } catch { /* bağlam kapanmış */ } } };
      } catch { return null; }
    },
    mute(on) { muted = on; if (bed) bed.gain.value = on ? 0 : 1; if (on) for (const v of [...voices]) { try { v.src.stop(); } catch { /* henüz başlamamış */ } release(v); } },
    /* Arka plandan dönüş: bağlam yoksa kurmaz, onun için dokunuş gerekir. iOS'ta bu deneme sonuçsuz kalabilir; ilk dokunuş açar. */
    resume() { if (ctx) unlock(); },
    /* Bağlam çalışmıyorken kaynak oluşturulmaz: saat durduğu için hepsi birikip dönüşte aynı anda çalardı. */
    play(name) {
      const r = recipeOf(name);
      if (!r || muted || !running()) return false;
      try {
        if (!admit(name, r.parts.length, r.urgent)) return false;
        for (const p of r.parts) voice(p, r.urgent);
        if (r.silence) silence(r.silence);
        return true;
      } catch { return false; }
    },
    /* 'yok' | 'bekliyor' (ilk dokunuş) | 'calisiyor' | 'askida' */
    state: () => (!Context ? 'yok' : !ctx || ctx.state === 'closed' ? 'bekliyor' : running() ? 'calisiyor' : 'askida')
  };
}
