/* ============================================================================
 * stats.js — Sistemlerin katkılarını kontrattaki tavanlarla tek bir stat tablosuna çevirir.
 * Son sözü bu modül söyler: bir sistem hatalı veya fazla yazsa da oyuncunun gücü tavanı aşamaz.
 * ==========================================================================*/
import { STATS, WORLD, SYSTEMS } from './contract.js';
import { permanentScale } from './progression.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const combine = (st, k, g) => (st.tur === 'carpan' ? st.taban * (1 + k) * (1 + g) : st.taban + k + g);

/* Statın hiçbir koşulda aşamayacağı değer. */
export function hardCap(key) { const st = STATS[key]; return combine(st, st.kalici, st.gecici); }
/* Bir sistemin o bölümde bir stata verebileceği en çok katkı. İzni yoksa 0. */
export function shareLimit(system, key, stage) {
  return (system.stat[key] || 0) * (system.katman === 'kalici' ? permanentScale(stage) : 1);
}

/* contributions: { sistem: { stat: katkı } } • stage: ulaşılan en yüksek bölüm.
 * stats: savaşın okuduğu değerler • clipped: tavana takılan katkılar (Demirci ekranı bunu gösterir, denetim bunu izler). */
export function resolveStats(contributions, stage) {
  const stats = {}, clipped = [];
  for (const [key, st] of Object.entries(STATS)) {
    const sum = { kalici: 0, gecici: 0 };
    for (const s of SYSTEMS) {
      const asked = contributions[s.id]?.[key];
      if (!asked) continue;
      const limit = shareLimit(s, key, stage), given = Number.isFinite(asked) ? clamp(asked, 0, limit) : 0;
      if (given !== asked) clipped.push({ sistem: s.id, stat: key, istenen: asked, verilen: given });
      if (given > 0) sum[s.katman] += given;
    }
    stats[key] = combine(st, Math.min(st.kalici, sum.kalici), Math.min(st.gecici, sum.gecici));
  }
  return { stats, clipped };
}

/* Güç endeksi: saldırı ve dayanıklılık oranlarının geometrik ortalaması; çıplak oyuncu 1'dir. Hız, menzil ve beklemeler
 * bilerek dışarıdadır: onları kendi tavanları sınırlar. */
const attackOf = s => s.hasar * s.saldiri_hizi * (1 + s.kritik_sans * (s.kritik_hasar - 1)) * (1 + s.yan_hasar);
const defenseOf = s => s.max_can * (1 + s.kalkan) / (1 - s.hasar_azaltma);
const BASE = resolveStats({}, 1).stats;
export function powerIndex(s) { return Math.sqrt(attackOf(s) / attackOf(BASE) * defenseOf(s) / defenseOf(BASE)); }

/* Rakip, tuzak ve ayna değerleri aralığa kırpılır; bozuk sayı en güvenli uca (min) gider. */
export function clampWorld(key, value) {
  const w = WORLD[key];
  return Number.isFinite(value) ? clamp(value, w.min, w.max) : w.min;
}
