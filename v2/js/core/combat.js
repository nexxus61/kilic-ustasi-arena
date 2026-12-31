/* ============================================================================
 * combat.js — Darbenin sonucu: hasar, denge, kalkan, itilme, sersemleme, kusursuz kaçınma ve ölüm.
 * Kim, ne zaman vurur bilmez; onu hero.js ve enemies.js söyler.
 * ==========================================================================*/
import { avenge, pushOf } from './traits.js';
import { FRIENDLY, HERO, STAGGER } from './tuning.js';
import { touches, turnTo } from './geometry.js';
import { STAMPS } from './forge.js';
import { RULES } from './mastery.js';

/* Olan biteni söyler. w.events ses ve efekt içindir, ekran boşaltır; w.news o olayı bekleyen kurallar içindir (hooks.js). */
export function tell(w, type, x, y, data) {
  const e = { type, x, y, ...data };
  if (w.events.length < 160) w.events.push(e);
  if (w.hooks[type]) w.news.push(e);
}

/* ==================== CAN VE KALKAN ==================== */
/* Kahramana can ve kalkan veren tek yer burasıdır; iki sert tavan da burada durur (HERO.heal, HERO.shield).
 * heal: oda içindeki bütün iyileşmeler aynı bütçeden düşer. Dönen: gerçekten dolan can */
export const healLeft = w => Math.max(0, w.hero.hpMax * HERO.heal - w.healed);
export function heal(w, share) {
  const h = w.hero, amount = Math.min(h.hpMax * share, healLeft(w), h.hpMax - h.hp);
  if (h.hp <= 0 || !(amount > 0)) return 0;
  h.hp += amount; w.healed += amount; w.tally.healed += amount;
  tell(w, 'iyiles', h.x, h.y, { amount });
  return amount;
}
/* renew: birikmez, yalnızca bu paya kadar yenilenir. */
export function guardUp(w, share, renew = false) {
  const h = w.hero, was = h.shield, gain = h.hpMax * share;
  h.shield = Math.max(was, Math.min(h.hpMax * HERO.shield, renew ? gain : was + gain));
  if (h.shield - was >= 1) tell(w, 'kalkan', h.x, h.y, { amount: h.shield - was });
  return h.shield - was;
}
/* Hiçlik Kalkanı (void.js): yalnızca Sonsuz Çember'de, dalga başında yenilenir ve tavanı yoktur. */
export function voidShield(w, share) { const h = w.hero, was = h.shield; h.shield = Math.max(was, h.hpMax * share); if (h.shield > was) tell(w, 'kalkan', h.x, h.y, { amount: h.shield - was }); }
/* Savaş sürerken takım değişir (void.js): can ve kalkan paylarıyla taşınır, değişim iyileştirmez. */
export function refit(h, kit) { const k = kit.hp / h.hpMax; h.kit = kit; h.hpMax = kit.hp; h.hp *= k; h.shield *= k; }
/* Odalar arası dinlenme; bütçeden düşmez. */
export function breathe(w, share) { const h = w.hero; h.hp = Math.min(h.hpMax, h.hp + h.hpMax * share); }

export const alive = e => e.state !== 'dead' && e.state !== 'spawn';
export function setState(e, state, time = 0) { e.state = state; e.t = 0; e.time = time; }

/* ==================== RAKİBE DARBE ==================== */
/* Rakibin canı yalnızca buradan azalır. floor: altına inemediği can, Sevgili'nin eşiği • iron: eşikteki kısa dokunulmazlığı (lover.js) */
export function wound(e, dmg) { if (e.iron > 0) return; e.hp = Math.max(e.floor, e.hp - dmg); e.shown = 1; }
const shut = e => e.state === 'roam' || e.state === 'windup'; // hamlesi henüz çıkmadı: kalkanı veya kılıcı önündedir
export const guarding = e => !!e.cfg.guard && !e.broken && shut(e);
/* Taçlı Sevgili (lover.js) hamlesi çıkana kadar darbeyi kılıcıyla karşılar. DÖN ve ulti karşılanmaz. */
const UNMET = new Set(['don', 'firtina', 'yargi']);
export const parrying = e => !!e.cfg.karsi && shut(e);
export function breakGuard(w, e, a = e.face) { if (!e.cfg.guard || e.broken) return; e.broken = true; tell(w, 'kalkan_kir', e.x, e.y, { a }); }
/* hit: { dmg, poise, push, x, y, kind, crit } • x, y: darbenin geldiği yer • kind: 'vur' | 'don' | 'golge' | 'savrulma' | 'ok' | 'rakip' | 'tuzak' | 'tepkime' | 'koz' | 'firtina' | 'yargi' | 'kostum' | 'kirilim' • through: kalkan tutmaz
 * step, trap, tip: kaçıncı savuruş, hangi tuzak, menzilin neresi (0–1); olaya aynen yazılır • pay: isabet başına işleyen kuralların payı (forge.js → kitOf)
 * Dönen: 'hit' | 'block' | 'kill' */
