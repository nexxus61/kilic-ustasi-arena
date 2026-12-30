/* ============================================================================
 * styles.js — Vitrin'in renkleri ve amblemleri. Kuralları bilmez; savaş da burayı bilmez. Uyarının kırmızısı ve Ayna'nın moru
 * kılıcına verilmez, amblemler zeminden yalnızca bir ton koyudur: hiçbir görünüş savaşı okumayı zorlaştırmaz.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';

export const FOE = '205,176,255'; // Ayna'nın kılıcı
/* [ilk iki savuruş, üçüncüsü, DÖN]. Üçüncüsü hep daha parlaktır. */
export const TRACE = Object.freeze({
  gumus: ['236,243,255', '255,214,120', '150,220,255'], kor: ['255,176,120', '255,206,92', '255,158,92'], zumrut: ['150,240,180', '226,255,150', '110,226,170'],
  firtina: ['168,214,255', '255,255,255', '120,180,255'], ayna: ['255,196,236', '255,234,250', '240,158,224'], gunes: ['255,232,150', '255,250,214', '255,206,120']
});
export const traceOf = kit => TRACE[kit.style?.iz] || TRACE.gumus;
/* [kıvılcımların renkleri, halkanın rengi]; "sade"de her olay kendi rengini kullanır. */
export const SPARK = Object.freeze({
  sade: null, kiraz: [['#ffffff', '#ffc4d8', '#f58fb4'], '255,176,204'], yildiz: [['#ffffff', '#fff0b0', '#ffd166'], '255,226,140'],
  kiragi: [['#ffffff', '#d6f6ff', '#9fe3f0'], '190,240,248'], golge: [['#d9c8ff', '#8a63d2', '#4a3a78'], '163,123,255'], bayram: [['#ffd166', '#86e3a6', '#7cc4ff', '#f58fb4', '#ffffff'], '255,255,255']
});
const path = (g, pts) => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
const spin = (g, n, draw) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i * TAU / n); draw(i); g.restore(); } };
/* Ortası (0, 0), yarıçapı 120 birim. Rengi çağıran verir. */
export const EMBLEM = Object.freeze({
  kilic(g) { for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.72); path(g, [[0, -118], [10, -98], [8, 52], [30, 56], [30, 66], [7, 66], [7, 104], [-7, 104], [-7, 66], [-30, 66], [-30, 56], [-8, 52], [-10, -98]]); g.restore(); } },
  ay(g) { g.beginPath(); g.arc(0, 0, 104, 0.7, TAU - 0.7); g.arc(46, 0, 76, TAU - 1.07, 1.07, true); g.closePath(); g.fill(); g.save(); g.translate(62, 0); spin(g, 4, () => path(g, [[0, -30], [6, 0], [-6, 0]])); g.restore(); },
  gunes(g) { g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill(); spin(g, 12, i => path(g, [[-11, -56], [11, -56], [0, i % 2 ? -92 : -118]])); },
  zirve(g) { path(g, [[-116, 74], [-34, -66], [-8, -22], [-24, 2], [-46, 40], [-66, 74]]); path(g, [[-44, 74], [28, -98], [116, 74], [62, 74], [40, 20], [26, -36], [8, 22], [-12, 74]]); g.fillRect(-116, 84, 232, 10); },
  kirik(g) { spin(g, 7, i => { const r = [112, 92, 118, 84, 104, 96, 110][i]; path(g, [[8, -14], [r * 0.36, -r * 0.62], [r * 0.2, -r], [-r * 0.26, -r * 0.86], [-6, -18]]); }); },
  cark(g) { g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.arc(0, 0, 58, 0, TAU, true); g.fill(); g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill(); spin(g, 8, () => { path(g, [[-13, -80], [-9, -112], [9, -112], [13, -80]]); }); spin(g, 4, () => path(g, [[-6, -62], [6, -62], [6, -14], [-6, -14]])); }
});
/* Vitrin kartındaki küçük resim. size: tuvalin kenarı */
export function drawPiece(g, kind, id, size) {
  const c = size / 2; g.save(); g.translate(c, c);
  if (kind === 'iz') TRACE[id].forEach((color, i) => { const r = size * (0.44 - i * 0.12); g.strokeStyle = `rgb(${color})`; g.lineWidth = size * 0.075; g.beginPath(); g.arc(0, 0, r, -2.5 + i * 0.35, 0.5 + i * 0.35); g.stroke(); });
  else if (kind === 'parilti') spin(g, 10, i => { const list = SPARK[id]?.[0] || ['#ffffff', '#ffd166', '#bfe4ff']; g.fillStyle = list[i % list.length]; const r = size * (i % 2 ? 0.44 : 0.3); path(g, [[-size * 0.045, -r * 0.5], [size * 0.045, -r * 0.5], [0, -r]]); });
  else { g.scale(size / 262, size / 262); g.fillStyle = '#c9b48a'; EMBLEM[id](g); }
  g.restore();
}
