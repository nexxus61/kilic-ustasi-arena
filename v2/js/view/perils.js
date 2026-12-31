/* ============================================================================
 * perils.js — Çağ tehlikelerinin çizimi: uyarısı ve olayı. Uyarının dili tuzaklarınkidir (snares.js): koyu alt, dolan kehribar, son anda beyazlayan kenar.
 * Boyanan alan kuralların vurduğu alanın kendisidir ve her grafik seviyesinde aynıdır; zincir, cam, kılıç ve ışın yalnızca süstür.
 * ==========================================================================*/
import { ARENA } from '../core/tuning.js';
import { TAU } from '../core/geometry.js';
import { trace } from './warnings.js';

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
const wave = (i, t, k = 1) => Math.sin(i * 12.9898 + t * k * 6.1) * 0.5 + Math.sin(i * 4.1414 - t * k * 9.7) * 0.5;
/* Uyarı: k 0 → 1 dolar. grow: içten dışa dolan şekil mi, yoksa yalnızca koyulaşan mı */
function warn(g, s, k) {
  const late = k > 0.6;
  trace(g, s, 1, 3); g.fillStyle = 'rgba(12,6,0,0.24)'; g.fill();
  trace(g, s, 0.06 + 0.94 * k); g.fillStyle = 'rgba(255,176,46,0.32)'; g.fill();
  trace(g, s); g.lineWidth = late ? 3.6 : 2.4; g.strokeStyle = late ? '#fff6e2' : 'rgba(255,196,92,0.9)'; g.stroke();
}
const edge = (g, s, color, w = 3) => { trace(g, s); g.lineWidth = w; g.strokeStyle = color; g.stroke(); };
/* Yön okları: rüzgâr, ışın ve çekim nereye götürüyor. */
function arrows(g, x, y, a, n, gap, color, t) { g.fillStyle = color; for (let i = 0; i < n; i++) { const d = (i + (t * 1.4) % 1) * gap, c = Math.cos(a), s = Math.sin(a), px = x + c * d, py = y + s * d; g.beginPath(); g.moveTo(px + c * 15, py + s * 15); g.lineTo(px - s * 12, py + c * 12); g.lineTo(px + c * 4, py + s * 4); g.lineTo(px + s * 12, py - c * 12); g.closePath(); g.fill(); } }
function frost(g, x, y, r) { circle(g, x, y, r); g.fillStyle = 'rgba(130,200,238,0.26)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = 'rgba(200,236,255,0.75)'; g.stroke(); g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; g.moveTo(x + Math.cos(a) * r * 0.12, y + Math.sin(a) * r * 0.12); g.lineTo(x + Math.cos(a + 0.2) * r * 0.5, y + Math.sin(a + 0.2) * r * 0.5); g.lineTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86); } g.stroke(); }

/* k: durumunun payı (0–1) • up: uyarı bitti mi • t: saat */
const GROUND = {
  zincir(g, z, k, up) { const s = z.shapes[0]; if (!up) { warn(g, s, k); circle(g, s.x, s.y, s.r * (0.3 + 0.6 * k)); g.fillStyle = `rgba(0,0,0,${0.18 + 0.3 * k})`; g.fill(); return; } edge(g, s, `rgba(255,214,150,${0.85 * (1 - k)})`); },
  sirca(g, z, k, up, t) {
    for (const s of z.shapes) { const hex = r => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(s.x + Math.cos(i * TAU / 6) * r, s.y + Math.sin(i * TAU / 6) * r); g.closePath(); }; if (!up) { warn(g, s, k); hex(s.r * 0.86); g.fillStyle = `rgba(190,240,255,${0.1 + 0.26 * k * (0.7 + 0.3 * Math.sin(t * 14))})`; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(224,250,255,0.75)'; g.stroke(); if (k > 0.5) { g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4; g.moveTo(s.x, s.y); g.lineTo(s.x + Math.cos(a) * s.r * k * 0.8, s.y + Math.sin(a) * s.r * k * 0.8); } g.stroke(); } } else edge(g, s, `rgba(224,250,255,${0.9 * (1 - k)})`); }
  },
  lav(g, z, k, up, t, p) {
    const s = z.shapes[0]; if (!up) { warn(g, s, k); g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x2, s.y2); g.lineWidth = 3 + 7 * k; g.strokeStyle = `rgba(255,${90 + 90 * k | 0},40,${0.4 + 0.5 * k})`; g.stroke(); return; }
    const fade = Math.min(1, (1 - k) * 3); g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x2, s.y2); g.lineWidth = s.half * 2 * fade; g.strokeStyle = 'rgba(255,92,30,0.72)'; g.stroke(); g.lineWidth = s.half * 1.1 * fade; g.strokeStyle = 'rgba(255,190,80,0.85)'; g.stroke(); g.lineWidth = s.half * 0.4 * fade; g.strokeStyle = '#fff2c0'; g.stroke(); edge(g, s, 'rgba(255,214,150,0.85)');
    if (p.trim) { const n = 18, dx = s.x2 - s.x, dy = s.y2 - s.y; g.fillStyle = 'rgba(255,150,50,0.8)'; g.beginPath(); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = s.x + dx * u, y = s.y + dy * u, h = (30 + 26 * wave(i, t, 1.4)) * fade; g.moveTo(x - 9, y); g.lineTo(x + 4 * wave(i + 3, t), y - h); g.lineTo(x + 9, y); } g.fill(); }
  },
  firtina(g, z, k, up, t) { const s = z.shapes[0], live = up ? 1 : k, dir = Math.cos(z.a); if (!up) warn(g, s, k); else frost(g, s.x, s.y, s.r); if (!up) for (let i = 0; i < 5; i++) arrows(g, dir > 0 ? 60 : ARENA.w - 60, 130 + i * 185, z.a, 5, 150, `rgba(214,238,255,${0.24 + 0.34 * live})`, t); },
  nabiz(g, z, k, up, t) {
    const s = z.shapes[0]; if (!up) { const late = k > 0.6; circle(g, s.x, s.y, 26 + 34 * k); g.fillStyle = `rgba(255,170,60,${0.16 + 0.3 * k})`; g.fill(); g.lineWidth = late ? 3.6 : 2.4; g.strokeStyle = late ? '#fff6e2' : 'rgba(255,196,92,0.9)'; g.stroke(); g.setLineDash([14, 12]); g.lineWidth = 2; g.strokeStyle = `rgba(255,206,120,${0.2 + 0.4 * k})`; for (const r of [150, 300, 450]) { circle(g, s.x, s.y, r); g.stroke(); } g.setLineDash([]); return; } // kesik halkalar darbenin yayılacağını önceden söyler
    circle(g, s.x, s.y, s.rad); g.lineWidth = s.band + 8; g.strokeStyle = 'rgba(12,6,0,0.3)'; g.stroke(); g.lineWidth = s.band; g.strokeStyle = 'rgba(255,120,60,0.62)'; g.stroke(); g.lineWidth = s.band * 0.4; g.strokeStyle = '#ffe2a0'; g.stroke();
  },
  catlak(g, z, k, up, t) { const f = z.shapes[0]; if (!up) { warn(g, f, k); g.beginPath(); for (const l of f.lanes) { g.moveTo(l.x, l.y); g.lineTo(l.x + (l.x2 - l.x) * k, l.y + (l.y2 - l.y) * k); } g.lineWidth = 3 + 3 * k; g.strokeStyle = 'rgba(206,176,255,0.85)'; g.stroke(); return; } const fade = 1 - k; trace(g, f); g.fillStyle = `rgba(190,150,255,${0.6 * fade})`; g.fill(); g.lineWidth = 3; g.strokeStyle = `rgba(244,236,255,${0.9 * fade})`; g.stroke(); },
  girdap(g, z, k, up, t) { const s = z.shapes[0]; if (!up) warn(g, s, k); else { circle(g, s.x, s.y, s.r); g.fillStyle = 'rgba(150,130,74,0.3)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,232,160,0.85)'; g.stroke(); } g.lineWidth = 3; g.strokeStyle = `rgba(255,236,176,${up ? 0.6 : 0.2 + 0.4 * k})`; g.beginPath(); for (let i = 0; i < 4; i++) { const a = -t * 1.1 + i * TAU / 4; for (let j = 0; j <= 8; j++) { const r = s.r * (0.12 + j * 0.1), b = a + j * 0.3; j ? g.lineTo(s.x + Math.cos(b) * r, s.y + Math.sin(b) * r) : g.moveTo(s.x + Math.cos(b) * r, s.y + Math.sin(b) * r); } } g.stroke(); },
  isin(g, z, k, up, t) { const s = z.shapes[0]; if (!up) warn(g, s, k); else { const f = Math.min(1, (1 - k) * 6), h = s.half * f; g.fillStyle = 'rgba(214,40,66,0.36)'; g.fillRect(s.x - h, s.y, h * 2, s.y2 - s.y); g.fillStyle = 'rgba(255,150,160,0.5)'; g.fillRect(s.x - h * 0.4, s.y, h * 0.8, s.y2 - s.y); edge(g, s, 'rgba(255,206,206,0.9)'); } for (let i = 0; i < 5; i++) arrows(g, s.x + Math.cos(z.a) * (s.half + 6), 110 + i * 195, z.a, 2, 34, `rgba(255,196,170,${up ? 0.5 : 0.25 + 0.4 * k})`, t); },
  cekim(g, z, k, up, t) { const s = z.shapes[0]; warn(g, s, up ? k : k * 0.3); circle(g, s.x, s.y, s.r * (up ? 0.34 + 0.12 * Math.sin(t * 9) : 0.3 * k)); g.fillStyle = '#04040c'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = 'rgba(176,186,255,0.9)'; g.stroke(); g.strokeStyle = `rgba(190,200,255,${up ? 0.5 : 0.3 * k})`; g.lineWidth = 2; for (let i = 0; i < 3; i++) { circle(g, s.x, s.y, s.r * (1 + (1 - (t * 0.9 + i / 3) % 1) * 1.6)); g.stroke(); } },
  kiliclar(g, z, k, up) { for (const s of z.shapes) if (!up) warn(g, s, k); else if (k < 0.2) edge(g, s, `rgba(255,214,150,${0.9 - k * 4.4})`); else { circle(g, s.x, s.y, 17); g.fillStyle = `rgba(0,0,0,${0.4 * (1 - k)})`; g.fill(); } }
};
/* Savaşçıların önünden düşenler. */
const SKY = {
  zincir(g, z, k, up) {
    const s = z.shapes[0], fall = up ? 1 : Math.max(0, (k - 0.72) / 0.28) ** 2; if (!fall) return; const y = s.y - (1 - fall) * 460, a = up ? Math.min(1, (1 - k) * 2.4) : 1; g.globalAlpha = a;
    g.strokeStyle = '#2a1a12'; g.lineWidth = 9; g.beginPath(); g.moveTo(s.x, y - 520); g.lineTo(s.x, y - 58); g.stroke(); g.setLineDash([10, 7]); g.strokeStyle = '#a06a44'; g.lineWidth = 6; g.stroke(); g.setLineDash([]);
    g.fillStyle = 'rgba(20,12,8,0.55)'; g.fillRect(s.x - 44, y - 58, 88, 62); g.strokeStyle = '#8a5a3a'; g.lineWidth = 6; g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(s.x + i * 20, y - 58); g.lineTo(s.x + i * 22, y + 4); } g.moveTo(s.x - 48, y - 58); g.lineTo(s.x + 48, y - 58); g.moveTo(s.x - 50, y + 4); g.lineTo(s.x + 50, y + 4); g.stroke(); g.globalAlpha = 1;
  },
  sirca(g, z, k, up) { if (!up) return; g.fillStyle = `rgba(214,246,255,${0.95 * (1 - k)})`; g.beginPath(); for (const s of z.shapes) for (let i = 0; i < 9; i++) { const a = i * TAU / 9, d = s.r * (0.2 + 0.7 * k) * (i % 2 ? 1 : 0.6), x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d * 0.7, h = (54 - 14 * (i % 3)) * Math.sin(Math.min(1, k * 1.6 + 0.2) * Math.PI); g.moveTo(x - 6, y); g.lineTo(x + Math.cos(a) * 12, y - h); g.lineTo(x + 6, y + 2); } g.fill(); },
  firtina(g, z, k, up, t, p) { if (!up) return; const dir = Math.cos(z.a), n = p.trim ? 26 : 12, a = Math.min(1, k * 6, (1 - k) * 6); g.strokeStyle = `rgba(236,248,255,${0.5 * a})`; g.lineWidth = 2.2; g.beginPath(); for (let i = 0; i < n; i++) { const sp = 620 + (i * 97) % 380, x = ((i * 211 + t * sp) % (ARENA.w + 200)), px = dir > 0 ? x - 100 : ARENA.w + 100 - x, y = (i * 137) % ARENA.h + 8 * Math.sin(t * 3 + i); g.moveTo(px, y); g.lineTo(px - dir * (50 + i % 4 * 18), y - 4); } g.stroke(); },
  kiliclar(g, z, k, up) {
    const fall = up ? 1 : Math.max(0, (k - 0.75) / 0.25) ** 2; if (!fall) return; g.globalAlpha = up ? Math.min(1, (1 - k) * 1.8) : 0.9;
    for (const s of z.shapes) { const y = s.y - (1 - fall) * 420; g.fillStyle = '#20222a'; g.beginPath(); g.moveTo(s.x - 8, y - 62); g.lineTo(s.x + 8, y - 62); g.lineTo(s.x + 5, y - 6); g.lineTo(s.x, y + 6); g.lineTo(s.x - 5, y - 6); g.closePath(); g.fill(); g.strokeStyle = 'rgba(238,206,124,0.8)'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#8a7448'; g.fillRect(s.x - 19, y - 67, 38, 6); g.fillRect(s.x - 3.5, y - 94, 7, 28); circle(g, s.x, y - 96, 5.5); g.fill(); }
    g.globalAlpha = 1;
  }
};
const share = z => Math.min(1, z.t / (z.state === 'warn' ? z.warn : z.live));
export function drawPeril(g, w, p, clock) { const z = w.hazard?.z; if (!z) return; g.save(); g.beginPath(); g.rect(0, 0, ARENA.w, ARENA.h); g.clip(); GROUND[z.id](g, z, share(z), z.state === 'live', clock, p); g.restore(); } // duvarın ardına taşmaz
export function drawPerilSky(g, w, p, clock) { const z = w.hazard?.z; if (z) SKY[z.id]?.(g, z, share(z), z.state === 'live', clock, p); }
/* Sonsuz Çember'in güç küreleri: yerde bekler, sönmeden önce titrer. */
export function drawOrbs(g, w, clock) {
  for (const o of w.orbs) { const left = 9 - o.t; if (left < 2.4 && Math.floor(clock * 9) % 2) continue; const y = o.y - 9 - 4 * Math.sin(clock * 4 + o.x); g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(o.x, o.y + 8, 13, 5, 0, 0, TAU); g.fill(); circle(g, o.x, y, 19); g.fillStyle = 'rgba(150,120,255,0.22)'; g.fill(); circle(g, o.x, y, 11); g.fillStyle = '#7a5cff'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = '#e6dcff'; g.stroke(); circle(g, o.x - 3, y - 3.5, 3.4); g.fillStyle = '#ffffff'; g.fill(); }
}
