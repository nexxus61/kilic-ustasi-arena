/* ============================================================================
 * epochs.js — On çağın savaş alanı: zeminin döşemesi, kenarın mimarisi ve duran ışığı. arena.js zemini kurarken bir kez çağırır, savaşta yalnızca
 * kopyası çizilir. Zemin her çağda soluk ve koyudur: kırmızı, kehribar ve mor yalnızca ince çizgidedir, uyarılar hepsinin üstünde okunur.
 * ==========================================================================*/
import { ARENA } from '../core/tuning.js';
import { TAU } from '../core/geometry.js';
import { chain } from './ages.js';

const { w: W, h: H } = ARENA, CX = W / 2, CY = H / 2;
/* k: { R: tohumlu zar, trim: süsler açık mı, wall: duvarın kalınlığı, age: styles.js → AGES, oda: sahnesi olan bölüm (500, 750, 1000) }
 * dark: duvar lambaları yanmaz, ışığını kendi getirir */

/* ==================== KALEM ==================== */
const poly = (g, pts) => { g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.closePath(); };
const fill = (g, pts, color) => { poly(g, pts); g.fillStyle = color; g.fill(); };
const arc = (g, x, y, r, a = 0, b = TAU) => { g.beginPath(); g.arc(x, y, r, a, b); };
const stroke = (g, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.stroke(); };
const soft = (g, x, y, r, color, clear, flat = 1) => { g.save(); g.translate(x, y); g.scale(1, flat); const s = g.createRadialGradient(0, 0, 0, 0, 0, r); s.addColorStop(0, color); s.addColorStop(1, clear); g.fillStyle = s; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); };
function jag(g, R, x, y, a, len, step, wild) { g.beginPath(); g.moveTo(x, y); for (let d = 0; d < len; d += step) { a += (R() - 0.5) * wild; x += Math.cos(a) * step; y += Math.sin(a) * step; g.lineTo(x, y); } return [x, y, a]; }
/* Köşeleri kaydırılmış ızgara: kırık mozaik, bazalt, obsidyen ve mermer aynı yoldan çıkar. draw(köşeler, sütun, satır) */
function grid(R, cell, jitter, draw) {
  const nx = Math.ceil(W / cell), ny = Math.ceil(H / cell), at = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => [i === 0 ? 0 : i === nx ? W : (i + (R() - 0.5) * jitter) * W / nx, j === 0 ? 0 : j === ny ? H : (j + (R() - 0.5) * jitter) * H / ny]));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) draw([at[j][i], at[j][i + 1], at[j + 1][i + 1], at[j + 1][i]], i, j);
}
/* Levhayı ortasına doğru küçültür: aradaki boşluk derz, lav veya hiçlik olur. */
const shrink = (pts, by) => { const x = pts.reduce((s, p) => s + p[0], 0) / pts.length, y = pts.reduce((s, p) => s + p[1], 0) / pts.length; return pts.map(([px, py]) => { const d = Math.hypot(px - x, py - y) || 1, k = Math.max(0, d - by) / d; return [x + (px - x) * k, y + (py - y) * k]; }); };
/* Dört kenarı dolaşır. draw(i): yerel yatay eksen duvar boyunca, +y arenanın içine bakar; başlangıç duvarın iç çizgisidir. */
function around(g, every, draw) {
  let i = 0; for (const [x, y, a, len] of [[0, 0, 0, W], [W, 0, Math.PI / 2, H], [W, H, Math.PI, W], [0, H, -Math.PI / 2, H]]) { const n = Math.round(len / every); for (let k = 0; k < n; k++) { g.save(); g.translate(x, y); g.rotate(a); g.translate((k + 0.5) * len / n, 0); draw(i++, len / n); g.restore(); } }
}
function band(g, k, color) { const d = k.wall; g.fillStyle = color; g.fillRect(-d, -d, W + d * 2, d); g.fillRect(-d, H, W + d * 2, d); g.fillRect(-d, 0, d, H); g.fillRect(W, 0, d, H); }
function bricks(g, k, tone, light) {
  const { R, age: { duvar, doy } } = k; band(g, k, `hsl(${duvar}, ${doy}%, ${tone * 0.6}%)`);
  around(g, 62, (i, len) => { for (let r = 0; r < 2; r++) { g.fillStyle = `hsl(${duvar + R() * 24}, ${doy + 2}%, ${tone + light * (r ? -1 : 1) + R() * 4}%)`; g.fillRect(-len / 2 + (r ? 12 : 1), -27 - r * 27, len - 2, 25); } });
}
const crack = (g, R, x, y, len, color, w) => { const [ex, ey, a] = jag(g, R, x, y, R() * TAU, len, 13, 1.3); stroke(g, color, w); jag(g, R, ex, ey, a + 0.8, len * 0.4, 11, 1.2); stroke(g, color, w * 0.6); };
/* Ateş çanağı: ayaklı, taş kaideli. fire: sönükse null */
function brazier(g, x, y, metal, fire) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x, y + 9, 20, 9, 0, 0, TAU); g.fill(); arc(g, x, y, 15); g.fillStyle = metal; g.fill(); stroke(g, 'rgba(10,6,12,0.9)', 2.5); arc(g, x, y, 9.5); g.fillStyle = fire || '#0c0910'; g.fill(); if (fire) { arc(g, x, y, 5); g.fillStyle = '#fff4d2'; g.fill(); } }
function oldSword(g, x, y, tall, a, blade, grip) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(6, 2, 13, 5, 0, 0, TAU); g.fill(); fill(g, [[-4, 0], [-4.6, -tall * 0.7], [4.6, -tall * 0.7], [4, 0]], blade); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(-0.8, -tall * 0.68, 1.6, tall * 0.66); g.fillStyle = grip; g.fillRect(-13, -tall * 0.74, 26, 5); g.fillRect(-2.6, -tall, 5.2, tall * 0.28); arc(g, 0, -tall, 4.2); g.fill(); g.restore(); }
const TORCH = 0.2, SIDES = [TORCH, 0.5, 1 - TORCH];

