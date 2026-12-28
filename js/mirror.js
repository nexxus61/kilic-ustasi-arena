/* ============================================================================
 * mirror.js — Ayna Düellosu rakibinin aklı: mesafe ve çevrede dönme, uyarılı kılıç kombosu, ATIL,
 * DÖN, ulti, oyuncunun kostümünün gölge yeteneği, Savaş DNA'sına uyum ve Kılıç Çarpışması.
 * Sayılar data.js (MIRROR_AI, WARP, CLASH, DUEL) ile costumes.js'tedir. Hasar, yazı ve ses game.js'ten
 * bindMirror() ile alınır; görünümü draw-mirror.js'tedir ve yalnızca buradaki alanları okur.
 *
 * m.st — space: mesafe koru / yaklaş • wind: uyarı • dash: ATIL • rec: açık verme • stag: sersem
 * m.kind — uyarısı süren saldırı: cut | spin | warp | meteor
 * ==========================================================================*/
import {
  ARENA_W, ARENA_H, PLAYER_R, SKINS, MIRROR_AI as AI, WARP, CLASH, DUEL, DNA_NORM, TRUE_MIRROR, SWING_DPS, SLOW_FACTOR, CRIT_CAP,
  clashWindow, forgeCrit, forgeDmg, forgeHp, forgeSpd
} from './data.js';
import { KITS, kitValue } from './costumes.js';
import { save, game, player, skin, skinLevel, ult } from './state.js';
import { P, burst, burnFx, dashStart, dashTrail, echoFx, gatherFx, impact, procFx, ring } from './fx.js';

const api = {
  hurt() { return false; },   // (hasar) → vuruş işlediyse true
  scorch() {},                // (hasar) yanma: kalkanı ve dokunulmazlığı yok sayar
  slash() {}, say() {}, shake() {}, sound() {}
};
export function bindMirror(handlers) { Object.assign(api, handlers); }

const TAU = Math.PI * 2, PAD = 66;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clampX = x => clamp(x, PAD, ARENA_W - PAD), clampY = y => clamp(y, PAD, ARENA_H - PAD);
const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const fighting = () => game.mode === 'mirror';

/* ==================== SAVAŞ DNA'SI ==================== */
/* evade: atılmayı, spin: kasırgayı ne kadar sık kullandığı (1: ortalama oyuncu); aggr: ikisini de az kullanan, hep vuran oyuncu. */
export function dnaStyle(dna) {
  const N = DNA_NORM, swings = dna.attacks + N.prior;
  const evade = (dna.dashes + N.prior * N.dash) / swings / N.dash, spin = (dna.spins + N.prior * N.spin) / swings / N.spin;
  const cut = v => clamp(v, N.min, N.max);
  return { evade: cut(evade), spin: cut(spin), aggr: cut(2 / (evade + spin)) };
}

/* ==================== KURULUŞ ==================== */
/* Aynanın kopyaladığı güç. Gerçek Ayna oyuncunun GÜNCEL hâlidir; diğerleri o bölüm ilk tamamlandığında kaydedilen görüntüdür. */
export function mirrorSnapshot(level) {
  if (level === TRUE_MIRROR.level) return { dmgLv: save.forge.dmg, hpLv: save.forge.hp, skinId: save.skinId };
  return save.snapshots[level] || null;
}

