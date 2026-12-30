/* ============================================================================
 * auras.js — Rünlerin görünen yüzü: rakipteki iz, tepkimeden kalan hâl ve yere serilen alanlar. İz ve alanın sınırı bilgidir,
 * her grafik seviyesinde aynı çizilir; yalnızca trim ve light süstür.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { MARK } from '../core/runes.js';

/* Elementin rengi: iz, tepkime ve menü aynı tablodan okur. */
export const INK = Object.freeze({ kor: '255,132,54', ayaz: '134,212,255', simsek: '255,228,96', pas: '206,150,82', kul: '190,176,206' });
/* Elementin küçük işareti; renk körü olan da biçiminden tanır. */
const GLYPH = {
  kor(g) { g.moveTo(0, -7); g.quadraticCurveTo(7, 0, 4, 5); g.quadraticCurveTo(0, 8, -4, 5); g.quadraticCurveTo(-6, 0, -2, -2); g.quadraticCurveTo(0, -4, 0, -7); },
  ayaz(g) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 2 ? 2.4 : 7.4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } },
  simsek(g) { g.moveTo(2, -8); g.lineTo(-5, 1); g.lineTo(-0.6, 1); g.lineTo(-2, 8); g.lineTo(5, -2); g.lineTo(0.6, -2); },
  pas(g) { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 4 < 2 ? 7 : 4.6; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } },
  kul(g) { g.moveTo(-6.5, 4); g.lineTo(-3, -5); g.lineTo(0, 0); g.lineTo(2.4, -6.5); g.lineTo(6.5, 4); }
};
export function glyph(g, id, x, y, k = 1) {
  g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); GLYPH[id](g); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = 3.4; g.strokeStyle = '#141017'; g.stroke(); g.fillStyle = `rgb(${INK[id]})`; g.fill(); g.restore();
}
/* Ayağının altındaki halka izin kalan ömrüdür. */
export function drawSign(g, e, x, y) {
  const left = e.tags[e.sign]; if (!left || e.state === 'dead') return;
  g.beginPath(); g.ellipse(x, y + 3, e.r + 9, e.r + 5, 0, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, left / MARK));
  g.lineWidth = 6; g.strokeStyle = 'rgba(12,8,14,0.55)'; g.stroke(); g.lineWidth = 3.2; g.strokeStyle = `rgba(${INK[e.sign]},0.95)`; g.stroke();
}
/* Gövdenin üstündeki hâller: donuk buz, eriyen damla, çürüyen kül; başında izin işareti. */
export function drawTags(g, e, x, y, p, clock) {
  if (e.state === 'dead' || e.state === 'spawn') return;
  const t = e.tags, r = e.r * 1.25;
  if (t.donuk) {
    g.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3, d = r + (i % 2 ? 9 : 3); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath();
    g.fillStyle = 'rgba(168,226,255,0.42)'; g.fill(); g.lineWidth = 2.4; g.strokeStyle = 'rgba(236,250,255,0.95)'; g.stroke();
  }
  if (t.erimis) { g.fillStyle = 'rgba(255,122,48,0.9)'; for (let i = 0; i < 3; i++) { const k = (clock * 1.3 + i / 3) % 1; g.beginPath(); g.ellipse(x + (i - 1) * r * 0.6, y + r * (0.1 + k * 0.9), 2.6, 4.4, 0, 0, TAU); g.fill(); } }
  if (t.curuk) { g.beginPath(); g.arc(x, y, r + 3, 0, TAU); g.setLineDash([5, 6]); g.lineDashOffset = -clock * 14; g.lineWidth = 2.6; g.strokeStyle = 'rgba(176,160,190,0.9)'; g.stroke(); g.setLineDash([]); }
  if (t[e.sign]) glyph(g, e.sign, x + e.r + 11, y - e.r - 13, 0.95);
}
const FLOOR = {
  koz(g, f, p, clock) {
    const fade = Math.min(1, f.t / 0.2, (f.time - f.t) / 0.5);
    g.beginPath(); g.arc(f.x, f.y, f.r, 0, TAU); g.fillStyle = `rgba(255,96,28,${0.2 * fade})`; g.fill(); g.lineWidth = 2.6; g.strokeStyle = `rgba(255,150,74,${0.85 * fade})`; g.stroke();
    for (let i = 0; i < (p.trim ? 14 : 7); i++) { const a = i * 2.399, d = f.r * Math.sqrt((i + 0.5) / 14) * 0.92, k = 0.55 + 0.45 * Math.sin(clock * 5 + i * 1.7); g.fillStyle = `rgba(${i % 3 ? '255,140,52' : '255,220,130'},${k * fade})`; g.beginPath(); g.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, 2.4 + 1.6 * k, 0, TAU); g.fill(); }
  },
  siginak(g, f, p, clock) {
    const fade = Math.min(1, f.t / 0.25, (f.time - f.t) / 0.5), r = f.r * Math.min(1, 0.5 + f.t * 2);
    g.beginPath(); g.arc(f.x, f.y, r, 0, TAU); g.fillStyle = `rgba(110,190,255,${0.16 * fade})`; g.fill(); g.lineWidth = 4; g.strokeStyle = `rgba(196,232,255,${0.9 * fade})`; g.stroke();
    g.beginPath(); g.arc(f.x, f.y, r - 9, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, 1 - f.t / f.time)); g.lineWidth = 3; g.strokeStyle = `rgba(255,214,120,${0.85 * fade})`; g.stroke(); // kalan süre
    if (!p.trim) return;
    g.lineWidth = 1.6; g.strokeStyle = `rgba(196,232,255,${0.4 * fade})`; for (let i = 0; i < 6; i++) { const a = clock * 0.35 + i / 6 * TAU, b = a + TAU / 3; g.beginPath(); g.moveTo(f.x + Math.cos(a) * r * 0.86, f.y + Math.sin(a) * r * 0.86); g.lineTo(f.x + Math.cos(b) * r * 0.86, f.y + Math.sin(b) * r * 0.86); g.stroke(); }
  }
};
export function drawFields(g, w, p, clock) { for (const f of w.fields) FLOOR[f.kind](g, f, p, clock); }
