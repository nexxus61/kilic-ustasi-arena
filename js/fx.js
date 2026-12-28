/* ============================================================================
 * fx.js — Sabit kapasiteli parçacık havuzu ve kostümlere özgü efektler (temas,
 * atılma, yetenek). Savaş da mağaza vitrini de aynı fonksiyonları kullanır.
 * Yalnızca data.js ve draw-kit.js'i import eder; oyun durumuna dokunmaz.
 * ==========================================================================*/
import { SKINS } from './data.js';
import { TAU, glow } from './draw-kit.js';

/* Parçacık türleri. ADD'den büyük olanlar ışık gibi toplanarak çizilir. */
export const P = { SMOKE: 0, SHARD: 1, LEAF: 2, PETAL: 3, CHUNK: 4, RIFT: 5, DUST: 6, GLOW: 7, SPARK: 8, STAR: 9, RING: 10, ZAP: 11 };
const ADD = P.GLOW;

/* Nesneler bir kez ayrılır; doluysa en eski yuvalardan biri yeniden kullanılır, dizi hiç büyümez. */
export class FxPool {
  constructor(capacity) {
    this.items = Array.from({ length: capacity }, () => ({
      kind: 0, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, col: '#ffffff', r: 1, grow: 0, rot: 0, vr: 0, drag: 0, grav: 0,
      img: null, sx: 0, sy: 0, sw: 0, sh: 0
    }));
    this.n = 0; this.next = 0;
    this.limit = capacity; this.mult = 1; this.plain = false;
  }
  /* Grafik ayarı: etkin üst sınır, efekt başına yoğunluk; plain: yetenekler tek net etki halkasıyla gösterilir. */
  tune(limit, mult, plain = false) {
    this.limit = Math.min(this.items.length, limit); this.mult = mult; this.plain = plain;
    if (this.n > this.limit) this.n = this.limit;
  }
  clear() { this.n = 0; }
  spawn(kind, x, y, vx, vy, life, col, r) {
    const p = this.n < this.limit ? this.items[this.n++] : this.items[this.next = (this.next + 1) % this.limit];
    p.kind = kind; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.life = p.max = life; p.col = col; p.r = r;
    p.grow = 0; p.rot = 0; p.vr = 0; p.drag = 0; p.grav = 0; p.img = null;
    return p;
  }
  count(n) { return Math.max(1, Math.round(n * this.mult)); }
  update(dt) {
    const { items } = this;
    for (let i = this.n - 1; i >= 0; i--) {
      const p = items[i];
      p.life -= dt;
      if (p.life <= 0) { items[i] = items[--this.n]; items[this.n] = p; continue; }
      const k = p.drag ? Math.max(0, 1 - p.drag * dt) : 1;
      p.vx *= k; p.vy = p.vy * k + p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.r += p.grow * dt; p.rot += p.vr * dt;
    }
  }
  /* İki geçiş: önce opak parçalar, sonra ışıklar. Karışım kipi karede yalnızca bir kez değişir.
   * v.k varsa (savaş) ekran dışındaki parçacık çizilmez; yoksa (vitrin) dönüşüm tuvalden okunur. */
  draw(c, v) {
    if (!this.n) return;
    if (v.k) { base.k = v.k; base.x = v.ox; base.y = v.oy; base.l = v.span[0]; base.r = v.span[1]; base.t = v.top; base.b = v.bottom; }
    else { const m = c.getTransform(); base.k = m.a; base.x = m.e; base.y = m.f; base.l = base.t = -Infinity; base.r = base.b = Infinity; }
    const { items, n } = this;
    for (let i = 0; i < n; i++) if (items[i].kind < ADD && seen(items[i])) drawParticle(c, items[i], v.light);
    if (v.light) c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) if (items[i].kind >= ADD && seen(items[i])) drawParticle(c, items[i], v.light);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }
}
const base = { k: 1, x: 0, y: 0, l: 0, r: 0, t: 0, b: 0 }; // çizilen sahnenin dönüşümü ve görünen alanı
function seen(p) {
  const pad = p.r + 30;
  return p.x > base.l - pad && p.x < base.r + pad && p.y > base.t - pad && p.y < base.b + pad;
}
/* Dönen küçük parçalar tek adımda yerleştirilir: save/translate/rotate/restore dörtlüsünden ucuzdur. */
function place(c, p, s) {
  const k = base.k * s, a = Math.cos(p.rot) * k, b = Math.sin(p.rot) * k;
  c.setTransform(a, b, -b, a, base.x + p.x * base.k, base.y + p.y * base.k);
}
function unplace(c) { c.setTransform(base.k, 0, 0, base.k, base.x, base.y); }