/* look: Sandbox'ta seçilen kostüm ve ulti. Normalde ayna, oyuncunun o an kuşandığı kostümü ve kendi ultisini taşır. */
export function createMirror(level, tierIdx, look = null) {
  const isTrue = level === TRUE_MIRROR.level, T = isTrue ? AI.sec.length - 1 : tierIdx;
  const now = save.forge, snap = isTrue ? null : save.snapshots[level];
  /* Görüntüde kritik seviyesi yoktur; kılıç seviyesinden tahmin edilir. Görüntü hiç yoksa güncel güç kullanılır. */
  const old = snap ? { dmg: snap.dmgLv, hp: snap.hpLv, crit: Math.min(20, Math.round(snap.dmgLv * 0.7)) } : now;
  const power = f => SWING_DPS * forgeDmg(f.dmg) * (1 + Math.min(CRIT_CAP, forgeCrit(f.crit)));
  const hp = Math.round(Math.max(power(old), AI.floor * power(now)) * AI.sec[T] * (isTrue ? AI.trueHp : 1));
  const life = Math.max(forgeHp(old.hp), AI.floor * forgeHp(now.hp));
  const soft = 1 + AI.ease * Math.max(0, 1 - level / 100), hard = isTrue ? 1 : 1 + AI.late * Math.max(0, level - 100) / 100;
  const skinId = look?.skinId ?? skin().id, ultId = look?.ultId === undefined ? ult()?.id ?? null : look.ultId;
  const first = (list, sec) => (list[T] === null ? Infinity : sec); // Infinity: bu kademe o yeteneği kullanmaz
  return {
    x: ARENA_W / 2 + 220, y: ARENA_H / 2, r: PLAYER_R, angle: Math.PI, aim: Math.PI, hp, maxHp: hp,
    dmg: Math.round(life / AI.hits[T] / soft * hard), spd: forgeSpd(now.spd) * AI.spd[T],
    T, skinId, skinLv: skinLevel(skinId), ultId, style: dnaStyle(save.dna),
    st: 'space', kind: 'cut', t: 0, warn: 1, link: 0, strafe: 1, strafeT: 1, hits: 0, marks: [],
    cd: 1.4, dashCd: first(AI.dashCd, 2), spinCd: first(AI.spinCd, 3), ultCd: ultId ? first(AI.ultCd, 9) : Infinity, clashCd: 0,
    inv: 0, shadowT: 0, wantDash: false, dvx: 0, dvy: 0, mx: 0, my: 0, kbT: 0, kbVx: 0, kbVy: 0,
    flash: 0, slow: 0, burnT: 0, burnDps: 0,
    walk: 0, move: 0, swing: 0, swingDir: 1, spinT: 0, kx: 0, ky: 0 // yalnızca görünüm
  };
}

/* ==================== YARDIMCILAR ==================== */
const val = (m, key) => kitValue(m.skinId, key, m.skinLv);
const passiveCap = () => Math.floor(player.maxHp * DUEL.passiveCap);
const heal = (m, share) => { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * share); };

function go(m, x, y, speed, dt) {
  const nx = m.x + x * speed * dt, ny = m.y + y * speed * dt;
  m.x = clampX(nx); m.y = clampY(ny);
  return m.x === nx && m.y === ny; // false: duvara dayandı
}
function windUp(m, kind, sec) {
  m.st = 'wind'; m.kind = kind; m.t = m.warn = sec; m.aim = m.angle;
}
const cutWind = (m, least = 0) => Math.max(least, AI.wind[m.T]);
function rest(m, k = 1) { m.st = 'rec'; m.t = AI.rec[m.T] * k; m.link = 0; m.cd = AI.cd[m.T] * (0.85 + Math.random() * 0.3); }
function stagger(m, sec, cd) { m.st = 'stag'; m.t = sec; m.link = 0; m.cd = cd; m.wantDash = false; }

/* ==================== OYUNCUNUN SAVURUŞU ==================== */
/* Kılıç aynaya ulaştığında, hasardan önce sorulur. gap: önceki savuruştan beri geçen süre.
 * 'clash': kılıçlar çarpıştı • 'miss': ayna atılıyor • '': vuruş olağan işler. */
export function meetSwing(m, finisher, gap) {
  if (m.inv > 0) return 'miss';
  if (game.freezeTimer > 0) return '';
  if (m.st === 'wind') {
    if (m.kind === 'cut' && m.t <= clashWindow(player.touch) && m.clashCd <= 0 && gap >= CLASH.gap) {
      const a = Math.atan2(m.y - player.y, m.x - player.x);
      stagger(m, CLASH.stagger, AI.cd[m.T]);
      m.clashCd = CLASH.cd; m.kbT = 0.1; m.kbVx = Math.cos(a) * 340; m.kbVy = Math.sin(a) * 340;
      return 'clash';
    }
    if (finisher && m.T < AI.poiseFrom) { stagger(m, 0.35, 0.8); api.say(m.x, m.y - 50, '💫 BOZULDU!', '#ffe89e'); }
    return '';
  }
  if (!finisher && player.combo === 2 && (m.st === 'space' || m.st === 'rec') && m.dashCd <= 0
    && Math.random() < AI.dodge[m.T] * Math.min(1.35, m.style.aggr)) m.wantDash = true;
  return '';
}

/* ==================== GÖLGE YETENEĞİ ==================== */
/* Her yetenek önce yerde veya oyuncunun üstünde bir işaret bırakır, süresi dolunca vurur.
 * zone: yerinde kalır • home: oyuncuyu izler, ATIL ile atlatılır • trail: atılmanın bıraktığı kesik çizgi. */
