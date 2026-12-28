/* ============================================================================
 * passives.js — Kostümlerin savaştaki özel yetenekleri. Sayılar costumes.js'ten, görseller
 * fx.js'ten gelir. Hasar ve hedef arama game.js'tedir; bindPassives() ile alınır.
 * Yetenek hasarı kritik, kombo, rün veya başka bir yetenek tetiklemez: zincirleme büyüme olmaz.
 * ==========================================================================*/
import { ARENA_W, ARENA_H, DUEL } from './data.js';
import { KITS, kitValue } from './costumes.js';
import { game, player, skin, skinLevel, dmg } from './state.js';
import { procFx, gatherFx, echoFx, burnFx, impact } from './fx.js';

const api = {
  strike() { return 0; },      // (hedef, ham hasar, renk) → verilen hasar
  nearest() { return null; },  // (nokta, menzil, atlanacaklar) → rakip veya null
  bolt() {}, say() {}, slash() {},
  sound() {}                   // (kostüm kimliği, 'gather') → yeteneğin tınısı
};
export function bindPassives(handlers) { Object.assign(api, handlers); }

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const within = (a, b, r) => { const x = a.x - b.x, y = a.y - b.y; return x * x + y * y < r * r; };
const val = key => kitValue(skin().id, key, skinLevel());

/* Vurulabilir bütün hedefler (rakipler veya ayna rakibi). */
function eachTarget(fn) {
  for (const en of game.enemies) if (en.hp > 0) fn(en);
  if (game.mirrorBot && game.mirrorBot.hp > 0) fn(game.mirrorBot);
}
function strikeAround(x, y, radius, raw, col, onHit = null) {
  let hits = 0;
  eachTarget(t => {
    if (Math.hypot(t.x - x, t.y - y) > radius + t.r) return;
    api.strike(t, raw, col); hits++;
    if (onHit) onHit(t);
  });
  return hits;
}
/* Kalkan yeteneği yalnızca kendi sınırına kadar doldurur; daha yüksek bir kalkanı azaltmaz. */
function addShield(amount, cap) {
  const next = Math.max(player.shield, Math.min(cap, player.shield + amount)), gained = Math.round(next - player.shield);
  player.shield = next;
  if (gained > 0) api.say(player.x, player.y - 40, `🛡️+${gained}`, '#9ecbff');
}
/* share: maksimum canın oranı. */
function healSelf(share, icon, col) {
  if (player.hp >= player.maxHp) return;
  const before = player.hp;
  player.hp = Math.min(player.maxHp, player.hp + player.maxHp * share);
  api.say(player.x, player.y - 34, `${icon}+${Math.max(1, Math.round(player.hp - before))}`, col);
}
function shove(t, a, amount) {
  const f = t.ai === 'tank' || t.ai === 'boss' ? 0.35 : 1;
  t.x = clamp(t.x + Math.cos(a) * amount * f, 66, ARENA_W - 66);
  t.y = clamp(t.y + Math.sin(a) * amount * f, 66, ARENA_H - 66);
}

/* Kısa sersemletme: rakip hazırladığı saldırıyı bekletir, değince zarar vermez. Boss çabuk toparlanır, ayna etkilenmez. */
function daze(t, sec) {
  if (t === game.mirrorBot) return;
  t.stun = Math.max(t.stun, t.ai === 'boss' ? sec * BOSS_DAZE : sec);
}
const BOSS_DAZE = 0.4;

/* Gölge perdesi ve süpernova yenilemesi bölümler içindir: Ayna `hits` değeri onlarsız ayarlandı. */
const guardShare = () => (game.isMirror ? DUEL.costumeGuard : 1);