/* ==================== ÇAĞLAR ==================== */
const pit = {
  /* I — Pas ve Kül Çukuru */
  floor(g, { R, trim }) {
    g.fillStyle = 'hsl(18, 8%, 15%)'; g.fillRect(0, 0, W, H);
    grid(R, 120, 0, (p, i, j) => {
      const [[x, y], , [x2, y2]] = p, w = x2 - x, h = y2 - y, iron = (i * 3 + j * 5) % 4 === 1;
      g.fillStyle = `hsl(${iron ? 20 : 280 + R() * 30}, ${iron ? 11 : 5}%, ${iron ? 12 : 21 + R() * 4}%)`; g.fillRect(x + 2, y + 2, w - 4, h - 4);
      if (iron) { g.fillStyle = `hsl(${18 + R() * 8}, 13%, 24%)`; for (let d = 8; d < w - 6; d += 14) g.fillRect(x + d, y + 6, 6, h - 12); g.fillStyle = 'hsl(18, 12%, 20%)'; for (let d = 26; d < h - 8; d += 42) g.fillRect(x + 6, y + d, w - 12, 5); g.fillStyle = 'rgba(0,0,0,0.5)'; for (const [a, b] of [[8, 8], [w - 12, 8], [8, h - 12], [w - 12, h - 12]]) g.fillRect(x + a, y + b, 4, 4); }
      else if (trim && R() < 0.5) crack(g, R, x + w * (0.2 + R() * 0.5), y + h * (0.2 + R() * 0.5), 46, 'rgba(8,4,8,0.5)', 1.6);
    });
    for (let i = 0; i < 26; i++) soft(g, R() * W, R() * H, 40 + R() * 90, i % 3 ? 'rgba(168,160,164,0.08)' : 'rgba(150,74,34,0.13)', 'rgba(120,90,80,0)', 0.6); // kül yığınları ve pas lekeleri
  },
  frame(g, k) {
    bricks(g, k, 13, 3); const { R, wall } = k; g.fillStyle = 'rgba(0,0,0,0.34)'; g.fillRect(-wall, -wall, W + wall * 2, 22); g.fillRect(-wall, H + wall - 22, W + wall * 2, 22); g.fillRect(-wall, -wall, 22, H + wall * 2); g.fillRect(W + wall - 22, -wall, 22, H + wall * 2); // çukurun derinliği yukarı doğru kararır
    around(g, 118, (i, len) => { const x = (R() - 0.5) * len * 0.5; g.fillStyle = 'hsl(20, 14%, 22%)'; g.fillRect(x - 9, -20, 18, 13); arc(g, x, -9, 6); stroke(g, 'hsl(22, 22%, 34%)', 3); const drop = 30 + R() * 34; g.save(); g.translate(x, -6); g.scale(1.9, 1.9); chain(g, 1, 1.5, 1 + (R() - 0.5) * 9, drop / 1.9, 0, Math.round(drop / 9), 'rgba(0,0,0,0.5)'); chain(g, 0, 0, (R() - 0.5) * 9, drop / 1.9, 0, Math.round(drop / 9), i % 3 ? '#7a5038' : '#946040'); g.restore(); if (i % 3 === 0) { arc(g, x, drop + 9, 8, 0.4, 5); stroke(g, '#7a5038', 4); } });
  }
};
const mosaic = (hue, sat, edge, shine) => ({
  /* II — Sırça Galerisi; Ayna Düellosu aynı galerinin koyu odasıdır */
  floor(g, { R, trim }) {
    g.fillStyle = `hsl(${hue}, ${sat}%, 9%)`; g.fillRect(0, 0, W, H);
    grid(R, 74, 0.62, p => {
      const flip = R() < 0.5, tri = flip ? [[p[0], p[1], p[2]], [p[0], p[2], p[3]]] : [[p[0], p[1], p[3]], [p[1], p[2], p[3]]], whole = R() < 0.34;
      for (const t of whole ? [p] : tri) { fill(g, shrink(t, 1.6), `hsl(${hue + (R() - 0.5) * 26}, ${sat + R() * 5}%, ${15 + R() * 11}%)`); if (R() < 0.16) { poly(g, shrink(t, 2)); g.fillStyle = shine; g.fill(); } if (trim) { poly(g, shrink(t, 2.4)); stroke(g, edge, 1); } }
    });
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); for (let i = 0; i < 7; i++) { const x = -200 + i * 190 + R() * 60, w = 22 + R() * 46; fill(g, [[x, 0], [x + w, 0], [x + w + 330, H], [x + 330, H]], 'rgba(214,240,255,0.026)'); } g.restore(); // zemine düşen yansıma
    if (trim) for (let i = 0; i < 6; i++) crack(g, R, R() * W, R() * H, 120, 'rgba(226,246,255,0.13)', 1.4);
  },
  frame(g, k) {
    const { R } = k; band(g, k, `hsl(${hue}, ${sat}%, 11%)`);
    around(g, 106, (i, len) => {
      const w = len * 0.4; g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w, -24); g.quadraticCurveTo(-w, -46, 0, -54); g.quadraticCurveTo(w, -46, w, -24); g.lineTo(w, 0); g.closePath(); g.fillStyle = `hsl(${hue + R() * 16}, ${sat + 12}%, ${19 + R() * 6}%)`; g.fill(); stroke(g, `hsl(${hue}, ${sat + 10}%, 42%)`, 3);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -54); g.moveTo(-w, -22); g.lineTo(w, -22); stroke(g, `hsl(${hue}, ${sat + 8}%, 32%)`, 2); fill(g, [[-w + 5, -6], [-w + 16, -40], [-w + 24, -44], [-w + 13, -4]], 'rgba(230,248,255,0.2)');
      if (i % 2) crack(g, R, (R() - 0.5) * w, -40, 44, 'rgba(236,250,255,0.6)', 1.4); // çatlak kemer
      if (i % 3 === 0) for (let s = 0; s < 4; s++) { const x = (R() - 0.5) * len, y = 6 + R() * 22; fill(g, [[x, y], [x + 7 + R() * 8, y + 3], [x + 3, y + 11 + R() * 6]], 'rgba(200,236,250,0.24)'); } // dibine dökülmüş kırıklar
    });
  }
});
const forge = {
  dark: true,
  /* III — Kızıl Ocaklar */
  floor(g, { R, trim }) {
    g.fillStyle = '#140d0c'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const x = R() * W, y = R() * H, a = R() * TAU; g.lineJoin = 'round'; const wide = 30 + R() * 16, state = [x, y, a]; jag(g, R, ...state, 340, 26, 1); stroke(g, 'rgba(255,96,28,0.10)', wide); stroke(g, 'rgba(255,104,34,0.5)', 15); stroke(g, 'rgba(255,186,92,0.6)', 5); } // taşların altından geçen lav
    grid(R, 66, 0.5, p => { const s = shrink(p, 3 + R() * 3.4), l = 13 + R() * 8; fill(g, s, `hsl(${16 + R() * 14}, 8%, ${l}%)`); if (trim) { g.beginPath(); g.moveTo(...s[3]); g.lineTo(...s[0]); g.lineTo(...s[1]); stroke(g, 'rgba(255,226,196,0.06)', 1.6); } });
    if (trim) for (let i = 0; i < 22; i++) crack(g, R, R() * W, R() * H, 34, 'rgba(255,112,40,0.3)', 1.3);
  },
  frame(g, k) {
    bricks(g, k, 12, 2);
    around(g, 140, (i, len) => { const w = len * 0.34; g.fillStyle = '#1c1210'; g.fillRect(-w - 6, -50, w * 2 + 12, 44); const heat = g.createLinearGradient(0, -46, 0, -10); heat.addColorStop(0, '#5c1c0c'); heat.addColorStop(1, i % 2 ? '#ff8a36' : '#d8571f'); g.fillStyle = heat; g.fillRect(-w, -46, w * 2, 36); g.fillStyle = '#231815'; for (let x = -w; x <= w; x += 13) g.fillRect(x - 2.5, -48, 5, 40); g.fillRect(-w, -30, w * 2, 5); g.strokeStyle = '#4a342a'; g.lineWidth = 4; g.strokeRect(-w - 3, -49, w * 2 + 6, 42); }); // döküm ızgaraları
  },
  light(g) { for (let i = 0; i < 6; i++) { soft(g, (i + 0.5) * W / 6, H + 6, 190, 'rgba(255,112,40,0.17)', 'rgba(255,112,40,0)', 0.7); soft(g, i % 2 ? W + 6 : -6, (i + 0.5) * H / 6, 150, 'rgba(255,112,40,0.12)', 'rgba(255,112,40,0)'); } }
};
const summit = {
  /* IV — Sessiz Zirve */
  floor(g, { R, trim }) {
    g.fillStyle = 'hsl(214, 12%, 14%)'; g.fillRect(0, 0, W, H);
    for (let y = 0, r = 0; y < H; r++) { const h = 44 + R() * 22; for (let x = -R() * 90; x < W;) { const w = 90 + R() * 120, l = Math.max(0, x), e = Math.min(W, x + w); g.fillStyle = `hsl(${212 + R() * 12}, ${10 + R() * 5}%, ${21 + R() * 5}%)`; g.fillRect(l + 1.5, y + 1.5, e - l - 3, Math.min(h, H - y) - 3); if (trim) { g.fillStyle = 'rgba(226,240,255,0.11)'; g.fillRect(l + 3, y + 2, (e - l - 6) * (0.4 + R() * 0.6), 2.4); } x += w; } y += h; }
    for (let i = 0; i < 30; i++) { const edge = i < 20, x = edge ? (i % 2 ? R() * 120 : W - R() * 120) : R() * W; soft(g, x, R() * H, 50 + R() * 90, `rgba(226,240,255,${edge ? 0.15 : 0.07})`, 'rgba(226,240,255,0)', 0.45); } // kırağı ve rüzgârın yığdığı kar
    if (trim) for (let i = 0; i < 12; i++) crack(g, R, R() * W, R() * H, 60, 'rgba(8,12,22,0.4)', 1.5);
  },
  frame(g, k) {
    const { R } = k; band(g, k, 'hsl(218, 20%, 9%)');
    around(g, 92, (i, len) => { const w = len * 0.62; g.fillStyle = `hsl(216, 12%, ${26 + R() * 5}%)`; g.fillRect(-w / 2, -52, w, 50); g.fillStyle = `hsl(216, 12%, 18%)`; g.fillRect(-w / 2, -14, w, 12); g.fillRect(-1.5, -52, 3, 38); g.beginPath(); g.moveTo(-w / 2 - 3, -36); for (let x = -w / 2 - 3; x <= w / 2 + 3; x += 9) g.lineTo(x, -34 + R() * 9); g.lineTo(w / 2 + 3, -56); g.lineTo(-w / 2 - 3, -56); g.closePath(); g.fillStyle = 'rgba(232,242,255,0.86)'; g.fill(); }); // karla örtülü sur dişleri
  },
  light(g) { soft(g, W * 0.18, -40, 760, 'rgba(176,206,255,0.17)', 'rgba(176,206,255,0)'); fill(g, [[W * 0.1, 0], [W * 0.34, 0], [W * 0.86, H], [W * 0.42, H]], 'rgba(206,226,255,0.035)'); }
};
/* Tam Tutulma Mührü: iç içe halkalar, ışınlar ve ortasında ay ile güneş. glow: parlaklığı */
function eclipse(g, glow, color) {
  const ink = a => `rgba(${color},${a * glow})`;
  for (const [r, w, a] of [[318, 5, 0.2], [300, 1.6, 0.26], [236, 3, 0.2], [170, 6, 0.16], [158, 1.6, 0.26]]) { arc(g, CX, CY, r); stroke(g, ink(a), w); }
  g.fillStyle = ink(0.2); for (let i = 0; i < 24; i++) { g.save(); g.translate(CX, CY); g.rotate(i * TAU / 24); if (i % 2) g.fillRect(-1.4, -296, 2.8, 54); else fill(g, [[0, -290], [8, -268], [0, -246], [-8, -268]], ink(0.24)); g.restore(); }
  for (let i = 0; i < 12; i++) { g.save(); g.translate(CX, CY); g.rotate((i + 0.5) * TAU / 12); g.beginPath(); g.moveTo(-9, -214); g.lineTo(9, -214); g.lineTo(0, -184); g.closePath(); stroke(g, ink(0.3), 2); g.restore(); }
}
const gate = {
  dark: true,
  /* V — Büyük Kapı Eşiği */
  floor(g, { R, trim, oda }) {
    g.fillStyle = 'hsl(330, 7%, 13%)'; g.fillRect(0, 0, W, H);
    grid(R, 105, 0, (p, i, j) => { const [[x, y], , [x2, y2]] = p; g.fillStyle = `hsl(${330 + R() * 20}, ${6 + R() * 3}%, ${20 + ((i + j) % 2) * 2.4 + R() * 2.4}%)`; g.fillRect(x + 1.5, y + 1.5, x2 - x - 3, y2 - y - 3); if (trim) { g.strokeStyle = 'rgba(232,196,128,0.055)'; g.lineWidth = 1.5; g.strokeRect(x + 9, y + 9, x2 - x - 18, y2 - y - 18); } });
    const full = oda === 500; if (full) soft(g, CX, CY, 420, 'rgba(255,190,92,0.2)', 'rgba(255,150,70,0)'); eclipse(g, full ? 2.3 : 1, '255,206,122');
    g.fillStyle = 'hsl(332, 8%, 27%)'; for (let i = 0; i < 3; i++) { const w = 430 - i * 46; g.fillStyle = `hsl(332, 8%, ${28 - i * 3}%)`; g.fillRect(CX - w / 2, i * 15, w, 13); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(CX - w / 2, i * 15 + 11, w, 4); } // kapının basamakları
  },
  frame(g, k) {
    bricks(g, k, 17, 3); const { wall } = k, top = -wall;
    around(g, 120, i => { if (i % 2) { g.fillStyle = 'hsl(332, 9%, 29%)'; g.fillRect(-15, -54, 30, 54); g.fillStyle = 'rgba(232,196,128,0.3)'; g.fillRect(-15, -54, 30, 5); g.fillRect(-15, -9, 30, 4); } }); // oyma payeler
    g.fillStyle = 'hsl(334, 9%, 24%)'; g.fillRect(CX - 226, top, 452, wall); g.fillStyle = 'hsl(334, 10%, 14%)'; g.fillRect(CX - 186, top + 6, 372, wall - 6);
    for (const s of [-1, 1]) { g.fillStyle = 'hsl(30, 14%, 25%)'; g.fillRect(CX + (s < 0 ? -182 : 3), top + 10, 179, wall - 12); for (let i = 0; i < 4; i++) { g.strokeStyle = 'rgba(232,196,128,0.5)'; g.lineWidth = 2; g.strokeRect(CX + s * (28 + i * 42) - 14, top + 17, 28, wall - 27); } }
    arc(g, CX, top + 32, 17); g.fillStyle = '#2a1a20'; g.fill(); stroke(g, '#e0b460', 3); arc(g, CX, top + 32, 9); stroke(g, '#e0b460', 2); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(CX - 1.5, top + 8, 3, wall - 8); // iki kanat ve ortasındaki mühür
    for (const y of SIDES) for (const x of [-28, W + 28]) brazier(g, x, H * y, '#8a6a3c', '#ffb14a');
  },
  light(g) { for (const y of SIDES) for (const x of [-10, W + 10]) soft(g, x, H * y, 230, 'rgba(255,176,84,0.2)', 'rgba(255,176,84,0)'); }
};
const broken = {
  dark: true,
  /* VI — Kırık Eşik */
  floor(g, { R, trim }) {
    g.fillStyle = '#07050b'; g.fillRect(0, 0, W, H);
    grid(R, 92, 0.72, p => { const edge = Math.min(p[0][0], W - p[2][0], p[0][1], H - p[2][1]) < 40, s = shrink(p, edge ? 4 + R() * 8 : 2 + R() * 2.4), l = 14 + R() * 9; fill(g, s, `hsl(${256 + R() * 18}, 7%, ${l}%)`); fill(g, [s[0], s[1], [(s[0][0] + s[2][0]) / 2, (s[0][1] + s[2][1]) / 2]], 'rgba(224,214,255,0.035)'); if (trim) { poly(g, s); stroke(g, 'rgba(190,176,226,0.09)', 1.2); } }); // obsidyen kırıkları karanlığın üstünde durur
    eclipse(g, 0.5, '200,190,226');
    /* Kırık Yemin: mührü ortadan ikiye yaran çatlak */
    const left = [], right = []; for (let y = 0, x = CX + 30; y <= H; y += 40) { x += (R() - 0.5) * 58 + (CX - x) * 0.16; const w = 5 + R() * 9; left.push([x - w, y]); right.unshift([x + w, y]); }
    const gap = [...left, ...right]; poly(g, gap); stroke(g, 'rgba(150,120,214,0.24)', 9); fill(g, gap, '#040207'); poly(g, gap); stroke(g, 'rgba(206,186,255,0.34)', 1.6);
    for (let i = 3; i < left.length - 2; i += 3) { crack(g, R, ...left[i], 96, 'rgba(4,2,8,0.75)', 3); }
  },
  frame(g, k) {
    const { R } = k; band(g, k, '#08060d');
    around(g, 88, (i, len) => { const h = 16 + R() * 38, w = len * (0.3 + R() * 0.24), tilt = (R() - 0.5) * 18; fill(g, [[-w, 0], [-w * 0.8 + tilt, -h], [tilt, -h - 10 * R()], [w * 0.7 + tilt, -h * 0.7], [w, 0]], `hsl(258, 7%, ${17 + R() * 7}%)`); g.beginPath(); g.moveTo(-w * 0.8 + tilt, -h); g.lineTo(tilt * 0.5, 0); stroke(g, 'rgba(210,196,246,0.16)', 1.4); if (i % 4 === 0) fill(g, [[-20, 8], [-6, 2], [6, 14], [-10, 22]], 'hsl(258, 7%, 22%)'); }); // yıkılmış sur
    for (const y of SIDES) for (const x of [-26, W + 26]) brazier(g, x, H * y, '#4a4552', null); // sönmüş meşaleler
  }
};
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const loops = {
  /* VII — Unutulmuş Döngüler */
  floor(g, { R, trim }) {
    g.fillStyle = 'hsl(40, 11%, 14%)'; g.fillRect(0, 0, W, H);
    grid(R, 96, 0.16, p => { fill(g, shrink(p, 1.6), `hsl(${38 + R() * 10}, ${9 + R() * 5}%, ${20 + R() * 5}%)`); if (trim && R() < 0.4) { g.save(); g.translate(p[0][0] + 16, p[0][1] + 20); g.rotate((R() - 0.5) * 0.3); g.fillStyle = 'rgba(8,6,2,0.3)'; for (let i = 0, n = 3 + (R() * 5 | 0); i < n; i++) g.fillRect(i * 7, 0, 2, 17); g.fillRect(-3, 9, 34, 2); g.restore(); } }); // sayılmış döngülerin çentikleri
    for (const [r, from, to, w] of [[330, 0.3, 2.5, 16], [330, 2.8, 5.4, 16], [306, 0, TAU, 2], [210, 1, 4.2, 9], [210, 4.6, 6.6, 9]]) { arc(g, CX, CY, r, from, to); stroke(g, w > 5 ? 'rgba(12,9,3,0.36)' : 'rgba(232,206,140,0.12)', w); if (w > 5) { arc(g, CX, CY, r + w / 2, from, to); stroke(g, 'rgba(236,212,150,0.13)', 1.6); } }
    g.fillStyle = 'rgba(236,212,150,0.17)'; g.font = '700 34px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; ROMAN.forEach((t, i) => { if (i === 4 || i === 9) return; g.save(); g.translate(CX, CY); g.rotate((i + 1) * TAU / 12); g.translate(0, -268); g.fillText(t, 0, 0); g.restore(); }); // iki rakam silinmiş
    for (const [x, y, s] of [[96, 120, 1], [W - 96, H - 120, -1]]) { g.save(); g.translate(x, y); g.rotate(0.5 * s); g.strokeStyle = 'rgba(12,9,3,0.42)'; g.lineWidth = 6; g.beginPath(); g.moveTo(-46, -70); g.lineTo(46, -70); g.lineTo(5, 0); g.lineTo(46, 70); g.lineTo(-46, 70); g.lineTo(-5, 0); g.closePath(); g.stroke(); fill(g, [[-30, 66], [30, 66], [0, 34]], 'rgba(232,200,120,0.15)'); g.restore(); } // yere gömülü kum saatleri
  },
  frame(g, k) { bricks(g, k, 18, 2); const { R } = k; around(g, 168, i => { const r = 25; arc(g, 0, -27, r, i, i + 4.6); stroke(g, 'hsl(42, 26%, 40%)', 7); arc(g, 0, -27, r - 8, i, i + 4.6); stroke(g, 'hsl(42, 20%, 26%)', 2.4); g.fillStyle = 'hsl(42, 26%, 40%)'; for (let t = 0; t < 7; t++) { g.save(); g.translate(0, -27); g.rotate(i + t * 0.7); g.fillRect(-3, -r - 7, 6, 8); g.restore(); } fill(g, [[-16 + R() * 6, 3], [0, -8], [18, 4]], 'hsl(42, 26%, 34%)'); }); } // kırık halkalar ve dökülmüş kum
};
const bloodMoon = {
  dark: true,
  /* VIII — Kanlı Ay Çemberi */
  floor(g, { R, trim, oda }) {
    g.fillStyle = 'hsl(316, 9%, 10%)'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    for (let ring = 0, r = 74; r < 700; ring++, r += 58) { const n = Math.max(6, Math.round(TAU * r / 92)), turn = R() * TAU; for (let i = 0; i < n; i++) { const a = turn + i * TAU / n, b = a + TAU / n - 4 / r; g.beginPath(); g.arc(CX, CY, r + 54, a, b); g.arc(CX, CY, r, b, a, true); g.closePath(); g.fillStyle = `hsl(${312 + R() * 14}, ${8 + R() * 3}%, ${17 + R() * 5}%)`; g.fill(); if (trim && R() < 0.12) crack(g, R, CX + Math.cos(a) * (r + 24), CY + Math.sin(a) * (r + 24), 34, 'rgba(6,2,6,0.55)', 1.6); } } // taş çember
    g.restore(); arc(g, CX, CY, 72); g.fillStyle = 'hsl(316, 10%, 15%)'; g.fill();
    for (const [a, r] of [[0.3, 190], [2.1, 306], [3.9, 248], [5.2, 364]]) { arc(g, CX, CY, r, a, a + 0.9); stroke(g, 'rgba(236,150,170,0.13)', 3); }
    if (oda === 750) { arc(g, CX, 210, 176); stroke(g, 'rgba(255,120,136,0.11)', 26); arc(g, CX, 210, 150); g.fillStyle = 'rgba(226,84,104,0.05)'; g.fill(); arc(g, CX, 210, 196); stroke(g, 'rgba(255,170,180,0.3)', 2); }
  },
  frame(g, k) { const { R } = k; band(g, k, 'hsl(318, 12%, 8%)'); around(g, 104, (i, len) => { const w = len * (0.24 + R() * 0.08), h = 40 + R() * 14; fill(g, [[-w, 2], [-w * 0.86, -h], [-w * 0.2, -h - 6], [w * 0.8, -h + 5], [w, 2]], `hsl(316, 9%, ${19 + R() * 6}%)`); fill(g, [[-w * 0.86, -h], [-w * 0.2, -h - 6], [w * 0.8, -h + 5], [w * 0.6, -h + 12], [-w * 0.7, -h + 9]], 'rgba(255,140,150,0.24)'); g.beginPath(); g.moveTo(-w * 0.2, -h * 0.6); g.lineTo(0, -h * 0.3); g.lineTo(w * 0.3, -h * 0.55); stroke(g, 'rgba(12,4,10,0.6)', 2); }); }, // dikili taşların tepesine ay vurur
  light(g, { oda }) { const k = oda === 750 ? 1.5 : 1; soft(g, CX, -30, 700, `rgba(216,64,88,${0.13 * k})`, 'rgba(216,64,88,0)', 0.9); }
};
const voidless = {
  dark: true,
  /* IX — Dilsiz Boşluk */
  floor(g, { R, trim }) {
    stars(g, R, 0, 0, W, H, 150);
    grid(R, 108, 0.24, p => {
      const x = (p[0][0] + p[2][0]) / 2, y = (p[0][1] + p[2][1]) / 2, near = Math.min(x, W - x, y, H - y), loose = near < 80 ? 9 + R() * 12 : 3.4, s = shrink(p, loose), dy = near < 80 ? 7 : 4;
      fill(g, s.map(([a, b]) => [a, b + dy]), '#04050b'); fill(g, s, `hsl(${232 + R() * 14}, ${7 + R() * 4}%, ${17 + R() * 5}%)`); if (!trim) return; poly(g, s); stroke(g, 'rgba(176,190,255,0.11)', 1.4); if (R() < 0.4) { jag(g, R, s[0][0] + 14, s[0][1] + 20, 0.5 + R(), 70, 14, 0.8); stroke(g, 'rgba(206,214,255,0.09)', 1.4); }
    }); // boşlukta yüzen mermerler: kenara yaklaştıkça dağılır, ama basılan yer hep taştır
  },
  frame(g, k) { const { R, wall } = k; band(g, k, '#05060d'); stars(g, R, -wall, -wall, W + wall * 2, wall, 60); stars(g, R, -wall, H, W + wall * 2, wall, 60); stars(g, R, -wall, 0, wall, H, 60); stars(g, R, W, 0, wall, H, 60); around(g, 96, (i, len) => { const w = 10 + R() * 26, x = (R() - 0.5) * len * 0.5, y = -8 - R() * 30, t = R() * 8; fill(g, [[x - w, y], [x - w * 0.3, y - 8 - t], [x + w, y - 4], [x + w * 0.5, y + 9 + t], [x - w * 0.6, y + 11]], `hsl(236, 9%, ${13 + R() * 7}%)`); }); }
};
function stars(g, R, x, y, w, h, n) { g.fillStyle = '#04050b'; g.fillRect(x, y, w, h); for (let i = 0; i < n; i++) { const s = R() < 0.1 ? 2.4 : 1.2; g.fillStyle = `rgba(190,204,255,${0.2 + R() * 0.5})`; g.fillRect(x + R() * w, y + R() * h, s, s); } }
const throne = {
  /* X — Bininci Kılıç */
  floor(g, { R, trim, oda }) {
    g.fillStyle = '#08090a'; g.fillRect(0, 0, W, H);
    grid(R, 140, 0, (p, i, j) => { const [[x, y], , [x2, y2]] = p; g.fillStyle = `hsl(${156 + R() * 30}, ${5 + R() * 4}%, ${14 + ((i + j) % 2) * 3.4 + R() * 2}%)`; g.fillRect(x + 1, y + 1, x2 - x - 2, y2 - y - 2); g.save(); g.beginPath(); g.rect(x + 1, y + 1, x2 - x - 2, y2 - y - 2); g.clip(); for (let v = 0; v < 2; v++) { const a = R() * TAU; jag(g, R, x + R() * 140, y + R() * 140, a, 150, 17, 0.9); stroke(g, 'rgba(232,196,104,0.07)', 6); stroke(g, `rgba(238,206,124,${0.16 + R() * 0.14})`, 1.4); } g.restore(); if (trim) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(x + 4, y + 3, x2 - x - 8, 2); } }); // altın damarlı kara mermer
    for (let i = 0; i < 4; i++) { const w = 560 - i * 70, y = i * 17; g.fillStyle = `hsl(160, 5%, ${25 - i * 3}%)`; g.fillRect(CX - w / 2, y, w, 15); g.fillStyle = 'rgba(238,206,124,0.4)'; g.fillRect(CX - w / 2, y + 13, w, 1.8); } // Taht'ın basamakları
    g.fillStyle = 'rgba(120,24,38,0.13)'; g.fillRect(CX - 62, 68, 124, H - 68); g.fillStyle = 'rgba(238,206,124,0.16)'; g.fillRect(CX - 62, 68, 3, H - 68); g.fillRect(CX + 59, 68, 3, H - 68);
    if (oda === 1000) { g.save(); g.translate(CX, 0); g.fillStyle = 'rgba(2,2,6,0.56)'; poly(g, [[-150, 0], [-168, 150], [-120, 236], [-112, 420], [-74, 300], [-52, 520], [-22, 372], [0, 590], [22, 372], [52, 520], [74, 300], [112, 420], [120, 236], [168, 150], [150, 0]]); g.fill(); stroke(g, 'rgba(180,150,255,0.13)', 3); g.restore(); } // dev Taht'ın yere düşen gölgesi
  },
  frame(g, k) {
    const { R, wall, oda } = k; bricks(g, k, 11, 2); around(g, 150, (i, len) => { g.fillStyle = 'hsl(160, 6%, 22%)'; g.fillRect(-len / 2 - 11, -56, 22, 56); g.fillStyle = 'rgba(238,206,124,0.55)'; g.fillRect(-len / 2 - 11, -7, 22, 3); g.fillRect(-len / 2 - 11, -56, 22, 3); });
    around(g, 74, i => { if (i % 5 === 4) return; oldSword(g, (R() - 0.5) * 34, 8 + R() * 10, 46 + R() * 24, (R() - 0.5) * 0.6, ['#4a4f52', '#5c5648', '#3f4450'][i % 3], ['#7d6838', '#5a4a30', '#8a7448'][i % 3]); }); // önceki döngülerin kılıçları
    const tall = oda === 1000 ? 1 : 0.7; g.save(); g.translate(CX, -4); g.scale(1, tall); fill(g, [[-104, 0], [-112, -44], [-70, -34], [-58, -54], [-30, -38], [0, -54], [30, -38], [58, -54], [70, -34], [112, -44], [104, 0]], '#050508'); poly(g, [[-104, 0], [-112, -44], [-70, -34], [-58, -54], [-30, -38], [0, -54], [30, -38], [58, -54], [70, -34], [112, -44], [104, 0]]); stroke(g, oda === 1000 ? 'rgba(200,170,255,0.8)' : 'rgba(238,206,124,0.5)', 2.4); g.restore();
  },
  light(g, { oda }) { const k = oda === 1000 ? 1 : 0.5; for (const x of [0.16, 0.36, 0.64, 0.84]) { const s = g.createLinearGradient(0, 0, 0, H * 0.9); s.addColorStop(0, `rgba(255,232,170,${0.13 * k})`); s.addColorStop(1, 'rgba(255,232,170,0)'); fill(g, [[W * x - 26, 0], [W * x + 26, 0], [W * x + 74, H * 0.9], [W * x - 74, H * 0.9]], s); } }
};
const EPOCHS = [pit, mosaic(198, 15, 'rgba(176,232,250,0.12)', 'rgba(196,238,255,0.07)'), forge, summit, gate, broken, loops, bloodMoon, voidless, throne], MIRROR = mosaic(262, 17, 'rgba(206,186,255,0.17)', 'rgba(222,206,255,0.09)');
/* Kendi madalyonu olan çağlarda ortadaki oyma halka çizilmez; Vitrin'in amblemi her çağda durur. */
export const ownsMedal = (cag, ayna) => !ayna && [5, 6, 7, 8].includes(cag);
export const epochOfArena = (cag, ayna) => (ayna ? MIRROR : EPOCHS[Math.max(0, Math.min(EPOCHS.length, cag || 1) - 1)]);