function mark(m, kind, id, warn, r, raw, o) {
  const at = kind === 'home' || o?.onPlayer ? player : m;
  m.marks.push({ kind, id, t: warn, warn, x: at.x, y: at.y, x2: at.x, y2: at.y, r, raw, slow: 0, burn: 0, flare: 0, from: 0, ...o });
}

function shadowPassive(m, landed, finisher) {
  const id = m.skinId, k = KITS[id].shadow, D = m.dmg;
  if (landed) m.hits++;
  const every = n => landed && m.hits % n === 0;
  if (id === 1 && every(3)) {
    heal(m, val(m, 'shield') * k / player.maxHp);
    mark(m, 'zone', 1, 0.45, KITS[1].radius, D * val(m, 'wave') * k);
  } else if (id === 2 && landed && finisher) {
    heal(m, val(m, 'heal') * k);
    mark(m, 'zone', 2, 0.45, 160, D * val(m, 'wave') * k);
  } else if (id === 3 && every(2)) {
    for (let i = 0, n = val(m, 'blades'); i < n; i++) mark(m, 'home', 3, 0.5, 26, D * val(m, 'dmg') * k, { t: 0.5 + i * 0.45, from: i });
  } else if (id === 4 && finisher) {
    mark(m, 'zone', 4, 0.45, 60, D * val(m, 'bolt') * k, { onPlayer: true });
  } else if (id === 5 && landed) {
    /* Tutuşma darbesi ile yanmanın toplamı tek yetenek tavanını aşmaz. */
    const { burnTime, flare } = KITS[5], cap = passiveCap(), dps = D * val(m, 'burn') * k, hit = Math.min(dps * flare, cap * 0.5);
    mark(m, 'home', 5, 0.45, 40, 0, { burn: Math.min(dps, (cap - hit) / burnTime), flare: hit });
  } else if (id === 7 && every(3)) {
    mark(m, 'zone', 7, 0.6, val(m, 'radius') * 0.7, D * val(m, 'burst') * k, { onPlayer: true });
    gatherFx(game.fx, 7, player.x, player.y, val(m, 'radius') * 0.7);
  } else if (id === 8 && every(3)) {
    heal(m, val(m, 'shield') * k / player.maxHp);
    mark(m, 'zone', 8, 0.5, val(m, 'radius') * 0.75, D * val(m, 'flare') * k);
  } else if (id === 9 && landed) {
    mark(m, 'home', 9, 0.46, 40, D * val(m, 'echo') * k);
    if (every(4)) mark(m, 'zone', 9, 0.6, val(m, 'radius') * 0.7, D * val(m, 'nova') * k, { slow: 1 });
  } else return;
  api.sound('shadowWarn', id);
}

