/* ============================================================================
 * dna.js — Savaş DNA'sı: oyuncunun sekiz alışkanlığı. Her bölümün sonunda o bölümün ölçümü kayan ortalamaya katılır; 750 ve 1000'in
 * Sevgilisi en baskın olanına göre hamlelerini tartar (lover.js), Bilek Karnesi oyuncuya gösterir (wrist.js). Yalnızca savaşın kendi sayaçlarını okur: aynı savaş hep aynı ölçümü verir.
 * ==========================================================================*/
import { TICK } from './tuning.js';
import { txt } from './i18n.js';

/* Kayıtta hepsi 0–1'dir, 0,5 nötrdür; ekranda ve Online'da yüzdedir (percentOf). ad, az, cok: ekran ve belge için • top: 1 sayılan değer */
export const HABITS = Object.freeze({
  atilSikligi: Object.freeze({ get ad() { return txt('dna.atilSikligi.ad'); }, get az() { return txt('dna.atilSikligi.az'); }, get cok() { return txt('dna.atilSikligi.cok'); }, top: 0.6 }),       // saniyedeki ATIL
  donOrani: Object.freeze({ get ad() { return txt('dna.donOrani.ad'); }, get az() { return txt('dna.donOrani.az'); }, get cok() { return txt('dna.donOrani.cok'); }, top: 1 }),      // dolabileceği kaç DÖN'ün kaçı kullanıldı
  mesafeTercihi: Object.freeze({ get ad() { return txt('dna.mesafeTercihi.ad'); }, get az() { return txt('dna.mesafeTercihi.az'); }, get cok() { return txt('dna.mesafeTercihi.cok'); }, from: 60, top: 260 }), // en yakın rakibin ortalama uzaklığı
  ultiZamanlamasi: Object.freeze({ get ad() { return txt('dna.ultiZamanlamasi.ad'); }, get az() { return txt('dna.ultiZamanlamasi.az'); }, get cok() { return txt('dna.ultiZamanlamasi.cok'); }, top: 6 }),  // dolu ultinin ortalama bekleyişi (sn)
  komboDisiplini: Object.freeze({ get ad() { return txt('dna.komboDisiplini.ad'); }, get az() { return txt('dna.komboDisiplini.az'); }, get cok() { return txt('dna.komboDisiplini.cok'); }, top: 1, least: 2 }), // başlanan zincirlerin kaçı son vuruşuna vardı • least: bundan az zincir ölçülmez
  agresiflikBaskisi: Object.freeze({ get ad() { return txt('dna.agresiflikBaskisi.ad'); }, get az() { return txt('dna.agresiflikBaskisi.az'); }, get cok() { return txt('dna.agresiflikBaskisi.cok'); }, from: 0.15, top: 0.85 }), // dövüşün ne kadarı saldırıyla geçti
  pasifUstaligi: Object.freeze({ get ad() { return txt('dna.pasifUstaligi.ad'); }, get az() { return txt('dna.pasifUstaligi.az'); }, get cok() { return txt('dna.pasifUstaligi.cok'); }, top: Object.freeze({ kalkanKir: 0.36, gumusKanama: 0.16 }) }), // pasifin saniyede kaç kez işlediği; ısı tek vuruşta, Akış üç yükte dolar
  tehlikeRefleksi: Object.freeze({ get ad() { return txt('dna.tehlikeRefleksi.ad'); }, get az() { return txt('dna.tehlikeRefleksi.az'); }, get cok() { return txt('dna.tehlikeRefleksi.cok'); }, top: 1, dar: 0.35, sakin: 12 }) // dar: bu canın altı tehlikedir • sakin: bu kadar saniye darbesiz geçen seri tamdır
});
export const HABIT_KEYS = Object.freeze(Object.keys(HABITS));
export const BLEND = 0.2, LEAST = 3; // yeni bölümün ortalamadaki payı • bundan kısa bölüm ölçülmez (sn)
const NEUTRAL = 0.5, MOST = 1e6;
const unit = v => Math.max(0, Math.min(1, v)), round = v => Math.round(v * 1000) / 1000;

/* ornek: kaç bölümden öğrenildi */
export const freshDna = () => ({ ornek: 0, ...Object.fromEntries(HABIT_KEYS.map(id => [id, NEUTRAL])) });
/* Ekranın ve Online'ın okuduğu biçim: her alışkanlık 0–100 arasında tam sayı */
export const percentOf = dna => Object.fromEntries(HABIT_KEYS.map(id => [id, Math.round(unit(dna[id]) * 100)]));

/* ==================== ÖLÇÜM ==================== */
/* Odaya girerken sıfırlanır; sayaçların o andaki değeri `ilk`te, savaşın saati `bas`ta saklanır.
 * vurus: saldırıyla geçen süre • seri, enSeri: darbesiz geçen süre • dar: düşük canda geçen süre, darAtil, darYara: o süredeki kaçış ve darbe */