/* Birim yarıçaplı biçimler bir kez kurulur. */
const SHAPE = {
  [P.STAR]: shape(q => { for (let k = 0; k < 8; k++) { const a = k * TAU / 8, r = k % 2 ? 0.24 : 1; q.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }),
  [P.SHARD]: shape(q => { q.moveTo(1, 0); q.lineTo(-0.6, 0.6); q.lineTo(-0.35, -0.7); }),
  [P.LEAF]: shape(q => { q.moveTo(-1, 0); q.quadraticCurveTo(0, -0.8, 1, 0); q.quadraticCurveTo(0, 0.8, -1, 0); }),
  [P.PETAL]: shape(q => q.ellipse(0, 0, 1, 0.55, 0, 0, TAU))
};
function shape(draw) { const q = new Path2D(); draw(q); q.closePath(); return q; }

function drawParticle(c, p, light) {
  const t = p.life / p.max, r = Math.max(0.1, p.r);
  switch (p.kind) {
    case P.GLOW:
      if (light) { c.globalAlpha = t; glow(c, p.x, p.y, r * (0.5 + t * 0.5), p.col); break; }
      c.globalAlpha = t * 0.7; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, Math.min(16, r * 0.4), 0, TAU); c.fill(); break; // sade ayar: ışıma yerine küçük benek
    case P.SMOKE:
      if (light) { c.globalAlpha = t * 0.5; glow(c, p.x, p.y, r * (1.6 - t * 0.6), p.col); break; }
      c.globalAlpha = t * 0.3; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, r * 0.6, 0, TAU); c.fill(); break;
    case P.DUST:
      c.globalAlpha = t * 0.8; c.fillStyle = p.col;
      c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill(); break;
    case P.SPARK:
      c.globalAlpha = Math.min(1, t * 1.6); c.strokeStyle = p.col; c.lineWidth = r;
      c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.055, p.y - p.vy * 0.055); c.stroke(); break;
    case P.RING:
      c.globalAlpha = t * 0.85; c.strokeStyle = p.col; c.lineWidth = 1 + t * 6;
      c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.stroke(); break;
    case P.ZAP: { // rot: yön, r: uzunluk; kırıklar sw'den türetilir (kareden kareye titremez)
      const nx = -Math.sin(p.rot), ny = Math.cos(p.rot), dx = Math.cos(p.rot) * r, dy = Math.sin(p.rot) * r, k = p.sw;
      c.globalAlpha = t; c.strokeStyle = p.col; c.lineWidth = 1 + t * 2;
      c.beginPath(); c.moveTo(p.x, p.y);
      c.lineTo(p.x + dx * 0.3 + nx * k, p.y + dy * 0.3 + ny * k);
      c.lineTo(p.x + dx * 0.55 - nx * k * 0.8, p.y + dy * 0.55 - ny * k * 0.8);
      c.lineTo(p.x + dx, p.y + dy); c.stroke(); break;
    }
    case P.RIFT: // boyut yarığı: incelip kapanan mercek
      c.globalAlpha = Math.min(1, t * 1.5);
      place(c, p, 1);
      c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.34 * t, r, 0); c.quadraticCurveTo(0, r * 0.34 * t, -r, 0);
      c.fillStyle = '#0c0616'; c.fill(); c.strokeStyle = p.col; c.lineWidth = 2; c.stroke();
      unplace(c); break;
    case P.CHUNK:
      c.globalAlpha = Math.min(1, t * 2);
      place(c, p, r); c.drawImage(p.img, p.sx, p.sy, p.sw, p.sh, -0.5, -0.5, 1, 1); unplace(c); break;
    default: // STAR, SHARD, LEAF, PETAL
      c.globalAlpha = p.kind === P.STAR ? t : Math.min(1, t * 2);
      c.fillStyle = p.col;
      place(c, p, p.kind === P.STAR ? r * (0.4 + t * 0.6) : r); c.fill(SHAPE[p.kind]); unplace(c);
  }
}

/* ==================== YAYICILAR ==================== */
const rnd = (lo, hi) => lo + Math.random() * (hi - lo);

