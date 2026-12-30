/* ============================================================================
 * figures.js — Kahraman ve rakiplerin üstten görünüşü. Poz, kuralların durumundan ve süresinden hesaplanır; ayrı bir
 * animasyon saati yoktur, böylece gördüğün hareket ile vuruş anı hiç ayrılmaz. Yalnızca okur.
 * ==========================================================================*/
import { HERO, ROLES } from '../core/tuning.js';
import { TAU, clamp } from '../core/geometry.js';
import { WINDUP } from '../core/ulti.js';
import { stormTurn } from './surges.js';

const EDGE = '#141017';
const BIG = 1.22;  // gövde, çarpıştığı daireden biraz büyük çizilir: kıl payı kaçışlar oyuncudan yana görünür
let white = false; // darbe anında bütün gövde beyaz parlar
const ink = c => (white ? '#ffffff' : c);
const ease = k => 1 - (1 - clamp(k, 0, 1)) ** 3;
const mix = (a, b, k) => a + (b - a) * k;

function blob(g, x, y, rx, ry, fill, line = 2.4) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = ink(fill); g.fill(); if (line) { g.strokeStyle = EDGE; g.lineWidth = line; g.stroke(); } }
function poly(g, pts, fill, line = 2.4) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fillStyle = ink(fill); g.fill(); if (line) { g.strokeStyle = EDGE; g.lineWidth = line; g.lineJoin = 'round'; g.stroke(); } }
function shadow(g, x, y, r) { g.fillStyle = 'rgba(0,0,0,0.36)'; g.beginPath(); g.ellipse(x + 4, y + 7, r * 1.15, r * 0.9, 0, 0, TAU); g.fill(); }
function feet(g, walked, moving, size, color) { const s = moving ? Math.sin(walked * 0.085) * 9 : 0; blob(g, s, -size * 0.42, 7.5, 5, color, 2); blob(g, -s, size * 0.42, 7.5, 5, color, 2); }

