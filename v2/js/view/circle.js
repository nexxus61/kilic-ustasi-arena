/* ============================================================================
 * circle.js — Sonsuz Çember'in dönen mührü: savaşta zeminin hemen üstünde, sayfada ise Mühür Taşı'nın ardında döner. Dalga ilerledikçe halka
 * sayısı, hızı ve uçuşan kıvılcımlar artar. Zeminin kendisi gibi soluktur: uyarıların kırmızısı hep üstte okunur. Kuralı bilmez, sayıları çağıran verir.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { ARENA } from '../core/tuning.js';
import { pathOf } from './kit.js';

const seed = i => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };
const ring = r => `M${r},0 A${r},${r} 0 1 1 ${-r},0 A${r},${r} 0 1 1 ${r},0`, at = (r, a) => `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
const around = (n, draw) => Array.from({ length: n }, (_, i) => draw(i * TAU / n, i)).join(' ');
/* Halkalar birim çemberin yüzde ölçeğindedir (yarıçap 100). hiz: saniyedeki dönüşü; eksi ters yöndür • from: kaçıncı kademeden sonra belirir (0–1) */
const RINGS = Object.freeze([
  { from: 0, hiz: 0.05, w: 1.1, d: `${ring(84)} ${around(60, (a, i) => `M${at(84, a)} L${at(i % 5 ? 80.5 : 77, a)}`)}` },
  { from: 0, hiz: -0.085, w: 1, d: `${ring(58)} ${around(3, a => `M${at(58, a)} L${at(58, a + TAU / 3)}`)} ${around(3, a => `M${at(58, a + 1.047)} L${at(58, a + 1.047 + TAU / 3)}`)}` },
  { from: 0.12, hiz: 0.13, w: 1.2, d: around(8, (a, i) => `M${at(70, a - 0.1)} L${at(66, a)} L${at(70, a + 0.1)} ${i % 2 ? `M${at(74, a)} L${at(66, a)}` : `M${at(73.5, a - 0.07)} L${at(73.5, a + 0.07)}`}`) },
  { from: 0.3, hiz: -0.2, w: 1, d: `${ring(38)} ${around(12, a => `M${at(38, a)} L${at(42, a + 0.09)} L${at(46, a)} L${at(42, a - 0.09)} L${at(38, a)}`)}` },
  { from: 0.55, hiz: 0.28, w: 1.1, d: `${ring(26)} ${around(4, a => `M${at(26, a)} L${at(11, a + 0.6)} L${at(26, a + TAU / 4)}`)}` },
  { from: 0.8, hiz: -0.04, w: 1.4, d: around(5, a => `M${at(92, a)} A92,92 0 0 1 ${at(92, a + 0.9)} M${at(96, a + 0.2)} A96,96 0 0 1 ${at(96, a + 0.7)}`) }
].map(Object.freeze));
/* Kademe: 100. dalgaya kadar yükselir, sonra tam güçte kalır. */
export const risen = wave => Math.min(1, Math.max(0, wave - 1) / 99);