export function hitEnemy(w, e, hit) {
  const cfg = e.cfg, from = Math.atan2(hit.y - e.y, hit.x - e.x), hazir = e.state === 'windup'; // hazir: darbe onu saldırıya hazırlanırken buldu
  let { dmg, poise, push } = hit, blocked = false;
  if (guarding(e) && !hit.through) {
    if (hit.kind === 'don') { breakGuard(w, e, from); e.poise = 0; }
    else if (Math.abs(turnTo(e.face, from)) <= cfg.guard.half) { blocked = true; dmg *= cfg.guard.dmg; poise *= cfg.guard.poise; push *= 0.25; }
  }
  if (parrying(e) && !UNMET.has(hit.kind)) { blocked = true; dmg *= cfg.karsi; poise *= cfg.karsi; push *= 0.25; }
  if (e.ward) { e.ward = false; blocked = true; dmg = poise = push = 0; tell(w, 'siper_dustu', e.x, e.y); } // Siperli: ilk darbe işlemez
  if (e.iron > 0) { blocked = true; dmg = poise = push = 0; }
  if (e.state === 'stagger') dmg *= STAGGER.dmg;
  push *= pushOf(e);
  dmg *= e.soft; poise *= e.frail; // status.js
  wound(e, dmg); e.poise -= poise; e.calm = cfg.calm || STAGGER.calm; e.flash = 0.1; e.shown = 1;
  e.kx -= Math.cos(from) * push / cfg.mass; e.ky -= Math.sin(from) * push / cfg.mass;
  if (e.hp <= 0) { kill(w, e, hit.kind, hit); return 'kill'; }
  tell(w, blocked ? 'blok' : 'isabet', e.x, e.y, { a: from, kind: hit.kind, step: hit.step, trap: hit.trap, heavy: hit.heavy ?? hit.poise >= 20, crit: !!hit.crit, dmg, foe: e, pay: hit.pay ?? 1, tip: hit.tip || 0, hazir });
  if (e.poise <= 0) stagger(w, e, cfg.stun || STAGGER.time);
  return blocked ? 'block' : 'hit';
}
export function stagger(w, e, time) {
  const { has } = w.hero.kit;
  e.poiseMax *= STAGGER.harden; e.poise = e.poiseMax; e.chain = false; // kesilen zincir sürmez: kalkar kalkmaz vurmaz
  setState(e, 'stagger', time * (has.cengel ? STAMPS.hook : 1));
  if (has.kanat) guardUp(w, STAMPS.wing);
  tell(w, 'sersem', e.x, e.y, { foe: e });
}
export function kill(w, e, kind, hit = null) {
  if (e.floor > 0 || e.iron > 0) return; // eşiği olan düşürülemez; önce eşiğini geçer
  const boss = !!e.cfg.boss, hazir = e.state === 'windup';
  setState(e, 'dead', boss ? 1.1 : 0.55); e.hp = 0;
  w.tally.kills++; w.loot += e.gold; avenge(w, e);
  tell(w, 'olum', e.x, e.y, { role: e.role, kind, gold: e.gold, boss, foe: e, step: hit?.step, tip: hit?.tip || 0, hazir });
}
/* Testere damgası ve Gümüş Kanama: rakip kanadıkça can verir. İkisi ayrı akar, biri ötekini silmez. */
export function bleed(w, e, dt) {
  if (e.bleed <= 0 && e.gumus <= 0) return;
  if (e.bleed > 0) { e.bleed -= dt; wound(e, e.bleedBy * dt); }
  if (e.gumus > 0) { e.gumus -= dt; wound(e, e.gumusBy * dt); }
  if (e.hp <= 0) kill(w, e, 'kan');
}
/* Rakibin saldırısı yolundaki yoldaşına da değer. */
export function hitFriend(w, e, attacker, dmg) {
  hitEnemy(w, e, { dmg: dmg * FRIENDLY.dmg, poise: FRIENDLY.poise, push: FRIENDLY.push, x: attacker.x, y: attacker.y, kind: 'rakip' });
  w.tally.friendly++;
}

