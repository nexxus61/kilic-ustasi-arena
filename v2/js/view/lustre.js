/* ============================================================================
 * lustre.js — İzin süsü: nadir bir kılıç izinin üstüne binen katmanlar ve havada kalan taneler. Savuruşun yerini trails.js → cutOf söyler; süs hep menzilin
 * içinde kalır, hiçbir vuruşu büyük göstermez. Tanelerin yeri saatten ve sırasından hesaplanır: kare başına hiçbir nesne üretilmez.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { SHEEN, traceBy } from './styles.js';
import { cutOf, glint, moon, tongues } from './trails.js';

const seed = i => { const v = Math.sin(i * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); };
const MOST = 24, SEED = Array.from({ length: MOST * 3 }, (_, i) => seed(i + 1));
const inks = new Map();
/* [öz, ana, üçüncü] yazısı iz başına bir kez kurulur. */
function inkOf(id) { let k = inks.get(id); if (!k) inks.set(id, k = traceBy(id).map(c => `rgb(${c})`)); return k; }

/* Taneler: her biri yolu (x, y) noktasına ekler, dolgu bir kez yapılır. a: izin o noktadaki yönü • s: boyu */
const GRAIN = {
  koz(g, x, y, a, s) { g.moveTo(x, y - s * 1.5); g.lineTo(x + s, y); g.lineTo(x, y + s * 1.5); g.lineTo(x - s, y); g.closePath(); },
  yaprak(g, x, y, a, s) { const c = Math.cos(a) * s * 2.2, n = Math.sin(a) * s * 2.2; g.moveTo(x - c, y - n); g.quadraticCurveTo(x - n * 0.7, y + c * 0.7, x + c, y + n); g.quadraticCurveTo(x + n * 0.7, y - c * 0.7, x - c, y - n); g.closePath(); },
  cam(g, x, y, a, s) { const c = Math.cos(a) * s * 2, n = Math.sin(a) * s * 2; g.moveTo(x + c, y + n); g.lineTo(x - n * 0.6 - c * 0.5, y + c * 0.6 - n * 0.5); g.lineTo(x + n * 0.35 - c * 0.3, y - c * 0.35 - n * 0.3); g.closePath(); },
  hilal(g, x, y, a, s) { const r = s * 2.1; g.moveTo(x + Math.cos(a + 1.9) * r, y + Math.sin(a + 1.9) * r); g.arc(x, y, r, a + 1.9, a - 1.9, true); g.quadraticCurveTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, x + Math.cos(a + 1.9) * r, y + Math.sin(a + 1.9) * r); g.closePath(); }
};
/* Kılıcın ardında kalan taneler. Savuruş ilerledikçe çoğalır, bitince geriye ve yukarı süzülerek söner. */
function grains(g, kind, c, x, y, n, ink, clock, rank) {
  const dir = c.to > c.from ? 1 : -1, put = GRAIN[kind];
  for (let pass = 0; pass < 2; pass++) {
    g.fillStyle = pass ? '#ffffff' : ink[0]; g.beginPath();
    for (let i = pass; i < n; i += pass ? 3 : 1) {
      const s = SEED[i], t = SEED[i + MOST], u = (i + 0.3 + s * 0.6) / n, a = c.from + (c.to - c.from) * u - dir * c.gone * 0.3 * s, r = c.R * (c.near + (0.97 - c.near) * t) * (1 - c.gone * 0.1), size = (1.7 + t * 2.1 + rank * 0.35) * (pass ? 0.55 : 1) * (0.5 + 0.5 * c.fade) * (0.75 + 0.25 * Math.sin(clock * 19 + i * 2.1));
      put(g, x + Math.cos(a) * r, y + Math.sin(a) * r - c.gone * 16 * s, a + 1.57 * dir + s * 2 + clock * (s - 0.5) * 5, size);
    } g.fill();
  }
}
/* Güneşin ışınları: izin iç kenarından dışa uzanan ince üçgenler */
function rays(g, c, x, y, n, ink, clock) {
  g.fillStyle = ink[0]; g.beginPath();
  for (let i = 0; i < n; i++) { const a = c.from + (c.to - c.from) * (i + 0.5) / n, low = c.R * (0.52 + 0.07 * Math.sin(clock * 21 + i * 1.7)), top = c.R * 0.95, w = 0.032; g.moveTo(x + Math.cos(a - w) * low, y + Math.sin(a - w) * low); g.lineTo(x + Math.cos(a) * top, y + Math.sin(a) * top); g.lineTo(x + Math.cos(a + w) * low, y + Math.sin(a + w) * low); } g.fill();
}
/* Yıldırım: yay boyunca her an yeniden kırılan çizgiler */
function bolts(g, c, x, y, n, ink, clock) {
  const beat = Math.floor(clock * 22);
  for (let pass = 0; pass < 2; pass++) { g.beginPath(); for (let i = 0; i < n; i++) for (let j = 0; j <= 9; j++) { const a = c.from + (c.to - c.from) * j / 9, r = c.R * (0.92 - i * 0.13) + (SEED[(beat * 7 + i * 11 + j) % SEED.length] - 0.5) * c.R * 0.13, px = x + Math.cos(a) * Math.min(r, c.R), py = y + Math.sin(a) * Math.min(r, c.R); if (j) g.lineTo(px, py); else g.moveTo(px, py); } g.strokeStyle = pass ? '#ffffff' : ink[0]; g.lineWidth = pass ? 1.2 : 3.4; g.stroke(); }
}
/* Kintsugi: havadaki kırık altınla dikilir. Her damar kenardan içeri iki kez kırılır ve çatallanır. */
function veins(g, c, x, y, n, ink) {
  for (let pass = 0; pass < 2; pass++) {
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const s = SEED[i], t = SEED[i + MOST], a = c.from + (c.to - c.from) * (i + 0.5) / n, r1 = c.R * 0.97, r2 = c.R * (0.8 - s * 0.08), r3 = c.R * (0.58 - t * 0.12), b = a + (s - 0.5) * 0.26, d = b + (t - 0.5) * 0.3;
      g.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.lineTo(x + Math.cos(b) * r2, y + Math.sin(b) * r2); g.lineTo(x + Math.cos(d) * r3, y + Math.sin(d) * r3); g.moveTo(x + Math.cos(b) * r2, y + Math.sin(b) * r2); g.lineTo(x + Math.cos(b + 0.16) * r2 * 0.86, y + Math.sin(b + 0.16) * r2 * 0.86);
    } g.strokeStyle = pass ? '#fffbe6' : ink[0]; g.lineWidth = pass ? 1.3 : 4; g.stroke();
  }
}
const AFTER = [0.17, 0.17, 0.2, 0.3, 0.38];
/* Kahramanın o karede süren kesiğini süsler; iz sadeyse hiçbir iş yapmaz. p: kalite (quality.js) */
export function drawLustre(g, h, x, y, clock, p) {
  const id = h.kit.style?.iz, look = SHEEN[id]; if (!look || h.act !== 'swing' && h.act !== 'spin') return;
  const [kind, count, rank] = look, c = cutOf(h, AFTER[rank]); if (!c.on || c.fade <= 0.02) return;
  const ink = inkOf(id), a = g.globalAlpha, n = Math.min(MOST, Math.max(3, Math.round(count * (p.trim ? 1 : 0.5)))), dir = c.to > c.from ? 1 : -1;
  g.lineCap = g.lineJoin = 'round';
  /* Katmanlar: esas hilalin gerisinden gelen, giderek içeri çekilen yankılar */
  if (p.trim && rank > 1) { g.globalCompositeOperation = 'lighter'; for (let i = 1; i < rank; i++) { const lag = dir * i * 0.2, R = c.R * (1 - i * 0.13); g.globalAlpha = a * c.fade * (0.34 - i * 0.05); g.fillStyle = ink[i % 3]; moon(g, x, y, R, R * 0.2, c.from - lag * 0.4, c.to - lag); g.fill(); } g.globalCompositeOperation = 'source-over'; }
  if (p.light && rank > 2) { g.globalAlpha = a * c.fade * 0.2; g.strokeStyle = ink[1]; g.lineWidth = 11; g.beginPath(); g.arc(x, y, c.R - 6, c.from, c.to, dir < 0); g.stroke(); }
  g.globalAlpha = a * Math.min(1, c.fade * 1.15);
  if (kind === 'isin') rays(g, c, x, y, n, ink, clock); else if (kind === 'simsek') bolts(g, c, x, y, n, ink, clock); else if (kind === 'damar') veins(g, c, x, y, n, ink);
  else if (kind === 'alev') { g.fillStyle = 'rgba(14,16,26,0.86)'; tongues(g, x, y, c.R, c.from, c.to, n, clock); g.strokeStyle = ink[1]; g.lineWidth = 1.8; g.stroke(); grains(g, 'koz', c, x, y, n, ink, clock, rank); }
  else grains(g, kind, c, x, y, n, ink, clock, rank);
  /* Kılıcın ucunda sürüklenen parıltılar */
  if (rank > 2) { g.fillStyle = ink[1]; for (let i = 0; i < rank - 1; i++) { const q = c.to - dir * i * 0.24; glint(g, x + Math.cos(q) * c.R * 0.95, y + Math.sin(q) * c.R * 0.95, (17 - i * 3) * c.fade, clock * (4 + i) % TAU); } if (kind === 'damar' || kind === 'hilal') grains(g, 'koz', c, x, y, Math.min(MOST, 10), ink, clock + 3, 2); }
  g.globalAlpha = a; g.lineCap = 'butt'; g.lineJoin = 'miter';
}