/* Her yöne dağılan parçalar. */
export function burst(fx, kind, x, y, col, n, speed, life, r) {
  for (let i = fx.count(n); i > 0; i--) {
    const a = Math.random() * TAU, s = rnd(0.35, 1.1) * speed;
    const p = fx.spawn(kind, x, y, Math.cos(a) * s, Math.sin(a) * s, life * rnd(0.7, 1.2), col, r * rnd(0.7, 1.3));
    p.drag = 3; p.rot = a; p.vr = rnd(-9, 9);
  }
}
/* Darbe yönünde yelpaze gibi saçılan parçalar. */
function spray(fx, kind, x, y, a, spread, col, n, speed, life, r, grav = 0) {
  for (let i = fx.count(n); i > 0; i--) {
    const b = a + rnd(-spread, spread), s = rnd(0.45, 1.15) * speed;
    const p = fx.spawn(kind, x, y, Math.cos(b) * s, Math.sin(b) * s, life * rnd(0.7, 1.2), col, r * rnd(0.7, 1.3));
    p.drag = 2.6; p.rot = b; p.vr = rnd(-10, 10); p.grav = grav;
  }
}
export function ring(fx, x, y, from, to, life, col) { fx.spawn(P.RING, x, y, 0, 0, life, col, from).grow = (to - from) / life; }
function flash(fx, x, y, r, col) { const p = fx.spawn(P.STAR, x, y, 0, 0, 0.16, col, r); p.rot = Math.random() * TAU; }
function rift(fx, x, y, a, r, col, life = 0.3) { fx.spawn(P.RIFT, x, y, 0, 0, life, col, r).rot = a; }
function zaps(fx, x, y, n, len, col) {
  for (let i = fx.count(n); i > 0; i--) {
    const p = fx.spawn(P.ZAP, x, y, 0, 0, rnd(0.12, 0.22), col, len * rnd(0.7, 1.2));
    p.rot = Math.random() * TAU; p.sw = rnd(-9, 9);
  }
}

