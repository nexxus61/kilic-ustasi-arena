/* ============================================================================
 * snares.js — Tuzakların çizimi: yerdeki izi, uyarısı ve yanışı. Uyarı kehribar rengidir (rakibin kızılından ayrılır) ve kuralların
 * yaktığı alanın kendisini boyar. Uyarı ve sınır her grafik seviyesinde aynıdır; trim ve light yalnızca süstür.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { TRAPS } from '../core/tuning.js';
import { trace } from './warnings.js';

const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
/* Zamana bağlı ama rastgele olmayan titreşim: aynı an hep aynı çizilir. */
const wave = (i, t, k = 1) => Math.sin(i * 12.9898 + t * k * 6.1) * 0.5 + Math.sin(i * 4.1414 - t * k * 9.7) * 0.5;

/* Dikenlerin yeri: ortada bir, çevrede iki halka. */
const SPIKES = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * TAU) * 0.4, Math.sin(i / 6 * TAU) * 0.4]), ...Array.from({ length: 11 }, (_, i) => [Math.cos(i / 11 * TAU + 0.2) * 0.78, Math.sin(i / 11 * TAU + 0.2) * 0.78])];
const CRACKS = [[0.1, 0.82], [1.3, 0.7], [2.2, 0.9], [3.4, 0.74], [4.3, 0.86], [5.4, 0.78]];

