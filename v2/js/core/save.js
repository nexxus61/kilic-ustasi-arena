/* ============================================================================
 * save.js — v2 kaydının içi. Şimdilik yalnızca denemelerin en iyi sonucu; her yeni sistem kendi alanını getirir.
 * Depolamayı bilmez, saate bakmaz. Bozuk alan yalnızca kendisi onarılır.
 * ==========================================================================*/
import { LEVELS, TRIALS } from './tuning.js';

export const SCHEMA = 2; // 1: boş iskeletin kaydı. İçinde ilerleme yoktu, yalnızca Kurucu bayrağı taşınır

const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const whole = (v, max) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
export const recordKey = (trial, level) => `${trial}_${level}`;
const KEYS = Object.keys(TRIALS).flatMap(t => Object.keys(LEVELS).map(l => [recordKey(t, l), TRIALS[t].rooms.length]));

export function freshSave(now = 0, { kurucu = false } = {}) { return { v: SCHEMA, basladi: whole(now, Number.MAX_SAFE_INTEGER), kurucu: kurucu === true, deneme: {} }; }
/* "Baştan başlat": yalnızca Kurucu bayrağı kalır. */
export function resetSave(old, now = 0) { return freshSave(now, { kurucu: old?.kurucu }); }

/* { durum, save, sorunlar } • durum: 'yeni' | 'tamam' | 'onarildi' | 'ileri'
 * 'ileri': kaydı daha yeni bir sürüm yazmış. Yorumlanmaz; çağıran üstüne yazmamalıdır. */
export function openSave(raw, now = 0) {
  if (!isObject(raw)) return { durum: 'yeni', save: freshSave(now), sorunlar: [] };
  if (Number.isInteger(raw.v) && raw.v > SCHEMA) return { durum: 'ileri', save: freshSave(now), sorunlar: [] };
  if (raw.v !== SCHEMA) return { durum: 'yeni', save: resetSave(raw, now), sorunlar: [] };
  const save = freshSave(raw.basladi, { kurucu: raw.kurucu });
  for (const [key, rooms] of KEYS) {
    const r = isObject(raw.deneme) ? raw.deneme[key] : undefined;
    if (isObject(r)) save.deneme[key] = { oda: whole(r.oda, rooms), sure: whole(r.sure, 1e9), kac: whole(r.kac, 1e6) };
  }
  const sorunlar = JSON.stringify(save) === JSON.stringify(raw) ? [] : ['kayıt'];
  return { durum: sorunlar.length ? 'onarildi' : 'tamam', save, sorunlar };
}
/* Sonucu işler. oda: temizlenen oda • sure: en kısa zafer (ms), 0: henüz bitmedi. Rekor kırıldıysa true. */
export function recordResult(save, w) {
  const key = recordKey(w.trial, w.level), rooms = w.rooms.length, won = w.phase === 'won', cleared = won ? rooms : w.room;
  const old = save.deneme[key] || { oda: 0, sure: 0, kac: 0 }, ms = Math.round(w.time * 1000);
  const better = cleared > old.oda || (won && (!old.sure || ms < old.sure));
  save.deneme[key] = { oda: Math.max(old.oda, cleared), sure: won ? Math.min(old.sure || Infinity, ms) : old.sure, kac: old.kac + 1 };
  return better;
}
