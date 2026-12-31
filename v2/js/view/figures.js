/* ============================================================================
 * figures.js — Savaşan bedenlerin hareketi. Her hamle dört evredir: gerilme, atılma, savrulma, toparlanma. Evreler kuralların durumundan ve
 * süresinden okunur, bu yüzden gördüğün hareket ile vuruş anı hiç ayrılmaz; yalnızca evreler arasındaki geçiş burada yumuşatılır.
 * Bedenleri heroes.js, foes.js ve chiefs.js boyar; izler trails.js'tedir.
 * ==========================================================================*/
import { HERO } from '../core/tuning.js';
import { TAU, clamp } from '../core/geometry.js';
import { parrying } from '../core/combat.js';
import { WINDUP } from '../core/ulti.js';
import { isComboFinisher } from '../core/forge.js';
import { stormTurn } from './surges.js';
import { EDGE, disc, ease, ink, mix, shadow, zoom } from './kit.js';
import { bladeOf, lookOf, person } from './heroes.js';
import { M, over, phase, pose, reset, strain } from './motion.js';
import { arrow } from './arms.js';
import { foe } from './foes.js';
import { chief } from './chiefs.js';
import { stabs, sweepOf, turnOf } from './trails.js';
import { air, bleed, flames, heat, ribbons, shatter, woken } from './wisps.js';

export { drawEcho, drawSlash } from './trails.js';
export const BIG = 1.22;  // gövde, çarpıştığı daireden biraz büyük çizilir: kıl payı kaçışlar oyuncudan yana görünür

