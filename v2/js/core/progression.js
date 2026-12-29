/* ============================================================================
 * progression.js — 1000 bölümün iskeleti: 100 perde × 10 oda, boss yerleri, zorluk ve
 * kalıcı güç eğrileri. Bölüm listesi yoktur; her şey bölüm numarasından türer.
 * Hiçbir modülü import etmez. Sayıların gerekçesi: ARCHITECTURE.md.
 * ==========================================================================*/
export const STAGES = 1000;
export const ROOMS_PER_ACT = 10;
export const ACTS = STAGES / ROOMS_PER_ACT;
export const BIG_BOSS_EVERY = 50;
export const FINAL_STAGE = 500;      // gerçek ana final; sonrası "Usta Yolu"
export const POWER_CAP_STAGE = 550;  // kalıcı güç burada tavana oturur, sonrası yalnızca beceridir
export const POWER_GAIN = 0.6;       // tavandaki kalıcı güç: 1 + 0,6

/* Oda türleri. Ayna Düellosu bölüm değildir ama aynı iyileşme bütçesini kullanır. */
export const ROOM_KINDS = Object.freeze(['oda', 'ara_boss', 'buyuk_boss', 'ayna']);

export function clampStage(n) {
  const s = Math.floor(Number(n));
  return Number.isFinite(s) ? Math.max(1, Math.min(STAGES, s)) : 1;
}
/* { bolum, perde: 1–100, oda: 1–10, tur, final, ustaYolu } */
export function stageInfo(n) {
  const bolum = clampStage(n);
  return {
    bolum,
    perde: Math.ceil(bolum / ROOMS_PER_ACT),
    oda: (bolum - 1) % ROOMS_PER_ACT + 1,
    tur: bolum % BIG_BOSS_EVERY === 0 ? 'buyuk_boss' : bolum % ROOMS_PER_ACT === 0 ? 'ara_boss' : 'oda',
    final: bolum === FINAL_STAGE,
    ustaYolu: bolum > FINAL_STAGE
  };
}
/* Yenilgi perdenin ilk odasına döndürür. */
export function actStart(n) { return (stageInfo(n).perde - 1) * ROOMS_PER_ACT + 1; }

/* Z(x) = 1 + 1,2x + 1,8x²  (x = bölüm / 1000): 1. bölümde 1, 1000. bölümde 4. */
export function difficulty(n) { const x = clampStage(n) / STAGES; return 1 + 1.2 * x + 1.8 * x * x; }
/* Kalıcı gücün 0–1 arası açılma oranı. Sistem payları (contract.js) bununla çarpılır. */
export function permanentScale(n) { return Math.min(1, clampStage(n) / POWER_CAP_STAGE); }
/* G(x): kalıcı gücün o bölümdeki tavanı. */
export function powerBudget(n) { return 1 + POWER_GAIN * permanentScale(n); }
/* Oyuncudan istenen beceri = Z / G. 550'den sonra G durduğu için yalnızca beceri artar. */
export function skillDemand(n) { return difficulty(n) / powerBudget(n); }
