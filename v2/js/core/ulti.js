/* ============================================================================
 * ulti.js — Ulti: vurdukça ve en çok kusursuz kaçındıkça dolar, basınca kısa bir hazırlıktan sonra üç ayrı iş yapar.
 * Hazırlık her ultide aynıdır ve okunur: karşıdaki kim olursa olsun tepki verecek zamanı vardır. Dolum hooks.js üzerinden gelir.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { alive, breakGuard, guardUp, hitEnemy, tell } from './combat.js';
import { lineDistance } from './geometry.js';
import { layField } from './fields.js';
import { listen } from './hooks.js';
import { lockOf } from './unlock.js';
import { txt } from './i18n.js';

export const WINDUP = 0.42; // sn
/* live: etkisinin süresi • end: toparlanma • walk: o sıradaki yürüyüş payı • dmg: ortak ölçünün katı (forge.js → base) • poise: Balçak ile büyür */
export const ULTIS = Object.freeze({
  firtina: Object.freeze({ get ad() { return txt('ulti.firtina.ad'); }, get ne() { return txt('ulti.firtina.ne'); }, get tam() { return txt('ulti.firtina.tam'); }, perde: 3, altin: 0, live: 2.2, end: 0.2, walk: 0.95, every: 0.2, reach: 0.95, dmg: 1.4, poise: 6, push: 50 }),
  yargi: Object.freeze({ get ad() { return txt('ulti.yargi.ad'); }, get ne() { return txt('ulti.yargi.ne'); }, get tam() { return txt('ulti.yargi.tam'); }, perde: 5, altin: 150, live: 0.16, end: 0.4, walk: 0.1, len: 350, half: 50, dmg: 7, poise: 60, push: 260 }),
  siginak: Object.freeze({ get ad() { return txt('ulti.siginak.ad'); }, get ne() { return txt('ulti.siginak.ne'); }, get tam() { return txt('ulti.siginak.tam'); }, perde: 7, altin: 180, live: 0.1, end: 0.15, walk: 0.5, shield: 0.1 })
});
/* Dolumun payları. Kusursuz kaçınma on vuruşa bedeldir; aynı atılışta geçilen sonraki darbeler az doldurur (ard). */
export const CHARGE = Object.freeze({ hit: Object.freeze({ vur: 0.014, don: 0.01 }), blok: Object.freeze({ vur: 0.006 }), kusursuz: 0.14, ard: 0.05, olum: 0.03 });
/* Yükseltme: altınla üç, Kırık'la beş basamak. İkisi birbirini beklemez; para adı kaydın alanıdır. */
export const RANK = Object.freeze({ altin: Object.freeze({ max: 3, per: 0.1, price: Object.freeze([70, 120, 170]) }), kirik: Object.freeze({ max: 5, per: 0.05, price: Object.freeze([2, 3, 4, 5, 6]) }) });

/* ==================== KAYIT ==================== */
const zeros = () => Object.fromEntries(Object.keys(ULTIS).map(id => [id, 0]));
export const freshUlti = () => ({ acik: [], secili: '', altin: zeros(), kirik: zeros(), yemin: zeros() }); // yemin: Kırık Yemin'in kademesi (awaken.js)
export const isUlti = id => typeof id === 'string' && Object.hasOwn(ULTIS, id);
export const ultiLock = (save, id) => lockOf(save, ULTIS[id], id, save.ulti.acik);
export function setUlti(save, id) { if (id && (!isUlti(id) || ultiLock(save, id))) return false; save.ulti.secili = id; return true; }
/* para: 'altin' | 'kirik' • Dönen: '' yükseltilebilir • 'son' • 'kilit' senin değil • paranın adı: yetmiyor */
export function rankBlocked(save, id, para = 'altin') { const n = save.ulti[para][id], { max, price } = RANK[para]; return ultiLock(save, id) ? 'kilit' : n >= max ? 'son' : save[para] < price[n] ? para : ''; }
export function raiseUlti(save, id, para = 'altin') { if (rankBlocked(save, id, para)) return false; save[para] -= RANK[para].price[save.ulti[para][id]++]; return true; }
export const powerOf = (gold, shard = 0) => 1 + gold * RANK.altin.per + shard * RANK.kirik.per;
/* Savaşa giren ulti: { id, power } veya null */
export function activeUlti(save) { const { secili: id, altin, kirik } = save.ulti; return id && !ultiLock(save, id) ? { id, power: powerOf(altin[id], kirik[id]) } : null; }

