/* ============================================================================
 * draw-mirror.js — Ayna Düellosu'na özgü çizimler: rakibin saldırı uyarıları, gölge yeteneklerinin
 * işaretleri, Zaman Çarpıtma ve rakibin yetenek göstergeleri. Durumu yalnızca okur; hasar alanları
 * mirror.js'tekilerle aynıdır. Yalnızca data.js, draw-kit.js ve draw-enemy.js'i import eder.
 * v: { t, px, py, edge, zoom, frozen, light, clash } — clash: çarpışma penceresi (sn)
 * ==========================================================================*/
import { MIRROR_AI as AI, PLAYER_R, WARP, SKINS } from './data.js';
import { TAU, INK, disc, glow, ink, warnArea, warnDisc } from './draw-kit.js';
import { bar } from './draw-enemy.js';

const RED = 'rgba(255,90,60,0.28)', FILL = 'rgba(255,70,45,0.36)';
const toneOf = id => (id < 0 ? '#c9a2ff' : SKINS[id].fx);
/* #rrggbb → #rrggbbaa. Metin bir kez üretilir, sonra saklanan kopyası verilir. */
const tones = new Map();
function alpha(col, a) {
  let made = tones.get(col);
  if (!made) tones.set(col, made = {});
  return made[a] || (made[a] = `${col}${Math.round(a * 255).toString(16).padStart(2, '0')}`);
}

/* ==================== YERDEKİ UYARILAR ==================== */
function wedge(c, r, aim) {
  const { half, near } = AI.cut;
  c.beginPath(); c.arc(0, 0, r, aim - half, aim + half); c.arc(0, 0, Math.min(r, near), aim + half, aim - half + TAU); c.closePath();
}
/* Alanlar hasarın değdiği yere kadar çizilir: kılıcın menzili + oyuncunun gövdesi (PLAYER_R).
 * Kesik: baktığı yönde dolan dilim, dibinde her yöne değen küçük daire. Merkezi, kesikle ileri atılacağı yerdir.
 * Son anda kenar beyaza döner — kılıcını tam o anda savurursan çarpışır. */
function cutWarn(c, m, v, w) {
  const C = AI.cut, R = (m.link === 2 ? C.finisher : C.reach) + PLAYER_R, x = Math.cos(m.aim) * R, y = Math.sin(m.aim) * R, ripe = m.t <= v.clash && m.clashCd <= 0;
  c.translate(Math.cos(m.aim) * C.step, Math.sin(m.aim) * C.step);
  wedge(c, R, m.aim); warnArea(c, ripe ? 'rgba(255,214,120,0.42)' : RED, v.edge);
  wedge(c, R * w, m.aim); c.fillStyle = FILL; c.fill();
  if (!ripe) return;
  c.strokeStyle = '#ffffff'; c.lineWidth = 5 * v.edge; c.beginPath(); c.arc(0, 0, R, m.aim - C.half, m.aim + C.half); c.stroke();
  c.save(); c.translate(x, y); c.rotate(m.aim); ink(c, 'M0,-17 L4,-4 L17,0 L4,4 L0,17 L-4,4 L-17,0 L-4,-4 Z', '#fff3bd', '#ffffff', 1.4); c.restore();
}
function spinWarn(c, m, v, w) {
  const R = AI.spin.radius + PLAYER_R;
  warnDisc(c, 0, 0, R, RED, v.edge); disc(c, 0, 0, R * w, FILL);
  c.strokeStyle = 'rgba(255,220,190,0.85)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < 3; i++) { const a = v.t * (4 + w * 8) + i * TAU / 3; c.moveTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8); c.arc(0, 0, R * 0.8, a, a + 1.1); }
  c.stroke();
}
/* Zaman Çarpıtma: geri sayan saat. Akrep bir turu tamamladığında alan kapanır. */
function warpWarn(c, m, v, w) {
  const R = WARP.radius;
  warnDisc(c, 0, 0, R, 'rgba(110,150,255,0.24)', v.edge);
  c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R - 5, -Math.PI / 2, -Math.PI / 2 + TAU * w); c.closePath(); c.fillStyle = 'rgba(150,120,255,0.30)'; c.fill();
  c.strokeStyle = '#bfeaff'; c.lineWidth = 5; c.beginPath();
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = R - (i % 3 ? 24 : 40); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * (R - 10), Math.sin(a) * (R - 10)); }
  const h = -Math.PI / 2 + TAU * w; c.moveTo(0, 0); c.lineTo(Math.cos(h) * R * 0.86, Math.sin(h) * R * 0.86); c.stroke();
  c.lineWidth = 3; c.setLineDash([16, 12]); c.lineDashOffset = v.t * 120; c.beginPath(); c.arc(0, 0, R - 8, 0, TAU); c.stroke(); c.setLineDash([]);
}
function meteorWarn(c, m, v, w) {
  const R = AI.meteor.radius;
  warnDisc(c, 0, 0, R, 'rgba(255,120,40,0.28)', v.edge); disc(c, 0, 0, R * w, 'rgba(255,90,30,0.40)');
  const y = -460 * (1 - w); // düşen kaya, gölgesi büyürken yaklaşır
  if (v.light) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) glow(c, i * 14, y - i * 34, 50 - i * 10, i % 2 ? '#ffe066' : '#ff922b'); c.globalCompositeOperation = 'source-over'; }
  c.save(); c.translate(0, y); c.rotate(v.t * 5); ink(c, 'M-24,-9 L-13,-25 L8,-27 L24,-14 L27,7 L13,25 L-9,26 L-26,11 Z', '#5c3a2a', INK, 2.6); ink(c, 'M-13,-25 L-6,-8 L-26,11 M-6,-8 L13,-4 L24,-14 M13,-4 L8,15 L13,25', null, '#ff922b', 3); c.restore();
}