/* ==================== KAHRAMAN ==================== */
/* Kahramanın o karedeki hareketi. heavy: Alaz; ağır gerilir, uzağa savrulur. Sera kısa gerilir, uzun uzanır. */
function heroMotion(h, heavy) {
  const { act, t, kit } = h; reset(act === 'swing' || act === 'ulti' ? h.aim : h.face);
  if (act === 'swing') {
    const cut = kit.swing[h.step], live = cut.windup + cut.active, half = cut.arc / 2, side = turnOf(h.step, h.aim), end = isComboFinisher(kit, h.step), k1 = ease(t / cut.windup), k2 = clamp((t - cut.windup) / cut.active, 0, 1), k3 = clamp((t - live) / cut.recover, 0, 1); M.snap = t >= cut.windup;
    if (cut.thrust || stabs(kit, h.step)) { // saplama: el geri çekilir, bütün beden kılıcın ardından uzanır
      if (t < cut.windup) { M.out = mix(12, -9, k1); M.lean = mix(0, -0.16, k1); M.sink = k1; M.push = -3.4 * k1; M.wide = mix(1, 1.35, k1); M.high = 5 * k1; return; }
      const k = t < live ? ease(k2) : 1 - ease(k3); M.out = mix(t < live ? -9 : 12, 31, k); M.lean = 0.36 * k; M.sink = 1.1 * k + 0.3; M.push = 9 * k; M.wide = 1 + 0.9 * k; M.high = 3 * k; M.nod = -0.12 * k; return;
    }
    const back = half + (end ? 0.7 : heavy ? 0.45 : 0.3), stop = half + (heavy ? 0.35 : 0.2), chop = end && heavy;
    if (t < cut.windup) { M.a = side * mix(half * 0.5, back, k1); M.out = mix(13, 9, k1); M.lean = (heavy ? -0.2 : -0.12) * k1; M.sink = (heavy ? 0.9 : 0.5) * k1; M.push = (heavy ? -4 : -2) * k1; M.wide = 1 + 0.3 * k1; M.high = chop ? 15 * k1 : 3 * k1; M.nod = 0.06 * k1; return; }
    if (t < live) { M.a = side * mix(half + 0.1, -stop, sweepOf(k2)); M.out = mix(16, heavy ? 22 : 20, k2); M.lean = mix(-0.05, chop ? 0.38 : heavy ? 0.26 : 0.2, k2); M.sink = mix(0.4, chop ? 1.5 : 0.8, k2); M.push = mix(0, chop ? 8 : 6, k2); M.wide = 1.3 + 0.35 * k2; M.high = chop ? mix(15, -5, k2) : 2; M.whirl = 0.6; return; }
    const hold = clamp(k3 / 0.35, 0, 1), go = ease((k3 - 0.35) / 0.65); // savrulma biraz sürer, sonra beden toparlanır
    M.a = -side * (stop + 0.28 * ease(hold) - go * 0.5); M.out = mix(heavy ? 21 : 19, 13, go); M.lean = (chop ? 0.38 : heavy ? 0.26 : 0.18) * (1 - go); M.sink = (chop ? 1.5 : 0.7) * (1 - go); M.push = (chop ? 8 : 5) * (1 - go); M.wide = 1 + 0.6 * (1 - go); M.high = chop ? -5 * (1 - go) : 0; return;
  }
  if (act === 'spin') {
    const s = kit.spin, n = s.tur || 1, all = TAU * (n + 0.3), k = clamp((t - s.windup) / s.active, 0, 1); M.snap = t >= s.windup;
    if (t < s.windup) { const q = ease(t / s.windup); M.a = mix(0.9, 2.3, q); M.out = 11; M.sink = 1.3 * q; M.lean = -0.1 * q; M.wide = 1.4; return; }
    if (t < s.windup + s.active) { M.a = 0; M.aim = h.face + 2.3 - all * k; M.out = 23; M.sink = 0.8; M.lean = 0.12; M.wide = 1.5; M.whirl = Math.sin(Math.PI * k) + 0.3; return; } // beden kılıcıyla birlikte döner: dört yüzü de görünür
    const q = clamp((t - s.windup - s.active) / s.recover, 0, 1); M.a = mix(2.3 - all, 0.95 - TAU * n, over(q)); M.out = mix(22, 13, q); M.sink = 1.2 * (1 - q); M.lean = 0.16 * (1 - q); M.wide = 1 + 0.6 * (1 - q); M.whirl = 0.4 * (1 - q); return;
  }
  if (act === 'ulti') {
    const q = ease(t / WINDUP), u = t - WINDUP, { id } = kit.ulti; M.snap = u >= 0;
    if (u < 0) { M.own = true; M.a = mix(0.3, -1.45, q); M.out = mix(12, 6, q); M.high = 21 * q; M.sink = 0.9 * q; M.lean = -0.1 * q; M.wide = 1 + 0.5 * q; M.nod = -0.12 * q; return; } // kılıç göğe kalkar
    if (id === 'firtina') { M.aim = h.face + stormTurn(u); M.out = 24; M.sink = 0.7; M.whirl = 1; M.wide = 1.4; return; }
    const k = ease(u / 0.12), go = ease((u - 0.25) / 0.4); if (id === 'yargi') { M.out = mix(34, 13, go); M.lean = 0.42 * k * (1 - go); M.sink = 1.4 * k * (1 - go); M.push = 10 * k * (1 - go); M.wide = 1 + 0.9 * k * (1 - go); return; }
    M.own = true; M.a = mix(-1.45, 1.35, k); M.out = 9; M.high = mix(21, 0, k); M.sink = 1.6 * k * (1 - go); M.wide = 1.5; return; // sığınak: kılıç yere saplanır
  }
  M.own = true; if (act === 'dash') { M.a = 2.86; M.out = 13; M.lean = 0.62; M.sink = 1.5; M.push = 3; M.wide = 1.7; M.nod = -0.2; return; }
  const speed = Math.min(1, Math.hypot(h.vx, h.vy) / HERO.speed); if (speed < 0.12) { M.a = heavy ? 0.3 : 0.36; M.out = heavy ? 12 : 13; return; }
  /* Koşarken Alaz kılıcı omzuna atar, Sera arkasında sürükler. */
  M.lean = (heavy ? 0.16 : 0.26) * speed; M.sink = 0.3; if (heavy) { M.a = -2.62; M.out = -6; M.high = 9; } else { M.a = 2.78; M.out = 10; M.high = 1; }
}
/* Üstündeki giysi: Son Mühür zırhı varsa kostümü örter. */
export const robeOf = kit => kit.giysi ?? kit.style?.giysi ?? '';
export const bladeKind = kit => kit.kilic || (kit.kitap === 2 ? 'obsidyen' : 'celik');
/* Kumaş ve kıvılcım saatle yaşar; idle kapalıysa (hareketi azalt) bekleyen beden kıpırdamaz. fall: yenilgide yere çöküş (0–1) */
export function drawHero(g, h, x, y, detail, clock = 0, idle = true, fall = 0) {
  const { kit } = h, { look } = kit, k = h.r / 18 * BIG, heavy = kit.kahraman !== 'sera', wake = kit.uyanis?.kademe || 0, hot = heavy && h.yuk > 0, hit = h.flash > 0.08; heroMotion(h, heavy);
  if (h.flash > 0 && h.act !== 'dash') { M.lean -= h.flash * 1.9; M.push -= h.flash * 26; M.nod += h.flash * 1.6; } // darbe bedeni geri iter
  if (fall) { M.own = true; M.a = 1.1; M.out = 10; M.lean = 0.5 * fall; M.sink = 3.4 * fall; M.nod = 0.4 * fall; M.wide = 1.4; }
  const p = pose(h, x, y, k, clock, heavy ? 7.6 : 0, idle), pal = lookOf(kit.kahraman, robeOf(kit) || look.costume, look.armor, '', wake), kind = bladeKind(kit); p.flash = hit;
  zoom(false); shadow(g, x, y, k, 1 + s1(p)); g.save(); g.translate(x, y); g.scale(k, k);
  if (detail) { woken(g, wake, pal.rune, clock, false); air(g, p, pal, clock, false); if (!heavy && h.yuk) ribbons(g, h.yuk, clock, false); }
  person(g, p, pal, bladeOf(pal.who, look, kind, hot));
  if (detail) { if (hot) heat(g, p, 66, clock); air(g, p, pal, clock, true); woken(g, wake, pal.rune, clock, true); } if (!heavy && h.yuk) ribbons(g, h.yuk, clock, true); g.restore();
}
const s1 = p => clamp(Math.abs(p.push) * 0.02, 0, 0.2);

