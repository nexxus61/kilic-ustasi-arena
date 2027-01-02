/* ============================================================================
 * stage.js — Hikâye sahnelerinin görüntüsü: savaşın üstüne binen katman. Zemini arena.js, kişileri heroes.js, sığınağı sanctuary.js çizer;
 * buradaki yalnızca kimin nerede durduğu, ışık ve parçacıklardır. Savaşın çizimi yenilenince sahneler de onunla yenilenir.
 * Her adım scenes.json'daki `visual` adıyla SHOTS'tan okunur ve yalnızca adımın süresine bakar: dokunup geçmek hiçbir şeyi yarım bırakmaz.
 * Kişileri actor.js oynatır: beden, giysi ve kılıç savaştakinin aynısıdır.
 * Yerel birim savaşınkidir: ayaklar y = 17, sahnenin ortası x = 0, arka duvar y = −60.
 * ==========================================================================*/
import { TAU, clamp } from '../core/geometry.js';
import { ARENA } from '../core/tuning.js';
import { chiefAt } from '../core/bosses.js';
import { createBattle } from '../core/battle.js';
import { createEnemy } from '../core/enemies.js';
import { handOf, play } from './actor.js';
import { paintArena } from './arena.js';
import { drawEnemy } from './figures.js';
import { bladeOf, lookOf, sword } from './heroes.js';
import { EDGE, dark, disc, ease, ink, mix, seam, sharpen, zoom } from './kit.js';
import { createSanctuary } from './sanctuary.js';
import { glint } from './trails.js';

const BIG = 1.3, FEET = 17, BACK = -60, FAR = 0.72; // kişinin boyu • ayak çizgisi • duvarın dibi • duvara dayalı büyük parçaların payı
const noise = i => { const v = Math.sin(i * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); };
const span = (t, from, to) => clamp((t - from) / (to - from), 0, 1); // adımın içindeki pay
const glowOf = rgb => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, `rgba(${rgb},0.9)`); v.addColorStop(0.35, `rgba(${rgb},0.34)`); v.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = v; g.fillRect(0, 0, 128, 128); return c; };
const GLOW = {}, light = rgb => (GLOW[rgb] ||= glowOf(rgb));
const FIRE = '255,140,60', GOLD = '255,206,110', BLOOD = '226,38,40', MOON = '150,190,255', SILVER = '214,230,255', SUN = '255,236,184';

/* ==================== ARKA PLAN ==================== */
/* cag: zeminin çağı • ust: duvarın üstündeki karanlığın rengi • fon(c): duvarın önünde duranlar */
const SETS = {
  kapi: { cag: 5, ust: ['#0b0810', '#2a1a22'], fon: gate },
  kanliay: { cag: 8, ust: ['#17060c', '#5a1420'], fon: stairs },
  taht: { cag: 10, ust: ['#08070d', '#241b30'], fon: null }
};
function gate(c) {
  ink(c, 'M-70,-52 L-70,-150 Q-66,-196 0,-204 Q66,-196 70,-150 L70,-52 Z', '#4b4350', EDGE, 3); ink(c, 'M-52,-52 L-52,-146 Q-48,-180 0,-186 Q48,-180 52,-146 L52,-52 Z', '#0a070c', EDGE, 2.6);
  for (let i = -4; i <= 4; i++) { const a = i * 0.3, x = Math.sin(a) * 61, y = -138 - Math.cos(a) * 55; c.save(); c.translate(x, y); c.rotate(a); ink(c, 'M-9,-8 L9,-8 L7,9 L-7,9 Z', i ? '#5d5463' : '#786d7c', EDGE, 1.8); c.restore(); }
  for (const s of [-1, 1]) for (let y = -126; y < -56; y += 22) ink(c, `M${s * 52},${y} L${s * 71},${y} L${s * 71},${y + 20} L${s * 52},${y + 20} Z`, y % 44 ? '#544b5a' : '#5d5463', EDGE, 1.6);
  ink(c, 'M-80,-52 L80,-52 L86,-44 L-86,-44 Z', '#3c3541', EDGE, 2);
}
function stairs(c) {
  for (let i = 0; i < 7; i++) { const w = 62 - i * 4.4, y = -50 - i * 9; ink(c, `M${-w},${y} L${w},${y} L${w - 1.6},${y - 9} L${-w + 1.6},${y - 9} Z`, dark('#6a4a55', i * 0.06), EDGE, 1.6); seam(c, `M${-w + 3},${y - 8} L${w - 3},${y - 8}`, 'rgba(255,150,140,0.28)', 1.1); }
  for (const s of [-1, 1]) { ink(c, `M${s * 60},-46 L${s * 74},-46 L${s * 70},-168 L${s * 58},-168 Z`, '#3a2630', EDGE, 2.2); ink(c, `M${s * 54},-168 L${s * 76},-168 L${s * 64},-186 Z`, '#4a303c', EDGE, 2); }
}
/* Obsidyen taht. k: 0 sağlam, 1 yıkılmış */
const THRONE = [['M-44,-46 L-44,-100 L-34,-106 L-38,-206 L-24,-184 L-13,-226 L-4,-188 L-4,-46 Z', '#17121e'], ['M44,-46 L44,-100 L34,-106 L38,-206 L24,-184 L13,-226 L4,-188 L4,-46 Z', '#110d17'], ['M-25,-104 L-27,-172 L0,-192 L27,-172 L25,-104 Z', '#2a2136'], ['M-36,-84 L36,-84 L38,-104 L-38,-104 Z', '#3a2f49'], ['M-52,-40 L52,-40 L46,-56 L-46,-56 Z', '#221a2c']];
function throne(g, k = 0) {
  g.save(); g.translate(0, -46); g.scale(FAR, FAR); g.translate(0, 46);
  THRONE.forEach(([d, fill], i) => { const s = i % 2 ? 1 : -1, fall = ease(clamp(k * 1.5 - i * 0.1, 0, 1)); g.save(); g.globalAlpha *= 1 - fall * 0.9; g.translate(s * fall * (18 + i * 7), fall * (60 + i * 9)); g.rotate(s * fall * 0.5); ink(g, d, fill, '#6d5a86', 1.8); g.restore(); });
  if (k > 0) dust(g, 0, -90, 46, k, 34, '#8b7da0', -40);
  g.restore();
}