/* ==================== KAHRAMAN ==================== */
/* Kılıcın baktığın yöne göre açısı ve elin gövdeden uzaklığı. */
const REST = 0.95;
function swordPose(h) {
  if (h.act === 'swing') {
    const cut = h.kit.swing[h.step], side = h.step === 1 ? -1 : 1, half = cut.arc / 2;
    if (cut.thrust) { const live = cut.windup + cut.active; return { a: 0, out: h.t < cut.windup ? mix(14, -4, ease(h.t / cut.windup)) : h.t < live ? mix(-4, 46, ease((h.t - cut.windup) / cut.active)) : mix(46, 15, ease((h.t - live) / cut.recover)) }; }
    const back = half + (h.step === 2 ? 0.7 : 0.35), end = half + 0.15;
    if (h.t < cut.windup) return { a: side * mix(half * 0.6, back, ease(h.t / cut.windup)), out: 13 };
    if (h.t < cut.windup + cut.active) return { a: side * mix(back, -end, (h.t - cut.windup) / cut.active), out: 21 };
    const k = ease((h.t - cut.windup - cut.active) / cut.recover);
    return { a: mix(-side * end, side > 0 ? -0.75 : REST, k * 0.8), out: mix(21, 15, k) };
  }
  if (h.act === 'spin') { const s = h.kit.spin; if (h.t < s.windup) return { a: mix(REST, 2.3, ease(h.t / s.windup)), out: 14 }; if (h.t < s.windup + s.active) return { a: 2.3 - TAU * 1.3 * (h.t - s.windup) / s.active, out: 24 }; return { a: mix(2.3 - TAU * 1.3, REST - TAU, ease((h.t - s.windup - s.active) / s.recover)), out: 16 }; }
  if (h.act === 'ulti') { const t = h.t - WINDUP, { id } = h.kit.ulti; if (t < 0) return { a: mix(REST, 2.9, ease(h.t / WINDUP)), out: mix(15, 5, ease(h.t / WINDUP)) }; return id === 'firtina' ? { a: stormTurn(t), out: 24 } : id === 'yargi' ? { a: 0, out: mix(44, 16, ease(t / 0.5)) } : { a: 0, out: 12 }; }
  if (h.act === 'dash') return { a: 2.5, out: 14 };
  return { a: h.chain > 0 && h.step !== 1 ? mix(REST, -0.75, h.chain / HERO.chainKeep) : REST, out: 15 };
}
export function drawHero(g, h, x, y, detail) {
  const moving = Math.hypot(h.vx, h.vy) > 30 || h.act === 'dash', pose = swordPose(h), face = h.act === 'swing' ? h.aim : h.face, lean = h.act === 'dash' ? 5 : h.act === 'swing' && h.t > h.kit.swing[h.step].windup ? 4 : 0, { look } = h.kit, metal = ARMOR[look.armor];
  shadow(g, x, y, h.r * BIG);
  white = h.flash > 0.08;
  g.save(); g.translate(x, y); g.rotate(face); g.scale(BIG, BIG);
  feet(g, h.walked, moving, 18, '#33262a');
  /* Pelerin hızla geriye uzar ve adımla dalgalanır. */
  const v = Math.min(1, Math.hypot(h.vx, h.vy) / HERO.speed), long = h.act === 'dash' ? 40 : 20 + v * 13, sway = Math.sin(h.walked * 0.085) * 5 * v;
  g.beginPath(); g.moveTo(3, -14); g.quadraticCurveTo(-long * 0.6, -17 + sway, -long, -9 + sway); g.quadraticCurveTo(-long * 0.86, sway * 1.4, -long - 2, 9 + sway); g.quadraticCurveTo(-long * 0.6, 17 + sway, 3, 14); g.closePath();
  g.fillStyle = ink('#b5121b'); g.fill(); g.strokeStyle = EDGE; g.lineWidth = 2.4; g.stroke();
  if (detail) { g.strokeStyle = ink('#7d0b13'); g.lineWidth = 2; g.beginPath(); g.moveTo(-4, -6); g.lineTo(-long * 0.8, -4 + sway); g.moveTo(-4, 6); g.lineTo(-long * 0.8, 5 + sway); g.stroke(); }
  blob(g, lean, 0, 11, 16, '#54627d');
  /* Kılıç ve onu tutan kol */
  const hx = lean + Math.cos(pose.a) * pose.out, hy = Math.sin(pose.a) * pose.out;
  arm(g, lean, Math.sin(pose.a) >= 0 ? 12 : -12, hx, hy, '#54627d');
  g.save(); g.translate(hx, hy); g.rotate(pose.a * (h.act === 'free' ? 0.55 : 1)); sword(g, look, detail); g.restore();
  blob(g, hx, hy, 5, 5, '#d9a27c', 2);
  blob(g, lean, -14, 6.5 + look.armor * 0.7, 6.5 + look.armor * 0.7, metal); blob(g, lean, 14, 6.5 + look.armor * 0.7, 6.5 + look.armor * 0.7, metal);
  blob(g, lean + 2, 0, 10, 10, '#3a2822');
  g.beginPath(); g.arc(lean + 2, 0, 9, -0.95, 0.95); g.strokeStyle = ink('#e8b48e'); g.lineWidth = 4; g.stroke();
  g.beginPath(); g.arc(lean + 2, 0, 7.6, 1.1, TAU - 1.1); g.strokeStyle = ink('#f5c451'); g.lineWidth = 2.6; g.stroke();
  g.restore(); white = false;
}
function arm(g, x1, y1, x2, y2, color) { g.lineCap = 'round'; g.strokeStyle = EDGE; g.lineWidth = 10; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = ink(color); g.lineWidth = 6; g.stroke(); g.lineCap = 'butt'; }
/* Demirci'de değişen her şey kılıçta görünür: çelik rengi, boy ve en. */
const STEEL = [['#eef3fa', '#9fb0c8'], ['#cfeaff', '#6fb0e0'], ['#ffe9a8', '#d59a2c'], ['#ffc2a3', '#e0603a'], ['#e6c8ff', '#9a5fe0']], ARMOR = ['#c3cddd', '#e3c17a', '#8fd0f2'];
function sword(g, look, detail) {
  const [blade, line] = STEEL[Math.min(STEEL.length - 1, look.tier)], n = look.long ? 1.17 : 1, m = look.wide ? 1.5 : 1;
  poly(g, [8, -4.6 * m, 56 * n, -3.4 * m, 67 * n, 0, 56 * n, 3.4 * m, 8, 4.6 * m], blade);
  if (detail || look.tier) { g.strokeStyle = ink(line); g.lineWidth = 1.8; g.beginPath(); g.moveTo(10, 0); g.lineTo(59 * n, 0); g.stroke(); }
  poly(g, [4, -10, 9, -10, 9, 10, 4, 10], '#f5c451', 2);
  poly(g, [-9, -2.6, 4, -2.6, 4, 2.6, -9, 2.6], '#7a4b2a', 1.6);
}
/* Savuruşun izi: kılıcın geçtiği açıların hilali. Kurallardaki menzille aynı uzunluktadır. */
export function drawSlash(g, h, x, y) {
  let from, to, reach, fade, color;
  if (h.act === 'swing') {
    const cut = h.kit.swing[h.step], side = h.step === 1 ? -1 : 1, live = cut.windup + cut.active, half = cut.arc / 2;
    if (h.t < cut.windup || h.t > live + 0.12) return;
    if (cut.thrust) { drawThrust(g, h, x, y, cut, Math.min(1, (h.t - cut.windup) / cut.active), h.t < live ? 1 : 1 - (h.t - live) / 0.12); return; }
    from = h.aim + side * half; to = from - side * cut.arc * Math.min(1, (h.t - cut.windup) / cut.active); reach = cut.reach; fade = h.t < live ? 1 : 1 - (h.t - live) / 0.12; color = h.step === 2 ? '255,214,120' : '236,243,255';
  } else if (h.act === 'spin') {
    const s = h.kit.spin, k = (h.t - s.windup) / s.active;
    if (k < 0 || k > 1.6) return;
    from = h.face + 2.3 - TAU * 1.3 * Math.max(0, k - 0.75); to = h.face + 2.3 - TAU * 1.3 * Math.min(1, k); reach = s.reach; fade = k < 1 ? 1 : 1 - (k - 1) / 0.6; color = '150,220,255';
  } else return;
  for (const [thick, alpha] of [[46, 0.26], [26, 0.5], [9, 0.95]]) {
    g.fillStyle = `rgba(${color},${alpha * fade})`; g.beginPath();
    for (let i = 0; i <= 12; i++) { const a = mix(from, to, i / 12); g.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach); }
    for (let i = 12; i >= 0; i--) { const a = mix(from, to, i / 12), r = reach - thick * (i / 12) ** 1.4; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    g.fill();
  }
}
/* Saplama: hilal yerine menzilin ucuna kadar incelen düz bir iz. */
function drawThrust(g, h, x, y, cut, k, fade) {
  const c = Math.cos(h.aim), s = Math.sin(h.aim), far = cut.reach * k;
  for (const [wide, alpha] of [[26, 0.24], [14, 0.5], [5, 0.95]]) {
    g.fillStyle = `rgba(255,214,120,${alpha * fade})`; g.beginPath(); g.moveTo(x + c * 18, y + s * 18);
    g.lineTo(x + c * far * 0.6 - s * wide, y + s * far * 0.6 + c * wide); g.lineTo(x + c * far, y + s * far); g.lineTo(x + c * far * 0.6 + s * wide, y + s * far * 0.6 - c * wide); g.fill();
  }
}