/* Noktanın atılma çizgisine uzaklığı. */
function trailGap(e) {
  const dx = e.x2 - e.x, dy = e.y2 - e.y, len2 = dx * dx + dy * dy || 1;
  const u = clamp(((player.x - e.x) * dx + (player.y - e.y) * dy) / len2, 0, 1);
  return Math.hypot(player.x - e.x - dx * u, player.y - e.y - dy * u);
}
function landMark(m, e) {
  const a = Math.atan2(player.y - e.y, player.x - e.x), sk = SKINS[Math.max(0, e.id)];
  const near = e.kind === 'trail' ? trailGap(e) : Math.hypot(player.x - e.x, player.y - e.y);
  if (e.kind === 'zone') {
    if (e.id === 2) api.slash({ x: e.x, y: e.y, angle: a, arc: TAU, reach: e.r, life: 0.3, dir: 1, id: 2, lv: m.skinLv, col: sk.fx, col2: sk.fx2 });
    procFx(game.fx, e.id, m.skinLv, e.x, e.y, a, e.r);
    api.sound('proc', e.id);
  } else if (e.kind === 'trail') {
    api.slash({ x: (e.x + e.x2) / 2, y: (e.y + e.y2) / 2, angle: Math.atan2(e.y2 - e.y, e.x2 - e.x), arc: 1.2, reach: e.r + 30, life: 0.24, dir: 1, id: 6, lv: m.skinLv, col: sk.fx, col2: sk.fx2 });
    impact(game.fx, 6, m.skinLv, (e.x + e.x2) / 2, (e.y + e.y2) / 2, a, false, 0.8);
    api.sound('proc', 6);
  }
  if (near >= e.r + player.r || player.invuln > 0) return;
  if (e.burn > 0) { // Cehennem Ateşi: ATIL söndürür
    player.burnT = KITS[5].burnTime; player.burnDps = e.burn;
    api.scorch(e.flare); // tutuşma darbesi: ATIL yanmayı söndürür, bunu geri almaz
    api.say(player.x, player.y - 44, '🔥 YANIYORSUN — ATIL!', '#ffb35a');
    api.sound('proc', 5);
    return;
  }
  if (e.kind === 'home') {
    if (e.id === 9) echoFx(game.fx, 9, player.x, player.y, a);
    else impact(game.fx, Math.max(0, e.id), m.skinLv, player.x, player.y, a, false, 0.7);
    if (e.id >= 0) api.sound('hit', e.id);
  }
  if (api.hurt(Math.min(e.raw, passiveCap())) && e.slow) player.slowT = Math.max(player.slowT, e.slow);
}
/* Savaş bittiyse false döner. */
function stepMarks(m, dt) {
  for (let i = m.marks.length - 1; i >= 0; i--) {
    const e = m.marks[i];
    e.t -= dt;
    if (e.kind === 'home') { e.x = player.x; e.y = player.y; }
    if (e.t > 0) continue;
    m.marks.splice(i, 1);
    landMark(m, e);
    if (!fighting()) return false;
  }
  return true;
}
let ember = 0;
function stepBurn(dt) {
  if (!(player.burnT > 0)) return true;
  player.burnT -= dt;
  if ((ember -= dt) <= 0) { ember = 0.08; burnFx(game.fx, player.x, player.y - 8, player.r); }
  api.scorch(player.burnDps * dt);
  return fighting();
}

/* ==================== SALDIRILAR ==================== */
function slashOf(m, o) {
  const sk = SKINS[m.skinId];
  api.slash({ x: m.x, y: m.y, angle: m.aim, dir: m.swingDir, id: sk.id, lv: m.skinLv, col: sk.fx, col2: sk.fx2, ...o });
}

function strikeCut(m) {
  const finisher = m.link === 2, C = AI.cut, reach = finisher ? C.finisher : C.reach;
  m.x = clampX(m.x + Math.cos(m.aim) * C.step); m.y = clampY(m.y + Math.sin(m.aim) * C.step);
  m.swingDir *= -1; m.swing = 0.2;
  slashOf(m, { arc: finisher ? 2.15 : 1.9, reach, life: 0.24 });
  api.sound('mirrorSwing', m.skinId);
  const d = Math.hypot(player.x - m.x, player.y - m.y), off = angleGap(Math.atan2(player.y - m.y, player.x - m.x), m.aim);
  let landed = false;
  if (d < reach + player.r && (off < C.half || d < C.near)) {
    const raw = m.dmg * (finisher ? 1.55 : 1), k = KITS[m.skinId].shadow;
    let bonus = 0; // gölge yeteneğinin kesiğe kattığı pay da aynı tavana bağlıdır
    if (m.skinId === 0 && finisher) bonus = raw * val(m, 'power') * k;
    if (m.skinId === 6 && m.shadowT > 0) { bonus = raw * (1 + val(m, 'crit')) * k; procFx(game.fx, 6, m.skinLv, player.x, player.y, m.aim, 0); api.sound('proc', 6); }
    landed = api.hurt(raw + Math.min(bonus, passiveCap()));
    if (landed) impact(game.fx, m.skinId, m.skinLv, player.x, player.y, m.aim, false, 0.7);
  }
  m.shadowT = 0;
  if (!fighting()) return;
  shadowPassive(m, landed, finisher);
  if (++m.link < AI.combo[m.T] && d < 190) { windUp(m, 'cut', cutWind(m, AI.linkWind)); api.sound('mirrorWind'); }
  else rest(m);
}

function strikeSpin(m) {
  m.spinT = 0.4;
  slashOf(m, { angle: 0, arc: TAU, reach: AI.spin.radius, life: 0.38, dir: 1 });
  burst(game.fx, P.GLOW, m.x, m.y, SKINS[m.skinId].fx2, 12, 260, 0.35, 8);
  api.shake(0.16, 5); api.sound('mirrorSwing', m.skinId);
  if (Math.hypot(player.x - m.x, player.y - m.y) < AI.spin.radius + player.r) api.hurt(m.dmg * AI.spin.dmg);
  if (fighting()) rest(m, 1.2);
}

