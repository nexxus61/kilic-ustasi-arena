/* ============================================================================
 * wisps.js — Bedenin çevresinde yaşayan süsler: akkor ağzın dumanı, Akış'ın gümüş şeritleri, uyanan kostümün kıvılcımı, Son Mühür'ün
 * zinciri ve külü, tutulma alevi, Ayna'nın kırıkları. Hepsi saatten hesaplanır: havuz tutmaz, kare başına nesne üretmez.
 * Birim ve yön bedeninkidir (rig.js); y yukarı doğru azalır.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { EDGE, ink } from './kit.js';

const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
const diamond = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y - r * 1.6); g.lineTo(x + r, y); g.lineTo(x, y + r * 1.6); g.lineTo(x - r, y); g.closePath(); g.fill(); };

/* Yükselen kıvılcım ya da toz. w: yayıldığı en • h: yükseldiği boy • drift: rüzgârın yana ittiği yer */
export function rise(g, x, y, n, w, h, clock, color, size = 1.3, drift = 0, speed = 0.8) {
  const a = g.globalAlpha; g.fillStyle = color; for (let i = 0; i < n; i++) { const k = (clock * speed * (0.7 + hash(i) * 0.6) + hash(i + 9)) % 1, px = x + (hash(i + 3) - 0.5) * w + Math.sin(clock * 3 + i * 2) * 1.6 + drift * k; g.globalAlpha = a * Math.sin(k * Math.PI); dot(g, px, y - h * k, size * (1.15 - k * 0.7) * (0.6 + hash(i + 5) * 0.8)); } g.globalAlpha = a;
}
/* Alev dilleri: ayaklardan omuza yalar. */
export function flames(g, clock, dark, hot, n = 7, w = 17, tall = 46, foot = 15) {
  const a = g.globalAlpha; for (let pass = 0; pass < 2; pass++) { g.fillStyle = pass ? hot : dark; g.globalAlpha = a * (pass ? 0.55 : 0.8); const m = pass ? 0.62 : 1; g.beginPath(); for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, x = u * w, low = foot + 3.4 * Math.sqrt(Math.max(0, 1 - u * u)) - 2, up = tall * m * (1 - 0.45 * Math.abs(u)) * (0.72 + 0.28 * Math.sin(clock * 9 + i * 2.1)), lean = Math.sin(clock * 6 + i * 1.3) * 4; g.moveTo(x - 5 * m, low - 3); g.quadraticCurveTo(x - 6 * m, low - up * 0.5, x + lean, low - up); g.quadraticCurveTo(x + 7 * m, low - up * 0.42, x + 5 * m, low - 3); g.quadraticCurveTo(x, low + 5 * m, x - 5 * m, low - 3); } g.fill(); } g.globalAlpha = a;
}

