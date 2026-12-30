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
import { SHELVES } from '../core/showcase.js';
import { COST, EMBER_PARTS, EXTRA, GATE, TIERS as CRACKS, shardsOf } from '../core/embers.js';
import { createBattle } from '../core/battle.js';
import { createEnemy } from '../core/enemies.js';
import { FIGHTER_KITS } from '../core/fighter-kits.js';
import { loverOf } from '../core/lover.js';
import { HEROES } from '../core/story.js';
import * as lab from './lab.js';

export const GROUPS = Object.freeze({ sen: 'Sen', rakip: 'Rakip', yol: 'Yol', kazanc: 'Kazanç' });
export const tr = (n, d = 2) => n.toLocaleString('tr-TR', { maximumFractionDigits: d });
const pct = (n, d = 0) => `%${tr(n * 100, d)}`, sn = n => `${tr(n)} sn`, kat = n => `×${tr(n)}`;

/* ==================== AYARLAR ==================== */
/* cubuk: aralık • sec: seçenek • anahtar: aç / kapat. gerek: [ayar, en az]: açılınca o ayar yükselir, düşünce bu kapanır. */
const cubuk = (k, ad, min, max, yaz = String, adim = 1) => ({ tip: 'cubuk', k, ad, min, max, yaz, adim });
const sec = (k, ad, liste) => ({ tip: 'sec', k, ad, liste });
const anahtar = (k, ad, gerek = null) => ({ tip: 'anahtar', k, ad, gerek });
const level = p => cubuk(p, PARTS[p].ad, 0, MAX_LEVEL, n => `Sv. ${n}`);
const points = b => cubuk(`p_${b}`, `${MASTERY[b].ad} puanı`, 0, BRANCH_MAX);
const bolum = (max = OPEN) => cubuk('bolum', 'Bölüm', 1, max);
const agirlik = sec('agirlik', 'Kılıcın ağırlığı', Object.entries(WEIGHTS).map(([id, w]) => [id, w.ad]));
const ROLE_LIST = Object.entries(ROLES).filter(([, r]) => !r.duel).map(([id, r]) => [id, r.boss ? 'Bekçi' : r.ad]);
const roles = sec('rol', 'Rakip', ROLE_LIST);
const LADDER = Array.from({ length: tierCount() }, (_, i) => tierOf(i)), tier = cubuk('kademe', 'Kademe', 1, LADDER.length, n => LADDER[n - 1].ad);
const piece = k => sec(k, SHELVES[k].ad, Object.entries(SHELVES[k].liste).map(([id, p]) => [id, p.ad]));
const ELEMENT_LIST = Object.entries(ELEMENTS).map(([id, e]) => [id, e.ad]);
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
const ATTACKS = [['hamleci', 'attack', 'Hamle'], ['okcu', 'attack', 'Ok'], ['kalkanli', 'attack', 'Kalkanlı'], ['bekci', 'savur', 'Savurma'], ['bekci', 'atla', 'Atlama'], ['bekci', 'halka', 'Halka'], ['bekci', 'yarik', 'Yarık'], ['kancaci', 'attack', 'Kanca'], ['havanci', 'attack', 'Gülle']];
export const attackOf = i => { const [role, key] = ATTACKS[i]; return { role, move: key === 'attack' ? ROLES[role].attack : ROLES[role].moves[key] }; };
const attacks = sec('saldiri', 'Saldırı', ATTACKS.map((a, i) => [i, a[2]]));
const curve = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));
/* Üçlü zincirin hangi vuruşunda bitti: her savuruşun götürdüğü, sıfırlanana dek. */
function drain(all, cuts, from = 0) { const left = []; let i = from, x = all; while (x > 0 && left.length < 60) { x -= cuts[i++ % cuts.length]; left.push(Math.max(0, x)); } return { left, next: i % cuts.length }; }

/* Yol eğrisinin halkaları: taban ve üç payı (road.js → sharesAt) */
const rise = (c, n) => { const s = sharesAt(c, n); return [ilk('Taban', c.base, 3), topla('Yatık parabol', s.root, 3), topla('Dik parabol', s.bend, 3), topla(`${CURVES.gate} duvarı`, s.wall, 3)]; };
const WHERE = n => (n <= CURVES.gate ? 'Her bölümde artar; en hızlı başta, sonra daha ağır.' : n <= CURVES.wall ? `Duvar burada: ${CURVES.gate} ile ${CURVES.wall} arası yolun en dik yeridir.` : 'Duvarın ardında da sona kadar artar, hiçbir yerde düzleşmez.');
/* ==================== MAKİNELER ==================== */
/* ayar: çevrilebilenler • bas(kayıt): açılıştaki hâli • hesap(ayarlar): { zincir, birim, yani, cizim, motor }
 * motor: { ad, beklenen, olculen, pay } gerçek motorun ölçümü • cizim: atlas-parts.js'in bildiği şekillerden biri • islev: anlattığı işlevler */
