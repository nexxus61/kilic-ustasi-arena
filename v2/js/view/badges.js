/* ============================================================================
 * badges.js — Niteliklerin işaretleri: rakibin başının solunda küçük bir mühür. Renginden önce biçiminden okunur, uyarının
 * kırmızısını kullanmaz. Yalnızca okur.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { TRAITS } from '../core/traits.js';

const line = (g, ...pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const fill = (g, ...pts) => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
/* [renk, biçim]; ortası (0, 0), yarıçapı 10 */
const SEALS = Object.freeze({
  cevik: ['#9fe8c4', g => { line(g, [-5, -5], [0, 0], [-5, 5]); line(g, [0, -5], [5, 0], [0, 5]); }],
  demir: ['#d3dbe8', g => fill(g, [-5.5, -5], [5.5, -5], [5.5, 1], [0, 6.5], [-5.5, 1])],
  ofkeli: ['#ffb066', g => fill(g, [0, -7], [4.6, 0], [3, 5.6], [-3, 5.6], [-4.6, 0], [-1.4, -1])],
  siperli: ['#bfe4ff', g => { g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 1.6, 0, TAU); g.fill(); }],
  ikili: ['#ffe08a', g => { line(g, [-5.4, 5], [-0.4, -5]); line(g, [0.4, 5], [5.4, -5]); }],
  kindar: ['#e2b6ff', g => { fill(g, [0, 6], [-6, -0.6], [-3.6, -5], [0, -2.4], [3.6, -5], [6, -0.6]); g.strokeStyle = '#1a141d'; g.lineWidth = 1.6; line(g, [0.6, -3], [-1.4, 0], [1.2, 1.6], [0, 5]); }],
  muhurlu: ['#ff9d8a', g => { g.beginPath(); g.arc(0, 0, 5.6, 0.7, TAU - 0.7); g.stroke(); g.beginPath(); g.arc(0, 0, 2.4, 0, TAU); g.fill(); }]
});
export function drawSeal(g, id, x, y, size = 1) {
  const [color, shape] = SEALS[id];
  g.save(); g.translate(x, y); g.scale(size, size); g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fillStyle = '#1a141d'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = color; g.stroke();
  g.fillStyle = color; g.lineWidth = 2.4; shape(g); g.restore();
}
/* Siperi duran Siperli'nin çevresinde ince bir halka da vardır: düşünce söner. */
export function drawTrait(g, e, x, y) {
  if (!TRAITS[e.trait] || e.state === 'dead' || e.state === 'spawn') return;
  if (e.ward) { g.beginPath(); g.arc(x, y, e.r * 1.22 + 8, 0, TAU); g.lineWidth = 2.6; g.strokeStyle = 'rgba(191,228,255,0.9)'; g.stroke(); }
  drawSeal(g, e.trait, x - e.r - 11, y - e.r - 13, e.mad || e.grudge > 0 ? 1.15 : 0.9);
}