/* Gölge yeteneğinin yere bıraktığı işaretler. */
function groundMark(c, e, v) {
  if (e.kind === 'home' || e.t > e.warn) return;
  const w = 1 - Math.max(0, e.t) / e.warn, col = toneOf(e.id), R = e.r + PLAYER_R;
  if (e.kind === 'trail') { // atılmanın geçtiği hat: süresi dolunca kesilir
    const a = Math.atan2(e.y2 - e.y, e.x2 - e.x), len = Math.hypot(e.x2 - e.x, e.y2 - e.y);
    c.save(); c.translate(e.x, e.y); c.rotate(a);
    c.beginPath(); c.arc(0, 0, R, Math.PI / 2, -Math.PI / 2); c.arc(len, 0, R, -Math.PI / 2, Math.PI / 2); c.closePath(); warnArea(c, alpha(col, 0.28), v.edge);
    c.fillStyle = alpha(col, 0.5); c.beginPath(); c.moveTo(-R * w, 0); c.lineTo(len / 2, -R * w); c.lineTo(len + R * w, 0); c.lineTo(len / 2, R * w); c.closePath(); c.fill(); c.restore();
    return;
  }
  warnDisc(c, e.x, e.y, R, alpha(col, 0.26), v.edge); disc(c, e.x, e.y, R * w, alpha(col, 0.36));
  c.save(); c.translate(e.x, e.y); c.rotate(v.t * 1.6); c.strokeStyle = col; c.lineWidth = 3; c.setLineDash([12, 10]); c.beginPath(); c.arc(0, 0, R - 7, 0, TAU); c.stroke(); c.setLineDash([]); c.restore();
  if (e.id === 4) { // yıldırımın ineceği yer
    c.save(); c.translate(e.x, e.y); ink(c, 'M3,-26 L-10,3 L-1,3 L-5,25 L11,-5 L2,-5 L8,-26 Z', SKINS[4].fx2, INK, 2); c.restore();
  }
}

const WARNS = { cut: cutWarn, spin: spinWarn, warp: warpWarn, meteor: meteorWarn };
/* Bütün karakterlerin altında. */
export function drawDuelGround(c, m, v) {
  for (const e of m.marks) groundMark(c, e, v);
  if (m.st !== 'wind') return;
  const w = 1 - Math.max(0, m.t) / m.warn;
  c.save();
  if (m.kind === 'meteor') c.translate(m.mx, m.my); else c.translate(m.x, m.y);
  WARNS[m.kind](c, m, v, w);
  c.restore();
}