/* ==================== KAHRAMANIN PASİFLERİ ==================== */
/* Kızgın Uç: akkor ağızdan duman yükselir, kıvılcım saçılır. p: bedenin duruşu, len: kılıcın boyu */
export function heat(g, p, len, clock) {
  const c = Math.cos(p.ang) * p.side, s = Math.sin(p.ang), x = p.hx * p.side, a = g.globalAlpha;
  for (let i = 0; i < 5; i++) { const u = 0.35 + i * 0.15, k = (clock * 0.9 + hash(i)) % 1, px = x + c * len * u + Math.sin(clock * 3 + i) * 2, py = p.hy + s * len * u; g.globalAlpha = a * 0.3 * (1 - k); g.fillStyle = '#5a4c54'; dot(g, px + k * 3, py - 6 - k * 20, 2.4 + k * 5); }
  for (let i = 0; i < 9; i++) { const u = 0.3 + hash(i) * 0.7, k = (clock * 1.7 + hash(i + 4)) % 1; g.globalAlpha = a * (1 - k); g.fillStyle = i % 3 ? '#ffb04a' : '#fff2c0'; dot(g, x + c * len * u + (hash(i + 7) - 0.5) * 14 * k, p.hy + s * len * u - k * 17, 1.5 * (1 - k * 0.6)); } g.globalAlpha = a;
}
/* Akış: her yük bedenin çevresinde dönen bir gümüş rüzgâr şerididir. front: bedenin önünde kalan yarısı */
export function ribbons(g, n, clock, front) {
  const a = g.globalAlpha; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const spin = clock * (3.4 + i * 0.5) + i * TAU / 3, y = -20 + i * 11, rx = 21 - i * 1.5, ry = 6.4;
    for (let q = 0; q < 7; q++) { const t = spin - q * 0.24, d = Math.sin(t); if (d > 0 !== front) continue; const t2 = t - 0.27; g.globalAlpha = a * (1 - q / 7) * 0.95; g.strokeStyle = q ? '#bfe2f6' : '#ffffff'; g.lineWidth = 3.2 * (1 - q / 8); g.beginPath(); g.moveTo(Math.cos(t) * rx, y + d * ry); g.lineTo(Math.cos(t2) * rx, y + Math.sin(t2) * ry); g.stroke(); }
  } g.globalAlpha = a; g.lineCap = 'butt';
}
/* Gümüş kanama: yarada parlayan ince damlalar. */
export function bleed(g, k, clock) {
  const a = g.globalAlpha; for (let i = 0; i < 6; i++) { const t = (clock * 1.5 + hash(i)) % 1, x = (hash(i + 2) - 0.5) * 20 * k, y = (-18 + t * 30) * k; g.globalAlpha = a * (1 - t); g.fillStyle = i % 2 ? '#ffffff' : '#9fdcf4'; diamond(g, x, y, 1.9 * k * (1 - t * 0.4)); }
  g.globalAlpha = a * (0.5 + 0.4 * Math.sin(clock * 11)); g.strokeStyle = '#e8f8ff'; g.lineWidth = 1.8 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(-7 * k, -20 * k); g.lineTo(6 * k, -6 * k); g.stroke(); g.lineCap = 'butt'; g.globalAlpha = a;
}