/* ==================== GECİKMELİ DARBELER ==================== */
/* Yankı ve yıldız patlaması. Yuvalar bir kez ayrılır; hepsi doluysa darbe beklemeden iner, hasar kaybolmaz. */
const queue = Array.from({ length: 40 }, () => ({ t: 0, id: 0, lv: 1, target: null, x: 0, y: 0, a: 0, raw: 0, radius: 0 }));
const instant = { ...queue[0] };
function schedule(delay, target, x, y, a, raw, radius = 0) {
  const slot = queue.find(q => q.t <= 0) || instant;
  Object.assign(slot, { t: delay, id: skin().id, lv: skinLevel(), target, x, y, a, raw, radius });
  if (slot === instant) { slot.t = 0; land(slot); }
}
function land(q) {
  if (q.target) {
    const { target } = q; q.target = null;
    if (target.hp <= 0) return;
    echoFx(game.fx, q.id, target.x, target.y, q.a);
    api.strike(target, q.raw, '#f0abfc');
  } else {
    procFx(game.fx, q.id, q.lv, q.x, q.y, q.a, q.radius);
    api.sound(q.id);
    strikeAround(q.x, q.y, q.radius, q.raw, '#a5f3ff', t => daze(t, kitValue(7, 'daze', q.lv)));
  }
}

/* ==================== SAVURUŞ ==================== */
/* 3. kombo darbesinin hasar çarpanı (Yolcu Azmi). */
export function finisherMult() { return skin().id === 0 ? 1 + val('power') : 1; }

/* Gölge Adımı hazırsa bu savuruşun kritik çarpanı, değilse 0. */
export function sureCrit() { return skin().id === 6 && player.shadowT > 0 ? 2 + val('crit') : 0; }

/* Kılıcın (savuruş veya kasırga) değdiği her hedef için bir kez. raw: kritik ve zırh öncesi hasar, a: darbe yönü. */
export function onSwordHit(target, raw, a, finisher) {
  switch (skin().id) {
    case 0: if (finisher) shove(target, a, val('push')); break;
    case 5: target.burnT = KITS[5].burnTime; target.burnDps = dmg() * val('burn'); break;
    case 9: schedule(KITS[9].delay, target, 0, 0, a, raw * val('echo')); break;
  }
}

/* Savuruş (veya kasırga) bittiğinde bir kez. hit: en yakın isabet veya null; reach: kesiğin menzili. */
export function onSwing(hit, finisher, reach) {
  const id = skin().id, lv = skinLevel(), kit = KITS[id], { x, y, angle } = player, fx = game.fx;
  if (hit && id === 6 && player.shadowT > 0) {
    player.shadowT = 0;
    procFx(fx, 6, lv, hit.x, hit.y, angle, 0);
    api.sound(6);
    api.say(hit.x, hit.y - 44, '🌑 GÖLGE KESİĞİ!', '#ff9be9');
  }
  if (finisher && id === 0) {
    procFx(fx, 0, lv, x + Math.cos(angle) * reach * 0.6, y + Math.sin(angle) * reach * 0.6, angle, 0);
    if (hit) api.sound(0);
  }
  if (finisher && id === 2) crimsonWave(kit, lv, reach);
  if (finisher && id === 4) skyBolt(hit, kit, lv, reach);
  if (!hit || !kit.every || ++player.charge < kit.every) return;

  player.charge = 0;
  if (id === 1) {
    addShield(val('shield'), val('cap'));
    procFx(fx, 1, lv, x, y, angle, kit.radius);
    api.sound(1);
    strikeAround(x, y, kit.radius, dmg() * val('wave'), '#bfe4ff');
  } else if (id === 3) leafBlades(kit, lv);
  else if (id === 7) {
    const R = val('radius'), { x: cx, y: cy } = hit;
    gatherFx(fx, 7, cx, cy, R);
    api.sound(7, 'gather');
    eachTarget(t => {
      const d = Math.hypot(t.x - cx, t.y - cy);
      if (d > 8 && d < R + t.r) shove(t, Math.atan2(cy - t.y, cx - t.x), d * kit.pull);
    });
    schedule(kit.delay, null, cx, cy, angle, dmg() * val('burst'), R);
  } else if (id === 8) {
    addShield(val('shield'), val('cap'));
    procFx(fx, 8, lv, x, y, angle, val('radius'));
    api.sound(8);
    strikeAround(x, y, val('radius'), dmg() * val('flare'), '#ffe07a');
  } else if (id === 9) {
    procFx(fx, 9, lv, x, y, angle, val('radius'));
    api.sound(9);
    strikeAround(x, y, val('radius'), dmg() * val('nova'), '#f5a8ff', t => { t.slow = Math.max(t.slow, kit.slow); });
    healSelf(val('drain') * guardShare(), '🌀', '#f0abfc');
  }
}