/* ==================== KİŞİLER ==================== */
/* o: { x, y, aim, act: tavır (actor.js), still: false ise kılıç a, out'tadır, kneel (0–1), alpha, k: boy, tilt, walk: yürüyüş, sargi } • blade null ise eli boştur. Dönen: elinin yeri sorulabilsin diye duruşu. */
function body(s, id, pal, blade, o) {
  const { x = 0, y = 0, kneel = 0, k = 1, still = true } = o, role = { ...o, pal, blade, x, y: y + FEET, k: BIG * k, kneel, act: kneel > 0 ? 'diz' : still ? o.act || (blade ? 'sirt' : 'dur') : 'tut', high: o.high ?? 2, idle: !s.calm }, p = play(s.g, s.key(id), role, s.clock);
  return { hand: () => (p ? handOf(p, role) : [x, y]), off: () => (p ? handOf(p, role, true) : [x, y]) };
}
/* Oyuncuya göre aynı kişi hep aynı yandadır: sen solda, ortak sağda. */
const you = (s, o, armed = true) => body(s, 'sen', s.cast.sen, armed ? s.cast.kilic : null, { x: -30, aim: 0, ...o });
const mate = (s, pal, blade, o) => body(s, 'es', s.cast[pal], blade ? s.cast[blade] : null, { x: 32, aim: Math.PI, ...o });
/* 500'ün kolu: sargı göğsündedir; k: 1 sarılı, 0 çözülmüş */
const wrapped = (s, k, o) => mate(s, 'es', null, { x: 34, act: 'sarili', sargi: k, ...o });
/* Çözülen veya rüzgârla sürüklenen sargı */
function ribbon(g, x, y, len, sway, t, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; g.lineCap = 'round'; for (const [color, w] of [[EDGE, 6.4], ['#efe9de', 4]]) { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 12; i++) { const k = i / 12, px = x + sway * k + Math.sin(t * 3 + k * 7) * 9 * k, py = y + len * k + Math.cos(t * 2.4 + k * 5) * 3 * k; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); } g.restore();
}
/* Yere saplı kılıç: ucu taşın içindedir. */
function stuck(s, b, x, y, k = 0.9) { const { g } = s; g.save(); g.beginPath(); g.rect(x - 60, y - 90, 120, 90 + FEET + 2 - y); g.clip(); blade(g, b, x, y, Math.PI / 2, k); g.restore(); g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(x, FEET + 2, 14, 3.4, 0, 0, TAU); g.fill(); }
/* Uçan ya da yerde yatan kılıç; ucu `a` yönünde */
function blade(g, b, x, y, a, k = 1) { g.save(); g.translate(x, y); g.rotate(a); g.scale(BIG * k, BIG * k); sword(g, b); g.restore(); }

/* ==================== IŞIK VE PARÇACIK ==================== */
function glow(g, rgb, x, y, r, alpha) { if (alpha <= 0) return; g.save(); g.globalAlpha *= Math.min(1, alpha); g.globalCompositeOperation = 'lighter'; g.drawImage(light(rgb), x - r, y - r, r * 2, r * 2); g.restore(); }
/* Bütün ekranı kaplar; kameradan bağımsızdır. */
function wash(s, color, alpha) { if (alpha <= 0) return; const { g } = s; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = Math.min(1, alpha); g.fillStyle = color; g.fillRect(0, 0, s.W, s.H); g.restore(); }
/* Savrulup sönen tanecikler. k: 0–1 */
function dust(g, x, y, r, k, n, color, rise = -30, size = 2.4) {
  g.save(); g.fillStyle = color; const base = g.globalAlpha;
  for (let i = 0; i < n; i++) { const a = noise(i) * TAU, d = r * (0.3 + noise(i + 50) * 0.9) * (0.4 + k), life = clamp(k * 1.5 - noise(i + 99) * 0.5, 0, 1); if (life <= 0 || life >= 1) continue; g.globalAlpha = base * (1 - life); const q = size * (0.6 + noise(i + 7)); g.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7 + rise * life, q, q); } g.restore();
}
/* Bir noktadan ötekine akan ışık damlaları */
function stream(g, [x1, y1], [x2, y2], t, n, rgb, bend = -26) { for (let i = 0; i < n; i++) { const k = (t * 0.55 + i / n) % 1, x = mix(x1, x2, k), y = mix(y1, y2, k) + Math.sin(k * Math.PI) * bend + Math.sin(t * 5 + i) * 2; glow(g, rgb, x, y, 7 + 4 * Math.sin(k * Math.PI), 0.85 * Math.sin(k * Math.PI)); } }
function sparks(g, x, y, t, n, color = '#ffe08a') { g.save(); g.strokeStyle = color; g.lineWidth = 1.5; for (let i = 0; i < n; i++) { const k = (t * (1.3 + noise(i)) + noise(i + 20)) % 1, a = noise(i + 40) * TAU, d = 6 + k * 42; g.globalAlpha = 1 - k; g.beginPath(); g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d + k * k * 18); g.lineTo(x + Math.cos(a) * (d + 7), y + Math.sin(a) * (d + 7) + k * k * 22); g.stroke(); } g.restore(); }
/* Ekranı boydan boya kesen tek çizgi. k: çizilişi • fade: sönüşü */
function slash(s, k, fade, crimson) {
  if (k <= 0 || fade <= 0) return; const { g } = s, w = s.w * 0.62, tilt = -0.34; g.save(); g.translate(0, -24); g.rotate(tilt); g.globalAlpha = fade; const to = mix(-w, w, ease(k));
  for (const [h, color] of crimson ? [[5, 'rgba(190,14,24,0.6)'], [2.2, '#ff3b36'], [0.8, '#ffe9e2']] : [[5, 'rgba(210,20,30,0.75)'], [2, '#dfe9fb'], [0.8, '#ffffff']]) { g.fillStyle = color; g.beginPath(); g.moveTo(-w, 0); g.lineTo(mix(-w, to, 0.6), -h); g.lineTo(to, 0); g.lineTo(mix(-w, to, 0.6), h); g.closePath(); g.fill(); } g.restore();
}
/* Yerdeki çatlak: ortadan dışa yürür. */
const CRACKS = Array.from({ length: 12 }, (_, i) => { let a = i / 12 * TAU + noise(i) * 0.4, x = 0, y = 0; const pts = [[0, 0]], n = 4 + (i % 3) * 2; for (let j = 1; j <= n; j++) { a += (noise(i * 7 + j) - 0.5) * 1.1; x += Math.cos(a) * 9; y += Math.sin(a) * 4.6; pts.push([x, y]); } return pts; });
function cracks(g, x, y, k, color = '#050308', w = 2.6) {
  if (k <= 0) return; g.save(); g.translate(x, y); g.fillStyle = color;
  for (const pts of CRACKS) { const n = Math.max(1, k * (pts.length - 1)), at = j => { const q = Math.min(j, n), i = Math.floor(q), p = pts[i], o = pts[Math.min(pts.length - 1, i + 1)]; return [mix(p[0], o[0], q - i), mix(p[1], o[1], q - i)]; }; g.beginPath(); for (let j = 0; j <= Math.ceil(n); j++) { const [px, py] = at(j), h = w * (1 - Math.min(j, n) / n) * 0.6; g.lineTo(px, py - h); } for (let j = Math.ceil(n); j >= 0; j--) { const [px, py] = at(j), h = w * (1 - Math.min(j, n) / n) * 0.6; g.lineTo(px, py + h); } g.fill(); }
  g.restore();
}
function chains(g, k, x, y) {
  for (const [x1, y1] of [[-88, -190], [92, -200], [-104, -26], [106, -14]]) { const n = 13, a = Math.atan2(y - y1, x - x1); for (let i = 0; i <= n * k; i++) { const q = i / n; g.save(); g.translate(mix(x1, x, q), mix(y1, y, q) + Math.sin(q * Math.PI) * 9); g.rotate(a + (i % 2 ? 0.5 : -0.2)); g.beginPath(); g.ellipse(0, 0, 6.6, i % 2 ? 2 : 3.8, 0, 0, TAU); g.strokeStyle = EDGE; g.lineWidth = 4.4; g.stroke(); g.strokeStyle = '#7d6a92'; g.lineWidth = 2; g.stroke(); g.restore(); } }
}
/* Gün ışığı: yukarıdan inen üç huzme */
function rays(s, k) { if (k <= 0) return; const { g } = s; g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, lean, w] of [[-34, -46, 26], [4, 8, 34], [40, 58, 24]]) { g.globalAlpha = 0.16 * k; g.fillStyle = '#ffe6a6'; g.beginPath(); g.moveTo(x - w * 0.3, -230); g.lineTo(x + w * 0.3, -230); g.lineTo(x + lean * 1.6 + w * 1.5, 150); g.lineTo(x + lean * 1.6 - w * 1.5, 150); g.fill(); } g.restore(); glow(g, SUN, 0, -150, 150, 0.7 * k); }

