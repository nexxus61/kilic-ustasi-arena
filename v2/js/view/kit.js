/* ============================================================================
 * kit.js — Karakter çiziminin araçları: yol metniyle dolgu ve dış çizgi, renk tonları ve hazır parçalar. Ayrıntılı bir gövde kare
 * başına yeniden çizilmez: bir kez ekranın çözünürlüğünde boyanır, sonra kopyalanır. Yalnızca çizer, oyunu bilmez.
 * ==========================================================================*/
import { TAU, clamp } from '../core/geometry.js';

export const EDGE = '#150f1a'; // bütün karakterlerin dış çizgisi
export const SHADE = 'rgba(12,5,20,0.26)', LIGHT = 'rgba(255,255,255,0.3)';
export const ease = k => 1 - (1 - clamp(k, 0, 1)) ** 3;
export const mix = (a, b, k) => a + (b - a) * k;

/* ==================== RENK ==================== */
const tones = new Map();
const rgb = c => { const v = parseInt(c.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };
/* Rengi hedefe doğru k kadar yaklaştırır. Her renk bir kez hesaplanır. */
function toward(c, to, k, key) { let out = tones.get(key); if (!out) { out = `#${rgb(c).map((v, i) => Math.round(v + (to[i] - v) * k).toString(16).padStart(2, '0')).join('')}`; tones.set(key, out); } return out; }
const BLACK = [16, 8, 24], WHITE = [255, 255, 255], DUSK = [22, 30, 50];
export const dark = (c, k = 0.35) => toward(c, BLACK, k, `${c}-${k}`);
export const pale = (c, k = 0.35) => toward(c, WHITE, k, `${c}+${k}`);
/* Yeminsiz'in karartılmış renkleri: aynı palet, sönmüş hâli. */
const dusks = new Map();
export function duskOf(pal) {
  let d = dusks.get(pal); if (d) return d;
  d = Object.freeze(Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? toward(v, DUSK, 0.48, `${v}~`) : v]))); dusks.set(pal, d); return d;
}

/* ==================== YOLLAR ==================== */
const paths = new Map();
const pathOf = d => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
/* SVG yol metniyle dolgu ve dış çizgi. line null ise çizgi yoktur. */
export function ink(c, d, fill, line = EDGE, w = 1.7) {
  const p = pathOf(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(p); }
}
export const seam = (c, d, color, w = 1.3) => ink(c, d, null, color, w);
export function disc(c, x, y, r, fill, line = EDGE, w = 1.7) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); } }
export function oval(c, x, y, rx, ry, fill, line = null, w = 1.5) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); } }
/* İki yanda aynı parça. */
export function both(c, paint, ...rest) { paint(c, ...rest); c.save(); c.scale(-1, 1); paint(c, ...rest); c.restore(); }

/* ==================== HAZIR PARÇALAR ==================== */
/* res: gövdenin bir biriminin kaç tuval pikseli olduğu. Yarım adımlara yuvarlanır ki kamera kıpırdayınca parçalar yeniden boyanmasın. */
let scale = 3, res = 4; const LIVE = [], MOST = 4, FULL = 14; // son dört çözünürlük durur: menüdeki portreler sahneninkini silmez • FULL: parça başına en çok renk takımı; yüz bossun hepsi bellekte birikmez
const parts = [];
/* pxPerUnit: bir dünya biriminin tuval pikseli. Gövdeler yalnızca iki boydur: insan ve boss. */
export function sharpen(pxPerUnit) { scale = pxPerUnit; }
export function zoom(big) {
  const next = clamp(Math.ceil(scale * (big ? 2.2 : 1.3) * 2) / 2, 1, 9); if (next === res && LIVE.includes(next)) return; res = next;
  if (!LIVE.includes(res)) { LIVE.push(res); if (LIVE.length > MOST) { const old = LIVE.shift(); for (const p of parts) p.kept.delete(old); } }
}
/* box: [x, y, en, boy] • paint(c, pal): parçayı boyar • pal: renkler; aynı nesne geldikçe görüntü yeniden boyanmaz */
export const part = (box, paint) => { const p = { box, paint, kept: new Map() }; parts.push(p); return p; };
function bake({ box: [x, y, w, h], paint }, pal, flash) {
  const img = document.createElement('canvas'); img.width = Math.ceil(w * res); img.height = Math.ceil(h * res);
  const c = img.getContext('2d'); c.scale(res, res); c.translate(-x, -y); c.lineJoin = c.lineCap = 'round'; paint(c, pal);
  if (flash) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(x, y, w, h); }
  return img;
}
/* flash: darbe anında parça beyaz parlar */
export function stamp(g, p, pal, flash = false) {
  let byRes = p.kept.get(res); if (!byRes) p.kept.set(res, byRes = new Map());
  let pair = byRes.get(pal); if (!pair) { if (byRes.size >= FULL) { const [old, imgs] = byRes.entries().next().value; for (const img of imgs) if (img) img.width = img.height = 1; byRes.delete(old); } byRes.set(pal, pair = [null, null]); }
  const i = flash ? 1 : 0; g.drawImage(pair[i] ||= bake(p, pal, flash), p.box[0], p.box[1], p.box[2], p.box[3]);
}

/* ==================== HAREKETLİ PARÇALAR ==================== */
export function shadow(g, x, y, k, wide = 1) { g.fillStyle = 'rgba(0,0,0,0.36)'; g.beginPath(); g.ellipse(x, y + 16.6 * k, 14.5 * k * wide, 5.4 * k * wide, 0, 0, TAU); g.fill(); }
/* İki bacak: baldır ve çizme. walk: adımın açısı • move: yürüyüşün gücü (0–1) */
export function legs(g, walk, move, cloth, boot, flash, w = 5.2, gap = 4.4) {
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const a = walk + (s > 0 ? Math.PI : 0), x = s * gap + Math.sin(a) * move * 4.4, y = 14.6 - Math.max(0, Math.cos(a) * move) * 3.6;
    g.beginPath(); g.moveTo(s * gap * 0.9, 6); g.lineTo(x, y); g.strokeStyle = EDGE; g.lineWidth = w + 2.8; g.stroke();
    g.strokeStyle = flash ? '#ffffff' : cloth; g.lineWidth = w; g.stroke();
    g.beginPath(); g.moveTo(x, y - 2.6); g.lineTo(x, y + 0.6); g.lineTo(x + 2.8, y + 0.9); g.strokeStyle = EDGE; g.lineWidth = w + 2.8; g.stroke();
    g.strokeStyle = flash ? '#ffffff' : boot; g.lineWidth = w; g.stroke();
  }
  g.lineCap = 'butt';
}
export function limb(g, x1, y1, x2, y2, color, flash, w = 4.6) { const mx = (x1 + x2) / 2 - (y2 - y1) * 0.12, my = (y1 + y2) / 2 + 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, x2, y2); g.strokeStyle = EDGE; g.lineWidth = w + 2.8; g.stroke(); g.strokeStyle = flash ? '#ffffff' : color; g.lineWidth = w; g.stroke(); g.lineCap = 'butt'; }
export function hand(g, x, y, color, flash, r = 3.2) { disc(g, x, y, r, flash ? '#ffffff' : color, EDGE, 1.5); }