/* Savurma: fırlayan rakip duvara veya yoldaşına çarpınca ikisi de ezilir. */
export function crash(w, e, other = null) {
  const { dmg, poise } = RULES.fling, hit = { dmg: w.hero.kit.spin.dmg * (w.hero.kit.spin.tur || 1) * dmg, poise, push: 0, x: w.hero.x, y: w.hero.y, kind: 'savrulma', heavy: true };
  e.flung = 0; tell(w, 'carpti', e.x, e.y);
  hitEnemy(w, e, hit); if (other && alive(other)) hitEnemy(w, other, hit);
}
/* Siper Dönüş: ok, atana geri uçar. */
export function sendBack(w, arrow) {
  const { owner } = arrow, v = Math.hypot(arrow.vx, arrow.vy) * RULES.back.speed, a = owner.state === 'dead' ? arrow.a + Math.PI : Math.atan2(owner.y - arrow.y, owner.x - arrow.x);
  arrow.back = true; arrow.a = a; arrow.vx = Math.cos(a) * v; arrow.vy = Math.sin(a) * v; arrow.t = 0;
  tell(w, 'siper', arrow.x, arrow.y, { a });
}

/* ==================== KAHRAMANA DARBE ==================== */
/* source.trap: tuzak bir saldırı değildir, zamanı bellidir. Kusursuz kaçınma ve Siper Dönüş ona işlemez, dokunulmazlık işler. kit.direnc: Dağ Kürkü'nün uyanışı
 * Saldırı alanı kahramana değiyor mu? Dönen: 'hit' | 'perfect' | 'siper' | '' (değmedi veya dokunulmaz). */
export function strikeHero(w, shape, source, dmg) {
  const h = w.hero, { has, dash, spin } = h.kit;
  if (h.hp <= 0) return '';
  if (!source.trap && h.since <= dash.perfect && (touches(shape, h.x, h.y, h.r) || touches(shape, h.fromX, h.fromY, h.r))) { perfect(w); return 'perfect'; }
  if (h.safe > 0 || !touches(shape, h.x, h.y, h.r * HERO.hitbox)) return '';
  if (has.siper && !source.trap && h.act === 'spin' && h.t < spin.windup + spin.active) { tell(w, 'siper', h.x, h.y, { a: Math.atan2(source.y - h.y, source.x - h.x) }); return 'siper'; }
  const a = Math.atan2(h.y - source.y, h.x - source.x), amount = soften(h, dmg * w.axes.dmg * w.growth.dmg * (source.force ?? 1) * (source.trap ? 1 - (h.kit.direnc || 0) : 1)), held = Math.min(h.shield, amount);
  h.shield -= held; h.hp = Math.max(0, h.hp - amount + held); if (h.hp < 0.5) h.hp = 0; // ekranda 0 görünürken yaşamasın
  h.rhythm = 0;
  if (has.deri) h.spinRest *= STAMPS.leather; h.safe = HERO.hurt.safe; h.flash = 0.16;
  h.kx = Math.cos(a) * HERO.hurt.push; h.ky = Math.sin(a) * HERO.hurt.push;
  if (h.act !== 'spin' && h.act !== 'ulti') { h.act = 'hurt'; h.t = 0; } // başlamış dönüş ve ulti kesilmez: DÖN'ü kuşatmada kullanabilmelisin
  w.tally.hits++; w.tally.lost += amount; w.tally.by[source.role] = (w.tally.by[source.role] || 0) + 1;
  tell(w, 'yara', h.x, h.y, { a, dmg: amount, held, role: source.role }); // held: kalkanın tuttuğu
  if (h.hp <= 0) tell(w, 'yenilgi', h.x, h.y);
  return 'hit';
}
/* Dövme zırh: canının belli payını aşan darbenin aşan kısmı yarıya iner. */
function soften(h, amount) { const limit = h.hpMax * STAMPS.heavyFrom; return h.kit.has.dovme && amount > limit ? limit + (amount - limit) * STAMPS.heavy : amount; }
function perfect(w) {
  const h = w.hero;
  h.dashRest = 0; h.spare = 1; h.safe = Math.max(h.safe, 0.18);
  if (h.kit.has.karsilik) h.riposte = RULES.riposte;
  if (h.kit.has.kalkanadim) guardUp(w, RULES.guard, true);
  w.tally.perfect++;
  if (w.time - w.slowAt >= HERO.perfect.gap) { w.slow = h.kit.dash.slow; w.slowAt = w.time; }
  tell(w, 'kusursuz', h.x, h.y, { n: ++h.slips }); // n: bu atılışta kaçıncı darbe
}
