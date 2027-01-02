/* ============================================================================
 * geometry.js — Açılar, saldırı alanları ve tohumlu rastgelelik. Çizim de aynı alanı okur: gördüğün uyarı vurulan yerin
 * kendisidir. Hiçbir modülü import etmez.
 * ==========================================================================*/
export const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
/* İki açı arasındaki işaretli en kısa fark. */
export function turnTo(from, to) {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
  return d;
}
export const turnBy = (from, to, most) => from + clamp(turnTo(from, to), -most, most);

export function lineDistance(x1, y1, x2, y2, x, y) {
  const dx = x2 - x1, dy = y2 - y1, len = dx * dx + dy * dy;
  const k = len ? clamp(((x - x1) * dx + (y - y1) * dy) / len, 0, 1) : 0;
  return Math.hypot(x - x1 - dx * k, y - y1 - dy * k);
}
/* Alan: { kind: 'lane', x, y, x2, y2, half } • { kind: 'cone', x, y, face, half, reach } • { kind: 'disc', x, y, r }
 *       { kind: 'ring', x, y, rad, band } büyüyen halka • { kind: 'fan', lanes }. pad: dokunulan gövdenin yarıçapı. */
export function touches(s, x, y, pad) {
  if (s.kind === 'fan') return s.lanes.some(l => touches(l, x, y, pad));
  if (s.kind === 'disc') return Math.hypot(x - s.x, y - s.y) <= s.r + pad;
  if (s.kind === 'ring') return Math.abs(Math.hypot(x - s.x, y - s.y) - s.rad) <= s.band / 2 + pad;
  if (s.kind === 'lane') return lineDistance(s.x, s.y, s.x2, s.y2, x, y) <= s.half + pad;
  const dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy);
  if (d > s.reach + pad) return false;
  return d <= pad || Math.abs(turnTo(s.face, Math.atan2(dy, dx))) <= s.half + Math.asin(Math.min(1, pad / d));
}

/* Hızı (vx, vy) olan ve saniyede `spin` kadar dönen gövde t saniye sonra nerededir? Düz koşan çizgide, daire çizen yayda. */
export function ahead(x, y, vx, vy, spin, t) {
  if (Math.abs(spin * t) < 0.05) return { x: x + vx * t, y: y + vy * t };
  const s = Math.sin(spin * t) / spin, c = (1 - Math.cos(spin * t)) / spin;
  return { x: x + vx * s - vy * c, y: y + vy * s + vx * c };
}

/* Aynı tohum aynı savaşı üretir (mulberry32). mark(): o anki tohum; ondan kurulan yeni zar aynı yerden sürer (moment.js). */
export function createRandom(seed) {
  let a = seed >>> 0;
  const roll = () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  roll.mark = () => a >>> 0; return roll;
}
