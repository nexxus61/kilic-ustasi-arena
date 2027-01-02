/* ============================================================================
 * rig.js — Eklemli beden: kalça, diz, omuz, dirsek ve boyun. Hazır parçalar (kit.js) eklem yerlerine basılır, kumaş çok noktalı bir
 * zincirdir. Kahraman, rakip ve boss aynı iskeleti kullanır; onları ayıran ölçüler, parçalar ve duruştur. Kuralları bilmez.
 * Yerel birim: ayaklar y = 17, çarpıştığı dairenin ortası (0, 0). Beden sağa bakarken anlatılır, sola bakan aynalanır.
 * ==========================================================================*/
import { clamp } from '../core/geometry.js';
import { EDGE, mix, stamp } from './kit.js';

export const GROUND = 16.4;

/* ==================== EKLEM ==================== */
const JOINT = { x: 0, y: 0 };
/* İki kemik arasındaki eklem (dirsek, diz). dir: hangi yana büküldüğü. Sonuç aynı nesneye yazılır. */
export function bend(ax, ay, bx, by, l1, l2, dir) {
  const dx = bx - ax, dy = by - ay, d = Math.max(0.01, Math.hypot(dx, dy)), all = l1 + l2;
  if (d >= all * 0.998) { JOINT.x = ax + dx * l1 / all; JOINT.y = ay + dy * l1 / all; return JOINT; }
  const along = clamp((l1 * l1 - l2 * l2 + d * d) / (2 * d), -l1, l1), off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * dir;
  JOINT.x = ax + dx / d * along - dy / d * off; JOINT.y = ay + dy / d * along + dx / d * off; return JOINT;
}
/* Eklemden ekleme uzanan parça. Parça (0, 0)'dan aşağı, len boyunda boyanmıştır; aradaki açıklık kadar uzar. */
export function bone(g, p, pal, flash, x1, y1, x2, y2, len, wide = 1) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.max(0.01, Math.hypot(dx, dy)); g.save(); g.transform(dy / d * wide, -dx / d * wide, dx / len, dy / len, x1, y1); stamp(g, p, pal, flash); g.restore();
}

/* ==================== KUMAŞ ==================== */
/* Her kumaş bir nokta zinciridir: ilki omuza bağlıdır, ötekiler ağırlıkla sarkar, hızla geride kalır. Noktalar dünyada durur; beden dönünce
   kumaş arkadan yetişir. Yalnızca görüntüdür, kurallar bunu bilmez. */
