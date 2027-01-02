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
export const pathOf = d => { let p = paths.get(d); if (!p) paths.set(d, p = new Path2D(d)); return p; };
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

/* ==================== HACİM ==================== */
/* Parça bir kez boyandığı için ışığı gölgesi burada pahalı değildir: geçişli dolgu, alt kenarda gölge, üst kenarda ince kenar ışığı. */
const FEEL = { // geçişin durakları [yer, ton]: ton > 0 açar, < 0 koyultur • ardından iç gölge ve kenar ışığının gücü
  bez: [[[0, 0.14], [0.42, 0], [1, -0.42]], 0.3, 0.3], celik: [[[0, 0.52], [0.22, 0.1], [0.46, -0.3], [0.6, 0.08], [1, -0.5]], 0.42, 0.85],
  deri: [[[0, 0.18], [0.35, 0], [1, -0.46]], 0.36, 0.32], ten: [[[0, 0.12], [0.5, 0], [1, -0.2]], 0.14, 0.2], tas: [[[0, 0.34], [0.3, 0.04], [0.34, -0.22], [0.72, -0.12], [1, -0.55]], 0.45, 0.7]
};
let rim = '#ffffff'; // boyanan parçanın kenar ışığı; rengi paletten gelir (Alaz kor, Sera ay)
const frames = new Map();
/* Yolun kapladığı kutu: geçiş parçanın kendi boyuna oturur. */
function frameOf(d) {
  let f = frames.get(d); if (f) return f; f = [1e9, 1e9, -1e9, -1e9];
  for (const [, , run] of d.matchAll(/([MLQC])([^MLQCAZ]*)/g)) { const n = run.match(/-?[\d.]+/g) || []; for (let i = 0; i + 1 < n.length; i += 2) { const x = +n[i], y = +n[i + 1]; f = [Math.min(f[0], x), Math.min(f[1], y), Math.max(f[2], x), Math.max(f[3], y)]; } }
  frames.set(d, f); return f;
}
const tone = (c, k) => (k > 0 ? pale(c, k) : k < 0 ? dark(c, -k) : c);
/* feel: FEEL'den dokunun adı • line null ise dış çizgi yoktur */
export function form(c, d, color, feel = 'bez', line = EDGE, w = 2.3) {
  const p = pathOf(d), [x, y, x2, y2] = frameOf(d), [stops, low, high] = FEEL[feel], wash = c.createLinearGradient(x + (x2 - x) * 0.2, y, x + (x2 - x) * 0.75, y2);
  for (const [at, k] of stops) wash.addColorStop(at, tone(color, k)); c.fillStyle = wash; c.fill(p);
  c.save(); c.clip(p); c.globalAlpha = low; c.strokeStyle = '#0a0512'; c.lineWidth = 5; c.translate(-1.7, -1.9); c.stroke(p); c.globalAlpha = high; c.strokeStyle = rim; c.lineWidth = 2; c.translate(3.3, 3.5); c.stroke(p); c.restore();
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(p); }
}
/* Işıyan çizgi: geniş ve solgun bir alt kat, üstünde ince ve parlak öz. Damarlar, dikişler, rünler. */
export function vein(c, d, color, core = '#ffffff', w = 1.6) { const p = pathOf(d), a = c.globalAlpha; c.strokeStyle = color; c.globalAlpha = a * 0.28; c.lineWidth = w * 4; c.stroke(p); c.globalAlpha = a * 0.6; c.lineWidth = w * 2.2; c.stroke(p); c.globalAlpha = a; c.strokeStyle = core; c.lineWidth = w * 0.8; c.stroke(p); }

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
/* İnce işçilik: kutu ve yollar yarım birimle yazılır, parça dünyaya yarı boyda basılır. */
export const fine = (box, paint) => part(box.map(v => v / 2), (c, pal) => { c.scale(0.5, 0.5); paint(c, pal); });
function bake({ box: [x, y, w, h], paint }, pal, flash) {
  const img = document.createElement('canvas'); img.width = Math.ceil(w * res); img.height = Math.ceil(h * res);
  const c = img.getContext('2d'); c.scale(res, res); c.translate(-x, -y); c.lineJoin = c.lineCap = 'round'; rim = pal.rim || '#ffffff'; paint(c, pal);
  if (flash) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(0, 0, img.width, img.height); }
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