/* Kızıl Dalga: kesikten daha uzağa ulaşan ikinci yay. */
function crimsonWave(kit, lv, reach) {
  const { x, y, angle } = player, R = reach * kit.reach, sk = skin();
  let hits = 0;
  api.slash({ x, y, angle, arc: 1.9, reach: R, life: 0.32, dir: 1, id: 2, lv, col: sk.fx, col2: sk.fx2 });
  procFx(game.fx, 2, lv, x + Math.cos(angle) * reach * 0.7, y + Math.sin(angle) * reach * 0.7, angle, 0);
  eachTarget(t => {
    if (dist(t, player) > R + t.r) return;
    const diff = Math.atan2(t.y - y, t.x - x) - angle;
    if (Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) > 1.1 && dist(t, player) > t.r + 24) return;
    api.strike(t, dmg() * val('wave'), '#ff9aa6'); hits++;
  });
  if (hits) api.sound(2);
  if (hits) healSelf(val('heal'), '🌸', '#ffb3c1');
}

/* Zincir Şimşek: isabet yoksa kesiğin ucuna iner ve hasar vermez. */
function skyBolt(hit, kit, lv, reach) {
  const sk = skin(), at = hit || { x: player.x + Math.cos(player.angle) * reach * 0.8, y: player.y + Math.sin(player.angle) * reach * 0.8 };
  api.bolt({ x: at.x + (Math.random() - 0.5) * 120, y: at.y - 330 }, at, sk.fx2, 1.5);
  procFx(game.fx, 4, lv, at.x, at.y, player.angle, 0);
  api.sound(4);
  if (!hit) return;
  const seen = new Set([hit]);
  let prev = hit, raw = dmg() * val('bolt');
  api.strike(hit, raw, '#fff275'); daze(hit, val('daze'));
  for (let n = val('jumps'); n > 0; n--) {
    const next = api.nearest(prev, kit.range, seen);
    if (!next) return;
    seen.add(next); raw *= kit.falloff;
    api.bolt(prev, next, sk.fx);
    api.strike(next, raw, '#fff275'); daze(next, val('daze'));
    impact(game.fx, 4, lv, next.x, next.y, player.angle, false, 0.5);
    prev = next;
  }
}

/* Yaprak Bıçaklar: her biri ayrı rakibi seçer; rakip azsa aynı hedefe yönelirler. */
function leafBlades(kit, lv) {
  const n = val('blades'), taken = new Set(), sk = skin();
  procFx(game.fx, 3, lv, player.x, player.y, player.angle, 0);
  api.sound(3);
  for (let i = 0; i < n; i++) {
    const target = api.nearest(player, kit.range, taken) || api.nearest(player, kit.range) || game.mirrorBot;
    if (target) taken.add(target);
    const a = player.angle + (i - (n - 1) / 2) * 0.9;
    game.projectiles.push({
      fromPlayer: true, seeker: true, target, look: 'leaf', x: player.x, y: player.y,
      vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, r: 12, dmg: dmg() * val('dmg'), life: 1.2, col: i % 2 ? sk.fx2 : sk.fx,
      pierce: val('pierce'), hitSet: new Set()
    });
  }
}
/* Bıçak hedefi delip geçti: delme hakkı varsa henüz kesmediği en yakın rakibe yönelir, yoksa düşer. */
export function bladePassed(p) {
  if (p.target !== game.mirrorBot) p.target.slow = Math.max(p.target.slow, KITS[3].snare);
  p.hitSet.add(p.target);
  p.target = p.pierce-- > 0 ? api.nearest(p, KITS[3].hop, p.hitSet) : null;
  p.life = p.target ? Math.max(p.life, 0.6) : 0;
}
/* Bıçağın hedefe dönmesi. Hedef öldüyse en yakındakine geçer. */
export function steerBlade(p, dt) {
  /* Yolundaki rakip mermisini de keser. */
  for (const q of game.projectiles) if (!q.fromPlayer && q.life > 0 && within(p, q, p.r + q.r + KITS[3].parry)) { q.life = 0; impact(game.fx, 3, 1, q.x, q.y, 0, false, 0.4); }
  if (!p.target || p.target.hp <= 0) p.target = api.nearest(p, KITS[3].range, p.hitSet) || (game.mirrorBot && game.mirrorBot.hp > 0 ? game.mirrorBot : null);
  if (!p.target) return;
  const d = dist(p.target, p) || 1, k = Math.min(1, dt * 11), s = 620;
  p.vx += ((p.target.x - p.x) / d * s - p.vx) * k; p.vy += ((p.target.y - p.y) / d * s - p.vy) * k;
}

