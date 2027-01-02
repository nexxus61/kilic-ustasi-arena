/* ============================================================================
 * record.js — Sicil: oyuncunun bütün savaşlarından kalan sayaçlar. Oda bitince, yenilince ve düello kapanınca savaşın kendi sayaçlarından
 * toplanır; savaşa hiçbir şey geri vermez. Başarımlar (feats.js) ve Oyuncu Profili (profile.js) buradan okur.
 * ==========================================================================*/
export const GRAND = 50; // her kaçıncı bölüm büyük bosstur
export const isGrand = n => n > 0 && n % GRAND === 0;
/* zafer, yenilgi: yolun odaları • seri, enSeri: üst üste zafer • lekesiz: darbesiz zafer • buyuk, buyukLekesiz: kesilen büyük boss ve darbesizleri • bitirici: tamamlanan zincir
 * kacis: kusursuz kaçış • siyrilma: hasarsız atlatılan arena tehlikesi • pasif: tek savaşta en çok işleyen pasif • ayna: kazanılan düello • sure: savaşta geçen saniye
 * acik: kazanılan başarımlar • cerceve: profilin çerçevesi • rozet: profil kartında öne çıkan dört başarım, boş yuva '' (feats.js → setBadge) */
const COUNTERS = Object.freeze(['zafer', 'yenilgi', 'seri', 'enSeri', 'lekesiz', 'buyuk', 'buyukLekesiz', 'bitirici', 'kacis', 'siyrilma', 'pasif', 'ayna', 'sure']);
export const BADGES = 4;
export const freshRecord = () => ({ ...Object.fromEntries(COUNTERS.map(k => [k, 0])), acik: [], cerceve: 'sade', rozet: Array(BADGES).fill('') });
const MOST = 1e9;

/* Bu odada (iz: dna.js → freshTrace) ne kadar artmış */
const grown = (w, id) => w.tally[id] - (w.iz?.ilk[id] || 0);
function add(r, k, n) { r[k] = Math.min(MOST, r[k] + Math.max(0, Math.round(n) || 0)); }
/* Kazanılsa da kaybedilse de sayılanlar */
function gather(r, w) {
  add(r, 'bitirici', grown(w, 'finished')); add(r, 'kacis', grown(w, 'perfect')); add(r, 'siyrilma', w.hazard?.siyrilma || 0); add(r, 'sure', w.time - (w.iz?.bas || 0));
  r.pasif = Math.max(r.pasif, grown(w, 'sparks'));
}
/* Yolun n. bölümü geçildi. */
export function recordRoom(save, w, n) {
  const r = save.sicil, clean = !grown(w, 'hits'); gather(r, w); add(r, 'zafer', 1); add(r, 'seri', 1); r.enSeri = Math.max(r.enSeri, r.seri);
  if (clean) add(r, 'lekesiz', 1); if (isGrand(n)) { add(r, 'buyuk', 1); if (clean) add(r, 'buyukLekesiz', 1); }
}
export function recordLoss(save, w) { const r = save.sicil; gather(r, w); add(r, 'yenilgi', 1); r.seri = 0; }
/* İkinci Şans: oda sürüyor, hünerleri bitince bir kez sayılır. Düşüşün kendisi ve bozulan seri yazılı kalır. was: düşmeden önceki sicil */
export function reopenRoom(save, was) { for (const k of ['bitirici', 'kacis', 'siyrilma', 'pasif', 'sure']) save.sicil[k] = was[k]; }
export function recordDuel(save, w) { const r = save.sicil; gather(r, w); if (w.phase === 'won') add(r, 'ayna', 1); }
/* Sonsuz Çember'in dalgası: rekorları endless.js tutar, buraya yalnızca hüner ve süre girer. */
export const recordWave = (save, w) => gather(save.sicil, w);
export const winRate = ({ zafer, yenilgi }) => (zafer + yenilgi ? Math.round(zafer / (zafer + yenilgi) * 100) : 0);

/* Onarım. Sicili olmayan eski kayıtta (raw yok) yoldan ve Ayna'dan bilinen kadarı yazılır; ölçülmemiş hünerler sıfırdan başlar. */
export function cleanRecord(save, raw) {
  const r = save.sicil = freshRecord(), whole = v => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(MOST, Math.floor(v))) : 0);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { r.zafer = save.enBolum; r.buyuk = Math.floor(save.enBolum / GRAND); r.ayna = save.ayna.gecti; return; }
  for (const k of COUNTERS) r[k] = whole(raw[k]); r.enSeri = Math.max(r.enSeri, r.seri);
}
