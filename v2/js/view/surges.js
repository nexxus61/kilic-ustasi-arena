/* ============================================================================
 * surges.js — Ultinin görünen yüzü: hazırlıkta etki alanı yere çizilir ve dolar, sonra ulti kendi biçimiyle patlar. Alanın
 * sınırı kurallardaki sayıdır, her grafik seviyesinde aynıdır; yalnızca trim süstür.
 * ==========================================================================*/
import { FIELDS } from '../core/fields.js';
import { TAU } from '../core/geometry.js';
import { ULTIS, WINDUP, stormReach } from '../core/ulti.js';

export const GLOW = Object.freeze({ firtina: '255,214,120', yargi: '255,244,214', siginak: '150,214,255' });
const STORM = 2.6; // fırtınada saniyedeki dönüş
export const stormTurn = t => -TAU * STORM * t;

function lane(g, h, x, y, len, half) { g.save(); g.translate(x, y); g.rotate(h.aim); g.beginPath(); g.rect(0, -half, len, half * 2); g.restore(); }
/* Hazırlık: dış çizgi alanın kendisi, içinin dolması kalan süredir. */
export function drawOmen(g, h, x, y) {
  if (h.act !== 'ulti' || h.t >= WINDUP) return;
  const { id } = h.kit.ulti, k = h.t / WINDUP, ink = GLOW[id], c = ULTIS[id], r = id === 'firtina' ? stormReach(h.kit) : FIELDS.siginak.r;
  if (id === 'yargi') lane(g, h, x, y, c.len, c.half); else { g.beginPath(); g.arc(x, y, r, 0, TAU); }
  g.fillStyle = `rgba(${ink},0.09)`; g.fill(); g.lineWidth = 3; g.strokeStyle = `rgba(${ink},0.9)`; g.stroke();
  if (id === 'yargi') lane(g, h, x, y, c.len * k, c.half); else { g.beginPath(); g.arc(x, y, r * k, 0, TAU); }
  g.fillStyle = `rgba(${ink},0.2)`; g.fill();
}
/* Dolu ulti kahramanın çevresinde üç kıvılcımla bekler. */
export function drawReady(g, h, x, y, clock) {
  if (!h.kit.ulti || h.ult < 1 || h.hp <= 0) return;
  for (let i = 0; i < 3; i++) { const a = clock * 2.4 + i / 3 * TAU, r = 41; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 3.6, 0, TAU); g.fillStyle = `rgba(${GLOW[h.kit.ulti.id]},0.95)`; g.fill(); g.lineWidth = 1.6; g.strokeStyle = 'rgba(20,16,23,0.8)'; g.stroke(); }
}
export function drawSurge(g, h, x, y, p) {
  if (h.act !== 'ulti' || h.t < WINDUP) return;
  const { id } = h.kit.ulti, c = ULTIS[id], t = h.t - WINDUP, ink = GLOW[id], fade = t < c.live ? 1 : Math.max(0, 1 - (t - c.live) / 0.2);
  if (fade <= 0) return;
  if (id === 'firtina') {
    const reach = stormReach(h.kit), from = h.face + stormTurn(t);
    g.beginPath(); g.arc(x, y, reach, 0, TAU); g.lineWidth = 2; g.strokeStyle = `rgba(${ink},${0.5 * fade})`; g.stroke();
    for (const side of [0, Math.PI]) for (const [thick, alpha] of p.trim ? [[44, 0.22], [24, 0.45], [8, 0.95]] : [[30, 0.4], [8, 0.95]]) {
      g.beginPath(); for (let i = 0; i <= 12; i++) { const a = from + side + i / 12 * 1.9; g.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach); }
      for (let i = 12; i >= 0; i--) { const a = from + side + i / 12 * 1.9, r = reach - thick * (1 - i / 12) ** 1.4; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fillStyle = `rgba(${ink},${alpha * fade})`; g.fill();
    }
  } else if (id === 'yargi') {
    const k = Math.max(0, 1 - t / (c.live + 0.2)); // uca doğru incelen ışık
    for (const [wide, alpha] of [[1, 0.3], [0.55, 0.55], [0.18, 1]]) { const half = c.half * wide * (0.35 + 0.65 * k), dx = Math.cos(h.aim), dy = Math.sin(h.aim); g.beginPath(); g.moveTo(x - dy * half, y + dx * half); g.lineTo(x + dx * c.len * 0.8 - dy * half, y + dy * c.len * 0.8 + dx * half); g.lineTo(x + dx * c.len, y + dy * c.len); g.lineTo(x + dx * c.len * 0.8 + dy * half, y + dy * c.len * 0.8 - dx * half); g.lineTo(x + dy * half, y - dx * half); g.closePath(); g.fillStyle = `rgba(${ink},${alpha * k})`; g.fill(); }
  }
}
