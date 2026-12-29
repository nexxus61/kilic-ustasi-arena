/* ============================================================================
 * save-schema.js — `kua2_save` şeması: 12 sistemin sürüm numaralı çekmeceleri, doğrulama ve onarım.
 * Kural bir kez yazılır: her alanın `fix`i bozuk değeri geçerli hâle getirir; doğrulama, `fix`in neyi
 * değiştireceğine bakmaktır. Depolamayı bilmez, saate bakmaz.
 *
 * 1000 bölümün verisi bayrak listesi değil, perde başına bir sayıdır (100'lük sabit dizi, bit bit): ne kadar
 * ilerlenirse ilerlensin boyutu değişmez ve hiçbir kayıt sınırına takılmaz.
 * ==========================================================================*/
import { ACTS, ROOMS_PER_ACT, STAGES, stageInfo } from './progression.js';
import { SYSTEM_IDS } from './contract.js';

export const SCHEMA = 1;                 // kök düzen; bir çekmecenin içi değişirse o çekmecenin `v`si artar
export const GOLD_CAP = 999999999999;
export const MIRROR_TIERS = 6;           // Acemi … Durdurulamaz, Gerçek
export const ACT_BITS = Object.freeze({ bossOdulu: 1, hasarsiz: 2 }); // bolumler.perde içindeki işaretler; 8 bit ayrıldı
export const SLOTS = Object.freeze({ tilsimlar: 2, runler: 3, ustalik: 6 });
const ID = /^[a-z][a-z0-9_-]{0,39}$/;    // harfle başlar: __proto__ gibi adlar elenir
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MAX_IDS = 200;

/* ==================== ALAN TÜRLERİ ==================== */
/* { make: başlangıç değeri, fix: her girdiden geçerli değer } */
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const int = (min, max, def = min) => ({
  make: () => def,
  fix: v => (typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.floor(v))) : def)
});
const bool = { make: () => false, fix: v => v === true };
const day = { make: () => '', fix: v => (typeof v === 'string' && DAY.test(v) ? v : '') };
const id = def => ({ make: () => def, fix: v => (typeof v === 'string' && ID.test(v) ? v : def) });
const ids = (max = MAX_IDS, always = []) => ({
  make: () => [...always],
  fix: v => [...new Set([...always, ...(Array.isArray(v) ? v.filter(x => typeof x === 'string' && ID.test(x)) : [])])].slice(0, max)
});
/* Kimlik → tamsayı. */
const levels = (min, max, count = MAX_IDS) => ({
  make: () => ({}),
  fix: v => Object.fromEntries((isObject(v) ? Object.entries(v) : [])
    .filter(([k, n]) => ID.test(k) && typeof n === 'number' && Number.isFinite(n)).slice(0, count)
    .map(([k, n]) => [k, Math.max(min, Math.min(max, Math.floor(n)))]))
});
/* Uzunluğu değişmeyen tamsayı dizisi: perde başına bir sayı. */
const perAct = max => {
  const cell = int(0, max);
  return { make: () => Array(ACTS).fill(0), fix: v => Array.from({ length: ACTS }, (_, i) => cell.fix(Array.isArray(v) ? v[i] : 0)) };
};
const shape = (fields, settle = d => d) => ({
  make: () => Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, f.make()])),
  fix: v => settle(Object.fromEntries(Object.entries(fields).map(([k, f]) => [k, isObject(v) && v[k] !== undefined ? f.fix(v[k]) : f.make()])))
});
const orNull = field => ({ make: () => null, fix: v => (isObject(v) ? field.fix(v) : null) });

/* ==================== ÇEKMECELER ==================== */
/* v: çekmecenin sürümü • upgrade[n]: v n → n+1. Alan ekleyen veya anlamını değiştiren her sürüm `v`yi artırır.
 * settle: alanlar arası tutarlılık (sahip olunmayan takılamaz, yuva sayısı aşılamaz). */
const equipped = slots => d => { d.takili = d.takili.filter(x => d.sahip.includes(x)).slice(0, slots); return d; };
const drawer = (fields, settle, v = 1, upgrade = {}) => ({ v, upgrade, field: shape({ v: int(v, v), ...fields }, settle) });