function strikeWarp(m) {
  ring(game.fx, m.x, m.y, 20, WARP.radius, 0.45, '#9fe6ff'); ring(game.fx, m.x, m.y, WARP.radius, 30, 0.6, '#c4a6ff');
  api.shake(0.24, 6); api.sound('warpHit');
  m.st = 'space';
  if (Math.hypot(player.x - m.x, player.y - m.y) >= WARP.radius || player.invuln > 0) { api.say(player.x, player.y - 40, '💨 KAÇTIN!', '#9effbf'); return; }
  if (!api.hurt(m.dmg * WARP.dmg) || !fighting()) return;
  player.warpT = WARP.time; m.cd = 0.25;
  api.say(player.x, player.y - 40, '⏳ YAVAŞLADIN!', '#9fe6ff');
}

function strikeMeteor(m) {
  const { radius, dmg } = AI.meteor;
  procFx(game.fx, 5, 3, m.mx, m.my, 0, radius); burst(game.fx, P.DUST, m.mx, m.my, '#8d7a68', 10, 340, 0.5, 5);
  api.shake(0.3, 10); api.sound('meteor');
  if (Math.hypot(player.x - m.mx, player.y - m.my) < radius) api.hurt(m.dmg * dmg);
  if (fighting()) { rest(m); m.t = 0.3; }
}

const STRIKES = { cut: strikeCut, spin: strikeSpin, warp: strikeWarp, meteor: strikeMeteor };

function castUlt(m) {
  m.ultCd = AI.ultCd[m.T];
  const freeze = m.ultId === 'freeze';
  api.sound(freeze ? 'warpWarn' : 'ultWarn');
  if (freeze) { windUp(m, 'warp', WARP.wind); api.say(m.x, m.y - 60, '⏳ ZAMAN ÇARPITMA — ATIL!', '#9fe6ff'); }
  else if (m.ultId === 'meteor') { windUp(m, 'meteor', AI.meteor.wind); m.mx = player.x; m.my = player.y; api.say(m.x, m.y - 60, '☄️ AYNA METEORU!', '#ffb35a'); }
  else {
    const c = AI.clones;
    for (let i = 0; i < c.n; i++) mark(m, 'home', -1, c.first, 46, m.dmg * c.dmg, { t: c.first + i * c.gap, from: i });
    windUp(m, 'cut', cutWind(m)); api.say(m.x, m.y - 60, '👥 GÖLGE ORDUSU!', '#d8b4fe');
  }
}

/* ==================== ATIL ==================== */
function startDash(m, a, inv) {
  m.st = 'dash'; m.t = 0.17; m.dvx = Math.cos(a); m.dvy = Math.sin(a); m.inv = inv; m.dashCd = AI.dashCd[m.T];
  m.mx = m.x; m.my = m.y; // gölge izinin başlangıcı
  dashStart(game.fx, m.skinId, m.skinLv, m.x, m.y, a);
  api.sound('mirrorDash');
}
function evade(m) {
  const reach = m.spd * 2.6 * 0.17, side = Math.random() < 0.5 ? 1 : -1, tilt = 0.5 + Math.random() * 0.5;
  let a = m.angle + Math.PI + side * tilt;
  const tx = m.x + Math.cos(a) * reach, ty = m.y + Math.sin(a) * reach;
  if (tx !== clampX(tx) || ty !== clampY(ty)) a = m.angle + Math.PI - side * tilt; // duvara atılma
  startDash(m, a, 0.26);
}
function dashStep(m, dt) {
  m.t -= dt;
  go(m, m.dvx, m.dvy, m.spd * 2.6, dt);
  dashTrail(game.fx, m.skinId, m.skinLv, m.x, m.y, Math.atan2(m.dvy, m.dvx), 0.4);
  if (m.t > 0) return;
  m.st = 'space'; m.cd = Math.min(m.cd, 0.25);
  if (m.skinId !== 6) return;
  m.shadowT = KITS[6].window;
  mark(m, 'trail', 6, 0.45, KITS[6].shadowWidth, m.dmg * val(m, 'trail') * KITS[6].shadow, { x: m.mx, y: m.my, x2: m.x, y2: m.y });
  api.sound('shadowWarn', 6);
}

