/* ============================================================================
 * tests/v2.gunluk.test.mjs — Günlük Görevler: gün dönüşü, savaş haberlerinden beslenen sayaçlar, perdeyle büyüyen ödül, kayıt.
 * Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GROUPS, PRIZE, TASKS, bonusGold, cleanDaily, collectDaily, freshDaily, joinDaily, readyGold, rollDaily, taskDone, taskGold, tasksOf } from '../v2/js/core/daily.js';
import { LEAD } from '../v2/js/core/day.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { hear, listen } from '../v2/js/core/hooks.js';
import { tell } from '../v2/js/core/combat.js';
import { duelPlan } from '../v2/js/core/duel.js';
import { kitOf } from '../v2/js/core/forge.js';
import { ACT, OPEN, actGold, actPlan } from '../v2/js/core/road.js';
import { SCHEMA, freshSave, openSave } from '../v2/js/core/save.js';
import { GOLD_CAP } from '../v2/js/core/unlock.js';

const DAY = 20000, copy = x => JSON.parse(JSON.stringify(x)), at = (enBolum, more = {}) => Object.assign(freshSave(), { enBolum }, more);
const finish = (s, ...which) => { for (const i of which) s.gunluk.sayac[i] = TASKS[s.gunluk.gorev[i]].hedef; };
/* Yalnızca bu görevleri taşıyan kayda bağlı bir savaş; say(): haberi doğrudan verir */
function hooked(ids, { plan = actPlan(2), save = at(20) } = {}) {
  const done = []; save.gunluk.gorev = ids; const w = createBattle({ kit: kitOf(), plan }); joinDaily(w, save, id => done.push(TASKS[id].ad));
  return { w, save, done, say(type, data = {}, times = 1) { for (let i = 0; i < times; i++) { tell(w, type, 0, 0, data); hear(w); } return save.gunluk.sayac; } };
}

/* ==================== GÜN ==================== */
test('günde üç görev: biri yoldan, biri hünerden, biri araçtan; aynı gün hep aynı, ardışık günlerde farklı', () => {
  for (const s of [at(0), at(15), at(OPEN, { ulti: { ...freshSave().ulti, secili: 'yargi' } })]) for (let d = DAY; d < DAY + 60; d++) {
    const list = tasksOf(s, d), next = tasksOf(s, d + 1); assert.deepEqual(list, tasksOf(s, d)); list.forEach((id, i) => { assert.equal(TASKS[id].grup, GROUPS[i]); assert.ok(!TASKS[id].acik || TASKS[id].acik(s), id); });
    for (const i of [0, 1]) assert.notEqual(list[i], next[i], `${d} ${i}`);
  }
  const seen = new Set(); const s = at(OPEN); s.ulti.secili = 'firtina'; s.runler.yuva = ['kor', 'kor', '']; for (let d = DAY; d < DAY + 90; d++) tasksOf(s, d).forEach(id => seen.add(id)); const late = ['kirilan', 'uyanan']; assert.deepEqual(Object.keys(TASKS).filter(id => !seen.has(id)).sort(), ['kirilan', 'tepkime', 'uyanan']); // tek element tepkime çıkarmaz; Ocak ve Uyanış birinci kitapta yoktur
  s.enBolum = 640; s.hikaye.kitap = 2; seen.clear(); const all = () => { for (let d = DAY; d < DAY + 120; d++) tasksOf(s, d).forEach(id => seen.add(id)); }; all(); for (const id of late) assert.ok(!seen.has(id), `${id}: kırılım ve uyanış yokken verilmez`);
  s.kirilim.kademe.namlu = 1; s.kirilim.secim.namlu = 'infaz'; s.ulti.yemin.firtina = 1; all(); for (const id of late) assert.ok(seen.has(id), id);
});
test('yeni oyuncuya yapamayacağı görev verilmez', () => { for (let d = DAY; d < DAY + 30; d++) for (const id of tasksOf(at(0), d)) assert.ok(!['boss', 'tepkime', 'tuzak', 'ulti', 'ayna'].includes(id), id); });
test('gün yalnızca ileri gider: aynı gün, geri alınan saat ve düzeltilen saat görev yenilemez', () => {
  const s = at(30); assert.equal(rollDaily(s, DAY).fresh, true); finish(s, 0, 1, 2); const { gold } = collectDaily(s); assert.ok(gold); const now = copy(s.gunluk);
  for (const d of [DAY, DAY - 1, DAY - LEAD]) { assert.equal(rollDaily(s, d).fresh, false); assert.deepEqual(s.gunluk, now); }
  assert.equal(rollDaily(s, DAY + 40).fresh, true); finish(s, 0); collectDaily(s); const later = copy(s.gunluk); assert.equal(rollDaily(s, DAY + 1).fresh, false); assert.deepEqual(s.gunluk.alindi, later.alindi); assert.equal(rollDaily(s, DAY + 2).fresh, true); assert.deepEqual(s.gunluk.sayac, [0, 0, 0]);
});
test('toplanmamış ödül gün dönünce kaybolmaz, yarım kalan görev ise sıfırlanır', () => {
  const s = at(30); rollDaily(s, DAY); finish(s, 0, 1); s.gunluk.sayac[2] = 0; const gold = readyGold(s), r = rollDaily(s, DAY + 1); assert.equal(gold, 2 * taskGold(s)); assert.deepEqual(r, { fresh: true, late: gold }); assert.equal(s.altin, gold); assert.equal(s.gunluk.toplam, 2); assert.equal(rollDaily(s, DAY + 2).late, 0);
});

