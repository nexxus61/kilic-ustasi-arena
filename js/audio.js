/* ============================================================================
 * audio.js — Prosedürel Web Audio: müzik, efektler ve mobil titreşim. Ses dosyası yoktur; her tını
 * osilatör ve gürültüden üretilir. Yalnızca state.js'i import eder.
 * Zincir: ses → ana kazanç → sınırlayıcı → çıkış. Aynı anda en çok MAX_VOICES kaynak çalar.
 * ==========================================================================*/
import { save } from './state.js';

const NOTES = [293.66, 349.23, 440, 523.25, 440, 349.23, 329.63, 392, 261.63, 329.63, 392, 523.25];
const MAX_VOICES = 24;
const KIND_GAP = 0.035; // aynı tür ses en erken bu kadar sonra yeniden başlar (sn): kalabalıkta üst üste binip patlamasın
const MASTER = 0.72;    // sınırlayıcının kendi yükseltmesini dengeler: kısık sesler eski yüksekliğinde kalır

let audioCtx = null;
let master = null, noise = null;
let musicTimer = null;
let step = 0;

const isRunning = () => audioCtx !== null && audioCtx.state === 'running';
const wanted = () => !document.hidden && (save.musicOn || save.sfxOn);

function buildChain() {
  master = audioCtx.createGain();
  master.gain.value = MASTER;
  const limiter = audioCtx.createDynamicsCompressor();
  limiter.threshold.value = -8; limiter.knee.value = 4; limiter.ratio.value = 20;
  limiter.attack.value = 0.002; limiter.release.value = 0.12;
  master.connect(limiter); limiter.connect(audioCtx.destination);
  noise = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.6), audioCtx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
}

/* Kullanıcı dokunuşunda ve ses ayarı değişince çağrılır: bağlamı gerekiyorsa oluşturur,
 * askıdaysa sürdürür; müzik ve efekt kapalıysa hiç oluşturmaz, varsa askıya alır.
 * iOS, telefon araması/kilit sonrası 'suspended' yerine 'interrupted' bildirir. */
export function ensureAudio() {
  if (!wanted()) { suspendAudio(); return; }
  try {
    if (audioCtx?.state === 'closed') { audioCtx = null; voices.length = 0; startedAt.clear(); } // sistem kapattı: sonraki dokunuşta yenisi kurulur
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      buildChain();
      audioCtx.onstatechange = syncAudio;
    }
    if (!isRunning()) audioCtx.resume().catch(() => {});
  } catch { /* ses desteklenmiyor */ }
  syncAudio();
}

export function suspendAudio() {
  if (isRunning()) audioCtx.suspend().catch(() => {});
  syncAudio();
}

/* Arka plandan dönüş: bağlam henüz yoksa oluşturmaz (kullanıcı dokunuşu gerekir). */
export function resumeAudio() { if (audioCtx) ensureAudio(); }

/* Müzik zamanlayıcısı yalnızca ses gerçekten çalabiliyorken yaşar. */
function syncAudio() {
  /* resume() tamamlanmadan arka plana geçildiyse bağlam sonradan açılabilir: geri kapat. */
  if (isRunning() && !wanted()) audioCtx.suspend().catch(() => {});
  const play = isRunning() && wanted() && save.musicOn;
  if (play && musicTimer === null) musicTimer = setInterval(playNote, 580);
  else if (!play && musicTimer !== null) { clearInterval(musicTimer); musicTimer = null; }
}

/* ==================== SES HAVUZU ==================== */
const voices = [];           // çalan kaynaklar, eskiden yeniye: { src, nodes, loud }
const startedAt = new Map(); // tür → son başlangıç

