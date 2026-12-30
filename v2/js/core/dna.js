/* ============================================================================
 * dna.js — Savaş DNA'sı: oyuncunun dört alışkanlığı. Her bölümün sonunda o bölümün ölçümü kayan ortalamaya katılır; 750 ve 1000'in
 * Sevgilisi en baskın olanına göre hamlelerini tartar (lover.js). Yalnızca savaşın kendi sayaçlarını okur: aynı savaş hep aynı ölçümü verir.
 * ==========================================================================*/
import { TICK } from './tuning.js';

/* Hepsi 0–1'dir, 0,5 nötrdür. ad, az, cok: Motor Odası ve belge için • top: 1 sayılan değer */
export const HABITS = Object.freeze({
  atilSikligi: Object.freeze({ ad: 'ATIL sıklığı', az: 'az kaçar', cok: 'sık kaçar', top: 0.6 }),       // saniyedeki ATIL
  donOrani: Object.freeze({ ad: 'DÖN oranı', az: 'DÖN\'ü saklar', cok: 'doldukça döner', top: 1 }),      // dolabileceği kaç DÖN'ün kaçı kullanıldı
  mesafeTercihi: Object.freeze({ ad: 'Mesafe tercihi', az: 'dibine girer', cok: 'uzak durur', from: 60, top: 260 }), // en yakın rakibin ortalama uzaklığı
  ultiZamanlamasi: Object.freeze({ ad: 'Ulti zamanlaması', az: 'dolunca basar', cok: 'bekletir', top: 6 })  // dolu ultinin ortalama bekleyişi (sn)
});
export const BLEND = 0.2, LEAST = 3; // yeni bölümün ortalamadaki payı • bundan kısa bölüm ölçülmez (sn)
const NEUTRAL = 0.5, MOST = 1e6;
const unit = v => Math.max(0, Math.min(1, v)), round = v => Math.round(v * 1000) / 1000;

/* ornek: kaç bölümden öğrenildi */
export const freshDna = () => ({ ornek: 0, ...Object.fromEntries(Object.keys(HABITS).map(id => [id, NEUTRAL])) });

/* ==================== ÖLÇÜM ==================== */
/* Odaya girerken sıfırlanır; sayaçların o andaki değeri saklanır. */
export const freshTrace = tally => ({ t: 0, uzak: 0, dolu: 0, kez: 0, was: false, atil: tally.dashes, don: tally.spins });
/* Dövüşün her adımında: en yakın rakibin uzaklığı ve dolu ultinin bekleyişi. */
export function traceStep(w) {
  const h = w.hero, z = w.iz; let least = Infinity;
  for (const e of w.enemies) if (e.state !== 'dead' && e.state !== 'spawn') least = Math.min(least, Math.hypot(e.x - h.x, e.y - h.y));
  if (least === Infinity) return; // rakip yokken geçen süre alışkanlık değildir
  z.t += TICK; z.uzak += least * TICK;
  const full = !!h.kit.ulti && h.ult >= 1; if (full) { z.dolu += TICK; if (!z.was) z.kez++; } z.was = full;
}
/* Biten bölümün ölçümü; çok kısaysa null. Ulti hiç dolmadıysa o alışkanlık null'dır: ortalamaya katılmaz. */
export function readTrace(w) {
  const { t, uzak, dolu, kez, atil, don } = w.iz, { atilSikligi: a, donOrani: d, mesafeTercihi: m, ultiZamanlamasi: u } = HABITS; if (t < LEAST) return null;
  return {
    atilSikligi: round(unit((w.tally.dashes - atil) / t / a.top)), donOrani: round(unit((w.tally.spins - don) / Math.max(1, t / w.hero.kit.spin.rest) / d.top)),
    mesafeTercihi: round(unit((uzak / t - m.from) / (m.top - m.from))), ultiZamanlamasi: kez ? round(unit(dolu / kez / u.top)) : null
  };
}

/* ==================== KAYIT ==================== */
/* İlk bölümler düz ortalamadır, sonra her yeni bölüm beşte bir ağırlıktadır: eski alışkanlık yavaşça unutulur. */
export function learn(dna, seen) {
  if (!seen) return false;
  const k = Math.max(BLEND, 1 / (dna.ornek + 1));
  for (const id of Object.keys(HABITS)) if (seen[id] !== null) dna[id] = round(dna[id] + (seen[id] - dna[id]) * k);
  dna.ornek = Math.min(MOST, dna.ornek + 1); return true;
}
/* Bozuk alan nötrdür; örneği olmayan kayıt hiç öğrenilmemiş sayılır. */
export function cleanDna(raw) {
  const next = freshDna(); if (!Number.isInteger(raw?.ornek) || raw.ornek < 1) return next;
  next.ornek = Math.min(MOST, raw.ornek); for (const id of Object.keys(HABITS)) if (typeof raw[id] === 'number' && Number.isFinite(raw[id])) next[id] = round(unit(raw[id]));
  return next;
}
/* En baskın n alışkanlık: nötrden en uzak olanlar. yon: 1 çok, −1 az • guc: ne kadar baskın (0–1). Eşitlikte tablo sırası. */
export const habitsOf = (dna, n) => (dna.ornek ? Object.keys(HABITS).map(id => ({ id, yon: dna[id] >= NEUTRAL ? 1 : -1, guc: round(Math.abs(dna[id] - NEUTRAL) * 2) })).filter(x => x.guc > 0).sort((a, b) => b.guc - a.guc).slice(0, n) : []);
