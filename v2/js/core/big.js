/* ============================================================================
 * big.js — Büyük sayılar: Sonsuz Çember'in katlanan canı, hasarı ve özü. Hiçbir hesap NaN'a veya Infinity'ye çıkmaz; ekrana da kısaltılmış çıkar.
 * Hiçbir modülü import etmez.
 * ==========================================================================*/
export const LIMIT = 1e300; // JSON'un taşıdığı sınırın güvenle altında: kayda da yazılabilir
/* Sonsuza kaçan veya bozuk sayı buradan geçemez. */
export const bounded = (n, most = LIMIT) => (n !== n || typeof n !== 'number' ? 0 : n > most ? most : n < 0 ? 0 : n);
/* oran'ın n'inci kuvveti, taşmadan */
export const rise = (rate, n, most = LIMIT) => Math.exp(Math.min(Math.log(most), Math.log(rate) * bounded(n, 1e9)));

const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
/* 950 • 12.4K • 3.8M • 1.2B … birimler bitince 4.1e42 */
export function formatBig(n) {
  const v = bounded(n); if (v < 1000) return String(Math.floor(v));
  let i = Math.floor(Math.log10(v) / 3 + 1e-9), x = v / 10 ** (i * 3); if (x >= 999.95) { i++; x = v / 10 ** (i * 3); }
  if (i >= UNITS.length) { let e = Math.floor(Math.log10(v) + 1e-9), m = v / 10 ** e; if (m >= 9.95) { m /= 10; e++; } return `${m.toFixed(1)}e${e}`; }
  return `${x >= 100 ? Math.floor(x) : (Math.floor(x * 10 + 1e-6) / 10).toFixed(1).replace('.0', '')}${UNITS[i]}`;
}
