/* ============================================================================
 * sanctuary.js — Canlı Sığınak: her sekmenin kendi sahnesi vardır; ışık, eşya, kamera ve kişilerin tavrı o sekmeye göredir. Hangi hâlde olunduğu
 * (story.js → LOBBIES) taşın rengini, havayı ve ortağın orada olup olmadığını belirler. Duran eşya bir kez boyanır (rooms.js), kişileri actor.js oynatır.
 * Yerel birim: zemin çizgisi y = 0, bir insan 150 birimdir.
 * ==========================================================================*/
import { TAU, clamp } from '../core/geometry.js';
import { FLOURISH, extentOf, handOf, play } from './actor.js';
import { BLOW, createHammer } from './hammer.js';
import { bladeOf, lookOf, sword } from './heroes.js';
import { EDGE, ease, ink, seam, sharpen, zoom } from './kit.js';
import { MOODS, RIFTS, abyss, anvil, barrel, brazier, crest, curtain, dummy, gate, hearth, lectern, mirrors, monolith, noise, pillar, podium, rack, rifts, shell, throne, vignette } from './rooms.js';
import { EMBLEM, sparkBy, traceBy } from './styles.js';
import { crescent, glint } from './trails.js';
import { rise, shatter } from './wisps.js';
import { SHIFT, drawVeil, leave, pending, settleIn } from './veil.js';

