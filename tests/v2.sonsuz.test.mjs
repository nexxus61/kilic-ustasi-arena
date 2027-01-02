/* ============================================================================
 * tests/v2.sonsuz.test.mjs — Sonsuz Çember: finalsiz açılmaz, sonsuza dek kararlı büyür, gücü dışarı sızmaz, Mühür Taşı ölümden tam o ana döndürür.
 * Çalıştırma: node --test
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRandom } from '../v2/js/core/geometry.js';
import { ULTIS } from '../v2/js/core/ulti.js';
import { ELEMENTS } from '../v2/js/core/runes.js';
import { COSTUMES } from '../v2/js/core/costumes.js';
import { cleanMoment, momentOf, openMoment, takeMoment } from '../v2/js/core/moment.js';
import { ROLES, axesAt } from '../v2/js/core/tuning.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { hitEnemy, kill } from '../v2/js/core/combat.js';
import { LIMIT, bounded, formatBig, rise } from '../v2/js/core/big.js';
import { CIRCLE, MUTATIONS, ageOfWave, breakStone, buyPower, clearWave, endlessChief, endlessOpen, endlessRoom, endlessSetup, fallRun, freshEndless, isThreshold, leaveRun, openRun, ozOf, sealBlock, sealPrice, sealStone } from '../v2/js/core/endless.js';
import { NEUTRAL, getEndlessEndingProfile } from '../v2/js/core/endless-ending.js';
import { POWERS, POWER_IDS, VOID, costOf, effectOf, freshPower, rearm, voidKit } from '../v2/js/core/void.js';
import { HAZARDS, HAZARD_RULES } from '../v2/js/core/hazards.js';
import { ENDINGS, chooseHero, seeScene } from '../v2/js/core/story.js';
import { ACTS, actPlan } from '../v2/js/core/road.js';
import { SCHEMA, freshSave, openSave } from '../v2/js/core/save.js';
import { testSave } from '../v2/js/core/testbed.js';
import { gearOf } from '../v2/js/core/gear.js';
import { dropRun, grant, plantStone, smashStone, toWave } from '../v2/js/atlas/admin.js';

const read = f => readFileSync(new URL(`../v2/js/${f}`, import.meta.url), 'utf8'), copy = x => JSON.parse(JSON.stringify(x));
const born = hero => { const s = freshSave(); chooseHero(s, hero, ''); seeScene(s, 'acilis'); return s; };
const ENDED = Object.fromEntries(['alaz', 'sera'].map(hero => [hero, testSave(born(hero), { bolum: 1000, kahraman: hero, tam: true, son: 'affet' })])), hero = (id = 'alaz') => copy(ENDED[id]);
const climb = (s, to) => { const run = openRun(s); while (run.dalga < to) clearWave(s, run.dalga + 1, 1); return run; };
const finite = (o, where = '') => { if (typeof o === 'number') assert.ok(Number.isFinite(o), `${where}: ${o}`); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) finite(v, `${where}.${k}`); };
const WAVES = [1, 2, 9, 10, 25, 49, 50, 100, 250, 999, 1000, 5000, 100000, 1000000];

/* ==================== BÜYÜK SAYI ==================== */
test('büyük sayı: kısaltma okunur, sınırda taşmaz, bozuk değer sıfır olur', () => {
  for (const [n, t] of [[0, '0'], [950.9, '950'], [1000, '1K'], [12400, '12.4K'], [999949, '999K'], [3.8e6, '3.8M'], [1.2e9, '1.2B'], [4.5e12, '4.5T']]) assert.equal(formatBig(n), t);
  for (const x of [NaN, Infinity, -Infinity, -5, undefined, null, '9', 1e308]) { assert.doesNotMatch(formatBig(x), /NaN|Infinity|undefined/); assert.ok(Number.isFinite(bounded(x)) && bounded(x) >= 0 && bounded(x) <= LIMIT); }
  for (let e = 0; e <= 300; e++) assert.match(formatBig(1.23 * 10 ** e), /^[\d.]+(K|M|B|T|Q[ai]|S[xp]|Oc|No|Dc|e\d+)?$/); assert.ok(Number.isFinite(rise(1.2, 1e9)) && Number.isFinite(rise(1.2, Infinity)) && Number.isFinite(rise(1.2, NaN)));
});