/* ==================== KOSTÜM TEMASLARI ==================== */
/* Kılıcın değdiği anda, darbe yönünde (a) çıkan patlama. lv: 1…5 yoğunluk; q: tek vuruştaki kalabalıkta seyreltme. */
const IMPACTS = [
  (fx, sk, x, y, a, m) => { // Acemi: toz ve taş
    spray(fx, P.SMOKE, x, y, a, 0.9, '#b8a58c', 3 * m, 90, 0.4, 12);
    spray(fx, P.SPARK, x, y, a, 0.5, '#e6e0d6', 3 * m, 260, 0.2, 2);
    spray(fx, P.DUST, x, y, a, 1, '#8f8069', 2 * m, 150, 0.35, 2, 380);
  },
  (fx, sk, x, y, a, m) => { // Demir: çelik kıvılcımı
    spray(fx, P.SPARK, x, y, a, 0.42, '#ffffff', 5 * m, 430, 0.22, 2.4);
    spray(fx, P.SPARK, x, y, a, 0.9, sk.fx, 5 * m, 300, 0.26, 2);
    ring(fx, x, y, 5, 26 + 5 * m, 0.18, sk.fx);
  },
  (fx, sk, x, y, a, m) => { // Samuray: kan ve sakura yaprağı
    spray(fx, P.SPARK, x, y, a, 0.32, sk.fx, 6 * m, 460, 0.24, 3);
    spray(fx, P.PETAL, x, y, a, 1.1, sk.fx2, 5 * m, 190, 0.75, 4, 60);
    rift(fx, x, y, a + 1.2, 20 + 5 * m, sk.fx, 0.16);
  },
  (fx, sk, x, y, a, m) => { // Avcı: yaprak ve rüzgâr
    spray(fx, P.LEAF, x, y, a, 1, sk.fx, 5 * m, 230, 0.7, 5.5, 40);
    spray(fx, P.LEAF, x, y, a, 1.3, sk.fx2, 2 * m, 180, 0.8, 4.5, 40);
    spray(fx, P.SPARK, x, y, a, 0.5, sk.fx2, 4 * m, 340, 0.24, 2);
  },
  (fx, sk, x, y, a, m) => { // Fırtına: elektrik dalları
    zaps(fx, x, y, 4 * m, 34, sk.fx); zaps(fx, x, y, 2 * m, 26, sk.fx2);
    spray(fx, P.SPARK, x, y, a, 1.2, sk.fx2, 4 * m, 380, 0.2, 2);
    fx.spawn(P.GLOW, x, y, 0, 0, 0.18, sk.fx, 30 + 6 * m);
  },
  (fx, sk, x, y, a, m) => { // Cehennem: alev ve kor
    spray(fx, P.GLOW, x, y, a, 0.9, sk.fx, 6 * m, 190, 0.45, 13, -190);
    spray(fx, P.GLOW, x, y, a, 0.6, sk.fx2, 3 * m, 150, 0.34, 9, -160);
    spray(fx, P.SPARK, x, y, a, 1, sk.fx2, 5 * m, 340, 0.4, 2.2, 260);
    spray(fx, P.SMOKE, x, y, a, 1, '#2a1616', 1.6 * m, 60, 0.6, 14, -60);
  },
  (fx, sk, x, y, a, m) => { // Gölge: karanlık duman ve yarık
    spray(fx, P.SMOKE, x, y, a, 1.3, '#3b1466', 4 * m, 110, 0.55, 16);
    rift(fx, x, y, a + rnd(-0.6, 0.6), 24 + 6 * m, sk.fx2, 0.26);
    spray(fx, P.SHARD, x, y, a, 0.8, sk.fx, 5 * m, 280, 0.4, 4.5);
    spray(fx, P.SPARK, x, y, a, 0.5, sk.fx2, 3 * m, 380, 0.22, 2.4);
  },
  (fx, sk, x, y, a, m) => { // Kozmik: yıldız tozu
    spray(fx, P.STAR, x, y, a, 1.1, sk.fx, 4 * m, 220, 0.5, 7);
    spray(fx, P.STAR, x, y, a, 1.4, sk.fx2, 3 * m, 170, 0.6, 5.5);
    fx.spawn(P.GLOW, x, y, 0, 0, 0.24, '#7c5cff', 34 + 6 * m);
    ring(fx, x, y, 26 + 6 * m, 4, 0.2, sk.fx);
  },
  (fx, sk, x, y, a, m) => { // Ejder: altın alev ve pul
    spray(fx, P.GLOW, x, y, a, 0.8, sk.fx, 6 * m, 220, 0.42, 14, -120);
    spray(fx, P.GLOW, x, y, a, 0.5, sk.fx2, 4 * m, 260, 0.36, 11);
    spray(fx, P.SHARD, x, y, a, 0.9, '#fff3b0', 4 * m, 300, 0.45, 4.5, 260);
    ring(fx, x, y, 6, 34 + 7 * m, 0.2, sk.fx);
  },
  (fx, sk, x, y, a, m) => { // Hiçlik: içe çöken yarık ve prizma kırıkları
    rift(fx, x, y, a + rnd(-0.5, 0.5), 30 + 7 * m, sk.fx, 0.32);
    rift(fx, x, y, a + Math.PI / 2, 18 + 4 * m, sk.fx2, 0.26);
    spray(fx, P.SHARD, x, y, a, 1.1, sk.fx, 4 * m, 300, 0.45, 5);
    spray(fx, P.SHARD, x, y, a, 1.1, sk.fx2, 4 * m, 260, 0.5, 5);
    spray(fx, P.STAR, x, y, a, 1.4, '#ffffff', 3 * m, 200, 0.4, 5);
    ring(fx, x, y, 44 + 6 * m, 6, 0.24, sk.fx2);
  }
];
const density = lv => 0.62 + lv * 0.17; // Sv. 1: 0,79 → Sv. 5: 1,47

export function impact(fx, id, lv, x, y, a, crit, q = 1) {
  const sk = SKINS[id], m = density(lv) * q;
  if (fx.plain) { // sade ayar: darbe yönünde iki kıvılcım; kritik yine yıldız ve halkayla ayrılır
    spray(fx, P.SPARK, x, y, a, 0.6, sk.fx, 6, 360, 0.22, 3);
    if (crit) { flash(fx, x, y, 26, '#ffffff'); ring(fx, x, y, 8, 50, 0.2, '#ffe89e'); }
    return;
  }
  IMPACTS[id](fx, sk, x, y, a, m);
  if (crit) {
    flash(fx, x, y, 28 + lv * 2, '#ffffff');
    ring(fx, x, y, 8, 52 + lv * 4, 0.22, '#ffe89e');
    spray(fx, P.SPARK, x, y, a, 0.7, '#ffe89e', 6 * q, 480, 0.28, 3);
  }
  if (lv >= 5 && q === 1) flash(fx, x, y, 20, sk.fx2); // Usta kademesi: her temasta ikinci parlama
}