const STEP = 1 / 60, FAR = 70, KNOTS = 7;
const souls = new WeakMap();
/* Bedenin görüntü hafızası: kumaşları ve yumuşatılan duruşu. key: bedenin nesnesi */
export function soulOf(key) { let s = souls.get(key); if (!s) souls.set(key, s = { t: -1, x: 0, y: 0, side: 1, ang: 0, out: 0, high: 0, lean: 0, sink: 0, push: 0, grip: false, gx: 0, gy: 0, cloth: [] }); return s; }
const chain = () => ({ p: new Float32Array(KNOTS * 2), q: new Float32Array(KNOTS * 2), live: false });
/* Zinciri bir adım yürütür. ax, ay: bağlandığı yer (dünya) • gap: iki nokta arası • floor: yerin y'si • wind: yandan esinti • wall: kumaşın geçemeyeceği yan (pelerin bedenin önüne dolanmaz) */
function sway(c, ax, ay, gap, floor, wind, weight, back, side, wall) {
  const { p, q } = c; q[0] = p[0]; q[1] = p[1]; p[0] = ax; p[1] = ay;
  for (let i = 1; i < KNOTS; i++) { const j = i * 2, vx = clamp((p[j] - q[j]) * 0.88, -7, 7), vy = clamp((p[j + 1] - q[j + 1]) * 0.86, -5, 7); q[j] = p[j]; q[j + 1] = p[j + 1]; p[j] += vx + (wind + back) * i / KNOTS; p[j + 1] += vy + weight; }
  for (let i = 1; i < KNOTS; i++) { const j = i * 2, dx = p[j] - p[j - 2], dy = p[j + 1] - p[j - 1], d = Math.max(0.01, Math.hypot(dx, dy)); p[j] = p[j - 2] + dx / d * gap; p[j + 1] = p[j - 1] + dy / d * gap; if (p[j + 1] > floor) p[j + 1] = floor; const low = ay - gap * i * 0.3, far = ax + side * (wall + i * 0.5); if (p[j + 1] < low) p[j + 1] = low; if ((p[j] - far) * side > 0) p[j] = far; }
}
/* Bir bedenin bütün kumaşlarını o ana getirir. list: kumaş tarifleri; at kalçaya göredir ve gövdeyle birlikte eğilir • p.gust: esinti (−1…1) */
export function settle(soul, list, p, hipX, hipY) {
  const { x, y, side, clock } = p, gust = p.gust || 0, cos = Math.cos(p.lean), sin = Math.sin(p.lean);
  const gone = soul.t < 0 ? 1 : clock - soul.t, fresh = soul.cloth.length !== list.length || gone < 0 || gone > 0.5 || Math.hypot(x - soul.x, y - soul.y) > FAR;
  while (soul.cloth.length < list.length) soul.cloth.push(chain()); soul.cloth.length = list.length;
  const steps = fresh ? 40 : Math.min(4, Math.round(gone / STEP)); if (!fresh && !steps) return;
  for (let k = 0; k < list.length; k++) {
    const s = list[k], c = soul.cloth[k], ax = x + side * (hipX + s.at[0] * cos - s.at[1] * sin), ay = y + hipY + s.at[0] * sin + s.at[1] * cos, gap = s.len / (KNOTS - 1);
    if (fresh) for (let i = 0; i < KNOTS; i++) { c.p[i * 2] = c.q[i * 2] = ax - side * i * gap * 0.3; c.p[i * 2 + 1] = c.q[i * 2 + 1] = ay + i * gap * 0.9; }
    for (let n = 1; n <= steps; n++) { const m = n / steps, t = clock - (steps - n) * STEP; sway(c, fresh ? ax : mix(c.p[0], ax, m), fresh ? ay : mix(c.p[1], ay, m), gap, y + GROUND + (s.drag || 0), (Math.sin(t * 2.1 + k * 1.7) * 0.035 + gust * 0.12) * (s.fly || 1), 0.24 * (s.weight || 1), -side * 0.05 * (s.back ?? 1), side, s.lay === 0 ? 1.5 : FAR); }
  }
  soul.t = clock; soul.x = x; soul.y = y; soul.side = side;
}
const L = new Float32Array(KNOTS * 2), R = new Float32Array(KNOTS * 2);
/* Zinciri kumaş gibi boyar: iki kenar, etek ucu ve kıvrımlar. s.w: her noktada yarı en • s.hem: uçtaki dişlerin boyu • wide: açılma */
export function drape(g, soul, k, s, pal, flash, x, y, side, clock, wide = 1) {
  const c = soul.cloth[k]; if (!c) return; const { p } = c, wave = s.wave ?? 1;
  for (let i = 0; i < KNOTS; i++) {
    const j = i * 2, a = Math.max(0, i - 1) * 2, b = Math.min(KNOTS - 1, i + 1) * 2, dx = (p[b] - p[a]) * side, dy = p[b + 1] - p[a + 1], d = Math.max(0.01, Math.hypot(dx, dy)), f = i / (KNOTS - 1), at = f * (s.w.length - 1), n = Math.min(s.w.length - 2, Math.floor(at)), w = mix(s.w[n], s.w[n + 1], at - n) * wide;
    const px = (p[j] - x) * side, py = p[j + 1] - y, rip = Math.sin(clock * 5 - i * 1.05 + k * 2) * f * 1.1 * wave, nx = dy / d, ny = -dx / d;
    L[j] = px - nx * (w + rip); L[j + 1] = py - ny * (w + rip) * 0.9; R[j] = px + nx * (w - rip); R[j + 1] = py + ny * (w - rip) * 0.9;
  }
  const low = GROUND + 1.4; for (let i = 0; i < KNOTS; i++) { const j = i * 2 + 1; if (L[j] > low) L[j] = low; if (R[j] > low) R[j] = low; } // uzun pelerin yere yayılır, taşın altına geçmez
  const z = (KNOTS - 1) * 2, ex = L[z] - L[z - 2] + R[z] - R[z - 2], ey = L[z + 1] - L[z - 1] + R[z + 1] - R[z - 1], e = Math.max(0.01, Math.hypot(ex, ey)), hx = ex / e, hy = ey / e, m = s.hem.length - 1;
  g.beginPath(); g.moveTo(L[0], L[1]); for (let i = 1; i < KNOTS - 1; i++) { const j = i * 2; g.quadraticCurveTo(L[j], L[j + 1], (L[j] + L[j + 2]) / 2, (L[j + 1] + L[j + 3]) / 2); }
  for (let i = 0; i <= m; i++) g.lineTo(mix(L[z], R[z], i / m) + hx * s.hem[i], Math.min(low + 1.2, mix(L[z + 1], R[z + 1], i / m) + hy * s.hem[i]));
  for (let i = KNOTS - 2; i > 0; i--) { const j = i * 2; g.quadraticCurveTo(R[j], R[j + 1], (R[j] + R[j - 2]) / 2, (R[j + 1] + R[j - 1]) / 2); } g.lineTo(R[0], R[1]); g.closePath();
  g.fillStyle = flash ? '#ffffff' : pal[s.fill]; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.2; g.stroke(); if (flash) return;
  /* Kıvrımlar: koyu oluklar, yanlarında bir açık sırt. */
  g.lineCap = 'round'; for (let q = 0; q < s.folds.length; q++) { const [u, key, width, from] = s.folds[q]; g.beginPath(); for (let i = from; i < KNOTS; i++) { const j = i * 2, fx = mix(L[j], R[j], u), fy = mix(L[j + 1], R[j + 1], u); if (i === from) g.moveTo(fx, fy); else g.lineTo(fx, fy); } g.strokeStyle = pal[key]; g.lineWidth = width; g.stroke(); }
  if (s.edge) { g.beginPath(); g.moveTo(L[2], L[3]); for (let i = 2; i < KNOTS - 1; i++) { const j = i * 2; g.quadraticCurveTo(L[j], L[j + 1], (L[j] + L[j + 2]) / 2, (L[j + 1] + L[j + 3]) / 2); } g.lineTo(L[z], L[z + 1]); g.strokeStyle = pal[s.edge]; g.lineWidth = 0.8; g.stroke(); }
  if (s.trim) { g.beginPath(); for (let i = 0; i <= m; i++) { const u = mix(0.05, 0.95, i / m), tx = mix(L[z], R[z], u) + hx * (s.hem[i] - 2), ty = mix(L[z + 1], R[z + 1], u) + hy * (s.hem[i] - 2); if (i) g.lineTo(tx, ty); else g.moveTo(tx, ty); } g.strokeStyle = pal[s.trim]; g.lineWidth = 1.2; g.stroke(); } g.lineCap = 'butt';
}