/* ==================== ZORLUK ==================== */
test('dalga yalnızca numarasından kurulur: aynı dalga herkese aynıdır, güce ve finale bakmaz', () => {
  for (const n of WAVES) assert.deepEqual(endlessRoom(n), endlessRoom(n));
  const weak = hero(), strong = hero(); openRun(weak); openRun(strong).guc.celik = 500; assert.deepEqual(endlessSetup(weak, gearOf(weak)).plan.rooms, endlessSetup(strong, gearOf(strong)).plan.rooms);
});
test('can, hasar ve denge sonsuza dek katlanır; milyonuncu dalgada bile NaN veya Infinity yoktur', () => {
  let last = null; for (const n of WAVES) { const { growth } = endlessRoom(n); finite(endlessRoom(n), `dalga ${n}`); if (last) for (const k of ['hp', 'poise']) assert.ok(growth[k] >= last[k], `${k} ${n}`); last = growth; }
  for (let n = 1; n < 300; n++) { const a = endlessRoom(n).growth, b = endlessRoom(n + 1).growth; assert.ok(b.hp > a.hp * 1.05, `${n}`); } assert.ok(endlessRoom(100).growth.hp > 1e4 * endlessRoom(1).growth.hp);
});
test('beceri baskısı artar ama kaçış süresi insanın tepkisinin altına inmez; ekrandaki kalabalık sınırlıdır', () => {
  const easy = endlessRoom(1).axes, hard = endlessRoom(400).axes; assert.ok(hard.rest < easy.rest && hard.gap < easy.gap && hard.attackers > easy.attackers && hard.speed > easy.speed);
  for (const n of WAVES) { const r = endlessRoom(n); assert.ok(r.axes.lock >= axesAt(1).lock, `${n}: kilit`); assert.ok(r.axes.speed <= CIRCLE.hiz); assert.ok(r.waves.every(w => w.length <= CIRCLE.govde && w.every(x => ROLES[x])), `${n}: kalabalık`); assert.ok(r.traps.length <= 3); }
});
test('elit mutasyonlar beş tanedir, dalgayla sıklaşır; karma dalgalarda farklı rakipler bir aradadır', () => {
  assert.deepEqual(Object.values(MUTATIONS).map(([, ad]) => ad), ['Zırhlı', 'Hızlı', 'Patlayıcı', 'Çifte Saldırı', 'Kalkanlı']); const marked = (from, to) => { let m = 0, all = 0; for (let n = from; n <= to; n++) for (const x of (endlessRoom(n).marks || []).flat()) { all++; m += !!x; } return m / Math.max(1, all); };
  assert.equal(endlessRoom(1).marks, null); assert.ok(marked(4, 20) > 0.05 && marked(80, 120) > marked(4, 20)); const seen = new Set(); for (let n = 1; n < 120; n++) for (const x of (endlessRoom(n).marks || []).flat()) if (x) seen.add(x); assert.deepEqual([...seen].sort(), Object.values(MUTATIONS).map(([id]) => id).sort());
  let mixed = 0; for (let n = 11; n < 60; n++) mixed += new Set(endlessRoom(n).waves.flat()).size > 1; assert.ok(mixed > 35);
});
test('arena ve tehlike döner: 5 dalgada bir çağ değişir, 50\'den sonra iki çağın tehlikesi sırayla gelir ve sıklaşır; tabanı aşılmaz', () => {
  assert.deepEqual(Array.from({ length: 11 }, (_, i) => ageOfWave(i * 5 + 1)), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1]);
  for (const n of WAVES) { const { ids, pace, force } = endlessRoom(n).hazards; assert.equal(HAZARDS[ids[0]].cag, ageOfWave(n)); assert.equal(new Set(ids).size, n >= 50 ? 2 : 1, `${n}`); assert.ok(pace <= CIRCLE.tehlike[1] && force * 0.12 <= HAZARD_RULES.most + 0.01); } assert.ok(endlessRoom(80).hazards.pace > endlessRoom(5).hazards.pace);
});
test('Eşik Odası her 10. dalgadır: yirmi büyük boss sırayla, sonra Taçlı yankıları; hikâyenin Sevgilisi burada sahne açmaz', () => {
  for (let n = 1; n <= 60; n++) { assert.equal(isThreshold(n), n % 10 === 0); assert.equal(!!endlessRoom(n).chief, n % 10 === 0); } const first = Array.from({ length: 20 }, (_, i) => endlessChief((i + 1) * 10)); assert.equal(new Set(first.map(c => c.ad.replace('Taçlı ', ''))).size, 20);
  assert.ok(first.some(c => c.yanki) && first.some(c => !c.yanki)); for (let k = 21; k < 60; k++) assert.ok(endlessChief(k * 10).yanki); for (let k = 1; k < 60; k++) assert.ok(!endlessChief(k * 10).sevgili);
});