/* ==================== MÜHÜR ==================== */
const ZIG = [[2, -1], [-4, -0.7], [5, -0.4], [-3, -0.1], [4, 0.22], [-5, 0.5], [3, 0.78], [-2, 1]]; // kırığın ağzı: [x, y / yarıçap]
function crest(g, art, x, y, r, alpha = 1) { if (!art || alpha <= 0) return; g.save(); g.globalAlpha *= alpha; g.drawImage(art, x - r, y - r, r * 2, r * 2); g.restore(); }
/* İki yarı: `gap` kadar ayrılır, `turn` kadar yana yatar. */
function halves(g, art, x, y, r, gap, turn, alpha = 1, fall = 0) {
  if (!art || alpha <= 0) return;
  for (const s of [-1, 1]) { g.save(); g.globalAlpha *= alpha; g.translate(x + s * gap, y + fall * (s < 0 ? 1 : 0.7)); g.rotate(s * turn); g.beginPath(); g.moveTo(s * r * 1.1, -r * 1.05); for (const [zx, zy] of ZIG) g.lineTo(zx * r / 40, zy * r * 1.05); g.lineTo(s * r * 1.1, r * 1.05); g.closePath(); g.clip(); g.drawImage(art, -r, -r, r * 2, r * 2); g.restore(); }
}
function kintsugi(g, x, y, r, k) { if (k <= 0) return; g.save(); g.translate(x, y); g.lineJoin = g.lineCap = 'round'; for (const [w, color] of [[7, 'rgba(255,190,70,0.4)'], [3, '#ffd873'], [1.2, '#fffbe6']]) { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); ZIG.forEach(([zx, zy], i) => { if (i / (ZIG.length - 1) > k) return; if (i) g.lineTo(zx * r / 40, zy * r); else g.moveTo(zx * r / 40, zy * r); }); g.stroke(); } g.restore(); }

/* ==================== ADIMLAR ==================== */
/* s: { g, w, h: birim cinsinden ekran, W, H, clock, calm, cast, art(ad) } • t: adımın içinde geçen süre • d: adımın süresi */
const calmer = (s, a) => (s.calm ? a * 0.35 : a); // ani ışıklar hareketi azaltan cihazda söner gibi gelir
/* Kısa ve parlak anlar: geçmişten üç kare. */
function past(s, i, k) {
  const { g } = s; wash(s, ['#3a0d10', '#0f1c38', '#2c2413'][i], calmer(s, 0.94) * k); g.save(); g.globalAlpha = k;
  glow(g, [FIRE, MOON, GOLD][i], 0, -20, 120, 0.7); body(s, 'anisen', s.cast.anisen, null, { x: i === 1 ? 26 : -26, y: 14, k: 1.3, aim: i === 1 ? Math.PI : 0, kneel: 1, tilt: (i === 1 ? 1 : -1) * 0.7 }); body(s, 'anies', s.cast.anies, null, { x: i === 1 ? -18 : 18, y: 14, k: 1.3, aim: i === 1 ? 0 : Math.PI, kneel: 0.9 }); g.restore();
}
/* Mühür Bekçisi savaştaki bedeniyle diz çöker ve küle döner. */
const guard = (s, o) => { const { g } = s, { x = 0, sink = 0, alpha = 1, k = 0 } = o; if (alpha <= 0) return; s.boss ||= createEnemy(createBattle(), 'bekci', 0, 0, 0, chiefAt(500)); const e = s.boss; e.state = 'diz'; e.t = k; e.time = 1; e.face = 2.8; g.save(); g.globalAlpha *= alpha; const z = BIG / 1.22 * 0.56, foot = 15 * e.r / 18 * 1.22; zoom(true); g.translate(x, FEET - 9 + sink); g.scale(z, z); drawEnemy(g, e, 0, -foot, true, s.clock, null, 5); zoom(false); g.restore(); };
const mark = (s, [x, y], a) => { crest(s.g, s.art('tam'), x, y, 7, a); glow(s.g, GOLD, x, y, 20, a * 0.9); };
/* Fırlatılan dalga */
const ringOut = (g, x, y, k, color) => { if (k <= 0 || k >= 1) return; g.save(); g.globalAlpha *= 1 - k; g.strokeStyle = color; g.lineWidth = 9 * (1 - k) + 1; g.beginPath(); g.ellipse(x, y, 160 * ease(k), 70 * ease(k), 0, 0, TAU); g.stroke(); g.restore(); };