/* ==================== IŞIK ==================== */
const lamps = new Map();
/* Yumuşak ışık; her renk bir kez boyanır. */
function lamp(rgb) { let img = lamps.get(rgb); if (img) return img; img = document.createElement('canvas'); img.width = img.height = 128; const c = img.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(${rgb},0.85)`); g.addColorStop(0.38, `rgba(${rgb},0.28)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, 128, 128); lamps.set(rgb, img); return img; }
export function glow(g, rgb, x, y, rx, alpha, ry = rx) { if (alpha <= 0.01) return; const a = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * Math.min(1, alpha); g.drawImage(lamp(rgb), x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = a; g.globalCompositeOperation = 'source-over'; }
/* Yukarıdan inen ışık hüzmesi */
function shaft(g, rgb, x, top, low, half, foot, alpha) { if (alpha <= 0.01) return; const a = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgb(${rgb})`; for (let i = 0; i < 3; i++) { const k = 1 - i * 0.26; g.globalAlpha = a * alpha * 0.34; g.beginPath(); g.moveTo(x - half * k, top); g.lineTo(x + half * k, top); g.lineTo(x + foot * k, low); g.lineTo(x - foot * k, low); g.closePath(); g.fill(); } g.globalAlpha = a; g.globalCompositeOperation = 'source-over'; }
/* Ateşin dilleri: [x, boy, en, hız]. Üç kat: dış, orta, öz. */
const TONGUES = [[-20, 30, 9, 5.1], [-9, 46, 12, 4.2], [3, 58, 13, 3.6], [14, 42, 11, 4.8], [23, 26, 8, 5.7]], LAYER = [1, 0.72, 0.42];
function fire(g, t, colors, x0, y0, size) {
  for (let q = 0; q < 3; q++) { const k = LAYER[q]; g.fillStyle = colors[q]; g.beginPath(); for (let i = 0; i < TONGUES.length; i++) { const [x, h, w, v] = TONGUES[i], top = h * k * size * (0.8 + 0.2 * Math.sin(t * v + i * 2)), lean = (Math.sin(t * v * 0.6 + i) * 4 + Math.sin(t * 9 + i * 3) * 1.4) * size, half = w * (0.4 + k * 0.6) * size, px = x0 + x * size; g.moveTo(px - half, y0); g.quadraticCurveTo(px - half * 1.1, y0 - top * 0.55, px + lean, y0 - 2 - top); g.quadraticCurveTo(px + half * 1.1, y0 - top * 0.55, px + half, y0); g.quadraticCurveTo(px, y0 + 5 * size, px - half, y0); } g.fill(); }
}
const beat = s => (s.calm ? 0.92 : 0.84 + 0.09 * Math.sin(s.t * 7.3) + 0.07 * Math.sin(s.t * 11.9));
/* Ocak: ateş, duvardaki yumuşak ışık ve yükselen kıvılcım ya da köz dumanı */
function burn(s, x, k = 1) {
  const { g, m, t } = s, b = beat(s); if (m.ates === 2) { glow(g, m.isik, x, -58 * k, 190 * k, 0.62 * b, 160 * k); glow(g, m.isik, x, 8, 150 * k, 0.4 * b, 34 * k); fire(g, t, m.alev, x, -4 * k, k); rise(g, x, -14 * k, 14, 62 * k, 176 * k, t, m.alev[2], 1.7, 6, 0.24); rise(g, x, -10 * k, 8, 40 * k, 90 * k, t + 3, m.alev[1], 2.1, 0, 0.4); }
  else if (m.ates === 1) { glow(g, '224,92,52', x, -8 * k, 60 * k, 0.5 * b, 34 * k); glow(g, m.isik, x, -40, 130 * k, 0.24); smoke(g, x, -18 * k, 9, 26 * k, 130 * k, t, 'rgb(150,154,172)', 0.15); rise(g, x, -8 * k, 5, 46 * k, 54 * k, t, m.alev[2], 1.3, 4, 0.22); }
  else if (m.ates === 0) smoke(g, x, -8 * k, 5, 20 * k, 90 * k, t, 'rgb(120,130,160)', 0.09);
}
function smoke(g, x, y, n, w, h, t, color, power) { const a = g.globalAlpha; g.fillStyle = color; for (let i = 0; i < n; i++) { const k = (t * (0.09 + noise(i) * 0.06) + noise(i + 30)) % 1; g.globalAlpha = a * power * Math.sin(k * Math.PI); g.beginPath(); g.arc(x + (noise(i + 60) - 0.5) * w + Math.sin(t * 0.7 + i * 1.7) * 9 * k, y - h * k, 5 + k * 17, 0, TAU); g.fill(); } g.globalAlpha = a; }

/* ==================== HAVA ==================== */
/* Her hâlin kendi havası bütün sekmelerde eser. */
const WEATHER = {
  kor(s) { const { g, box: [x, , w], t } = s; rise(g, x + w / 2, 30, 12, w, 210, t, '#ffb35c', 1.4, 10, 0.12); },
  soguk(s) { const { g, box: [x, , w], t } = s; smoke(g, x + w * 0.5, 26, 9, w, 70, t, 'rgb(150,164,196)', 0.09); rise(g, x + w / 2, 30, 9, w, 200, t, '#aebbd6', 1.1, -30, 0.07); },
  gun(s) { const { g, t } = s; for (let i = 0; i < RIFTS.length; i++) { const [x, y, k] = RIFTS[i], sway = Math.sin(t * 0.35 + i * 2) * 14, a = g.globalAlpha; g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgb(255,214,128)'; for (let q = 0; q < 3; q++) { g.globalAlpha = a * (0.07 + 0.02 * Math.sin(t * 0.9 + i)); const o = q * 9; g.beginPath(); g.moveTo(x - 3, y - 28); g.lineTo(x + 7, y + 22); g.lineTo(x + 96 * k + 40 - o + sway, 30); g.lineTo(x + 96 * k - 44 + o + sway, 30); g.closePath(); g.fill(); } g.globalAlpha = a; g.globalCompositeOperation = 'source-over'; } const [x, , w] = s.box; rise(g, x + w / 2, 24, 26, w, 200, t, '#ffe6a0', 1.5, 16, 0.09); },
  gece(s) { const { g, box: [x, y, w], t } = s; wind(s, 7, 110, 'rgba(150,172,226,0.24)'); const a = g.globalAlpha; g.fillStyle = '#e6edff'; for (let i = 0; i < 9; i++) { g.globalAlpha = a * (0.35 + 0.45 * Math.sin(t * 1.6 + i * 2.2)) * 0.8; if (g.globalAlpha > 0) glint(g, x + noise(i + 7) * w, y + noise(i + 17) * -y * 0.45, 3.4, 0); } g.globalAlpha = a; },
  zincir(s) { const { g, box: [x, , w], t, m } = s; rise(g, x + w / 2, 28, 14, w, 170, t, m.alev[2], 1.5, -8, 0.13); glow(g, '196,52,40', x + w * 0.24, -90, 120, 0.2 + 0.08 * Math.sin(t * 1.3)); },
  kul(s) { const { g, box: [x, , w], t } = s; wind(s, 9, 150, 'rgba(196,204,222,0.22)'); const a = g.globalAlpha; for (let i = 0; i < 26; i++) { const k = (t * (0.05 + noise(i) * 0.06) + noise(i + 40)) % 1; g.globalAlpha = a * 0.75 * Math.sin(k * Math.PI); g.fillStyle = i % 3 ? '#b9b5c2' : '#7d7a88'; const px = x + w * k, py = -200 + noise(i + 80) * 214 + Math.sin(t * 1.1 + i) * 9; g.save(); g.translate(px, py); g.rotate(t * (0.6 + noise(i)) + i); g.fillRect(-2.2, -0.9, 4.4, 1.8); g.restore(); } g.globalAlpha = a; }
};
/* Mağaza'nın yağmurlu gecesi: eğik damlalar ve yere değince açılan halkalar */
WEATHER.yagmur = s => {
  const { g, box: [x, , w], t } = s, a = g.globalAlpha; g.strokeStyle = 'rgb(176,204,236)'; g.lineWidth = 1.3; g.lineCap = 'round'; g.globalAlpha = a * 0.4; g.beginPath();
  for (let i = 0; i < 46; i++) { const k = (t * (0.9 + noise(i) * 0.5) + noise(i + 60)) % 1, px = x + noise(i + 20) * (w + 60) - k * 34, py = -250 + k * 262; g.moveTo(px, py); g.lineTo(px - 2.6, py + 15); } g.stroke();
  g.lineWidth = 1; for (let i = 0; i < 9; i++) { const k = (t * 0.8 + noise(i + 90)) % 1; g.globalAlpha = a * 0.34 * (1 - k); g.beginPath(); g.ellipse(x + noise(i + 30 + Math.floor(t * 0.8 + noise(i + 90)) * 7) * w, 10 + noise(i + 50) * 16, 2 + k * 11, 0.8 + k * 3, 0, 0, TAU); g.stroke(); } g.globalAlpha = a; g.lineCap = 'butt';
};
function wind(s, n, speed, color) { const { g, box: [x, , w], t } = s; g.strokeStyle = color; g.lineWidth = 1.5; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < n; i++) { const px = x - 90 + (t * (speed + i * 13) + i * 131) % (w + 180), py = -16 - i * 24 - noise(i) * 12; g.moveTo(px, py); g.bezierCurveTo(px + 24, py - 7, px + 46, py + 6, px + 78 + i * 5, py - 2); } g.stroke(); g.lineCap = 'butt'; }
/* Ortağın bıraktığı sargı: rüzgâr ucunu kaldırır, şerit yerde kıvrılır. */
function ribbon(s, x, y) {
  const { g, t } = s, gust = s.calm ? 0.3 : 0.4 + 0.6 * Math.max(0, Math.sin(t * 0.8)), lay = (color, w) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x - 32, y + 2); for (let i = 1; i <= 8; i++) { const u = i / 8; g.lineTo(x - 32 + u * 72, y - Math.sin(u * Math.PI * 1.4) * 5 - u * u * gust * (13 + 5 * Math.sin(t * 6 - u * 4)) + Math.sin(t * 5 - u * 7) * 2.6 * u * gust); } g.stroke(); };
  g.lineCap = g.lineJoin = 'round'; g.fillStyle = 'rgba(0,0,0,0.34)'; g.beginPath(); g.ellipse(x + 2, y + 5, 38, 4.6, 0, 0, TAU); g.fill(); lay(EDGE, 8.6); lay('#efe9de', 5.4); lay('rgba(255,255,255,0.7)', 1.2); ink(g, `M${x - 36},${y} l7,-3 l2,5 l-7,3 Z`, '#8f3a34', null); g.lineCap = 'butt';
}

/* ==================== KİŞİLER ==================== */
/* o.k: boyu; kişi büyüdükçe parçaları da o çözünürlükte hazırlanır */
function person(s, id, pal, blade, o) { sharpen(s.z * o.k / 1.3); zoom(false); const role = { pal, blade, idle: !s.calm, ...o }, p = play(s.g, s.keys[id] ||= {}, role, s.t); if (p && !id.startsWith('yansi')) s.seen[id] = extentOf(p, role); return p; }
const me = (s, o) => { s.spot.oyuncu = [o.x, o.y - o.k * 64]; return person(s, 'sen', s.cast.sen, o.bare ? null : s.cast.kilic, o); };
/* Ortak yalnızca ocak sıcakken oradadır; kendi kılıcı hep sırtındadır. */
function mate(s, o) { if (!s.m.ortak || s.look.yalniz) return null; s.spot.ortak = [o.x, o.y - o.k * 62]; return person(s, 'es', s.cast.es, s.cast.eskilic, { act: s.m.sargi ? 'sarili' : 'ates', sargi: s.m.sargi, ...o }); }
/* Eşyanın üstünde duran kılıç; heat: 0–1 akkorluğu */
function resting(s, blade, hot, x, y, a, k, heat, rgb) { const { g } = s; sharpen(s.z * k / 1.3); zoom(false); g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); sword(g, blade); if (heat > 0.01) { g.globalAlpha *= heat; if (hot) sword(g, hot); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= 0.62; sword(g, hot || blade); } g.restore(); if (heat > 0.01) glow(g, rgb, x + Math.cos(a) * 44 * k * 0.5, y + Math.sin(a) * 44 * k * 0.5, 60 * k * 0.62, heat * 0.8, 24 * k * 0.6); }
/* Bir sekmede yapılan işin üstünden geçen süre; hiç yapılmadıysa büyüktür. */
const pulse = (s, id, len) => { const k = s.at[id] / len; return k < 1 ? 1 - k : 0; };

/* ==================== KIVILCIM ==================== */
const HEAT = Object.freeze({ sicak: ['#fff8d0', '#ffb648', '#ff6a1e', '255,150,60'], soguk: ['#f2f6ff', '#a9bdf0', '#d8364c', '150,170,240'], altin: ['#fffdea', '#ffd968', '#ffab28', '255,206,96'] });
/* Çekicin örse değdiği anda fışkıran kıvılcım: her tanesi kendi eğrisini çizer, son dört vuruş üst üste görünür. */
function sparks(s, x, y) {
  const { g } = s, a = g.globalAlpha; g.lineCap = 'round'; for (const b of s.blows) { if (b.age > 0.95) continue; const u = b.age, ink3 = HEAT[b.kind]; if (u < 0.16) { const k = 1 - u / 0.16; glow(g, ink3[3], x, y, 88 * (1.3 - k * 0.3), k); g.fillStyle = ink3[0]; g.globalAlpha = a * k; glint(g, x, y, 40 * k + 8, b.seed); g.globalAlpha = a; } if (u < 0.34) { const k = u / 0.34; g.globalAlpha = a * (1 - k) * 0.8; g.strokeStyle = ink3[1]; g.lineWidth = 3.4 * (1 - k) + 0.6; g.beginPath(); g.ellipse(x, y + 3, 20 + k * 66, 5 + k * 15, 0, 0, TAU); g.stroke(); }
    for (let q = 0; q < 3; q++) { g.strokeStyle = ink3[q]; g.lineWidth = 2.6 - q * 0.5; g.globalAlpha = a * Math.max(0, 1 - u / (0.6 + q * 0.16)); g.beginPath(); for (let i = q; i < 34; i += 3) { const n = i + b.seed * 7, ang = -Math.PI * (0.04 + noise(n) * 0.92), v = 90 + noise(n + 50) * 210, dx = Math.cos(ang) * v, dy = Math.sin(ang) * v, p = Math.max(0, u - 0.035); g.moveTo(x + dx * p, y + dy * p + 330 * p * p); g.lineTo(x + dx * u, y + dy * u + 330 * u * u); } g.stroke(); } } g.globalAlpha = a; g.lineCap = 'butt';
}

/* ==================== HALKALAR VE MÜHÜR ==================== */
/* Rünün işareti: [yol]. Beş element, renkleri auras.js ile aynıdır. */
const RUNE = Object.freeze({ kor: ['M0,-7 L4,0 L1.5,0 L4,7 L-4,1 L-1,1 L-3,-4 Z', '255,132,54'], ayaz: ['M0,-7 L0,7 M-6,-3.5 L6,3.5 M-6,3.5 L6,-3.5 M-2,-5 L0,-3 L2,-5 M-2,5 L0,3 L2,5', '134,212,255'], simsek: ['M2,-7 L-4,1 L0,1 L-2,7 L4,-1 L0,-1 Z', '255,228,96'], pas: ['M-5,-5 L5,5 M5,-5 L-5,5 M0,-7 L0,-3 M0,3 L0,7', '206,150,82'], kul: ['M-6,2 Q-3,-6 0,0 Q3,6 6,-2 M-4,6 L4,6 M-3,-6 L3,-6', '190,176,206'] }), GLYPHS = ['M-3,-6 L-3,6 M-3,-6 L4,-1 L-3,2', 'M0,-6 L0,6 M-4,-3 L4,-3 M-4,3 L4,-1', 'M-4,6 L0,-6 L4,6 M-2,1 L3,1', 'M-4,-6 L4,-6 L-4,6 L4,6', 'M0,-6 L5,0 L0,6 L-5,0 Z M0,-2 L0,2'];
/* Bedenin çevresinde yatık dönen rün halkası; önü ve ardı ayrı çizilir ki kişi içinde dursun. */
function halo(s, x, y, r, tilt, spin, rgb, power, id, front) {
  const { g } = s, a = g.globalAlpha, ry = r * tilt; g.strokeStyle = `rgb(${rgb})`; const [from, to] = front ? [0, Math.PI] : [Math.PI, TAU]; g.globalAlpha = a * power * 0.24; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, r, ry, 0, from, to); g.stroke(); g.globalAlpha = a * power * 0.95; g.lineWidth = 1.7; g.beginPath(); g.ellipse(x, y, r, ry, 0, from, to); g.stroke(); g.globalAlpha = a * power * 0.55; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, r - 7, ry - 7 * tilt, 0, from, to); g.stroke();
  for (let i = 0; i < 10; i++) { const t = spin + i * TAU / 10, d = Math.sin(t); if (d > 0 !== front) continue; g.save(); g.translate(x + Math.cos(t) * r, y + d * ry); const k = 0.8 + 0.34 * d; g.scale(k * (0.5 + 0.5 * Math.abs(d)), k); g.globalAlpha = a * power * (0.62 + 0.38 * d); const mark = i % 5 === 0 && RUNE[id] ? RUNE[id][0] : GLYPHS[i % 5]; seam(g, mark, 'rgba(6,4,14,0.9)', 4.6); seam(g, mark, i % 5 ? `rgb(${rgb})` : '#ffffff', 1.9); g.restore(); } g.globalAlpha = a;
}
/* Yerdeki çember: rün dairesi ya da güç dalgası */
function ring(g, x, y, r, tilt, rgb, alpha, w) { if (alpha <= 0.01) return; const a = g.globalAlpha; g.strokeStyle = `rgb(${rgb})`; g.globalAlpha = a * alpha * 0.3; g.lineWidth = w * 3.4; g.beginPath(); g.ellipse(x, y, r, r * tilt, 0, 0, TAU); g.stroke(); g.globalAlpha = a * alpha; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r, r * tilt, 0, 0, TAU); g.stroke(); g.globalAlpha = a; }
/* Tılsım taşları: [kesim, renk] */
const STONES = Object.freeze({ muska: ['M-6,-7 L6,-7 L8,0 L0,10 L-8,0 Z', '#7fb4ff'], tuy: ['M0,-10 Q8,-4 4,6 L0,10 L-3,6 Q-6,-2 0,-10 Z', '#f0f6ff'], kan: ['M0,-10 Q8,0 6,5 Q3,10 0,10 Q-6,9 -6,4 Q-6,-1 0,-10 Z', '#e0485c'], cark: ['M-3,-9 L3,-9 L9,-3 L9,3 L3,9 L-3,9 L-9,3 L-9,-3 Z', '#b9bccb'], nefes: ['M0,-10 L6,-2 L10,0 L6,2 L0,10 L-6,2 L-10,0 L-6,-2 Z', '#a6f0d8'] });
function stone(s, id, x, y, k, turn, worn) { const { g } = s, [d, color] = STONES[id]; if (worn) glow(g, '255,232,170', x, y, 26 * k, 0.75); g.save(); g.translate(x, y); g.scale(k * (0.75 + 0.25 * Math.cos(turn)), k); ink(g, d, color, EDGE, 2.2); g.globalAlpha *= 0.55; ink(g, 'M-4,-4 L1,-6 L0,1 L-4,3 Z', '#ffffff', null); g.restore(); }
/* Dönen büyük mühür */
function wheel(s, art, x, y, r, spin, alpha, rgb) { const { g } = s; glow(g, rgb, x, y, r * 1.5, alpha * 0.7); if (!art) { ring(g, x, y, r * 0.86, 1, rgb, alpha * 0.7, 2); return; } g.save(); g.translate(x, y); g.rotate(spin); g.globalAlpha *= alpha; g.drawImage(art, -r, -r, r * 2, r * 2); g.restore(); }
const ULTI = Object.freeze({ firtina: '255,214,120', yargi: '255,244,214', siginak: '150,214,255' }), OATH = Object.freeze({ tam: '255,190,110', kirik: '196,110,120', onarilmis: '255,214,120' }), OWN = Object.freeze({ alaz: '255,170,90', sera: '176,220,255' });
/* Son Mühür zırhlarının ışığı */
export const FINAL = Object.freeze({ altinCatlak: '255,200,96', kizilInfaz: '226,58,72', obsidyenGardiyan: '122,160,255', kulHiclik: '182,176,200' });

/* ==================== SEKMELER ==================== */
/* w, h: kameranın her ekranda sığdırdığı en ve boy; en uzun kılıcın ucu da bu çerçevenin içindedir (testi ölçer) • x: çerçevenin ortası • low: zeminin çizginin altında görünen payı • paint: duran eşya, bir kez • live: her kare */
export const PLACES = {
  /* Ana sığınak: ortak ateşin başında, kahraman silahını kuşanmış kapıya bakar. */
  ev: {
    w: 324, h: 214, low: 24,
    paint(c, s) {
      const { m, look, box } = s; shell(c, m, box); if (m.gun) rifts(c); if (m.taht) throne(c, -58, 0.98); gate(c, m, 96, look.cag, 1.06); hearth(c, m, -52, m.taht ? 0.74 : 0.94); if (m.ates > 0 && !m.taht) crest(c, s.art, -52, -146, 31, { gold: !!m.gun, split: look.state === 'bos' ? 4 : 0, alpha: look.state === 'bos' ? 0.62 : 0.97 }); if (m.yarim) crest(c, s.art, -52, -140, 33, { split: 13, alpha: 0.95 });
      if (!m.ortak && m.ates >= 0) { anvil(c, m, -124, -38, 0.92, !!m.kara); }
    },
    live(s) {
      const { g, m, t } = s; glow(g, s.dawn, 96, -46, 78, 0.34 + 0.06 * Math.sin(t * 0.9)); if (m.gun) glow(g, '255,214,120', -52, -146, 58, 0.5 + 0.16 * Math.sin(t * 1.6)); burn(s, -52, m.taht ? 0.74 : 0.94);
      if (m.taht) resting(s, s.cast.orste, null, -152, -45, 0.02, 1.36, 0.16 + 0.08 * Math.sin(t * 2), HEAT.sicak[3]); if (m.bez) ribbon(s, -72, 24); if (m.gun) mate(s, { x: -62, y: 13, k: 2.14, aim: 0, act: 'rahat' }); else mate(s, { x: -92, y: 10, k: 2.14, aim: 0 });
      me(s, { x: 10, y: 17, k: 2.24, aim: 0, act: 'gard' });
    }
  },
  /* Bölümler: kapının eşiğinde, seçili çağa bakar. */
  yol: {
    w: 316, h: 190, low: 24, x: -32,
    paint(c, s) { const { m, look, box } = s; shell(c, m, box); if (m.gun) rifts(c); pillar(c, m, -62, -178); pillar(c, m, 122, -178); gate(c, m, 32, look.cag, 1.2); if (!m.kara) brazier(c, -104, 6, 1); },
    live(s) { const { g, m, t } = s; glow(g, s.dawn, 32, -50, 104, 0.42 + 0.08 * Math.sin(t * 0.9)); glow(g, s.dawn, 32, 10, 100, 0.3, 20); if (!m.kara) { glow(g, m.isik, -104, -46, 88, 0.6 * beat(s)); fire(g, t, m.alev, -104, -36, 0.62); rise(g, -104, -44, 7, 30, 100, t, m.alev[2], 1.5, 4, 0.3); mate(s, { x: -122, y: 12, k: 1.94, aim: 0 }); } me(s, { x: -34, y: 18, k: 2.12, aim: 0, act: 'harita' }); }
  },
  /* Demirci: örsün başı. Kimin dövdüğünü story.js → smithOf söyler. */
  demirci: {
    w: 306, h: 178, low: 26, x: 12,
    paint(c, s) { const { m, box } = s, black = !!m.kara, warm = black ? { ...m, ates: 1, alev: m.ates < 1 ? MOODS.bos.alev : m.alev } : m; shell(c, m, box); if (m.gun) rifts(c); if (m.taht) throne(c, 108, 0.86); hearth(c, warm, -92, 1.12); if (!m.taht) rack(c, m, 58, -138); if (!black) crest(c, s.art, -92, -158, 24, { gold: !!m.gun }); barrel(c, 142, 10, 0.92, black ? '90,60,90' : '120,180,220');  },
    live(s) {
      const { g, m, t } = s, smith = s.smith, black = !!m.kara, b = beat(s), rgb = HEAT[smith.kivilcim][3], k = 2.18, X = 20, Y = -37; if (black && m.ates < 1) { const was = s.m; s.m = MOODS.bos; burn(s, -92, 1.12); s.m = was; } else burn(s, -92, 1.12);
      const strike = pulse(s, 'dov', 0.5), heat = clamp(0.36 + 0.1 * Math.sin(t * 2.4) + strike, 0, 1); if (m.ortak) me(s, { x: 110, y: 10, k: 2.1, aim: Math.PI, bare: true, act: 'onay', onay: s.at.dov - 0.2 });
      s.anvil(g); resting(s, s.cast.orste, s.cast.kizgin, X - 42, Y - 5, 0.015, 1.52, heat, rgb);
      const o = { x: X - 80, y: 15, k, aim: 0, act: 'dov', tool: 'cekic', t: s.calm ? BLOW.end : s.hammer.time(), bare: true }; // dövülen kılıç oyuncununkidir: örsün üstündedir, sırtında ikincisi olmaz
      if (smith.kim === 'ortak') mate(s, { ...o, sargi: m.sargi }); else me(s, o); glow(g, rgb, X + 6, Y, 74, 0.3 * b + strike * 0.7, 40); sparks(s, X + 12, Y - 6); rise(g, X + 10, Y - 6, 5, 90, 46, t, HEAT[smith.kivilcim][1], 1.2, 0, 0.5);
    }
  },
  /* Kostümler: ışıklı sergi platformu. Giysi değişince kahraman kılıcını çevirir. */
  kostum: {
    w: 334, h: 214, low: 28,
    paint(c, s) { const { m, box, color } = s; shell(c, m, box); pillar(c, m, -112, -216, 12); pillar(c, m, 112, -216, 12); curtain(c, -146, -222, 1, s.drape, color); curtain(c, 146, -222, -1, s.drape, color); podium(c, m, 0, -6, 66, color); vignette(c, box, 0.5); },
    live(s) {
      const { g, t, rgb } = s, show = s.at.savur < FLOURISH, flash = pulse(s, 'savur', 0.7); shaft(g, rgb, 0, s.box[1] - 4, -4, 20, 66, 0.26 + 0.03 * Math.sin(t * 1.2) + flash * 0.3); glow(g, rgb, 0, -4, 92, 0.5 + flash * 0.5, 22); glow(g, rgb, 0, -80, 96, 0.22 + flash * 0.4);
      mate(s, { x: -102, y: 16, k: 1.96, aim: 0, act: 'onay', onay: s.at.savur < 4 ? s.at.savur - 0.55 : t % 7 });
      const u = s.at.savur; if (u < 0.9) { ring(g, 0, -4, 24 + ease(u / 0.9) * 108, 0.2, rgb, 1 - u / 0.9, 3.4); if (u > 0.14) ring(g, 0, -4, 18 + ease((u - 0.14) / 0.76) * 76, 0.2, '255,255,255', 0.8 * (1 - u / 0.9), 1.6); ring(g, 0, -6 - ease(u / 0.9) * 170, 58, 0.2, rgb, 0.8 * (1 - u / 0.9), 2.2); }
      me(s, { x: 0, y: 2, k: 2.5, aim: s.look.kilitli ? 0.4 : 0.1, act: show && !s.look.kilitli ? 'savur' : s.look.kilitli ? 'sapla' : 'omuz', t: show ? u : t, aura: s.look.kilitli ? false : undefined }); if (s.look.kilitli) smoke(g, 0, 0, 9, 90, 120, t, 'rgb(30,28,44)', 0.4); else if (show) { trail(s, 0, -78, u); burst(s, 0, -80, u - 0.5); } rise(g, 0, 0, 12, 128, 190, t, s.color, 1.5, 0, 0.13);
    }
  },
  /* Vitrin: flamada amblem, kahraman arada bir kılıcını çevirir; izi ve kıvılcımı seçtiğin renktedir. Son Mühür'e bakılınca ışık o finalin rengini alır. */
  vitrin: {
    w: 336, h: 218, low: 28,
    paint(c, s) {
      const { m, box, look, color } = s; shell(c, m, box); pillar(c, m, -104, -208, 13); pillar(c, m, 104, -208, 13); ink(c, 'M-46,-214 L46,-214 L46,-66 L0,-44 L-46,-66 Z', s.drape, EDGE, 3.4); seam(c, 'M-40,-210 L-40,-70 L0,-51 L40,-70 L40,-210', color, 2); c.save(); c.translate(0, -146); c.scale(0.29, 0.29); c.globalAlpha = 0.95; c.fillStyle = '#0c0914'; c.translate(3, 7); EMBLEM[look.amblem]?.(c); c.translate(-3, -7); c.fillStyle = color; EMBLEM[look.amblem]?.(c); c.restore(); ink(c, 'M-54,-219 L54,-219 L54,-211 L-54,-211 Z', '#8a6a3a', EDGE, 2.6); podium(c, m, 0, -6, 74, color); vignette(c, box, 0.46);
    },
    live(s) {
      const { g, t, rgb, look } = s, u = Math.min(s.at.savur, look.kilitli ? 99 : t % 3.6), show = u < FLOURISH && !look.kilitli; shaft(g, rgb, -78, s.box[1] - 4, -4, 16, 56, 0.22); shaft(g, rgb, 78, s.box[1] - 4, -4, 16, 56, 0.22); glow(g, rgb, 0, -4, 104, 0.55, 22); glow(g, rgb, 0, -76, 92, 0.22 + pulse(s, 'savur', 0.7) * 0.5);
      if (s.at.savur < 0.9) ring(g, 0, -4, 24 + ease(s.at.savur / 0.9) * 112, 0.2, rgb, 1 - s.at.savur / 0.9, 3.4); mate(s, { x: -106, y: 16, k: 1.94, aim: 0, act: 'onay', onay: t % 7 });
      me(s, { x: 0, y: 2, k: 2.32, aim: look.kilitli ? 0.4 : Math.PI - 0.1, act: look.kilitli ? 'sapla' : show ? 'savur' : 'gard', son: 'gard', t: show ? u : t, aura: look.kilitli ? false : undefined }); if (look.kilitli) smoke(g, 0, 0, 10, 96, 130, t, 'rgb(30,28,44)', 0.42); else { if (show) trail(s, 0, -76, u); burst(s, 0, -78, u - 0.5); }
    }
  },
  /* Rünler: takılı her rün bedenin çevresinde bir halkadır. */
  run: {
    w: 312, h: 202, low: 30,
    paint(c, s) { const { m, box } = s; shell(c, m, box); pillar(c, m, -104, -200, 14); pillar(c, m, 104, -200, 14); for (const [i, r] of [[0, 92], [1, 78], [2, 46]]) { c.strokeStyle = `rgba(${s.rgb},${0.5 - i * 0.1})`; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 12, r, r * 0.2, 0, 0, TAU); c.stroke(); } vignette(c, box, 0.62); },
    live(s) {
      const { g, t, look } = s, up = pulse(s, 'parla', 1.1), list = look.runler || [], worn = list.filter(Boolean); glow(g, s.rgb, 0, 8, 110, 0.4 + up * 0.6, 26); glow(g, s.rgb, 0, -70, 110, 0.2 + up * 0.5); if (up) { ring(g, 0, 12, 92 + (1 - up) * 90, 0.2, s.rgb, up, 4); ring(g, 0, -70 * (1 - up), 70 + (1 - up) * 46, 0.24, s.rgb, up, 2.4); }
      const rings = front => { for (let i = 0; i < 3; i++) { const id = list[i], rgb = RUNE[id]?.[1] || '120,116,140', wide = 1 + up * 0.22 * (look.sec && look.sec !== id ? 0.4 : 1), hot = look.sec && look.sec === id ? 1 : 0.8; halo(s, 0, -28 - i * 46 + Math.sin(t * 0.9 + i) * 3, (76 - i * 12) * wide, 0.26, t * (0.5 + i * 0.16) * (i % 2 ? -1 : 1), rgb, id ? hot : 0.26, id, front); } };
      rings(false); me(s, { x: 0, y: 14, k: 2.24, aim: 0, act: 'odak' }); rings(true); if (!worn.length && look.sec) seamGlow(s, look.sec, 58, -112); rise(g, 0, 10, 14, 150, 170, t, `rgb(${RUNE[look.sec]?.[1] || s.rgb})`, 1.5, 0, 0.18);
    }
  },
  /* Tılsımlar: taşlar çevresinde süzülür, takılı olan parlar, seçilen elinin üstüne gelir. */
  tilsim: {
    w: 312, h: 202, low: 30, paint(c, s) { PLACES.run.paint(c, s); },
    live(s) {
      const { g, t, look } = s, up = pulse(s, 'parla', 1.1), all = Object.keys(STONES), worn = look.tilsimlar || []; glow(g, s.rgb, 0, 8, 110, 0.4 + up * 0.6, 26); if (up) ring(g, 0, 12, 92 + (1 - up) * 90, 0.2, s.rgb, up, 4); halo(s, 0, -58, 88 * (1 + up * 0.2), 0.24, t * 0.4, s.rgb, 0.6 + up * 0.4, '', false);
      const orbit = front => { let i = 0; for (const id of all) { const a = t * 0.42 + i++ * TAU / all.length, d = Math.sin(a); if (id === look.sec || d > 0 !== front) continue; stone(s, id, Math.cos(a) * 88 * (1 + up * 0.2), -58 + d * 21 + Math.sin(t * 1.7 + i) * 4, (1.25 + 0.3 * d) * (worn.includes(id) ? 1.15 : 0.82), t * 1.4 + i, worn.includes(id)); } };
      orbit(false); me(s, { x: 0, y: 14, k: 2.24, aim: 0, act: 'odak' }); halo(s, 0, -58, 88 * (1 + up * 0.2), 0.24, t * 0.4, s.rgb, 0.6 + up * 0.4, '', true); orbit(true); if (STONES[look.sec]) { const y = -138 + Math.sin(t * 1.5) * 4; glow(g, '255,236,190', 52, y, 46, 0.6 + up * 0.4); stone(s, look.sec, 52, y, 1.9 + up * 0.5, t, true); } rise(g, 0, 10, 12, 150, 170, t, '#ffe6b0', 1.4, 0, 0.18);
    }
  },
  /* Ulti ve yemin: arkada mühür döner, kılıç ultinin ışığıyla dolar; yemin sağlamsa ortağın gölgesi belirip söner. */
  yemin: {
    w: 300, h: 204, low: 28,
    paint(c, s) { const { m, box } = s; shell(c, m, box); vignette(c, box, 0.72); c.strokeStyle = `rgba(${s.oath},0.4)`; c.lineWidth = 2; for (const r of [100, 84]) { c.beginPath(); c.ellipse(0, 12, r, r * 0.19, 0, 0, TAU); c.stroke(); } },
    live(s) {
      const { g, t, look, oath } = s, up = pulse(s, 'parla', 1.2), rgb = ULTI[look.sec] || oath; wheel(s, s.art, 0, -92, 82 + up * 8, t * 0.16, 0.86, oath); if (up) { ring(g, 0, -92, 82 + (1 - up) * 120, 1, rgb, up, 4); ring(g, 0, 12, 60 + (1 - up) * 150, 0.19, rgb, up, 4); } glow(g, rgb, 0, 8, 120, 0.4 + up * 0.5, 26);
      if (look.golge) { const a = Math.max(0, Math.sin(t * 0.8)) * 0.6; if (a > 0.02) { glow(g, OWN[look.es], -58, -62, 70, a * 0.8, 92); s.spot.ortak = [-46, -130]; person(s, 'es', s.cast.es, s.cast.eskilic, { x: -46, y: 6, k: 2.2, aim: 0, act: 'rahat', alpha: a, dim: false, aura: false }); } }
      const o = { x: 26, y: 16, k: 2.3, aim: 0, act: look.tavir || 'guc', t: look.tavir === 'savur' ? t % 3.4 : t }, p = me(s, o); charge(s, p, o, rgb, up); if (look.sec === 'siginak') for (let i = 0; i < 2; i++) ring(g, 12, 6 - i * 60, 62, 0.22, rgb, 0.5, 1.8);
    }
  },
  /* Ayna salonu: kahraman kendi gölgesiyle yüz yüze. */
  ayna: {
    w: 296, h: 208, low: 26, paint(c, s) { mirrors(c, s.box); vignette(c, s.box, 0.5); },
    live(s) {
      const { g, t } = s, up = pulse(s, 'parla', 1), sway = Math.sin(t * 0.7) * 2; glow(g, '150,120,255', 78, -66, 110, 0.5 + 0.12 * Math.sin(t * 1.8)); smoke(g, 82, 10, 12, 96, 120, t, 'rgb(126,98,214)', 0.24); g.save(); g.globalAlpha *= 0.2; g.scale(1, -0.42); person(s, 'yansi', s.cast.sen, s.cast.kilic, { x: -76 - sway, y: -20, k: 2.12, aim: 0, act: 'bakis', dim: false, aura: false, idle: false }); person(s, 'yansi2', s.cast.ayna, s.cast.aynak, { x: 78 + sway, y: -20, k: 2.12, aim: Math.PI, act: 'bakis', dim: false, aura: false, idle: false }); g.restore();
      me(s, { x: -76 - sway, y: 12, k: 2.12, aim: 0, act: 'bakis' }); sprinkle(s, 78, false); s.spot.ayna = [78, -136]; person(s, 'ayna', s.cast.ayna, s.cast.aynak, { x: 78 + sway, y: 12, k: 2.12, aim: Math.PI, act: 'bakis', alpha: 0.9 }); sprinkle(s, 78, true); const k = 0.5 + 0.5 * Math.sin(t * 2.6); glow(g, '226,210,255', 1, -62, 34 + up * 30, 0.35 + k * 0.4); g.fillStyle = '#ffffff'; g.globalAlpha *= 0.7 + 0.3 * k; glint(g, 1, -62, 9 + k * 6, t * 0.8); g.globalAlpha = 1;
    }
  },
  /* Kayıp Döngüler: boşlukta dönen anı kırıkları ve kırık saat halkaları. */
  donguler: {
    w: 300, h: 186, low: 34, paint(c, s) { abyss(c, s.box, -62, 8); },
    live(s) {
      const { g, t, look } = s, x = 58, y = -92; dial(g, x, y, 76, t * 0.12, '150,170,255', 0.7, 0.6); dial(g, x, y, 54, -t * 0.2, '255,214,140', 0.8, 1.1); dial(g, x, y, 32, t * 0.34, '190,150,255', 0.75, 0.3); glow(g, '150,160,255', x, y, 92, 0.42 + 0.1 * Math.sin(t * 1.1)); const n = 12, open = look.anilar ?? 5;
      for (let i = 0; i < n; i++) { const a = -t * 0.17 + i * TAU / n, r = 48 + (i % 3) * 17, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.86, lit = i < open; if (lit) glow(g, i % 2 ? '255,220,150' : '170,200,255', px, py, 17, 0.75); g.save(); g.translate(px, py); g.rotate(a * 2 + t * 0.4 + i); g.scale(1.3 + i % 3 * 0.25, 1.3 + i % 3 * 0.25); ink(g, i % 2 ? 'M0,-8 L4,-1 L1,8 L-4,2 Z' : 'M-2,-7 L4,-3 L3,6 L-4,3 Z', lit ? i % 2 ? '#ffe9b8' : '#d8e6ff' : '#3d4166', EDGE, 1.3); if (lit) ink(g, 'M0,-6 L2,-1 L0,4 L-2,1 Z', '#ffffff', null); g.restore(); }
      me(s, { x: -54, y: 10, k: 2.2, aim: -0.02, act: 'dusun' }); rise(g, 0, 60, 16, 300, 240, t, '#aab8ff', 1.2, 0, 0.06);
    }
  },
  /* Günlük Görevler: haritası parlayan görev taşı; biten her görev bir mührü yakar. */
  gorev: {
    w: 316, h: 186, low: 26, x: -30, paint(c, s) { const { m, box } = s; shell(c, m, box); if (m.gun) rifts(c); pillar(c, m, -158, -190); pillar(c, m, 134, -190); monolith(c, 58, 1.08); vignette(c, box, 0.42); },
    live(s) {
      const { g, t, look } = s, up = pulse(s, 'parla', 1.1), done = look.gorevler || [], x = 58; glow(g, '255,204,110', x, -70, 88, 0.4 + 0.08 * Math.sin(t * 1.4) + up * 0.6); const line = 'M-24,-26 L-14,-44 L4,-40 L12,-62 L-8,-78 L6,-100 L22,-92'; g.save(); g.translate(x, 0); g.scale(1.08, 1.08); g.globalAlpha = 0.34; seam(g, line, '#ffcf72', 6); g.globalAlpha = 1; seam(g, line, '#fff0c0', 1.8);
      for (let i = 0; i < 3; i++) { const [px, py] = [[-20, -34], [8, -56], [2, -94]][i], on = !!done[i]; if (on) glow(g, '255,214,120', px, py, 26, 0.95); ring(g, px, py, 9.5, 1, on ? '255,240,190' : '150,130,110', on ? 1 : 0.75, 2); g.save(); g.translate(px, py); g.scale(0.9, 0.9); seam(g, GLYPHS[i], on ? '#ffffff' : '#a08c74', 1.8); g.restore(); } g.restore(); if (up) ring(g, x, -70, 40 + (1 - up) * 120, 1, '255,214,120', up, 4);
      mate(s, { x: -118, y: 8, k: 1.96, aim: 0, act: 'onay', onay: t % 6 }); me(s, { x: -40, y: 16, k: 2.24, aim: 0, act: 'harita' });
    }
  },
  /* Ayarlar: sönmeye yüz tutmuş ateşin başında dinlenir; ışık bilerek kısıktır. */
  ayar: {
    w: 330, h: 152, low: 26, paint(c, s) { const { m, box } = s, low = { ...m, ates: 1 }; shell(c, m, box); hearth(c, low, 0, 0.8); vignette(c, box, 0.5); },
    live(s) { const { g } = s, was = s.m; DIM.alev = was.alev; DIM.isik = was.isik; s.m = DIM; burn(s, 0, 0.8); s.m = was; glow(g, was.isik, 0, -14, 120, 0.34 * beat(s), 60); mate(s, { x: -84, y: 10, k: 1.92, aim: 0, act: 'otur', sargi: was.sargi }); me(s, { x: was.ortak ? 69 : 62, y: 14, k: 1.92, aim: Math.PI, act: 'otur' }); g.save(); g.globalAlpha *= 0.12; g.fillStyle = '#05030a'; const [x, y, w, h] = s.box; g.fillRect(x, y, w, h); g.restore(); }
  },
  /* Antrenman: saman hedefin karşısında talim. */
  antrenman: {
    w: 316, h: 204, low: 26, paint(c, s) { const { m, box } = s; shell(c, m, box); rack(c, m, -104, -128); dummy(c, 78, 10, 1.34); dummy(c, 134, -2, 1.02); if (!m.kara) brazier(c, -138, 4, 0.9); vignette(c, box, 0.36); },
    live(s) { const { g, t, m } = s, u = t % 2.7; if (!m.kara) { glow(g, m.isik, -138, -42, 74, 0.55 * beat(s)); fire(g, t, m.alev, -138, -33, 0.55); } me(s, { x: -18, y: 16, k: 2.24, aim: 0, act: u < FLOURISH ? 'savur' : 'gard', son: 'gard', t: u }); if (u > 0.55 && u < 0.85) { const k = (u - 0.55) / 0.3; g.save(); g.globalAlpha *= 1 - k; g.fillStyle = '#ffffff'; glint(g, 74, -78, 24 * (1 - k * 0.5), 0.5); g.restore(); rise(g, 78, -60, 9, 46, 40, t * 3, '#e6c070', 2, 0, 1); } }
  },
  /* Nasıl Oynanır: kürsüdeki açık kitap. */
  rehber: {
    w: 290, h: 178, low: 24, x: -32, paint(c, s) { const { m, box } = s; shell(c, m, box); if (m.gun) rifts(c); pillar(c, m, 118, -186); lectern(c, 44, 12); vignette(c, box, 0.4); },
    live(s) { const { g, t } = s; glow(g, '255,226,160', 44, -66, 66, 0.55 + 0.1 * Math.sin(t * 1.7)); for (let i = 0; i < 6; i++) { const k = (t * 0.14 + i / 6) % 1; g.save(); g.translate(44 + Math.sin(t + i * 2) * 26, -72 - k * 84); g.globalAlpha *= Math.sin(k * Math.PI); seam(g, GLYPHS[i % 5], '#fff0c0', 1.8); g.restore(); } mate(s, { x: -112, y: 8, k: 1.96, aim: 0, act: 'onay', onay: t % 6 }); me(s, { x: -30, y: 16, k: 2.24, aim: 0, act: 'harita' }); }
  }
};
const DIM = { ates: 1, alev: null, isik: '' };
/* Kırık saat halkası: çentikli çember, bir yanı eksik */
function dial(g, x, y, r, spin, rgb, alpha, gap) { const a = g.globalAlpha; g.save(); g.translate(x, y); g.rotate(spin); g.strokeStyle = `rgb(${rgb})`; g.globalAlpha = a * alpha * 0.2; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, r, gap, TAU); g.stroke(); g.globalAlpha = a * alpha; g.lineWidth = 1.8; g.beginPath(); g.arc(0, 0, r, gap, TAU); g.stroke(); g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 24; i++) { const q = i * TAU / 24; if (q < gap) continue; const long = i % 6 ? 5 : 10; g.moveTo(Math.cos(q) * (r - 2), Math.sin(q) * (r - 2)); g.lineTo(Math.cos(q) * (r - long), Math.sin(q) * (r - long)); } g.stroke(); g.restore(); }
function seamGlow(s, id, x, y) { const { g, t } = s, [d, rgb] = RUNE[id] || RUNE.kor; glow(g, rgb, x, y, 34, 0.7); g.save(); g.translate(x, y + Math.sin(t * 1.6) * 3); g.scale(2, 2); seam(g, d, 'rgba(6,4,14,0.9)', 3.6); seam(g, d, `rgb(${rgb})`, 1.8); g.restore(); }
/* Kılıç boyunca toplanan güç */
function charge(s, p, o, rgb, up) { if (!p) return; const { g, t } = s, [hx, hy] = handOf(p, o), c = Math.cos(p.ang) * p.side, q = Math.sin(p.ang), len = 66 * o.k, a = g.globalAlpha; for (let i = 0; i < 5; i++) glow(g, rgb, hx + c * len * (0.25 + i * 0.18), hy + q * len * (0.25 + i * 0.18), 20 + up * 14 + 4 * Math.sin(t * 9 + i), 0.55 + up * 0.4); g.strokeStyle = `rgb(${rgb})`; g.lineWidth = 1.7; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const k = 1 - (t * 0.9 + noise(i)) % 1, ang = noise(i + 9) * TAU, r = 26 + k * 74, u = 0.3 + noise(i + 3) * 0.7, px = hx + c * len * u, py = hy + q * len * u; g.globalAlpha = a * (1 - k) * 0.85; g.beginPath(); g.moveTo(px + Math.cos(ang) * r, py + Math.sin(ang) * r); g.lineTo(px + Math.cos(ang) * (r + 11), py + Math.sin(ang) * (r + 11)); g.stroke(); } g.globalAlpha = a; g.lineCap = 'butt'; }
/* Ayna'nın çevresindeki kırıklar */
function sprinkle(s, x, front) { const { g } = s; g.save(); g.translate(x, -26); g.scale(2.1, 2.1); shatter(g, s.t, front); g.restore(); }
/* Vitrin: gösteride kılıcın bıraktığı iz, seçili izin rengindedir. */
function trail(s, x, y, u) { if (u < 0.16 || u > 0.98) return; const k = clamp((u - 0.16) / 0.5, 0, 1), f = u > 0.62 ? 1 - (u - 0.62) / 0.36 : 1; for (let i = 0; i < 3; i++) crescent(s.g, x, y, -0.4 + i * 1.9, -0.4 + i * 1.9 - 2.4 * k, 118 - i * 13, s.trace[i], f * 0.9, 'ay', s.t, i === 2, 0.7); }

/* Gösterinin kesik anında saçılan parıltı: tanesi, halkası ve düşüşü seçili parıltının renklerindedir. */
function burst(s, x, y, u) { if (u < 0 || u > 0.8) return; const { g } = s, [tints, rgb] = sparkBy(s.look.parilti) || [['#ffffff', '#ffd166', '#bfe4ff'], '255,240,210'], a = g.globalAlpha, k = u / 0.8; ring(g, x, y, 30 + ease(k) * 74, 1, rgb, (1 - k) * 0.6, 2.4); for (let i = 0; i < 22; i++) { const n = noise(i + 5), ang = i * 2.399, r = ease(k) * (44 + n * 70); g.globalAlpha = a * (1 - k) * 0.95; g.fillStyle = tints[i % tints.length]; glint(g, x + Math.cos(ang) * r, y + Math.sin(ang) * r * 0.9 + k * k * 34, 3 + n * 5, i); } g.globalAlpha = a; }

/* ==================== SAHNE ==================== */
const HOME = PLACES.ev, ALONE = Object.freeze({ kim: 'oyuncu', sargi: false, kilic: 'obsidyen', kivilcim: 'soguk' }), COLD = Object.freeze({ altinCatlak: 'affet', kizilInfaz: 'infaz', obsidyenGardiyan: 'muhurle', kulHiclik: 'reddet' });
const masks = new Map();
/* Seçilmeyen yolun zırhı: karanlık bir silüet, yalnızca kenarı ve gözleri ışır. */
function maskOf(pal, rgb) { let v = masks.get(pal); if (v) return v; const [r, g, b] = rgb.split(',').map(Number), lit = `#${[r, g, b].map(x => x.toString(16).padStart(2, '0')).join('')}`; v = Object.freeze(Object.fromEntries(Object.entries(pal).map(([k, x]) => [k, typeof x === 'string' && x[0] === '#' ? k === 'rim' ? lit : k === 'glow' || k === 'core' ? lit : '#14121d' : x]))); masks.set(pal, v); return v; }

export function createSanctuary(canvas) {
  const g = canvas.getContext('2d'); let key = '', dress = '', back = null, block = null, shifting = 9, born = false, struck = 0;
  const s = { g, t: 0, z: 1, m: MOODS.sicak, box: [0, 0, 1, 1], keys: {}, spot: {}, seen: {}, at: { dov: 99, savur: 99, parla: 99 }, blows: [], hammer: createHammer(), cast: {}, calm: false, anvil(c) { if (block) c.drawImage(block.img, block.x, block.y, block.w, block.h); } };
  const drop = img => { if (img) img.width = img.height = 1; };
  /* Kişilerin takımı ve sahnenin ışığı; palet nesneleri kalıcıdır, aynı istek aynı nesneyi verir. */
  function cast(look) {
    const tier = look.kilicim || { tier: 0, long: false, wide: false }, robe = look.giysi || look.tarz, kind = look.kilic || 'celik', pal = lookOf(look.who, robe, look.zirh || 0, '', look.uyanis || 0), smith = look.usta || ALONE, lit = FINAL[look.giysi];
    s.smith = smith; s.rgb = look.renk || lit || (look.yer === 'kostum' || look.yer === 'vitrin' ? s.m.isik === MOODS.bos.isik ? '176,196,236' : '255,214,150' : s.m.isik); s.color = `rgb(${s.rgb})`; s.drape = { affet: '#6b3f1c', infaz: '#5a1420', muhurle: '#232c52', reddet: '#34323e' }[COLD[look.giysi]] || (s.m.kara ? '#2c3150' : '#6a1f2a'); s.oath = OATH[look.muhur] || OATH.tam; s.dawn = '255,206,140'; s.trace = tracing(traceBy(look.iz));
    s.cast = { sen: look.kilitli ? maskOf(pal, s.rgb) : pal, kilic: bladeOf(look.who, tier, look.state === 'final_muhurle' && look.yer === 'ev' ? 'obsidyen' : kind), es: lookOf(look.es, 'kizil'), eskilic: bladeOf(look.es, { tier: 0 }, 'celik'), orste: bladeOf(look.who, tier, smith.kilic), kizgin: smith.kilic === 'celik' || smith.kilic === 'muhur' ? bladeOf(look.who, tier, smith.kilic, true) : null, ayna: lookOf(look.who, robe, look.zirh || 0, 'ayna'), aynak: bladeOf(look.who, tier, 'ayna') };
    if (look.kilitli) s.cast.kilic = null;
  }
  function build(look, W, H, v) {
    drop(back); drop(block?.img); block = null; back = document.createElement('canvas'); back.width = W; back.height = H; const c = back.getContext('2d'); c.lineJoin = c.lineCap = 'round'; c.setTransform(v.z, 0, 0, v.z, v.x, v.y); s.look = look; (PLACES[look.yer] || HOME).paint(c, s);
    if (look.yer === 'demirci') { const z = v.z, w = 118, h = 86, img = document.createElement('canvas'); img.width = Math.ceil(w * z); img.height = Math.ceil(h * z); const q = img.getContext('2d'); q.lineJoin = q.lineCap = 'round'; q.setTransform(z, 0, 0, z, 62 * z, 10 * z); anvil(q, s.m, 0, 0, 0.98, !!s.m.kara); block = { img, x: 20 - 62, y: -35 - 10, w, h }; }
  }
  return {
    /* look: { yer: sekme, usta: örsün başındaki (story.js → smithOf), state, who, es, tarz, giysi, uyanis, zirh, kilicim, kilic, cag, muhur, golge, sec, yalniz: ortağı çizilmez … } • art: mührün görüntüsü, inene kadar null • cw, ch: CSS pikseli • inset: başlığın ve menünün örttüğü pay • ms: şimdiki an */
    draw(look, art, cw, ch, inset, ratio, t, calm, ms = 0) {
      const place = PLACES[look.yer] || HOME, W = Math.max(1, Math.round(cw * ratio)), H = Math.max(1, Math.round(ch * ratio)), w = Math.max(40, cw - inset.left - inset.right), h = Math.max(60, ch - inset.top - inset.bottom), z = Math.min(clamp(h / (place.h + place.low), 0.3, 3.4), w / place.w) * ratio, v = { z, x: (inset.left + w / 2) * ratio, y: (inset.top + h) * ratio - place.low * z }; v.x -= (place.x || 0) * z;
      const mood = MOODS[look.state] || MOODS.sicak; s.m = look.fark ? { ...mood, ...look.fark } : mood; s.calm = calm; s.t = calm ? 1.3 : t; s.z = z; s.art = art; s.box = [-v.x / z, -v.y / z, W / z, H / z]; const now = [look.yer, W, H, Math.round(z * 100), Math.round(v.x), Math.round(v.y), look.state, look.fark?.ad, look.who, look.cag, look.muhur, look.renk, look.giysi, look.amblem, !!art].join(), wear = [look.who, look.tarz, look.giysi, look.uyanis, look.zirh, look.kilitli, look.iz, look.parilti].join();
      s.look = look; cast(look);
      if (now !== key) { const seen = key.split(',')[0]; if (!born) { born = true; if (!calm && pending(ms)) shifting = 0; } else if (seen !== `${look.yer}` && !calm) { leave(canvas, ms); shifting = 0; } key = now; if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } build(look, W, H, v); }
      if (dress !== wear) { if (dress && (look.yer === 'kostum' || look.yer === 'vitrin') && !calm) s.at.savur = 0; dress = wear; }
      const near = settleIn(shifting), shake = calm ? 0 : pulse(s, 'dov', 0.2) * 2.4 * z; g.setTransform(near, 0, 0, near, W / 2 * (1 - near) + Math.sin(t * 90) * shake * 0.5, H * 0.6 * (1 - near) + shake); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(back, 0, 0); g.transform(z, 0, 0, z, v.x, v.y); g.lineJoin = 'round';
      s.seen = {}; place.live(s); if (look.yer !== 'ayna' && look.yer !== 'donguler') WEATHER[s.m.hava]?.(s); s.view = v; if (shifting < 1) drawVeil(g, W, H, shifting); g.setTransform(1, 0, 0, 1, 0, 0);
    },
    /* Zamanı ilerletir; tuval görünmese de çekiç işler. Dönen: çekicin bu adımda örse kaç kez değdiği */
    step(dt) {
      shifting = Math.min(9, shifting + dt / SHIFT); for (const id in s.at) s.at[id] += dt; for (const b of s.blows) b.age += dt; const hits = s.hammer.step(dt);
      for (let i = 0; i < hits; i++) { s.at.dov = 0; if (s.blows.length > 3) s.blows.shift(); s.blows.push({ age: 0, seed: ++struck % 40, kind: s.smith?.kivilcim || 'sicak' }); } return hits;
    },
    /* Sekmede yapılan iş: 'dov' güçlendirme, 'savur' giysi, 'parla' rün, tılsım, ulti, ustalık ya da görev */
    act(id) { if (id === 'dov' && !s.calm) s.hammer.strike(); else s.at[id] = 0; },
    /* Kare hızını yükseltecek kadar hareket var mı */
    busy: () => shifting < 1 || s.hammer.busy() || s.at.savur < FLOURISH || s.at.parla < 1.2 || s.at.dov < 0.9,
    /* Konuşanın başının ekrandaki yeri (CSS pikseli) */
    head(kim, ratio) { const p = s.spot[kim]; return s.view ? { x: (s.view.x + (p ? p[0] : 0) * s.view.z) / ratio, y: (s.view.y + (p ? p[1] : -140) * s.view.z) / ratio } : null; },
    /* Son karede sahnede duran herkesin kapladığı alan ve kameranın her ekranda gösterdiği çerçeve: [sol, üst, sağ, alt] */
    framing() { const p = PLACES[s.look?.yer] || HOME; return { seen: s.seen, frame: [(p.x || 0) - p.w / 2, -p.h, (p.x || 0) + p.w / 2, p.low] }; },
    release(ms) { if (ms !== undefined) leave(canvas, ms); drop(back); drop(block?.img); back = block = null; key = ''; canvas.width = canvas.height = 1; }
  };
}
const traces = new Map();
/* list: styles.js → TRACE satırı */
function tracing(list) { let v = traces.get(list); if (!v) traces.set(list, v = list.map(rgb => ['#ffffff', `rgb(${rgb})`, `rgb(${rgb})`])); return v; }