/* ==================== KOSTÜMÜN NEFESİ ==================== */
/* Kılıcın çevresinde kostümün işareti dolaşır; Son Mühür zırhları bütün bedeni sarar. front: bedenin önü */
const leafs = (g, p, clock, color, n, draw) => { if (!p.armed) return; const c = Math.cos(p.ang) * p.side, s = Math.sin(p.ang), x = p.hx * p.side, a = g.globalAlpha; g.fillStyle = color; for (let i = 0; i < n; i++) { const k = (clock * 0.55 + hash(i + 1)) % 1, d = 16 + k * 52, off = Math.sin(clock * 4 + i * 2.4) * 5.5; g.globalAlpha = a * Math.sin(k * Math.PI) * 0.9; draw(g, x + c * d - s * off, p.hy + s * d + c * off - 1, 1.7); } g.globalAlpha = a; };
const AIR = {
  kizil(g, p, pal, clock, front) { if (front) leafs(g, p, clock, pal.glow, 4, dot); }, gece(g, p, pal, clock, front) { if (front) leafs(g, p, clock, '#7fd4ff', 4, (c, x, y) => c.fillRect(x - 3.4, y - 0.5, 6.8, 1)); }, dag(g, p, pal, clock, front) { if (front) leafs(g, p, clock, '#f2ead8', 4, dot); },
  simya(g, p, pal, clock, front) { if (front) leafs(g, p, clock, '#8cf0bc', 5, dot); }, kaftan(g, p, pal, clock, front) { if (front) leafs(g, p, clock, '#ffe0a0', 4, diamond); }, sur(g, p, pal, clock, front) { if (front) leafs(g, p, clock, '#bcd8ff', 3, diamond); },
  altinCatlak(g, p, pal, clock, front) { rise(g, 0, 15, front ? 7 : 6, 34, 52, clock, front ? '#ffe9a8' : '#ffb93c', 1.5); if (front) leafs(g, p, clock, '#ffd970', 5, dot); },
  kizilInfaz(g, p, pal, clock, front) { if (front) { leafs(g, p, clock, '#ff5a66', 5, (c, x, y) => c.fillRect(x - 4, y - 0.6, 8, 1.2)); return; } const a = g.globalAlpha, k = clock * 0.6 % 1; g.globalAlpha = a * Math.max(0, 0.7 - k); g.strokeStyle = '#e0303f'; g.lineWidth = 2.6 * (1 - k); g.beginPath(); g.moveTo(-26 + k * 8, 10); g.lineTo(24, -40 - k * 6); g.stroke(); g.globalAlpha = a; },
  /* Hayalet zincir: baklalar belin ve omzun çevresinde döner. */
  obsidyenGardiyan(g, p, pal, clock, front) { const a = g.globalAlpha; g.lineWidth = 1.7; g.strokeStyle = '#9cc4ff'; for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 16; i++) { const t = clock * (ring ? -0.7 : 0.9) + i * TAU / 16, d = Math.sin(t); if (d > 0 !== front) continue; const x = Math.cos(t) * (ring ? 21 : 17), y = (ring ? -19 : -3) + d * 5 + Math.cos(t) * (ring ? 5 : -3); g.globalAlpha = a * (0.45 + 0.35 * d); g.beginPath(); g.ellipse(x, y, i % 2 ? 2.7 : 1.1, 1.6, t * 0.4, 0, TAU); g.stroke(); } g.globalAlpha = a; },
  kulHiclik(g, p, pal, clock, front) { rise(g, -4 * p.side, 14, front ? 5 : 9, 30, 44, clock, front ? '#d8d2de' : '#87818f', 1.7, -26 * p.side, 0.55); },
  ortulu(g, p, pal, clock, front) { if (!front) rise(g, 0, 14, 7, 32, 50, clock, '#ff6a72', 1.5); }, tacli(g, p, pal, clock, front) { rise(g, 0, 14, front ? 4 : 8, 36, 56, clock, front ? '#ff9a6a' : '#5a2a6a', 1.8); }
};
export function air(g, p, pal, clock, front) { AIR[pal.robe]?.(g, p, pal, clock, front); }
/* Uyanan kostüm: omuz kıvılcımı, ikinci kademede yükselen toz, üçüncüde ayakların çevresinde rün halkası. */
export function woken(g, tier, color, clock, front) {
  if (!tier) return; const a = g.globalAlpha;
  if (front) { g.fillStyle = color; for (const s of [-1, 1]) for (let i = 0; i < 1 + tier; i++) { const k = (clock * 1.4 + hash(i + s + 5)) % 1; g.globalAlpha = a * (1 - k); dot(g, s * (12 + k * 6) + Math.sin(i * 3 + clock * 5) * 2, -25 - k * 14, 1.5 * (1 - k * 0.5)); } g.globalAlpha = a; if (tier > 1) rise(g, 0, 14, 3 + tier * 2, 34, 50, clock, color, 1.2); }
  else if (tier > 2) { g.strokeStyle = color; g.lineWidth = 1.4; g.globalAlpha = a * 0.75; for (let i = 0; i < 8; i++) { const t = clock * 0.8 + i * TAU / 8; g.beginPath(); g.ellipse(0, 15.6, 20, 7.6, 0, t, t + 0.48); g.stroke(); } g.globalAlpha = a; }
}

/* ==================== AYNA ==================== */
const SHARD = ['M0,-5 L3,-1 L1,5 L-3,2 Z', 'M-1,-4 L4,-2 L2,4 L-3,1 Z', 'M0,-6 L2,1 L-1,5 L-2,0 Z'];
/* Ayna'nın bedeninden kopan kırıklar ve dumanı. */
export function shatter(g, clock, front) {
  const a = g.globalAlpha; if (!front) for (let i = 0; i < 6; i++) { const k = (clock * 0.4 + hash(i)) % 1; g.globalAlpha = a * 0.24 * Math.sin(k * Math.PI); g.fillStyle = '#7c62c8'; dot(g, (hash(i + 2) - 0.5) * 30 + Math.sin(clock + i) * 3, 12 - k * 44, 5 + k * 6); }
  for (let i = 0; i < 9; i++) { const t = clock * 0.8 + i * TAU / 9, d = Math.sin(t); if (d > 0 !== front) continue; g.save(); g.translate(Math.cos(t) * (19 + i % 3 * 3), -14 + (i % 4 - 1.5) * 11 + d * 4); g.rotate(t * 1.4); g.scale(0.55 + i % 3 * 0.16, 0.55 + i % 3 * 0.16); g.globalAlpha = a * 0.9; ink(g, SHARD[i % 3], i % 2 ? '#e9dcff' : '#a98cf0', EDGE, 1); g.restore(); } g.globalAlpha = a;
}
