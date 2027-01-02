/* ============================================================================
 * machines.js — Hesap makineleri: oyunun her formülü, çevrilebilen ayarları, adım adım zinciri ve motorun ölçümüyle birlikte.
 * Sayılar çekirdekten okunur. Zincirdeki adımlar sırayla işlenince sonucu verir; ölçüm (motor) lab.js'ten gelir.
 * ==========================================================================*/
import { FAIR, FRIENDLY, HERO, ROLES, STAGGER, TICK, TRAPS, WALL_STUN, axesAt, movesOf } from '../core/tuning.js';
import { clamp, touches, turnTo } from '../core/geometry.js';
import { ACT, ACTS, CURVES, HEAL, OPEN, PILOT, actGold, actOf, climb, goldAt, growthAt, helpersAt, isBoss, lastAct, pressureAt, roomOf, roomPlan, sharesAt } from '../core/road.js';
import { MOVE_NAMES, chiefAt } from '../core/bosses.js';
import { CORE, DEEP, MAX_LEVEL, PARTS, PRICE, STAMPS, STAMP_AT, WEIGHTS, capOf, freshForge, gainOf, kitOf, opensAt, priceOf, shardPrice, upgrade } from '../core/forge.js';
import { BRANCH_MAX, GATES, MASTERY, RULES, freshMastery, pointsOf, trained, withRules } from '../core/mastery.js';
import { ELEMENTS, REACTIONS, TRAP_RUNE, reactionOf } from '../core/runes.js';
import { CHARM } from '../core/charms.js';
import { CHARGE, RANK, ULTIS, WINDUP, powerOf } from '../core/ulti.js';
import { FIELDS } from '../core/fields.js';
import { clearRoom, freshSave } from '../core/save.js';
import { DUEL, mightOf, tierCount, tierOf } from '../core/duel.js';
import { mindAt } from '../core/mirror.js';
import { MARKS, TRAITS } from '../core/traits.js';
import { PRIZE, bonusGold, taskGold } from '../core/daily.js';
import { COSTUMES, GUISE, STEPS, costumePower } from '../core/costumes.js';
import { PERK_TOP, SHELVES, perkWords, perked, perksOf } from '../core/showcase.js';
import { COST, EMBER_PARTS, EXTRA, GATE, TIERS as CRACKS, shardsOf } from '../core/embers.js';
import { createBattle } from '../core/battle.js';
import { createEnemy } from '../core/enemies.js';
import { FIGHTER_KITS } from '../core/fighter-kits.js';
import { loverOf } from '../core/lover.js';
import { HEROES } from '../core/story.js';
import * as lab from './lab.js';
import { live, locale, percent, txt } from './words.js';

export const GROUPS = live(() => Object.freeze({ sen: txt('motor.machines.sen'), rakip: txt('motor.machines.rakip'), yol: txt('motor.machines.yol'), kazanc: txt('motor.machines.kazanc') }));
export const tr = (n, d = 2) => n.toLocaleString(locale(), { maximumFractionDigits: d });
const pct = (n, d = 0) => percent(tr(n * 100, d)), sn = n => txt('motor.machines.sn', { a: tr(n) }), kat = n => `×${tr(n)}`;

/* ==================== AYARLAR ==================== */
/* cubuk: aralık • sec: seçenek • anahtar: aç / kapat. gerek: [ayar, en az]: açılınca o ayar yükselir, düşünce bu kapanır. */
const cubuk = (k, ad, min, max, yaz = String, adim = 1) => ({ tip: 'cubuk', k, ad, min, max, yaz, adim });
const sec = (k, ad, liste) => ({ tip: 'sec', k, ad, liste });
const anahtar = (k, ad, gerek = null) => ({ tip: 'anahtar', k, ad, gerek });
const level = p => cubuk(p, PARTS[p].ad, 0, MAX_LEVEL, n => txt('motor.machines.level', { n }));
const points = b => cubuk(`p_${b}`, txt('motor.machines.points', { a: MASTERY[b].ad }), 0, BRANCH_MAX);
const bolum = (max = OPEN) => cubuk('bolum', txt('motor.machines.bolum'), 1, max);
const agirlik = live(() => sec('agirlik', txt('motor.machines.agirlik'), Object.entries(WEIGHTS).map(([id, w]) => [id, w.ad])));
const ROLE_LIST = live(() => Object.entries(ROLES).filter(([, r]) => !r.duel).map(([id, r]) => [id, r.boss ? txt('motor.machines.1') : r.ad]));
const roles = live(() => sec('rol', txt('motor.machines.roles'), ROLE_LIST));
const LADDER = Array.from({ length: tierCount() }, (_, i) => tierOf(i)), tier = live(() => cubuk('kademe', txt('motor.machines.tier'), 1, LADDER.length, n => LADDER[n - 1].ad));
const piece = k => sec(k, SHELVES[k].ad, Object.entries(SHELVES[k].liste).map(([id, p]) => [id, p.ad]));
const ELEMENT_LIST = live(() => Object.entries(ELEMENTS).map(([id, e]) => [id, e.ad]));
const ruleName = id => Object.values(MASTERY).flatMap(b => b.kat.flat()).find(r => r.id === id).ad;
const stampName = id => Object.values(PARTS).flatMap(p => p.damga).find(d => d.id === id).ad;
const rule = (id, b, tier) => anahtar(id, ruleName(id), [`p_${b}`, GATES[tier]]);
const stamp = (id, part) => anahtar(id, stampName(id), [part, STAMP_AT]);
/* Ayar değişti: bağlı ayarlar birlikte oynar. */
export function turn(machine, v, k, x) {
  v[k] = x;
  for (const a of machine.ayar) {
    if (!a.gerek) continue;
    const [need, least] = a.gerek;
    if (a.k === k && x && v[need] < least) v[need] = least;
    else if (need === k && x < least) v[a.k] = false;
  }
  for (const pair of machine.tek || []) if (x && pair.includes(k)) for (const other of pair) if (other !== k) v[other] = false; // aynı kattaki iki kural
  return v;
}

/* ==================== ZİNCİR ==================== */
const ilk = (ad, x, d = 2) => ({ ad, op: '', x, d }), carp = (ad, x, d = 2) => ({ ad, op: '×', x, d }), topla = (ad, x, d = 2) => ({ ad, op: '+', x, d }), cikar = (ad, x, d = 2) => ({ ad, op: '−', x, d }), bol = (ad, x, d = 2) => ({ ad, op: '÷', x, d });
const OPS = { '': (a, x) => x, '×': (a, x) => a * x, '+': (a, x) => a + x, '−': (a, x) => a - x, '÷': (a, x) => a / x };
export const total = chain => chain.reduce((a, s) => OPS[s.op](a, s.x), 0);
/* Ekrandaki sonuç: zincir, varsa tabanı, tavanı ve yuvarlaması. */
export const outcome = r => { const x = clamp(total(r.zincir), r.taban ?? -Infinity, r.tavan ?? Infinity); return r.yuvarla ? Math.round(x) : x; };
/* Zincirin sonucunu değiştirmeyen halka soluk çizilir. */
export const idle = s => (s.op === '×' || s.op === '÷' ? s.x === 1 : s.op !== '' && s.x === 0);

const forgeWith = v => { const f = freshForge(); for (const p of Object.keys(PARTS)) { f.seviye[p] = v[p] || 0; for (const d of PARTS[p].damga) if (v[d.id]) f.damga[p] = d.id; } f.agirlik = v.agirlik || 'denge'; return f; };
/* Makinenin ayarlarından savaş takımı: oyundaki yolun aynısı (kitOf → trained). */
function gearOf(v) {
  const m = freshMastery(), ids = Object.values(MASTERY).flatMap(b => b.kat.flat()).filter(r => v[r.id] === true).map(r => r.id);
  for (const b of Object.keys(MASTERY)) m.puan[b] = v[`p_${b}`] || 0;
  return withRules(trained(kitOf(forgeWith(v)), m), ids);
}
const fromSave = (s, ...keys) => Object.fromEntries(keys.map(k => [k, k === 'agirlik' ? s.demirci.agirlik : k === 'bolum' ? Math.min(OPEN, s.enBolum + 1) : k.startsWith('p_') ? s.ustalik.puan[k.slice(2)] : s.demirci.seviye[k]]));
const ATTACKS = live(() => [['hamleci', 'attack', txt('motor.machines.0.2')], ['okcu', 'attack', txt('motor.machines.1.2')], ['kalkanli', 'attack', txt('motor.machines.2.2')], ['bekci', 'savur', txt('motor.machines.3.2')], ['bekci', 'atla', txt('motor.machines.4.2')], ['bekci', 'halka', txt('motor.machines.5.2')], ['bekci', 'yarik', txt('motor.machines.6.2')], ['kancaci', 'attack', txt('motor.machines.7.2')], ['havanci', 'attack', txt('motor.machines.8.2')]]);
export const attackOf = i => { const [role, key] = ATTACKS[i]; return { role, move: key === 'attack' ? ROLES[role].attack : ROLES[role].moves[key] }; };
const attacks = live(() => sec('saldiri', txt('motor.machines.attacks'), ATTACKS.map((a, i) => [i, a[2]])));
const curve = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
/* Üçlü zincirin hangi vuruşunda bitti: her savuruşun götürdüğü, sıfırlanana dek. */
function drain(all, cuts, from = 0) { const left = []; let i = from, x = all; while (x > 0 && left.length < 60) { x -= cuts[i++ % cuts.length]; left.push(Math.max(0, x)); } return { left, next: i % cuts.length }; }

/* Yol eğrisinin halkaları: taban ve üç payı (road.js → sharesAt) */
const rise = (c, n) => { const s = sharesAt(c, n); return [ilk(txt('motor.machines.rise.0'), c.base, 3), topla(txt('motor.machines.rise.1'), s.root, 3), topla(txt('motor.machines.rise.2'), s.bend, 3), topla(txt('motor.machines.rise.3', { a: CURVES.gate }), s.wall, 3)]; };
const WHERE = n => (n <= CURVES.gate ? txt('motor.machines.WHERE') : n <= CURVES.wall ? txt('motor.machines.WHERE.2', { a: CURVES.gate, b: CURVES.wall }) : txt('motor.machines.WHERE.3'));
/* ==================== MAKİNELER ==================== */
/* ayar: çevrilebilenler • bas(kayıt): açılıştaki hâli • hesap(ayarlar): { zincir, birim, yani, cizim, motor }
 * motor: { ad, beklenen, olculen, pay } gerçek motorun ölçümü • cizim: atlas-parts.js'in bildiği şekillerden biri • islev: anlattığı işlevler */