/* Atılmanın başında ve sürerken (her karede n küçük) bırakılan iz. */
const DASH_KIND = [P.SMOKE, P.SPARK, P.PETAL, P.LEAF, P.SPARK, P.GLOW, P.SMOKE, P.STAR, P.GLOW, P.SHARD];
const DASH_COL = [['#b8a58c', '#8f8069'], ['#ffffff', '#7ecbff'], ['#ffb3c1', '#ff4b5c'], ['#a8ff78', '#3cd070'], ['#fff275', '#48d1ff'],
  ['#ff5500', '#ffdd33'], ['#4c1d95', '#b06cff'], ['#60f5ff', '#ff7ae5'], ['#ffbe2e', '#ff5924'], ['#e879f9', '#38bdf8']];
const DASH_R = [13, 2.4, 4.5, 6, 2.4, 13, 17, 6, 14, 6];
export function dashTrail(fx, id, lv, x, y, a, n) {
  const back = a + Math.PI, [c1, c2] = DASH_COL[id], m = density(lv) * n;
  spray(fx, DASH_KIND[id], x, y, back, 0.55, c1, 2 * m, 150, 0.42, DASH_R[id]);
  spray(fx, DASH_KIND[id], x, y, back, 0.8, c2, 1.4 * m, 110, 0.5, DASH_R[id] * 0.8);
  if (id === 4 && n >= 1) zaps(fx, x, y, 2, 30, '#fff275');
}
export function dashStart(fx, id, lv, x, y, a) {
  dashTrail(fx, id, lv, x, y, a, 3);
  if (id >= 6) rift(fx, x, y, a + Math.PI / 2, 26 + lv * 3, SKINS[id].fx2, 0.34); // boyut yırtan kostümler
  else ring(fx, x, y + 8, 6, 34 + lv * 3, 0.22, SKINS[id].fx);
}