/* ==================== ÖDÜL ==================== */
test('ödül ulaşılan perdeyle büyür: üç görev ve prim yarım perde altını eder', () => {
  let last = 0; for (let act = 1; act <= OPEN / ACT; act++) { const s = at((act - 1) * ACT), day = 3 * taskGold(s) + bonusGold(s); assert.ok(day > last); last = day; assert.ok(Math.abs(day / actGold(act) - PRIZE.each * 3 - PRIZE.all) < 0.07, `${act}: ${day}`); }
  assert.equal(PRIZE.each * 3 + PRIZE.all, 0.5);
});
test('tek dokunuş bitenlerin hepsini bir kez öder; prim yalnızca üçüncüyle gelir; Kırık vermez', () => {
  const s = at(50); rollDaily(s, DAY); assert.deepEqual(collectDaily(s), { gold: 0, count: 0, all: false }); finish(s, 1); assert.deepEqual(collectDaily(s), { gold: taskGold(s), count: 1, all: false }); assert.equal(collectDaily(s).count, 0);
  finish(s, 0, 2); assert.deepEqual(collectDaily(s), { gold: 2 * taskGold(s) + bonusGold(s), count: 2, all: true }); assert.equal(collectDaily(s).gold, 0); assert.equal(s.altin, 3 * taskGold(s) + bonusGold(s)); assert.equal(s.gunluk.toplam, 3); assert.equal(s.kirik, 0);
  const rich = at(50, { altin: GOLD_CAP }); rollDaily(rich, DAY); finish(rich, 0); collectDaily(rich); assert.equal(rich.altin, GOLD_CAP);
});

