/* ============================================================================
 * costumes.js — Kostümlerin özel yetenekleri, Sv. 1–5 değerleri ve yükseltme
 * bedelleri. Oyun (passives.js), mağaza ve admin paneli aynı sayıları buradan okur:
 * kartta yazan ile savaşta olan ayrışmasın. Yalnızca data.js'i import eder.
 * ==========================================================================*/
import { SKINS } from './data.js';

export const MAX_COSTUME_LEVEL = 5;

const pct = n => `%${Math.round(n * 100)}`;
const pct1 = n => `%${(n * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 })}`;
const int = n => `${n}`;
const extra = n => `+${pct(n)}`;
const less = n => `-${pct(n)}`;
const sec = n => `${n.toLocaleString('tr-TR')} sn`;

/* `v`: her değerin Sv. 1…5 karşılığı. Yüzdeler, demirci ve kart bonusları dahil o anki kılıç hasarına göredir.
 * `every`: yeteneği tetikleyen isabetli savuruş sayısı (aynı savuruşta kaç rakip vurulursa vurulsun 1 sayılır).
 * `daze`: sersemletme (sn; bosslarda kısalır), `weak`: yanan rakibin hasarından düşen oran, `veil`: atılmadan sonraki dokunulmazlık (sn).
 * `rows`: mağaza kartındaki satırlar → [etiket, anahtar, biçim].
 * `shadow`: Ayna rakibi bu kostümü kopyalayınca yetenek değerlerinin çarpanı. `flare`: Cehennem gölgesinin tutuşma anındaki
 * darbesi (yanmanın saniyelik hasarının katı). `shadowWidth`: aynanın gölge izinin genişliği. */