/* Özel yeteneğin tetiklendiği andaki büyük efekt. R: gerçek etki alanı; gördüğün alan vurduğu alandır. */
export function procFx(fx, id, lv, x, y, a, R) {
  const sk = SKINS[id], m = density(lv);
  if (fx.plain) { // sade ayar: gerçek alanı gösteren tek halka ve merkezde kısa parlama
    ring(fx, x, y, R > 0 ? R * 0.35 : 10, R || 54, 0.32, sk.fx); flash(fx, x, y, 34, sk.fx2);
    return;
  }
  switch (id) {
    case 0:
      spray(fx, P.SMOKE, x, y, a, 0.8, '#b8a58c', 6 * m, 190, 0.5, 17);
      spray(fx, P.DUST, x, y, a, 0.8, '#8f8069', 4 * m, 230, 0.4, 2.6, 380); break;
    case 1:
      ring(fx, x, y, 12, R, 0.28, sk.fx); ring(fx, x, y, 4, R * 0.7, 0.24, '#ffffff');
      burst(fx, P.SPARK, x, y, '#ffffff', 10 * m, 460, 0.26, 2.4); break;
    case 2:
      spray(fx, P.PETAL, x, y, a, 0.8, sk.fx2, 9 * m, 330, 0.8, 5, 50);
      spray(fx, P.SPARK, x, y, a, 0.7, sk.fx, 8 * m, 520, 0.26, 3.4); break;
    case 3:
      burst(fx, P.LEAF, x, y, sk.fx, 8 * m, 240, 0.6, 6); ring(fx, x, y, 8, 52, 0.25, sk.fx2); break;
    case 4:
      zaps(fx, x, y, 7 * m, 52, sk.fx2); zaps(fx, x, y, 5 * m, 40, sk.fx); flash(fx, x, y, 40, '#ffffff');
      fx.spawn(P.GLOW, x, y, 0, 0, 0.26, sk.fx, 70); break;
    case 5:
      ring(fx, x, y, 14, R, 0.3, sk.fx); burst(fx, P.GLOW, x, y, sk.fx, 14 * m, R * 2, 0.45, 20);
      burst(fx, P.SPARK, x, y, sk.fx2, 14 * m, R * 3.4, 0.45, 2.8);
      fx.spawn(P.GLOW, x, y, 0, 0, 0.3, sk.fx2, R * 0.8); break;
    case 6:
      rift(fx, x, y, a, 46 + lv * 5, sk.fx2, 0.36); burst(fx, P.SMOKE, x, y, '#3b1466', 8 * m, 170, 0.6, 22);
      burst(fx, P.SHARD, x, y, sk.fx, 8 * m, 330, 0.45, 5); flash(fx, x, y, 46, sk.fx2); break;
    case 7:
      ring(fx, x, y, 10, R, 0.34, sk.fx); ring(fx, x, y, 10, R * 0.72, 0.3, sk.fx2);
      burst(fx, P.STAR, x, y, sk.fx, 11 * m, R * 2.1, 0.6, 8); burst(fx, P.STAR, x, y, sk.fx2, 9 * m, R * 1.6, 0.65, 7);
      fx.spawn(P.GLOW, x, y, 0, 0, 0.34, '#7c5cff', R * 0.9); break;
    case 8:
      ring(fx, x, y, 14, R, 0.32, sk.fx); ring(fx, x, y, 8, R * 0.8, 0.28, sk.fx2);
      burst(fx, P.GLOW, x, y, sk.fx, 16 * m, R * 2.2, 0.5, 24); burst(fx, P.GLOW, x, y, sk.fx2, 10 * m, R * 1.7, 0.5, 20);
      burst(fx, P.SHARD, x, y, '#fff3b0', 8 * m, R * 2.4, 0.5, 5.5);
      fx.spawn(P.GLOW, x, y, 0, 0, 0.36, '#fff3b0', R); break;
    case 9:
      ring(fx, x, y, 14, R, 0.36, sk.fx); ring(fx, x, y, R, 10, 0.3, sk.fx2); ring(fx, x, y, 6, R * 0.7, 0.3, '#ffffff');
      for (let i = 0; i < 4; i++) rift(fx, x, y, a + i * Math.PI / 4, R * 0.7, i % 2 ? sk.fx2 : sk.fx, 0.42);
      burst(fx, P.SHARD, x, y, sk.fx, 10 * m, R * 2.3, 0.6, 7); burst(fx, P.SHARD, x, y, sk.fx2, 10 * m, R * 2, 0.6, 7);
      burst(fx, P.STAR, x, y, '#ffffff', 8 * m, R * 1.8, 0.55, 7); break;
  }
}
/* Yıldız Çöküşü'nün çekim anı: halka içe kapanır. */
export function gatherFx(fx, id, x, y, R) {
  const sk = SKINS[id];
  ring(fx, x, y, R, 12, 0.26, sk.fx); ring(fx, x, y, R * 0.7, 6, 0.26, sk.fx2);
  for (let i = fx.count(10); i > 0; i--) {
    const a = Math.random() * TAU;
    fx.spawn(P.STAR, x + Math.cos(a) * R, y + Math.sin(a) * R, -Math.cos(a) * R * 3.4, -Math.sin(a) * R * 3.4, 0.27, i % 2 ? sk.fx : sk.fx2, 6);
  }
}
/* Yankı darbesi: aynı yere bir an sonra düşen küçük yarık. */
export function echoFx(fx, id, x, y, a) {
  rift(fx, x, y, a + rnd(-1, 1), 26, SKINS[id].fx2, 0.22);
  burst(fx, P.SHARD, x, y, SKINS[id].fx, 3, 190, 0.3, 4);
}
/* Yanan rakibin üstündeki alev; her karede değil, aralıklarla çağrılır. */
export function burnFx(fx, x, y, r) {
  const p = fx.spawn(P.GLOW, x + rnd(-r, r) * 0.7, y + rnd(-r, r * 0.4), rnd(-12, 12), -70, 0.4, Math.random() < 0.6 ? '#ff5500' : '#ffdd33', 9);
  p.grav = -60;
}