const SHOTS = {
  /* ---- 500 ---- */
  boss_kneel_ash_door_eclipse_glow: ['kapi', (s, t, d) => { const k = span(t, 0, 1.1), ash = span(t, d * 0.45, d); glow(s.g, GOLD, 0, -106, 66 + 5 * Math.sin(t * 2), 0.2 + 0.7 * ease(k)); crest(s.g, s.art('tam'), 0, -107, 24, 0.25 + 0.75 * k); guard(s, { x: 26, k, alpha: 1 - ash }); dust(s.g, 26, -34, 44, ash, 60, '#b9ab8e', -52, 3); you(s, { x: -44, y: 14, act: 'gard' }); }],
  camera_pullback_partner_enters_bandaged: ['kapi', (s, t) => { const k = ease(span(t, 0.2, 2)), x = mix(96, 34, k); push(s, mix(1.34, 1, ease(span(t, 0, 2)))); door(s, 1); you(s, { x: -40, aim: t > 0.7 ? 0 : -1.2 }); wrapped(s, 1, { x, walk: k < 1 ? t * 7 : 0 }); }],
  partner_unwraps_bandage_transfer_mark_glows: ['kapi', (s, t) => { const k = span(t, 0.4, 1.9), on = ease(span(t, 1.6, 2.6)); push(s, mix(1, 1.3, ease(span(t, 0, 3))), 24, -28); door(s, 1); you(s, { x: -40 }); const p = wrapped(s, 1 - k), [x, y] = p.off(); if (k > 0) ribbon(s.g, x, y + 2, 14 + k * 24, -8 - k * 10, t, 1 - span(t, 2.7, 3.4) * 0.6); mark(s, [x, y], on * (0.8 + 0.2 * Math.sin(t * 6))); }],
  hilt_emblem_drains_energy_link_sword_trembles: ['kapi', (s, t, d) => { const k = span(t, 0, d), j = s.calm ? 0 : Math.sin(t * 46) * 0.7 * k; push(s, mix(1.1, 1.24, k), 0, -14); door(s, 1 - k * 0.4); const a = you(s, { x: -44 + j, a: -0.5 + j * 0.05, still: false, out: 13 }).hand(), b = wrapped(s, 0, { x: 38 }).off(); stream(s.g, a, b, t, 14, k > 0.5 ? GOLD : FIRE); crest(s.g, s.art('tam'), a[0], a[1], 8, 1 - k); mark(s, b, 0.5 + 0.5 * k); wash(s, '#0a0610', k * 0.28); }],
  three_flash_frames_past_deaths_02s: ['kapi', (s, t, d) => { door(s, 0.5); you(s, { x: -40, a: 0.3 }); mark(s, wrapped(s, 0).off(), 0.7); wash(s, '#0a0610', 0.32); const each = (d - 0.8) / 3; for (let i = 0; i < 3; i++) { const at = 0.4 + i * each, q = span(t, at, at + 0.25) * (1 - span(t, at + each - 0.5, at + each - 0.1)); if (q > 0) past(s, i, q * (s.calm ? 0.8 : 1)); } }],
  partner_signature_slash_blackout_015s_single_cut_line: ['kapi', (s, t) => { wash(s, '#000000', 1); if (t >= 0.15) { slash(s, span(t, 0.15, 0.24), 1 - span(t, 0.7, 1.6), false); } }],
  player_kneels_chest_crack_partner_takes_sword: ['kapi', (s, t) => { const k = ease(span(t, 0, 0.7)), take = ease(span(t, 1.4, 2.6)); push(s, 1.1, 8); door(s, 0.35); you(s, { x: -34, kneel: k, tilt: 0.06 * k }, false); if (take < 1) blade(s.g, s.cast.kilic, mix(-10, 16, take), mix(15, -4, take), mix(0.06, -0.9, take), 0.9); mate(s, 'es', take >= 1 ? 'kilic' : null, { x: 34, act: take < 1 ? 'uzat' : 'sirt', reach: Math.sin(Math.min(1, take + 0.4) * Math.PI / 2) * span(t, 0.9, 1.4) }); wound(s, -34, k); wash(s, '#0a0610', 0.3); }],
  center_eclipse_seal_splits_in_two_shards_fly: ['kapi', (s, t) => { const hit = 0.45, k = ease(span(t, hit, 1.4)), y = -46; you(s, { x: -34, kneel: 1 }, false); mate(s, 'es', 'kilic', { x: 32 }); wash(s, '#07040a', 0.84); glow(s.g, t < hit ? GOLD : BLOOD, 0, y, 96, 0.7); if (t < hit) crest(s.g, s.art('tam'), s.calm ? 0 : Math.sin(t * 70) * 1.4 * t, y, 46); else { const turn = span(t, 1.3, 2.1); halves(s.g, s.art('tam'), 0, y, 46, k * 10, k * 0.16, 1 - turn, k * 4); crest(s.g, s.art('kirik'), 0, y, 46, turn); shards(s.g, 0, y, span(t, hit, hit + 1.5)); wash(s, '#ffffff', calmer(s, 0.6) * (1 - span(t, hit, hit + 0.18))); } }],
  partner_pauses_at_threshold_floor_cracks_player_falls: ['kapi', (s, t, d) => { const go = ease(span(t, 0, 1.3)), fall = span(t, 1.9, d); door(s, 0.4 * (1 - fall)); mate(s, 'es', 'kilic', { x: mix(32, 6, go), y: mix(0, -44, go), aim: t > 1.5 && t < 2.6 ? 2.5 : -1.57, k: mix(1, 0.8, go), walk: go < 1 ? t * 7 : 0 }); s.g.save(); s.g.globalAlpha = Math.min(1, fall * 3); s.g.fillStyle = '#030205'; s.g.beginPath(); s.g.ellipse(-34, 22, 46 * ease(fall * 1.6), 17 * ease(fall * 1.6), 0, 0, TAU); s.g.fill(); s.g.restore(); cracks(s.g, -34, 20, span(t, 0.5, 2), '#050308', 5); you(s, { x: -34, y: ease(fall) * 26, kneel: 1, k: 1 - fall * 0.62, alpha: 1 - fall * fall, tilt: -fall * 0.5 }, false); wash(s, '#000000', span(t, d - 0.9, d - 0.1)); }],
  pitch_black_title_card: ['', (s, t) => { wash(s, '#000000', 1); crest(s.g, s.art('kirik'), 0, -92, 34, ease(span(t, 0.3, 1.4)) * 0.9); }],
  /* ---- 501: sığınağın kendisi değişir ---- */
  lobby_warm_empty_stone_hearth_flickers: ['ocak', (s, t) => { const dim = s.calm ? 0 : span(t, 1.2, 1.5) * 0.16 * (1 + Math.sin(t * 40)); s.room('sicak', 1); wash(s, '#0a0610', dim); }],
  light_cools_to_obsidian_grey_bandage_drifts: ['ocak', (s, t, d) => { const k = ease(span(t, 0, 1.3)); if (k < 1) s.room('sicak', 1); s.room('soguk', k); ribbon(s.g, mix(-90, 40, span(t, 0.2, d)), 6 - 12 * Math.sin(span(t, 0.2, d) * Math.PI), 5, 30, t); }],
  anvil_darkens_broken_obsidian_blade_yasak_ocak_label: ['ocak', (s, t) => { const k = ease(span(t, 0, 0.5)); if (k < 1) s.room('soguk', 1); s.room('bos', k); wash(s, '#05060b', 0.34 * (1 - span(t, 0, 0.4))); wash(s, '#dfe8ff', calmer(s, 0.3) * (1 - span(t, 0, 0.16))); }],
  /* ---- 750 ---- */
  partner_back_turned_holding_stolen_sword_blood_moon: ['kanliay', (s, t) => { moon(s, 1); you(s, { x: -44, y: 8, aim: -0.3 }); mate(s, 'ortulu', 'eski', { x: 22, y: -12, aim: -1.57 }); wash(s, '#12030a', 0.5 * (1 - ease(span(t, 0, 0.9)))); }],
  partner_turns_stance_falters_draws_blade: ['kanliay', (s, t) => { const turn = t > 0.35, back = ease(span(t, 0.5, 0.9)) * (1 - ease(span(t, 1, 1.7))), draw = ease(span(t, 1.7, 2.3)); moon(s, 1); you(s, { x: -44, y: 8, act: t > 1.7 ? 'gard' : 'sirt' }); const p = mate(s, 'ortulu', 'eski', { x: 22 + back * 9, y: -12 * (1 - draw), aim: turn ? Math.PI : -1.57, still: draw < 0.05, a: mix(-0.6, 0.9, draw), out: mix(12, 19, draw), tilt: back * 0.1, lean: 0.1 * draw }); if (draw > 0 && draw < 1) { const [x, y] = p.hand(); glow(s.g, SILVER, x, y, 34, Math.sin(draw * Math.PI)); s.g.fillStyle = '#ffffff'; glint(s.g, x - 40, y - 30, 16 * Math.sin(draw * Math.PI), t * 3); } }],
  blades_lock_sparks_broken_seal_resonates_with_stolen_sword: ['kanliay', (s, t) => { const j = s.calm ? 0 : Math.sin(t * 38) * 0.6; push(s, mix(1, 1.22, ease(span(t, 0, 2))), 0, -26); moon(s, 0.8); crest(s.g, s.art('kirik'), 0, -100, 26, 0.35 + 0.35 * Math.sin(t * 4) ** 2); you(s, { x: -40 + j, still: false, a: -0.72, out: 19, lean: 0.2, wide: 1.6, sink: 0.8 }); mate(s, 'ortulu', 'eski', { x: 40 + j, still: false, a: 0.72, out: 19, lean: 0.2, wide: 1.6, sink: 0.8 }); glow(s.g, BLOOD, 0, -36, 46 + 8 * Math.sin(t * 9), 0.8); glow(s.g, SILVER, 0, -36, 24, 0.9); s.g.fillStyle = '#ffffff'; glint(s.g, 0, -36, 17 + 5 * Math.sin(t * 31), t * 5); sparks(s.g, 0, -36, t, 22); }],
  partner_mask_cracks_panic_leaps_back: ['kanliay', (s, t) => { const crack = span(t, 0.3, 1.1), leap = ease(span(t, 1.5, 2)), x = mix(28, 50, leap); push(s, mix(1.25, 1, leap), 20, -30); moon(s, 0.9); you(s, { x: -30, still: leap > 0.2, a: 0, out: 17 }); mate(s, t > 1.1 ? 'yuz' : 'ortulu', 'eski', { x, y: -Math.sin(leap * Math.PI) * 20, still: false, a: 1.25, out: 13, lean: -0.14, tilt: 0.05 + 0.05 * Math.sin(t * 9) }); if (crack > 0 && t < 1.7) { shards(s.g, x - 4, -50, span(t, 0.9, 1.7), 0.4, '#c9b8d6'); if (t < 1.1) { s.g.save(); s.g.globalAlpha *= crack; seam(s.g, 'M20,-58 L25,-52 L21,-47 L27,-42 M25,-52 L31,-54', '#ffd9a0', 1.8); s.g.restore(); } } wash(s, '#12030a', 0.2 + (s.calm ? 0 : 0.12 * Math.sin(t * 6.2) ** 8)); }],
  flash_loop1_warm_smile_05s_player_hesitates: ['kanliay', (s, t, d) => { const a = span(t, 0.5, 0.75) * (1 - span(t, d - 1.1, d - 0.7)); moon(s, 0.7); you(s, { x: -30, tilt: -0.05 * span(t, 0.9, 1.5) }); mate(s, 'yuz', 'eski', { x: 50, still: false, a: 1.25, out: 13 }); if (a > 0) { s.g.save(); s.g.globalAlpha = a; wash(s, '#f3c98a', a * 0.94); body(s, 'anies', s.cast.anies, null, { x: 0, y: 58, aim: 0.3, k: 1.9, act: 'onay', onay: 9 }); glow(s.g, SUN, 0, -50, 150, 0.6); s.g.restore(); } }],
  partner_retreats_up_stairs_drops_memory_shard: ['kanliay', (s, t, d) => { const k = ease(span(t, 0.1, 2.2)), drop = span(t, 0.5, 1.2); moon(s, 0.8); mate(s, 'yuz', 'eski', { x: mix(50, 0, Math.min(1, k * 1.8)), y: mix(0, -96, k), k: mix(1, 0.56, k), aim: -1.57, walk: k < 1 ? t * 9 : 0, alpha: 1 - span(t, 2, 2.6) }); you(s, { x: -30, aim: -0.7 }); crystal(s.g, 30, mix(-30, 14, drop * drop), drop < 1 ? t * 6 : 0.4, s.clock); wash(s, '#0a0306', 0.6 * span(t, d - 0.6, d)); }],
  /* ---- 1000 ---- */
  crowned_partner_rises_from_obsidian_throne_plants_stolen_sword_draws_true_blade: ['taht', (s, t) => { const up = ease(span(t, 0.5, 1.7)), plant = span(t, 1.8, 2.05), draw = ease(span(t, 2.9, 3.6)); push(s, mix(1.2, 1, ease(span(t, 0, 2.4))), 0, -24); eclipse(s, 0.6); throne(s.g); if (plant < 1) mate(s, 'tacli', 'eski', { x: 0, y: mix(-44, -24, up), aim: 1.2, kneel: 1 - up }); else { mate(s, 'tacli', draw > 0 ? 'altin' : null, { x: 0, y: -24, aim: 1.2, still: draw < 0.5, a: mix(1.4, -2.5, draw), out: 18 }); if (draw > 0 && draw < 1) glow(s.g, GOLD, 10, -40, 46, Math.sin(draw * Math.PI)); } if (plant > 0) { stuck(s, s.cast.eski, 40, mix(-70, -36, plant)); cracks(s.g, 40, 20, plant * 0.6); ringOut(s.g, 40, 18, span(t, 2, 2.7), '#b79cff'); } you(s, { x: -50, y: 16, aim: -0.6 }); }],
  shockwave_pushback_cracked_dark_eclipse_bg: ['taht', (s, t) => { const k = span(t, 0.25, 1.1), back = ease(span(t, 0.3, 0.8)); shake(s, t, 0.25, 1.1); eclipse(s, 0.6 + 0.4 * ease(k)); throne(s.g); fracture(s, span(t, 0.3, 1.2)); mate(s, 'tacli', 'altin', { x: 12, y: -16, aim: Math.PI, still: false, a: mix(0.3, 2.6, back), out: 20 }); you(s, { x: mix(-24, -56, back), still: false, a: 0.4, out: 14, tilt: -0.14 * back }); ringOut(s.g, 12, 0, k, '#8d63ff'); ringOut(s.g, 12, 0, span(t, 0.5, 1.5), '#ff8a4a'); cracks(s.g, 12, 8, k, '#0b0416', 4); wash(s, '#1b0f36', 0.24 * k); }],
  crown_shatters_partner_kneels_cold_fire_fades: ['taht', (s, t) => { const k = span(t, 0.5, 1.4), down = ease(span(t, 0.8, 1.7)); push(s, mix(1.3, 1, ease(span(t, 0.7, 1.8))), 24, -40); eclipse(s, 0.7 * (1 - span(t, 1, 3.4))); throne(s.g); crest(s.g, s.art('kirik'), 0, -112, 15, 0.8); mate(s, t > 0.5 ? 'yenik' : 'tacli', t < 1.2 ? 'altin' : null, { x: 30, kneel: down }); if (t >= 1.2) blade(s.g, s.cast.altin, 40, 20, 0.12, 0.9); if (k > 0) { shards(s.g, 28, -62, k, 0.8, '#f2c14e'); shards(s.g, 28, -60, span(t, 0.55, 1.6), 0.5, '#2a1d36'); wash(s, '#ffe9c0', calmer(s, 0.5) * (1 - span(t, 0.5, 0.7))); } glow(s.g, MOON, 30, -18, 60, 0.6 * (1 - span(t, 1, 3.6))); you(s, { x: -34, act: 'gard' }); }],
  player_blade_at_neck_two_emblems_orbit_apart: ['taht', (s, t) => { const k = ease(span(t, 0, 0.8)), out = 20 + 22 * ease(span(t, 0.6, 3.4)), a = s.calm ? 0.2 : s.clock * 0.7; push(s, 1.1, 4); throne(s.g); mate(s, 'yenik', null, { x: 38, y: -16, kneel: 1 }); you(s, { x: -46, y: -4, still: false, a: mix(0.6, 0.03, k), out: 15 }); for (const [i, id] of ['sen', 'es'].entries()) { const q = a + i * Math.PI, x = Math.cos(q) * out, y = -96 + Math.sin(q) * out * 0.4; glow(s.g, i ? s.cast.isik[1] : s.cast.isik[0], x, y, 26, 0.6); crest(s.g, s.art(id), x, y, 14); } }],
  /* ---- Dört kapanış ---- */
  player_drops_blade_extends_hand_kintsugi_seal_rejoins_daylight: ['taht', (s, t) => { const drop = span(t, 0.2, 0.8), join = ease(span(t, 0.9, 2)), gold = span(t, 1.8, 3), sun = ease(span(t, 2, 3.8)); throne(s.g); rays(s, sun); mate(s, 'yenik', null, { x: 30, kneel: 1 - ease(span(t, 2.8, 3.6)) * 0.4 }); you(s, { x: -22, act: 'uzat', reach: ease(span(t, 0.5, 1.4)) }, false); blade(s.g, s.cast.kilic, -44, mix(-6, 20, drop * drop), mix(0.6, Math.PI, drop), 0.9); if (gold < 1) halves(s.g, s.art('tam'), 0, -96, 32, mix(26, 0, join), mix(0.4, 0, join)); crest(s.g, s.art('onarilmis'), 0, -96, 32, span(t, 2.8, 3.4)); if (t < 3.4) kintsugi(s.g, 0, -96, 32, gold); glow(s.g, GOLD, 0, -96, 74, 0.8 * gold); wash(s, '#ffcf87', 0.12 * sun); }],
  throne_crumbles_to_dust_sunlight_through_gate: ['taht', (s, t) => { throne(s.g, span(t, 0.2, 2.6)); rays(s, 1); crest(s.g, s.art('onarilmis'), 0, -96, 32, 1 - span(t, 0, 0.9)); const go = span(t, 1.8, 4), y = mix(0, -26, go), k = mix(1, 0.86, go), walk = go > 0 ? t * 6 : 0, aim = go > 0 ? -1.57 : 0; you(s, { x: mix(-22, -13, go), y, k, walk, aim, still: true }, false); mate(s, 'yenik', null, { x: mix(30, 15, go), y, k, walk, aim: go > 0 ? -1.57 : Math.PI, kneel: 0.6 * (1 - ease(span(t, 0, 0.8))) }); wash(s, '#ffcf87', 0.12); wash(s, '#fff4d6', 0.85 * span(t, 3.1, 4)); }],
  blackout_015s_single_crimson_slash_partner_smiles_to_ash: ['taht', (s, t, d) => { if (t < 0.15) { wash(s, '#000000', 1); return; } const ash = span(t, 1.7, d - 0.2); throne(s.g); you(s, { x: -10, aim: 0, still: false, a: 1.1, out: 20 }); mate(s, 'yenik', null, { x: 34, kneel: 1, alpha: 1 - ash }); dust(s.g, 34, -8, 30, ash, 60, '#c9bcc4', -60); glow(s.g, BLOOD, 34, -10, 40, 0.5 * ash * (1 - ash) * 4); wash(s, '#000000', 0.86 * (1 - span(t, 0.8, 1.4))); slash(s, span(t, 0.15, 0.24), 1 - span(t, 0.6, 1.1), true); }],
  split_seal_on_floor_player_walks_past_empty_throne_into_night: ['taht', (s, t, d) => { const go = span(t, 0.4, d); throne(s.g); s.g.save(); s.g.translate(26, 22); s.g.scale(1, 0.4); halves(s.g, s.art('tam'), 0, 0, 20, 7, 0.3, 0.85); s.g.restore(); you(s, { x: mix(-10, -62, go), y: mix(0, -34, go), k: mix(1, 0.74, go), aim: go > 0 ? -2.2 : 0, act: 'omuz', walk: go > 0 && go < 1 ? t * 5.4 : 0 }); wash(s, '#060a1a', 0.42 + 0.5 * span(t, d - 1.4, d)); }],
  player_drives_broken_seal_into_throne_shadow_chains_bind_partner: ['taht', (s, t) => { const hit = span(t, 0.5, 0.9), k = span(t, 0.9, 2.2); shake(s, t, 2.1, 2.5); throne(s.g); mate(s, 'yenik', null, { x: 0, y: -40, aim: 1.2, kneel: 1, tilt: k >= 1 && !s.calm ? Math.sin(t * 7) * 0.03 : 0 }); crest(s.g, s.art('kirik'), 0, mix(-60, -112, ease(hit)), mix(12, 18, hit)); glow(s.g, BLOOD, 0, -112, 60, hit * 0.8); chains(s.g, k, 0, -30); you(s, { x: -42, y: 4, aim: -0.8, still: hit >= 1, a: mix(-1.2, 0.1, hit), out: 20 }); wash(s, '#120a1e', 0.36 * k); }],
  player_reclaims_original_sword_descends_stairs: ['taht', (s, t, d) => { const take = ease(span(t, 0.2, 1)), go = span(t, 1.3, d); throne(s.g); mate(s, 'yenik', null, { x: 0, y: -40, aim: 1.2, kneel: 1 }); chains(s.g, 1, 0, -30); crest(s.g, s.art('kirik'), 0, -112, 18); wash(s, '#0a0612', 0.4 + 0.3 * go); if (take < 1) blade(s.g, s.cast.donen, mix(34, -22, take), mix(-44, 0, take), mix(Math.PI / 2, 0.6, take), 0.9); body(s, 'sen', s.cast.sen, take < 1 ? null : s.cast.donen, { x: mix(-34, -26, go), y: go * 74, k: mix(1, 1.5, go), aim: take < 1 ? -0.2 : 1.45, act: take < 1 ? 'uzat' : 'sirt', walk: go > 0 ? t * 5.6 : 0 }); wash(s, '#000000', 0.8 * span(t, d - 0.9, d)); }],
  player_stabs_heart_of_throne_both_emblems_turn_to_ash: ['taht', (s, t) => { const hit = ease(span(t, 0.3, 0.6)), k = span(t, 0.6, 3.6), ash = span(t, 1, 2.8); shake(s, t, 0.55, 3); throne(s.g, k * 0.9); fracture(s, span(t, 0.6, 1.6)); mate(s, 'yenik', null, { x: 46, y: 10, kneel: 1 - ease(span(t, 1.4, 2.4)) }); you(s, { x: mix(-34, -8, hit), y: mix(6, -14, hit), aim: -0.9, still: false, a: 0, out: mix(8, 24, hit) }); for (const [x, id] of [[-38, 'sen'], [38, 'es']]) { crest(s.g, s.art(id), x, -112, 17, 1 - ash); dust(s.g, x, -112, 20, ash, 34, '#b7aeb9', -34); } wash(s, '#fff1dc', calmer(s, 0.7) * (1 - span(t, 0.6, 0.85)) * (t > 0.58 ? 1 : 0)); }],
  two_unchained_silhouettes_walk_opposite_ways_through_ruined_gate: ['taht', (s, t, d) => { const k = span(t, 0.3, d), x = mix(16, 92, k); rays(s, 0.5); s.g.save(); s.g.translate(0, -46); s.g.scale(FAR, FAR); s.g.translate(0, 46); gate(s.g); s.g.restore(); glow(s.g, SILVER, 0, -100, 84, 0.9); body(s, 'golge', s.cast.golge, null, { x: -x, aim: -2.45, walk: t * 5 + 1 }); body(s, 'golgees', s.cast.golgees, null, { x, aim: -0.69, walk: t * 5 + 2 }); if (!s.calm) gust(s, t); wash(s, '#d9e4f2', 0.5 * span(t, d - 0.9, d)); }]
};
export const VISUALS = Object.freeze(Object.keys(SHOTS));

