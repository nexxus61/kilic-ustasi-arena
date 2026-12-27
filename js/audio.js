/* ============================================================================
 * audio.js — Web Audio müzik ve efekt yönetimi. Yalnızca state.js'i import eder.
 * ==========================================================================*/
import { save } from './state.js';

const NOTES = [293.66, 349.23, 440, 523.25, 440, 349.23, 329.63, 392, 261.63, 329.63, 392, 523.25];

let audioCtx = null;
let musicTimer = null;
let step = 0;

/* Kullanıcı dokunuşunda çağrılır: bağlamı oluşturur veya askıdaysa sürdürür.
 * iOS, telefon araması/kilit sonrası 'suspended' yerine 'interrupted' bildirir. */
export function ensureAudio() {
  if (document.hidden) return;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    resumeAudio();
  } catch (e) { /* ses desteklenmiyor */ }
}

export function suspendAudio() {
  if (audioCtx && audioCtx.state === 'running') audioCtx.suspend().catch(() => {});
}

export function resumeAudio() {
  if (audioCtx && audioCtx.state !== 'running' && audioCtx.state !== 'closed') {
    audioCtx.resume().catch(() => {});
  }
}

export function tone(freq, dur, type = 'sine', vol = 0.07, slide = 0) {
  if (!save.sfxOn || !audioCtx) return;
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
  } catch (e) { /* yok say */ }
}

export function startMusic() {
  if (musicTimer) return;
  musicTimer = setInterval(() => {
    if (!save.musicOn || !audioCtx || audioCtx.state !== 'running') return;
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
    } catch (e) { /* yok say */ }
  }, 580);
}