/* ==================== SAYAÇLAR ==================== */
test('sayaçlar savaşın haberlerinden artar, hedefte durur ve bir kez bildirir', () => {
  const a = hooked(['olum', 'kusursuz', 'don']); a.say('olum', {}, 39); a.say('kusursuz', {}, 2); a.say('isabet', { kind: 'vur' }, 5); assert.deepEqual(a.say('isabet', { kind: 'don' }, 3), [39, 2, 3]); assert.deepEqual(a.done, []);
  a.say('olum', {}, 4); assert.equal(a.save.gunluk.sayac[0], TASKS.olum.hedef); assert.deepEqual(a.done, ['Kalabalık']); assert.ok(taskDone(a.save, 0));
  const b = hooked(['boss', 'sersem', 'tuzak']); b.say('temiz', { bolum: 19 }); assert.deepEqual(b.say('isabet', { kind: 'tuzak' }), [0, 0, 1]); b.say('sersem'); assert.deepEqual(b.say('temiz', { bolum: 20, boss: true }), [1, 1, 1]);
  const c = hooked(['oda', 'yarasiz', 'tepkime']); c.say('oda', { bolum: 1 }); c.say('yara', { dmg: 3 }); assert.deepEqual(c.say('temiz', { bolum: 1 }), [1, 0, 0]); c.say('oda', { bolum: 2 }); assert.deepEqual(c.say('temiz', { bolum: 2 }), [2, 1, 0]);
});
test('düello yol görevine sayılmaz; Ayna görevi yenilgiyle de biter', () => {
  const kit = kitOf(), a = hooked(['oda', 'sersem', 'ayna'], { plan: duelPlan(0, kit) }); a.say('temiz', { bolum: 0, boss: true }); assert.deepEqual(a.save.gunluk.sayac, [0, 0, 0]); a.say('yenilgi'); assert.deepEqual(a.save.gunluk.sayac, [0, 0, 1]);
  const b = hooked(['oda', 'sersem', 'ayna']); b.say('zafer'); assert.deepEqual(b.save.gunluk.sayac, [0, 0, 0]);
});
test('gerçek savaş sayaçları doldurur; görevler savaşın akışını değiştirmez', () => {
  const play = save => { const w = createBattle({ kit: kitOf(), plan: actPlan(1), seed: 5 }); if (save) joinDaily(w, save); const i = { move() { const e = w.enemies.find(x => x.state !== 'dead'), h = w.hero; if (!e) return { x: 0, y: 0 }; const d = Math.hypot(e.x - h.x, e.y - h.y) || 1; return { x: (e.x - h.x) / d, y: (e.y - h.y) / d }; }, held: k => k === 'vur', consume: () => false }; while (!isOver(w) && w.time < 60) { step(w, i); w.events.length = 0; } return w; };
  const s = at(0); s.gunluk.gorev = ['olum', 'sersem', 'don']; const a = play(s), b = play(null); assert.equal(s.gunluk.sayac[0], Math.min(40, a.tally.kills)); assert.ok(a.tally.kills > 0); assert.deepEqual([a.time, a.hero.hp, a.tally], [b.time, b.hero.hp, b.tally]);
});
test('savaş dosyaları görevleri bilmez', () => { for (const f of ['battle.js', 'combat.js', 'hero.js', 'enemies.js']) assert.doesNotMatch(readFileSync(new URL(`../v2/js/core/${f}`, import.meta.url), 'utf8'), /daily|gunluk|gorev\b/i, f); assert.equal(typeof listen, 'function'); });

/* ==================== KAYIT ==================== */
test('gunluk alanı: gidiş dönüş aynı, bozuğu onarılır, toplam korunur', () => {
  const s = at(40); rollDaily(s, DAY); finish(s, 0); collectDaily(s); s.gunluk.sayac[1] = 1; const back = openSave(copy(s)); assert.equal(back.durum, 'tamam'); assert.deepEqual(back.save.gunluk, s.gunluk);
  const bad = g => openSave({ ...copy(s), gunluk: g }).save.gunluk; for (const g of [null, 5, [], 'x']) assert.deepEqual(bad(g), freshDaily());
  assert.deepEqual(bad({ ...s.gunluk, gorev: ['oda', 'oda', 'don'], toplam: 7 }), { ...freshDaily(), toplam: 7 }); assert.deepEqual(bad({ ...s.gunluk, gorev: ['__proto__', 'kusursuz', 'don'] }).gorev, ['', '', '']);
  const g = cleanDaily({ gun: 5.9, gorev: ['oda', 'kusursuz', 'don'], sayac: [999, -3, 'a'], alindi: [true, true, 1], toplam: 1e99 }); assert.deepEqual(g, { gun: 5, an: 0, gorev: ['oda', 'kusursuz', 'don'], sayac: [6, 0, 0], alindi: [true, false, false], toplam: 1e6 });
});
test('eski şemalar görevsiz gelir, ilk açılışta görev alır', () => { for (const v of [2, 3, 4, 5]) { const old = { ...copy(at(20)), v }; delete old.gunluk; const { save, durum } = openSave(old); assert.equal(durum, 'yukseldi'); assert.equal(save.v, SCHEMA); assert.deepEqual(save.gunluk, freshDaily()); assert.equal(rollDaily(save, DAY).fresh, true); assert.ok(save.gunluk.gorev.every(id => TASKS[id])); } });