export const freshTrace = (tally, bas = 0) => ({ bas, t: 0, uzak: 0, dolu: 0, kez: 0, was: false, vurus: 0, seri: 0, enSeri: 0, dar: 0, darAtil: 0, darYara: 0, atil: tally.dashes, yara: tally.hits, ilk: { ...tally, by: null } });
/* Dövüşün her adımında: en yakın rakibin uzaklığı, dolu ultinin bekleyişi, saldırının ve tehlikenin süresi. */
export function traceStep(w) {
  const h = w.hero, z = w.iz, { dashes, hits } = w.tally, hurt = hits - z.yara, hop = dashes - z.atil; let least = Infinity; z.yara = hits; z.atil = dashes;
  z.seri = hurt ? 0 : z.seri + TICK; z.enSeri = Math.max(z.enSeri, z.seri); if (h.hp < h.hpMax * HABITS.tehlikeRefleksi.dar) { z.dar += TICK; z.darAtil += hop; z.darYara += hurt; }
  for (const e of w.enemies) if (e.state !== 'dead' && e.state !== 'spawn') least = Math.min(least, Math.hypot(e.x - h.x, e.y - h.y));
  if (least === Infinity) return; // rakip yokken geçen süre alışkanlık değildir
  z.t += TICK; z.uzak += least * TICK; if (h.act === 'swing' || h.act === 'spin' || h.act === 'ulti') z.vurus += TICK;
  const full = !!h.kit.ulti && h.ult >= 1; if (full) { z.dolu += TICK; if (!z.was) z.kez++; } z.was = full;
}
/* Üç payın ağırlıklı ortalaması: sıyrılınan tehlike, düşük canda kaçış, darbesiz seri. Hiç yaşanmayan pay hesaba katılmaz. */
function reflexOf(w, z) {
  const { isabet = 0, siyrilma = 0 } = w.hazard || {}, met = isabet + siyrilma, tight = z.darAtil + z.darYara, parts = [[Math.min(1, z.enSeri / Math.min(HABITS.tehlikeRefleksi.sakin, z.t)), 1]];
  if (met) parts.push([siyrilma / met, 2]); if (tight) parts.push([z.darAtil / tight, 1]);
  return parts.reduce((sum, [v, k]) => sum + v * k, 0) / parts.reduce((sum, [, k]) => sum + k, 0);
}
/* Biten bölümün ölçümü; çok kısaysa null. Yaşanmamış alışkanlık (dolmayan ulti, başlanmayan zincir, pasifsiz kit) null'dır: ortalamaya katılmaz. */
export function readTrace(w) {
  const z = w.iz, { t, uzak, dolu, kez, vurus, ilk } = z, { atilSikligi: a, donOrani: d, mesafeTercihi: m, ultiZamanlamasi: u, komboDisiplini: k, agresiflikBaskisi: g, pasifUstaligi: p } = HABITS, did = id => w.tally[id] - ilk[id]; if (t < LEAST) return null;
  return {
    atilSikligi: round(unit(did('dashes') / t / a.top)), donOrani: round(unit(did('spins') / Math.max(1, t / w.hero.kit.spin.rest) / d.top)),
    mesafeTercihi: round(unit((uzak / t - m.from) / (m.top - m.from))), ultiZamanlamasi: kez ? round(unit(dolu / kez / u.top)) : null,
    komboDisiplini: did('chains') >= k.least ? round(unit(did('finished') / did('chains') / k.top)) : null, agresiflikBaskisi: round(unit((vurus / t - g.from) / (g.top - g.from))),
    pasifUstaligi: w.hero.kit.pasif ? round(unit(did('sparks') / t / p.top[w.hero.kit.pasif.is])) : null, tehlikeRefleksi: round(unit(reflexOf(w, z)))
  };
}

/* ==================== KAYIT ==================== */
/* İlk bölümler düz ortalamadır, sonra her yeni bölüm beşte bir ağırlıktadır: eski alışkanlık yavaşça unutulur. */
export function learn(dna, seen) {
  if (!seen) return false;
  const k = Math.max(BLEND, 1 / (dna.ornek + 1));
  for (const id of HABIT_KEYS) if (typeof seen[id] === 'number') dna[id] = round(dna[id] + (seen[id] - dna[id]) * k);
  dna.ornek = Math.min(MOST, dna.ornek + 1); return true;
}
/* Bozuk ve eksik alan nötrdür: dört alışkanlıklı eski kayıt ölçtüklerini korur, yeni dördü ortadan başlar; örneği olmayan kayıt hiç öğrenilmemiş sayılır. */
export function cleanDna(raw) {
  const next = freshDna(); if (!Number.isInteger(raw?.ornek) || raw.ornek < 1) return next;
  next.ornek = Math.min(MOST, raw.ornek); for (const id of HABIT_KEYS) if (typeof raw[id] === 'number' && Number.isFinite(raw[id])) next[id] = round(unit(raw[id]));
  return next;
}
/* En baskın n alışkanlık: nötrden en uzak olanlar. yon: 1 çok, −1 az • guc: ne kadar baskın (0–1). Eşitlikte tablo sırası. */
export const habitsOf = (dna, n) => (dna.ornek ? HABIT_KEYS.map(id => ({ id, yon: dna[id] >= NEUTRAL ? 1 : -1, guc: round(Math.abs(dna[id] - NEUTRAL) * 2) })).filter(x => x.guc > 0).sort((a, b) => b.guc - a.guc).slice(0, n) : []);