/* ==================== HİÇLİK GÜCÜ ==================== */
test('beş gücün üst seviyesi yoktur: her seviye bir öncekinden iyidir, bedeli artar ve hiçbir sayı bozulmaz', () => {
  assert.deepEqual(POWER_IDS, ['celik', 'tempo', 'zirh', 'yanki', 'akis']); const worth = { celik: e => e.hasar, tempo: e => e.hiz * (1 + e.yanki), zirh: e => e.can * (1 + e.kalkan), yanki: e => e.kritik + e.sok + e.patlama, akis: e => e.oz + e.sans + e.kure };
  for (const id of POWER_IDS) { let last = 0, price = 0; for (let n = 0; n <= 300; n++) { const v = worth[id](effectOf({ ...freshPower(), [id]: n })), c = costOf(id, n); assert.ok(v > last, `${id} ${n}`); assert.ok(c > price, `${id} bedeli ${n}`); last = v; price = c; } assert.ok(POWERS[id].ad); }
  const kit = gearOf(hero()); for (const n of [1000, 100000, 1000000]) { const guc = Object.fromEntries(POWER_IDS.map(id => [id, n])); finite(effectOf(guc), `${n}`); finite(voidKit(kit, guc), `kit ${n}`); for (const id of POWER_IDS) finite(costOf(id, n), id); }
});
test('Kırık Tempo gözün izlediği hızda durur, üstü yankı vuruşu olur', () => {
  const at = n => effectOf({ ...freshPower(), tempo: n }); assert.equal(at(500).hiz, VOID.fast); assert.ok(at(500).yanki > at(100).yanki && at(100).yanki > 0); assert.equal(at(2).yanki, 0);
  const kit = gearOf(hero()), fast = voidKit(kit, { ...freshPower(), tempo: 1e5 }); kit.swing.forEach((s, i) => assert.ok(fast.swing[i].windup >= s.windup / VOID.fast - 1e-9)); assert.ok(fast.dash.rest >= kit.dash.rest / VOID.fast - 1e-9); assert.equal(fast.dash.safe, kit.dash.safe, 'dokunulmazlık değişmez');
});
test('en büyük sayılarla savaş yürür: canlar, darbeler ve kalkan sonlu kalır', () => {
  for (const [n, lv] of [[10, 0], [57, 60], [250, 230], [5000, 4000], [1000000, 1000000]]) for (const id of ['alaz', 'sera']) {
    const s = hero(id), run = openRun(s); run.dalga = n - 1; run.guc = Object.fromEntries(POWER_IDS.map(k => [k, lv])); const w = createBattle({ ...endlessSetup(s, gearOf(s)), seed: 3 }); let k = 0; const input = { move: () => ({ x: Math.cos(k / 30), y: Math.sin(k / 30) }), held: () => true, consume: a => k % 50 === 0 && a !== 'atil' || k % 77 === 0 };
    for (; k < 60 * 8 && !isOver(w); k++) { step(w, input); if (k % 60 === 0) rearm(w); finite([w.hero.x, w.hero.y, w.hero.hp, w.hero.hpMax, w.hero.shield, w.gold, w.loot, ...w.enemies.flatMap(e => [e.x, e.y, e.hp, e.hpMax, e.poise])], `${id} ${n}`); for (const e of w.events) finite({ dmg: e.dmg ?? 0, amount: e.amount ?? 0 }, e.type); w.events.length = 0; }
  }
});
test('Hiçlik Zırhı her dalgada kalkanı yeniler; Tutulma Yankısı ve küre yalnızca Çember\'de doğar', () => {
  const s = hero(), run = openRun(s); run.guc = { ...run.guc, zirh: 5, yanki: 5, akis: 400 }; const w = createBattle({ ...endlessSetup(s, gearOf(s)), seed: 4 }), still = { move: () => ({ x: 0, y: 0 }), held: () => false, consume: () => false }; step(w, still); assert.ok(w.hero.shield >= w.hero.hpMax * effectOf(run.guc).kalkan * 0.99);
  let orb = 0; for (let i = 0; i < 60 * 20 && !orb; i++) { step(w, still); for (const e of w.enemies) if (e.state !== 'dead' && e.state !== 'spawn') kill(w, e, 'vur'); orb = w.orbs.length; w.hero.hp = w.hero.hpMax; } assert.ok(orb > 0, 'küre');
  const before = w.hero.kit.base.dmg; Object.assign(w.hero, { x: w.orbs[0].x, y: w.orbs[0].y }); step(w, still); assert.ok(w.hero.kure > 0 && w.hero.kit.base.dmg > before * 1.2, 'küre güçlendirir');
});