/* ==================== BEDEN ==================== */
/* Boş duruş. Çizen dosyalar tek bir duruş nesnesini her karede yeniden doldurur.
   side, rear: baktığı yan ve sırtını dönmesi • lean: gövdenin öne eğimi (radyan) • sink: dizlerin çöküşü • push: kalçanın ileri kayması • hx, hy, ang: silahlı el ve silahın açısı
   two: öteki elin kabzadaki uzaklığı (0: serbest) • ox, oy: serbest elin yeri • up: silah gövdenin arkasında • walk, move: adım • wide: ayakların açıklığı • nod: başın eğimi • kneel: arka dizin yere inişi • wrap, wrapped: serbest kolun sargısı ve ne kadar sarılı olduğu • front: serbest kol gövdenin önünde • armed: elinde silah var
   kol: silah gövdenin arkasında kalsa da onu tutan kol öndedir • tool: elindeki kısa bir alettir (çekiç); kolun, omuzluğun ve gövdenin önünde çizilir • sling(g, p): sırtta asılı silahı çizer • len: silahın görünen boyu (1 tam) */
export const still = () => ({ side: 1, rear: false, lean: 0, sink: 0, push: 0, hx: 10, hy: -6, ang: 0.3, two: 0, ox: -8, oy: -2, up: false, walk: 0, move: 0, wide: 1, nod: 0, bob: 0, whirl: 0, pull: 0, oang: 0, flash: false, clock: 0, x: 0, y: 0, soul: null, bare: false, kneel: 0, wrap: null, wrapped: 0, front: false, armed: true, kol: false, tool: false, sling: null, len: 1 });
/* rig: { b: ölçüler, torso, head: [ön, sırt], pad, upper, fore, thigh, shin, cloth: [ön, sırt] kumaş tarifleri, front: gövdenin önünde duran kumaşın sırası }
   spare: serbest elin taşıdığı parçayı çizer; over ise gövdenin önünde • front: göğsün önünde asılı parça • b.jut: başın öne çıkması
   hold(g, arm, flash, p): silahı elin yerinde ve açısında çizer; eli boşsa null */