/* ==================== TEKRARLANAN PARÇALAR ==================== */
/* Kamera yaklaşır; x, y: baktığı nokta. İkisi de zemini yeniden serer: adımın en başında çağrılır. */
function push(s, k, x = 0, y = -20) { s.g.translate(x, y); s.g.scale(k, k); s.g.translate(-x, -y); s.back(); }
function shake(s, t, from, to) { if (s.calm || t < from || t > to) return; const k = (1 - span(t, from, to)) * 3.4; s.g.translate(Math.sin(t * 71) * k, Math.cos(t * 83) * k); s.back(); }
function door(s, k) { glow(s.g, GOLD, 0, -106, 70, 0.7 * k); crest(s.g, s.art('tam'), 0, -107, 24, k); }
function moon(s, k) { const { g } = s; g.save(); g.globalAlpha *= k; disc(g, 0, -132, 23, '#c4252c', '#5b0d16', 2); disc(g, -7, -138, 5, 'rgba(90,8,18,0.5)', null); disc(g, 8, -127, 7, 'rgba(90,8,18,0.4)', null); g.restore(); glow(g, BLOOD, 0, -132, 100, 0.75 * k); }
function eclipse(s, k) { if (k <= 0) return; const { g } = s; glow(g, '156,110,255', 0, -138, 110, 0.8 * k); g.save(); g.globalAlpha *= Math.min(1, k * 1.4); disc(g, 0, -138, 37, '#07050c', '#ffb25a', 2.6); g.restore(); }
function wound(s, x, k) { glow(s.g, FIRE, x + 7, -20, 30, 0.9 * k); s.g.save(); s.g.translate(x + 7, -14); s.g.globalAlpha *= k; seam(s.g, 'M-4,-16 L2,-10 L-3,-5 L4,1 L0,7 M2,-10 L8,-12 M-3,-5 L-9,-3', '#7a1410', 4); seam(s.g, 'M-4,-16 L2,-10 L-3,-5 L4,1 L0,7 M2,-10 L8,-12 M-3,-5 L-9,-3', '#ffd9a0', 1.7); s.g.restore(); }
/* Uçuşan üçgen kırıklar */
function shards(g, x, y, k, size = 1, color = '#f3d58c') { if (k <= 0 || k >= 1) return; g.save(); g.fillStyle = color; g.strokeStyle = EDGE; g.lineWidth = 0.9; for (let i = 0; i < 22; i++) { const a = noise(i + 3) * TAU, d = (26 + noise(i + 60) * 92) * ease(k) * size, r = (2.4 + noise(i + 31) * 5) * (0.5 + size * 0.5); g.globalAlpha = 1 - k; g.save(); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d + k * k * 34); g.rotate(a + k * 6 * (noise(i) - 0.5)); g.beginPath(); g.moveTo(r, 0); g.lineTo(-r * 0.6, r * 0.6); g.lineTo(-r * 0.4, -r * 0.8); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.restore(); }
function crystal(g, x, y, turn, clock) { glow(g, MOON, x, y, 24, 0.6 + 0.2 * Math.sin(clock * 4)); g.save(); g.translate(x, y); g.rotate(turn); ink(g, 'M0,-8 L4.6,-1 L1.6,7.6 L-3.8,3 Z', '#bfe0ff', EDGE, 1.4); seam(g, 'M0,-8 L0.6,1 L1.6,7.6 M0.6,1 L-3.8,3', '#ffffff', 0.9); g.restore(); }
/* Tahtın arkasındaki karanlık çatlar. */
const RIFTS = ['M-8,-236 L-22,-204 L-14,-186 L-40,-150 L-34,-128 L-62,-96', 'M10,-240 L20,-206 L44,-190 L40,-160 L70,-128', 'M-22,-204 L-54,-198 L-84,-214', 'M44,-190 L76,-200 L96,-184', 'M-40,-150 L-78,-152'];
function fracture(s, k) { if (k <= 0) return; const { g } = s; g.save(); g.translate(0, -46); g.scale(FAR, FAR); g.translate(0, 46); g.globalAlpha *= k; for (const d of RIFTS) { seam(g, d, '#3a1c74', 5); seam(g, d, '#c8a6ff', 1.6); } g.restore(); }
function gust(s, t) { const { g } = s; g.save(); g.strokeStyle = 'rgba(226,236,250,0.4)'; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 9; i++) { const x = ((t * (60 + i * 9) + i * 71) % 300) - 150, y = -190 + i * 23; g.moveTo(x, y); g.quadraticCurveTo(x + 18, y - 4, x + 36 + i * 3, y + 1); } g.stroke(); g.restore(); }