export const MACHINES = Object.freeze([
  {
    id: 'darbe', grup: 'sen', ico: 'kilic', ad: 'Kılıç darbesi', ne: 'Bir savuruş rakipten kaç can götürür?', islev: ['forge.kitOf', 'mastery.trained', 'mastery.withRules', 'hero.sweep', 'combat.hitEnemy', 'combat.guarding'],
    ayar: [sec('sira', 'Savuruş', [[0, '1.'], [1, '2.'], [2, '3.']]), level('namlu'), points('vur'), agirlik, sec('durum', 'Rakip', [['roam', 'Ayakta'], ['kalkan', 'Kalkanı önde'], ['recover', 'Iskaladı'], ['stagger', 'Sersem']]), anahtar('kritik', 'Kritik'), stamp('uzun', 'namlu'), rule('saplama', 'vur', 0), rule('acik', 'vur', 1)],
    bas: s => ({ sira: 0, durum: 'roam', kritik: false, uzun: false, saplama: false, acik: false, ...fromSave(s, 'namlu', 'p_vur', 'agirlik') }),
    hesap(v) {
      const kit = gearOf(v), open = v.durum === 'recover' || v.durum === 'stagger', guard = v.durum === 'kalkan';
      const zincir = [ilk(`${v.sira + 1}. savuruş`, HERO.swing[v.sira].dmg), carp('Namlu', 1 + gainOf('namlu', v.namlu)), carp(WEIGHTS[v.agirlik].ad, WEIGHTS[v.agirlik].dmg), carp('VUR puanı', 1 + v.p_vur * MASTERY.vur.per), carp('Saplama', v.saplama && v.sira === 2 ? RULES.thrust.dmg : 1), carp('Kritik', v.kritik ? HERO.crit.mul : 1), carp('Kılıcın ucu', v.uzun ? STAMPS.tip : 1), carp('Açık Yakala', v.acik && open ? RULES.open : 1), guard ? carp('Kalkan', ROLES.kalkanli.guard.dmg) : carp('Sersem', v.durum === 'stagger' ? STAGGER.dmg : 1)];
      const olculen = lab.measureHit(kit, { index: v.sira, state: v.durum, crit: v.kritik, tip: v.uzun }).dmg, x = total(zincir), foe = ROLES.hamleci.hp;
      return { zincir, birim: 'can', yani: guard ? 'Kalkana önden vurmak neredeyse boşa gider: arkasına geç ya da DÖN ile kır.' : `Yeni doğmuş bir Hamleci'nin canının ${pct(Math.min(1, x / foe))} kadarı.`, motor: { ad: 'Götürdüğü can', beklenen: x, olculen, pay: 0.01 }, cizim: { tip: 'sira', ad: 'Üç savuruş', kutu: kit.swing.map((c, i) => ({ ad: `${i + 1}.`, x: c.dmg, on: i === v.sira })) } };
    }
  },
  {
    id: 'hiz', grup: 'sen', ico: 'kabza', ad: 'Savuruş hızı', ne: 'Üç savuruş kaç saniye sürer?', islev: ['forge.kitOf', 'hero.stepHero', 'hero.startSwing'],
    ayar: [level('kabza'), agirlik, cubuk('ritim', 'Ritim Tut', 0, RULES.rhythm.max, n => (n ? `${n} isabet` : 'yok'))],
    bas: s => ({ ritim: 0, ...fromSave(s, 'kabza', 'agirlik') }),
    hesap(v) {
      const kit = gearOf(v), pace = 1 + v.ritim * RULES.rhythm.step, base = HERO.swing.reduce((t, c) => t + c.windup + c.active + c.recover, 0);
      const zincir = [ilk('Üç savuruş', base), carp(WEIGHTS[v.agirlik].ad, WEIGHTS[v.agirlik].time), carp('Kabza', 1 - gainOf('kabza', v.kabza)), bol('Ritim Tut', pace)], x = total(zincir), dmg = kit.swing.reduce((t, c) => t + c.dmg, 0);
      return { zincir, birim: 'sn', yani: `Durmadan vurursan saniyede ${tr(dmg / x, 1)} can götürürsün.`, motor: { ad: 'Dört savuruşun arası', beklenen: x, olculen: lab.measureChain(kit, v.ritim), pay: 0.13, not: 'Her savuruş en yakın adıma yuvarlanır' }, cizim: { tip: 'zaman', parca: kit.swing.flatMap(c => [['hazir', c.windup / pace], ['vur', c.active / pace], ['bos', c.recover / pace]]), ad: { hazir: 'Hazırlık', vur: 'Kılıç keser', bos: 'Toparlanma' } } };
    }
  },
  {
    id: 'kritik', grup: 'sen', ico: 'agiz', ad: 'Kritik ihtimali', ne: 'Yüz vuruşun kaçı kritik olur?', islev: ['forge.kitOf', 'hero.sweep'],
    ayar: [level('agiz')], bas: s => fromSave(s, 'agiz'),
    hesap(v) {
      const zincir = [ilk('Herkeste', HERO.crit.chance), topla('Ağız', gainOf('agiz', v.agiz))], x = total(zincir);
      return { zincir, birim: '', yuzde: true, yani: `Kritik ${kat(HERO.crit.mul)} vurur; ortalama darben ${kat(1 + x * (HERO.crit.mul - 1))} olur.`, motor: { ad: 'Takımdaki ihtimal', beklenen: x, olculen: gearOf(v).crit, pay: 1e-9 }, cizim: { tip: 'nokta', dolu: Math.round(x * 100) } };
    }
  },
  {
    id: 'denge', grup: 'sen', ico: 'balcak', ad: 'Sersemletme', ne: 'Rakibin dengesi kaçıncı savuruşta biter?', islev: ['combat.hitEnemy', 'combat.stagger', 'enemies.createEnemy', 'road.growthAt'],
    ayar: [roles, bolum(), cubuk('kac', 'Kaçıncı sersemleme', 1, 4, n => `${n}.`), level('balcak'), agirlik, rule('belkir', 'vur', 2)],
    bas: s => ({ rol: 'hamleci', kac: 1, belkir: false, ...fromSave(s, 'balcak', 'p_vur', 'agirlik', 'bolum') }),
    hesap(v) {
      const kit = gearOf(v), cfg = ROLES[v.rol], grow = growthAt(v.bolum).poise, zincir = [ilk('Dengesi', cfg.poise), carp('Bölüm', grow), carp('Sertleşme', STAGGER.harden ** (v.kac - 1))], x = total(zincir), cuts = kit.swing.map(c => c.poise);
      let from = 0, last = null; for (let i = 1; i <= v.kac; i++) { last = drain(cfg.poise * grow * STAGGER.harden ** (i - 1), cuts, from); from = last.next; }
      const n = last.left.length;
      return { zincir, birim: 'denge', cevap: [`${n}.`, 'savuruş'], yani: `Her sersemlemede dengesi sertleşir. ${n}. savuruşta sersemler: ${sn(cfg.stun || STAGGER.time)} açık kalır ve ${kat(STAGGER.dmg)} hasar alır.`, motor: { ad: 'Gereken savuruş', beklenen: n, olculen: lab.measureStagger(kit, v.rol, cfg.poise * grow, v.kac), pay: 0 }, cizim: { tip: 'azalan', ad: 'Her savuruştan sonra kalan denge', tam: x, kalan: last.left } };
    }
  },
  {
    id: 'atil', grup: 'sen', ico: 'atil', ad: 'ATIL', ne: 'ATIL ne zaman yeniden dolar?', islev: ['hero.startDash', 'hero.dashed', 'mastery.withRules'],
    ayar: [points('atil'), stamp('dokuma', 'zirh'), rule('cift', 'atil', 0), rule('uzunadim', 'atil', 0), level('zirh')], tek: [['cift', 'uzunadim']],
    bas: s => ({ dokuma: false, cift: false, uzunadim: false, ...fromSave(s, 'p_atil', 'zirh') }),
    hesap(v) {
      const kit = gearOf(v), d = kit.dash, zincir = [ilk('Bekleme', HERO.dash.rest), carp('ATIL puanı', 1 - v.p_atil * MASTERY.atil.per), carp('Dokuma Zırh', v.dokuma ? STAMPS.woven : 1), carp('Çift Adım', v.cift ? RULES.twin : 1), topla('Atılışın kendisi', d.time)], m = lab.measureDash(kit);
      return { zincir, birim: 'sn', yani: `${tr(d.dist, 0)} birim atılırsın: gövdenin ${tr(d.dist / (HERO.r * 2), 1)} katı. İlk ${sn(d.safe)} darbe işlemez.`, motor: { ad: 'Yeniden dolması', beklenen: total(zincir), olculen: m.ready, pay: 0.035 }, cizim: { tip: 'egri', ad: 'Atılışta aldığın yol', x: m.path.map((_, i) => tr(i * TICK)), seri: [{ ad: 'Yol', renk: 'sen', y: m.path }], uc: ['Basış', sn(d.time)] } };
    }
  },
  {
    id: 'kacinma', grup: 'sen', ico: 'usta', ad: 'Kusursuz kaçınma', ne: 'Darbeden bu kadar önce ATIL dersen ne olur?', islev: ['combat.strikeHero', 'combat.perfect'],
    ayar: [cubuk('ms', 'Darbeden önce', 0, 400, n => `${tr(n / 1000)} sn`, 10), rule('sogukkan', 'atil', 2), rule('uzunadim', 'atil', 0), points('atil')],
    bas: s => ({ ms: 120, sogukkan: false, uzunadim: false, ...fromSave(s, 'p_atil') }),
    hesap(v) {
      const kit = gearOf(v), d = kit.dash, t = v.ms / 1000, state = t <= d.perfect ? 'kusursuz' : t < d.safe ? 'güvende' : 'geç', m = lab.measureDodge(kit, v.ms), kod = { kusursuz: 0, güvende: 1, geç: 2 };
      return {
        zincir: [ilk('Kusursuz payı', d.perfect), cikar('Senin basışın', t)], birim: 'sn', cevap: [{ kusursuz: 'Kusursuz', güvende: 'Kurtuldun', geç: 'Erken' }[state]], yani: state === 'kusursuz' ? `KUSURSUZ: rakipler ${sn(d.slow)} boyunca ${kat(HERO.perfect.slow)} hıza düşer, ATIL hemen geri gelir. Yavaşlama ${sn(HERO.perfect.gap)} geçmeden yinelenmez.` : state === 'güvende' ? 'Darbe işlemez, ama kusursuz sayılmaz.' : 'Erken bastın: korumanın süresi bitti. Alandan çıkmadıysan vurulursun.',
        motor: { ad: ['Kusursuz', 'Güvende', 'Vuruldun'][m.result === 'perfect' ? 0 : m.result === 'hit' ? 2 : 1], beklenen: kod[state], olculen: m.result === 'perfect' ? 0 : m.result === 'hit' ? 2 : 1, pay: 0, yazi: true },
        cizim: { tip: 'pencere', son: 0.4, simdi: t, bant: [['iyi', 0, d.perfect, 'Kusursuz'], ['orta', d.perfect, d.safe, 'Darbe işlemez'], ['kotu', d.safe, 0.4, 'Açıktasın']] }
      };
    }
  },
  {
    id: 'don', grup: 'sen', ico: 'don', ad: 'DÖN', ne: 'Dönüş ne zaman yeniden dolar?', islev: ['hero.startSpin', 'hero.spinning', 'hero.sweep', 'mastery.withRules'],
    ayar: [points('don'), cubuk('kestigi', 'Kestiğin rakip', 0, 5), rule('yel', 'don', 2), rule('cember', 'don', 0), rule('cabuk', 'don', 0)], tek: [['cember', 'cabuk']],
    bas: s => ({ kestigi: 2, yel: false, cember: false, cabuk: false, ...fromSave(s, 'p_don') }),
    hesap(v) {
      const kit = gearOf(v), s = kit.spin, m = lab.measureSpin(kit, v.kestigi), zincir = [ilk('Bekleme', HERO.spin.rest), carp('DÖN puanı', 1 - v.p_don * MASTERY.don.per), cikar(ruleName('yel'), v.yel ? Math.min(v.kestigi * RULES.wind.back, s.rest * RULES.wind.most) : 0)];
      const taban = s.windup + s.active + s.recover;
      return { zincir, taban, birim: 'sn', yani: total(zincir) < taban ? 'Kestiklerin beklemeyi bitirdi: dönüş biter bitmez yeniden hazır.' : `${tr(s.reach, 0)} birim çevreni ${tr(s.dmg, 0)} canla keser, dengeyi ${tr(s.poise, 0)} bozar, kalkanı kırar.`, motor: { ad: 'Yeniden dolması', beklenen: Math.max(taban, total(zincir)), olculen: m.ready, pay: 0.05 }, cizim: { tip: 'zaman', parca: [['hazir', s.windup], ['vur', s.active], ['bos', s.recover]], ad: { hazir: 'Hazırlık', vur: 'Kılıç döner', bos: 'Toparlanma' } } };
    }
  },
  {
    id: 'can', grup: 'sen', ico: 'can', ad: 'Can ve perde', ne: 'Canın on oda boyunca yeter mi?', islev: ['forge.kitOf', 'hero.createHero', 'battle.direct', 'combat.breathe'],
    ayar: [level('zirh'), cubuk('yara', 'Odada yediğin', 0, 60, n => `${n} can`)], bas: s => ({ yara: 22, ...fromSave(s, 'zirh') }),
    hesap(v) {
      const kit = gearOf(v), zincir = [ilk('Canın', HERO.hp, 0), carp('Zırh', 1 + gainOf('zirh', v.zirh))], rooms = []; let life = kit.hp;
      for (let i = 0; i < ACT; i++) { life = Math.max(0, life - v.yara); rooms.push(life); if (life > 0 && i < ACT - 1) life = Math.min(kit.hp, life + kit.hp * HEAL); }
      const fell = rooms.findIndex(x => x <= 0);
      return { zincir, birim: 'can', cevap: [fell < 0 ? 'Yeter' : 'Yetmez'], yani: fell < 0 ? `Perdeyi bitirirsin: odalar arasında ${tr(kit.hp * HEAL, 0)} can dönüyor.` : `${fell + 1}. odada düşersin. Odalar arasında yalnızca ${tr(kit.hp * HEAL, 0)} can döner.`, motor: { ad: 'Oda bitince dönen can', beklenen: kit.hp * HEAL, olculen: lab.measureHeal(kit, 0.5), pay: 0.01 }, cizim: { tip: 'azalan', ad: 'Her odanın sonunda canın', tam: kit.hp, kalan: rooms, can: true } };
    }
  },
  {
    id: 'yuru', grup: 'sen', ico: 'yon', ad: 'Yürüyüş', ne: 'Bir saniyede ne kadar yol alırsın?', islev: ['hero.stepHero'],
    ayar: [sec('hal', 'Ne yapıyorsun?', [['free', 'Yürüyorsun'], ['swing', 'Vuruyorsun'], ['recover', 'Toparlanıyorsun'], ['spin', 'Dönüyorsun']])], bas: () => ({ hal: 'free' }),
    hesap(v) {
      const k = { free: 1, swing: HERO.swingWalk, recover: HERO.recoverWalk, spin: HERO.spin.walk }, zincir = [ilk('Hızın', HERO.speed, 0), carp('Hamlenin payı', k[v.hal])], chase = ROLES.hamleci.speed;
      return { zincir, birim: 'birim', yani: total(zincir) > chase ? `Hamleci saniyede ${chase} birim yürür: ondan hızlısın.` : `Hamleci saniyede ${chase} birim yürür: bu hâldeyken kaçamazsın.`, motor: { ad: 'Tam hıza çıkış', beklenen: HERO.speed / HERO.accel, olculen: lab.measureWalk(), pay: 0.02, birim: 'sn' }, cizim: { tip: 'sira', ad: 'Hamleye göre hızın', kutu: [['free', 'Yürü'], ['recover', 'Toparlan'], ['spin', 'DÖN'], ['swing', 'VUR']].map(([id, ad]) => ({ ad, x: HERO.speed * k[id], on: id === v.hal })) } };
    }
  },
  {
    id: 'hedef', grup: 'sen', ico: 'hedef', ad: 'Hedef seçimi', ne: 'Kılıç hangi rakibe döner?', islev: ['hero.pickTarget', 'geometry.turnTo'],
    ayar: [anahtar('yon', 'Yön çubuğuna basılı'), cubuk('d1', 'Kızıl: uzaklık', 0, 170), cubuk('a1', 'Kızıl: açı', -180, 180, n => `${n}°`, 5), cubuk('d2', 'Mavi: uzaklık', 0, 170), cubuk('a2', 'Mavi: açı', -180, 180, n => `${n}°`, 5)],
    bas: () => ({ yon: true, d1: 40, a1: 90, d2: 90, a2: 0 }),
    hesap(v) {
      const side = HERO.aim.side * (v.yon ? 1 : 0.35), foes = [1, 2].map(i => ({ d: v[`d${i}`], a: v[`a${i}`] * Math.PI / 180 })), score = foes.map(f => (f.d > HERO.aim.range ? Infinity : f.d + side * Math.abs(turnTo(0, f.a)))), best = score.every(x => x === Infinity) ? -1 : score[0] <= score[1] ? 0 : 1;
      return { zincir: [ilk('Kızılın uzaklığı', v.d1, 0), topla('Yanda kalma cezası', side * Math.abs(turnTo(0, foes[0].a)), 0)], birim: 'puan', cevap: [['Hiçbiri', 'Kızıl', 'Mavi'][best + 1]], yani: best < 0 ? `İkisi de ${HERO.aim.range} birimden uzakta: kılıç baktığın yere savrulur.` : `${best ? 'Mavi' : 'Kızıl'} seçilir: puanı düşük olan kazanır. ${v.yon ? 'Baktığın yön ağır basar.' : 'Çubuk boştayken uzaklık ağır basar.'}`, motor: { ad: ['Hedef yok', 'Kızıl', 'Mavi'][lab.measureTarget(foes, v.yon) + 1], beklenen: best, olculen: lab.measureTarget(foes, v.yon), pay: 0, yazi: true }, cizim: { tip: 'hedef', foes, best, menzil: HERO.aim.range } };
    }
  },
  {
    id: 'kanama', grup: 'sen', ico: 'namlu', ad: 'Damgaların payı', ne: 'Damgalar savaşta ne kadar eder?', islev: ['combat.bleed', 'combat.stagger', 'hero.sweep'],
    ayar: [level('namlu'), points('vur'), agirlik], bas: s => fromSave(s, 'namlu', 'p_vur', 'agirlik'),
    hesap(v) {
      const kit = gearOf(v), hit = kit.swing[0].dmg * HERO.crit.mul, zincir = [ilk('Kritik darben', hit), carp(stampName('testere'), STAMPS.bleed)], hp = kit.hp;
      return { zincir, birim: 'can', yani: `Kanayan rakip bu canı ${STAMPS.bleedTime} saniyede yitirir.`, motor: { ad: 'Saniyede kanama', beklenen: total(zincir) / STAMPS.bleedTime, olculen: lab.measureBleed(kit), pay: 1e-6 }, cizim: { tip: 'liste', satir: [[stampName('cengel'), `Sersemleme ${sn(STAGGER.time)} → ${sn(STAGGER.time * STAMPS.hook)}`], [stampName('kanat'), `Her sersemletmede ${tr(hp * STAMPS.wing, 1)} kalkan`], [stampName('deri'), `Darbe yiyince DÖN'ün beklemesi ${kat(STAMPS.leather)}`], [stampName('tel'), `Her isabet DÖN'ü ${sn(STAMPS.wire)} doldurur`], [stampName('jilet'), 'Sırtından vuruş hep kritik'], [stampName('enli'), `Savuruş yayı +${tr(STAMPS.arc * 180 / Math.PI, 0)}°`]] } };
    }
  },
  {
    id: 'tepkime', grup: 'sen', ico: 'run', ad: 'Rün tepkimesi', ne: 'İki element bir rakipte buluşunca ne olur?', islev: ['runes.reactionOf', 'runes.imbue', 'runes.react', 'runes.strike', 'status.afflict'],
    ayar: [sec('iz', 'Rakipteki iz', ELEMENT_LIST), sec('gelen', 'Değen element', ELEMENT_LIST), level('namlu'), points('vur')], bas: s => ({ iz: 'kor', gelen: 'ayaz', ...fromSave(s, 'namlu', 'p_vur') }),
    hesap(v) {
      const kit = gearOf(v), id = reactionOf(v.iz, v.gelen), c = REACTIONS[id], m = lab.measureReaction(kit, v.iz, v.gelen), zincir = [ilk('Temel gücün', kit.base.dmg), carp('Tepkimenin payı', c?.dmg || 0)], traps = Object.entries(TRAP_RUNE).filter(([, el]) => el === v.gelen).map(([k]) => TRAPS[k].ad);
      return {
        zincir, birim: 'can', cevap: [c ? c.ad : 'Yok'], yani: c ? `${c.ne}${c.dmg ? '' : ' Kendisi can götürmez.'}` : 'Aynı element yalnızca izin süresini yeniler: tepkime için iki ayrı element gerekir.', motor: { ad: m.id ? `${REACTIONS[m.id].ad}: götürdüğü can` : 'Tepkime olmadı', beklenen: total(zincir), olculen: m.dmg, pay: 0.01 },
        cizim: { tip: 'liste', satir: c ? [['Bozduğu denge', c.poise ? tr(c.poise * kit.base.poise / HERO.swing[0].poise, 0) : 'yok'], ['Yayıldığı alan', c.r ? `${c.r} birim` : 'yalnızca o rakip'], ['Süresi', c.time ? sn(c.time) : 'anlık'], ['Tuzakla', traps.length ? `${ELEMENTS[v.iz].ad} izli rakibi ${traps[0]} üstüne çek` : `${ELEMENTS[v.gelen].ad} taşıyan tuzak yok`]] : [['Tepkime', 'yok'], ['İz', `${ELEMENTS[v.iz].ad} yenilenir`]] }
      };
    }
  },
  {
    id: 'iyiles', grup: 'sen', ico: 'kan', ad: 'Odadaki iyileşme', ne: 'Bir odada en çok ne kadar can döner?', islev: ['combat.heal', 'combat.healLeft', 'charms.joinCharms', 'fields.stepFields'],
    ayar: [cubuk('dusen', 'Kan Taşı: düşen rakip', 0, 16), cubuk('kusursuz', 'Ak Tüy: kusursuz kaçınma', 0, 12), anahtar('siginak', 'Sığınak'), level('zirh')], bas: s => ({ dusen: 5, kusursuz: 2, siginak: false, ...fromSave(s, 'zirh') }),
    hesap(v) {
      const kit = gearOf(v), { hp } = kit, f = FIELDS.siginak, zincir = [ilk('Kan Taşı', hp * CHARM.blood * v.dusen), topla('Ak Tüy', hp * CHARM.feather * v.kusursuz), topla('Sığınak', v.siginak ? hp * f.heal * f.time / f.every : 0)], tavan = hp * HERO.heal, x = Math.min(tavan, total(zincir));
      return { zincir, tavan, birim: 'can', yani: total(zincir) >= tavan ? `Tavana dayandı: bir odada ne yaparsan yap canının ${pct(HERO.heal)} kadarı döner.` : `Odanın tavanı ${tr(tavan, 0)} can. Oda değişince bütçe yenilenir.`, motor: { ad: 'Odada dönen can', beklenen: x, olculen: lab.measureMend(kit, { kills: v.dusen, perfects: v.kusursuz, shelter: v.siginak }), pay: 0.01 }, cizim: { tip: 'sira', ad: 'Kaynaklar ve tavan', kutu: [...zincir.map(k => ({ ad: k.ad, x: k.x, on: false })), { ad: 'Tavan', x: tavan, on: true }] } };
    }
  },
  {
    id: 'kalkan', grup: 'sen', ico: 'muska', ad: 'Kalkan', ne: 'Kalkanın en çok ne kadar büyür?', islev: ['combat.guardUp', 'charms.joinCharms', 'ulti.stepUlti'],
    ayar: [anahtar('muska', 'Kale Muskası'), cubuk('kestigi', 'Demir Çark: DÖN\'ün kestiği', 0, 6), anahtar('siginak', 'Sığınak'), level('zirh')], bas: s => ({ muska: true, kestigi: 3, siginak: false, ...fromSave(s, 'zirh') }),
    hesap(v) {
      const kit = gearOf(v), { hp } = kit, zincir = [ilk('Kale Muskası', v.muska ? hp * CHARM.ward : 0), topla('Demir Çark', hp * CHARM.wheel * v.kestigi), topla('Sığınak', v.siginak ? hp * ULTIS.siginak.shield : 0)], tavan = hp * HERO.shield, x = Math.min(tavan, total(zincir));
      return { zincir, tavan, birim: 'kalkan', yani: total(zincir) >= tavan ? `Tavana dayandı: kalkan hiçbir zaman canının ${pct(HERO.shield)} kadarını geçmez.` : `Darbe önce kalkandan gider. Tavanı ${tr(tavan, 0)}.`, motor: { ad: 'Eldeki kalkan', beklenen: x, olculen: lab.measureGuard(kit, { ward: v.muska, cut: v.kestigi, shelter: v.siginak }), pay: 0.01 }, cizim: { tip: 'sira', ad: 'Kaynaklar ve tavan', kutu: [...zincir.map(k => ({ ad: k.ad, x: k.x, on: false })), { ad: 'Tavan', x: tavan, on: true }] } };
    }
  },
  {
    id: 'ulti', grup: 'sen', ico: 'ulti', ad: 'Ulti darbesi', ne: 'Dolu ulti bir rakipten ne götürür?', islev: ['ulti.stepUlti', 'ulti.strike', 'ulti.powerOf', 'ulti.activeUlti'],
    ayar: [sec('hangi', 'Ulti', ['firtina', 'yargi'].map(id => [id, ULTIS[id].ad])), cubuk('altin', 'Altınla basamak', 0, RANK.altin.max), cubuk('kirik', 'Kırık ile basamak', 0, RANK.kirik.max), level('namlu'), points('vur'), level('agiz'), level('kabza')],
    bas: s => { const hangi = s.ulti.secili === 'firtina' ? 'firtina' : 'yargi'; return { hangi, altin: s.ulti.altin[hangi], kirik: s.ulti.kirik[hangi], ...fromSave(s, 'namlu', 'p_vur', 'agiz', 'kabza') }; },
    hesap(v) {
      const kit = gearOf(v), c = ULTIS[v.hangi], turns = c.every ? Math.round(c.live / c.every) : 1, zincir = [ilk('Temel gücün', kit.base.dmg), carp('Darbenin payı', c.dmg), carp('Basamaklar', powerOf(v.altin, v.kirik)), carp('Beklenen kritik', 1 + kit.crit * (HERO.crit.mul - 1)), carp('Savuruş hızın', kit.tempo), carp('Çarpma sayısı', turns, 0)], m = lab.measureUlti(kit, v.hangi, powerOf(v.altin, v.kirik)), x = total(zincir);
      return { zincir, birim: 'can', yani: `${turns > 1 ? 'Çemberin içinde kalan rakip bunun hepsini yer.' : 'Önündeki sıranın her birine ayrı ayrı iner, kalkanı da kırar.'} Hazırlığı ${sn(WINDUP)}: üç ultide de aynıdır.`, motor: { ad: 'Rakipten giden', beklenen: x, olculen: m.dmg, pay: 0.01 }, cizim: { tip: 'zaman', parca: [['hazir', WINDUP], ['vur', c.live], ['bos', c.end]], ad: { hazir: 'Hazırlık', vur: 'İşi', bos: 'Toparlanma' } } };
    }
  },
  {
    id: 'kostum', grup: 'sen', ico: 'kostum', ad: 'Kostüm darbesi', ne: 'Kostümünün ödülü bir rakipten ne götürür?', islev: ['costumes.joinCostume', 'costumes.strike', 'costumes.costumePower', 'costumes.dressed'],
    ayar: [sec('hangi', 'Kostüm', Object.entries(COSTUMES).map(([id, c]) => [id, c.ad])), cubuk('basamak', 'Basamağı', 1, STEPS.max), level('namlu'), points('vur')],
    bas: s => ({ hangi: s.kostum.secili, basamak: s.kostum.seviye[s.kostum.secili], ...fromSave(s, 'namlu', 'p_vur') }),
    hesap(v) {
      const kit = gearOf(v), power = costumePower(v.basamak), zincir = [ilk('Temel gücün', kit.base.dmg), carp('Kostümün payı', GUISE[v.hangi].dmg), carp('Basamağı', power)], x = total(zincir);
      return { zincir, birim: 'can', yani: `${COSTUMES[v.hangi].tarz} ödüllenir. Az tetiklenen kostüm sert, sık tetiklenen hafif vurur: bir perdenin sonunda altısı eşitlenir.`, motor: { ad: 'Rakipten giden', beklenen: x, olculen: lab.measureGuise(kit, v.hangi, power), pay: 0.01 }, cizim: { tip: 'sira', ad: 'Tek darbenin payı, kostüm kostüm', kutu: Object.keys(COSTUMES).map(id => ({ ad: COSTUMES[id].ad, x: kit.base.dmg * GUISE[id].dmg * power, on: id === v.hangi })) } };
    }
  },
  {
    id: 'dolum', grup: 'sen', ico: 'yargi', ad: 'Ulti dolumu', ne: 'Bu kadar iş ultiyi yüzde kaç doldurur?', islev: ['ulti.joinUlti', 'hooks.listen', 'hooks.hear', 'ulti.add'],
    ayar: [cubuk('vur', 'VUR isabeti', 0, 80), cubuk('don', 'DÖN isabeti', 0, 20), cubuk('kusursuz', 'Kusursuz kaçınma', 0, 8), cubuk('olum', 'Düşen rakip', 0, 20)], bas: () => ({ vur: 20, don: 4, kusursuz: 2, olum: 5 }),
    hesap(v) {
      const zincir = [ilk('VUR', v.vur * CHARGE.hit.vur, 3), topla('DÖN', v.don * CHARGE.hit.don, 3), topla('Kusursuz', v.kusursuz * CHARGE.kusursuz, 3), topla('Düşen', v.olum * CHARGE.olum, 3)];
      return { zincir, tavan: 1, birim: '', yuzde: true, yani: `Yalnızca vurarak ${Math.ceil(1 / CHARGE.hit.vur)} isabet, yalnızca kusursuz kaçınarak ${Math.ceil(1 / CHARGE.kusursuz)} kaçınma gerekir.`, motor: { ad: 'Düğmenin doluluğu', beklenen: Math.min(1, total(zincir)), olculen: lab.measureCharge(v), pay: 0.001, yuzde: true }, cizim: { tip: 'sira', ad: 'Payların yüzdesi', kutu: zincir.map(k => ({ ad: k.ad, x: k.x * 100, on: k.x === Math.max(...zincir.map(q => q.x)) })) } };
    }
  },

  /* ==================== RAKİP ==================== */
  {
    id: 'yara', grup: 'rakip', ico: 'uyari', ad: 'Yediğin darbe', ne: 'Bir saldırı canından ne götürür?', islev: ['combat.strikeHero', 'combat.soften', 'tuning.axesAt', 'road.growthAt'],
    ayar: [attacks, bolum(), level('zirh'), stamp('dovme', 'zirh'), cubuk('kalkan', 'Kalkanın', 0, 40, n => `${n}`)], bas: s => ({ saldiri: 0, dovme: false, kalkan: 0, ...fromSave(s, 'zirh', 'bolum') }),
    hesap(v) {
      const kit = gearOf(v), { move } = attackOf(v.saldiri), pressure = pressureAt(v.bolum), growth = growthAt(v.bolum), raw = move.dmg * axesAt(pressure).dmg * growth.dmg, limit = kit.hp * STAMPS.heavyFrom, soft = v.dovme && raw > limit ? limit + (raw - limit) * STAMPS.heavy : raw, held = Math.min(v.kalkan, kit.hp * HERO.shield, soft);
      const zincir = [ilk('Saldırı', move.dmg), carp('Baskı', axesAt(pressure).dmg), carp('Rakip gücü', growth.dmg), carp(stampName('dovme'), soft / raw), cikar('Kalkanın', held)], x = total(zincir), m = lab.measureWound(kit, { dmg: move.dmg, pressure, growth, shield: held });
      return { zincir, birim: 'can', yani: x > 0 ? `Canın ${kit.hp}: bundan ${Math.ceil(kit.hp / x)} tane yersen düşersin.` : 'Kalkanın hepsini tuttu.', motor: { ad: 'Canından giden', beklenen: x, olculen: m.life, pay: 0.51, not: 'Yarım canın altı sıfır sayılır' }, cizim: { tip: 'can', tam: kit.hp, kalkan: held, giden: x } };
    }
  },
  {
    id: 'uyari', grup: 'rakip', ico: 'hedef', ad: 'Kaçış süren', ne: 'Uyarı kilitlenince kaç saniyen var?', islev: ['enemies.stepEnemy', 'tuning.axesAt'],
    ayar: [attacks, bolum()], bas: s => ({ saldiri: 0, ...fromSave(s, 'bolum') }),
    hesap(v) {
      const { role, move } = attackOf(v.saldiri), p = pressureAt(v.bolum), a = axesAt(p), zincir = [ilk('Kilit süresi', move.lock), carp('Baskı', a.lock)], x = total(zincir), m = lab.measureAttack(role, move, p), walk = HERO.speed * x;
      return { zincir, birim: 'sn', yani: `Bu sürede ${tr(walk, 0)} birim yürürsün; gövden ${HERO.r * 2} birim.`, motor: { ad: 'Kilitten vuruşa', beklenen: x, olculen: m.lock, pay: 0.035 }, cizim: { tip: 'zaman', parca: [['izle', move.track * a.track], ['kilit', x], ['vur', move.strike || 0.02], ['acik', move.recover]], ad: { izle: 'Seni izler', kilit: 'Kilitli: kaç', vur: 'Vurur', acik: 'Açık kalır: vur' } } };
    }
  },
  {
    id: 'alan', grup: 'rakip', ico: 'tam', ad: 'Değdi mi?', ne: 'Burada durursan vurulur musun?', islev: ['geometry.touches', 'geometry.lineDistance', 'combat.strikeHero', 'enemies.aimLane', 'enemies.layLane'],
    ayar: [attacks, cubuk('ileri', 'İleri', -40, 300, String, 2), cubuk('yan', 'Yana', -160, 160, String, 2)], bas: () => ({ saldiri: 0, ileri: 120, yan: 30 }),
    hesap(v) {
      const { role, move } = attackOf(v.saldiri), shape = shapeOf(role, move), body = HERO.r * HERO.hitbox, hit = touches(shape, v.ileri, v.yan, body), skin = touches(shape, v.ileri, v.yan, HERO.r), d = clear(shape, v.ileri, v.yan);
      return { zincir: [ilk('Alana uzaklığın', d, 1), cikar('Sayılan gövden', body, 1)], birim: 'birim', cevap: [hit ? 'Evet' : 'Hayır'], yani: hit ? 'Sonuç eksi: uyarı alanı sayılan gövdene değiyor.' : skin ? 'Gövden değiyor ama sayılmaz: yalnızca ortası vurulur.' : 'Temiz: alanın dışındasın.', motor: { ad: hit ? 'Değdi' : 'Değmedi', beklenen: d - body <= 0 ? 1 : 0, olculen: hit ? 1 : 0, pay: 0, yazi: true }, cizim: { tip: 'alan', shape, x: v.ileri, y: v.yan, r: HERO.r, body, hit, rakip: ROLES[role].r } };
    }
  },
  {
    id: 'onu', grup: 'rakip', ico: 'yon', ad: 'Önünü kesme', ne: 'Koşarken ne kadar önüne nişan alınır?', islev: ['enemies.aimLane', 'enemies.foresee', 'enemies.predictOf', 'geometry.ahead', 'tuning.axesAt'],
    ayar: [sec('rol', 'Rakip', [['hamleci', 'Hamleci'], ['okcu', 'Okçu']]), bolum(), cubuk('uzak', 'Uzaklığı', 100, FAIR)], bas: s => ({ rol: 'okcu', uzak: 200, ...fromSave(s, 'bolum') }),
    hesap(v) {
      const p = pressureAt(v.bolum), ax = axesAt(p), a = ROLES[v.rol].attack, slow = v.rol === 'okcu' ? 1 / a.speed : a.strike / a.len, near = a.lock * ax.lock + slow * v.uzak, fly = slow * Math.hypot(v.uzak, HERO.speed * near), zincir = [ilk('Kilit', a.lock * ax.lock), topla(v.rol === 'okcu' ? 'Okun uçuşu' : 'Hamlenin yolu', fly), carp('Koşu hızın', HERO.speed, 0)], x = total(zincir);
      return { zincir, birim: 'birim', yani: `Bu bölümde saldırıların ${pct(ax.predict)} kadarı varacağın yere kurulur. Yön değiştiren kurtulur.`, motor: { ad: 'Nişanın açısı', beklenen: Math.atan2(x, v.uzak) * 180 / Math.PI, olculen: lab.measureLead(v.rol, v.uzak, p, true) * 180 / Math.PI, pay: 0.6, birim: '°' }, cizim: { tip: 'nisan', uzak: v.uzak, on: x, ihtimal: ax.predict } };
    }
  },
  {
    id: 'itme', grup: 'rakip', ico: 'geri', ad: 'İtilme', ne: 'Rakip ne kadar geri savrulur?', islev: ['combat.hitEnemy', 'enemies.slide', 'combat.crash'],
    ayar: [sec('ile', 'Hamle', [[0, 'Savuruş'], [2, '3. savuruş'], ['don', 'DÖN'], ['savurma', 'Savurma']]), roles, agirlik], bas: s => ({ ile: 2, rol: 'hamleci', ...fromSave(s, 'agirlik') }),
    hesap(v) {
      const spin = v.ile === 'don' || v.ile === 'savurma', base = spin ? HERO.spin.push : HERO.swing[v.ile].push, slow = TICK / (1 - Math.exp(-7 * TICK));
      const zincir = [ilk('İtiş', base, 0), carp(WEIGHTS[v.agirlik].ad, spin ? 1 : WEIGHTS[v.agirlik].push), carp(ruleName('savurma'), v.ile === 'savurma' ? RULES.fling.push : 1), bol('Ağırlığı', ROLES[v.rol].mass, 1), carp('Yerde sürtünme', slow, 3)], x = total(zincir), push = zincir.slice(0, 3).reduce((a, s) => OPS[s.op](a, s.x), 0);
      return { zincir, birim: 'birim', yani: v.ile === 'savurma' && ROLES[v.rol].mass < 5 ? `Duvara veya yoldaşına çarparsa DÖN hasarının ${kat(RULES.fling.dmg)} kadarını yer.` : `Gövdesinin ${tr(x / (ROLES[v.rol].r * 2), 1)} katı kadar kayar.`, motor: { ad: 'Kaydığı yol', beklenen: x, olculen: lab.measurePush(v.rol, push), pay: 0.6 }, cizim: { tip: 'sira', ad: 'Aynı itişle her rakip', kutu: ROLE_LIST.map(([id, ad]) => ({ ad, x: push / ROLES[id].mass * slow, on: id === v.rol })) } };
    }
  },
  {
    id: 'dost', grup: 'rakip', ico: 'kafa', ad: 'Dost ateşi', ne: 'Yoldaşına değen saldırı ne götürür?', islev: ['combat.hitFriend', 'enemies.hurtFriends', 'enemies.stepArrows', 'enemies.clearShot'],
    ayar: [attacks, roles], bas: () => ({ saldiri: 2, rol: 'okcu' }),
    hesap(v) {
      const { move } = attackOf(v.saldiri), cfg = ROLES[v.rol], zincir = [ilk('Saldırı', move.dmg), carp('Yoldaşa değen payı', move.kind === 'halka' ? 0 : FRIENDLY.dmg)], x = total(zincir), m = lab.measureFriend(v.rol, move.dmg);
      return { zincir, birim: 'can', yani: move.kind === 'halka' ? 'Halka yalnızca seni arar, yoldaşlara değmez.' : `Canının ${pct(x / cfg.hp)} kadarı. Dengesini de ${FRIENDLY.poise} bozar; duvara çarpan hamle ${sn(WALL_STUN)} sersemletir.`, motor: { ad: 'Yoldaşın yitirdiği', beklenen: x, olculen: move.kind === 'halka' ? 0 : m.dmg, pay: 0.01 }, cizim: { tip: 'can', tam: cfg.hp, kalkan: 0, giden: x } };
    }
  },
  {
    id: 'tuzak', grup: 'rakip', ico: 'dag', ad: 'Tuzak', ne: 'Tuzağın üstünde duran ne yitirir?', islev: ['traps.stepTraps', 'traps.burn', 'traps.createTraps', 'ground.areaOf', 'road.growthAt'],
    ayar: [sec('tuzak', 'Tuzak', Object.entries(TRAPS).filter(([, c]) => !c.slow).map(([id, c]) => [id, c.ad])), sec('kim', 'Üstündeki', [['sen', 'Sen'], ...ROLE_LIST]), bolum()], bas: s => ({ tuzak: 'diken', kim: 'hamleci', ...fromSave(s, 'bolum') }),
    hesap(v) {
      const c = TRAPS[v.tuzak], you = v.kim === 'sen', g = growthAt(v.bolum), zincir = you ? [ilk('Sana darbesi', c.dmg), carp('Baskı', axesAt(pressureAt(v.bolum)).dmg), carp('Rakip gücü', g.dmg)] : [ilk('Rakibe darbesi', c.foe), carp('Rakip gücü', g.hp)], x = total(zincir), hp = you ? HERO.hp : ROLES[v.kim].hp * g.hp;
      return { zincir, birim: 'can', yani: `${you ? 'Yükseltmesiz canının' : 'Canının'} ${pct(x / hp)} kadarı. ${sn(c.warn)} önceden uyarır; bu süre hiçbir bölümde kısalmaz.${c.plate ? ' Yalnızca basılınca dolar.' : ''}`, motor: { ad: 'Bir değişte giden', beklenen: x, olculen: lab.measureTrap(v.tuzak, v.kim, v.bolum).dmg, pay: 0.01 }, cizim: { tip: 'zaman', parca: [['izle', c.rest], ['kilit', c.warn], ['vur', c.live]], ad: { izle: 'Bekler', kilit: 'Uyarır: çık', vur: 'Yakar' } } };
    }
  },
  {
    id: 'boss', grup: 'rakip', ico: 'kafa', ad: 'Perdenin bossu', ne: 'Boss iki hamle arasında ne kadar durur?', islev: ['enemies.movesFor', 'battle.watchBoss', 'road.helpersAt', 'enemies.backToRoam'],
    ayar: [cubuk('perde', 'Perde', 1, OPEN / ACT), cubuk('kalan', 'Canı', 5, 100, n => `%${n}`, 5), sec('kahraman', 'Senin kahramanın', Object.entries(HEROES).map(([id, h]) => [id, h.ad]))], bas: s => ({ perde: lastAct(s.enBolum), kalan: 100, kahraman: s.hikaye.seciliKarakter || 'alaz' }),
    hesap(v) {
      const chief = chiefAt(v.perde * ACT), cfg = chief.sevgili ? loverOf(chief, v.kahraman) : chief, pilot = v.perde <= PILOT / ACT && !cfg.buyuk, share = v.kalan / 100, rage = !!cfg.rage && share <= cfg.rage.at, helpers = cfg.sevgili ? [] : helpersAt(v.perde), called = helpers.filter(h => share <= h.at).length, a = axesAt(pressureAt(v.perde * ACT)), m = lab.measureBoss(v.perde, share, kitOf(undefined, FIGHTER_KITS[v.kahraman]));
      return { zincir: [ilk(`${MOVE_NAMES[Object.keys(cfg.moves)[0]]} sonrası`, Object.values(cfg.moves)[0].rest), carp('Baskı', a.rest), carp('Öfke', rage ? cfg.rage.rest : 1)], birim: 'sn', yani: `${cfg.ad}. ` + (cfg.sevgili ? `Seçmediğin kahraman ${HEROES[cfg.kahraman].ad}: kendi stiliyle dövüşür, yardım çağırmaz. Canı ${pct(cfg.esik)} olunca ${cfg.tacli ? 'yüz değiştirir, yere mühür serer' : 'kaçar'}.` : rage ? `Öfkeli: ${kat(cfg.rage.speed)} hızlı yürür, hamlelerinin ${pct(cfg.rage.combo)} kadarını ardı ardına bağlar.` : `Canı ${pct(cfg.rage.at)} olunca öfkelenir.`), motor: { ad: 'Yardım çağrısı', beklenen: called, olculen: m.calls, pay: 0 }, cizim: { tip: 'boss', can: share, isaret: [...helpers.map(h => ({ at: h.at, roller: h.list })), ...(cfg.rage ? [{ at: cfg.rage.at, ofke: true }] : [])], hamle: pilot ? Object.entries(ROLES.bekci.moves).map(([k, m]) => ({ ad: MOVE_NAMES[k], on: !!cfg.moves[k], from: m.from })) : Object.keys(cfg.moves).map(k => ({ ad: MOVE_NAMES[k], on: true })) } };
    }
  },

  /* ==================== YOL ==================== */
  {
    id: 'baski', grup: 'yol', ico: 'uyari', ad: 'Baskı', ne: 'Bu bölümde zorluk yüzde kaç?', islev: ['road.pressureAt', 'road.climb', 'road.sharesAt', 'road.roomOf', 'geometry.clamp', 'tuning.mix'],
    ayar: [bolum()], bas: s => fromSave(s, 'bolum'),
    hesap(v) {
      const c = CURVES.pressure, zincir = [...rise(c, v.bolum), topla('Perde içinde', c.act * (roomOf(v.bolum) - 1) / (ACT - 1), 3)];
      return { zincir, birim: '', yuzde: true, yani: `${WHERE(v.bolum)} Her yeni perde kısa bir nefes verir.`, motor: { ad: 'Savaşın aldığı baskı', beklenen: total(zincir), olculen: roomPlan(v.bolum).pressure, pay: 1e-9, yuzde: true }, cizim: { tip: 'egri', ad: 'Bölümlere göre baskı', x: curve(OPEN, String), seri: [{ ad: 'Baskı', renk: 'rakip', y: curve(OPEN, pressureAt) }], simdi: v.bolum - 1, uc: ['1', String(OPEN)], yuzde: true } };
    }
  },
  {
    id: 'guc', grup: 'yol', ico: 'zirh', ad: 'Rakip gücü', ne: 'Rakip ilk bölüme göre kaç kat güçlü?', islev: ['road.growthAt', 'enemies.createEnemy'],
    ayar: [sec('ne', 'Neyi?', [['hp', 'Canı'], ['poise', 'Dengesi'], ['dmg', 'Darbesi']]), bolum()], bas: s => ({ ne: 'hp', ...fromSave(s, 'bolum') }),
    hesap(v) {
      const zincir = rise(CURVES.growth[v.ne], v.bolum), w = createBattle(); w.growth = growthAt(v.bolum); const e = createEnemy(w, 'hamleci', 0, 0);
      return { zincir, birim: 'kat', yani: `${WHERE(v.bolum)} Güçlenmezsen geride kalırsın.`, motor: { ad: v.ne === 'dmg' ? 'Darbe katı' : 'Doğan Hamleci', beklenen: total(zincir), olculen: v.ne === 'hp' ? e.hpMax / ROLES.hamleci.hp : v.ne === 'poise' ? e.poiseMax / ROLES.hamleci.poise : lab.measureWound(kitOf(), { dmg: 10, pressure: 0, growth: w.growth }).life / 10 / axesAt(0).dmg, pay: 1e-6 }, cizim: { tip: 'egri', ad: 'Bölümlere göre kat', x: curve(OPEN, String), seri: [['hp', 'Can', 'rakip'], ['poise', 'Denge', 'sen'], ['dmg', 'Darbe', 'altin']].map(([k, ad, renk]) => ({ ad, renk, y: curve(OPEN, n => growthAt(n)[k]), on: k === v.ne })), simdi: v.bolum - 1, uc: ['1', String(OPEN)] } };
    }
  },
  {
    id: 'oda', grup: 'yol', ico: 'yol', ad: 'Odanın bütçesi', ne: 'Odaya kaç rakip sığar?', islev: ['road.budgetAt', 'road.fill', 'road.oathlessAt', 'road.wavesAt', 'road.roomPlan', 'geometry.createRandom'],
    ayar: [bolum()], bas: s => fromSave(s, 'bolum'),
    hesap(v) {
      const c = CURVES.budget, n = v.bolum, plan = roomPlan(n), list = plan.waves.flat(), cost = list.reduce((t, r) => t + ROLES[r].cost, 0), byHand = n < ACT || isBoss(n), zincir = [...rise(c, n), topla('Perde içinde', c.act * (roomOf(n) - 1))], x = total(zincir);
      return { zincir, birim: 'puan', cevap: [String(list.length), 'rakip'], yani: isBoss(n) ? `Boss odası: bütçe işlemez, tek rakip ${plan.chief.ad}.` : n < ACT ? 'İlk perde elle kurulur: her rakip önce tek başına öğrenilir.' : 'Aynı bölüm herkese aynı odayı verir; bir perdede aynı kurgu iki kez gelmez.', motor: { ad: 'Odadakilerin bedeli', beklenen: byHand ? cost : x, olculen: cost, pay: 1.25, not: 'Son rakip bütçeyi biraz aşabilir' }, cizim: { tip: 'dalga', dalga: plan.waves, bedel: Object.fromEntries(Object.entries(ROLES).map(([k, r]) => [k, r.cost])) } };
    }
  },

  {
    id: 'huy', grup: 'rakip', ico: 'hedef', ad: 'Nitelikli rakibin yürüyüşü', ne: 'Niteliği ve davul onu ne kadar hızlandırır?', islev: ['traits.paceOf', 'traits.wearTrait', 'enemies.drum', 'enemies.roam'],
    ayar: [sec('rol', 'Rakip', ROLE_LIST.filter(([id]) => !ROLES[id].boss)), sec('nitelik', 'Niteliği', [['', 'Yok'], ...Object.entries(TRAITS).map(([id, t]) => [id, t.ad])]), anahtar('uyandi', 'Yaralı veya yoldaşı düştü'), anahtar('davul', 'Yanında davul çalıyor'), bolum()], bas: s => ({ rol: 'hamleci', nitelik: 'cevik', uyandi: false, davul: true, ...fromSave(s, 'bolum') }),
    hesap(v) {
      const paceBy = id => { const t = TRAITS[id]; return t && (v.uyandi || !t.at && !t.time) ? t.speed || 1 : 1; }, drum = v.davul && !ROLES[v.rol].beat ? ROLES.davulcu.beat.speed : 1, base = ROLES[v.rol].speed * axesAt(pressureAt(v.bolum)).speed, zincir = [ilk('Yürüyüşü', ROLES[v.rol].speed, 0), carp('Baskı', axesAt(pressureAt(v.bolum)).speed), carp(TRAITS[v.nitelik]?.ad || 'Nitelik yok', paceBy(v.nitelik)), carp('Davul', drum)], tavan = base * MARKS.most, x = Math.min(tavan, total(zincir));
      return { zincir, tavan, birim: 'birim/sn', yani: `Sen ${HERO.speed} ile koşarsın. İkisi birden en çok ${kat(MARKS.most)} hızlandırır; uyarı süresi hiç kısalmaz.`, motor: { ad: 'Ölçülen yürüyüş', beklenen: x, olculen: lab.measureStride(v.rol, { trait: v.nitelik, awake: v.uyandi, drum: v.davul, n: v.bolum }), pay: 0.6 }, cizim: { tip: 'sira', ad: 'Niteliğine göre yürüyüşü', kutu: Object.entries(TRAITS).map(([id, t]) => ({ ad: t.ad, x: Math.min(tavan, base * paceBy(id) * drum), on: id === v.nitelik })) } };
    }
  },

  /* ==================== AYNA ==================== */
  {
    id: 'duello', grup: 'rakip', ico: 'ayna', ad: 'Ayna\'nın canı', ne: 'Güçlendikçe Ayna ne kadar dayanıklı olur?', islev: ['duel.mirrorGrowth', 'duel.mightOf', 'duel.cutRate', 'duel.duelPlan', 'duel.tierOf'],
    ayar: [tier, level('namlu'), level('kabza'), points('vur'), agirlik], bas: s => ({ kademe: Math.min(LADDER.length, s.ayna.gecti + 1), ...fromSave(s, 'namlu', 'kabza', 'p_vur', 'agirlik') }),
    hesap(v) {
      const kit = gearOf(v), i = v.kademe - 1, might = mightOf(kit).dmg, zincir = [ilk('Ayna', ROLES.ayna.hp, 0), carp(LADDER[i].ad, LADDER[i].can), carp('Kesme gücün', might ** DUEL.bend)], x = total(zincir), bare = ROLES.ayna.hp * LADDER[i].can;
      return { zincir, birim: 'can', yani: might > 1.01 ? `Çıplak takıma göre ${tr(might)} kat sert kesiyorsun, Ayna ise ${tr(x / bare)} kat dayanıklı: aradaki fark senindir.` : 'Ayna\'nın gücü takımından okunur; bölümünden değil.', motor: { ad: 'Doğan Ayna\'nın canı', beklenen: x, olculen: lab.measureMirror(kit, i).hp, pay: 0.01 }, cizim: { tip: 'sira', ad: 'Kademe kademe canı', kutu: LADDER.map((t, k) => ({ ad: t.ad, x: x / LADDER[i].can * t.can, on: k === i })).filter((_, k) => (i < 6 ? k < 6 : [0, 5, i, LADDER.length - 1].includes(k))) } };
    }
  },
  {
    id: 'goz', grup: 'rakip', ico: 'hedef', ad: 'Ayna\'nın gözü', ne: 'Hamleni gördüğünde kaçmaya ne kadar vakti kalır?', islev: ['mirror.look', 'mirror.read', 'mirror.threat', 'mirror.react', 'mirror.mindOf'],
    ayar: [tier, sec('hamle', 'Hamlen', [['don', 'DÖN'], ['ulti', 'ULTİ']])], bas: s => ({ kademe: Math.min(LADDER.length, s.ayna.gecti + 1), hamle: 'ulti' }),
    hesap(v) {
      const b = mindAt(v.kademe - 1), don = v.hamle === 'don', all = don ? HERO.spin.windup + HERO.spin.active : WINDUP, zincir = [ilk(don ? 'Hazırlık ve dönüş' : 'Hazırlığın', all), cikar('Gecikmesi', b.see)], x = total(zincir);
      return { zincir, birim: 'sn', yani: `Gördüğüne ${pct(b.react)} olasılıkla atılır; ${b.dodge} hakkı vardır, biri ${sn(b.refill)} içinde dolar. Hakkı bitince vurulur.`, motor: { ad: 'Görünce kalan', beklenen: x, olculen: all - lab.measureSight(v.kademe - 1, v.hamle), pay: 0.035 }, cizim: { tip: 'zaman', parca: x > 0 ? [['izle', b.see], ['acik', x]] : [['izle', all]], ad: { izle: 'Henüz görmedi', acik: 'Gördü: kaçabilir' } } };
    }
  },

  /* ==================== KAZANÇ ==================== */
  {
    id: 'altin', grup: 'kazanc', ico: 'altin', ad: 'Altın', ne: 'Bir oda kaç altın verir?', islev: ['road.actGold', 'road.goldAt', 'road.share', 'unlock.earn', 'road.actOf', 'road.isBoss'],
    ayar: [bolum(), anahtar('tekrar', 'Daha önce geçtin')], bas: s => ({ tekrar: false, ...fromSave(s, 'bolum') }),
    hesap(v) {
      const c = CURVES.gold, act = actOf(v.bolum), boss = isBoss(v.bolum), zincir = [ilk('Taban', c.base, 0), topla(`${act}. perde`, c.act * act, 0), carp(boss ? 'Boss payı' : 'Oda payı', boss ? c.boss : c.room), carp('Tekrar', v.tekrar ? c.again : 1)], x = goldAt(v.bolum, v.tekrar);
      return { zincir, birim: 'altın', yuvarla: true, yani: `Perdenin tamamı ${tr(actGold(act), 0)} altındır, ${pct(c.boss)} kadarını boss verir. Yenilsen de altın sende kalır.`, motor: { ad: 'Odada düşen altın', beklenen: x, olculen: roomPlan(v.bolum, v.tekrar ? OPEN : 0).coins.flat().reduce((a, b) => a + b, 0), pay: 0 }, cizim: { tip: 'egri', ad: 'Bölümlere göre altın', x: curve(OPEN, String), seri: [{ ad: 'Altın', renk: 'altin', y: curve(OPEN, n => goldAt(n, v.tekrar)) }], simdi: v.bolum - 1, uc: ['1', String(OPEN)] } };
    }
  },
  {
    id: 'bedel', grup: 'kazanc', ico: 'ors', ad: 'Dövme bedeli', ne: 'Sıradaki seviye kaç altın?', islev: ['forge.priceOf', 'forge.upgrade', 'forge.blocked', 'forge.spentOn', 'forge.takeApart'],
    ayar: [cubuk('seviye', 'Şimdiki seviye', 0, MAX_LEVEL - 1, n => `Sv. ${n}`)], bas: s => ({ seviye: Math.min(MAX_LEVEL - 1, s.demirci.seviye.namlu) }),
    hesap(v) {
      const late = v.seviye >= CORE, deep = v.seviye >= DEEP, { base, step } = deep ? PRICE.deep : late ? PRICE.late : PRICE, from = deep ? DEEP : late ? CORE : 0, k = v.seviye - from, zincir = [ilk(late ? `${from}. seviyeden sonra` : 'Taban', base, 0), topla(`${k} seviye`, step * k, 0)], s = freshSave(); s.enBolum = OPEN; s.altin = 1e5; s.kirik = 99; s.demirci.seviye.namlu = v.seviye; upgrade(s, 'namlu');
      const all = curve(MAX_LEVEL, n => priceOf(n - 1)), sum = all.reduce((a, b) => a + b, 0);
      return { zincir, birim: 'altın', yani: `Bir parçayı sonuna kadar dövmek ${tr(sum, 0)} altın tutar.${shardPrice(v.seviye) ? ` Bu eşik ayrıca ${shardPrice(v.seviye)} Kırık ister.` : ''} Sökersen hepsi geri gelir.`, motor: { ad: 'Keseden çıkan', beklenen: total(zincir), olculen: 1e5 - s.altin, pay: 0 }, cizim: { tip: 'sira', ad: 'Seviye seviye bedel', dar: true, kutu: all.map((x, i) => ({ ad: String(i + 1), x, on: i === v.seviye })) } };
    }
  },
  {
    id: 'sinir', grup: 'kazanc', ico: 'kilit', ad: 'Seviye sınırı ve puan', ne: 'Parçaları kaçıncı seviyeye dövebilirsin?', islev: ['forge.capOf', 'forge.opensAt', 'road.lastAct', 'mastery.pointsOf', 'save.clearRoom'],
    ayar: [cubuk('bolum', 'Geçtiğin bölüm', 0, OPEN)], bas: s => ({ bolum: s.enBolum }),
    hesap(v) {
      const act = lastAct(v.bolum), cap = capOf(v.bolum), points = pointsOf(v.bolum), s = freshSave(); for (let n = 1; n <= v.bolum; n++) clearRoom(s, n, 1);
      const at = (f, n) => f(n - 1);
      return { zincir: act <= PILOT / ACT ? [ilk('Açık perde', act, 0), carp('Perde başına', 2, 0), topla('Baştan', 1, 0)] : [ilk('İlk çağın sonu', CORE, 0), topla('Sonraki perdeler', act - PILOT / ACT, 0)], tavan: act <= PILOT / ACT ? CORE : MAX_LEVEL, birim: 'seviye', yani: `Ustalık puanın ${points}: ilk on perdenin her biri bir puan, sonra dokuz perdede bir. ${cap < MAX_LEVEL ? `Sıradaki seviye ${opensAt(cap + 1)}. bölüm açılınca gelir.` : 'Seviye sınırı kalktı.'}`, motor: { ad: 'Kaydın verdiği sınır', beklenen: cap, olculen: capOf(s.enBolum), pay: 0 }, cizim: { tip: 'egri', basamak: true, ad: 'Geçtiğin bölüme göre', x: curve(OPEN + 1, n => String(n - 1)), seri: [{ ad: 'Seviye sınırı', renk: 'altin', y: curve(OPEN + 1, n => at(capOf, n)), on: true }, { ad: 'Ustalık puanı', renk: 'sen', y: curve(OPEN + 1, n => at(pointsOf, n)), on: true }], simdi: v.bolum, uc: ['0', String(OPEN)] } };
    }
  },
  {
    id: 'gorev', grup: 'kazanc', ico: 'gorev', ad: 'Günlük Görevler', ne: 'Günün görevleri kaç altın verir?', islev: ['daily.taskGold', 'daily.bonusGold', 'daily.readyGold', 'daily.collectDaily'],
    ayar: [cubuk('perde', 'Ulaştığın perde', 1, ACTS), cubuk('biten', 'Biten görev', 0, 3)], bas: s => ({ perde: lastAct(s.enBolum), biten: 3 }),
    hesap(v) {
      const at = n => ({ enBolum: (n - 1) * ACT }), one = taskGold(at(v.perde)), zincir = [ilk('Bir görev', one, 0), carp('Biten', v.biten, 0), topla('Üçünün primi', v.biten === 3 ? bonusGold(at(v.perde)) : 0, 0)];
      return { zincir, birim: 'altın', yani: `Görev başına perdenin altınının ${pct(PRIZE.each)} kadarı, üçü bitince ${pct(PRIZE.all)} daha. Yol uzadıkça ödül de büyür.`, motor: { ad: 'Kesene giren', beklenen: total(zincir), olculen: lab.measureDaily(v.perde, v.biten), pay: 0 }, cizim: { tip: 'egri', ad: 'Perdelere göre bir günün altını', x: curve(ACTS, n => String(n)), seri: [{ ad: 'Altın', renk: 'altin', y: curve(ACTS, n => taskGold(at(n)) * v.biten + (v.biten === 3 ? bonusGold(at(n)) : 0)) }], simdi: v.perde - 1, uc: ['1', String(ACTS)] } };
    }
  },
  {
    id: 'kirik', grup: 'kazanc', ico: 'kirik', ad: 'Kırık', ne: 'Kaç günde kaç Kırık birikir?', islev: ['duel.shardsFor', 'duel.winDuel', 'duel.rollDuel', 'duel.dailyCap', 'day.turnDay'],
    ayar: [cubuk('kademe', 'Yenebildiğin kademe', 0, LADDER.length, n => (n ? LADDER[n - 1].ad : 'Yok')), cubuk('gun', 'Sonraki gün', 0, 30), anahtar('kitap', 'İkinci Kitap')], bas: s => ({ kademe: Math.max(1, s.ayna.gecti), gun: 7, kitap: s.hikaye.kitap === 2 }),
    hesap(v) {
      const all = LADDER.slice(0, v.kademe).reduce((a, t) => a + t.odul, 0), most = v.kitap ? DUEL.dailyLate : DUEL.daily, daily = Math.min(most, all), zincir = [ilk('İlk zaferler', all * DUEL.first, 0), topla(`${v.gun} gün × ${daily}`, daily * v.gun, 0)];
      return { zincir, birim: 'Kırık', yani: `Kırık yalnızca Ayna Düellosu'ndan gelir: ilk zafer iki kat ve sınırsız, sonra her kademe günde bir kez, hepsi birlikte günde en çok ${most}.${v.kitap ? '' : ` İkinci Kitap'ta bu tavan ${DUEL.dailyLate} olur.`}`, motor: { ad: 'Kesede biriken', beklenen: total(zincir), olculen: lab.measureShards(v.kademe, v.gun, v.kitap), pay: 0 }, cizim: { tip: 'egri', ad: 'Günlere göre Kırık', x: curve(31, n => String(n - 1)), seri: [{ ad: 'Kırık', renk: 'altin', y: curve(31, n => all * DUEL.first + daily * (n - 1)) }], simdi: v.gun, uc: ['0', '30'] } };
    }
  },
  {
    id: 'ocak', grup: 'kazanc', ico: 'oz', ad: 'Yasak Ocak', ne: 'Bu bölüme kadar kaç Çatlak Özü birikir, kaç kademe kırar?', islev: ['embers.shardsOf', 'embers.forgeEmber', 'embers.emberBlocked', 'embers.shardsLeft'],
    ayar: [cubuk('bolum', 'Geçtiğin bölüm', GATE, OPEN, String, ACT)], bas: s => ({ bolum: Math.max(550, Math.floor(s.enBolum / ACT) * ACT) }),
    hesap(v) {
      const acts = (v.bolum - GATE) / ACT, m = lab.measureEmber(v.bolum), zincir = [ilk('Geçilen perde', acts, 0), topla('Büyük bossun ikinci özü', Math.floor(acts / 5), 0), topla(`${EXTRA.at}. bölümün hesaplaşması`, v.bolum >= EXTRA.at ? EXTRA.oz : 0, 0)], all = COST.oz.reduce((a, b) => a + b, 0) * EMBER_PARTS.length;
      return { zincir, birim: 'öz', yani: `Bununla ${CRACKS * EMBER_PARTS.length} kademenin ${m.kademe} tanesi kırılır. Hepsi ${all} öz ister; son kademenin özü ${curve(OPEN / ACT, a => a * ACT).find(n => shardsOf(n) >= all)}. bölümde tamamlanır.`, motor: { ad: 'Kesede biriken', beklenen: total(zincir), olculen: m.oz, pay: 0 }, cizim: { tip: 'egri', ad: 'Bölümlere göre öz', x: curve(51, i => `Bölüm ${GATE + i * ACT}`), seri: [{ ad: 'Öz', renk: 'altin', y: curve(51, i => shardsOf(GATE + i * ACT)) }], simdi: acts, uc: [String(GATE), String(OPEN)] } };
    }
  },
  {
    id: 'vitrin', grup: 'sen', ico: 'vitrin', ad: 'Vitrin', ne: 'Görünüşün üçüncü vuruşun hasarını değiştirir mi?', islev: ['showcase.styleOf', 'gear.gearOf', 'styles.traceOf', 'effects.glitter'],
    ayar: [piece('iz'), piece('parilti'), piece('amblem'), level('namlu')], bas: s => ({ iz: s.vitrin.secili.iz, parilti: s.vitrin.secili.parilti, amblem: s.vitrin.secili.amblem, ...fromSave(s, 'namlu') }),
    hesap(v) {
      const kit = gearOf(v), zincir = [ilk('Üçüncü vuruş', kit.swing[2].dmg), ...['iz', 'parilti', 'amblem'].map(k => carp(SHELVES[k].liste[v[k]].ad, 1))], x = total(zincir);
      return { zincir, birim: 'hasar', yani: 'Hayır: üç görünüş de çarpanı 1\'de bırakır. Vitrin\'i yalnızca çizim okur, savaşın haberi olmaz.', motor: { ad: 'Bu görünüşle vurunca', beklenen: x, olculen: lab.measureStyle(kit, v), pay: 0.01 }, cizim: { tip: 'sira', ad: 'İz değişince aynı vuruş', kutu: Object.entries(SHELVES.iz.liste).map(([id, p]) => ({ ad: p.ad, x: lab.measureStyle(kit, { iz: id }), on: id === v.iz })) } };
    }
  }
]);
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