/* ==================== DOLUM ==================== */
export function joinUlti(w) {
  if (!w.hero.kit.ulti) return;
  const tempo = w.hero.kit.ulti.tempo || 1; // Kırık Yemin'in ilk kademesi (awaken.js)
  const add = share => { const h = w.hero; if (!share || h.act === 'ulti' || h.ult >= 1) return; h.ult = Math.min(1, h.ult + share * tempo); if (h.ult > 0.9995) { h.ult = 1; tell(w, 'ulti_hazir', h.x, h.y); } };
  listen(w, { isabet: (_, n) => add(CHARGE.hit[n.kind] * n.pay), blok: (_, n) => add(CHARGE.blok[n.kind] * n.pay), kusursuz: (_, n) => add(n.n > 1 ? CHARGE.ard : CHARGE.kusursuz), olum: () => add(CHARGE.olum) });
}

/* ==================== SAVAŞ ==================== */
/* Ulti kritik vurmaz ve Kabza'yla hızlanmaz; ikisinin beklenen kazancını darbesinde taşır, yoksa takım büyüdükçe VUR'un gerisinde kalırdı. */
export const edgeOf = kit => (1 + kit.crit * (HERO.crit.mul - 1)) * (kit.tempo || 1);
/* Darbe takımın gücüyle büyür. from: itişin geldiği yer */
function strike(w, e, c, kind, x, y, heavy) {
  const { base, ulti } = w.hero.kit;
  hitEnemy(w, e, { dmg: c.dmg * base.dmg * ulti.power * edgeOf(w.hero.kit), poise: c.poise * base.poise / HERO.swing[0].poise, push: c.push, x, y, kind, heavy, through: true });
}
export const stormReach = kit => kit.spin.reach * ULTIS.firtina.reach;
/* t: hazırlıktan sonra geçen süre • dt: adım */
const DO = {
  firtina(w, c, t, dt) {
    const h = w.hero, reach = stormReach(h.kit); if (t >= c.live) return;
    for (const a of w.arrows) if (!a.gone && Math.hypot(a.x - h.x, a.y - h.y) < reach) { a.gone = true; w.tally.cut++; tell(w, 'ok_kes', a.x, a.y); }
    if (Math.floor(t / c.every) === Math.floor((t - dt) / c.every)) return;
    for (const e of w.enemies) if (alive(e) && Math.hypot(e.x - h.x, e.y - h.y) < reach + e.r) strike(w, e, c, 'firtina', h.x, h.y, false);
  },
  yargi(w, c, t, dt) {
    if (t >= dt) return; // tek darbe
    const h = w.hero, x = h.x + Math.cos(h.aim) * c.len, y = h.y + Math.sin(h.aim) * c.len;
    for (const e of w.enemies) if (alive(e) && lineDistance(h.x, h.y, x, y, e.x, e.y) < c.half + e.r) { breakGuard(w, e); strike(w, e, c, 'yargi', h.x, h.y, true); }
  },
  siginak(w, c, t, dt) { if (t >= dt) return; const h = w.hero; guardUp(w, c.shield); layField(w, 'siginak', h.x, h.y, h.kit.ulti.power); }
};
/* Hazırlığı biten Fırtına ATIL ile bırakılabilir: iki saniye boyunca kaçamamak bir hamlenin bedeli olmamalı. */
export const canBreak = h => h.kit.ulti.id === 'firtina' && h.t >= WINDUP;
/* Kahramanın ulti adımı (hero.js çağırır). Dönen: yürüyüş payı */
export function stepUlti(w, dt) {
  const h = w.hero; if (h.hp <= 0) { h.act = 'free'; return 0; }
  const { id } = h.kit.ulti, c = ULTIS[id], t = h.t - WINDUP;
  if (t < 0) return 0.35;
  if (t < dt) { w.tally.ultis++; tell(w, 'ulti', h.x, h.y, { id, a: h.aim }); }
  DO[id](w, c, t, dt);
  if (t >= c.live + c.end) { h.act = 'free'; h.t = 0; }
  return t < c.live ? c.walk : 0.5;
}