/* Yenilen rakip: gövde görüntüsü 6 parçaya ayrılıp savrulur. img yoksa yalnızca kırıklar çıkar. */
export function shatter(fx, img, x, y, size, col, col2, a, big) {
  const cols = 2, rows = 3, power = big ? 300 : 190;
  if (img) {
    const w = img.width / cols, h = img.height / rows;
    for (let i = 0; i < cols * rows; i++) {
      const gx = i % cols, gy = Math.floor(i / cols), b = Math.atan2(gy - 1, gx - 0.5) + rnd(-0.3, 0.3);
      const p = fx.spawn(P.CHUNK, x + (gx - 0.5) * size * 0.4, y + (gy - 1) * size * 0.3,
        Math.cos(b) * power * rnd(0.5, 1) + Math.cos(a) * 120, Math.sin(b) * power * rnd(0.5, 1) + Math.sin(a) * 120 - 60, big ? 0.85 : 0.55, col, size * 0.48);
      p.img = img; p.sx = gx * w; p.sy = gy * h; p.sw = w; p.sh = h; p.vr = rnd(-9, 9); p.grav = 420; p.drag = 1.2;
    }
  }
  burst(fx, P.SHARD, x, y, col, big ? 18 : 6, power * 1.3, 0.5, big ? 7 : 5);
  burst(fx, P.SHARD, x, y, col2, big ? 12 : 4, power, 0.55, big ? 6 : 4);
  ring(fx, x, y, size * 0.2, size * (big ? 2 : 1.1), 0.3, col);
  fx.spawn(P.GLOW, x, y, 0, 0, 0.22, '#ffffff', size * 0.8);
  if (big) { ring(fx, x, y, 10, size * 3, 0.55, '#ffe89e'); burst(fx, P.STAR, x, y, '#ffe89e', 14, 360, 0.7, 9); }
}

/* Kılıç Çarpışması: iki kılıcın buluştuğu noktada çelik patlaması. a: aynadan oyuncuya yön; kıvılcımlar iki yana saçılır. */
export function clashFx(fx, x, y, a) {
  flash(fx, x, y, 58, '#ffffff'); flash(fx, x, y, 40, '#ffe89e');
  fx.spawn(P.GLOW, x, y, 0, 0, 0.26, '#ffe89e', 88);
  ring(fx, x, y, 8, 96, 0.28, '#ffffff'); ring(fx, x, y, 4, 60, 0.22, '#ffd76a');
  for (const side of [Math.PI / 2, -Math.PI / 2]) {
    spray(fx, P.SPARK, x, y, a + side, 0.7, '#ffffff', 9, 620, 0.34, 3);
    spray(fx, P.SPARK, x, y, a + side, 1.1, '#ffd76a', 9, 430, 0.42, 2.4, 420);
  }
}

/* ==================== ŞİMŞEK ==================== */
/* İki nokta arasında kırıklı şerit; süresi dolana kadar aynı kırıklarla söner. Köşelerin dik yönü (nx, ny) bir kez
 * hesaplanır: şerit her karede kalın çizgi yerine tek dolguyla çizilir. */
export function makeBolt(a, b, col, width = 1) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  const segs = Math.max(4, Math.round(len / 26)), px = -dy / len, py = dx / len, n = segs + 1;
  const x = new Float32Array(n), y = new Float32Array(n), nx = new Float32Array(n), ny = new Float32Array(n);
  x[0] = a.x; y[0] = a.y; x[segs] = b.x; y[segs] = b.y;
  for (let i = 1; i < segs; i++) {
    const t = i / segs, off = (Math.random() - 0.5) * 30;
    x[i] = a.x + dx * t + px * off; y[i] = a.y + dy * t + py * off;
  }
  for (let i = 0; i < n; i++) {
    const p = Math.max(0, i - 1), q = Math.min(segs, i + 1), ex = x[q] - x[p], ey = y[q] - y[p], l = Math.hypot(ex, ey) || 1;
    nx[i] = -ey / l; ny[i] = ex / l;
  }
  return { x, y, nx, ny, n, col, width, life: 0.26, maxLife: 0.26 };
}
function strip(c, b, half) {
  const { x, y, nx, ny, n } = b;
  c.beginPath(); c.moveTo(x[0] + nx[0] * half, y[0] + ny[0] * half);
  for (let i = 1; i < n; i++) c.lineTo(x[i] + nx[i] * half, y[i] + ny[i] * half);
  for (let i = n - 1; i >= 0; i--) c.lineTo(x[i] - nx[i] * half, y[i] - ny[i] * half);
  c.closePath(); c.fill();
}
/* glow: çevresindeki geniş, soluk katman. */
export function drawBolt(c, b, glow) {
  const a = Math.max(0, b.life / b.maxLife);
  c.fillStyle = b.col;
  if (glow) { c.globalAlpha = a * 0.28; strip(c, b, 8 * b.width); }
  c.globalAlpha = a; strip(c, b, 3 * b.width);
  c.fillStyle = '#ffffff'; strip(c, b, b.width);
  c.globalAlpha = 1;
}