/* Dönen halkalar. r: mührün yarıçapı • k: kademe (0–1) • glow: geçici parlama (0–1) • few: yalnızca iki halka (düşük kalite) */
function spin(g, x, y, r, k, t, color, alpha, few, glow = 0) {
  g.strokeStyle = color; const s = r / 100, pace = 1 + k * 1.2;
  for (let i = 0; i < RINGS.length; i++) {
    const o = RINGS[i], in_ = Math.min(1, (k - o.from) * 9 + (o.from ? 0 : 1)); if (in_ <= 0 || few && i > 1) continue;
    g.save(); g.translate(x, y); g.rotate(o.hiz * pace * t); g.scale(s, s); g.globalAlpha = Math.min(1, alpha * in_ * (1 + glow)); g.lineWidth = o.w * (1 + glow * 0.6); g.stroke(pathOf(o.d)); g.restore();
  }
}
/* On dalganın sayacı: geçilenler dolu, sıradaki nefes alır, sonuncusu Eşik'tir. */
function pips(g, x, y, r, done, t, color, alpha) {
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * TAU / 10, big = i === 9 ? 1.5 : 1, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, s = r * 0.034 * big, now = i === done;
    g.globalAlpha = alpha * (i < done ? 1 : now ? 0.65 + 0.35 * Math.sin(t * 3) : 0.4); g.beginPath(); g.moveTo(px, py - s * 1.4); g.lineTo(px + s, py); g.lineTo(px, py + s * 1.4); g.lineTo(px - s, py); g.closePath();
    if (i < done || now) { g.fillStyle = color; g.fill(); } else { g.strokeStyle = color; g.lineWidth = Math.max(1, r * 0.007); g.stroke(); }
  }
}
/* Merkeze doğru dönerek yükselen kıvılcımlar; yerleri saatten hesaplanır. */
function sparks(g, x, y, r, n, t, color, alpha) {
  g.fillStyle = color; g.globalAlpha = alpha; g.beginPath();
  for (let i = 0; i < n; i++) { const life = (seed(i) + t * (0.05 + seed(i + 40) * 0.07)) % 1, a = seed(i + 80) * TAU + life * 2.4, d = r * (1.02 - life * 0.62), s = r * 0.011 * (0.5 + seed(i + 120)) * Math.sin(life * Math.PI), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; g.moveTo(px, py - s * 2); g.lineTo(px + s, py); g.lineTo(px, py + s * 2); g.lineTo(px - s, py); }
  g.fill();
}

/* Savaşta: arenanın ortasındaki mühür. Dalga geçilince bir nefeslik parlar, Eşik Odası'nda iki kat belirgindir. */
export function drawCircle(g, w, profile, t, calm) {
  const room = w.plan.rooms[w.room], n = room.bolum, k = risen(n), x = ARENA.w / 2, y = ARENA.h / 2, r = Math.min(ARENA.w, ARENA.h) * 0.47, flare = w.phase === 'clear' ? Math.max(0, 1 - w.phaseT * 0.7) : w.phase === 'intro' ? 0.5 : 0, clock = calm ? t * 0.2 : t;
  const alpha = (0.1 + k * 0.1) * (room.boss ? 1.5 : 1), color = '#d9d0f2';
  spin(g, x, y, r, k, clock, color, alpha, !profile.trim, flare * 2.2); pips(g, x, y, r * 0.93, (n - 1) % 10, clock, color, Math.min(1, alpha * 2.2 + flare * 0.3));
  if (profile.trim) sparks(g, x, y, r * 1.06, Math.round((6 + k * 26) * profile.pMult), clock, '#efe8ff', 0.22 + k * 0.28); g.globalAlpha = 1;
}