export const KITS = [
  {
    passive: 'Yolcu Azmi', icon: '🍃', base: 500, shadow: 1,
    how: '3. kombo darbesi toz kaldırarak rakipleri geri savurur ve daha sert vurur.',
    v: { power: [0.10, 0.13, 0.16, 0.20, 0.25], push: [26, 30, 34, 39, 45] },
    rows: [['3. darbe hasarı', 'power', extra], ['Savurma', 'push', int]]
  },
  {
    passive: 'Çelik Siper', icon: '🛡️', base: 900, shadow: 0.50, every: 5, radius: 125,
    how: 'Her 5. isabetli savuruş kalkanını tazeler ve çevreye çelik bir şok halkası yayar.',
    v: { shield: [6, 8, 11, 15, 20], cap: [25, 35, 45, 60, 80], wave: [0.70, 0.85, 1.00, 1.18, 1.40] },
    rows: [['Kalkan', 'shield', n => `+${n}`], ['Kalkan sınırı', 'cap', int], ['Halka hasarı', 'wave', pct]]
  },
  {
    passive: 'Kızıl Dalga', icon: '🌸', base: 2000, shadow: 0.50, reach: 1.45,
    how: '3. kombo darbesi ileriye kızıl bir kan dalgası salar; dalga isabet ederse canını yeniler.',
    v: { wave: [0.45, 0.55, 0.66, 0.80, 0.95], heal: [0.009, 0.012, 0.015, 0.019, 0.023] },
    rows: [['Dalga hasarı', 'wave', pct], ['Can çalma', 'heal', pct1]]
  },
  {
    passive: 'Yaprak Bıçaklar', icon: '🍀', base: 5000, shadow: 0.24, every: 4, range: 460, hop: 300, snare: 1.6, parry: 18,
    how: 'Her 4. isabetli savuruş, en yakın rakipleri kovalayan yaprak bıçaklar fırlatır. Bıçak değdiğini yavaşlatır, delip sıradakine geçer ve yolundaki mermileri keser.',
    v: { blades: [3, 3, 4, 4, 5], dmg: [0.42, 0.46, 0.46, 0.50, 0.50], pierce: [1, 1, 2, 2, 2] },
    rows: [['Bıçak sayısı', 'blades', int], ['Bıçak hasarı', 'dmg', pct], ['Delme', 'pierce', int]]
  },
  {
    passive: 'Zincir Şimşek', icon: '⚡', base: 12000, shadow: 0.27, range: 280, falloff: 0.8,
    how: '3. kombo darbesine gökten şimşek iner, yakındaki rakiplere sıçrar ve çarptığını kısa süre sersemletir.',
    v: { bolt: [0.88, 1.08, 1.30, 1.56, 1.88], jumps: [3, 4, 5, 6, 7], daze: [0.33, 0.34, 0.36, 0.38, 0.40] },
    rows: [['Şimşek hasarı', 'bolt', pct], ['Sıçrama', 'jumps', int], ['Sersemletme', 'daze', sec]]
  },
  {
    passive: 'Cehennem Ateşi', icon: '🔥', base: 28000, shadow: 0.08, burnTime: 3, flare: 2,
    how: 'Kılıcının değdiği rakip 3 sn yanar ve daha zayıf vurur; yanarken ölürse kıvılcımlarla patlayıp çevresini kavurur.',
    v: { weak: [0.40, 0.43, 0.46, 0.50, 0.54], burn: [1.00, 1.18, 1.36, 1.58, 1.85], blast: [0.80, 1.00, 1.20, 1.50, 1.80], radius: [105, 112, 120, 128, 138] },
    rows: [['Yanma (sn başına)', 'burn', pct], ['Yananın hasarı', 'weak', less], ['Patlama hasarı', 'blast', pct], ['Patlama alanı', 'radius', int]]
  },
  {
    passive: 'Gölge Adımı', icon: '🌑', base: 60000, shadow: 0.35, window: 2.5, width: 70, shadowWidth: 46,
    how: 'Atılma, geniş bir gölge iziyle çevresindeki rakipleri keser, daha çabuk hazır olur ve seni bir an gölgede saklar; 2,5 sn içindeki ilk isabetin garantili ve güçlü kritiktir.',
    v: { trail: [1.10, 1.30, 1.55, 1.85, 2.20], crit: [0.35, 0.50, 0.65, 0.85, 1.05], haste: [0.32, 0.34, 0.36, 0.38, 0.40], veil: [0.50, 0.52, 0.55, 0.58, 0.61] },
    rows: [['Gölge izi hasarı', 'trail', pct], ['Ek kritik hasarı', 'crit', extra], ['Atılma beklemesi', 'haste', less], ['Hasar almazlık', 'veil', sec]]
  },
  {
    passive: 'Yıldız Çöküşü', icon: '🌌', base: 80000, shadow: 0.30, every: 5, delay: 0.26, pull: 0.45,
    how: 'Her 5. isabetli savuruş rakipleri bir çekim noktasına toplar, ardından yıldız patlaması vurup sersemletir.',
    v: { daze: [0.60, 0.62, 0.65, 0.68, 0.72], burst: [2.10, 2.45, 2.85, 3.25, 3.70], radius: [170, 185, 200, 216, 235] },
    rows: [['Patlama hasarı', 'burst', pct], ['Çekim alanı', 'radius', int], ['Sersemletme', 'daze', sec]]
  },
  {
    passive: 'Ejder Güneşi', icon: '☀️', base: 130000, shadow: 0.25, every: 5,
    how: 'Her 5. isabetli savuruş güneş patlaması yaratır ve kalkanını tazeler; rakiplerden fazla altın düşer.',
    v: {
      flare: [2.60, 3.05, 3.50, 4.00, 4.60], radius: [165, 180, 195, 210, 225],
      shield: [11, 12, 13, 15, 17], cap: [52, 60, 68, 76, 88], gold: [0.06, 0.08, 0.10, 0.12, 0.15]
    },
    rows: [['Patlama hasarı', 'flare', pct], ['Patlama alanı', 'radius', int], ['Kalkan', 'shield', n => `+${n}`], ['Kalkan sınırı', 'cap', int], ['Rakip altını', 'gold', extra]]
  },
  {
    passive: 'Hiçlik Yankısı', icon: '🌀', base: 200000, shadow: 0.35, every: 8, delay: 0.24, slow: 2,
    how: 'Her kılıç isabeti bir an sonra hiçlikten yankılanıp yeniden vurur; her 8. isabetli savuruş süpernovayla çevreyi yavaşlatır ve canını yeniler.',
    v: { echo: [0.38, 0.43, 0.48, 0.54, 0.62], drain: [0.034, 0.040, 0.047, 0.055, 0.064], nova: [2.00, 2.40, 2.80, 3.30, 3.90], radius: [180, 195, 210, 225, 240] },
    rows: [['Yankı hasarı', 'echo', pct], ['Süpernova hasarı', 'nova', pct], ['Süpernova alanı', 'radius', int], ['Can yenileme', 'drain', pct1]]
  }
];

export function clampLevel(v) {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.max(1, Math.min(MAX_COSTUME_LEVEL, n)) : 1;
}
/* Kayıttaki alan: her kostümün seviyesi (kimlik → 1…5). Eksik veya bozuk değer Sv. 1 sayılır. */
export function levelsOf(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = Object.fromEntries(SKINS.map(sk => [sk.id, clampLevel(src[sk.id])]));
  /* Bu sürümün tanımadığı kostümlerin seviyesi de saklanır. */
  for (const id of Object.keys(src)) if (!(id in out) && /^\d{1,3}$/.test(id)) out[id] = clampLevel(src[id]);
  return out;
}

/* Sv. n → n+1 bedeli: kostümün değerinin artan bir oranı. Son seviyede null. */
const STEP_COST = [0.20, 0.30, 0.45, 0.65];
export function upgradeCost(id, level) {
  return level >= MAX_COSTUME_LEVEL ? null : Math.round(KITS[id].base * STEP_COST[level - 1] / 5) * 5;
}

export function kitValue(id, key, level) { return KITS[id].v[key][level - 1]; }

/* Mağaza satırları: şu anki değer ve sonraki seviyede değişecekse yeni değer. */
export function kitRows(id, level) {
  return KITS[id].rows.map(([label, key, show]) => {
    const now = show(kitValue(id, key, level));
    const next = level < MAX_COSTUME_LEVEL ? show(kitValue(id, key, level + 1)) : null;
    return { label, now, next: next !== now ? next : null };
  });
}