/* ==================== OYUNCUNUN ÜSTÜNDEKİLER ==================== */
/* Oyuncuyu izleyen işaret: kapanan halka ve üstüne gelen parça. Halka kapanırken ATIL onu boşa çıkarır. */
function homeMark(c, m, e, v) {
  if (e.kind !== 'home' || e.t > e.warn) return;
  const w = 1 - Math.max(0, e.t) / e.warn, col = toneOf(e.id), R = 62 - 34 * w, a = e.from * 2.1 + 0.6, px = v.px, py = v.py;
  c.beginPath(); c.arc(px, py, R, 0, TAU); c.globalAlpha = 0.35; c.strokeStyle = '#000000'; c.lineWidth = 9 + 4 * v.edge; c.stroke();
  c.globalAlpha = 0.5 + 0.5 * w; c.strokeStyle = '#ffd0c0'; c.lineWidth = 4 + 4 * v.edge; c.stroke(); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
  c.globalAlpha = 1;
  /* Yaprak ve yankı aynadan, gölge asker yandan gelir; ateş ayak dibinde tutuşur. */
  const x0 = e.id < 0 ? px + Math.cos(a) * 120 : m.x, y0 = e.id < 0 ? py + Math.sin(a) * 120 : m.y, x = x0 + (px - x0) * w, y = y0 + (py - y0) * w;
  c.save();
  if (e.id === 5) { c.translate(px, py + 14); const s = 0.6 + w * 0.7; c.scale(s, s); ink(c, 'M-13,4 Q-16,-12 -5,-22 Q-5,-12 1,-14 Q-1,-28 9,-34 Q8,-20 14,-10 Q17,2 7,8 Q-5,10 -13,4 Z', col, INK, 1.8); ink(c, 'M-5,4 Q-6,-6 1,-12 Q3,-6 7,-4 Q8,4 1,6 Z', SKINS[5].fx2, null); }
  else if (e.id === 3) { c.translate(x, y); c.rotate(Math.atan2(py - y0, px - x0)); ink(c, 'M-15,0 Q-3,-9 17,0 Q-3,9 -15,0 Z', col, INK, 1.7); ink(c, 'M-12,0 L12,0', null, '#eaffd8', 1.6); }
  else if (e.id < 0) { c.translate(x, y); c.globalAlpha = 0.85; ink(c, 'M-9,18 Q-13,-4 -7,-12 Q-9,-26 0,-27 Q9,-26 7,-12 Q13,-4 9,18 Q0,13 -9,18 Z', '#1d1038', '#c9a2ff', 2); ink(c, 'M-4,-19 L0,-17 M5,-19 L1.6,-17', null, '#ffffff', 1.8); }
  else { c.translate(x, y); c.rotate(v.t * 7); ink(c, 'M0,-15 L6,0 L0,15 L-6,0 Z', '#ffffff', col, 2.6); }
  c.restore();
}
/* Yavaşlayan oyuncunun ayak dibinde geri dönen saat halkası; kalan süre yayın uzunluğudur. */
function warpAura(c, left, v) {
  const u = left / WARP.time;
  c.save(); c.translate(v.px, v.py + 18); c.scale(1, 0.46);
  if (v.light) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; glow(c, 0, 0, 74, '#8fb4ff'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  c.lineCap = 'round'; c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 46, 0, TAU); c.stroke();
  c.strokeStyle = '#bfeaff'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 46, -Math.PI / 2, -Math.PI / 2 + TAU * u); c.stroke();
  c.rotate(-v.t * 3); c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(30, 0); c.moveTo(0, 0); c.lineTo(0, -20); c.stroke();
  c.restore();
}
/* Karakterlerin üstünde. p: oyuncu (yalnızca süreleri okunur). */
export function drawDuelOver(c, m, p, v) {
  if (p.warpT > 0) warpAura(c, p.warpT, v);
  for (const e of m.marks) homeMark(c, m, e, v);
}

/* ==================== RAKİP CANI VE YETENEKLERİ ==================== */
const ICON = {
  dash: 'M-7,-6 L-1,0 L-7,6 L-3.4,6 L2.6,0 L-3.4,-6 Z M0.4,-6 L6.4,0 L0.4,6 L4,6 L10,0 L4,-6 Z',
  spin: 'M0,-7.4 A7.4,7.4 0 1 1 -7.4,0 L-4.4,0 A4.4,4.4 0 1 0 0,-4.4 L0,-1.4 L-6.4,-5.9 L0,-10.4 Z',
  ult: 'M2.4,-9 L-6,1.4 L-0.8,1.4 L-2.8,9 L6,-2 L0.8,-2 Z'
};
const SKILLS = [['dash', 'dashCd', '#58dcff'], ['spin', 'spinCd', '#cb82ff'], ['ult', 'ultCd', '#ffd75e']];
let listed = null, list = []; // gösterilecek yetenekler düello boyunca değişmez: kare başına süzülmez
/* Can çubuğu ve hemen altında ATIL / DÖN / ULTİ: kutu, yetenek hazır oldukça alttan dolar ve hazırken parlar.
 * Küçük ekranda zoom düşük olduğu için gösterge oyun biriminde büyür: ekrandaki boyutu okunur kalır. */
export function drawDuelPlate(c, m, v) {
  const u = Math.max(1, 0.92 / v.zoom), size = 19 * u, gap = 4 * u;
  if (listed !== m) { listed = m; list = SKILLS.filter(([, key]) => Number.isFinite(m[key])); }
  const wide = 3 * size + 2 * gap, foot = m.y - 52, top = foot - (list.length ? size + 4 * u : 0) - 7 * u;
  bar(c, m.x, top, wide, 7 * u, m.hp / m.maxHp, '#b06cff');
  let x = m.x - (list.length * size + (list.length - 1) * gap) / 2;
  const y = foot - size;
  for (const [name, key, col] of list) {
    const full = AI[key][m.T], ready = m[key] <= 0, part = ready ? 1 : 1 - Math.min(1, m[key] / full);
    c.fillStyle = 'rgba(10,8,22,0.82)'; c.fillRect(x, y, size, size);
    c.fillStyle = alpha(col, ready ? 0.5 : 0.32); c.fillRect(x, y + size * (1 - part), size, size * part);
    c.strokeStyle = ready ? '#ffffff' : 'rgba(200,205,235,0.45)'; c.lineWidth = (ready ? 1.8 : 1.2) * u; c.strokeRect(x, y, size, size);
    c.save(); c.translate(x + size / 2 - (name === 'dash' ? 1.4 * u : 0), y + size / 2); c.scale(u * 0.78, u * 0.78); ink(c, ICON[name], ready ? '#ffffff' : '#a9adc6', null); c.restore();
    x += size + gap;
  }
}