/* ==================== KARAR ==================== */
/* Oyuncu köşeye veya duvara sıkıştıysa DÖN daha değerlidir. */
const cornered = () => player.x < 170 || player.x > ARENA_W - 170 || player.y < 170 || player.y > ARENA_H - 170;

function decide(m, d, ux, uy, dt) {
  const { style } = m, slow = m.slow > 0 ? SLOW_FACTOR : 1;
  if (m.ultCd <= 0 && d < 330 && m.hp < m.maxHp * 0.85) { castUlt(m); return; }
  if (m.cd <= 0) {
    if (d < 112) {
      m.link = 0;
      if (m.spinCd <= 0 && Math.random() < 0.45 * style.aggr * (cornered() ? 1.6 : 1)) {
        m.spinCd = AI.spinCd[m.T]; windUp(m, 'spin', AI.spin.wind); api.sound('mirrorSpin');
      } else { windUp(m, 'cut', cutWind(m, m.shadowT > 0 ? 0.45 : 0)); api.sound('mirrorWind'); }
      return;
    }
    if (d > 210 && m.dashCd <= 0 && m.T >= AI.poiseFrom && Math.random() < dt * 1.6 * style.evade) { startDash(m, m.angle, 0.12); return; } // kaçanın peşinden
    const bend = d > 170 ? 0.4 * m.strafe : 0; // dümdüz gelmez, yay çizerek sokulur
    if (!go(m, (ux - uy * bend) / Math.hypot(1, bend), (uy + ux * bend) / Math.hypot(1, bend), m.spd * slow, dt)) m.strafe *= -1;
    return;
  }
  /* Saldırı beklerken mesafesini korur ve oyuncunun çevresinde döner. */
  m.strafeT -= dt;
  if (m.strafeT <= 0) { m.strafeT = 0.7 + Math.random() * 0.9; m.strafe = Math.random() < 0.5 ? 1 : -1; }
  const keep = AI.keep[m.T] + (style.spin > DNA_NORM.strong && player.spinCd <= 0 ? 35 : 0), gap = d - keep;
  const away = Math.abs(gap) < 14 ? 0 : Math.sign(gap), side = (m.T === 0 ? 0.4 : 0.75) * m.strafe, len = Math.hypot(away, side);
  if (!go(m, (ux * away - uy * side) / len, (uy * away + ux * side) / len, m.spd * slow * 0.8, dt)) m.strafe *= -1;
}

const TIMERS = ['cd', 'dashCd', 'spinCd', 'ultCd', 'clashCd', 'inv', 'shadowT'];
function act(m, dt) {
  const dx = player.x - m.x, dy = player.y - m.y, d = Math.hypot(dx, dy) || 1;
  m.angle = Math.atan2(dy, dx);
  if (m.kbT > 0) { m.kbT -= dt; go(m, m.kbVx, m.kbVy, 1, dt); }
  if (m.st === 'stag' || m.st === 'rec') { m.t -= dt; if (m.t <= 0) m.st = 'space'; return; }
  if (m.wantDash && m.st === 'space') { m.wantDash = false; if (m.dashCd <= 0) evade(m); }
  if (m.st === 'dash') { dashStep(m, dt); return; }
  if (m.st === 'wind') {
    m.t -= dt;
    if (m.t > 0.10) m.aim = m.angle; // son anda yön kilitlenir
    if (m.t <= 0) STRIKES[m.kind](m);
    return;
  }
  decide(m, d, dx / d, dy / d, dt);
}

/* Her karede bir kez; can ve yanma denetimi game.js'tedir. Zaman Dondurma sürerken işaretler ve oyuncudaki alev de durur. */
export function stepMirror(m, dt) {
  const k = Math.max(0, 1 - dt * 16); m.kx *= k; m.ky *= k;
  if (game.freezeTimer > 0) { m.move = 0; return; }
  if (!stepMarks(m, dt) || !stepBurn(dt)) return;
  for (const key of TIMERS) if (m[key] > 0) m[key] -= dt;
  if (m.swing > 0) m.swing -= dt;
  if (m.spinT > 0) m.spinT -= dt;
  const px = m.x, py = m.y;
  act(m, dt);
  const v = dt > 0 ? Math.hypot(m.x - px, m.y - py) / dt : 0;
  m.move += ((v > 20 ? 1 : 0) - m.move) * Math.min(1, dt * 10); m.walk += Math.min(v, 320) * dt * 0.045;
}