/* up: 0 uykuda … 1 yakıyor */
const PAINT = {
  diken(g, tr, up, p) {
    const { x, y, r } = tr.area;
    disc(g, x, y, r); g.fillStyle = 'rgba(14,10,18,0.55)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(150,138,150,0.5)'; g.stroke();
    if (p.trim) { disc(g, x, y, r - 7); g.lineWidth = 1.2; g.strokeStyle = 'rgba(150,138,150,0.25)'; g.stroke(); }
    const high = up < 1 ? 4 + 9 * up : 26; // uyarıda uçları görünür, yakınca fırlar
    for (const [a, b] of SPIKES) { const px = x + a * r, py = y + b * r; g.fillStyle = '#0a070d'; g.beginPath(); g.ellipse(px, py, 5.5, 3.4, 0, 0, TAU); g.fill(); if (up > 0) { g.beginPath(); g.moveTo(px - 4.6, py + 1); g.lineTo(px, py - high); g.lineTo(px + 4.6, py + 1); g.closePath(); g.fillStyle = '#d9d3dd'; g.fill(); g.lineWidth = 1.4; g.strokeStyle = '#141017'; g.stroke(); } }
  },
  buz(g, tr, up, p, t) {
    const { x, y, r } = tr.area;
    disc(g, x, y, r); g.fillStyle = 'rgba(120,190,230,0.24)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = 'rgba(190,232,255,0.7)'; g.stroke();
    g.lineWidth = 1.6; g.strokeStyle = 'rgba(215,242,255,0.5)'; g.beginPath();
    for (const [a, k] of CRACKS) { g.moveTo(x + Math.cos(a) * r * 0.1, y + Math.sin(a) * r * 0.1); g.lineTo(x + Math.cos(a + 0.16) * r * k * 0.55, y + Math.sin(a + 0.16) * r * k * 0.55); g.lineTo(x + Math.cos(a - 0.05) * r * k, y + Math.sin(a - 0.05) * r * k); }
    g.stroke();
    if (p.trim) { g.fillStyle = 'rgba(240,252,255,0.75)'; for (let i = 0; i < 5; i++) { const s = 1 + wave(i, t, 0.12) * 1.6; if (s > 0.4) { const a = i * 2.4, d = r * (0.3 + i * 0.13); g.fillRect(x + Math.cos(a) * d - s, y + Math.sin(a) * d - s, s * 2, s * 2); } } }
  },
  yildirim(g, tr, up, p, t) {
    const { x, y } = tr.area, r = TRAPS.yildirim.plate, ready = tr.state !== 'idle' ? 1 : Math.min(1, tr.t / (tr.wait || 1));
    disc(g, x, y, r + 5); g.fillStyle = 'rgba(12,9,17,0.6)'; g.fill();
    disc(g, x, y, r); g.fillStyle = up ? '#6a5a2a' : '#39343f'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#6d6676'; g.stroke();
    g.beginPath(); g.arc(x, y, r - 5, -Math.PI / 2, -Math.PI / 2 + TAU * ready); g.lineWidth = 3; g.strokeStyle = ready < 1 ? 'rgba(255,228,120,0.4)' : 'rgba(255,228,120,0.95)'; g.stroke(); // dolunca basılabilir
    g.beginPath(); g.moveTo(x + 5, y - 17); g.lineTo(x - 9, y + 3); g.lineTo(x - 1, y + 3); g.lineTo(x - 5, y + 17); g.lineTo(x + 9, y - 4); g.lineTo(x + 1, y - 4); g.closePath(); g.fillStyle = ready < 1 ? '#8b8160' : '#ffe478'; g.fill();
    if (up < 1) return;
    if (p.light) g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < (p.trim ? 9 : 5); i++) { const a = i / (p.trim ? 9 : 5) * TAU + wave(i, t, 3) * 0.4; g.beginPath(); g.moveTo(x, y); for (let k = 1; k <= 4; k++) g.lineTo(x + Math.cos(a + wave(i + k, t, 5) * 0.3) * tr.area.r * k / 4, y + Math.sin(a + wave(i + k, t, 5) * 0.3) * tr.area.r * k / 4); g.lineWidth = 3; g.strokeStyle = '#fff3b0'; g.stroke(); }
    g.globalCompositeOperation = 'source-over';
  },
  ates(g, tr, up, p, t) {
    const s = tr.area, nx = -Math.sin(s.a), ny = Math.cos(s.a), len = TRAPS.ates.len, at = (d, k) => [s.x + Math.cos(s.a) * d + nx * k, s.y + Math.sin(s.a) * d + ny * k];
    trace(g, s); g.fillStyle = 'rgba(16,8,8,0.36)'; g.fill();
    if (p.trim) { g.lineWidth = 2; g.strokeStyle = 'rgba(90,60,48,0.55)'; g.beginPath(); for (let d = 40; d < len; d += 42) { g.moveTo(...at(d, -s.half * 0.7)); g.lineTo(...at(d + 8, s.half * 0.7)); } g.stroke(); }
    g.beginPath(); g.moveTo(...at(0, -s.half - 6)); g.lineTo(...at(20, -s.half + 6)); g.lineTo(...at(20, s.half - 6)); g.lineTo(...at(0, s.half + 6)); g.closePath(); g.fillStyle = '#2a2027'; g.fill(); g.lineWidth = 3; g.strokeStyle = up ? '#ff9d3c' : '#7a5a4a'; g.stroke(); // ağız: ateş nereden gelir belli
    if (up < 1) return;
    if (p.light) g.globalCompositeOperation = 'lighter';
    const n = p.trim ? 13 : 8, fade = Math.min(1, tr.t / 0.12, (TRAPS.ates.live - tr.t) / 0.18 + 0.2);
    for (let i = 0; i < n; i++) { const d = len * (i + 0.7) / n, r = s.half * (0.72 + 0.22 * wave(i, t, 2.4)) * fade, [px, py] = at(d, wave(i + 7, t, 1.7) * s.half * 0.35); disc(g, px, py, r); g.fillStyle = i % 3 === 0 ? 'rgba(255,214,120,0.5)' : i % 3 === 1 ? 'rgba(255,140,50,0.5)' : 'rgba(230,70,30,0.5)'; g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }
};
export function drawTraps(g, w, p, clock) {
  for (const tr of w.traps) {
    const c = TRAPS[tr.kind], s = tr.area, k = tr.state === 'warn' ? Math.min(1, tr.t / c.warn) : 0;
    PAINT[tr.kind](g, tr, tr.state === 'live' ? 1 : k * 0.99, p, clock);
    if (tr.state === 'warn') {
      const late = k > 0.6; // son anda kenar beyazlar: rakip uyarılarıyla aynı dil
      trace(g, s, 1, 3); g.fillStyle = 'rgba(12,6,0,0.22)'; g.fill();
      trace(g, s, 0.06 + 0.94 * k); g.fillStyle = 'rgba(255,176,46,0.34)'; g.fill();
      trace(g, s); g.lineWidth = late ? 3.6 : 2.4; g.strokeStyle = late ? '#fff6e2' : 'rgba(255,196,92,0.9)'; g.stroke();
    } else if (tr.state === 'live') { trace(g, s); g.lineWidth = 3; g.strokeStyle = 'rgba(255,214,150,0.85)'; g.stroke(); }
  }
}
/* Bozuk Tutulma mühürleri (seals.js): kararan zemin, dolan kızıl, uyarı çizgileri ve dönen kırık taç halkası. Alan kuralların vurduğu
 * dairenin kendisidir; ortasındaki kara güneş ve alevler yalnızca süstür. */
