/* ============================================================================
 * audio.js — Web Audio müzik ve efekt yönetimi, mobil titreşim. Yalnızca state.js'i import eder.
 * ==========================================================================*/
import { save } from './state.js';

const NOTES = [293.66, 349.23, 440, 523.25, 440, 349.23, 329.63, 392, 261.63, 329.63, 392, 523.25];

let audioCtx = null;
let musicTimer = null;
let step = 0;

const isRunning = () => audioCtx !== null && audioCtx.state === 'running';
const wanted = () => !document.hidden && (save.musicOn || save.sfxOn);

/* Kullanıcı dokunuşunda ve ses ayarı değişince çağrılır: bağlamı gerekiyorsa oluşturur,
 * askıdaysa sürdürür; müzik ve efekt kapalıysa hiç oluşturmaz, varsa askıya alır.
 * iOS, telefon araması/kilit sonrası 'suspended' yerine 'interrupted' bildirir. */
export function ensureAudio() {
  if (!wanted()) { suspendAudio(); return; }
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      audioCtx.onstatechange = syncAudio;
    }
    if (!isRunning() && audioCtx.state !== 'closed') audioCtx.resume().catch(() => {});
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

/* Bağlam çalışmıyorken node oluşturulmaz: saat durduğu için hepsi birikip dönüşte aynı anda çalardı. */
export function tone(freq, dur, type = 'sine', vol = 0.07, slide = 0) {
  if (!save.sfxOn || !isRunning()) return;
  try {
    const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(45, freq + slide), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* yok say */ }
}

function playNote() {
  try {
    const t = audioCtx.currentTime, o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(NOTES[step % NOTES.length], t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.026, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.72);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(t); o.stop(t + 0.75);
    step++;
  } catch { /* yok say */ }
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
