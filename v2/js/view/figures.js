/* ============================================================================
 * figures.js — Kahraman ve rakiplerin üstten görünüşü. Poz, kuralların durumundan ve süresinden hesaplanır; ayrı bir
 * animasyon saati yoktur, böylece gördüğün hareket ile vuruş anı hiç ayrılmaz. Yalnızca okur.
 * ==========================================================================*/
import { HERO } from '../core/tuning.js';
import { TAU, clamp } from '../core/geometry.js';
import { parrying } from '../core/combat.js';
import { WINDUP } from '../core/ulti.js';
import { isComboFinisher } from '../core/forge.js';
import { stormTurn } from './surges.js';
import { FOE, ageOf, traceOf } from './styles.js';

const EDGE = '#141017';
const BIG = 1.22;  // gövde, çarpıştığı daireden biraz büyük çizilir: kıl payı kaçışlar oyuncudan yana görünür
let white = false, dusk = false; // white: darbe anında bütün gövde beyaz parlar • dusk: Yeminsiz'in kararmış renkleri
const DUSK = new Map(); // renk → karartılmışı; her renk bir kez hesaplanır
function duskOf(c) {
  let d = DUSK.get(c); if (d) return d;
  const v = parseInt(c.slice(1), 16), at = (s, to) => Math.round(((v >> s) & 255) * 0.62 + to * 0.38); d = c[0] === '#' && c.length === 7 ? `rgb(${at(16, 26)},${at(8, 34)},${at(0, 52)})` : c;
  DUSK.set(c, d); return d;
}
const ink = c => (white ? '#ffffff' : dusk ? duskOf(c) : c);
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
    const back = half + (isComboFinisher(h.kit, h.step) ? 0.7 : 0.35), end = half + 0.15;
    if (h.t < cut.windup) return { a: side * mix(half * 0.6, back, ease(h.t / cut.windup)), out: 13 };
    if (h.t < cut.windup + cut.active) return { a: side * mix(back, -end, (h.t - cut.windup) / cut.active), out: 21 };
    const k = ease((h.t - cut.windup - cut.active) / cut.recover);
    return { a: mix(-side * end, side > 0 ? -0.75 : REST, k * 0.8), out: mix(21, 15, k) };
  }
  if (h.act === 'spin') { const s = h.kit.spin, n = s.tur || 1, all = TAU * (n + 0.3); if (h.t < s.windup) return { a: mix(REST, 2.3, ease(h.t / s.windup)), out: 14 }; if (h.t < s.windup + s.active) return { a: 2.3 - all * (h.t - s.windup) / s.active, out: 24 }; return { a: mix(2.3 - all, REST - TAU * n, ease((h.t - s.windup - s.active) / s.recover)), out: 16 }; }
  if (h.act === 'ulti') { const t = h.t - WINDUP, { id } = h.kit.ulti; if (t < 0) return { a: mix(REST, 2.9, ease(h.t / WINDUP)), out: mix(15, 5, ease(h.t / WINDUP)) }; return id === 'firtina' ? { a: stormTurn(t), out: 24 } : id === 'yargi' ? { a: 0, out: mix(44, 16, ease(t / 0.5)) } : { a: 0, out: 12 }; }
  if (h.act === 'dash') return { a: 2.5, out: 14 };
  return { a: h.chain > 0 && h.step !== 1 ? mix(REST, -0.75, h.chain / HERO.chainKeep) : REST, out: 15 };
}
/* Kahramanın renkleri, kostüm başına. Ayna aynı gövdeyi ve biçimi kendi gölge renkleriyle giyer: seni taşır, ama sen değildir. */
const FLESH = { hair: '#3a2822', skin: '#e8b48e', hand: '#d9a27c' };
const COATS = {
  kizil: { cape: '#b5121b', seam: '#7d0b13', body: '#54627d', band: '#f5c451', boot: '#33262a', ...FLESH },
  gece: { cape: '#2a3a78', seam: '#7fd4ff', body: '#232a4a', band: '#7fd4ff', boot: '#171a2c', ...FLESH, hair: '#1b2140' },
  dag: { cape: '#8a6238', seam: '#c79a62', body: '#6e4a35', band: '#e9d7b4', boot: '#2f2019', ...FLESH, hair: '#a8773f' },
  simya: { cape: '#2f7a5a', seam: '#a6f0c4', body: '#d8c79a', band: '#a6f0c4', boot: '#3a3226', ...FLESH, hair: '#5a3a22' },
  kaftan: { cape: '#efe6d2', seam: '#c9a45a', body: '#d8ccb0', band: '#c9a45a', boot: '#5a4630', ...FLESH, hair: '#8f5f36' },
  sur: { cape: '#2f5fa8', seam: '#d7e3f5', body: '#7d8ca6', band: '#d7e3f5', boot: '#2a3040', ...FLESH, hair: '#9fb0cb' },
  golge: { cape: '#1d1a22', seam: '#5a4a3a', body: '#33303a', band: '#f5c451', hair: '#15131a', skin: '#c9a184', hand: '#b08a70', boot: '#141217', metal: '#6f6a78', steel: ['#fff1c4', '#c9962e'] }, // yüzü örtülü rakip
  ayna: { cape: '#3b2a68', seam: '#1c1338', body: '#5c4f8c', band: '#cdb0ff', hair: '#1d1631', skin: '#b9a6e6', hand: '#a896d8', boot: '#1f1830', metal: '#a99be0', steel: ['#e9dcff', '#9a78e6'] }
};
/* Bossun silahı; elin önünde, uca doğru +x. rage: ağzı kızarır */
const ARMS = {
  balta(g, edge) {
    poly(g, [6, -1.8, 41, -1.8, 41, 1.8, 6, 1.8], '#6b4a30', 1.6);
    g.beginPath(); g.moveTo(30, -3); g.quadraticCurveTo(29, -13, 24, -16); g.quadraticCurveTo(39, -19, 46, -9); g.quadraticCurveTo(48, 0, 46, 9); g.quadraticCurveTo(39, 19, 24, 16); g.quadraticCurveTo(29, 13, 30, 3); g.closePath();
    g.fillStyle = ink('#b9c3d4'); g.fill(); g.strokeStyle = EDGE; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(36, -15); g.quadraticCurveTo(49, 0, 36, 15); g.strokeStyle = ink(edge); g.lineWidth = 1.8; g.stroke();
  },
  topuz(g, edge) { poly(g, [6, -2, 36, -2, 36, 2, 6, 2], '#6b4a30', 1.6); for (const [x, y] of [[41, -12], [41, 12], [54, 0], [50, -9], [50, 9]]) blob(g, x, y, 3, 3, edge, 1.4); blob(g, 41, 0, 10.5, 10.5, '#8f9bb0', 2); blob(g, 41, 0, 4, 4, edge, 1); },
  mizrak(g, edge) { poly(g, [-14, -1.6, 48, -1.6, 48, 1.6, -14, 1.6], '#6b4a30', 1.6); poly(g, [46, -7, 52, -3, 70, 0, 52, 3, 46, 7], '#b9c3d4', 2); lines(g, edge, 1.6, [50, 0, 66, 0]); poly(g, [40, -6, 45, -2, 45, 2, 40, 6], '#8a5a33', 1.4); },
  kilic(g, edge) { poly(g, [14, -5.4, 56, -4.4, 66, 0, 56, 4.4, 14, 5.4], '#c3cddd', 2); lines(g, edge, 1.8, [18, 0, 60, 0]); poly(g, [10, -11, 15, -11, 15, 11, 10, 11], '#8a6f3c', 1.8); }
};
/* Kostümün sırttaki biçimi. Uzaktan bakınca kostümü rengi kadar bu ayırır. x: { long, sway, whirl: dönüşte açılma (0–1) } */
const lines = (g, color, wide, ...pts) => { g.strokeStyle = ink(color); g.lineWidth = wide; g.beginPath(); for (const [x1, y1, x2, y2] of pts) { g.moveTo(x1, y1); g.lineTo(x2, y2); } g.stroke(); };
const BACK = {
  /* Pelerin hızla geriye uzar ve adımla dalgalanır. */
  kizil(g, c, { long, sway }, detail) {
    g.beginPath(); g.moveTo(3, -14); g.quadraticCurveTo(-long * 0.6, -17 + sway, -long, -9 + sway); g.quadraticCurveTo(-long * 0.86, sway * 1.4, -long - 2, 9 + sway); g.quadraticCurveTo(-long * 0.6, 17 + sway, 3, 14); g.closePath();
    g.fillStyle = ink(c.cape); g.fill(); g.strokeStyle = EDGE; g.lineWidth = 2.4; g.stroke();
    if (detail) lines(g, c.seam, 2, [-4, -6, -long * 0.8, -4 + sway], [-4, 6, -long * 0.8, 5 + sway]);
  },
  /* İki uzun kuşak ucu */
  gece(g, c, { long, sway }) { for (const s of [-1, 1]) poly(g, [0, s * 3, -long * 0.7, s * 9 + sway, -long * 1.35, s * 7 - sway, -long * 1.25, s * 13 - sway, -long * 0.6, s * 14 + sway, 0, s * 9], s < 0 ? c.cape : c.body, 2.2); },
  /* Omuzları örten tırtıklı post */
  dag(g, c, { sway }, detail) { poly(g, [7, -19, -4, -23, -10, -18, -17, -19, -18, -10, -25, -6 + sway, -20, 0, -25, 7 + sway, -18, 11, -17, 19, -10, 18, -4, 23, 7, 19], c.cape); if (detail) lines(g, c.seam, 2, [-6, -14, -14, -14], [-8, -5, -18, -4], [-8, 5, -18, 5], [-6, 14, -14, 14]); },
  /* İki yana açılan önlük etekleri ve kemerdeki şişeler */
  simya(g, c, { long, sway }) { for (const s of [-1, 1]) poly(g, [4, s * 2, -long * 0.75, s * 3 + sway, -long * 0.95, s * 15 + sway, -4, s * 17], c.cape, 2.2); blob(g, -3, -18, 3.6, 3.6, '#ff9d3c', 1.8); blob(g, -9, -15, 3.2, 3.2, '#7cc4ff', 1.8); blob(g, -3, 18, 3.6, 3.6, '#a6f0c4', 1.8); },
  /* Yürürken toplanan, dönünce açılan etek */
  kaftan(g, c, { long, sway, whirl }, detail) { const r = 17 + whirl * 11; blob(g, -long * 0.16, sway * 0.4, r, r + 1, c.cape); if (!detail) return; g.strokeStyle = ink(c.seam); g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + whirl * 2; g.moveTo(Math.cos(a) * 9 - long * 0.16, Math.sin(a) * 9); g.lineTo(Math.cos(a + 0.25) * (r - 2) - long * 0.16, Math.sin(a + 0.25) * (r - 2) + sway * 0.4); } g.stroke(); },
  /* Köşeli kısa örtü */
  sur(g, c, { long, sway }, detail) { poly(g, [3, -12, -long * 0.75, -13 + sway, -long * 0.75, 13 + sway, 3, 12], c.cape); if (detail) lines(g, c.seam, 2.4, [-long * 0.62, -10 + sway, -long * 0.62, 10 + sway], [-long * 0.44, -9 + sway * 0.7, -long * 0.44, 9 + sway * 0.7]); }
};
const face = (g, x, c) => { g.beginPath(); g.arc(x, 0, 9, -0.95, 0.95); g.strokeStyle = ink(c.skin); g.lineWidth = 4; g.stroke(); };
const HEAD = {
  kizil(g, x, c) { blob(g, x, 0, 10, 10, c.hair); face(g, x, c); g.beginPath(); g.arc(x, 0, 7.6, 1.1, TAU - 1.1); g.strokeStyle = ink(c.band); g.lineWidth = 2.6; g.stroke(); },
  gece(g, x, c) { poly(g, [x + 11, -5, x + 11, 5, x + 2, 11, x - 10, 6, x - 15, 0, x - 10, -6, x + 2, -11], c.hair); lines(g, c.band, 2.4, [x + 9.5, -4, x + 9.5, 4]); }, // başlık ve gözün ince parıltısı
  dag(g, x, c) { blob(g, x - 7, -8, 4, 4, c.hair, 2); blob(g, x - 7, 8, 4, 4, c.hair, 2); blob(g, x, 0, 10.5, 10.5, c.hair); face(g, x, c); }, // ayı postu başlık
  simya(g, x, c) { blob(g, x, 0, 10, 10, c.hair); face(g, x, c); blob(g, x + 5, -4, 3.4, 3.4, c.band, 2); blob(g, x + 5, 4, 3.4, 3.4, c.band, 2); }, // gözlük
  kaftan(g, x, c) { blob(g, x, 0, 10, 10, c.skin); blob(g, x - 1, 0, 8.4, 8.4, c.hair); blob(g, x - 1, 0, 4.6, 4.6, c.hair, 1.6); }, // uzun külah
  sur(g, x, c) { blob(g, x, 0, 10.5, 10.5, c.hair); g.fillStyle = ink(EDGE); g.fillRect(x + 5, -7, 3, 14); poly(g, [x - 13, -2.4, x + 6, -2.4, x + 6, 2.4, x - 13, 2.4], c.cape, 1.8); } // sorguçlu miğfer
};
/* p: { pose, lean, fast (0–1), long (pelerinin boyu), whirl, walked, moving, still (kılıcı bekler mi) } */
function person(g, p, look, coat, detail) {
  const { pose, lean, fast, long } = p, metal = coat.metal || ARMOR[look.armor], cut = BACK[look.costume] ? look.costume : 'kizil', bulk = 6.5 + look.armor * 0.7 + (cut === 'sur' ? 1.6 : 0);
  feet(g, p.walked, p.moving, 18, coat.boot);
  BACK[cut](g, coat, { long, sway: Math.sin(p.walked * 0.085) * 5 * fast, whirl: p.whirl || 0 }, detail);
  blob(g, lean, 0, 11, 16, coat.body);
  /* Kılıç ve onu tutan kol */
  const hx = lean + Math.cos(pose.a) * pose.out, hy = Math.sin(pose.a) * pose.out;
  arm(g, lean, Math.sin(pose.a) >= 0 ? 12 : -12, hx, hy, coat.body);
  g.save(); g.translate(hx, hy); g.rotate(pose.a * (p.still ? 0.55 : 1)); sword(g, look, detail, coat.steel); g.restore();
  blob(g, hx, hy, 5, 5, coat.hand, 2);
  blob(g, lean, -14, bulk, bulk, metal); blob(g, lean, 14, bulk, bulk, metal);
  HEAD[cut](g, lean + 2, coat);
}
const whirlOf = (on, t) => (on ? Math.sin(Math.PI * clamp(t, 0, 1)) : 0);
export function drawHero(g, h, x, y, detail) {
  const speed = Math.hypot(h.vx, h.vy), dash = h.act === 'dash', fast = Math.min(1, speed / HERO.speed);
  shadow(g, x, y, h.r * BIG);
  white = h.flash > 0.08;
  g.save(); g.translate(x, y); g.rotate(h.act === 'swing' ? h.aim : h.face); g.scale(BIG, BIG);
  person(g, { pose: swordPose(h), lean: dash ? 5 : h.act === 'swing' && h.t > h.kit.swing[h.step].windup ? 4 : 0, fast, long: dash ? 40 : 20 + fast * 13, walked: h.walked, whirl: whirlOf(h.act === 'spin', h.t / (h.kit.spin.windup + h.kit.spin.active + h.kit.spin.recover)), moving: speed > 30 || dash, still: h.act === 'free' }, h.kit.look, COATS[h.kit.look.costume] || COATS.kizil, detail);
  g.restore(); white = false;
}
function arm(g, x1, y1, x2, y2, color) { g.lineCap = 'round'; g.strokeStyle = EDGE; g.lineWidth = 10; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = ink(color); g.lineWidth = 6; g.stroke(); g.lineCap = 'butt'; }
/* Demirci'de değişen her şey kılıçta görünür: çelik rengi, boy ve en. */
const STEEL = [['#eef3fa', '#9fb0c8'], ['#cfeaff', '#6fb0e0'], ['#ffe9a8', '#d59a2c'], ['#ffc2a3', '#e0603a'], ['#e6c8ff', '#9a5fe0'], ['#bdf5e4', '#2f9c86'], ['#ffd3e2', '#c24a78'], ['#fff6d8', '#c08a1e']], ARMOR = ['#c3cddd', '#e3c17a', '#8fd0f2'];
function sword(g, look, detail, steel = STEEL[Math.min(STEEL.length - 1, look.tier)]) {
  const [blade, line] = steel, n = look.long ? 1.17 : 1, m = look.wide ? 1.5 : 1;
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
    from = h.aim + side * half; to = from - side * cut.arc * Math.min(1, (h.t - cut.windup) / cut.active); reach = cut.reach; fade = h.t < live ? 1 : 1 - (h.t - live) / 0.12; color = traceOf(h.kit)[isComboFinisher(h.kit, h.step) ? 1 : 0];
  } else if (h.act === 'spin') {
    const s = h.kit.spin, k = (h.t - s.windup) / s.active;
    if (k < 0 || k > 1.6) return;
    const n = s.tur || 1, i = Math.min(n - 1, Math.floor(k * n)), part = k * n - i, at = q => h.face + 2.3 - TAU * 1.3 * q; // motor her turu ayrı keser (hero.js): her turun kendi hilali vardır
    if (i && part < 0.5) crescent(g, x, y, at(0.25), at(1), s.reach * 0.94, traceOf(h.kit)[0], 0.6 * (1 - part * 2)); // önceki kesik sönerken yenisi açılır
    from = at(Math.max(0, part - 0.75)); to = at(Math.min(1, part)); reach = s.reach; fade = k < 1 ? 1 : 1 - (k - 1) / 0.6; color = traceOf(h.kit)[i % 2 ? 1 : 2];
  } else return;
  crescent(g, x, y, from, to, reach, color, fade);
}
function crescent(g, x, y, from, to, reach, color, fade) {
  for (const [thick, alpha] of [[46, 0.26], [26, 0.5], [9, 0.95]]) {
    g.fillStyle = `rgba(${color},${alpha * fade})`; g.beginPath();
    for (let i = 0; i <= 12; i++) { const a = mix(from, to, i / 12); g.lineTo(x + Math.cos(a) * reach, y + Math.sin(a) * reach); }
    for (let i = 12; i >= 0; i--) { const a = mix(from, to, i / 12), r = reach - thick * (i / 12) ** 1.4; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    g.fill();
  }
}
/* Saplama: hilal yerine menzilin ucuna kadar incelen düz bir iz. */
function drawThrust(g, h, x, y, cut, k, fade) {
  const color = traceOf(h.kit)[1], c = Math.cos(h.aim), s = Math.sin(h.aim), far = cut.reach * k;
  for (const [wide, alpha] of [[26, 0.24], [14, 0.5], [5, 0.95]]) {
    g.fillStyle = `rgba(${color},${alpha * fade})`; g.beginPath(); g.moveTo(x + c * 18, y + s * 18);
    g.lineTo(x + c * far * 0.6 - s * wide, y + s * far * 0.6 + c * wide); g.lineTo(x + c * far, y + s * far); g.lineTo(x + c * far * 0.6 + s * wide, y + s * far * 0.6 - c * wide); g.fill();
  }
}

/* ==================== RAKİPLER ==================== */
const strain = e => (e.state === 'windup' ? ease(e.t / Math.max(0.01, e.time)) : 0); // saldırıya gerilme
/* Ayna'nın kılıcı seninkinin hareketlerini yapar: savuruş, dönüş ve saplama. */
function mirrorPose(e) {
  const k = strain(e), kind = e.move?.kind, hit = clamp(e.t / Math.max(0.01, e.time), 0, 1), after = e.state === 'recover' ? ease(hit) : 0;
  if (e.state === 'hop') return { a: 2.5, out: 14 };
  if (e.state !== 'windup' && e.state !== 'strike' && e.state !== 'recover') return { a: REST, out: 15 };
  const [from, to, reach] = kind === 'darbe' ? [e.move.half + 0.5, -e.move.half - 0.15, 21] : kind === 'cark' ? [2.3, 2.3 - TAU * 1.3, 24] : [0, 0, 46], draw = kind === 'darbe' ? 13 : kind === 'cark' ? 14 : -6;
  if (e.state === 'windup') return { a: mix(REST, from, k), out: mix(15, draw, k) };
  if (e.state === 'strike') return { a: mix(from, to, hit), out: from ? reach : mix(draw, reach, ease(hit)) };
  return { a: mix(to, kind === 'cark' ? REST - TAU : REST, after), out: mix(reach, 15, after) };
}
const PLAIN = Object.freeze({ tier: 0, long: false, wide: false, armor: 0 }), VEIL = Object.freeze({ tier: 2, long: true, wide: false, armor: 1, costume: 'gece' }); // savaşın dışındaki portre • örtülü rakip
const BODY = {
  /* Ayna: senin gövden, senin kılıcın, gölge renkleri. Altındaki halka onu ilk bakışta senden ayırır. */
  ayna(g, e, detail, twin) {
    const speed = Math.hypot(e.vx, e.vy), hop = e.state === 'hop', fast = Math.min(1, speed / HERO.speed);
    g.beginPath(); g.ellipse(0, 0, 25, 25, 0, 0, TAU); g.fillStyle = 'rgba(150,112,255,0.2)'; g.fill(); g.strokeStyle = 'rgba(205,176,255,0.85)'; g.lineWidth = 2; g.stroke();
    person(g, { pose: mirrorPose(e), lean: hop ? 5 : e.state === 'strike' ? 4 : 0, fast, long: hop ? 40 : 20 + fast * 13, whirl: whirlOf(e.state === 'strike' && e.move?.kind === 'cark', e.t / Math.max(0.01, e.time)), walked: e.walked, moving: speed > 25, still: e.state === 'roam' || e.state === 'spawn' }, twin?.look || PLAIN, COATS.ayna, detail);
  },
  /* Yüzü örtülü rakip: bir kahramanın boyu ve duruşu. */
  golge(g, e, detail) {
    const speed = Math.hypot(e.vx, e.vy), fast = Math.min(1, speed / HERO.speed);
    g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.fillStyle = 'rgba(245,196,81,0.12)'; g.fill(); g.strokeStyle = e.rage ? 'rgba(255,90,54,0.9)' : 'rgba(245,196,81,0.7)'; g.lineWidth = 2; g.stroke();
    person(g, { pose: mirrorPose(e), lean: e.state === 'strike' ? 4 : 0, fast, long: 20 + fast * 13, whirl: whirlOf(e.state === 'strike' && e.move?.kind === 'cark', e.t / Math.max(0.01, e.time)), walked: e.walked, moving: speed > 25, still: e.state === 'roam' || e.state === 'spawn' }, VEIL, COATS.golge, detail);
  },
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
  /* Mızraklı: iki elle tutulan uzun mızrak. Dibine girilince ucu havada kalır. */
  mizrakci(g, e, detail) {
    const pull = strain(e) * 18, push = e.state === 'strike' ? 34 : e.state === 'recover' ? 26 * (1 - ease(e.t / e.time * 1.3)) : 0, at = push - pull;
    feet(g, e.walked, Math.hypot(e.vx, e.vy) > 25, 18, '#17262c');
    poly(g, [2, -13, -17, -12, -23, -4, -19, 0, -23, 4, -17, 12, 2, 13], '#2c5a6b', 2.2);
    g.save(); g.translate(at, 0); poly(g, [-44, 9.4, 58, 9.4, 58, 12.6, -44, 12.6], '#c9b48a', 1.8); poly(g, [56, 5, 64, 7, 86, 11, 64, 15, 56, 17], '#e6f3f5', 2); poly(g, [48, 7, 55, 9, 55, 13, 48, 15], '#d08a3c', 1.4); g.restore();
    blob(g, 0, 0, 11.5, 16, '#3f7f94');
    if (detail) { g.strokeStyle = ink('#2c5a6b'); g.lineWidth = 2.6; g.beginPath(); g.moveTo(-4, -11); g.lineTo(6, 0); g.lineTo(-4, 11); g.stroke(); }
    arm(g, 0, 13, -6 + at * 0.7, 11, '#3f7f94'); arm(g, 0, -12, 26 + at * 0.7, 9, '#3f7f94');
    blob(g, 2, 0, 9.6, 9.6, '#e6f3f5'); poly(g, [-10, -2.4, 11, -2.4, 11, 2.4, -10, 2.4], '#d08a3c', 1.4);
    g.fillStyle = ink('#12252c'); g.fillRect(7, -6, 2.6, 12);
  },
  /* Davulcu: karnında davul, iki tokmak. Çalarken tokmaklar sırayla iner. */
  davulcu(g, e, detail) {
    const w = strain(e), play = e.state === 'roam' ? Math.sin(e.t * 15) : 0, spin = e.state === 'strike' ? TAU * clamp(e.t / Math.max(0.01, e.time), 0, 1) : 0;
    feet(g, e.walked, Math.hypot(e.vx, e.vy) > 20, 19, '#2a1c30');
    blob(g, -3, 0, 13.5, 18, '#7a4a86'); if (detail) { g.strokeStyle = ink('#e9c478'); g.lineWidth = 2; g.beginPath(); g.moveTo(-8, -15); g.lineTo(6, -9); g.moveTo(-8, 15); g.lineTo(6, 9); g.stroke(); }
    g.save(); g.rotate(spin);
    blob(g, 17, 0, 12.5, 15.5, '#b98a3e'); blob(g, 17, 0, 9, 12, '#f3e3bb', 1.6); if (detail) { g.strokeStyle = ink('#c98f6a'); g.lineWidth = 1.4; g.beginPath(); g.ellipse(17, 0, 4.5, 6.5, 0, 0, TAU); g.stroke(); }
    for (const s of [-1, 1]) { const a = s * (0.95 + w * 0.9) - (spin ? s * 0.4 : 0), r = 22 + play * s * 4 + (spin ? 14 : 0), hx = Math.cos(a) * r, hy = Math.sin(a) * r; arm(g, -2, s * 14, hx, hy, '#7a4a86'); poly(g, [hx, hy - 1.6, hx + 15, hy - 1.6 - s * 4, hx + 15, hy + 1.6 - s * 4, hx, hy + 1.6], '#6b4a30', 1.4); blob(g, hx + 17, hy - s * 4.4, 4.2, 4.2, '#efe2c6', 1.8); }
    g.restore();
    blob(g, -2, 0, 9.5, 9.5, '#33203a'); poly(g, [-12, -5, 1, -8.6, 4, 0, 1, 8.6, -12, 5], '#e9c478', 1.8);
  },
  /* Akıncı: kanat gibi açılan post, iki kısa kama. */
  akinci(g, e, detail) {
    const w = strain(e), up = e.state === 'strike' ? 1 : 0, low = e.state === 'recover' ? 1 - ease(e.t / e.time) : 0, open = mix(0.35, 1, Math.max(up, w * 0.5));
    feet(g, e.walked, Math.hypot(e.vx, e.vy) > 25, 17, '#231f27');
    for (const s of [-1, 1]) poly(g, [4, s * 4, -8, s * (12 + 12 * open), -22, s * (16 + 15 * open), -18, s * (9 + 9 * open), -26, s * (7 + 6 * open), -15, s * 3], '#4a4652', 2.2);
    if (detail) lines(g, '#8e8f9a', 1.6, [-4, -8, -18, -14 - 10 * open], [-4, 8, -18, 14 + 10 * open]);
    blob(g, 0, 0, 10.5, 14, '#8e8f9a');
    for (const s of [-1, 1]) { const x = mix(13, 5, w) + up * 14 + low * 12, y = s * (mix(13, 18, w) - low * 5); arm(g, 1, s * 11, x, y, '#8e8f9a'); poly(g, [x, y - 2.6, x + 17, y - 1.4 - s * 2, x + 23, y - s * 3, x + 17, y + 1.8 - s * 2, x, y + 2.6], '#ded6c4', 1.8); }
    blob(g, 2, 0, 9, 9, '#3a3540'); poly(g, [6, -9, 17, 0, 6, 9, 8, 0], '#ded6c4', 1.8); // gagalı miğfer
    g.fillStyle = ink('#ffd166'); g.beginPath(); g.arc(5.4, -4, 1.6, 0, TAU); g.arc(5.4, 4, 1.6, 0, TAU); g.fill();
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
  /* Kancacı: kolunda sarılı zincir, ucunda çengel. Atarken zincir hattın sonuna kadar gerilir. */
  kancaci(g, e, detail) {
    const w = strain(e), hit = e.state === 'strike' ? ease(e.t / Math.max(0.01, e.time)) : e.state === 'recover' ? 1 - ease(e.t / e.time * 1.6) : 0, thrown = e.move?.kind === 'kanca' ? hit : 0, far = mix(30, e.move?.len || 60, thrown) / (e.r / 18 * BIG), spin = e.move?.kind === 'cark' && e.state === 'strike' ? TAU * clamp(e.t / Math.max(0.01, e.time), 0, 1) : 0;
    feet(g, e.walked, Math.hypot(e.vx, e.vy) > 25, 18, '#241a14');
    poly(g, [3, -12, -16, -14, -21, -3, -16, 0, -21, 3, -16, 14, 3, 12], '#5a4a2c', 2.2);
    g.save(); g.rotate(spin); const x = thrown ? far : mix(26, 6, w), y = thrown ? 0 : mix(12, 19, w);
    if (thrown) { g.strokeStyle = EDGE; g.lineWidth = 5; g.beginPath(); g.moveTo(14, 4); g.lineTo(x, y); g.stroke(); g.setLineDash([5, 3]); g.strokeStyle = ink('#b9c3d4'); g.lineWidth = 2.6; g.stroke(); g.setLineDash([]); }
    g.beginPath(); g.arc(x + 6, y, 8, -2.2, 1.7); g.strokeStyle = EDGE; g.lineWidth = 7; g.stroke(); g.strokeStyle = ink('#dfe6ee'); g.lineWidth = 3.6; g.stroke();
    arm(g, 0, 12, thrown ? 20 : x - 2, thrown ? 4 : y, '#8a7a4a'); arm(g, 0, -12, 14, -9 + w * 4, '#8a7a4a'); g.restore();
    blob(g, 0, 0, 11.5, 16, '#8a7a4a');
    if (detail) { g.strokeStyle = ink('#b9c3d4'); g.lineWidth = 2.6; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(-6, -13); g.lineTo(6, 12); g.moveTo(-9, -8); g.lineTo(2, 14); g.stroke(); g.setLineDash([]); }
    blob(g, 2, 0, 9.4, 9.4, '#3a3020'); poly(g, [3, -8.6, 11, -3, 11, 3, 3, 8.6], '#b9c3d4', 1.8); g.fillStyle = ink('#ffcf7a'); g.fillRect(8, -4.4, 2.4, 8.8);
  },
  /* Havancı: sırtında taşıdığı kısa namlulu havan. Doldururken çömelir, atınca geri tepmeyle sarsılır. */
  havanci(g, e, detail) {
    const w = strain(e), kick = e.state === 'strike' ? 1 - ease(e.t / Math.max(0.01, e.time)) : 0, x = -w * 5 - kick * 9;
    feet(g, e.walked, Math.hypot(e.vx, e.vy) > 18, 21, '#1e1a22');
    g.save(); g.translate(x, 0);
    blob(g, -10, 0, 12, 15, '#5b4152', 2.2); if (detail) for (const s of [-1, 1]) blob(g, -15, s * 7, 4.4, 4.4, '#23202a', 1.8);
    blob(g, 0, 0, 13, 17.5, '#8a5668'); arm(g, 0, -14, 17, -9, '#8a5668'); arm(g, 0, 14, 17, 9, '#8a5668');
    poly(g, [8, -10, 30, -12, 34, -8, 34, 8, 30, 12, 8, 10], '#4c5466', 2.4); blob(g, 32, 0, 5.4, 9.6, '#1a1c24', 2.2); if (w > 0.3 || kick) blob(g, 32, 0, 3.4, 6 * Math.max(w, kick), '#ffb347', 0);
    if (detail) lines(g, '#8f9bb0', 2, [14, -10.6, 14, 10.6], [24, -11.4, 24, 11.4]);
    blob(g, -1, 0, 9.4, 9.4, '#c98f6a'); poly(g, [-10, -7, 3, -9, 6, 0, 3, 9, -10, 7], '#4c5466', 1.8); lines(g, '#ffb347', 1.8, [4, -5, 5.6, 0], [5.6, 0, 4, 5]); g.restore();
  },
  /* Zindan Bekçisi: geniş omuzlar, boynuzlu miğfer, iki elli balta. Öfkelenince gözleri ve zırhının dikişleri yanar. */
  bekci(g, e, detail) {
    const w = strain(e), kind = e.move?.kind, hit = e.state === 'strike' ? 1 : e.state === 'recover' ? 1 - ease(e.t / e.time) : 0, { cag = 1, silah = 'balta', tac = false } = e.cfg.look || {}, [fur, body, metal, seam, horn] = ageOf(cag).boss, hot = e.rage ? '#ff5a36' : seam;
    feet(g, e.walked * 0.7, Math.hypot(e.vx, e.vy) > 18, 21, '#1c1519');
    poly(g, [4, -17, -14, -19, -21, -8, -17, 0, -21, 8, -14, 19, 4, 17], fur); // kürk
    if (detail) { g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1.6; g.beginPath(); for (const y of [-11, -4, 4, 11]) { g.moveTo(-6, y); g.lineTo(-15, y * 1.15); } g.stroke(); }
    /* Silah: savururken yana, ötekilerde başın üstünden öne iner. */
    const side = kind === 'darbe' || kind === 'cark', a = side ? mix(0.95, 2.3, w) * (1 - hit) - 1.05 * hit : mix(0.95, 0, Math.max(w, hit)), out = side ? 0 : hit * 9 - w * 13;
    g.save(); g.rotate(a); g.translate(out, 0);
    ARMS[silah](g, e.rage ? '#ff8a5c' : '#f3f7fc');
    blob(g, 14, 0, 3.4, 3.4, '#c98f6a', 1.4); blob(g, 24, 0, 3.4, 3.4, '#c98f6a', 1.4);
    g.restore();
    blob(g, 0, 0, 12.5, 18, body, 2);
    blob(g, -1, -15.5, 7.5, 7.5, metal, 2); blob(g, -1, 15.5, 7.5, 7.5, metal, 2);
    g.strokeStyle = ink(hot); g.lineWidth = 1.6; g.beginPath(); g.arc(-1, -15.5, 4.4, 0, TAU); g.moveTo(3.4, 15.5); g.arc(-1, 15.5, 4.4, 0, TAU); g.stroke();
    if (detail && cag === 1) { g.beginPath(); g.arc(-9, 12, 3, 0, TAU); g.strokeStyle = ink('#f5c451'); g.lineWidth = 1.3; g.stroke(); } // anahtar halkası
    poly(g, [2, -7, 6, -16, 13, -18, 8, -11, 7, -5], horn, 1.8); poly(g, [2, 7, 6, 16, 13, 18, 8, 11, 7, 5], horn, 1.8);
    blob(g, 2, 0, 9, 9, tac ? metal : '#6f7486', 2);
    if (tac) for (const a of [-2.1, -1.35, 1.35, 2.1]) poly(g, [2 + Math.cos(a - 0.3) * 8, Math.sin(a - 0.3) * 8, 2 + Math.cos(a) * 14, Math.sin(a) * 14, 2 + Math.cos(a + 0.3) * 8, Math.sin(a + 0.3) * 8], hot, 1.4); // büyük bossun tacı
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
/* Karşılama duruşu: gövdeyi saran açık çelik halka. Hamle çıkınca söner; halka yokken kılıcın işler. Uyarının kırmızısını kullanmaz. */
function steelRing(g) {
  for (const [c, w] of [[EDGE, 6], [ink('#dbe8ff'), 3]]) { g.strokeStyle = c; g.lineWidth = w; for (const a of [-1.2, 1.94]) { g.beginPath(); g.arc(0, 0, 27, a, a + 2.4); g.stroke(); } }
}
/* Yeminsiz'in nişanı: çevresinde kopuk bir halka, omuzlarında kırık yemin parçaları. Uyarının kırmızısını kullanmaz. */
function brokenOath(g, r) {
  g.strokeStyle = 'rgba(126,226,208,0.85)'; g.lineWidth = 2; for (const a of [0.5, 2.5, 4.6]) { g.beginPath(); g.arc(0, 0, r, a, a + 1.25); g.stroke(); }
  for (const s of [-1, 1]) { poly(g, [-3, s * 13, 5, s * 16, 1, s * 25], '#a6f0dc', 1.8); poly(g, [-10, s * 11, -5, s * 15, -13, s * 21], '#6fc9b6', 1.6); }
}
/* Havadaki gülle: gölgesi düşeceği yere kayar, kendisi yükselip iner. */
export function drawShell(g, e, x, y) {
  if (e.state !== 'strike' || e.move.kind !== 'havan' || e.done) return;
  const k = clamp(e.t / e.move.strike, 0, 1), sx = mix(x, e.shape.x, k), sy = mix(y, e.shape.y, k), up = Math.sin(Math.PI * k) * 120 + 12 * (1 - k);
  g.fillStyle = 'rgba(0,0,0,0.36)'; g.beginPath(); g.ellipse(sx, sy, 10, 7, 0, 0, TAU); g.fill();
  blob(g, sx, sy - up, 9, 9, '#3a3c48', 2.4); blob(g, sx - 2.6, sy - up - 3, 2.6, 2.6, '#ffb347', 0);
}
/* twin: Ayna'nın yansıttığı takım (yalnızca düelloda) */
export function drawEnemy(g, e, x, y, detail, clock, twin) {
  let alpha = 1, size = 1;
  if (e.state === 'spawn') { const k = e.t / e.time; if (k < 0.45) return; alpha = (k - 0.45) / 0.55; size = 1.35 - 0.35 * ease(alpha); }
  if (e.state === 'dead') { alpha = 1 - e.t / e.time; size = 1 - 0.25 * (e.t / e.time); }
  g.globalAlpha = alpha;
  shadow(g, x, y, e.r * BIG);
  /* Atlarken gölgesi yerde kalır, gövdesi yükselir. */
  if (e.move?.kind === 'atla') { if (e.state === 'windup') size *= 1 - 0.1 * strain(e); else if (e.state === 'strike') { const lift = Math.sin(Math.PI * Math.min(1, e.t / e.time)); y -= lift * 78; size *= 1 + lift * 0.28; } }
  white = e.flash > 0.03;
  g.save(); g.translate(x, y); g.rotate(e.face + (e.state === 'stagger' ? Math.sin(clock * 9) * 0.22 : e.state === 'dead' ? e.t * 3 * e.side : 0));
  const kin = e.cfg.soy || e.role, k = size * e.r / 18 * (kin === 'kalkanli' ? 0.9 : 1) * BIG; g.scale(k, k);
  dusk = !!e.cfg.soy; if (e.move?.kind === 'cark' && e.state === 'strike' && dusk && kin !== 'kancaci') g.rotate(TAU * clamp(e.t / Math.max(0.01, e.time), 0, 1)); // çevresini biçerken bütün gövde döner
  (e.cfg.look?.golge ? BODY.golge : BODY[kin])(g, e, detail, twin); if (parrying(e)) steelRing(g);
  dusk = false; if (e.cfg.soy) brokenOath(g, 27); g.restore(); white = false; g.globalAlpha = 1;
  if (e.state === 'stagger') stars(g, x, y - e.r * BIG - 8, e.r / 18, clock);
}
/* Ayna'nın savuruşunun izi: seninkiyle aynı hilal, mor. */
export function drawEcho(g, e, x, y) {
  const cut = (e.role === 'ayna' || e.cfg.sevgili) && (e.state === 'strike' || e.state === 'recover') && e.move; if (!cut || cut.kind !== 'darbe' && cut.kind !== 'cark') return;
  const live = e.state === 'strike', k = live ? clamp(e.t / Math.max(0.01, e.time), 0, 1) : 1, fade = live ? 1 : 1 - e.t / 0.12; if (fade <= 0) return;
  if (cut.kind === 'darbe') crescent(g, x, y, e.face + cut.half, e.face + cut.half - 2 * cut.half * k, cut.reach, FOE, fade);
  else crescent(g, x, y, e.face + 2.3 - TAU * 1.3 * Math.max(0, k - 0.75), e.face + 2.3 - TAU * 1.3 * k, cut.r, FOE, fade);
}
function stars(g, x, y, k, clock) {
  for (let i = 0; i < 3; i++) {
    const a = clock * 5 + i * TAU / 3, sx = x + Math.cos(a) * 17 * k, sy = y + Math.sin(a) * 6 * k;
    g.beginPath(); for (let j = 0; j < 8; j++) { const r = (j % 2 ? 2.4 : 6.5) * Math.sqrt(k), b = j * TAU / 8; g.lineTo(sx + Math.cos(b) * r, sy + Math.sin(b) * r); } g.closePath(); g.fillStyle = '#ffe45c'; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.4; g.stroke();
  }
}
/* Can ve denge: yalnızca darbe almış rakipte görünür. */
export function drawBars(g, e, x, y) {
  if (!e.shown || e.state === 'dead' || e.cfg.boss) return; // bossun çubuğu ekranın üstündedir
  const w = 40, top = y - e.r * BIG - 24;
  g.fillStyle = 'rgba(8,5,10,0.85)'; g.fillRect(x - w / 2 - 1.5, top - 1.5, w + 3, 9.5);
  g.fillStyle = '#ff5747'; g.fillRect(x - w / 2, top, w * clamp(e.hp / e.hpMax, 0, 1), 4.5);
  g.fillStyle = '#ffe45c'; g.fillRect(x - w / 2, top + 5, w * (e.state === 'stagger' ? 0 : clamp(e.poise / e.poiseMax, 0, 1)), 1.8);
}