export function drawSeals(g, w, clock = 0) {
  for (const s of w.seals) {
    const live = s.state === 'live', k = s.state === 'warn' ? Math.min(1, s.t / s.warn) : 1, late = k > 0.6, { x, y, r } = s, turn = clock * 0.7 + x;
    trace(g, s.shape, 1, 3); g.fillStyle = 'rgba(8,2,14,0.5)'; g.fill();
    trace(g, s.shape, 0.06 + 0.94 * k); g.fillStyle = live ? 'rgba(255,96,70,0.62)' : 'rgba(196,40,84,0.36)'; g.fill();
    g.lineWidth = 3; g.strokeStyle = `rgba(255,120,130,${0.28 + 0.3 * k})`; g.beginPath(); for (let i = -2; i <= 2; i++) { const d = i * r * 0.36, q = Math.sqrt(r * r - d * d) * 0.94, c = Math.SQRT1_2; g.moveTo(x + (d - q) * c, y + (d + q) * c); g.lineTo(x + (d + q) * c, y + (d - q) * c); } g.stroke(); // uyarı çizgileri
    g.lineWidth = 3; g.strokeStyle = 'rgba(214,150,255,0.8)'; g.beginPath(); for (let i = 0; i < 3; i++) { const a = turn + i * TAU / 3; g.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78); g.arc(x, y, r * 0.78, a, a + 1.6); } g.stroke();
    g.fillStyle = 'rgba(214,150,255,0.85)'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = -turn * 1.4 + i * TAU / 8, q = r * (0.4 + (i % 2 ? 0.12 : 0.24)); g.moveTo(x + Math.cos(a - 0.16) * r * 0.36, y + Math.sin(a - 0.16) * r * 0.36); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a + 0.16) * r * 0.36, y + Math.sin(a + 0.16) * r * 0.36); } g.fill();
    disc(g, x, y, r * 0.35); g.fillStyle = '#0a0410'; g.fill(); g.lineWidth = 2; g.strokeStyle = live ? '#ffffff' : '#ff8a96'; g.stroke();
    if (late || live) { g.fillStyle = live ? 'rgba(255,170,150,0.8)' : 'rgba(90,20,70,0.8)'; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + 0.3, px = x + Math.cos(a) * r * 0.62, py = y + Math.sin(a) * r * 0.62, up = (live ? 46 : 22 * (k - 0.4)) * (1 + 0.35 * wave(i, clock, 1.6)); g.moveTo(px - 6, py); g.quadraticCurveTo(px - 5, py - up * 0.5, px + 2 * wave(i + 3, clock), py - up); g.quadraticCurveTo(px + 6, py - up * 0.4, px + 6, py); } g.fill(); }
    trace(g, s.shape); g.lineWidth = late ? 3.6 : 2.4; g.strokeStyle = late ? '#fff1ea' : 'rgba(255,120,130,0.9)'; g.stroke();
  }
}
/* Portre ve Motor Odası için tek tuzağın resmi. */
export const drawTrap = (g, kind, area, up, p, clock) => PAINT[kind](g, { kind, area, state: up ? 'warn' : 'idle', t: up < 1 ? 9 : 0.4, wait: 1 }, up, p, clock);