/* ==================== RAKİPLER ==================== */
const strain = e => (e.state === 'windup' ? ease(e.t / Math.max(0.01, e.time)) : 0); // saldırıya gerilme
const BODY = {
  hamleci(g, e, detail) {
    const pull = strain(e) * 20, push = e.state === 'strike' ? 26 : e.state === 'recover' ? 18 * (1 - ease(e.t / e.time * 1.4)) : 0, at = push - pull;
    feet(g, e.walked, Math.hypot(e.vx, e.vy) > 25, 18, '#2e1d14');
    g.save(); g.translate(at, 0);
    poly(g, [-34, 9, 48, 9, 48, 13, -34, 13], '#8a5a33', 2); poly(g, [46, 4, 70, 11, 46, 18], '#dfe6ee', 2);
    g.restore();
    blob(g, 0, 0, 11.5, 16.5, '#b4562a');
    if (detail) { g.strokeStyle = ink('#7c3517'); g.lineWidth = 3; g.beginPath(); g.moveTo(-5, -13); g.lineTo(5, 13); g.stroke(); }
    arm(g, 0, 13, 8 + at * 0.6, 11, '#c9774a'); arm(g, 0, -12, 24 + at * 0.6, 8, '#c9774a');
    poly(g, [-2, -8, 6, -20, 3, -7], '#efe2c6', 2); poly(g, [-2, 8, 6, 20, 3, 7], '#efe2c6', 2);
    blob(g, 2, 0, 9.5, 9.5, '#6b3018');
    g.fillStyle = ink('#ffd9a0'); g.beginPath(); g.arc(8, -3, 1.9, 0, TAU); g.arc(8, 3, 1.9, 0, TAU); g.fill();
  },
  okcu(g, e, detail) {
    const pull = strain(e);
    feet(g, e.walked, Math.hypot(e.vx, e.vy) > 25, 15, '#1c2a1e');
    poly(g, [4, -12, -20, -9, -25, 0, -20, 9, 4, 12], '#2f6b45');
    if (detail) { poly(g, [-15, 3, -4, 9, -7, 14, -18, 8], '#7a5230', 1.8); }
    blob(g, 0, 0, 9.5, 14, '#3c8557');
    arm(g, 1, -11, 20, -1, '#3c8557'); arm(g, 1, 11, 14 - pull * 15, 1.5, '#3c8557');
    g.beginPath(); g.arc(4, 0, 23, -1.15, 1.15); g.strokeStyle = EDGE; g.lineWidth = 6.5; g.stroke(); g.strokeStyle = ink('#b98348'); g.lineWidth = 3.4; g.stroke();
    g.strokeStyle = ink('#f2ead8'); g.lineWidth = 1.3; g.beginPath(); g.moveTo(13.4, -21); g.lineTo(14 - pull * 15, 0); g.lineTo(13.4, 21); g.stroke();
    if (e.state === 'windup') arrow(g, 14 - pull * 15);
    poly(g, [10, -5, 11, 0, 10, 5, 0, 9.5, -13, 0, 0, -9.5], '#245238');
    g.fillStyle = ink('#d8ffcf'); g.beginPath(); g.arc(7.5, -2.6, 1.7, 0, TAU); g.arc(7.5, 2.6, 1.7, 0, TAU); g.fill();
  },
  kalkanli(g, e, detail) {
    const w = strain(e), hit = e.state === 'strike' ? 1 : e.state === 'recover' ? 1 - ease(e.t / e.time) : 0, low = e.state === 'strike' || e.state === 'recover';
    feet(g, e.walked, Math.hypot(e.vx, e.vy) > 18, 24, '#1a2130');
    const a = mix(1.35, 2.35, w) * (1 - hit) - 0.85 * hit; // topuz: geriye gerilir, öne iner
    g.save(); g.rotate(a); poly(g, [16, -3, 56, -3, 56, 3, 16, 3], '#6b4a30', 2); blob(g, 60, 0, 11, 11, '#8f9bb0'); if (detail) for (const [x, y] of [[60, -13], [60, 13], [73, 0]]) blob(g, x, y, 3, 3, '#dfe6ee', 1.6); g.restore();
    blob(g, 0, 0, 15, 21, '#34466b');
    blob(g, -1, -18, 8, 8, '#5b6f99'); blob(g, -1, 18, 8, 8, '#5b6f99');
    blob(g, 2, 0, 11, 11, '#7f8da8');
    g.fillStyle = ink('#10131c'); g.fillRect(6, -7, 4, 14); g.fillStyle = ink('#9fd4ff'); g.fillRect(7, -5, 2.4, 3); g.fillRect(7, 2, 2.4, 3);
    if (e.broken) return;
    /* Kalkan: önünü kapatır; vurduktan sonra yana düşer. */
    g.save(); g.rotate(low ? -1.45 : -w * 0.25); g.beginPath(); g.arc(-6, 0, 32, -1.02, 1.02); g.quadraticCurveTo(18, 0, -6 + Math.cos(-1.02) * 32, Math.sin(-1.02) * 32); g.closePath();
    g.fillStyle = ink('#4d7fc4'); g.fill(); g.strokeStyle = EDGE; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(-6, 0, 30.5, -0.92, 0.92); g.strokeStyle = ink('#dbe8ff'); g.lineWidth = 3; g.stroke(); blob(g, 23.5, 0, 4.4, 6, '#f5c451', 2); g.restore();
  },
  /* Zindan Bekçisi: geniş omuzlar, boynuzlu miğfer, iki elli balta. Öfkelenince gözleri ve zırhının dikişleri yanar. */
  bekci(g, e, detail) {
    const w = strain(e), kind = e.move?.kind, hit = e.state === 'strike' ? 1 : e.state === 'recover' ? 1 - ease(e.t / e.time) : 0, hot = e.rage ? '#ff5a36' : '#f5c451';
    feet(g, e.walked * 0.7, Math.hypot(e.vx, e.vy) > 18, 21, '#1c1519');
    poly(g, [4, -17, -14, -19, -21, -8, -17, 0, -21, 8, -14, 19, 4, 17], '#4a3550'); // kürk
    if (detail) { g.strokeStyle = ink('#6d5274'); g.lineWidth = 1.6; g.beginPath(); for (const y of [-11, -4, 4, 11]) { g.moveTo(-6, y); g.lineTo(-15, y * 1.15); } g.stroke(); }
    /* Balta: savururken yana, ötekilerde başın üstünden öne iner. */
    const side = kind === 'darbe', a = side ? mix(0.95, 2.3, w) * (1 - hit) - 1.05 * hit : mix(0.95, 0, Math.max(w, hit)), out = side ? 0 : hit * 9 - w * 13;
    g.save(); g.rotate(a); g.translate(out, 0);
    poly(g, [6, -1.8, 41, -1.8, 41, 1.8, 6, 1.8], '#6b4a30', 1.6);
    g.beginPath(); g.moveTo(30, -3); g.quadraticCurveTo(29, -13, 24, -16); g.quadraticCurveTo(39, -19, 46, -9); g.quadraticCurveTo(48, 0, 46, 9); g.quadraticCurveTo(39, 19, 24, 16); g.quadraticCurveTo(29, 13, 30, 3); g.closePath();
    g.fillStyle = ink('#b9c3d4'); g.fill(); g.strokeStyle = EDGE; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(36, -15); g.quadraticCurveTo(49, 0, 36, 15); g.strokeStyle = ink(e.rage ? '#ff8a5c' : '#f3f7fc'); g.lineWidth = 1.8; g.stroke();
    blob(g, 14, 0, 3.4, 3.4, '#c98f6a', 1.4); blob(g, 24, 0, 3.4, 3.4, '#c98f6a', 1.4);
    g.restore();
    blob(g, 0, 0, 12.5, 18, '#5d3f4d', 2);
    blob(g, -1, -15.5, 7.5, 7.5, '#8d93a6', 2); blob(g, -1, 15.5, 7.5, 7.5, '#8d93a6', 2);
    g.strokeStyle = ink(hot); g.lineWidth = 1.6; g.beginPath(); g.arc(-1, -15.5, 4.4, 0, TAU); g.moveTo(3.4, 15.5); g.arc(-1, 15.5, 4.4, 0, TAU); g.stroke();
    if (detail) { g.beginPath(); g.arc(-9, 12, 3, 0, TAU); g.strokeStyle = ink('#f5c451'); g.lineWidth = 1.3; g.stroke(); } // anahtar halkası
    poly(g, [2, -7, 6, -16, 13, -18, 8, -11, 7, -5], '#efe2c6', 1.8); poly(g, [2, 7, 6, 16, 13, 18, 8, 11, 7, 5], '#efe2c6', 1.8);
    blob(g, 2, 0, 9, 9, '#6f7486', 2);
    poly(g, [-6, -1.6, 9, -1.6, 9, 1.6, -6, 1.6], hot, 1);
    g.fillStyle = ink(e.rage ? '#ff4a2e' : '#ffd9a0'); g.beginPath(); g.arc(8.4, -3.6, 1.5, 0, TAU); g.arc(8.4, 3.6, 1.5, 0, TAU); g.fill();
  }
};
function arrow(g, x) { poly(g, [x, -1.2, x + 26, -1.2, x + 26, 1.2, x, 1.2], '#d7c49a', 1.2); poly(g, [x + 24, -4, x + 34, 0, x + 24, 4], '#f1f5fa', 1.4); }
export function drawArrow(g, m, x, y) {
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 3, y + 8, 15, 3, m.a, 0, TAU); g.fill();
  g.save(); g.translate(x, y); g.rotate(m.a); g.strokeStyle = 'rgba(255,240,210,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-52, 0); g.lineTo(-18, 0); g.stroke();
  poly(g, [-24, -5, -16, 0, -24, 5, -20, 0], '#e8553d', 1.2); arrow(g, -20); g.restore();
}
export function drawEnemy(g, e, x, y, detail, clock) {
  let alpha = 1, size = 1;
  if (e.state === 'spawn') { const k = e.t / e.time; if (k < 0.45) return; alpha = (k - 0.45) / 0.55; size = 1.35 - 0.35 * ease(alpha); }
  if (e.state === 'dead') { alpha = 1 - e.t / e.time; size = 1 - 0.25 * (e.t / e.time); }
  g.globalAlpha = alpha;
  shadow(g, x, y, e.r * BIG);
  /* Atlarken gölgesi yerde kalır, gövdesi yükselir. */
  if (e.move?.kind === 'atla') { if (e.state === 'windup') size *= 1 - 0.1 * strain(e); else if (e.state === 'strike') { const lift = Math.sin(Math.PI * Math.min(1, e.t / e.time)); y -= lift * 78; size *= 1 + lift * 0.28; } }
  white = e.flash > 0.03;
  g.save(); g.translate(x, y); g.rotate(e.face + (e.state === 'stagger' ? Math.sin(clock * 9) * 0.22 : e.state === 'dead' ? e.t * 3 * e.side : 0));
  const k = size * e.r / 18 * (e.role === 'kalkanli' ? 0.9 : 1) * BIG; g.scale(k, k);
  BODY[e.role](g, e, detail);
  g.restore(); white = false; g.globalAlpha = 1;
  if (e.state === 'stagger') stars(g, x, y - e.r * BIG - 8, e.r / 18, clock);
}
function stars(g, x, y, k, clock) {
  for (let i = 0; i < 3; i++) {
    const a = clock * 5 + i * TAU / 3, sx = x + Math.cos(a) * 17 * k, sy = y + Math.sin(a) * 6 * k;
    g.beginPath(); for (let j = 0; j < 8; j++) { const r = (j % 2 ? 2.4 : 6.5) * Math.sqrt(k), b = j * TAU / 8; g.lineTo(sx + Math.cos(b) * r, sy + Math.sin(b) * r); } g.closePath(); g.fillStyle = '#ffe45c'; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.4; g.stroke();
  }
}
/* Can ve denge: yalnızca darbe almış rakipte görünür. */
export function drawBars(g, e, x, y) {
  if (!e.shown || e.state === 'dead' || ROLES[e.role].boss) return; // bossun çubuğu ekranın üstündedir
  const w = 40, top = y - e.r * BIG - 24;
  g.fillStyle = 'rgba(8,5,10,0.85)'; g.fillRect(x - w / 2 - 1.5, top - 1.5, w + 3, 9.5);
  g.fillStyle = '#ff5747'; g.fillRect(x - w / 2, top, w * clamp(e.hp / e.hpMax, 0, 1), 4.5);
  g.fillStyle = '#ffe45c'; g.fillRect(x - w / 2, top + 5, w * (e.state === 'stagger' ? 0 : clamp(e.poise / e.poiseMax, 0, 1)), 1.8);
}