/* ==================== RAKİPLER ==================== */
/* Ayna ve eski ortak bir kahramanın bedenini ve hareketini taşır; yalnızca evreleri rakibin durumundan okunur. */
function kinMotion(e, heavy) {
  const k = strain(e), kind = e.move?.kind, hit = phase(e); reset(e.face);
  if (e.state === 'hop') { M.own = true; M.a = 2.86; M.lean = 0.5; M.sink = 1.4; M.wide = 1.6; return; }
  if (e.state !== 'windup' && e.state !== 'strike' && e.state !== 'recover') { M.own = true; const run = Math.min(1, Math.hypot(e.vx || 0, e.vy || 0) / 150); if (run > 0.15) { M.lean = 0.2 * run; if (heavy) { M.a = -2.62; M.out = -6; M.high = 9; } else { M.a = 2.78; M.out = 10; } } else M.a = 0.32; return; }
  const cut = kind === 'darbe', turn = kind === 'cark', half = e.move.half || 1; M.snap = e.state === 'strike';
  if (e.state === 'windup') { M.a = cut ? mix(0.6, half + 0.55, k) : turn ? mix(0.9, 2.3, k) : 0; M.out = cut || turn ? 11 : mix(12, -9, k); M.lean = -0.2 * k; M.sink = 1.1 * k; M.push = -4 * k; M.wide = 1 + 0.4 * k; M.high = cut ? 6 * k : 3 * k; return; }
  if (e.state === 'strike') { if (turn) { M.aim = e.face + 2.3 - TAU * 1.3 * hit; M.out = 23; M.sink = 0.8; M.whirl = Math.sin(Math.PI * hit); M.wide = 1.5; return; } M.a = cut ? mix(half + 0.55, -half - 0.3, hit) : 0; M.out = cut ? 21 : mix(-9, 30, ease(hit)); M.lean = 0.3 * hit; M.sink = 0.9; M.push = 8 * hit; M.wide = 1.6; M.whirl = 0.5; return; }
  const go = over(hit); M.a = cut ? -half - 0.3 + go * 0.4 : turn ? mix(2.3 - TAU * 1.3, 0.95 - TAU, go) : 0; M.out = mix(cut || turn ? 20 : 30, 13, go); M.lean = 0.28 * (1 - go); M.sink = 0.8 * (1 - go); M.push = 7 * (1 - go); M.wide = 1 + 0.5 * (1 - go);
}
const PLAIN = Object.freeze({ tier: 0, long: false, wide: false, armor: 0, costume: 'kizil' }), OLD = Object.freeze({ tier: 0, long: true, wide: false, armor: 1 }); // savaşın dışındaki portre • 500'de çalınan kılıç
/* Yerdeki halka onları ilk bakışta senden ayırır. */
function ring(g, fill, line) { g.beginPath(); g.ellipse(0, 15, 23, 10, 0, 0, TAU); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = 1.9; g.stroke(); }
/* 750'nin ardındaki Kanlı Ay: koyu bir teker, kenarında ince kızıl hilal. */
function bloodMoon(g, clock) { const a = g.globalAlpha; g.globalAlpha = a * 0.5; disc(g, -2, -22, 31, '#2c0c18', null); g.globalAlpha = a * (0.6 + 0.1 * Math.sin(clock * 2)); g.fillStyle = '#b0283c'; g.beginPath(); g.arc(-2, -22, 31, 0.6, 0.6 + Math.PI); g.arc(3, -26, 28, 0.6 + Math.PI, 0.6, true); g.closePath(); g.fill(); g.globalAlpha = a; }
function kindred(g, e, x, y, k, twin, flash, clock) {
  const mirror = e.role === 'ayna', who = (mirror ? twin?.kahraman : e.cfg.kahraman) === 'sera' ? 'sera' : 'alaz', look = mirror ? twin?.look || PLAIN : OLD, heavy = who === 'alaz', crowned = !!e.cfg.tacli, phase = e.faz === 2;
  if (mirror) ring(g, 'rgba(150,112,255,0.24)', 'rgba(205,176,255,0.9)'); else { ring(g, 'rgba(245,196,81,0.14)', e.rage ? 'rgba(255,90,54,0.9)' : 'rgba(245,196,81,0.75)'); if (!crowned) bloodMoon(g, clock); }
  kinMotion(e, heavy); if (e.flash > 0) { M.lean -= e.flash * 2; M.push -= e.flash * 24; } const p = pose(e, x, y, k, clock, heavy ? 7.6 : 0, true), wake = mirror ? twin?.uyanis?.kademe || 0 : 0, pal = mirror ? lookOf(who, (twin && robeOf(twin)) || look.costume, look.armor, 'ayna', wake) : lookOf(who, '', 0, crowned ? 'tacli' : 'ortulu'); p.flash = flash;
  if (mirror) shatter(g, clock, false); else { if (phase) flames(g, clock, '#1a0a22', '#c22a4c', 9, 23, 62); air(g, p, pal, clock, false); }
  person(g, p, pal, mirror ? bladeOf(who, look, 'ayna') : crowned ? bladeOf(who, OLD, 'karanlik') : bladeOf(who === 'sera' ? 'alaz' : 'sera', OLD, 'calinti'));
  if (mirror) shatter(g, clock, true); else { air(g, p, pal, clock, true); if (phase) flames(g, clock + 2, '#2a0f30', '#ff5a5e', 5, 19, 24); }
}
export function drawArrow(g, m, x, y) {
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 3, y + 8, 15, 3, m.a, 0, TAU); g.fill();
  g.save(); g.translate(x, y); g.rotate(m.a); g.fillStyle = 'rgba(226,246,190,0.28)'; g.beginPath(); g.moveTo(-64, 0); g.lineTo(-14, -3.4); g.lineTo(-14, 3.4); g.closePath(); g.fill();
  arrow(g, -20); g.beginPath(); g.moveTo(-25, -5); g.lineTo(-17, -5); g.lineTo(-13, 0); g.lineTo(-17, 5); g.lineTo(-25, 5); g.lineTo(-21, 0); g.closePath(); g.fillStyle = '#c4e08a'; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.2; g.stroke(); g.restore();
}
/* Karşılama duruşu: gövdeyi saran açık çelik halka. Hamle çıkınca söner; halka yokken kılıcın işler. Uyarının kırmızısını kullanmaz. */
function steelRing(g) { for (let i = 0; i < 2; i++) { g.strokeStyle = i ? '#dbe8ff' : EDGE; g.lineWidth = i ? 3 : 6; for (let j = 0; j < 2; j++) { const a = j ? 1.94 : -1.2; g.beginPath(); g.arc(0, -6, 29, a, a + 2.4); g.stroke(); } } }
/* Yeminsiz'in nişanı: çevresinde kopuk bir halka, omuzlarında süzülen kırık yemin parçaları. Uyarının kırmızısını kullanmaz. */
const SHARDS = ['M-22,-24 L-17,-30 L-16.6,-21 Z M22,-24 L17,-30 L16.6,-21 Z', 'M-26,-15 L-21.6,-18 L-22.6,-10.6 Z M26,-15 L21.6,-18 L22.6,-10.6 Z'];
function brokenOath(g, clock) { const y = Math.sin(clock * 2.2) * 1.6; g.strokeStyle = 'rgba(126,226,208,0.85)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = 0.5 + i * 2.05 + clock * 0.4; g.beginPath(); g.ellipse(0, 14, 25, 10, 0, a, a + 1.25); g.stroke(); } g.translate(0, y); ink(g, SHARDS[0], '#a6f0dc', EDGE, 1.3); ink(g, SHARDS[1], '#6fc9b6', EDGE, 1.2); g.translate(0, -y); }
/* Havadaki gülle: gölgesi düşeceği yere kayar, kendisi yükselip iner. */
export function drawShell(g, e, x, y) {
  if (e.state !== 'strike' || e.move.kind !== 'havan' || e.done) return;
  const k = clamp(e.t / e.move.strike, 0, 1), sx = mix(x, e.shape.x, k), sy = mix(y, e.shape.y, k), up = Math.sin(Math.PI * k) * 120 + 12 * (1 - k), a = g.globalAlpha;
  g.fillStyle = 'rgba(0,0,0,0.36)'; g.beginPath(); g.ellipse(sx, sy, 10, 7, 0, 0, TAU); g.fill(); for (let i = 1; i < 6; i++) { const q = Math.max(0, k - i * 0.045), px = mix(x, e.shape.x, q), py = mix(y, e.shape.y, q) - Math.sin(Math.PI * q) * 120; g.globalAlpha = a * (0.4 - i * 0.06); disc(g, px, py, 7 + i * 1.2, '#6a5f6c', null); } g.globalAlpha = a;
  disc(g, sx, sy - up, 9.4, '#3a3c48', EDGE, 2.4); disc(g, sx - 2.8, sy - up - 3, 2.8, '#ffb347', null);
}
/* cag: rakibin takımının geldiği çağ • twin: Ayna'nın yansıttığı takım (yalnızca düelloda) */
export function drawEnemy(g, e, x, y, detail, clock, twin, cag = 1) {
  let alpha = 1, size = 1, squash = 1;
  if (e.state === 'spawn') { const k = e.t / e.time; if (k < 0.45) return; alpha = (k - 0.45) / 0.55; size = 1.35 - 0.35 * ease(alpha); }
  if (e.state === 'dead') { alpha = 1 - (e.t / e.time) ** 2; squash = 1 - 0.16 * Math.sin(Math.min(1, e.t / e.time * 1.6) * Math.PI); }
  const kin = e.cfg.soy || e.role, human = e.role === 'ayna' || !!e.cfg.look?.golge, full = e.r / 18 * BIG * (kin === 'kalkanli' ? 0.92 : 1), flash = e.flash > 0.03, foot = 15 * full;
  zoom(full > 1.6); const base = g.globalAlpha; g.globalAlpha = base * alpha; shadow(g, x, y, full * size, e.role === 'bekci' && !human ? 1.25 : 1);
  /* Atlarken gölgesi yerde kalır, gövdesi yükselir. Gerilirken çöker, atılırken uzar. */
  if (e.move?.kind === 'atla') { if (e.state === 'windup') squash = 1 - 0.16 * strain(e); else if (e.state === 'strike') { const lift = Math.sin(Math.PI * Math.min(1, e.t / e.time)); y -= lift * 78; size *= 1 + lift * 0.28; squash = 1 + lift * 0.1; } }
  /* Darbe yiyen kısa an geri sekip titrer; sersemleyen sallanır, ölen ayaklarının üstünde devrilir. */
  const jolt = e.flash > 0 && e.state !== 'dead' ? e.flash * 10 : 0, tilt = e.state === 'stagger' ? Math.sin(clock * 9) * 0.13 : e.state === 'dead' ? Math.min(1.4, (e.t * 3.2) ** 1.5) * e.side : 0;
  g.save(); g.translate(x + Math.sin(clock * 90) * jolt * 2.4, y + foot); if (tilt) g.rotate(tilt); g.scale(full * size * (2 - squash), full * size * squash); g.translate(0, -15);
  if (human) kindred(g, e, x, y, full, twin, flash, clock); else if (e.role === 'bekci') chief(g, e, flash, x, y, full, clock); else foe(g, e, kin, flash, x, y, full, clock, cag);
  if (parrying(e)) steelRing(g); if (e.cfg.soy) brokenOath(g, clock); g.restore(); g.globalAlpha = base;
  if (e.gumus > 0 && e.state !== 'dead') { g.save(); g.translate(x, y); bleed(g, full, clock); g.restore(); } if (e.state === 'stagger') stars(g, x, y - e.r * 3 - 4, e.r / 18, clock);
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
  const w = 40, top = y - e.r * 3 - 10;
  g.fillStyle = 'rgba(8,5,10,0.85)'; g.fillRect(x - w / 2 - 1.5, top - 1.5, w + 3, 9.5);
  g.fillStyle = '#ff5747'; g.fillRect(x - w / 2, top, w * clamp(e.hp / e.hpMax, 0, 1), 4.5);
  g.fillStyle = '#ffe45c'; g.fillRect(x - w / 2, top + 5, w * (e.state === 'stagger' ? 0 : clamp(e.poise / e.poiseMax, 0, 1)), 1.8);
}