export function figure(g, rig, pal, p, hold, arm) {
  const { b } = rig, { flash, rear } = p, face = rear ? 1 : 0, hipX = p.push, hipY = b.hip + p.sink * 4 + p.bob, cos = Math.cos(p.ang), turn = clamp(p.hx / 14, -1, 1);
  const c = Math.cos(p.lean), s = Math.sin(p.lean), sh = b.sh * mix(0.74, 1, Math.abs(turn)) * (turn < -0.2 ? -1 : 1), top = b.top, ax = hipX + sh * c - top * s, ay = hipY + sh * s + top * c, fx = hipX - sh * c - top * s, fy = hipY - sh * s + top * c, nx = hipX - b.neck * s + (b.jut || 0) * (rear ? 0.3 : 1), ny = hipY + b.neck * c;
  const list = rig.cloth[face], { soul, clock } = p; if (soul) settle(soul, list, p, hipX, hipY);
  g.save(); g.lineJoin = 'round'; g.scale(p.side, 1);
  const cloth = lay => { if (soul) for (let k = 0; k < list.length; k++) if (list[k].lay === lay) drape(g, soul, k, list[k], pal, flash, p.x, p.y, p.side, clock, 1 + p.whirl * 0.5); };
  /* Silahlı kol: omuzdan ele; iki elliyse öteki el de kabzadadır. */
  const steel = () => { if (hold) { g.save(); g.translate(p.hx, p.hy); g.rotate(p.ang); if (cos < 0) g.scale(1, -1); if (p.len !== 1) g.scale(p.len, 1); hold(g, arm, flash, p); g.restore(); } };
  const turned = cos < -0.3 || p.hy - ay > 8 && Math.abs(p.hx - ax) < 9 ? -1 : 1, main = (bare = false) => {
    if (p.two) { const ox = p.hx - cos * p.two, oy = p.hy - Math.sin(p.ang) * p.two; reach(g, rig, pal, flash, fx, fy, ox, oy, 1); }
    if (!bare) steel();
    reach(g, rig, pal, flash, ax, ay, p.hx, p.hy, turned); if (rig.pad) pad(g, rig, pal, flash, ax, ay, p.lean, sh > 0 ? 1 : -1);
  };
  const spare = () => { if (rig.spare && !p.bare) { g.save(); g.translate(p.ox, p.oy); g.rotate(p.oang); rig.spare(g, arm, flash, p); g.restore(); } };
  const over = (rig.over || p.front) && !rear, left = () => { if (rig.under) { spare(); reach(g, rig, pal, flash, fx, fy, p.ox, p.oy, 1); } else { reach(g, rig, pal, flash, fx, fy, p.ox, p.oy, 1); if (p.wrapped > 0) bind(g, rig, pal, p, fx, fy); spare(); } };
  const slung = () => { g.save(); g.translate(hipX, b.hip + p.bob); g.rotate(p.lean); p.sling(g, p); g.restore(); }, ahead = p.up && p.kol && !rear;
  cloth(0); if (p.sling && !rear) slung(); if (ahead) steel(); else if (p.up) main();
  leg(g, rig, pal, p, hipX, hipY, 1); leg(g, rig, pal, p, hipX, hipY, -1);
  if (!p.two && !over) left();
  g.save(); g.translate(hipX, hipY); g.rotate(p.lean); stamp(g, rig.torso[face], pal, flash); if (rig.front && !rear) stamp(g, rig.front, pal, flash); g.restore();
  if (!p.two || p.up) { if (rig.pad) pad(g, rig, pal, flash, fx, fy, p.lean, sh > 0 ? -1 : 1); }
  cloth(1); if (p.sling && rear) slung();
  g.save(); g.translate(nx, ny); g.rotate(p.lean * 0.45 + p.nod); stamp(g, rig.head[face], pal, flash); g.restore(); cloth(2);
  if (!p.up) { main(p.tool); if (p.two && rig.pad) pad(g, rig, pal, flash, fx, fy, p.lean, sh > 0 ? -1 : 1); }
  if (ahead) main(true); if (!p.two && over) left(); if (p.tool && !p.up) { steel(); fist(g, rig, pal, flash, ax, ay, p.hx, p.hy, turned); } g.restore();
}
function reach(g, rig, pal, flash, x1, y1, x2, y2, dir) { const { b } = rig, j = bend(x1, y1, x2, y2, b.arm, b.fore, dir), jx = j.x, jy = j.y; bone(g, rig.upper, pal, flash, x1, y1, jx, jy, 10, b.thick); bone(g, rig.fore, pal, flash, jx, jy, x2, y2, 10, b.thick); }
/* Parmaklar sapın üstündedir: önkolun yalnızca eli, aletin önüne bir kez daha çizilir. */
function fist(g, rig, pal, flash, x1, y1, x2, y2, dir) { const { b } = rig, j = bend(x1, y1, x2, y2, b.arm, b.fore, dir), jx = j.x, jy = j.y; g.save(); g.beginPath(); g.arc(x2, y2, 4.6, 0, Math.PI * 2); g.clip(); bone(g, rig.fore, pal, flash, jx, jy, x2, y2, 10, b.thick); g.restore(); }
/* Sargı serbest kolun üstüne, bilekten omuza doğru sarılır. */
function bind(g, rig, pal, p, x, y) { const { b } = rig, j = bend(x, y, p.ox, p.oy, b.arm, b.fore, 1), jx = j.x, jy = j.y, a = g.globalAlpha; g.globalAlpha = a * Math.min(1, p.wrapped * 1.6); bone(g, p.wrap, pal, p.flash, jx, jy, p.ox, p.oy, 10, b.thick * 1.06); if (p.wrapped > 0.5) bone(g, p.wrap, pal, p.flash, mix(jx, x, 0.5), mix(jy, y, 0.5), jx, jy, 10, b.thick); g.globalAlpha = a; }
function pad(g, rig, pal, flash, x, y, lean, dir) { g.save(); g.translate(x, y); g.rotate(lean * 0.6); const k = rig.b.pad; g.scale(dir < 0 ? -k : k, k); stamp(g, rig.pad, pal, flash); g.restore(); }
/* Bir bacak: kalçadan dize, dizden bileğe. s: 1 ön, −1 arka ayak */
function leg(g, rig, pal, p, hipX, hipY, s) {
  const { b } = rig, a = p.walk + (s > 0 ? Math.PI : 0), step = Math.sin(a) * p.move, raise = Math.max(0, Math.cos(a)) * p.move, sx = hipX + s * b.hips, fx = mix(hipX * 0.35 + s * b.stance * p.wide, hipX * 0.6 + s * 1.6 + step * b.stride, p.move) + p.kneel * (s < 0 ? -9 + b.stance : 1.5), fy = GROUND - (s > 0 ? 0.9 : 0) - b.ankle - raise * 4.6, j = bend(sx, hipY, fx, fy, b.thigh, b.shin, -1), jx = j.x, jy = j.y;
  bone(g, rig.thigh, pal, p.flash, sx, hipY, jx, jy, 10, b.thick); bone(g, rig.shank, pal, p.flash, jx, jy, fx, fy, 10, b.thick);
  g.save(); g.translate(fx, fy); g.rotate(raise * 0.5 * (step < 0 ? 1 : -0.4)); g.scale(b.thick, 1); stamp(g, rig.foot, pal, p.flash); g.restore();
}