/* ==================== TAM İZOLASYON ==================== */
test('sızıntı yok: en uç Çember gücü yolun, Ayna\'nın ve antrenmanın takımını bir bit değiştirmez', () => {
  for (const id of ['alaz', 'sera']) { const clean = hero(id), mad = hero(id); mad.sonsuz = { ...freshEndless(), kosu: { dalga: 990, guc: Object.fromEntries(POWER_IDS.map(k => [k, 9999])), oz: 1e200, kul: 999, can: 1 } }; assert.deepEqual(gearOf(mad), gearOf(clean)); }
  const kit = gearOf(hero()), kept = JSON.stringify(kit); voidKit(kit, Object.fromEntries(POWER_IDS.map(k => [k, 50]))); assert.equal(JSON.stringify(kit), kept, 'yoldaki takım kopyalanır, değişmez');
  const files = d => readdirSync(new URL(`../v2/js/${d}`, import.meta.url), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(`${d}${e.name}/`) : [`${d}${e.name}`])), users = f => files('').filter(x => !x.startsWith('atlas') && new RegExp(`from '[^']*/${f}\\.js'`).test(read(x))).sort();
  assert.deepEqual(users('void'), ['core/battle.js', 'core/endless.js', 'core/moment.js', 'endless-room.js']); assert.deepEqual(users('endless'), ['core/save.js', 'core/sources.js', 'endless-room.js']); assert.deepEqual(users('sources'), ['purse.js']); /* sources.js sıradaki dalganın kazancını yalnızca + penceresine yazar; savaş onu hiç tanımaz */ assert.match(read('core/battle.js'), /if \(plan\.sonsuz\) joinVoid\(w\)/); assert.match(read('core/battle.js'), /if \(w\.plan\.sonsuz\) stepVoid/);
  for (let act = 1; act <= ACTS; act++) assert.equal(actPlan(act).sonsuz, undefined);
});
test('Çember yola hiçbir şey yazmaz: altın, takım, ilerleme, görev ve DNA koşudan sonra aynıdır', () => {
  const s = hero(), kept = copy({ ...s, sonsuz: null }); climb(s, 34); s.sonsuz.kosu.oz = 1e9; for (const id of POWER_IDS) for (let i = 0; i < 9; i++) buyPower(s, id); s.sonsuz.kosu.dalga = 40; sealStone(s); fallRun(s); breakStone(s); assert.deepEqual(copy({ ...s, sonsuz: null }), kept);
  assert.doesNotMatch(read('endless-room.js'), /\.altin|\.kirik\b|clearRoom|earn\(|quests|learnDna|enBolum/);
});

/* ==================== MÜHÜR TAŞI ==================== */
test('Çember finalsiz kapalıdır; bozuk veya erken kayıt onarımda kapanır', () => {
  assert.equal(endlessOpen(born('alaz')), false); for (const id of Object.keys(ENDINGS)) { const s = testSave(born('sera'), { bolum: 1000, kahraman: 'sera', son: id }); assert.equal(endlessOpen(s), true, id); }
  const early = born('alaz'); early.sonsuz = { ...freshEndless(), sonsuzEnYuksekDalga: 90, tas: { dalga: 90, guc: {}, oz: 1, kul: 1 } }; assert.deepEqual(openSave(early).save.sonsuz, freshEndless());
  const old = hero(); delete old.sonsuz; old.v = SCHEMA - 1; const up = openSave(old).save; assert.deepEqual(up.sonsuz, freshEndless()); assert.equal(up.enBolum, 1000);
  for (const bad of [null, 7, 'x', [], { kosu: 5, tas: 'a' }, { kosu: { dalga: NaN, guc: { celik: Infinity }, oz: -4 }, tas: { dalga: 13, guc: null } }, { sonsuzBoss: NaN, tas: { dalga: 20, oz: Infinity } }]) { const s = hero(); s.sonsuz = bad; const x = openSave(s).save.sonsuz; finite(x, 'onarım'); assert.ok(!x.tas || x.tas.dalga >= 1); }
});
test('taş her dalgada çakılır (eşik beklenmez); tektir; ileri taşımak Kül Mührü ister, geri alınmaz; kayıt onarımı eşik dışındaki taşı korur', () => {
  for (const n of [1, 2, 7, 13, 24, 99]) { const s = hero(); assert.equal(sealBlock(s), 'bos', 'hiç dalga geçilmedi'); assert.equal(sealStone(s), false); openRun(s); assert.equal(sealBlock(s), 'bos'); climb(s, n); assert.equal(isThreshold(n), false); assert.equal(sealBlock(s), '', `${n}`); assert.ok(sealStone(s), `${n}`); assert.equal(openSave(copy(s)).save.sonsuz.tas.dalga, n); climb(s, n + 3); assert.deepEqual(fallRun(s), { tas: true, dalga: n }); assert.equal(endlessSetup(s, gearOf(s)).plan.rooms[0].bolum, n + 1, 'ölünce taşın dalgasından sürer'); }
  const s = hero(); climb(s, 10); assert.equal(sealPrice(s), 0, 'ilk çakış bedava'); assert.ok(sealStone(s)); assert.equal(sealBlock(s), 'burada'); assert.equal(sealStone(s), false);
  climb(s, 16); s.sonsuz.kosu.kul = sealPrice(s) - 1; assert.equal(sealBlock(s), 'kul'); assert.equal(sealStone(s), false); assert.equal(s.sonsuz.tas.dalga, 10, 'yetmeyen bedel eski taşı bozmaz'); s.sonsuz.kosu.kul = sealPrice(s) + 1; assert.ok(sealStone(s)); assert.equal(s.sonsuz.tas.dalga, 16); assert.equal(s.sonsuz.kosu.kul, 1); assert.equal(s.sonsuz.tas.kul, 1, 'ödenen mühür ölünce geri gelmez');
});
test('taş varken ölüm: tam o ana dönülür (dalga, bütün güç seviyeleri, öz, mühür); sonrası silinir, kaç kez ölünürse ölünsün taş aynı kalır', () => {
  const s = hero(); climb(s, 10); s.sonsuz.kosu.oz = 5e5; buyPower(s, 'celik'); buyPower(s, 'yanki'); sealStone(s); const { can: _, an: __, ...moment } = copy(s.sonsuz.kosu), stone = copy(s.sonsuz.tas); assert.deepEqual(stone, moment);
  for (let life = 0; life < 4; life++) { climb(s, 17 + life); for (let i = 0; i < 6; i++) buyPower(s, POWER_IDS[i % 5]); leaveRun(s, 0.2); assert.notDeepEqual(s.sonsuz.kosu.guc, moment.guc); assert.deepEqual(fallRun(s), { tas: true, dalga: 10 }); assert.deepEqual(s.sonsuz.kosu, { ...moment, can: 1, an: null }); assert.deepEqual(s.sonsuz.tas, stone, 'taş koşuyla bağlı değildir'); const again = openSave(copy(s)).save; assert.deepEqual(again.sonsuz, s.sonsuz, 'yenilenen sayfada da aynı'); }
});
test('taş yokken ölüm: 1. dalgadan ve sıfır güçle başlanır; rekorlar iki ölümde de kalır', () => {
  const s = hero(); climb(s, 37); s.sonsuz.kosu.oz = 1e6; for (let i = 0; i < 12; i++) buyPower(s, 'celik'); assert.deepEqual(fallRun(s), { tas: false, dalga: 0 }); assert.equal(s.sonsuz.kosu, null); assert.deepEqual(openRun(s), { dalga: 0, guc: freshPower(), oz: 0, kul: 0, can: 1, an: null }); assert.equal(endlessSetup(s, gearOf(s)).plan.rooms[0].bolum, 1);
  const best = () => [s.sonsuz.sonsuzEnYuksekDalga, s.sonsuz.sonsuzBoss, s.sonsuz.muhurTasiCakmadanEnYuksekDalga]; assert.deepEqual(best(), [37, 3, 37]); climb(s, 20); sealStone(s); climb(s, 52); fallRun(s); assert.deepEqual(best(), [52, 8, 37], 'taş çakıldıktan sonrası taşsız rekora sayılmaz'); breakStone(s); assert.deepEqual(best(), [52, 8, 37]); assert.deepEqual([s.sonsuz.kosu, s.sonsuz.tas], [null, null]);
});
test('bir dalga bir kez öder; çıkıp dönmek canı doldurmaz; eşik dinlendirir ve daha çok verir', () => {
  const s = hero(); openRun(s); assert.ok(clearWave(s, 1, 0.4).oz > 0); assert.deepEqual(clearWave(s, 1), { oz: 0, kul: 0, rekor: false }); assert.deepEqual(clearWave(s, 7), { oz: 0, kul: 0, rekor: false }); assert.equal(s.sonsuz.kosu.can, 0.4); assert.equal(endlessSetup(s, gearOf(s)).life, 0.4);
  climb(s, 9); s.sonsuz.kosu.can = 0.1; const win = clearWave(s, 10, 0.1); assert.equal(s.sonsuz.kosu.can, 1); assert.ok(win.kul >= 1 && win.oz > 2 * ozOf(9, freshPower())); assert.ok(ozOf(5, { ...freshPower(), akis: 10 }) > ozOf(5, freshPower()) * 2);
});

/* ==================== FİNAL KANCASI ve ADMIN ==================== */
test('final kancası: dört final yalnızca rozet ve renk taşır, bütün çarpanlar 1\'dir; motor profili her odada okur', () => {
  const looks = Object.keys(ENDINGS).map(id => { const p = getEndlessEndingProfile(id); assert.equal(p.id, id); assert.ok(p.ad && p.rozet && /^#[0-9a-f]{6}$/.test(p.renk)); assert.deepEqual(p.carpan, NEUTRAL); assert.ok(Object.values(p.carpan).every(v => v === 1)); assert.deepEqual(endlessRoom(33, p), endlessRoom(33)); return p.rozet + p.renk; }); assert.equal(new Set(looks).size, 4);
  for (const x of [null, undefined, '', 'yok', '__proto__']) assert.deepEqual(getEndlessEndingProfile(x).carpan, NEUTRAL); const hard = { ...getEndlessEndingProfile('infaz'), carpan: { ...NEUTRAL, can: 2, tehlike: 0.5 } }, a = endlessRoom(12), b = endlessRoom(12, hard); assert.ok(Math.abs(b.growth.hp / a.growth.hp - 2) < 1e-9 && b.hazards.pace < a.hazards.pace, 'kanca bağlıdır: ileride yalnızca profil değişir');
  const s = hero(); openRun(s); assert.equal(endlessSetup(s, gearOf(s)).plan.sonsuz.ending.id, 'affet');
});
test('Admin: kilidi aşar, dalgaya ışınlar, öz ve mühür verir, taşı çakar, ölümü oyunun kuralıyla dener', () => {
  let s = toWave(born('alaz'), 30); assert.ok(endlessOpen(s)); for (const n of [10, 30, 50, 100, 250]) { s = toWave(s, n); assert.equal(s.sonsuz.kosu.dalga, n - 1); assert.ok(s.sonsuz.kosu.guc.celik > 0); } s = toWave(s, 47, false); assert.deepEqual(s.sonsuz.kosu.guc, freshPower());
  s = grant(s, 1000, 10); s = plantStone(s); assert.equal(s.sonsuz.tas.dalga, 46, 'eşiğe inmeden, olduğu dalgada'); const at = s.sonsuz.tas; s = grant(s, 5e6, 3); s = dropRun(s); assert.deepEqual(s.sonsuz.kosu, { ...at, can: 1, an: null }); assert.equal(plantStone(s), null); s = dropRun(smashStone(s)); assert.deepEqual([s.sonsuz.kosu, s.sonsuz.tas], [null, null]);
});
test('dalga geçince savaş aynı koşuda sürer: sıradaki dalga plandan doğar, alınan güç hemen işler', () => {
  const s = hero(), run = openRun(s); const w = createBattle({ ...endlessSetup(s, gearOf(s)), seed: 9 }), still = { move: () => ({ x: 0, y: 0 }), held: () => false, consume: () => false }, seen = [];
  for (let i = 0; i < 60 * 90 && seen.length < 3; i++) { step(w, still); w.hero.hp = w.hero.hpMax; for (const e of w.enemies) if (e.state !== 'dead' && e.state !== 'spawn') hitEnemy(w, e, { dmg: 1e9, poise: 0, push: 0, x: 0, y: 0, kind: 'boss', through: true }); for (const e of w.events) if (e.type === 'temiz') { clearWave(s, w.plan.rooms[w.room].bolum); seen.push(run.dalga); run.guc.celik++; const d = w.hero.kit.base.dmg; rearm(w); assert.ok(w.hero.kit.base.dmg > d); } w.events.length = 0; } assert.deepEqual(seen, [1, 2, 3]);
});

/* ==================== TAM ANLIK DEVAM ==================== */
/* Rastgele ama tekrarlanan oyuncu: vurur, kaçar, döner, ultisini basar. Kendi zarı vardır ki iki savaş aynı eli görsün. */
const player = seed => { const R = createRandom(seed); let x = 0, y = 0, act = ''; return { move: () => ({ x, y }), held: a => a === 'vur', consume(a) { if (a !== act) return false; act = ''; return true; }, think() { if (R() < 0.06) { const a = R() * 6.283; x = Math.cos(a); y = Math.sin(a); } if (R() < 0.05) act = ['vur', 'atil', 'don', 'ulti'][R() * 4 | 0]; } }; };
/* Savaşın bütün kuralları: ekranın geçici alanları, olay kuyruğu ve takımın nesnesi dışında her şey */
const ghost = w => JSON.stringify(w, (k, v) => (k.endsWith('_') || ['events', 'news', 'plan', 'rooms', 'kit', 'cfg', 'move', 'hooks', 'c', 'axes'].includes(k) ? undefined : v instanceof Set ? [...v] : typeof v === 'function' ? v.mark?.() : k === 'owner' ? v.id : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));
/* İlk ayrılan yeri gösterir: bütün dünyayı basmak okunmaz. */
const same = (a, b, where) => { const x = ghost(a), y = ghost(b); if (x === y) return; let i = 0; while (x[i] === y[i]) i++; assert.fail(`${where}: …${x.slice(Math.max(0, i - 90), i + 40)} ≠ …${y.slice(Math.max(0, i - 20), i + 40)}`); };
const roused = (id, costume, i = 0) => { const s = hero(id); s.kostum.acik = Object.keys(COSTUMES); s.kostum.secili = costume; for (const n of Object.keys(s.kostum.uyanis)) s.kostum.uyanis[n] = 3; for (const n of Object.keys(s.runler.asim)) s.runler.asim[n] = 3; for (const n of Object.keys(s.ulti.yemin)) s.ulti.yemin[n] = 3; const ultis = Object.keys(ULTIS), els = Object.keys(ELEMENTS); s.ulti.secili = ultis[i % ultis.length]; s.runler.yuva = s.runler.yuva.map((_, k) => els[(i + k) % els.length]); return s; };
test('anlık devam: dalganın ortasında yazılan savaş JSON\'dan açılınca aynı elle bir adım bile ayrılmaz (konum, can, kalkan, ulti, sersemleme, mermi, tuzak, tehlike)', () => {
  const seen = new Set(); let moments = 0;
  for (const [i, [who, costume, wave]] of [['alaz', 'kizil', 3], ['sera', 'simya', 12], ['alaz', 'gece', 20], ['sera', 'kaftan', 27], ['alaz', 'dag', 44], ['sera', 'sur', 58], ['alaz', 'simya', 90]].entries()) {
    const s = roused(who, costume, i); openRun(s).dalga = wave - 1; for (const id of POWER_IDS) s.sonsuz.kosu.guc[id] = wave; const begin = () => createBattle({ ...endlessSetup(s, gearOf(s)), seed: 77 + i }), w = begin(), hand = player(500 + i);
    for (let n = 0; n < 60 * 40; n++) {
      if (w.phase !== 'intro' && w.phase !== 'fight') break; w.hero.hp = Math.max(w.hero.hp, w.hero.hpMax * 0.3); for (const e of w.enemies) { seen.add(e.state); if (e.state === 'windup' && e.locked) seen.add('kilit'); } if (w.arrows.length) seen.add('ok'); if (w.hazard?.z) seen.add(`tehlike-${w.hazard.z.state}`); if (w.fields.length) seen.add('alan'); if (w.seals.length) seen.add('mühür'); if (w.orbs.length) seen.add('küre'); if (w.hero.kure > 0) seen.add('küre alındı'); if (w.hero.shield > 0) seen.add('kalkan'); seen.add(w.hero.act);
      if (n % 97 === 13 || n === 0) {
        const an = JSON.parse(JSON.stringify(takeMoment(w))), twin = begin(); assert.ok(openMoment(twin, an), `${costume} ${n}`); moments++; same(twin, w, `${costume} ${n}: açılan savaş aynı değil`);
        const a = player(n), b = player(n), other = begin(); openMoment(other, an); for (let k = 0; k < 90; k++) { a.think(); b.think(); step(twin, a); step(other, b); twin.events.length = other.events.length = 0; } same(twin, other, `${costume} ${n}: iki kez`); // kopya paylaşılmaz: aynı an iki kez açılır
        const c = player(n + 1), d = player(n + 1), live = begin(), kept = createBattle({ ...endlessSetup(s, gearOf(s)), seed: 77 + i }); openMoment(live, an); openMoment(kept, takeMoment(live)); for (let k = 0; k < 240; k++) { c.think(); d.think(); step(live, c); step(kept, d); live.events.length = kept.events.length = 0; if (k % 40 === 0) same(live, kept, `${costume} ${n} + ${k}`); }
      }
      hand.think(); step(w, hand); w.events.length = 0;
    }
  }
  assert.ok(moments > 60, `${moments}`); for (const x of ['spawn', 'roam', 'windup', 'kilit', 'strike', 'recover', 'stagger', 'dead', 'ok', 'tehlike-warn', 'tehlike-live', 'alan', 'küre', 'küre alındı', 'kalkan', 'swing', 'dash', 'spin', 'ulti']) assert.ok(seen.has(x), `${x} hiç denenmedi`);
});
/* Dalganın ortasına gelmiş koşu: kayıttaki gibi JSON'dan geçmiş an ve aynı koşudan kurulacak taze savaş */
function midway(wave = 20, steps = 60 * 9) {
  const s = hero(); openRun(s).dalga = wave - 1; const begin = () => createBattle({ ...endlessSetup(s, gearOf(s)), seed: 9 }), w = begin(), hand = player(3);
  for (let i = 0; i < steps; i++) { w.hero.hp = w.hero.hpMax * 0.6; w.hero.safe = 1; hand.think(); step(w, hand); w.events.length = 0; } assert.equal(w.phase, 'fight'); assert.ok(w.enemies.length);
  return { s, w, begin, an: JSON.parse(JSON.stringify(takeMoment(w))) };
}
test('anlık devam kayıttan geçer: menüye dönüş, yenileme ve kapanış aynı ana döner; dalga bitince, ölünce ve taş kırılınca an silinir', () => {
  const { s, w, an } = midway(), entry = w.entry; leaveRun(s, w.hero.hp / w.hero.hpMax, takeMoment(w)); assert.equal(s.sonsuz.kosu.dalga, 19, 'dalga geri düşmez');
  const back = openSave(copy(s)); assert.deepEqual(back.sorunlar, []); assert.deepEqual(back.save.sonsuz, s.sonsuz); assert.deepEqual(back.save.sonsuz.kosu.an, an);
  const set = endlessSetup(back.save, gearOf(back.save)), twin = createBattle({ ...set, seed: 4242 }); assert.ok(openMoment(twin, set.an)); same(twin, w, 'yeniden açılan oyun'); assert.equal(twin.entry, entry);
  const { can, rakip } = momentOf(set.an); assert.equal(can, w.hero.hp / w.hero.hpMax); assert.equal(rakip, w.enemies.filter(e => e.state !== 'dead').length);
  const over = copy(back.save); clearWave(over, 20, 0.5); assert.equal(over.sonsuz.kosu.an, null); const dead = copy(back.save); sealStone(dead); fallRun(dead); assert.equal(dead.sonsuz.kosu.an, null); assert.equal(dead.sonsuz.kosu.dalga, 19); const broke = copy(dead); breakStone(broke); assert.equal(broke.sonsuz.kosu, null);
  const old = copy(s); delete old.sonsuz.kosu.an; old.v = 13; const opened = openSave(copy(old)); assert.equal(opened.save.sonsuz.kosu.an, null, 'eski kayıtta an yoktur'); assert.equal(opened.save.sonsuz.kosu.dalga, 19);
});
test('taş anı saklamaz, koşunun özünü saklar; en kalabalık dalganın anı bile yerel kayda rahat sığar', () => {
  const { s, w } = midway(); leaveRun(s, 0.5, takeMoment(w)); sealStone(s); assert.ok(!('an' in s.sonsuz.tas) && !('can' in s.sonsuz.tas)); assert.ok(s.sonsuz.kosu.an, 'taş dikmek savaşı bozmaz');
  let most = 0; for (const wave of [9, 44, 99, 199, 399]) { const { w } = midway(wave, 60 * 4); most = Math.max(most, JSON.stringify(takeMoment(w)).length); } assert.ok(most < 16000, `${most} harf`);
});
test('bozuk veya elle yazılmış an savaşı bozamaz: kopya hiç açılmaz, dalga baştan oynanır', () => {
  const { s, begin, an } = midway(), bad = (why, change) => { const x = copy(an); change(x); assert.equal(cleanMoment(x, 20), null, why); const fresh = begin(), was = ghost(fresh); assert.equal(openMoment(fresh, x), false, why); assert.equal(ghost(fresh), was, `${why}: savaş değişti`); const c = copy(s); c.sonsuz.kosu.an = x; const o = openSave(copy(c)); assert.equal(o.save.sonsuz.kosu.an, null, why); assert.equal(o.save.sonsuz.kosu.dalga, 19, 'dalga yerinde kalır'); };
  assert.ok(cleanMoment(an, 20)); assert.equal(cleanMoment(an, 21), null, 'başka dalganın anı');
  const cell = (x, k, v) => { x.rakip.sira[0][x.rakip.ad.indexOf(k)] = v; };
  bad('biçim', x => { x.v = 99; }); bad('dolu can', x => { x.kahraman.hp = x.kahraman.hpMax * 2; }); bad('ölü kahraman', x => { x.kahraman.hp = 0; }); bad('sonsuz sayı', x => { x.kahraman.x = null; }); bad('yazı can', x => { x.kahraman.hp = '9'; }); bad('bilinmeyen rakip', x => cell(x, 'role', 'yok')); bad('yazı konum', x => cell(x, 'x', '5')); bad('uydurma nitelik', x => cell(x, 'trait', 'yok')); bad('tablo adı', x => cell(x, 'role', '__proto__')); bad('rakip canı', x => cell(x, 'hp', 1e99)); bad('hâl', x => cell(x, 'state', 'ucar')); bad('kalabalık', x => { x.rakip.sira = Array(500).fill(x.rakip.sira[0]); });
  bad('kayıp satır', x => { x.rakip.sira[0].pop(); }); bad('savaş evresi', x => { x.dunya.phase = 'temiz'; }); bad('ok yağmuru', x => { x.ok = Array(9999).fill({}); }); bad('tuzak', x => { x.tuzak = [{ kind: 'yok' }]; }); bad('zar', x => { x.zar = 0.5; }); for (const k of ['dunya', 'kahraman', 'rakip', 'sayac', 'hafiza', 'iz', 'tuzak']) bad(`eksik ${k}`, x => { delete x[k]; });
  for (const x of [null, undefined, 7, 'an', [], {}]) assert.equal(cleanMoment(x, 20), null);
});
