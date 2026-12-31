/* ============================================================================
 * duel.js — Ayna Düellosu'nun kuralları: altı kademe ve dokuz yansıma, perdeyle açılışı, takımından türeyen gücü ve Kırık. Kırık yalnızca buradan
 * kazanılır. Rakibin aklı mirror.js'tedir; burası ona hangi kademede ve ne kadar güçlü olduğunu söyler.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { kitOf } from './forge.js';
import { ACTS } from './road.js';
import { passed } from './unlock.js';
import { turnDay } from './day.js';
import { HABITS, habitOf } from './mirror.js';
import { crushOf } from './costumes.js';
import { txt } from './i18n.js';

/* odul: Kırık; her kademe öncekinden bir fazla verir • baski: uyarıların hızı (tuning.js → axesAt) • can, darbe, denge: senin gücünün katı */
export const TIERS = Object.freeze([
  { get ad() { return txt('duel.0.ad'); }, get ne() { return txt('duel.0.ne'); }, odul: 1, baski: 0.14, can: 1.08, darbe: 1.4, denge: 0.85 },
  { get ad() { return txt('duel.1.ad'); }, get ne() { return txt('duel.1.ne'); }, odul: 2, baski: 0.26, can: 1.14, darbe: 1.4, denge: 0.92 },
  { get ad() { return txt('duel.2.ad'); }, get ne() { return txt('duel.2.ne'); }, odul: 3, baski: 0.38, can: 1.22, darbe: 1.52, denge: 1 },
  { get ad() { return txt('duel.3.ad'); }, get ne() { return txt('duel.3.ne'); }, odul: 4, baski: 0.5, can: 1.24, darbe: 1.42, denge: 1.05 },
  { get ad() { return txt('duel.4.ad'); }, get ne() { return txt('duel.4.ne'); }, odul: 5, baski: 0.62, can: 1.27, darbe: 1.35, denge: 1.1 },
  { get ad() { return txt('duel.5.ad'); }, get ne() { return txt('duel.5.ne'); }, odul: 6, baski: 0.75, can: 1.3, darbe: 1.45, denge: 1.15 }
].map(Object.freeze));
/* first: bir kademenin ilk zaferi ödülün bu katı • daily: ilk zaferler dışında bir günde kazanılabilen Kırık • dailyLate: aynısı İkinci Kitap'ta; yansımalar yeni bir kaynak değil, yeni bir sınavdır • opens: ilk altı kademenin perdesi; yol uzasa da değişmez, geçilmiş kademe geri kapanmaz • step: sonrası bu kadar perdede bir
 * more, press: altıncıdan sonraki her kademenin eklediği güç ve baskı; asıl fark aklındadır (mirror.js → HABITS) • bend: Demirci'ye yatırımın Ayna'ya geçen payı (1'den küçük: güçlenen öne geçer) • gear: takılı her kuralın (damga, ustalık), rünün, tılsımın, ultinin, kostümün, kırılım kademesinin, uyanış kademesinin (Rün Aşımı, Kostüm Uyanışı, Kırık Yemin) ve kahraman pasifinin payı */
export const DUEL = Object.freeze({ first: 2, daily: 12, dailyLate: 18, opens: Object.freeze([1, 2, 4, 6, 8, 10]), step: 10, more: Object.freeze({ can: 0.09, darbe: 0.024 }), press: 0.02, bend: 0.9, gear: Object.freeze({ rule: 0.025, rune: 0.05, charm: 0.03, ulti: 0.1, costume: 0.1, ember: 0.014, wake: 0.015, pasif: 0.08 }) });

/* ==================== KADEMELER ==================== */
/* Altı kademe ilk on perdeye yayılır. Sonra her çağın sonunda bir yenisi gelir: Gerçek Ayna'nın güçlenen yansıması. */
export const tierCount = (acts = ACTS) => TIERS.length + Math.max(0, Math.floor((acts - DUEL.opens[TIERS.length - 1]) / DUEL.step));
export const tierOpensAt = i => (i < TIERS.length ? DUEL.opens[i] : DUEL.opens[TIERS.length - 1] + DUEL.step * (i - TIERS.length + 1));
const ROMAN = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
const roman = n => { let s = ''; for (const [v, c] of ROMAN) while (n >= v) { s += c; n -= v; } return s; };
export function tierOf(i) {
  const last = TIERS.length - 1, more = Math.max(0, i - last), t = TIERS[Math.min(i, last)], k = id => 1 + more * DUEL.more[id];
  return more ? { ...t, ne: HABITS[habitOf(i)].ne, odul: t.odul + more, baski: Math.min(1, t.baski + more * DUEL.press), ad: `${t.ad} ${roman(more + 1)}`, can: t.can * k('can'), darbe: t.darbe * k('darbe') } : t;
}
export const tierOpen = (save, i, acts = ACTS) => i >= 0 && i < tierCount(acts) && passed(save) >= tierOpensAt(i) && (i === 0 || save.ayna.gecti >= i); // sırayla: önceki kademe geçilmeli

