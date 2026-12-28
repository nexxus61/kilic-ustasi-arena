/* ============================================================================
 * draw-kit.js — Çizim yardımcıları: Path2D önbelleği, parıltı dokuları ve karakter
 * parçalarının hazır görüntüleri. Hiçbir modülü import etmez.
 * Kare başına gradient, gölge (shadowBlur) veya yol üretilmez: hepsi bir kez hazırlanıp kopyalanır.
 * ==========================================================================*/
export const TAU = Math.PI * 2;
export const INK = '#160f1d'; // tüm karakterlerin dış çizgisi

const paths = new Map();
function path(d) {
  let p = paths.get(d);
  if (!p) paths.set(d, p = new Path2D(d));
  return p;
}
/* SVG yol metniyle dolgu + dış çizgi. line null ise çizgi çizilmez. */
export function ink(c, d, fill, line = INK, w = 1.7) {
  const p = path(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(p); }
}
export function disc(c, x, y, r, fill, line = null, w = 1.7) {
  c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (line) { c.strokeStyle = line; c.lineWidth = w; c.stroke(); }
}
export function oval(c, x, y, rx, ry, fill) {
  c.fillStyle = fill;
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
}

/* ==================== PARILTI DOKULARI ==================== */
/* Renk başına tek doku; renkler #rrggbb biçiminde olmalı. */
const glows = new Map();
function makeCanvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  return cv;
}
function glowSprite(col) {
  let g = glows.get(col);
  if (g) return g;
  g = makeCanvas(64, 64);
  const c = g.getContext('2d'), grad = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, col); grad.addColorStop(0.35, `${col}99`); grad.addColorStop(0.7, `${col}2b`); grad.addColorStop(1, `${col}00`);
  c.fillStyle = grad; c.fillRect(0, 0, 64, 64);
  glows.set(col, g);
  return g;
}
export function glow(c, x, y, r, col) { c.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2); }

/* ==================== HAZIR PARÇALAR ==================== */
/* Karakterin gövdesi, başı ve silahı bir kez ayrıntılı çizilip saklanır; savaşta yalnızca kopyalanır. */
export const TINT = { none: 0, flash: 1, frozen: 2, ghost: 3 };
const TINT_FILL = [null, 'rgba(255,255,255,0.66)', 'rgba(116,239,255,0.62)', null];
const baked = new Set();

/* box: [x, y, w, h] yerel birimde. ghost: gölge izinin rengi. */
export function part(box, paint, ghost = '#ffffff') { return { box, paint, ghost, cache: [], trimmed: false }; }

/* Kutunun boş kenarları bir kez, küçük bir taslak üzerinde ölçülüp atılır: her karede kopyalanan alan yarıya iner. */
let scratch = null;
function trim(p) {
  const [x, y, w, h] = p.box, W = Math.ceil(w), H = Math.ceil(h);
  if (!scratch) scratch = makeCanvas(1, 1);
  scratch.width = W; scratch.height = H; // boyut ataması tuvali temizler
  const c = scratch.getContext('2d', { willReadFrequently: true });
  c.translate(-x, -y); c.lineJoin = c.lineCap = 'round';
  p.paint(c);
  const { data } = c.getImageData(0, 0, W, H);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 3, n = 0; n < W * H; i += 4, n++) {
    if (!data[i]) continue;
    const px = n % W, py = (n - px) / W;
    if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
  }
  p.trimmed = true;
  if (x1 < 0) return;
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1);
  p.box = [x + x0, y + y0, Math.min(W, x1 + 2) - x0, Math.min(H, y1 + 2) - y0];
}

function bake(p, res, tint) {
  if (!p.trimmed) trim(p);
  const [x, y, w, h] = p.box, img = makeCanvas(Math.ceil(w * res), Math.ceil(h * res)), c = img.getContext('2d');
  c.scale(res, res); c.translate(-x, -y);
  c.lineJoin = c.lineCap = 'round';
  p.paint(c);
  const fill = tint === TINT.ghost ? p.ghost : TINT_FILL[tint];
  if (fill) {
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = fill; c.fillRect(x, y, w, h);
  }
  baked.add(p);
  return img;
}
/* res 0: doğrudan (vektör) çizer; büyük önizlemeler için. Değilse birim başına piksel (tam sayı). */
export function stamp(c, p, res, tint = 0) {
  if (!res) { p.paint(c); return; }
  const img = spriteOf(p, res, tint);
  c.drawImage(img, p.box[0], p.box[1], p.box[2], p.box[3]);
}
export function spriteOf(p, res, tint = 0) {
  const slot = res * 4 + tint;
  return p.cache[slot] || (p.cache[slot] = bake(p, res, tint));
}
/* Ekran boyutu veya grafik ayarı değişince eski çözünürlükteki görüntüler bellekte kalmasın. */
export function dropSprites() {
  for (const p of baked) p.cache.length = 0;
  baked.clear();
}
