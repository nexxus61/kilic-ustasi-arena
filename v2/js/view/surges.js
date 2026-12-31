/* ============================================================================
 * surges.js — Ultinin görünen yüzü: hazırlıkta etki alanı yere çizilir ve dolar, sonra ulti kendi biçimiyle patlar. Alanın
 * sınırı kurallardaki sayıdır, her grafik seviyesinde aynıdır; yalnızca trim süstür.
 * ==========================================================================*/
import { FIELDS } from '../core/fields.js';
import { TAU } from '../core/geometry.js';
import { ULTIS, WINDUP, stormReach } from '../core/ulti.js';
import { crescent, glint, trailOf } from './trails.js';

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
/* Üç ulti, üç biçim: Alaz'ın elinde alevli, Sera'nın elinde gümüş döner. */
export function drawSurge(g, h, x, y, p, clock = 0) {
  if (h.act !== 'ulti' || h.t < WINDUP) return;
  const { id } = h.kit.ulti, c = ULTIS[id], t = h.t - WINDUP, ink = GLOW[id], fade = t < c.live ? 1 : Math.max(0, 1 - (t - c.live) / 0.24), silver = h.kit.kahraman === 'sera'; if (fade <= 0) return;
  if (id === 'firtina') {
    const reach = stormReach(h.kit), from = h.face + stormTurn(t), style = silver ? 'ay' : 'kor', own = trailOf(h.kit).don;
    g.beginPath(); g.arc(x, y, reach, 0, TAU); g.lineWidth = 2; g.strokeStyle = `rgba(${ink},${0.5 * fade})`; g.stroke();
    for (let i = 0; i < 2; i++) { const a = from + i * Math.PI; crescent(g, x, y, a + 2.3, a, reach, own, fade, style, clock, true, 0.8); if (p.trim) crescent(g, x, y, a + 1.9, a + 0.2, reach * 0.66, own, fade * 0.6, style, clock + 1, false, 0.8); }
  } else if (id === 'yargi') { // gökten inen dev kılıç: yolun ucuna dek uzanır, ardında ışıyan yarık bırakır
    const k = Math.max(0, 1 - t / (c.live + 0.24)), grow = Math.min(1, t / 0.07), dx = Math.cos(h.aim), dy = Math.sin(h.aim), len = c.len * grow, blade = (w, near, far) => { g.beginPath(); for (const [d, s1] of [[near, 0], [near + 26, 1], [far * 0.86, 0.78], [far, 0], [far * 0.86, -0.78], [near + 26, -1]]) g.lineTo(x + dx * d - dy * w * s1, y + dy * d + dx * w * s1); g.closePath(); g.fill(); };
    g.globalCompositeOperation = 'lighter'; const wide = c.half * (0.45 + 0.55 * k); g.fillStyle = `rgba(${ink},${0.24 * fade})`; blade(c.half, 6, len); g.fillStyle = `rgba(${silver ? '150,214,255' : '255,178,74'},${0.5 * fade})`; blade(wide * 0.66, 12, len); g.fillStyle = `rgba(255,255,255,${0.95 * fade})`; blade(wide * 0.24, 20, len);
    g.strokeStyle = `rgba(${ink},${0.7 * fade})`; g.lineWidth = 2; g.beginPath(); for (const q of [-1, 1]) { g.moveTo(x + dx * 14 - dy * c.half * q, y + dy * 14 + dx * c.half * q); g.lineTo(x + dx * len * 0.9 - dy * c.half * q * 0.86, y + dy * len * 0.9 + dx * c.half * q * 0.86); } g.stroke();
    g.fillStyle = `rgba(255,255,255,${fade})`; glint(g, x + dx * len, y + dy * len, 46 * k + 8, h.aim); if (p.trim) for (let i = 0; i < 7; i++) { const d = len * (0.16 + i * 0.12), q = (i % 2 ? 1 : -1) * c.half * (0.5 + 0.7 * (1 - k)); glint(g, x + dx * d - dy * q, y + dy * d + dx * q, 11 * k + 2, clock * 4 + i); } g.globalCompositeOperation = 'source-over';
  } else { // yere saplanan kılıçtan yükselen ışık sütunları
    const k = Math.min(1, t / 0.3), r = FIELDS.siginak.r; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2; i++) { g.lineWidth = i ? 3 : 12; g.strokeStyle = i ? `rgba(255,255,255,${0.8 * fade})` : `rgba(${ink},${0.35 * fade})`; g.beginPath(); g.arc(x, y, r * k, 0, TAU); g.stroke(); }
    if (p.trim) for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + t, px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k, up = 54 * (1 - Math.abs(k - 0.6)); g.fillStyle = `rgba(${ink},${0.42 * fade})`; g.beginPath(); g.moveTo(px - 5, py); g.lineTo(px, py - up); g.lineTo(px + 5, py); g.closePath(); g.fill(); } g.globalCompositeOperation = 'source-over';
  }
}