/* ==================== GÜÇ ==================== */
/* Takımın gücü, çıplak takıma göre: kesme hızı, can ve denge kırma. */
const cutRate = kit => { let dmg = 0, poise = 0, time = 0; for (const s of kit.swing) { dmg += s.dmg; poise += s.poise; time += s.windup + s.active + s.recover; } return { dmg: dmg * (1 + kit.crit * (HERO.crit.mul - 1)) / time, poise: poise / time }; };
const BARE = cutRate(kitOf());
export function mightOf(kit) {
  const c = cutRate(kit), { rule, rune, charm, ulti, costume, ember, wake, pasif } = DUEL.gear, n = list => list.filter(Boolean).length, all = o => Object.values(o || {}).reduce((a, b) => a + b, 0), up = kit.uyanis, woken = up ? up.kademe + all(up.asim) + up.yemin : 0;
  return { dmg: c.dmg / BARE.dmg * (1 + n(Object.values(kit.has)) * rule + n(kit.runes) * rune + (kit.ulti ? ulti * kit.ulti.power : 0) + (kit.costume ? costume * kit.costume.power : 0) + all(kit.embers) * ember + woken * wake + (kit.pasif ? pasif : 0)), hp: kit.hp / HERO.hp * (1 + n(kit.charms) * charm + all(kit.embers) * ember), poise: c.poise / BARE.poise / crushOf(kit) }; // Dağ Kürkü'nün denge kırışı Ayna'ya geçmez: kostümün işi odur
}
/* Ayna'nın canı senin kesme gücünden, darbesi senin canından, dengesi senin denge kırışından türer: düello her güçte aynı uzunluktadır. */
export function mirrorGrowth(kit, i) { const m = mightOf(kit), t = tierOf(i), up = x => x ** DUEL.bend; return { hp: t.can * up(m.dmg), dmg: t.darbe * up(m.hp), poise: t.denge * up(m.poise) }; }
/* Düello tek odalık bir savaştır: tuzak, altın ve oda dinlenmesi yoktur. */
export function duelPlan(i, kit) {
  const t = tierOf(i);
  return { act: 0, heal: 0, duel: { kademe: i, akil: i, ad: t.ad }, rooms: [{ bolum: 0, waves: [['ayna']], coins: null, pressure: t.baski, growth: mirrorGrowth(kit, i), boss: true, traps: [], helpers: [] }] };
}

/* ==================== KIRIK ==================== */
/* gecti: geçilen kademe sayısı • gun: son sayılan gün • an: o günün gerçek başlangıcı (day.js) • bugun: o gün günlük payı alınan kademeler; ilk zafer buraya yazılmaz • kac: oynanan düello */
export const freshDuel = () => ({ gecti: 0, gun: 0, an: 0, bugun: [], kac: 0 });
export function rollDuel(save, today) {
  const a = save.ayna, { day, an, fresh } = turnDay(a, today);
  a.gun = day; a.an = an; if (fresh) a.bugun = [];
  return fresh;
}
/* Bir günün tavanı. İkinci Kitap'ta Kırık isteyen üç yeni yer açılır, tavan da büyür. */
export const dailyCap = save => (save.hikaye.kitap === 2 ? DUEL.dailyLate : DUEL.daily);
/* Bugün daha ne kadar Kırık kazanılabilir? O gün yeniden yenilen her kademe payını bir kez doldurur. */
export const dailyLeft = save => Math.max(0, dailyCap(save) - save.ayna.bugun.reduce((sum, i) => sum + tierOf(i).odul, 0));
/* Bu kademeyi şimdi yenmek kaç Kırık verir? İlk zafer iki kat ve sınırsızdır; sonra her kademe günde bir kez, günün payı bitene kadar öder. */
export function shardsFor(save, i) { const { odul } = tierOf(i); return i >= save.ayna.gecti ? odul * DUEL.first : save.ayna.bugun.includes(i) ? 0 : Math.min(odul, dailyLeft(save)); }
export function winDuel(save, i, today) {
  rollDuel(save, today);
  const won = shardsFor(save, i), first = i >= save.ayna.gecti;
  save.kirik += won; save.ayna.gecti = Math.max(save.ayna.gecti, i + 1); if (!first && !save.ayna.bugun.includes(i)) { save.ayna.bugun.push(i); save.ayna.bugun.sort((a, b) => a - b); }
  return { won, first };
}
