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

/* `v`: her değerin Sv. 1…5 karşılığı. Yüzdeler, demirci ve kart bonusları dahil o anki kılıç hasarına göredir.
 * `every`: yeteneği tetikleyen isabetli savuruş sayısı (aynı savuruşta kaç rakip vurulursa vurulsun 1 sayılır).
 * `rows`: mağaza kartındaki satırlar → [etiket, anahtar, biçim].
 * `shadow`: Ayna rakibi bu kostümü kopyalayınca yetenek değerlerinin çarpanı. */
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
    v: { wave: [0.45, 0.55, 0.66, 0.80, 0.95], heal: [0.010, 0.013, 0.016, 0.020, 0.025] },
    rows: [['Dalga hasarı', 'wave', pct], ['Can çalma', 'heal', pct1]]
  },
  {
    passive: 'Yaprak Bıçaklar', icon: '🍀', base: 5000, shadow: 0.35, every: 4, range: 460,
    how: 'Her 4. isabetli savuruş, en yakın rakipleri kovalayan yaprak bıçaklar fırlatır.',
    v: { blades: [2, 2, 2, 3, 3], dmg: [0.42, 0.48, 0.55, 0.60, 0.66] },
    rows: [['Bıçak sayısı', 'blades', int], ['Bıçak hasarı', 'dmg', pct]]
  },
  {
    passive: 'Zincir Şimşek', icon: '⚡', base: 12000, shadow: 0.35, range: 240, falloff: 0.7,
    how: '3. kombo darbesine gökten şimşek iner ve yakındaki rakiplere sıçrar.',
    v: { bolt: [0.72, 0.86, 1.00, 1.18, 1.42], jumps: [2, 2, 3, 3, 4] },
    rows: [['Şimşek hasarı', 'bolt', pct], ['Sıçrama', 'jumps', int]]
  },
  {
    passive: 'Cehennem Ateşi', icon: '🔥', base: 28000, shadow: 0.08, burnTime: 3,
    how: 'Kılıcının değdiği rakip 3 sn yanar; yanarken ölürse kıvılcımlarla patlayıp çevresini kavurur.',
    v: { burn: [1.00, 1.18, 1.36, 1.58, 1.85], blast: [0.80, 1.00, 1.20, 1.50, 1.80], radius: [105, 112, 120, 128, 138] },
    rows: [['Yanma (sn başına)', 'burn', pct], ['Patlama hasarı', 'blast', pct], ['Patlama alanı', 'radius', int]]
  },
  {
    passive: 'Gölge Adımı', icon: '🌑', base: 60000, shadow: 0.35, window: 2.5, width: 46,
    how: 'Atılma, içinden geçtiğin rakipleri gölge iziyle keser; 2,5 sn içindeki ilk isabetin garantili ve güçlü kritiktir.',
    v: { trail: [1.10, 1.30, 1.55, 1.85, 2.20], crit: [0.35, 0.50, 0.65, 0.85, 1.05] },
    rows: [['Gölge izi hasarı', 'trail', pct], ['Ek kritik hasarı', 'crit', extra]]
  },
  {
    passive: 'Yıldız Çöküşü', icon: '🌌', base: 110000, shadow: 0.30, every: 5, delay: 0.26, pull: 0.45,
    how: 'Her 5. isabetli savuruş rakipleri bir çekim noktasına toplar, ardından yıldız patlaması vurur.',
    v: { burst: [2.10, 2.45, 2.85, 3.25, 3.70], radius: [170, 185, 200, 216, 235] },
    rows: [['Patlama hasarı', 'burst', pct], ['Çekim alanı', 'radius', int]]
  },
  {
    passive: 'Ejder Güneşi', icon: '☀️', base: 180000, shadow: 0.25, every: 5,
    how: 'Her 5. isabetli savuruş güneş patlaması yaratır ve kalkanını tazeler; rakiplerden fazla altın düşer.',
    v: {
      flare: [2.60, 3.05, 3.50, 4.00, 4.60], radius: [165, 180, 195, 210, 225],
      shield: [6, 8, 10, 12, 15], cap: [35, 45, 55, 65, 80], gold: [0.06, 0.08, 0.10, 0.12, 0.15]
    },
    rows: [['Patlama hasarı', 'flare', pct], ['Patlama alanı', 'radius', int], ['Kalkan', 'shield', n => `+${n}`], ['Kalkan sınırı', 'cap', int], ['Rakip altını', 'gold', extra]]
  },
  {
    passive: 'Hiçlik Yankısı', icon: '🌀', base: 280000, shadow: 0.35, every: 8, delay: 0.24, slow: 2,
    how: 'Her kılıç isabeti bir an sonra hiçlikten yankılanıp yeniden vurur; her 8. isabetli savuruş süpernovayla çevreyi yavaşlatır.',
    v: { echo: [0.38, 0.43, 0.48, 0.54, 0.62], nova: [2.00, 2.40, 2.80, 3.30, 3.90], radius: [180, 195, 210, 225, 240] },
    rows: [['Yankı hasarı', 'echo', pct], ['Süpernova hasarı', 'nova', pct], ['Süpernova alanı', 'radius', int]]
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