/* ==================== ATILMA ==================== */
const cut = new Set(); // bu atılmada gölge izinin kestiği hedefler
export function onDashStart() { cut.clear(); }
export function onDashMove() {
  if (skin().id !== 6) return;
  eachTarget(t => {
    if (cut.has(t) || dist(t, player) > KITS[6].width + t.r) return;
    cut.add(t);
    api.strike(t, dmg() * val('trail'), '#e3b8ff');
    impact(game.fx, 6, skinLevel(), t.x, t.y, player.angle, false, 0.8);
  });
}
/* Gölge Adımı atılmayı daha çabuk hazırlar: bekleme çarpanı. */
export function dashRest() { return skin().id === 6 ? 1 - val('haste') : 1; }
export function onDashEnd() {
  if (skin().id !== 6) return;
  player.shadowT = KITS[6].window;
  player.invuln = Math.max(player.invuln, val('veil') * guardShare());
}

/* ==================== ZAMANLA İŞLEYENLER ==================== */
const BURN_STEP = 0.5;
export function tickBurn(target, dt) {
  if (!(target.burnT > 0)) return;
  target.burnT -= dt;
  target.emberT = (target.emberT || 0) - dt;
  if (target.emberT <= 0) { target.emberT = 0.09; burnFx(game.fx, target.x, target.y - target.r * 0.4, target.r); }
  target.burnTick = (target.burnTick || 0) + dt;
  if (target.burnTick < BURN_STEP) return;
  target.burnTick -= BURN_STEP;
  api.strike(target, target.burnDps * BURN_STEP, '#ff9a4a');
}
/* Cehennem Ateşi: yanan rakibin değince, mermiyle veya sarsıntıyla verdiği hasarın çarpanı. */
export function burnWeak(en) { return skin().id === 5 && en.burnT > 0 ? 1 - val('weak') : 1; }
export function updatePassives(dt) {
  if (player.shadowT > 0) player.shadowT -= dt;
  for (const q of queue) if (q.t > 0 && (q.t -= dt) <= 0) { q.t = 0; land(q); }
}

/* Yanarken ölen rakip patlar. Patlama başkasını tutuşturmaz: tek ölüm bütün dalgayı zincirlemesin. */
export function onKill(en) {
  if (skin().id !== 5 || !(en.burnT > 0)) return;
  procFx(game.fx, 5, skinLevel(), en.x, en.y, 0, val('radius'));
  api.sound(5);
  strikeAround(en.x, en.y, val('radius'), dmg() * val('blast'), '#ffb35a');
}
/* Yalnızca rakipten düşen altına işler; bölüm bonusu değişmez. */
export function killGoldMult() { return skin().id === 8 ? 1 + val('gold') : 1; }

export function resetPassives() {
  for (const q of queue) { q.t = 0; q.target = null; }
  cut.clear();
  player.charge = 0; player.shadowT = 0;
}
