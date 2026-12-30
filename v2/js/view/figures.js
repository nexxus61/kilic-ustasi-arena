/* ============================================================================
 * figures.js — Savaşan bedenlerin pozu: kılıcın, silahın ve gövdenin duruşu kuralların durumundan ve süresinden hesaplanır; ayrı bir
 * animasyon saati yoktur, böylece gördüğün hareket ile vuruş anı hiç ayrılmaz. Bedenleri heroes.js, foes.js ve chiefs.js boyar.
 * ==========================================================================*/
import { HERO } from '../core/tuning.js';
import { TAU, clamp } from '../core/geometry.js';
import { parrying } from '../core/combat.js';
import { WINDUP } from '../core/ulti.js';
import { isComboFinisher } from '../core/forge.js';
import { stormTurn } from './surges.js';
import { FOE, traceOf } from './styles.js';
import { EDGE, disc, ease, ink, mix, shadow, zoom } from './kit.js';
import { bladeOf, breath, lookOf, person } from './heroes.js';
import { arrow, foe, strain } from './foes.js';
import { chief } from './chiefs.js';

const BIG = 1.22;  // gövde, çarpıştığı daireden biraz büyük çizilir: kıl payı kaçışlar oyuncudan yana görünür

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
const whirlOf = (on, t) => (on ? Math.sin(Math.PI * clamp(t, 0, 1)) : 0);
/* Kişinin o karedeki duruşu. Nesne tektir, her çizimde yeniden doldurulur. */
const stance = { aim: 0, pose: null, still: false, fast: 0, sway: 0, walk: 0, move: 0, whirl: 0, lean: 0, idle: 0, flash: false };
function stand(e, aim, pose, still, whirl, lean, flash) {
  const speed = Math.hypot(e.vx, e.vy); stance.fast = Math.min(1, speed / HERO.speed); stance.walk = e.walked * 0.085; stance.sway = Math.sin(stance.walk) * 2.4 * stance.fast; stance.move = speed > 25 ? 1 : 0;
  stance.aim = aim; stance.pose = pose; stance.still = still; stance.whirl = whirl; stance.lean = lean; stance.idle = 0; stance.flash = flash; return stance;
}
/* clock: verilirse kahraman beklerken nefes alır (yalnızca savaşın dışındaki sahneler) */
export function drawHero(g, h, x, y, detail, clock = 0) {
  const { look, spin, kahraman, kitap } = h.kit, k = h.r / 18 * BIG, act = h.act, p = stand(h, act === 'swing' ? h.aim : h.face, swordPose(h), act === 'free', whirlOf(act === 'spin', h.t / (spin.windup + spin.active + spin.recover)), act === 'dash' ? 5 : act === 'swing' && h.t > h.kit.swing[h.step].windup ? 4 : 0, h.flash > 0.08);
  if (act === 'dash') { p.fast = 1; p.move = 1; } if (clock && !p.move) p.idle = breath(clock);
  zoom(false); shadow(g, x, y, k); g.save(); g.translate(x, y); g.scale(k, k); person(g, p, lookOf(kahraman, look.costume, look.armor), bladeOf(kahraman === 'sera' ? 'sera' : 'alaz', look, kitap === 2)); g.restore();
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
const PLAIN = Object.freeze({ tier: 0, long: false, wide: false, armor: 0 }), VEIL = Object.freeze({ tier: 2, long: true, wide: false, armor: 1 }); // savaşın dışındaki portre • örtülü rakip
/* Ayna ve örtülü rakip bir kahramanın bedenini taşır. Yerdeki halka onları ilk bakışta senden ayırır. */
function ring(g, fill, line) { g.beginPath(); g.ellipse(0, 15, 23, 10, 0, 0, TAU); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = 1.9; g.stroke(); }
function kindred(g, e, twin, flash) {
  const mirror = e.role === 'ayna', hop = e.state === 'hop', who = (mirror ? twin?.kahraman : e.cfg.kahraman) === 'sera' ? 'sera' : 'alaz', look = mirror ? twin?.look || PLAIN : VEIL;
  if (mirror) ring(g, 'rgba(150,112,255,0.24)', 'rgba(205,176,255,0.9)'); else ring(g, 'rgba(245,196,81,0.14)', e.rage ? 'rgba(255,90,54,0.9)' : 'rgba(245,196,81,0.75)');
  const p = stand(e, e.face, mirrorPose(e), e.state === 'roam' || e.state === 'spawn', whirlOf(e.state === 'strike' && e.move?.kind === 'cark', e.t / Math.max(0.01, e.time)), hop ? 5 : e.state === 'strike' ? 4 : 0, flash); if (hop) p.fast = 1;
  person(g, p, mirror ? lookOf(who, look.costume, 0, 'ayna') : lookOf(who, 'gece', 0, e.cfg.tacli ? 'tacli' : 'ortulu'), bladeOf(who, look, false, mirror ? 'ayna' : 'altin'));
}
export function drawArrow(g, m, x, y) {
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 3, y + 8, 15, 3, m.a, 0, TAU); g.fill();
  g.save(); g.translate(x, y); g.rotate(m.a); g.strokeStyle = 'rgba(255,240,210,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-52, 0); g.lineTo(-18, 0); g.stroke();
  arrow(g, -20); g.beginPath(); g.moveTo(-25, -5); g.lineTo(-17, -5); g.lineTo(-13, 0); g.lineTo(-17, 5); g.lineTo(-25, 5); g.lineTo(-21, 0); g.closePath(); g.fillStyle = '#c4e08a'; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.2; g.stroke(); g.restore();
}
/* Karşılama duruşu: gövdeyi saran açık çelik halka. Hamle çıkınca söner; halka yokken kılıcın işler. Uyarının kırmızısını kullanmaz. */
function steelRing(g) { for (let i = 0; i < 2; i++) { g.strokeStyle = i ? '#dbe8ff' : EDGE; g.lineWidth = i ? 3 : 6; for (let j = 0; j < 2; j++) { const a = j ? 1.94 : -1.2; g.beginPath(); g.arc(0, 0, 27, a, a + 2.4); g.stroke(); } } }
/* Yeminsiz'in nişanı: çevresinde kopuk bir halka, omuzlarında süzülen kırık yemin parçaları. Uyarının kırmızısını kullanmaz. */
const SHARDS = ['M-20,-14 L-15,-20 L-14.6,-11 Z M20,-14 L15,-20 L14.6,-11 Z', 'M-24,-6 L-19.6,-9 L-20.6,-1.6 Z M24,-6 L19.6,-9 L20.6,-1.6 Z'];
function brokenOath(g) { g.strokeStyle = 'rgba(126,226,208,0.85)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = 0.5 + i * 2.05; g.beginPath(); g.arc(0, 0, 27, a, a + 1.25); g.stroke(); } ink(g, SHARDS[0], '#a6f0dc', EDGE, 1.3); ink(g, SHARDS[1], '#6fc9b6', EDGE, 1.2); }
/* Havadaki gülle: gölgesi düşeceği yere kayar, kendisi yükselip iner. */
export function drawShell(g, e, x, y) {
  if (e.state !== 'strike' || e.move.kind !== 'havan' || e.done) return;
  const k = clamp(e.t / e.move.strike, 0, 1), sx = mix(x, e.shape.x, k), sy = mix(y, e.shape.y, k), up = Math.sin(Math.PI * k) * 120 + 12 * (1 - k);
  g.fillStyle = 'rgba(0,0,0,0.36)'; g.beginPath(); g.ellipse(sx, sy, 10, 7, 0, 0, TAU); g.fill(); disc(g, sx, sy - up, 9.4, '#3a3c48', EDGE, 2.4); disc(g, sx - 2.8, sy - up - 3, 2.8, '#ffb347', null);
}
/* twin: Ayna'nın yansıttığı takım (yalnızca düelloda) */
export function drawEnemy(g, e, x, y, detail, clock, twin) {
  let alpha = 1, size = 1;
  if (e.state === 'spawn') { const k = e.t / e.time; if (k < 0.45) return; alpha = (k - 0.45) / 0.55; size = 1.35 - 0.35 * ease(alpha); }
  if (e.state === 'dead') { alpha = 1 - e.t / e.time; size = 1 - 0.25 * (e.t / e.time); }
  const kin = e.cfg.soy || e.role, human = e.role === 'ayna' || !!e.cfg.look?.golge, full = e.r / 18 * BIG * (kin === 'kalkanli' ? 0.9 : 1), flash = e.flash > 0.03, foot = 15 * full;
  zoom(full > 1.6); g.globalAlpha = alpha; shadow(g, x, y, full * size, e.role === 'bekci' && !human ? 1.2 : 1);
  /* Atlarken gölgesi yerde kalır, gövdesi yükselir. */
  if (e.move?.kind === 'atla') { if (e.state === 'windup') size *= 1 - 0.1 * strain(e); else if (e.state === 'strike') { const lift = Math.sin(Math.PI * Math.min(1, e.t / e.time)); y -= lift * 78; size *= 1 + lift * 0.28; } }
  /* Sersemleyen sallanır, ölen ayaklarının üstünde devrilir. Çevresini biçen kendi çevresinde döner. */
  const tilt = e.state === 'stagger' ? Math.sin(clock * 9) * 0.13 : e.state === 'dead' ? Math.min(1.35, e.t * 3.4) * e.side : 0, whirl = e.move?.kind === 'cark' && e.state === 'strike' && !human ? TAU * clamp(e.t / Math.max(0.01, e.time), 0, 1) : 0;
  g.save(); g.translate(x, y + foot); if (tilt) g.rotate(tilt); g.translate(0, -foot); g.scale(full * size, full * size);
  if (human) kindred(g, e, twin, flash); else if (e.role === 'bekci') chief(g, e, flash, whirl); else foe(g, e, kin, flash, !!e.cfg.soy, whirl);
  if (parrying(e)) steelRing(g); if (e.cfg.soy) brokenOath(g); g.restore(); g.globalAlpha = 1;
  if (e.state === 'stagger') stars(g, x, y - e.r * 2.7 - 4, e.r / 18, clock);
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
  const w = 40, top = y - e.r * 2.7 - 9;
  g.fillStyle = 'rgba(8,5,10,0.85)'; g.fillRect(x - w / 2 - 1.5, top - 1.5, w + 3, 9.5);
  g.fillStyle = '#ff5747'; g.fillRect(x - w / 2, top, w * clamp(e.hp / e.hpMax, 0, 1), 4.5);
  g.fillStyle = '#ffe45c'; g.fillRect(x - w / 2, top + 5, w * (e.state === 'stagger' ? 0 : clamp(e.poise / e.poiseMax, 0, 1)), 1.8);
}
