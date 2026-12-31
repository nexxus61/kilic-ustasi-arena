/* ============================================================================
 * wrist.js — Bilek Karnesi: Savaş DNA'sının (dna.js) oyuncuya okunan hâli. En baskın alışkanlıklar bir oyun tarzına denk düşer; ilk cümle
 * tarzı, ikincisi en belirgin alışkanlığı söyler. Yalnızca okur: güç vermez, kayda yazmaz.
 * ==========================================================================*/
import { HABITS, HABIT_KEYS, percentOf } from './dna.js';
import { txt } from './i18n.js';

export const CALIBRATE = 5; // bu kadar oda okunmadan tarz söylenmez
/* Sıradan bir oyuncunun değeri ve ondan ne kadar sapmanın belirgin sayıldığı: her alışkanlığın ortası aynı yerde değildir. */
const USUAL = Object.freeze({ atilSikligi: [0.5, 0.25], donOrani: [0.4, 0.3], mesafeTercihi: [0.38, 0.2], ultiZamanlamasi: [0.5, 0.3], komboDisiplini: [0.55, 0.28], agresiflikBaskisi: [0.5, 0.28], pasifUstaligi: [0.45, 0.28], tehlikeRefleksi: [0.55, 0.28] });
const MOST = 2, CLEAR = 0.8; // tek alışkanlığın en çok ağırlığı • bundan zayıf eğilim "dengeli"dir

/* yon: tarzı kuran alışkanlıklar, 1 çok, −1 az */
const style = (id, yon = {}) => Object.freeze({ get ad() { return txt(`wrist.${id}.ad`); }, get soz() { return txt(`wrist.${id}.soz`); }, yon: Object.freeze(yon) });
export const STYLES = Object.freeze({
  hayalet: style('hayalet', { atilSikligi: 1, tehlikeRefleksi: 1 }),
  kasirga: style('kasirga', { donOrani: 1, agresiflikBaskisi: 1 }),
  ucMenzil: style('ucMenzil', { mesafeTercihi: 1 }),
  bitirici: style('bitirici', { komboDisiplini: 1, agresiflikBaskisi: 1 }),
  yargic: style('yargic', { ultiZamanlamasi: 1, tehlikeRefleksi: 1 }),
  firtina: style('firtina', { agresiflikBaskisi: 1, tehlikeRefleksi: -1 }),
  ritim: style('ritim', { pasifUstaligi: 1, komboDisiplini: 1 }),
  golge: style('golge', { mesafeTercihi: -1, atilSikligi: 1 }),
  stratejist: style('stratejist', { agresiflikBaskisi: -1, ultiZamanlamasi: 1 }),
  kaya: style('kaya', { atilSikligi: -1, mesafeTercihi: -1 }),
  vurkac: style('vurkac', { komboDisiplini: -1, atilSikligi: 1 }),
  fitil: style('fitil', { ultiZamanlamasi: -1, agresiflikBaskisi: 1 }),
  dengeli: style('dengeli')
});
/* Alışkanlığın Sırça'daki karşılığı: [az, çok] */
const READ = Object.freeze({
  get atilSikligi() { return [txt('wrist.atilSikligi.0'), txt('wrist.atilSikligi.1')]; },
  get donOrani() { return [txt('wrist.donOrani.0'), txt('wrist.donOrani.1')]; },
  get mesafeTercihi() { return [txt('wrist.mesafeTercihi.0'), txt('wrist.mesafeTercihi.1')]; },
  get ultiZamanlamasi() { return [txt('wrist.ultiZamanlamasi.0'), txt('wrist.ultiZamanlamasi.1')]; },
  get komboDisiplini() { return [txt('wrist.komboDisiplini.0'), txt('wrist.komboDisiplini.1')]; },
  get agresiflikBaskisi() { return [txt('wrist.agresiflikBaskisi.0'), txt('wrist.agresiflikBaskisi.1')]; },
  get pasifUstaligi() { return [txt('wrist.pasifUstaligi.0'), txt('wrist.pasifUstaligi.1')]; },
  get tehlikeRefleksi() { return [txt('wrist.tehlikeRefleksi.0'), txt('wrist.tehlikeRefleksi.1')]; }
});

const lean = (dna, id) => { const [mid, width] = USUAL[id]; return Math.max(-MOST, Math.min(MOST, (dna[id] - mid) / width)); };
/* En belirgin n alışkanlık: [{ id, yon, guc }], tablo sırası eşitliği bozar */
export const leading = (dna, n = 3) => HABIT_KEYS.map(id => ({ id, guc: lean(dna, id) })).map(({ id, guc }) => ({ id, yon: guc >= 0 ? 1 : -1, guc: Math.abs(guc) })).sort((a, b) => b.guc - a.guc).slice(0, n);
/* Tarzın puanı, onu kuran alışkanlıkların o yöne ne kadar yattığıdır; hepsi aynı yönü göstermiyorsa tarz sayılmaz. */
export function styleOfWrist(dna) {
  let best = 'dengeli', top = CLEAR;
  for (const [id, { yon }] of Object.entries(STYLES)) { const parts = Object.entries(yon).map(([h, d]) => lean(dna, h) * d); if (!parts.length || Math.min(...parts) < 0.2) continue; const score = parts.reduce((a, b) => a + b, 0) / Math.sqrt(parts.length); if (score > top) { top = score; best = id; } }
  return best;
}
/* Ekranın ve profilin okuduğu karne. hazir: yeterince oda okundu mu */
export function readWrist(save) {
  const { dna } = save.hikaye, hazir = dna.ornek >= CALIBRATE, tarz = hazir ? styleOfWrist(dna) : '', [first] = leading(dna, 1), yuzde = percentOf(dna);
  return {
    hazir, oda: Math.min(CALIBRATE, dna.ornek), of: CALIBRATE, ornek: dna.ornek, tarz, ad: tarz ? STYLES[tarz].ad : '',
    soz: hazir ? `${STYLES[tarz].soz} ${READ[first.id][first.yon > 0 ? 1 : 0]}` : txt('wrist.readWrist.soz', { a: Math.min(CALIBRATE, dna.ornek), CALIBRATE }),
    satirlar: HABIT_KEYS.map(id => ({ id, ad: HABITS[id].ad, az: HABITS[id].az, cok: HABITS[id].cok, yuzde: yuzde[id] })), baskin: hazir ? leading(dna, 3).map(x => x.id) : []
  };
}
