/* ============================================================================
 * combat.js — Darbenin sonucu: hasar, denge, kalkan, itilme, sersemleme, kusursuz kaçınma ve ölüm.
 * Kim, ne zaman vurur bilmez; onu hero.js ve enemies.js söyler.
 * ==========================================================================*/
import { FRIENDLY, HERO, ROLES, STAGGER } from './tuning.js';
import { touches, turnTo } from './geometry.js';
import { STAMPS } from './forge.js';

/* Olaylar ses ve efekt içindir; hiçbir kural olaya bakmaz. */
export function tell(w, type, x, y, data) { if (w.events.length < 160) w.events.push({ type, x, y, ...data }); }

export const alive = e => e.state !== 'dead' && e.state !== 'spawn';
export function setState(e, state, time = 0) { e.state = state; e.t = 0; e.time = time; }

/* ==================== RAKİBE DARBE ==================== */
export const guarding = e => !!ROLES[e.role].guard && !e.broken && (e.state === 'roam' || e.state === 'windup');
/* hit: { dmg, poise, push, x, y, kind, crit } • x, y: darbenin geldiği yer • kind: 'vur' | 'don' | 'rakip'
 * Dönen: 'hit' | 'block' | 'kill' */
export function hitEnemy(w, e, hit) {
  const cfg = ROLES[e.role], from = Math.atan2(hit.y - e.y, hit.x - e.x);
  let { dmg, poise, push } = hit, blocked = false;
  if (guarding(e)) {
    if (hit.kind === 'don') { e.broken = true; e.poise = 0; tell(w, 'kalkan_kir', e.x, e.y, { a: from }); }
    else if (Math.abs(turnTo(e.face, from)) <= cfg.guard.half) { blocked = true; dmg *= cfg.guard.dmg; poise *= cfg.guard.poise; push *= 0.25; }
  }
  if (e.state === 'stagger') dmg *= STAGGER.dmg;
  e.hp -= dmg; e.poise -= poise; e.calm = cfg.calm || STAGGER.calm; e.flash = 0.1; e.shown = 1;
  e.kx -= Math.cos(from) * push / cfg.mass; e.ky -= Math.sin(from) * push / cfg.mass;
  if (e.hp <= 0) { kill(w, e, hit.kind); return 'kill'; }
  tell(w, blocked ? 'blok' : 'isabet', e.x, e.y, { a: from, kind: hit.kind, heavy: hit.heavy ?? hit.poise >= 20, crit: !!hit.crit, dmg });
  if (e.poise <= 0) stagger(w, e, cfg.stun || STAGGER.time);
  return blocked ? 'block' : 'hit';
}
export function stagger(w, e, time) {
  const h = w.hero, { has } = h.kit;
  e.poiseMax *= STAGGER.harden; e.poise = e.poiseMax;
  setState(e, 'stagger', time * (has.cengel ? STAMPS.hook : 1));
  if (has.kanat) h.shield = Math.min(h.hpMax * HERO.shield, h.shield + h.hpMax * STAMPS.wing);
  tell(w, 'sersem', e.x, e.y);
}
export function kill(w, e, kind) {
  const boss = !!ROLES[e.role].boss;
  setState(e, 'dead', boss ? 1.1 : 0.55); e.hp = 0;
  w.tally.kills++; w.loot += e.gold;
  tell(w, 'olum', e.x, e.y, { role: e.role, kind, gold: e.gold, boss });
}
/* Testere damgası: rakip kanadıkça can verir. */
export function bleed(w, e, dt) {
  if (e.bleed <= 0) return;
  e.bleed -= dt; e.hp -= e.bleedBy * dt; e.shown = 1;
  if (e.hp <= 0) kill(w, e, 'kan');
}
/* Rakibin saldırısı yolundaki yoldaşına da değer. */
export function hitFriend(w, e, attacker, dmg) {
  hitEnemy(w, e, { dmg: dmg * FRIENDLY.dmg, poise: FRIENDLY.poise, push: FRIENDLY.push, x: attacker.x, y: attacker.y, kind: 'rakip' });
  w.tally.friendly++;
}

/* ==================== KAHRAMANA DARBE ==================== */
/* Saldırı alanı kahramana değiyor mu? Dönen: 'hit' | 'perfect' | '' (değmedi veya dokunulmaz). */
export function strikeHero(w, shape, source, dmg) {
  const h = w.hero;
  if (h.hp <= 0) return '';
  if (h.act === 'dash' && h.t <= HERO.dash.perfect && (touches(shape, h.x, h.y, h.r) || touches(shape, h.fromX, h.fromY, h.r))) { perfect(w); return 'perfect'; }
  if (h.safe > 0 || !touches(shape, h.x, h.y, h.r * HERO.hitbox)) return '';
  const a = Math.atan2(h.y - source.y, h.x - source.x), amount = soften(h, dmg * w.axes.dmg * w.growth.dmg), held = Math.min(h.shield, amount);
  h.shield -= held; h.hp = Math.max(0, h.hp - amount + held); if (h.hp < 0.5) h.hp = 0; // ekranda 0 görünürken yaşamasın
  if (h.kit.has.deri) h.spinRest *= STAMPS.leather; h.safe = HERO.hurt.safe; h.flash = 0.16;
  h.kx = Math.cos(a) * HERO.hurt.push; h.ky = Math.sin(a) * HERO.hurt.push;
  if (h.act !== 'spin') { h.act = 'hurt'; h.t = 0; } // başlamış dönüş kesilmez: DÖN'ü kuşatmada kullanabilmelisin
  w.tally.hits++; w.tally.lost += amount; w.tally.by[source.role] = (w.tally.by[source.role] || 0) + 1;
  tell(w, 'yara', h.x, h.y, { a, dmg: amount, role: source.role });
  if (h.hp <= 0) tell(w, 'yenilgi', h.x, h.y);
  return 'hit';
}
/* Dövme zırh: canının belli payını aşan darbenin aşan kısmı yarıya iner. */
function soften(h, amount) { const limit = h.hpMax * STAMPS.heavyFrom; return h.kit.has.dovme && amount > limit ? limit + (amount - limit) * STAMPS.heavy : amount; }
function perfect(w) {
  const h = w.hero;
  h.dashRest = 0; h.safe = Math.max(h.safe, 0.18);
  w.tally.perfect++;
  if (w.time - w.slowAt >= HERO.perfect.gap) { w.slow = HERO.perfect.time; w.slowAt = w.time; }
  tell(w, 'kusursuz', h.x, h.y);
}