const DRAWERS = {
  bolumler: drawer({
    enBolum: int(1, STAGES),          // açılan en yüksek bölüm; geçilen bosslar buradan türer
    perde: perAct(255),               // ACT_BITS
    kosu: orNull(shape({              // süren perde: yenilgi zaten perde başıdır, bu yalnızca sekme kapanırsa
      perde: int(1, ACTS), oda: int(1, ROOMS_PER_ACT), can: int(1, 1000, 1000), tohum: int(0, 0xffffffff), kartlar: levels(1, 9, 24) // can: binde
    }))
  }, d => { if (d.kosu && d.kosu.perde > stageInfo(d.enBolum).perde) d.kosu = null; return d; }),
  rakipler: drawer({ gorulen: ids(), kesilen: int(0, GOLD_CAP) }),
  tuzaklar: drawer({ gorulen: ids() }),
  ayna: drawer({
    kademe: perAct((1 << MIRROR_TIERS) - 1), // perde başına geçilen kademeler, bit bit
    dna: shape({ vur: int(0, GOLD_CAP), atil: int(0, GOLD_CAP), don: int(0, GOLD_CAP) })
  }),
  demirci: drawer({ seviye: levels(0, 999) }),
  tilsimlar: drawer({ sahip: ids(), takili: ids(SLOTS.tilsimlar) }, equipped(SLOTS.tilsimlar)),
  runler: drawer({ sahip: ids(), takili: ids(SLOTS.runler) }, equipped(SLOTS.runler)),
  kostumler: drawer({ sahip: ids(MAX_IDS, ['gezgin']), takili: id('gezgin'), seviye: levels(1, 5) },
    d => { if (!d.sahip.includes(d.takili)) d.takili = 'gezgin'; return d; }),
  ustalik: drawer({ secili: ids(SLOTS.ustalik) }),
  ulti: drawer({ sahip: ids(), takili: id(null) }, d => { if (!d.sahip.includes(d.takili)) d.takili = null; return d; }),
  gunluk: drawer({ gun: day, ilerleme: levels(0, 1e6, 20), alinan: ids(20), odulGunu: day, odulSayisi: int(0, 1e6) }),
  vitrin: drawer({ sahip: ids(), takili: ids(20) }, equipped(20))
};
export const DRAWER_VERSIONS = Object.freeze(Object.fromEntries(SYSTEM_IDS.map(key => [key, DRAWERS[key].v])));

const ROOT = shape({
  v: int(SCHEMA, SCHEMA),
  basladi: int(0, Number.MAX_SAFE_INTEGER),
  kurucu: bool,                        // v1 oyuncusuna kozmetik rozet; hiçbir stata bağlanmaz, sıfırlamada korunur
  cuzdan: shape({ altin: int(0, GOLD_CAP) }),
  ...Object.fromEntries(SYSTEM_IDS.map(key => [key, DRAWERS[key].field]))
});

/* ==================== AÇMA, DOĞRULAMA, SIFIRLAMA ==================== */
export function freshSave(now = 0, { kurucu = false } = {}) { return { ...ROOT.make(), basladi: now, kurucu: kurucu === true }; }
/* "0'dan sıfırla": yalnızca Kurucu bayrağı kalır. */
export function resetSave(old, now = 0) { return freshSave(now, { kurucu: old?.kurucu }); }

/* Kaydın geçerli olmayan alanlarının yolları; boş dizi: kayıt sağlam. */
function difference(a, b, path = '') {
  if (Object.is(a, b)) return [];
  const both = [a, b].every(v => v !== null && typeof v === 'object') && Array.isArray(a) === Array.isArray(b);
  if (!both) return [path || 'kayıt'];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => difference(a[k], b[k], path ? `${path}.${k}` : k));
}
export function saveProblems(raw) { return difference(raw, ROOT.fix(raw)); }

const versionOf = v => (isObject(v) && Number.isInteger(v.v) && v.v > 0 ? v.v : 1);
/* { durum, save, sorunlar } • durum: 'yeni' (kayıt yok), 'tamam', 'onarildi' veya 'ileri'.
 * 'ileri': kaydı daha yeni bir sürüm yazmış. Ne yorumlanır ne ezilir; çağıran o kaydın üstüne yazmamalıdır. */
export function openSave(raw, now = 0) {
  if (!isObject(raw)) return { durum: 'yeni', save: freshSave(now), sorunlar: [] };
  const ahead = versionOf(raw) > SCHEMA || SYSTEM_IDS.some(key => versionOf(raw[key]) > DRAWERS[key].v);
  if (ahead) return { durum: 'ileri', save: freshSave(now), sorunlar: [] };
  const next = { ...raw };
  for (const key of SYSTEM_IDS) {
    const { v, upgrade } = DRAWERS[key];
    for (let n = versionOf(next[key]); n < v; n++) next[key] = { ...upgrade[n](next[key]), v: n + 1 };
  }
  const sorunlar = saveProblems(next);
  return { durum: sorunlar.length ? 'onarildi' : 'tamam', save: ROOT.fix(next), sorunlar };
}

/* ==================== PERDE BAŞINA BİTLER ==================== */
export const hasBit = (list, act, bit) => (list[act - 1] & bit) !== 0;
export function setBit(list, act, bit) { if (act >= 1 && act <= list.length) list[act - 1] |= bit; }
export const mirrorBit = tier => 1 << tier; // tier: 0 … MIRROR_TIERS - 1