/* ==================== SAHNE ==================== */
/* Türetilen görünüşler bir kez kurulur: hazır parça görünüşün kendisine bağlıdır (kit.js → stamp). */
const drawn = new Map(), derive = (key, make) => { if (!drawn.has(key)) drawn.set(key, Object.freeze(make())); return drawn.get(key); };
const shade = id => derive(`golge ${id}`, () => { const pal = lookOf(id, 'kizil'); return Object.fromEntries(Object.entries(pal).map(([k, v]) => [k, /^#/.test(v) ? '#1a2130' : v])); }); // yalnızca silüet
const OLD = Object.freeze({ tier: 0, long: true, wide: false }); // ortağın savaşta taşıdığı kılıçların boyu (figures.js)
/* Kim neyle: bütün renk ve kılıçlar savaşın kendi tablolarındandır. who, es: iki kahraman • look: takımın görünüşü • kirik: elindeki obsidyen kırığı mı • giysi, uyanis: Son Mühür zırhı ve kostümün uyanışı */
export function castOf({ who, es, look, kirik, giysi = '', uyanis = 0 }) {
  return { sen: lookOf(who, giysi || look.costume, look.armor, '', uyanis), kilic: bladeOf(who, look, kirik ? 'obsidyen' : 'celik'), eski: bladeOf(who, OLD, 'calinti'), donen: bladeOf(who, look, 'muhur'), altin: bladeOf(es, OLD, 'karanlik'), es: lookOf(es, 'kizil'), ortulu: lookOf(es, '', 0, 'ortulu'), tacli: lookOf(es, '', 0, 'tacli'), yuz: lookOf(es, '', 0, 'yuz'), yenik: lookOf(es, '', 0, 'yenik'), anisen: lookOf(who, 'kizil'), anies: lookOf(es, 'kizil'), golge: shade(who), golgees: shade(es), isik: who === 'sera' ? [MOON, FIRE] : [FIRE, MOON] };
}
/* art(ad): 'tam' | 'kirik' | 'onarilmis' | 'sen' | 'es' simgesinin görüntüsü, inene kadar null • refuge: sığınağın görünüşü (refuge.js → refugeOf), 501 için */
export function createStage(canvas, { cast, art, refuge, calm = false }) {
  const g = canvas.getContext('2d'), rooms = {}; let back = null, key = '', clock = 0, size = null; const keys = {}, s = { g, calm, cast, art, room: (id, a) => room(id, a), key: id => (keys[id] ||= {}) }; const drop = img => { if (img) img.width = img.height = 1; };
  const LOOKS = { sicak: { yer: 'ev', state: 'sicak', kilic: 'celik', fark: { ad: 'bekler', ortak: false, kara: true } }, soguk: { yer: 'ev', state: 'bos', kilic: 'celik', fark: { ad: 'sogur', bez: false } }, bos: { yer: 'demirci', state: 'bos', kilic: 'obsidyen', usta: null } };
  /* Sığınağın bir hâli, kendi tuvalinden kopyalanır */
  function room(id, alpha) {
    const { cw, ch, ratio } = size; if (!rooms[id]) { const node = document.createElement('canvas'); rooms[id] = { node, at: -1, room: createSanctuary(node) }; }
    const r = rooms[id]; if (r.at !== clock) { r.at = clock; r.room.draw({ ...refuge, ...LOOKS[id] }, art(id === 'sicak' ? 'tam' : 'kirik'), cw, ch, { top: ch * 0.16, left: 0, right: 0, bottom: ch * 0.3 }, ratio, clock, calm); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = alpha; g.drawImage(r.node, 0, 0); g.restore();
  }
  function bake(name, W, H, z, ox, oy) {
    const { cag, ust, fon } = SETS[name], area = { x: ARENA.w * 0.35 - ox / z, y: -BACK - oy / z, w: W / z, h: H / z }, floor = paintArena(z, true, area, { cag }), c = floor.getContext('2d'); c.setTransform(z, 0, 0, z, ox, oy); // duvarın dibi arenanın y = 0 çizgisidir
    const top = -oy / z - 1, v = c.createLinearGradient(0, top, 0, BACK - 50); v.addColorStop(0, ust[0]); v.addColorStop(1, ust[1]); c.fillStyle = v; c.fillRect(-ox / z - 1, top, W / z + 2, BACK - 54 - top); c.lineJoin = c.lineCap = 'round'; if (fon) { c.translate(0, -46); c.scale(FAR, FAR); c.translate(0, 46); fon(c); }
    c.setTransform(z, 0, 0, z, ox, oy);
    const e = c.createLinearGradient(0, BACK, 0, (H - oy) / z); e.addColorStop(0, 'rgba(6,3,9,0)'); e.addColorStop(1, 'rgba(6,3,9,0.72)'); c.fillStyle = e; c.fillRect(-ox / z - 1, BACK, W / z + 2, H / z); return floor;
  }
  return {
    /* visual: adımın adı • t, d: adımda geçen süre ve süresi • dt: karenin süresi */
    draw(visual, t, d, dt, cw, ch, ratio) {
      const W = Math.max(1, Math.round(cw * ratio)), H = Math.max(1, Math.round(ch * ratio)), z = Math.min(cw / 146, ch / 226) * ratio, ox = W / 2, oy = H * 0.6, [set, shot] = SHOTS[visual]; clock += dt; size = { cw, ch, ratio };
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } const now = [set, W, H].join(); if (SETS[set] && now !== key) { drop(back); back = bake(set, W, H, z, ox, oy); key = now; }
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#060409'; g.fillRect(0, 0, W, H); g.setTransform(z, 0, 0, z, ox, oy); g.lineJoin = g.lineCap = 'round'; sharpen(z); zoom(false);
      const paint = () => { if (SETS[set]) g.drawImage(back, -ox / z, -oy / z, W / z, H / z); }; paint();
      Object.assign(s, { W, H, w: W / z, clock, back: paint }); shot(s, t, d);
    },
    release() { drop(back); back = null; key = ''; for (const r of Object.values(rooms)) r.room.release(); canvas.width = canvas.height = 1; }
  };
}