/* ==================== SAYFADAKİ MÜHÜR ==================== */
const GEM = Object.freeze([['M0,-46 L24,-22 L0,-10 Z', 0.34], ['M0,-46 L-24,-22 L0,-10 Z', 0.62], ['M24,-22 L20,18 L0,-10 Z', 0.16], ['M-24,-22 L-20,18 L0,-10 Z', 0.4], ['M20,18 L0,46 L0,-10 Z', 0.02], ['M-20,18 L0,46 L0,-10 Z', 0.24]]), HULL = 'M0,-46 L24,-22 L20,18 L0,46 L-20,18 L-24,-22 Z';
/* Mühür Taşı. planted: dikiliyse altın özlü ve kaidesindedir; eldeyken soluk bir çerçevedir ve havada süzülür. */
function gem(g, x, y, s, planted, t, glow) {
  const bob = planted ? 0 : Math.sin(t * 1.3) * 5; g.save(); g.translate(x, y + bob * s); g.scale(s, s);
  if (planted) { const a = 0.5 + 0.16 * Math.sin(t * 2.2); g.globalAlpha = a; g.drawImage(glow, -96, -96, 192, 192); g.globalAlpha = 1; for (const [d, k] of GEM) { g.fillStyle = `rgb(${128 + k * 120 | 0},${104 + k * 130 | 0},${190 + k * 62 | 0})`; g.fill(pathOf(d)); } g.strokeStyle = '#fff4d4'; g.lineWidth = 1.4; g.stroke(pathOf('M0,-46 L0,-10 L24,-22 M0,-10 L-24,-22 M0,-10 L20,18 M0,-10 L-20,18 M0,-10 L0,46')); g.strokeStyle = '#ffd98a'; g.lineWidth = 2.6; g.stroke(pathOf(HULL)); }
  else { g.globalAlpha = 0.16 + 0.08 * Math.sin(t * 1.7); g.fillStyle = '#cbbcff'; g.fill(pathOf(HULL)); g.globalAlpha = 0.75; g.strokeStyle = '#bcaef0'; g.lineWidth = 1.8; g.setLineDash([7, 5]); g.stroke(pathOf(HULL)); g.setLineDash([]); g.lineWidth = 1; g.globalAlpha = 0.4; g.stroke(pathOf('M0,-46 L0,-10 L24,-22 M0,-10 L-24,-22 M0,-10 L20,18 M0,-10 L-20,18 M0,-10 L0,46')); }
  g.restore(); g.globalAlpha = 1;
}
function soft(rgb) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), s = g.createRadialGradient(64, 64, 0, 64, 64, 64); s.addColorStop(0, `rgba(${rgb},0.95)`); s.addColorStop(0.35, `rgba(${rgb},0.32)`); s.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = s; g.fillRect(0, 0, 128, 128); return c; }
/* Sayfanın sahnesi. Duran zemin bir kez boyanır. draw(v): { dalga: sıradaki dalga, tas: taş dikili mi } */
export function createSeal(canvas) {
  const g = canvas.getContext('2d', { alpha: false }), glow = soft('255,214,140'), haze = soft('150,120,236'); let back = null, key = '';
  function backdrop(w, h, k) {
    const c = document.createElement('canvas'), b = c.getContext('2d'); c.width = w; c.height = h; const x = w / 2, y = h * 0.5, big = Math.max(w, h), v = b.createRadialGradient(x, y, 0, x, y, big * 0.68); v.addColorStop(0, '#2b2144'); v.addColorStop(0.5, '#150f24'); v.addColorStop(1, '#08060e'); b.fillStyle = v; b.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { b.fillStyle = `rgba(222,214,255,${(0.1 + seed(i + 5) * 0.45).toFixed(2)})`; const s = big * 0.0016 * (0.6 + seed(i + 51)); b.fillRect(seed(i + 11) * w, seed(i + 31) * h, s, s); }
    b.globalAlpha = 0.3 + k * 0.4; b.drawImage(haze, x - big * 0.5, y - big * 0.5, big, big); b.globalAlpha = 1; return c;
  }
  return {
    draw({ dalga, tas }, w, h, t, still) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } const k = risen(dalga), id = `${w}/${h}/${Math.round(k * 10)}`; if (id !== key) { back = backdrop(w, h, k); key = id; }
      const clock = still ? 2 : t, x = w / 2, y = h * 0.48, r = Math.min(h * 0.44, w * 0.46), s = r / 128; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(back, 0, 0);
      spin(g, x, y, r, 0.35 + k * 0.65, clock, tas ? '#f0cf8c' : '#bba9f4', 0.5 + k * 0.3, false); pips(g, x, y, r * 0.93, (dalga - 1) % 10, clock, tas ? '#ffdf9a' : '#d9ccff', 0.95); sparks(g, x, y, r * 1.08, Math.round(14 + k * 34), clock, tas ? '#ffe6b0' : '#d8caff', 0.75);
      const foot = y + 62 * s; g.fillStyle = '#0d0916'; g.beginPath(); g.ellipse(x, foot + 10 * s, 52 * s, 12 * s, 0, 0, TAU); g.fill(); g.fillStyle = '#3b3152'; g.beginPath(); g.moveTo(x - 40 * s, foot); g.lineTo(x - 46 * s, foot + 12 * s); g.ellipse(x, foot + 12 * s, 46 * s, 9 * s, 0, Math.PI, 0, true); g.lineTo(x + 40 * s, foot); g.closePath(); g.fill(); g.fillStyle = tas ? '#6d5a86' : '#4c4168'; g.beginPath(); g.ellipse(x, foot, 40 * s, 8 * s, 0, 0, TAU); g.fill(); g.strokeStyle = tas ? '#ffd98a' : '#8f7fc4'; g.lineWidth = 1.6 * s; g.stroke();
      gem(g, x, y + (tas ? 10 : -4) * s, s * 1.06, tas, clock, glow);
    }
  };
}