function release(v) {
  const i = voices.indexOf(v);
  if (i >= 0) voices.splice(i, 1);
  v.src.onended = null;
  for (const n of v.nodes) n.disconnect();
}
/* `need` kaynaklık yer var mı? loud (uyarı, çarpışma, kritik): yer yoksa en eski sıradan sesi susturur. */
function admit(kind, need, loud) {
  const t = audioCtx.currentTime, last = startedAt.get(kind);
  if (last !== undefined && t - last < KIND_GAP) return false;
  while (voices.length + need > MAX_VOICES) {
    const old = loud && (voices.find(v => !v.loud) || voices[0]);
    if (!old) return false;
    try { old.src.stop(); } catch { /* henüz başlamamış */ }
    release(old);
  }
  startedAt.set(kind, t);
  return true;
}
/* [tür, frekans, son frekans, süre, yükseklik, gecikme, yükselme]. 'noise': bant geçiren süzgeçten geçen gürültü. */
function voice([type, from, to, dur, vol, delay = 0, attack = 0.008], loud) {
  const t = audioCtx.currentTime + delay, g = audioCtx.createGain(), nodes = [g];
  let src, pitch;
  if (type === 'noise') {
    src = audioCtx.createBufferSource(); src.buffer = noise; src.loop = true;
    const f = audioCtx.createBiquadFilter();
    f.type = 'bandpass'; f.Q.value = 0.9; pitch = f.frequency;
    src.connect(f); f.connect(g); nodes.push(f);
  } else { src = audioCtx.createOscillator(); src.type = type; pitch = src.frequency; src.connect(g); }
  nodes.push(src);
  pitch.setValueAtTime(from, t);
  if (to !== from) pitch.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
  g.gain.setValueAtTime(0.0008, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  g.connect(master);
  const v = { src, nodes, loud };
  voices.push(v);
  src.onended = () => release(v); // biten düğüm zincirde asılı kalmasın
  src.start(t); src.stop(t + dur + 0.02);
}
/* Bağlam çalışmıyorken kaynak oluşturulmaz: saat durduğu için hepsi birikip dönüşte aynı anda çalardı. */
function play(kind, parts, loud = false) {
  if (!save.sfxOn || !isRunning()) return;
  try {
    if (admit(kind, parts.length, loud)) for (const p of parts) voice(p, loud);
  } catch { /* yok say */ }
}

export function tone(freq, dur, type = 'sine', vol = 0.07, slide = 0) {
  play(`${type}${freq}`, [[type, freq, slide ? Math.max(45, freq + slide) : freq, dur, vol, 0, 0.01]]);
}

function playNote() {
  const f = NOTES[step++ % NOTES.length];
  try {
    if (isRunning() && admit('music', 1, false)) voice(['triangle', f, f, 0.72, 0.026, 0, 0.04], false);
  } catch { /* yok say */ }
}

/* ==================== VURUŞ ==================== */
/* Kostümün element ailesi, isabete kısa ve kısık bir katman ekler: taş, çelik, kan, zümrüt, şimşek, alev, gölge, kozmik, altın, hiçlik. */
const HIT = [
  [['noise', 700, 320, 0.07, 0.05]],
  [['triangle', 2350, 1980, 0.11, 0.022], ['triangle', 3480, 3300, 0.07, 0.012]],
  [['noise', 2900, 900, 0.09, 0.055], ['sine', 240, 130, 0.09, 0.024]],
  [['sine', 2650, 3350, 0.07, 0.022], ['triangle', 3960, 3960, 0.05, 0.012]],
  [['sawtooth', 1700, 320, 0.07, 0.020], ['noise', 4200, 2400, 0.05, 0.050]],
  [['noise', 950, 210, 0.16, 0.085], ['sine', 150, 85, 0.12, 0.028]],
  [['sine', 138, 58, 0.18, 0.055], ['triangle', 520, 190, 0.09, 0.014]],
  [['sine', 1570, 2090, 0.13, 0.020], ['sine', 2355, 2355, 0.10, 0.012]],
  [['noise', 1300, 380, 0.12, 0.060], ['triangle', 880, 1175, 0.12, 0.020]],
  [['sine', 98, 44, 0.24, 0.058], ['triangle', 740, 185, 0.14, 0.015]]
];
/* Yeteneğin tetiklenme tınısı: aynı ailenin geniş hâli. */
const PROC = [
  [['noise', 420, 150, 0.20, 0.090], ['sine', 120, 60, 0.18, 0.045]],
  [['triangle', 1320, 880, 0.26, 0.040], ['triangle', 1980, 1760, 0.20, 0.024], ['noise', 3400, 1800, 0.08, 0.050]],
  [['noise', 2200, 480, 0.24, 0.090], ['sawtooth', 210, 95, 0.22, 0.030]],
  [['triangle', 1180, 2360, 0.14, 0.032], ['sine', 1770, 3540, 0.16, 0.022, 0.05], ['sine', 2360, 4100, 0.14, 0.016, 0.10]],
  [['sawtooth', 1400, 120, 0.18, 0.045], ['noise', 5200, 900, 0.16, 0.080], ['sine', 90, 45, 0.24, 0.050]],
  [['noise', 620, 110, 0.36, 0.120], ['sawtooth', 130, 62, 0.28, 0.045]],
  [['sine', 170, 48, 0.40, 0.080], ['triangle', 640, 150, 0.26, 0.026], ['noise', 380, 130, 0.24, 0.050]],
  [['sine', 150, 420, 0.32, 0.055], ['sine', 1046, 2093, 0.30, 0.026], ['triangle', 1568, 3136, 0.26, 0.014, 0.06]],
  [['sawtooth', 165, 330, 0.34, 0.042], ['triangle', 880, 1320, 0.30, 0.030], ['noise', 900, 260, 0.24, 0.075]],
  [['sine', 82, 38, 0.52, 0.085], ['sawtooth', 620, 90, 0.38, 0.028], ['sine', 1240, 310, 0.34, 0.018, 0.05]]
];
const GATHER = [['sine', 1240, 180, 0.26, 0.045], ['triangle', 620, 210, 0.26, 0.022]]; // Yıldız Çöküşü'nün çekim anı
const CRIT = [ // tok gövde + keskin çatlama: olağan kesişten hemen ayrılır
  ['sine', 210, 52, 0.17, 0.115, 0, 0.003], ['noise', 5200, 2600, 0.055, 0.100, 0, 0.002], ['square', 1560, 780, 0.075, 0.026, 0, 0.003]
];
/* id: vuran kostüm; -1: kılıçtan gelmeyen vuruş (gölge ordusu, şok dalgası), element katmanı olmaz. */
export function hitSound(id, crit) {
  play('thud', [['triangle', crit ? 430 : 180, crit ? 360 : 110, 0.1, 0.06]]);
  if (crit) play('crit', CRIT, true);
  if (id >= 0) play('element', HIT[id]);
}
export function procSound(id, variant) {
  if (variant === 'gather') play('gather', GATHER); else play(`proc${id}`, PROC[id]);
}
/* Uyumsuz üst tonlar: çeliğin çeliğe çarpıp çınlaması. */
export function clashSound() {
  play('clash', [
    ['noise', 6200, 3600, 0.06, 0.140, 0, 0.001], ['sine', 1244, 1236, 0.62, 0.062, 0, 0.002], ['sine', 2089, 2077, 0.50, 0.046, 0, 0.002],
    ['triangle', 3322, 3300, 0.36, 0.028, 0, 0.002], ['sine', 4731, 4700, 0.24, 0.018, 0, 0.002], ['sine', 190, 70, 0.14, 0.080, 0, 0.002]
  ], true);
}

/* ==================== AYNA RAKİBİ ==================== */
/* Zaman Çarpıtma: iki ters çan ve 0,80 sn'lik kaçış penceresi boyunca yükselen gerilim; ardından sönerek yinelenen yankı. */
const MIRROR = {
  warpWarn: [['sine', 1568, 1568, 0.30, 0.070, 0, 0.004], ['sine', 1109, 1109, 0.42, 0.070, 0.13, 0.004], ['sawtooth', 110, 440, 0.80, 0.034, 0, 0.45], ['sine', 330, 1320, 0.80, 0.030, 0, 0.60]],
  warpHit: [['sine', 392, 98, 0.46, 0.085, 0, 0.004], ['sine', 392, 98, 0.42, 0.046, 0.16, 0.004], ['sine', 392, 98, 0.38, 0.024, 0.32, 0.004], ['noise', 1800, 260, 0.36, 0.060]],
  ultWarn: [['square', 392, 392, 0.16, 0.034], ['square', 587, 587, 0.26, 0.036, 0.15], ['sine', 98, 196, 0.60, 0.060, 0, 0.30]],
  meteor: [['noise', 520, 90, 0.50, 0.150], ['sine', 120, 36, 0.50, 0.110]],
  mirrorWind: [['sine', 260, 420, 0.12, 0.022]],
  mirrorSpin: [['sawtooth', 140, 320, 0.58, 0.032, 0, 0.30]],
  mirrorSwing: [['triangle', 250, 150, 0.13, 0.060], ['noise', 1700, 600, 0.09, 0.040]],
  mirrorDash: [['sine', 300, 470, 0.13, 0.050]]
};
const URGENT = new Set(['warpWarn', 'warpHit', 'ultWarn']);
/* name: yukarıdakilerden biri veya kostüme bağlı olanlar: shadowWarn (kısık ön ses), proc, hit. */
export function mirrorSound(name, id = 0) {
  if (name === 'proc') procSound(id);
  else if (name === 'hit') play('mirrorHit', HIT[id]);
  else if (name === 'shadowWarn') { // yeteneğin ilk tonunun kısılmış, yükselen hâli
    const [type, from] = PROC[id][0], f = type === 'noise' ? 330 : from;
    play('shadowWarn', [['sine', f * 0.75, f * 1.5, 0.34, 0.042, 0, 0.16]]);
  } else play(name, MIRROR[name], URGENT.has(name));
}

/* ==================== TİTREŞİM ==================== */
/* iOS Safari ve masaüstünde yoktur; orada sessizce hiçbir şey yapmaz. */
export const canVibrate = typeof navigator.vibrate === 'function' && matchMedia('(pointer: coarse)').matches;
let buzzUntil = 0;
export function buzz(ms) {
  if (!canVibrate || !save.hapticOn) return;
  /* Sayfaya hiç dokunulmadan titreşim istemek tarayıcıda uyarı yazdırır. */
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  const now = performance.now();
  if (now < buzzUntil) return; // art arda vuruşlar tek uzun vızıltıya dönüşmesin
  buzzUntil = now + ms + 70;
  try { navigator.vibrate(ms); } catch { /* yok say */ }
}