export const MACHINES = live(() => Object.freeze([
  {
    id: 'darbe', grup: 'sen', ico: 'kilic', ad: txt('motor.machines.0.ad'), ne: txt('motor.machines.0.ne'), islev: ['forge.kitOf', 'mastery.trained', 'mastery.withRules', 'hero.sweep', 'combat.hitEnemy', 'combat.guarding'],
    ayar: [sec('sira', txt('motor.machines.0.ayar.0'), [[0, '1.'], [1, '2.'], [2, '3.']]), level('namlu'), points('vur'), agirlik, sec('durum', txt('motor.machines.0.ayar.4'), [['roam', txt('motor.machines.4.0.1')], ['kalkan', txt('motor.machines.4.1.1')], ['recover', txt('motor.machines.4.2.1')], ['stagger', txt('motor.machines.4.3.1')]]), anahtar('kritik', txt('motor.machines.0.ayar.5')), stamp('uzun', 'namlu'), rule('saplama', 'vur', 0), rule('acik', 'vur', 1)],
    bas: s => ({ sira: 0, durum: 'roam', kritik: false, uzun: false, saplama: false, acik: false, ...fromSave(s, 'namlu', 'p_vur', 'agirlik') }),
    hesap(v) {
      const kit = gearOf(v), open = v.durum === 'recover' || v.durum === 'stagger', guard = v.durum === 'kalkan';
      const zincir = [ilk(txt('motor.machines.hesap.zincir.0', { a: v.sira + 1 }), HERO.swing[v.sira].dmg), carp(txt('motor.machines.hesap.zincir.1'), 1 + gainOf('namlu', v.namlu)), carp(WEIGHTS[v.agirlik].ad, WEIGHTS[v.agirlik].dmg), carp(txt('motor.machines.hesap.zincir.3'), 1 + v.p_vur * MASTERY.vur.per), carp(txt('motor.machines.hesap.zincir.4'), v.saplama && v.sira === 2 ? RULES.thrust.dmg : 1), carp(txt('motor.machines.hesap.zincir.5'), v.kritik ? HERO.crit.mul : 1), carp(txt('motor.machines.hesap.zincir.6'), v.uzun ? STAMPS.tip : 1), carp(txt('motor.machines.hesap.zincir.7'), v.acik && open ? RULES.open : 1), guard ? carp(txt('motor.machines.hesap.zincir.8'), ROLES.kalkanli.guard.dmg) : carp(txt('motor.machines.hesap.zincir.8.2'), v.durum === 'stagger' ? STAGGER.dmg : 1)];
      const olculen = lab.measureHit(kit, { index: v.sira, state: v.durum, crit: v.kritik, tip: v.uzun }).dmg, x = total(zincir), foe = ROLES.hamleci.hp;
      return { zincir, birim: txt('motor.birim.can'), yani: guard ? txt('motor.machines.0.hesap.yani') : txt('motor.machines.0.hesap.yani.2', { a: pct(Math.min(1, x / foe)) }), motor: { ad: txt('motor.machines.hesap.motor.ad'), beklenen: x, olculen, pay: 0.01 }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad'), kutu: kit.swing.map((c, i) => ({ ad: `${i + 1}.`, x: c.dmg, on: i === v.sira })) } };
    }
  },
  {
    id: 'hiz', grup: 'sen', ico: 'kabza', ad: txt('motor.machines.1.ad'), ne: txt('motor.machines.1.ne'), islev: ['forge.kitOf', 'hero.stepHero', 'hero.startSwing'],
    ayar: [level('kabza'), agirlik, cubuk('ritim', txt('motor.machines.1.ayar.2'), 0, RULES.rhythm.max, n => (n ? txt('motor.machines.1.ayar.2.2', { n }) : 'yok'))],
    bas: s => ({ ritim: 0, ...fromSave(s, 'kabza', 'agirlik') }),
    hesap(v) {
      const kit = gearOf(v), pace = 1 + v.ritim * RULES.rhythm.step, base = HERO.swing.reduce((t, c) => t + c.windup + c.active + c.recover, 0);
      const zincir = [ilk(txt('motor.machines.hesap.zincir.0.2'), base), carp(WEIGHTS[v.agirlik].ad, WEIGHTS[v.agirlik].time), carp(txt('motor.machines.hesap.zincir.2'), 1 - gainOf('kabza', v.kabza)), bol(txt('motor.machines.hesap.zincir.3.2'), pace)], x = total(zincir), dmg = kit.swing.reduce((t, c) => t + c.dmg, 0);
      return { zincir, birim: txt('motor.birim.sn'), yani: txt('motor.machines.1.hesap.yani', { a: tr(dmg / x, 1) }), motor: { ad: txt('motor.machines.hesap.motor.ad.2'), beklenen: x, olculen: lab.measureChain(kit, v.ritim), pay: 0.13, not: txt('motor.machines.hesap.motor.not') }, cizim: { tip: 'zaman', parca: kit.swing.flatMap(c => [['hazir', c.windup / pace], ['vur', c.active / pace], ['bos', c.recover / pace]]), ad: { hazir: txt('motor.machines.cizim.ad.hazir'), vur: txt('motor.machines.cizim.ad.vur'), bos: txt('motor.machines.cizim.ad.bos') } } };
    }
  },
  {
    id: 'kritik', grup: 'sen', ico: 'agiz', ad: txt('motor.machines.2.ad'), ne: txt('motor.machines.2.ne'), islev: ['forge.kitOf', 'hero.sweep'],
    ayar: [level('agiz')], bas: s => fromSave(s, 'agiz'),
    hesap(v) {
      const zincir = [ilk(txt('motor.machines.hesap.zincir.0.3'), HERO.crit.chance), topla(txt('motor.machines.hesap.zincir.1.2'), gainOf('agiz', v.agiz))], x = total(zincir);
      return { zincir, birim: '', yuzde: true, yani: txt('motor.machines.2.hesap.yani', { a: kat(HERO.crit.mul), b: kat(1 + x * (HERO.crit.mul - 1)) }), motor: { ad: txt('motor.machines.hesap.motor.ad.3'), beklenen: x, olculen: gearOf(v).crit, pay: 1e-9 }, cizim: { tip: 'nokta', dolu: Math.round(x * 100) } };
    }
  },
  {
    id: 'denge', grup: 'sen', ico: 'balcak', ad: txt('motor.machines.3.ad'), ne: txt('motor.machines.3.ne'), islev: ['combat.hitEnemy', 'combat.stagger', 'enemies.createEnemy', 'road.growthAt'],
    ayar: [roles, bolum(), cubuk('kac', txt('motor.machines.3.ayar.2'), 1, 4, n => `${n}.`), level('balcak'), agirlik, rule('belkir', 'vur', 2)],
    bas: s => ({ rol: 'hamleci', kac: 1, belkir: false, ...fromSave(s, 'balcak', 'p_vur', 'agirlik', 'bolum') }),
    hesap(v) {
      const kit = gearOf(v), cfg = ROLES[v.rol], grow = growthAt(v.bolum).poise, zincir = [ilk(txt('motor.machines.hesap.zincir.0.4'), cfg.poise), carp(txt('motor.machines.hesap.zincir.1.3'), grow), carp(txt('motor.machines.hesap.zincir.2.2'), STAGGER.harden ** (v.kac - 1))], x = total(zincir), cuts = kit.swing.map(c => c.poise);
      let from = 0, last = null; for (let i = 1; i <= v.kac; i++) { last = drain(cfg.poise * grow * STAGGER.harden ** (i - 1), cuts, from); from = last.next; }
      const n = last.left.length;
      return { zincir, birim: txt('motor.birim.denge'), cevap: [`${n}.`, txt('motor.machines.hesap.cevap.1')], yani: txt('motor.machines.3.hesap.yani', { n, b: sn(cfg.stun || STAGGER.time), c: kat(STAGGER.dmg) }), motor: { ad: txt('motor.machines.hesap.motor.ad.4'), beklenen: n, olculen: lab.measureStagger(kit, v.rol, cfg.poise * grow, v.kac), pay: 0 }, cizim: { tip: 'azalan', ad: txt('motor.machines.hesap.cizim.ad.2'), tam: x, kalan: last.left } };
    }
  },
  {
    id: 'atil', grup: 'sen', ico: 'atil', ad: txt('motor.machines.4.ad'), ne: txt('motor.machines.4.ne'), islev: ['hero.startDash', 'hero.dashed', 'mastery.withRules'],
    ayar: [points('atil'), stamp('dokuma', 'zirh'), rule('cift', 'atil', 0), rule('uzunadim', 'atil', 0), level('zirh')], tek: [['cift', 'uzunadim']],
    bas: s => ({ dokuma: false, cift: false, uzunadim: false, ...fromSave(s, 'p_atil', 'zirh') }),
    hesap(v) {
      const kit = gearOf(v), d = kit.dash, zincir = [ilk(txt('motor.machines.hesap.zincir.0.5'), HERO.dash.rest), carp(txt('motor.machines.hesap.zincir.1.4'), 1 - v.p_atil * MASTERY.atil.per), carp(txt('motor.machines.hesap.zincir.2.3'), v.dokuma ? STAMPS.woven : 1), carp(txt('motor.machines.hesap.zincir.3.3'), v.cift ? RULES.twin : 1), topla(txt('motor.machines.hesap.zincir.4.2'), d.time)], m = lab.measureDash(kit);
      return { zincir, birim: txt('motor.birim.sn'), yani: txt('motor.machines.4.hesap.yani', { a: tr(d.dist, 0), b: tr(d.dist / (HERO.r * 2), 1), c: sn(d.safe) }), motor: { ad: txt('motor.machines.hesap.motor.ad.5'), beklenen: total(zincir), olculen: m.ready, pay: 0.035 }, cizim: { tip: 'egri', ad: txt('motor.machines.hesap.cizim.ad.3'), x: m.path.map((_, i) => tr(i * TICK)), seri: [{ ad: txt('motor.machines.seri.0.ad'), renk: 'sen', y: m.path }], uc: [txt('motor.machines.cizim.uc.0'), sn(d.time)] } };
    }
  },
  {
    id: 'kacinma', grup: 'sen', ico: 'usta', ad: txt('motor.machines.5.ad'), ne: txt('motor.machines.5.ne'), islev: ['combat.strikeHero', 'combat.perfect'],
    ayar: [cubuk('ms', txt('motor.machines.5.ayar.0'), 0, 400, n => txt('motor.machines.5.ayar.0.2', { a: tr(n / 1000) }), 10), rule('sogukkan', 'atil', 2), rule('uzunadim', 'atil', 0), points('atil')],
    bas: s => ({ ms: 120, sogukkan: false, uzunadim: false, ...fromSave(s, 'p_atil') }),
    hesap(v) {
      const kit = gearOf(v), d = kit.dash, t = v.ms / 1000, state = t <= d.perfect ? 'kusursuz' : t < d.safe ? 'guvende' : 'gec', m = lab.measureDodge(kit, v.ms), kod = { kusursuz: 0, guvende: 1, gec: 2 };
      return {
        zincir: [ilk(txt('motor.machines.hesap.zincir.0.6'), d.perfect), cikar(txt('motor.machines.hesap.zincir.1.5'), t)], birim: txt('motor.birim.sn'), cevap: [{ kusursuz: txt('motor.machines.cevap.0.kusursuz'), guvende: txt('motor.machines.cevap.0.gvende'), gec: txt('motor.machines.cevap.0.ge') }[state]], yani: state === 'kusursuz' ? txt('motor.machines.5.hesap.yani', { a: sn(d.slow), b: kat(HERO.perfect.slow), c: sn(HERO.perfect.gap) }) : state === 'guvende' ? txt('motor.machines.5.hesap.yani.2') : txt('motor.machines.5.hesap.yani.3'),
        motor: { ad: [txt('motor.machines.motor.ad.0'), txt('motor.machines.motor.ad.1'), txt('motor.machines.motor.ad.2')][m.result === 'perfect' ? 0 : m.result === 'hit' ? 2 : 1], beklenen: kod[state], olculen: m.result === 'perfect' ? 0 : m.result === 'hit' ? 2 : 1, pay: 0, yazi: true },
        cizim: { tip: 'pencere', son: 0.4, simdi: t, bant: [['iyi', 0, d.perfect, txt('motor.machines.bant.0.3')], ['orta', d.perfect, d.safe, txt('motor.machines.bant.1.3')], ['kotu', d.safe, 0.4, txt('motor.machines.bant.2.3')]] }
      };
    }
  },
  {
    id: 'don', grup: 'sen', ico: 'don', ad: txt('motor.machines.6.ad'), ne: txt('motor.machines.6.ne'), islev: ['hero.startSpin', 'hero.spinning', 'hero.sweep', 'mastery.withRules'],
    ayar: [points('don'), cubuk('kestigi', txt('motor.machines.6.ayar.1'), 0, 5), rule('yel', 'don', 2), rule('cember', 'don', 0), rule('cabuk', 'don', 0)], tek: [['cember', 'cabuk']],
    bas: s => ({ kestigi: 2, yel: false, cember: false, cabuk: false, ...fromSave(s, 'p_don') }),
    hesap(v) {
      const kit = gearOf(v), s = kit.spin, m = lab.measureSpin(kit, v.kestigi), zincir = [ilk(txt('motor.machines.hesap.zincir.0.7'), HERO.spin.rest), carp(txt('motor.machines.hesap.zincir.1.6'), 1 - v.p_don * MASTERY.don.per), cikar(ruleName('yel'), v.yel ? Math.min(v.kestigi * RULES.wind.back, s.rest * RULES.wind.most) : 0)];
      const taban = s.windup + s.active + s.recover;
      return { zincir, taban, birim: txt('motor.birim.sn'), yani: total(zincir) < taban ? txt('motor.machines.6.hesap.yani') : txt('motor.machines.6.hesap.yani.2', { a: tr(s.reach, 0), b: tr(s.dmg, 0), c: tr(s.poise, 0) }), motor: { ad: txt('motor.machines.hesap.motor.ad.6'), beklenen: Math.max(taban, total(zincir)), olculen: m.ready, pay: 0.05 }, cizim: { tip: 'zaman', parca: [['hazir', s.windup], ['vur', s.active], ['bos', s.recover]], ad: { hazir: txt('motor.machines.cizim.ad.hazir.2'), vur: txt('motor.machines.cizim.ad.vur.2'), bos: txt('motor.machines.cizim.ad.bos.2') } } };
    }
  },
  {
    id: 'can', grup: 'sen', ico: 'can', ad: txt('motor.machines.7.ad'), ne: txt('motor.machines.7.ne'), islev: ['forge.kitOf', 'hero.createHero', 'battle.direct', 'combat.breathe'],
    ayar: [level('zirh'), cubuk('yara', txt('motor.machines.7.ayar.1'), 0, 60, n => txt('motor.machines.7.ayar.1.2', { n }))], bas: s => ({ yara: 22, ...fromSave(s, 'zirh') }),
    hesap(v) {
      const kit = gearOf(v), zincir = [ilk(txt('motor.machines.hesap.zincir.0.8'), HERO.hp, 0), carp(txt('motor.machines.hesap.zincir.1.7'), 1 + gainOf('zirh', v.zirh))], rooms = []; let life = kit.hp;
      for (let i = 0; i < ACT; i++) { life = Math.max(0, life - v.yara); rooms.push(life); if (life > 0 && i < ACT - 1) life = Math.min(kit.hp, life + kit.hp * HEAL); }
      const fell = rooms.findIndex(x => x <= 0);
      return { zincir, birim: txt('motor.birim.can'), cevap: [fell < 0 ? txt('motor.machines.hesap.cevap.0') : txt('motor.machines.hesap.cevap.0.2')], yani: fell < 0 ? txt('motor.machines.7.hesap.yani', { a: tr(kit.hp * HEAL, 0) }) : txt('motor.machines.7.hesap.yani.2', { a: fell + 1, b: tr(kit.hp * HEAL, 0) }), motor: { ad: txt('motor.machines.hesap.motor.ad.7'), beklenen: kit.hp * HEAL, olculen: lab.measureHeal(kit, 0.5), pay: 0.01 }, cizim: { tip: 'azalan', ad: txt('motor.machines.hesap.cizim.ad.4'), tam: kit.hp, kalan: rooms, can: true } };
    }
  },
  {
    id: 'yuru', grup: 'sen', ico: 'yon', ad: txt('motor.machines.8.ad'), ne: txt('motor.machines.8.ne'), islev: ['hero.stepHero'],
    ayar: [sec('hal', txt('motor.machines.8.ayar.0'), [['free', txt('motor.machines.0.0.1')], ['swing', txt('motor.machines.0.1.1')], ['recover', txt('motor.machines.0.2.1')], ['spin', txt('motor.machines.0.3.1')]])], bas: () => ({ hal: 'free' }),
    hesap(v) {
      const k = { free: 1, swing: HERO.swingWalk, recover: HERO.recoverWalk, spin: HERO.spin.walk }, zincir = [ilk(txt('motor.machines.hesap.zincir.0.9'), HERO.speed, 0), carp(txt('motor.machines.hesap.zincir.1.8'), k[v.hal])], chase = ROLES.hamleci.speed;
      return { zincir, birim: txt('motor.birim.birim'), yani: total(zincir) > chase ? txt('motor.machines.8.hesap.yani', { chase }) : txt('motor.machines.8.hesap.yani.2', { chase }), motor: { ad: txt('motor.machines.hesap.motor.ad.8'), beklenen: HERO.speed / HERO.accel, olculen: lab.measureWalk(), pay: 0.02, birim: txt('motor.birim.sn') }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad.5'), kutu: [['free', txt('motor.machines.kutu.0.1')], ['recover', txt('motor.machines.kutu.1.1')], ['spin', txt('motor.machines.kutu.2.1')], ['swing', txt('motor.machines.kutu.3.1')]].map(([id, ad]) => ({ ad, x: HERO.speed * k[id], on: id === v.hal })) } };
    }
  },
  {
    id: 'hedef', grup: 'sen', ico: 'hedef', ad: txt('motor.machines.9.ad'), ne: txt('motor.machines.9.ne'), islev: ['hero.pickTarget', 'geometry.turnTo'],
    ayar: [anahtar('yon', txt('motor.machines.9.ayar.0')), cubuk('d1', txt('motor.machines.9.ayar.1'), 0, 170), cubuk('a1', txt('motor.machines.9.ayar.2'), -180, 180, n => `${n}°`, 5), cubuk('d2', txt('motor.machines.9.ayar.3'), 0, 170), cubuk('a2', txt('motor.machines.9.ayar.4'), -180, 180, n => `${n}°`, 5)],
    bas: () => ({ yon: true, d1: 40, a1: 90, d2: 90, a2: 0 }),
    hesap(v) {
      const side = HERO.aim.side * (v.yon ? 1 : 0.35), foes = [1, 2].map(i => ({ d: v[`d${i}`], a: v[`a${i}`] * Math.PI / 180 })), score = foes.map(f => (f.d > HERO.aim.range ? Infinity : f.d + side * Math.abs(turnTo(0, f.a)))), best = score.every(x => x === Infinity) ? -1 : score[0] <= score[1] ? 0 : 1;
      return { zincir: [ilk(txt('motor.machines.hesap.zincir.0.10'), v.d1, 0), topla(txt('motor.machines.hesap.zincir.1.9'), side * Math.abs(turnTo(0, foes[0].a)), 0)], birim: txt('motor.birim.puan'), cevap: [[txt('motor.machines.cevap.0.0'), txt('motor.machines.cevap.0.1'), txt('motor.machines.cevap.0.2')][best + 1]], yani: best < 0 ? txt('motor.machines.9.hesap.yani', { a: HERO.aim.range }) : txt('motor.machines.9.hesap.yani.2', { a: best ? txt('motor.machines.9.hesap.yani.3') : txt('motor.machines.9.hesap.yani.4'), b: v.yon ? txt('motor.machines.9.hesap.yani.5') : txt('motor.machines.9.hesap.yani.6') }), motor: { ad: [txt('motor.machines.motor.ad.0.2'), txt('motor.machines.motor.ad.1.2'), txt('motor.machines.motor.ad.2.2')][lab.measureTarget(foes, v.yon) + 1], beklenen: best, olculen: lab.measureTarget(foes, v.yon), pay: 0, yazi: true }, cizim: { tip: 'hedef', foes, best, menzil: HERO.aim.range } };
    }
  },
  {
    id: 'kanama', grup: 'sen', ico: 'namlu', ad: txt('motor.machines.10.ad'), ne: txt('motor.machines.10.ne'), islev: ['combat.bleed', 'combat.stagger', 'hero.sweep'],
    ayar: [level('namlu'), points('vur'), agirlik], bas: s => fromSave(s, 'namlu', 'p_vur', 'agirlik'),
    hesap(v) {
      const kit = gearOf(v), hit = kit.swing[0].dmg * HERO.crit.mul, zincir = [ilk(txt('motor.machines.hesap.zincir.0.11'), hit), carp(stampName('testere'), STAMPS.bleed)], hp = kit.hp;
      return { zincir, birim: txt('motor.birim.can'), yani: txt('motor.machines.10.hesap.yani', { a: STAMPS.bleedTime }), motor: { ad: txt('motor.machines.hesap.motor.ad.9'), beklenen: total(zincir) / STAMPS.bleedTime, olculen: lab.measureBleed(kit), pay: 1e-6 }, cizim: { tip: 'liste', satir: [[stampName('cengel'), txt('motor.machines.satir.0.1', { a: sn(STAGGER.time), b: sn(STAGGER.time * STAMPS.hook) })], [stampName('kanat'), txt('motor.machines.satir.1.1', { a: tr(hp * STAMPS.wing, 1) })], [stampName('deri'), txt('motor.machines.satir.2.1', { a: kat(STAMPS.leather) })], [stampName('tel'), txt('motor.machines.satir.3.1', { a: sn(STAMPS.wire) })], [stampName('jilet'), txt('motor.machines.satir.4.1')], [stampName('enli'), txt('motor.machines.satir.5.1', { a: tr(STAMPS.arc * 180 / Math.PI, 0) })]] } };
    }
  },
  {
    id: 'tepkime', grup: 'sen', ico: 'run', ad: txt('motor.machines.11.ad'), ne: txt('motor.machines.11.ne'), islev: ['runes.reactionOf', 'runes.imbue', 'runes.react', 'runes.strike', 'status.afflict'],
    ayar: [sec('iz', txt('motor.machines.11.ayar.0'), ELEMENT_LIST), sec('gelen', txt('motor.machines.11.ayar.1'), ELEMENT_LIST), level('namlu'), points('vur')], bas: s => ({ iz: 'kor', gelen: 'ayaz', ...fromSave(s, 'namlu', 'p_vur') }),
    hesap(v) {
      const kit = gearOf(v), id = reactionOf(v.iz, v.gelen), c = REACTIONS[id], m = lab.measureReaction(kit, v.iz, v.gelen), zincir = [ilk(txt('motor.machines.hesap.zincir.0.12'), kit.base.dmg), carp(txt('motor.machines.hesap.zincir.1.10'), c?.dmg || 0)], traps = Object.entries(TRAP_RUNE).filter(([, el]) => el === v.gelen).map(([k]) => TRAPS[k].ad);
      return {
        zincir, birim: txt('motor.birim.can'), cevap: [c ? c.ad : txt('motor.machines.hesap.cevap.0.3')], yani: c ? `${c.ne}${c.dmg ? '' : txt('motor.machines.11.hesap.yani')}` : txt('motor.machines.11.hesap.yani.2'), motor: { ad: m.id ? txt('motor.machines.hesap.motor.ad.10', { a: REACTIONS[m.id].ad }) : txt('motor.machines.hesap.motor.ad.11'), beklenen: total(zincir), olculen: m.dmg, pay: 0.01 },
        cizim: { tip: 'liste', satir: c ? [[txt('motor.machines.satir.0.0'), c.poise ? tr(c.poise * kit.base.poise / HERO.swing[0].poise, 0) : 'yok'], [txt('motor.machines.satir.1.0'), c.r ? txt('motor.machines.satir.1.1.2', { a: c.r }) : txt('motor.machines.satir.1.1.3')], [txt('motor.machines.satir.2.0'), c.time ? sn(c.time) : txt('motor.machines.satir.2.1.2')], [txt('motor.machines.satir.3.0'), traps.length ? txt('motor.machines.satir.3.1.2', { a: ELEMENTS[v.iz].ad, b: traps[0] }) : txt('motor.machines.satir.3.1.3', { a: ELEMENTS[v.gelen].ad })]] : [[txt('motor.machines.satir.0.0.2'), 'yok'], [txt('motor.machines.satir.1.0.2'), txt('motor.machines.satir.1.1.4', { a: ELEMENTS[v.iz].ad })]] }
      };
    }
  },
  {
    id: 'iyiles', grup: 'sen', ico: 'kan', ad: txt('motor.machines.12.ad'), ne: txt('motor.machines.12.ne'), islev: ['combat.heal', 'combat.healLeft', 'charms.joinCharms', 'fields.stepFields'],
    ayar: [cubuk('dusen', txt('motor.machines.12.ayar.0'), 0, 16), cubuk('kusursuz', txt('motor.machines.12.ayar.1'), 0, 12), anahtar('siginak', txt('motor.machines.12.ayar.2')), level('zirh')], bas: s => ({ dusen: 5, kusursuz: 2, siginak: false, ...fromSave(s, 'zirh') }),
    hesap(v) {
      const kit = gearOf(v), { hp } = kit, f = FIELDS.siginak, zincir = [ilk(txt('motor.machines.hesap.zincir.0.13'), hp * CHARM.blood * v.dusen), topla(txt('motor.machines.hesap.zincir.1.11'), hp * CHARM.feather * v.kusursuz), topla(txt('motor.machines.hesap.zincir.2.4'), v.siginak ? hp * f.heal * f.time / f.every : 0)], tavan = hp * HERO.heal, x = Math.min(tavan, total(zincir));
      return { zincir, tavan, birim: txt('motor.birim.can'), yani: total(zincir) >= tavan ? txt('motor.machines.12.hesap.yani', { a: pct(HERO.heal) }) : txt('motor.machines.12.hesap.yani.2', { a: tr(tavan, 0) }), motor: { ad: txt('motor.machines.hesap.motor.ad.12'), beklenen: x, olculen: lab.measureMend(kit, { kills: v.dusen, perfects: v.kusursuz, shelter: v.siginak }), pay: 0.01 }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad.6'), kutu: [...zincir.map(k => ({ ad: k.ad, x: k.x, on: false })), { ad: txt('motor.machines.kutu.1.ad'), x: tavan, on: true }] } };
    }
  },
  {
    id: 'kalkan', grup: 'sen', ico: 'muska', ad: txt('motor.machines.13.ad'), ne: txt('motor.machines.13.ne'), islev: ['combat.guardUp', 'charms.joinCharms', 'ulti.stepUlti'],
    ayar: [anahtar('muska', txt('motor.machines.13.ayar.0')), cubuk('kestigi', txt('motor.machines.13.ayar.1'), 0, 6), anahtar('siginak', txt('motor.machines.13.ayar.2')), level('zirh')], bas: s => ({ muska: true, kestigi: 3, siginak: false, ...fromSave(s, 'zirh') }),
    hesap(v) {
      const kit = gearOf(v), { hp } = kit, zincir = [ilk(txt('motor.machines.hesap.zincir.0.14'), v.muska ? hp * CHARM.ward : 0), topla(txt('motor.machines.hesap.zincir.1.12'), hp * CHARM.wheel * v.kestigi), topla(txt('motor.machines.hesap.zincir.2.5'), v.siginak ? hp * ULTIS.siginak.shield : 0)], tavan = hp * HERO.shield, x = Math.min(tavan, total(zincir));
      return { zincir, tavan, birim: txt('motor.birim.kalkan'), yani: total(zincir) >= tavan ? txt('motor.machines.13.hesap.yani', { a: pct(HERO.shield) }) : txt('motor.machines.13.hesap.yani.2', { a: tr(tavan, 0) }), motor: { ad: txt('motor.machines.hesap.motor.ad.13'), beklenen: x, olculen: lab.measureGuard(kit, { ward: v.muska, cut: v.kestigi, shelter: v.siginak }), pay: 0.01 }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad.7'), kutu: [...zincir.map(k => ({ ad: k.ad, x: k.x, on: false })), { ad: txt('motor.machines.kutu.1.ad.2'), x: tavan, on: true }] } };
    }
  },
  {
    id: 'ulti', grup: 'sen', ico: 'ulti', ad: txt('motor.machines.14.ad'), ne: txt('motor.machines.14.ne'), islev: ['ulti.stepUlti', 'ulti.strike', 'ulti.powerOf', 'ulti.activeUlti'],
    ayar: [sec('hangi', txt('motor.machines.14.ayar.0'), ['firtina', 'yargi'].map(id => [id, ULTIS[id].ad])), cubuk('altin', txt('motor.machines.14.ayar.1'), 0, RANK.altin.max), cubuk('kirik', txt('motor.machines.14.ayar.2'), 0, RANK.kirik.max), level('namlu'), points('vur'), level('agiz'), level('kabza')],
    bas: s => { const hangi = s.ulti.secili === 'firtina' ? 'firtina' : 'yargi'; return { hangi, altin: s.ulti.altin[hangi], kirik: s.ulti.kirik[hangi], ...fromSave(s, 'namlu', 'p_vur', 'agiz', 'kabza') }; },
    hesap(v) {
      const kit = gearOf(v), c = ULTIS[v.hangi], turns = c.every ? Math.round(c.live / c.every) : 1, zincir = [ilk(txt('motor.machines.hesap.zincir.0.15'), kit.base.dmg), carp(txt('motor.machines.hesap.zincir.1.13'), c.dmg), carp(txt('motor.machines.hesap.zincir.2.6'), powerOf(v.altin, v.kirik)), carp(txt('motor.machines.hesap.zincir.3.4'), 1 + kit.crit * (HERO.crit.mul - 1)), carp(txt('motor.machines.hesap.zincir.4.3'), kit.tempo), carp(txt('motor.machines.hesap.zincir.5.2'), turns, 0)], m = lab.measureUlti(kit, v.hangi, powerOf(v.altin, v.kirik)), x = total(zincir);
      return { zincir, birim: txt('motor.birim.can'), yani: txt('motor.machines.14.hesap.yani', { a: turns > 1 ? txt('motor.machines.14.hesap.yani.2') : txt('motor.machines.14.hesap.yani.3'), b: sn(WINDUP) }), motor: { ad: txt('motor.machines.hesap.motor.ad.14'), beklenen: x, olculen: m.dmg, pay: 0.01 }, cizim: { tip: 'zaman', parca: [['hazir', WINDUP], ['vur', c.live], ['bos', c.end]], ad: { hazir: txt('motor.machines.cizim.ad.hazir.3'), vur: txt('motor.machines.cizim.ad.vur.3'), bos: txt('motor.machines.cizim.ad.bos.3') } } };
    }
  },
  {
    id: 'kostum', grup: 'sen', ico: 'kostum', ad: txt('motor.machines.15.ad'), ne: txt('motor.machines.15.ne'), islev: ['costumes.joinCostume', 'costumes.strike', 'costumes.costumePower', 'costumes.dressed'],
    ayar: [sec('hangi', txt('motor.machines.15.ayar.0'), Object.entries(COSTUMES).map(([id, c]) => [id, c.ad])), cubuk('basamak', txt('motor.machines.15.ayar.1'), 1, STEPS.max), level('namlu'), points('vur')],
    bas: s => ({ hangi: s.kostum.secili, basamak: s.kostum.seviye[s.kostum.secili], ...fromSave(s, 'namlu', 'p_vur') }),
    hesap(v) {
      const kit = gearOf(v), power = costumePower(v.basamak), zincir = [ilk(txt('motor.machines.hesap.zincir.0.16'), kit.base.dmg), carp(txt('motor.machines.hesap.zincir.1.14'), GUISE[v.hangi].dmg), carp(txt('motor.machines.hesap.zincir.2.7'), power)], x = total(zincir);
      return { zincir, birim: txt('motor.birim.can'), yani: txt('motor.machines.15.hesap.yani', { a: COSTUMES[v.hangi].tarz }), motor: { ad: txt('motor.machines.hesap.motor.ad.15'), beklenen: x, olculen: lab.measureGuise(kit, v.hangi, power), pay: 0.01 }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad.8'), kutu: Object.keys(COSTUMES).map(id => ({ ad: COSTUMES[id].ad, x: kit.base.dmg * GUISE[id].dmg * power, on: id === v.hangi })) } };
    }
  },
  {
    id: 'dolum', grup: 'sen', ico: 'yargi', ad: txt('motor.machines.16.ad'), ne: txt('motor.machines.16.ne'), islev: ['ulti.joinUlti', 'hooks.listen', 'hooks.hear', 'ulti.add'],
    ayar: [cubuk('vur', txt('motor.machines.16.ayar.0'), 0, 80), cubuk('don', txt('motor.machines.16.ayar.1'), 0, 20), cubuk('kusursuz', txt('motor.machines.16.ayar.2'), 0, 8), cubuk('olum', txt('motor.machines.16.ayar.3'), 0, 20)], bas: () => ({ vur: 20, don: 4, kusursuz: 2, olum: 5 }),
    hesap(v) {
      const zincir = [ilk(txt('motor.machines.hesap.zincir.0.17'), v.vur * CHARGE.hit.vur, 3), topla(txt('motor.machines.hesap.zincir.1.15'), v.don * CHARGE.hit.don, 3), topla(txt('motor.machines.hesap.zincir.2.8'), v.kusursuz * CHARGE.kusursuz, 3), topla(txt('motor.machines.hesap.zincir.3.5'), v.olum * CHARGE.olum, 3)];
      return { zincir, tavan: 1, birim: '', yuzde: true, yani: txt('motor.machines.16.hesap.yani', { a: Math.ceil(1 / CHARGE.hit.vur), b: Math.ceil(1 / CHARGE.kusursuz) }), motor: { ad: txt('motor.machines.hesap.motor.ad.16'), beklenen: Math.min(1, total(zincir)), olculen: lab.measureCharge(v), pay: 0.001, yuzde: true }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad.9'), kutu: zincir.map(k => ({ ad: k.ad, x: k.x * 100, on: k.x === Math.max(...zincir.map(q => q.x)) })) } };
    }
  },

  /* ==================== RAKİP ==================== */
  {
    id: 'yara', grup: 'rakip', ico: 'uyari', ad: txt('motor.machines.17.ad'), ne: txt('motor.machines.17.ne'), islev: ['combat.strikeHero', 'combat.soften', 'tuning.axesAt', 'road.growthAt'],
    ayar: [attacks, bolum(), level('zirh'), stamp('dovme', 'zirh'), cubuk('kalkan', txt('motor.machines.17.ayar.4'), 0, 40, n => `${n}`)], bas: s => ({ saldiri: 0, dovme: false, kalkan: 0, ...fromSave(s, 'zirh', 'bolum') }),
    hesap(v) {
      const kit = gearOf(v), { move } = attackOf(v.saldiri), pressure = pressureAt(v.bolum), growth = growthAt(v.bolum), raw = move.dmg * axesAt(pressure).dmg * growth.dmg, limit = kit.hp * STAMPS.heavyFrom, soft = v.dovme && raw > limit ? limit + (raw - limit) * STAMPS.heavy : raw, held = Math.min(v.kalkan, kit.hp * HERO.shield, soft);
      const zincir = [ilk(txt('motor.machines.hesap.zincir.0.18'), move.dmg), carp(txt('motor.machines.hesap.zincir.1.16'), axesAt(pressure).dmg), carp(txt('motor.machines.hesap.zincir.2.9'), growth.dmg), carp(stampName('dovme'), soft / raw), cikar(txt('motor.machines.hesap.zincir.4.4'), held)], x = total(zincir), m = lab.measureWound(kit, { dmg: move.dmg, pressure, growth, shield: held });
      return { zincir, birim: txt('motor.birim.can'), yani: x > 0 ? txt('motor.machines.17.hesap.yani', { a: kit.hp, b: Math.ceil(kit.hp / x) }) : txt('motor.machines.17.hesap.yani.2'), motor: { ad: txt('motor.machines.hesap.motor.ad.17'), beklenen: x, olculen: m.life, pay: 0.51, not: txt('motor.machines.hesap.motor.not.2') }, cizim: { tip: 'can', tam: kit.hp, kalkan: held, giden: x } };
    }
  },
  {
    id: 'uyari', grup: 'rakip', ico: 'hedef', ad: txt('motor.machines.18.ad'), ne: txt('motor.machines.18.ne'), islev: ['enemies.stepEnemy', 'tuning.axesAt'],
    ayar: [attacks, bolum()], bas: s => ({ saldiri: 0, ...fromSave(s, 'bolum') }),
    hesap(v) {
      const { role, move } = attackOf(v.saldiri), p = pressureAt(v.bolum), a = axesAt(p), zincir = [ilk(txt('motor.machines.hesap.zincir.0.19'), move.lock), carp(txt('motor.machines.hesap.zincir.1.17'), a.lock)], x = total(zincir), m = lab.measureAttack(role, move, p), walk = HERO.speed * x;
      return { zincir, birim: txt('motor.birim.sn'), yani: txt('motor.machines.18.hesap.yani', { a: tr(walk, 0), b: HERO.r * 2 }), motor: { ad: txt('motor.machines.hesap.motor.ad.18'), beklenen: x, olculen: m.lock, pay: 0.035 }, cizim: { tip: 'zaman', parca: [['izle', move.track * a.track], ['kilit', x], ['vur', move.strike || 0.02], ['acik', move.recover]], ad: { izle: txt('motor.machines.cizim.ad.izle'), kilit: txt('motor.machines.cizim.ad.kilit'), vur: txt('motor.machines.cizim.ad.vur.4'), acik: txt('motor.machines.cizim.ad.acik') } } };
    }
  },
  {
    id: 'alan', grup: 'rakip', ico: 'tam', ad: txt('motor.machines.19.ad'), ne: txt('motor.machines.19.ne'), islev: ['geometry.touches', 'geometry.lineDistance', 'combat.strikeHero', 'enemies.aimLane', 'enemies.layLane'],
    ayar: [attacks, cubuk('ileri', txt('motor.machines.19.ayar.1'), -40, 300, String, 2), cubuk('yan', txt('motor.machines.19.ayar.2'), -160, 160, String, 2)], bas: () => ({ saldiri: 0, ileri: 120, yan: 30 }),
    hesap(v) {
      const { role, move } = attackOf(v.saldiri), shape = shapeOf(role, move), body = HERO.r * HERO.hitbox, hit = touches(shape, v.ileri, v.yan, body), skin = touches(shape, v.ileri, v.yan, HERO.r), d = clear(shape, v.ileri, v.yan);
      return { zincir: [ilk(txt('motor.machines.hesap.zincir.0.20'), d, 1), cikar(txt('motor.machines.hesap.zincir.1.18'), body, 1)], birim: txt('motor.birim.birim'), cevap: [hit ? txt('motor.machines.hesap.cevap.0.4') : txt('motor.machines.hesap.cevap.0.5')], yani: hit ? txt('motor.machines.19.hesap.yani') : skin ? txt('motor.machines.19.hesap.yani.2') : txt('motor.machines.19.hesap.yani.3'), motor: { ad: hit ? txt('motor.machines.hesap.motor.ad.19') : txt('motor.machines.hesap.motor.ad.20'), beklenen: d - body <= 0 ? 1 : 0, olculen: hit ? 1 : 0, pay: 0, yazi: true }, cizim: { tip: 'alan', shape, x: v.ileri, y: v.yan, r: HERO.r, body, hit, rakip: ROLES[role].r } };
    }
  },
  {
    id: 'onu', grup: 'rakip', ico: 'yon', ad: txt('motor.machines.20.ad'), ne: txt('motor.machines.20.ne'), islev: ['enemies.aimLane', 'enemies.foresee', 'enemies.predictOf', 'geometry.ahead', 'tuning.axesAt'],
    ayar: [sec('rol', txt('motor.machines.20.ayar.0'), [['hamleci', txt('motor.machines.0.0.1.2')], ['okcu', txt('motor.machines.0.1.1.2')]]), bolum(), cubuk('uzak', txt('motor.machines.20.ayar.2'), 100, FAIR)], bas: s => ({ rol: 'okcu', uzak: 200, ...fromSave(s, 'bolum') }),
    hesap(v) {
      const p = pressureAt(v.bolum), ax = axesAt(p), a = ROLES[v.rol].attack, slow = v.rol === 'okcu' ? 1 / a.speed : a.strike / a.len, near = a.lock * ax.lock + slow * v.uzak, fly = slow * Math.hypot(v.uzak, HERO.speed * near), zincir = [ilk(txt('motor.machines.hesap.zincir.0.21'), a.lock * ax.lock), topla(v.rol === 'okcu' ? txt('motor.machines.hesap.zincir.1.19') : txt('motor.machines.hesap.zincir.1.20'), fly), carp(txt('motor.machines.hesap.zincir.2.10'), HERO.speed, 0)], x = total(zincir);
      return { zincir, birim: txt('motor.birim.birim'), yani: txt('motor.machines.20.hesap.yani', { a: pct(ax.predict) }), motor: { ad: txt('motor.machines.hesap.motor.ad.21'), beklenen: Math.atan2(x, v.uzak) * 180 / Math.PI, olculen: lab.measureLead(v.rol, v.uzak, p, true) * 180 / Math.PI, pay: 0.6, birim: '°' }, cizim: { tip: 'nisan', uzak: v.uzak, on: x, ihtimal: ax.predict } };
    }
  },
  {
    id: 'itme', grup: 'rakip', ico: 'geri', ad: txt('motor.machines.21.ad'), ne: txt('motor.machines.21.ne'), islev: ['combat.hitEnemy', 'enemies.slide', 'combat.crash'],
    ayar: [sec('ile', txt('motor.machines.21.ayar.0'), [[0, txt('motor.machines.0.0.1.3')], [2, txt('motor.machines.0.1.1.3')], ['don', txt('motor.machines.0.2.1.2')], ['savurma', txt('motor.machines.0.3.1.2')]]), roles, agirlik], bas: s => ({ ile: 2, rol: 'hamleci', ...fromSave(s, 'agirlik') }),
    hesap(v) {
      const spin = v.ile === 'don' || v.ile === 'savurma', base = spin ? HERO.spin.push : HERO.swing[v.ile].push, slow = TICK / (1 - Math.exp(-7 * TICK));
      const zincir = [ilk(txt('motor.machines.hesap.zincir.0.22'), base, 0), carp(WEIGHTS[v.agirlik].ad, spin ? 1 : WEIGHTS[v.agirlik].push), carp(ruleName('savurma'), v.ile === 'savurma' ? RULES.fling.push : 1), bol(txt('motor.machines.hesap.zincir.3.6'), ROLES[v.rol].mass, 1), carp(txt('motor.machines.hesap.zincir.4.5'), slow, 3)], x = total(zincir), push = zincir.slice(0, 3).reduce((a, s) => OPS[s.op](a, s.x), 0);
      return { zincir, birim: txt('motor.birim.birim'), yani: v.ile === 'savurma' && ROLES[v.rol].mass < 5 ? txt('motor.machines.21.hesap.yani', { a: kat(RULES.fling.dmg) }) : txt('motor.machines.21.hesap.yani.2', { a: tr(x / (ROLES[v.rol].r * 2), 1) }), motor: { ad: txt('motor.machines.hesap.motor.ad.22'), beklenen: x, olculen: lab.measurePush(v.rol, push), pay: 0.6 }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad.10'), kutu: ROLE_LIST.map(([id, ad]) => ({ ad, x: push / ROLES[id].mass * slow, on: id === v.rol })) } };
    }
  },
  {
    id: 'dost', grup: 'rakip', ico: 'kafa', ad: txt('motor.machines.22.ad'), ne: txt('motor.machines.22.ne'), islev: ['combat.hitFriend', 'enemies.hurtFriends', 'enemies.stepArrows', 'enemies.clearShot'],
    ayar: [attacks, roles], bas: () => ({ saldiri: 2, rol: 'okcu' }),
    hesap(v) {
      const { move } = attackOf(v.saldiri), cfg = ROLES[v.rol], zincir = [ilk(txt('motor.machines.hesap.zincir.0.23'), move.dmg), carp(txt('motor.machines.hesap.zincir.1.21'), move.kind === 'halka' ? 0 : FRIENDLY.dmg)], x = total(zincir), m = lab.measureFriend(v.rol, move.dmg);
      return { zincir, birim: txt('motor.birim.can'), yani: move.kind === 'halka' ? txt('motor.machines.22.hesap.yani') : txt('motor.machines.22.hesap.yani.2', { a: pct(x / cfg.hp), b: FRIENDLY.poise, c: sn(WALL_STUN) }), motor: { ad: txt('motor.machines.hesap.motor.ad.23'), beklenen: x, olculen: move.kind === 'halka' ? 0 : m.dmg, pay: 0.01 }, cizim: { tip: 'can', tam: cfg.hp, kalkan: 0, giden: x } };
    }
  },
  {
    id: 'tuzak', grup: 'rakip', ico: 'dag', ad: txt('motor.machines.23.ad'), ne: txt('motor.machines.23.ne'), islev: ['traps.stepTraps', 'traps.burn', 'traps.createTraps', 'ground.areaOf', 'road.growthAt'],
    ayar: [sec('tuzak', txt('motor.machines.23.ayar.0'), Object.entries(TRAPS).filter(([, c]) => !c.slow).map(([id, c]) => [id, c.ad])), sec('kim', txt('motor.machines.23.ayar.1'), [['sen', txt('motor.machines.1.0.1')], ...ROLE_LIST]), bolum()], bas: s => ({ tuzak: 'diken', kim: 'hamleci', ...fromSave(s, 'bolum') }),
    hesap(v) {
      const c = TRAPS[v.tuzak], you = v.kim === 'sen', g = growthAt(v.bolum), zincir = you ? [ilk(txt('motor.machines.hesap.zincir.0.24'), c.dmg), carp(txt('motor.machines.hesap.zincir.1.22'), axesAt(pressureAt(v.bolum)).dmg), carp(txt('motor.machines.hesap.zincir.2.11'), g.dmg)] : [ilk(txt('motor.machines.hesap.zincir.0.25'), c.foe), carp(txt('motor.machines.hesap.zincir.1.23'), g.hp)], x = total(zincir), hp = you ? HERO.hp : ROLES[v.kim].hp * g.hp;
      return { zincir, birim: txt('motor.birim.can'), yani: txt('motor.machines.23.hesap.yani', { a: you ? txt('motor.machines.23.hesap.yani.2') : txt('motor.machines.23.hesap.yani.3'), b: pct(x / hp), c: sn(c.warn), d: c.plate ? txt('motor.machines.23.hesap.yani.4') : '' }), motor: { ad: txt('motor.machines.hesap.motor.ad.24'), beklenen: x, olculen: lab.measureTrap(v.tuzak, v.kim, v.bolum).dmg, pay: 0.01 }, cizim: { tip: 'zaman', parca: [['izle', c.rest], ['kilit', c.warn], ['vur', c.live]], ad: { izle: txt('motor.machines.cizim.ad.izle.2'), kilit: txt('motor.machines.cizim.ad.kilit.2'), vur: txt('motor.machines.cizim.ad.vur.5') } } };
    }
  },
  {
    id: 'boss', grup: 'rakip', ico: 'kafa', ad: txt('motor.machines.24.ad'), ne: txt('motor.machines.24.ne'), islev: ['enemies.movesFor', 'battle.watchBoss', 'road.helpersAt', 'enemies.backToRoam'],
    ayar: [cubuk('perde', txt('motor.machines.24.ayar.0'), 1, OPEN / ACT), cubuk('kalan', txt('motor.machines.24.ayar.1'), 5, 100, n => percent(n), 5), sec('kahraman', txt('motor.machines.24.ayar.2'), Object.entries(HEROES).map(([id, h]) => [id, h.ad]))], bas: s => ({ perde: lastAct(s.enBolum), kalan: 100, kahraman: s.hikaye.seciliKarakter || 'alaz' }),
    hesap(v) {
      const chief = chiefAt(v.perde * ACT), cfg = chief.sevgili ? loverOf(chief, v.kahraman) : chief, pilot = v.perde <= PILOT / ACT && !cfg.buyuk, share = v.kalan / 100, rage = !!cfg.rage && share <= cfg.rage.at, helpers = cfg.sevgili ? [] : helpersAt(v.perde), called = helpers.filter(h => share <= h.at).length, a = axesAt(pressureAt(v.perde * ACT)), m = lab.measureBoss(v.perde, share, kitOf(undefined, FIGHTER_KITS[v.kahraman]));
      return { zincir: [ilk(txt('motor.machines.hesap.zincir.0.26', { a: MOVE_NAMES[Object.keys(cfg.moves)[0]] }), Object.values(cfg.moves)[0].rest), carp(txt('motor.machines.hesap.zincir.1.24'), a.rest), carp(txt('motor.machines.hesap.zincir.2.12'), rage ? cfg.rage.rest : 1)], birim: txt('motor.birim.sn'), yani: `${cfg.ad}. ` + (cfg.sevgili ? txt('motor.machines.24.hesap.yani', { a: HEROES[cfg.kahraman].ad, b: pct(cfg.esik), c: cfg.tacli ? txt('motor.machines.24.hesap.yani.2') : txt('motor.machines.24.hesap.yani.3') }) : rage ? txt('motor.machines.24.hesap.yani.4', { a: kat(cfg.rage.speed), b: pct(cfg.rage.combo) }) : txt('motor.machines.24.hesap.yani.5', { a: pct(cfg.rage.at) })), motor: { ad: txt('motor.machines.hesap.motor.ad.25'), beklenen: called, olculen: m.calls, pay: 0 }, cizim: { tip: 'boss', can: share, isaret: [...helpers.map(h => ({ at: h.at, roller: h.list })), ...(cfg.rage ? [{ at: cfg.rage.at, ofke: true }] : [])], hamle: pilot ? Object.entries(ROLES.bekci.moves).map(([k, m]) => ({ ad: MOVE_NAMES[k], on: !!cfg.moves[k], from: m.from })) : Object.keys(cfg.moves).map(k => ({ ad: MOVE_NAMES[k], on: true })) } };
    }
  },

  /* ==================== YOL ==================== */
  {
    id: 'baski', grup: 'yol', ico: 'uyari', ad: txt('motor.machines.25.ad'), ne: txt('motor.machines.25.ne'), islev: ['road.pressureAt', 'road.climb', 'road.sharesAt', 'road.roomOf', 'geometry.clamp', 'tuning.mix'],
    ayar: [bolum()], bas: s => fromSave(s, 'bolum'),
    hesap(v) {
      const c = CURVES.pressure, zincir = [...rise(c, v.bolum), topla(txt('motor.machines.hesap.zincir.1.25'), c.act * (roomOf(v.bolum) - 1) / (ACT - 1), 3)];
      return { zincir, birim: '', yuzde: true, yani: txt('motor.machines.25.hesap.yani', { a: WHERE(v.bolum) }), motor: { ad: txt('motor.machines.hesap.motor.ad.26'), beklenen: total(zincir), olculen: roomPlan(v.bolum).pressure, pay: 1e-9, yuzde: true }, cizim: { tip: 'egri', ad: txt('motor.machines.hesap.cizim.ad.11'), x: curve(OPEN, String), seri: [{ ad: txt('motor.machines.seri.0.ad.2'), renk: 'rakip', y: curve(OPEN, pressureAt) }], simdi: v.bolum - 1, uc: ['1', String(OPEN)], yuzde: true } };
    }
  },
  {
    id: 'guc', grup: 'yol', ico: 'zirh', ad: txt('motor.machines.26.ad'), ne: txt('motor.machines.26.ne'), islev: ['road.growthAt', 'enemies.createEnemy'],
    ayar: [sec('ne', txt('motor.machines.26.ayar.0'), [['hp', txt('motor.machines.0.0.1.4')], ['poise', txt('motor.machines.0.1.1.4')], ['dmg', txt('motor.machines.0.2.1.3')]]), bolum()], bas: s => ({ ne: 'hp', ...fromSave(s, 'bolum') }),
    hesap(v) {
      const zincir = rise(CURVES.growth[v.ne], v.bolum), w = createBattle(); w.growth = growthAt(v.bolum); const e = createEnemy(w, 'hamleci', 0, 0);
      return { zincir, birim: txt('motor.birim.kat'), yani: txt('motor.machines.26.hesap.yani', { a: WHERE(v.bolum) }), motor: { ad: v.ne === 'dmg' ? txt('motor.machines.hesap.motor.ad.27') : txt('motor.machines.hesap.motor.ad.28'), beklenen: total(zincir), olculen: v.ne === 'hp' ? e.hpMax / ROLES.hamleci.hp : v.ne === 'poise' ? e.poiseMax / ROLES.hamleci.poise : lab.measureWound(kitOf(), { dmg: 10, pressure: 0, growth: w.growth }).life / 10 / axesAt(0).dmg, pay: 1e-6 }, cizim: { tip: 'egri', ad: txt('motor.machines.hesap.cizim.ad.12'), x: curve(OPEN, String), seri: [['hp', txt('motor.machines.seri.0.1'), 'rakip'], ['poise', txt('motor.machines.seri.1.1'), 'sen'], ['dmg', txt('motor.machines.seri.2.1'), 'altin']].map(([k, ad, renk]) => ({ ad, renk, y: curve(OPEN, n => growthAt(n)[k]), on: k === v.ne })), simdi: v.bolum - 1, uc: ['1', String(OPEN)] } };
    }
  },
  {
    id: 'oda', grup: 'yol', ico: 'yol', ad: txt('motor.machines.27.ad'), ne: txt('motor.machines.27.ne'), islev: ['road.budgetAt', 'road.fill', 'road.oathlessAt', 'road.wavesAt', 'road.roomPlan', 'geometry.createRandom'],
    ayar: [bolum()], bas: s => fromSave(s, 'bolum'),
    hesap(v) {
      const c = CURVES.budget, n = v.bolum, plan = roomPlan(n), list = plan.waves.flat(), cost = list.reduce((t, r) => t + ROLES[r].cost, 0), byHand = n < ACT || isBoss(n), zincir = [...rise(c, n), topla(txt('motor.machines.hesap.zincir.1.26'), c.act * (roomOf(n) - 1))], x = total(zincir);
      return { zincir, birim: txt('motor.birim.puan'), cevap: [String(list.length), 'rakip'], yani: isBoss(n) ? txt('motor.machines.27.hesap.yani', { a: plan.chief.ad }) : n < ACT ? txt('motor.machines.27.hesap.yani.2') : txt('motor.machines.27.hesap.yani.3'), motor: { ad: txt('motor.machines.hesap.motor.ad.29'), beklenen: byHand ? cost : x, olculen: cost, pay: 1.25, not: txt('motor.machines.hesap.motor.not.3') }, cizim: { tip: 'dalga', dalga: plan.waves, bedel: Object.fromEntries(Object.entries(ROLES).map(([k, r]) => [k, r.cost])) } };
    }
  },

  {
    id: 'huy', grup: 'rakip', ico: 'hedef', ad: txt('motor.machines.28.ad'), ne: txt('motor.machines.28.ne'), islev: ['traits.paceOf', 'traits.wearTrait', 'enemies.drum', 'enemies.roam'],
    ayar: [sec('rol', txt('motor.machines.28.ayar.0'), ROLE_LIST.filter(([id]) => !ROLES[id].boss)), sec('nitelik', txt('motor.machines.28.ayar.1'), [['', txt('motor.machines.1.0.1.2')], ...Object.entries(TRAITS).map(([id, t]) => [id, t.ad])]), anahtar('uyandi', txt('motor.machines.28.ayar.2')), anahtar('davul', txt('motor.machines.28.ayar.3')), bolum()], bas: s => ({ rol: 'hamleci', nitelik: 'cevik', uyandi: false, davul: true, ...fromSave(s, 'bolum') }),
    hesap(v) {
      const paceBy = id => { const t = TRAITS[id]; return t && (v.uyandi || !t.at && !t.time) ? t.speed || 1 : 1; }, drum = v.davul && !ROLES[v.rol].beat ? ROLES.davulcu.beat.speed : 1, base = ROLES[v.rol].speed * axesAt(pressureAt(v.bolum)).speed, zincir = [ilk(txt('motor.machines.hesap.zincir.0.27'), ROLES[v.rol].speed, 0), carp(txt('motor.machines.hesap.zincir.1.27'), axesAt(pressureAt(v.bolum)).speed), carp(TRAITS[v.nitelik]?.ad || txt('motor.machines.hesap.zincir.2.13'), paceBy(v.nitelik)), carp(txt('motor.machines.hesap.zincir.3.7'), drum)], tavan = base * MARKS.most, x = Math.min(tavan, total(zincir));
      return { zincir, tavan, birim: txt('motor.birim.birim-sn'), yani: txt('motor.machines.28.hesap.yani', { a: HERO.speed, b: kat(MARKS.most) }), motor: { ad: txt('motor.machines.hesap.motor.ad.30'), beklenen: x, olculen: lab.measureStride(v.rol, { trait: v.nitelik, awake: v.uyandi, drum: v.davul, n: v.bolum }), pay: 0.6 }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad.13'), kutu: Object.entries(TRAITS).map(([id, t]) => ({ ad: t.ad, x: Math.min(tavan, base * paceBy(id) * drum), on: id === v.nitelik })) } };
    }
  },

  /* ==================== AYNA ==================== */
  {
    id: 'duello', grup: 'rakip', ico: 'ayna', ad: txt('motor.machines.29.ad'), ne: txt('motor.machines.29.ne'), islev: ['duel.mirrorGrowth', 'duel.mightOf', 'duel.cutRate', 'duel.duelPlan', 'duel.tierOf'],
    ayar: [tier, level('namlu'), level('kabza'), points('vur'), agirlik], bas: s => ({ kademe: Math.min(LADDER.length, s.ayna.gecti + 1), ...fromSave(s, 'namlu', 'kabza', 'p_vur', 'agirlik') }),
    hesap(v) {
      const kit = gearOf(v), i = v.kademe - 1, might = mightOf(kit).dmg, zincir = [ilk(txt('motor.machines.hesap.zincir.0.28'), ROLES.ayna.hp, 0), carp(LADDER[i].ad, LADDER[i].can), carp(txt('motor.machines.hesap.zincir.2.14'), might ** DUEL.bend)], x = total(zincir), bare = ROLES.ayna.hp * LADDER[i].can;
      return { zincir, birim: txt('motor.birim.can'), yani: might > 1.01 ? txt('motor.machines.29.hesap.yani', { a: tr(might), b: tr(x / bare) }) : txt('motor.machines.29.hesap.yani.2'), motor: { ad: txt('motor.machines.hesap.motor.ad.31'), beklenen: x, olculen: lab.measureMirror(kit, i).hp, pay: 0.01 }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad.14'), kutu: LADDER.map((t, k) => ({ ad: t.ad, x: x / LADDER[i].can * t.can, on: k === i })).filter((_, k) => (i < 6 ? k < 6 : [0, 5, i, LADDER.length - 1].includes(k))) } };
    }
  },
  {
    id: 'goz', grup: 'rakip', ico: 'hedef', ad: txt('motor.machines.30.ad'), ne: txt('motor.machines.30.ne'), islev: ['mirror.look', 'mirror.read', 'mirror.threat', 'mirror.react', 'mirror.mindOf'],
    ayar: [tier, sec('hamle', txt('motor.machines.30.ayar.1'), [['don', txt('motor.machines.1.0.1.3')], ['ulti', txt('motor.machines.1.1.1')]])], bas: s => ({ kademe: Math.min(LADDER.length, s.ayna.gecti + 1), hamle: 'ulti' }),
    hesap(v) {
      const b = mindAt(v.kademe - 1), don = v.hamle === 'don', all = don ? HERO.spin.windup + HERO.spin.active : WINDUP, zincir = [ilk(don ? txt('motor.machines.hesap.zincir.0.29') : txt('motor.machines.hesap.zincir.0.30'), all), cikar(txt('motor.machines.hesap.zincir.1.28'), b.see)], x = total(zincir);
      return { zincir, birim: txt('motor.birim.sn'), yani: txt('motor.machines.30.hesap.yani', { a: pct(b.react), b: b.dodge, c: sn(b.refill) }), motor: { ad: txt('motor.machines.hesap.motor.ad.32'), beklenen: x, olculen: all - lab.measureSight(v.kademe - 1, v.hamle), pay: 0.035 }, cizim: { tip: 'zaman', parca: x > 0 ? [['izle', b.see], ['acik', x]] : [['izle', all]], ad: { izle: txt('motor.machines.cizim.ad.izle.3'), acik: txt('motor.machines.cizim.ad.acik.2') } } };
    }
  },

  /* ==================== KAZANÇ ==================== */
  {
    id: 'altin', grup: 'kazanc', ico: 'altin', ad: txt('motor.machines.31.ad'), ne: txt('motor.machines.31.ne'), islev: ['road.actGold', 'road.goldAt', 'road.share', 'unlock.earn', 'road.actOf', 'road.isBoss'],
    ayar: [bolum(), anahtar('tekrar', txt('motor.machines.31.ayar.1'))], bas: s => ({ tekrar: false, ...fromSave(s, 'bolum') }),
    hesap(v) {
      const c = CURVES.gold, act = actOf(v.bolum), boss = isBoss(v.bolum), zincir = [ilk(txt('motor.machines.hesap.zincir.0.31'), c.base, 0), topla(txt('motor.machines.hesap.zincir.1.29', { act }), c.act * act, 0), carp(boss ? txt('motor.machines.hesap.zincir.2.15') : txt('motor.machines.hesap.zincir.2.16'), boss ? c.boss : c.room), carp(txt('motor.machines.hesap.zincir.3.8'), v.tekrar ? c.again : 1)], x = goldAt(v.bolum, v.tekrar);
      return { zincir, birim: txt('motor.machines.31.hesap.birim'), yuvarla: true, yani: txt('motor.machines.31.hesap.yani', { a: tr(actGold(act), 0), b: pct(c.boss) }), motor: { ad: txt('motor.machines.hesap.motor.ad.33'), beklenen: x, olculen: roomPlan(v.bolum, v.tekrar ? OPEN : 0).coins.flat().reduce((a, b) => a + b, 0), pay: 0 }, cizim: { tip: 'egri', ad: txt('motor.machines.hesap.cizim.ad.15'), x: curve(OPEN, String), seri: [{ ad: txt('motor.machines.seri.0.ad.3'), renk: 'altin', y: curve(OPEN, n => goldAt(n, v.tekrar)) }], simdi: v.bolum - 1, uc: ['1', String(OPEN)] } };
    }
  },
  {
    id: 'bedel', grup: 'kazanc', ico: 'ors', ad: txt('motor.machines.32.ad'), ne: txt('motor.machines.32.ne'), islev: ['forge.priceOf', 'forge.upgrade', 'forge.blocked', 'forge.spentOn', 'forge.takeApart'],
    ayar: [cubuk('seviye', txt('motor.machines.32.ayar.0'), 0, MAX_LEVEL - 1, n => txt('motor.machines.32.ayar.0.2', { n }))], bas: s => ({ seviye: Math.min(MAX_LEVEL - 1, s.demirci.seviye.namlu) }),
    hesap(v) {
      const late = v.seviye >= CORE, deep = v.seviye >= DEEP, { base, step } = deep ? PRICE.deep : late ? PRICE.late : PRICE, from = deep ? DEEP : late ? CORE : 0, k = v.seviye - from, zincir = [ilk(late ? txt('motor.machines.hesap.zincir.0.32', { from }) : txt('motor.machines.hesap.zincir.0.33'), base, 0), topla(txt('motor.machines.hesap.zincir.1.30', { k }), step * k, 0)], s = freshSave(); s.enBolum = OPEN; s.altin = 1e5; s.kirik = 99; s.demirci.seviye.namlu = v.seviye; upgrade(s, 'namlu');
      const all = curve(MAX_LEVEL, n => priceOf(n - 1)), sum = all.reduce((a, b) => a + b, 0);
      return { zincir, birim: txt('motor.machines.32.hesap.birim'), yani: txt('motor.machines.32.hesap.yani', { a: tr(sum, 0), b: shardPrice(v.seviye) ? txt('motor.machines.32.hesap.yani.2', { a: shardPrice(v.seviye) }) : '' }), motor: { ad: txt('motor.machines.hesap.motor.ad.34'), beklenen: total(zincir), olculen: 1e5 - s.altin, pay: 0 }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad.16'), dar: true, kutu: all.map((x, i) => ({ ad: String(i + 1), x, on: i === v.seviye })) } };
    }
  },
  {
    id: 'sinir', grup: 'kazanc', ico: 'kilit', ad: txt('motor.machines.33.ad'), ne: txt('motor.machines.33.ne'), islev: ['forge.capOf', 'forge.opensAt', 'road.lastAct', 'mastery.pointsOf', 'save.clearRoom'],
    ayar: [cubuk('bolum', txt('motor.machines.33.ayar.0'), 0, OPEN)], bas: s => ({ bolum: s.enBolum }),
    hesap(v) {
      const act = lastAct(v.bolum), cap = capOf(v.bolum), points = pointsOf(v.bolum), s = freshSave(); for (let n = 1; n <= v.bolum; n++) clearRoom(s, n, 1);
      const at = (f, n) => f(n - 1);
      return { zincir: act <= PILOT / ACT ? [ilk(txt('motor.machines.hesap.zincir.0.34'), act, 0), carp(txt('motor.machines.hesap.zincir.1.31'), 2, 0), topla(txt('motor.machines.hesap.zincir.2.17'), 1, 0)] : [ilk(txt('motor.machines.hesap.zincir.0.35'), CORE, 0), topla(txt('motor.machines.hesap.zincir.1.32'), act - PILOT / ACT, 0)], tavan: act <= PILOT / ACT ? CORE : MAX_LEVEL, birim: txt('motor.birim.seviye'), yani: txt('motor.machines.33.hesap.yani', { points, b: cap < MAX_LEVEL ? txt('motor.machines.33.hesap.yani.2', { a: opensAt(cap + 1) }) : txt('motor.machines.33.hesap.yani.3') }), motor: { ad: txt('motor.machines.hesap.motor.ad.35'), beklenen: cap, olculen: capOf(s.enBolum), pay: 0 }, cizim: { tip: 'egri', basamak: true, ad: txt('motor.machines.hesap.cizim.ad.17'), x: curve(OPEN + 1, n => String(n - 1)), seri: [{ ad: txt('motor.machines.seri.0.ad.4'), renk: 'altin', y: curve(OPEN + 1, n => at(capOf, n)), on: true }, { ad: txt('motor.machines.seri.1.ad'), renk: 'sen', y: curve(OPEN + 1, n => at(pointsOf, n)), on: true }], simdi: v.bolum, uc: ['0', String(OPEN)] } };
    }
  },
  {
    id: 'gorev', grup: 'kazanc', ico: 'gorev', ad: txt('motor.machines.34.ad'), ne: txt('motor.machines.34.ne'), islev: ['daily.taskGold', 'daily.bonusGold', 'daily.readyGold', 'daily.collectDaily'],
    ayar: [cubuk('perde', txt('motor.machines.34.ayar.0'), 1, ACTS), cubuk('biten', txt('motor.machines.34.ayar.1'), 0, 3)], bas: s => ({ perde: lastAct(s.enBolum), biten: 3 }),
    hesap(v) {
      const at = n => ({ enBolum: (n - 1) * ACT }), one = taskGold(at(v.perde)), zincir = [ilk(txt('motor.machines.hesap.zincir.0.36'), one, 0), carp(txt('motor.machines.hesap.zincir.1.33'), v.biten, 0), topla(txt('motor.machines.hesap.zincir.2.18'), v.biten === 3 ? bonusGold(at(v.perde)) : 0, 0)];
      return { zincir, birim: txt('motor.machines.34.hesap.birim'), yani: txt('motor.machines.34.hesap.yani', { a: pct(PRIZE.each), b: pct(PRIZE.all) }), motor: { ad: txt('motor.machines.hesap.motor.ad.36'), beklenen: total(zincir), olculen: lab.measureDaily(v.perde, v.biten), pay: 0 }, cizim: { tip: 'egri', ad: txt('motor.machines.hesap.cizim.ad.18'), x: curve(ACTS, n => String(n)), seri: [{ ad: txt('motor.machines.seri.0.ad.5'), renk: 'altin', y: curve(ACTS, n => taskGold(at(n)) * v.biten + (v.biten === 3 ? bonusGold(at(n)) : 0)) }], simdi: v.perde - 1, uc: ['1', String(ACTS)] } };
    }
  },
  {
    id: 'kirik', grup: 'kazanc', ico: 'kirik', ad: txt('motor.machines.35.ad'), ne: txt('motor.machines.35.ne'), islev: ['duel.shardsFor', 'duel.winDuel', 'duel.rollDuel', 'duel.dailyCap', 'day.turnDay'],
    ayar: [cubuk('kademe', txt('motor.machines.35.ayar.0'), 0, LADDER.length, n => (n ? LADDER[n - 1].ad : txt('motor.machines.35.ayar.0.2'))), cubuk('gun', txt('motor.machines.35.ayar.1'), 0, 30), anahtar('kitap', txt('motor.machines.35.ayar.2'))], bas: s => ({ kademe: Math.max(1, s.ayna.gecti), gun: 7, kitap: s.hikaye.kitap === 2 }),
    hesap(v) {
      const all = LADDER.slice(0, v.kademe).reduce((a, t) => a + t.odul, 0), most = v.kitap ? DUEL.dailyLate : DUEL.daily, daily = Math.min(most, all), zincir = [ilk(txt('motor.machines.hesap.zincir.0.37'), all * DUEL.first, 0), topla(txt('motor.machines.hesap.zincir.1.34', { a: v.gun, daily }), daily * v.gun, 0)];
      return { zincir, birim: txt('motor.machines.35.hesap.birim'), yani: txt('motor.machines.35.hesap.yani', { most, b: v.kitap ? '' : txt('motor.machines.35.hesap.yani.2', { a: DUEL.dailyLate }) }), motor: { ad: txt('motor.machines.hesap.motor.ad.37'), beklenen: total(zincir), olculen: lab.measureShards(v.kademe, v.gun, v.kitap), pay: 0 }, cizim: { tip: 'egri', ad: txt('motor.machines.hesap.cizim.ad.19'), x: curve(31, n => String(n - 1)), seri: [{ ad: txt('motor.machines.seri.0.ad.6'), renk: 'altin', y: curve(31, n => all * DUEL.first + daily * (n - 1)) }], simdi: v.gun, uc: ['0', '30'] } };
    }
  },
  {
    id: 'ocak', grup: 'kazanc', ico: 'oz', ad: txt('motor.machines.36.ad'), ne: txt('motor.machines.36.ne'), islev: ['embers.shardsOf', 'embers.forgeEmber', 'embers.emberBlocked', 'embers.shardsLeft'],
    ayar: [cubuk('bolum', txt('motor.machines.36.ayar.0'), GATE, OPEN, String, ACT)], bas: s => ({ bolum: Math.max(550, Math.floor(s.enBolum / ACT) * ACT) }),
    hesap(v) {
      const acts = (v.bolum - GATE) / ACT, m = lab.measureEmber(v.bolum), zincir = [ilk(txt('motor.machines.hesap.zincir.0.38'), acts, 0), topla(txt('motor.machines.hesap.zincir.1.35'), Math.floor(acts / 5), 0), topla(txt('motor.machines.hesap.zincir.2.19', { a: EXTRA.at }), v.bolum >= EXTRA.at ? EXTRA.oz : 0, 0)], all = COST.oz.reduce((a, b) => a + b, 0) * EMBER_PARTS.length;
      return { zincir, birim: txt('motor.machines.36.hesap.birim'), yani: txt('motor.machines.36.hesap.yani', { a: CRACKS * EMBER_PARTS.length, b: m.kademe, all, d: curve(OPEN / ACT, a => a * ACT).find(n => shardsOf(n) >= all) }), motor: { ad: txt('motor.machines.hesap.motor.ad.38'), beklenen: total(zincir), olculen: m.oz, pay: 0 }, cizim: { tip: 'egri', ad: txt('motor.machines.hesap.cizim.ad.20'), x: curve(51, i => txt('motor.machines.hesap.cizim.x', { a: GATE + i * ACT })), seri: [{ ad: txt('motor.machines.seri.0.ad.7'), renk: 'altin', y: curve(51, i => shardsOf(GATE + i * ACT)) }], simdi: acts, uc: [String(GATE), String(OPEN)] } };
    }
  },
  {
    id: 'vitrin', grup: 'sen', ico: 'vitrin', ad: txt('motor.machines.37.ad'), ne: txt('motor.machines.37.ne'), islev: ['showcase.perksOf', 'showcase.perked', 'showcase.styleOf', 'gear.gearOf'],
    ayar: [piece('iz'), piece('parilti'), piece('amblem'), piece('unvan'), level('namlu')], bas: s => ({ ...s.vitrin.secili, ...fromSave(s, 'namlu') }),
    hesap(v) {
      const kit = gearOf(v), perks = (o = {}) => perksOf({ vitrin: { secili: { ...v, ...o } } }), { ham, etki } = perks(), zincir = [ilk(txt('motor.machines.hesap.zincir.0.39'), kit.swing[2].dmg), carp(txt('motor.machines.37.zincir.1'), 1 + etki.hasar / 100)], x = total(zincir);
      return { zincir, birim: txt('motor.birim.hasar'), yani: txt('motor.machines.37.hesap.yani', { a: ham.hasar, b: PERK_TOP.hasar, c: etki.hasar, d: perkWords(etki).join(', ') || '—' }), motor: { ad: txt('motor.machines.hesap.motor.ad.39'), beklenen: x, olculen: lab.measureStyle(perked(kit, etki), v), pay: 0.01 }, cizim: { tip: 'sira', ad: txt('motor.machines.hesap.cizim.ad.21'), kutu: Object.entries(SHELVES.iz.liste).map(([id, p]) => ({ ad: p.ad, x: lab.measureStyle(perked(kit, perks({ iz: id }).etki), { iz: id }), on: id === v.iz })) } };
    }
  }
]));
export const machineOf = id => MACHINES.find(m => m.id === id);

/* Saldırı alanı, sağa bakan ve (0, 0)'da duran rakipten. */
function shapeOf(role, a) {
  const r = ROLES[role].r;
  if (a.kind === 'darbe') return { kind: 'cone', x: 0, y: 0, face: 0, half: a.half, reach: a.reach };
  if (a.kind === 'atla') return { kind: 'disc', x: 160, y: 0, r: a.r };
  if (a.kind === 'halka') return { kind: 'ring', x: 0, y: 0, rad: 150, band: a.band, reach: a.reach };
  if (a.kind === 'yarik') return { kind: 'fan', x: 0, y: 0, lanes: [-1, 0, 1].map(i => ({ kind: 'lane', x: 0, y: 0, a: i * a.gap, x2: Math.cos(i * a.gap) * a.len, y2: Math.sin(i * a.gap) * a.len, half: a.half })) };
  const len = a.kind === 'ok' ? FAIR * 1.6 : a.len;
  return { kind: 'lane', x: a.kind === 'ok' ? r + 8 : 0, y: 0, a: 0, x2: len, y2: 0, half: a.half };
}
/* Noktanın alana uzaklığı: touches() hangi gövde boyunda değmeye başlıyorsa o. */
function clear(shape, x, y) { let lo = 0, hi = 600; if (touches(shape, x, y, 0)) return 0; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (touches(shape, x, y, mid)) hi = mid; else lo = mid; } return hi; }
