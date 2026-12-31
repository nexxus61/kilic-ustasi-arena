/* ============================================================================
 * tests/v2.kostum.test.mjs — Kostümler ve Kırık ile yükseltme: altı tetik, eşit bedel, üç tavan, kayıt ve göç.
 * Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HERO, TICK } from '../v2/js/core/tuning.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { createEnemy } from '../v2/js/core/enemies.js';
import { guardUp, heal, setState, strikeHero } from '../v2/js/core/combat.js';
import { COSTUMES, FIRST, GUISE, STEPS, activeCostume, costumeBlocked, costumePower, dressed, freshCostumes, raiseCostume, wearCostume } from '../v2/js/core/costumes.js';
import { duelPlan, mirrorGrowth } from '../v2/js/core/duel.js';
import { PARTS, kitOf } from '../v2/js/core/forge.js';
import { gearOf } from '../v2/js/core/gear.js';
import { MASTERY } from '../v2/js/core/mastery.js';
import { OPEN, actPlan } from '../v2/js/core/road.js';
import { SCHEMA, freshSave, openSave, resetSave } from '../v2/js/core/save.js';
import { RANK, ULTIS, activeUlti, powerOf, raiseUlti, rankBlocked, setUlti } from '../v2/js/core/ulti.js';

const IDS = Object.keys(COSTUMES), copy = x => JSON.parse(JSON.stringify(x)), FAR = 1e6;
const hand = (tap = '', hold = '') => ({ move: () => ({ x: 0, y: 0 }), held: k => k === hold, consume(k) { if (k !== tap) return false; tap = ''; return true; } });
/* Boş arena: yalnızca konan rakipler durur. */
function ring(id, { power = 1, kit = kitOf(), foes = [[64, 0]], seed = 3 } = {}) {
  const w = createBattle({ kit: dressed({ ...kit, crit: 0 }, { id, power }), seed }); w.phase = 'deney'; w.axes = { ...w.axes, speed: 0 }; Object.assign(w.hero, { face: 0, aim: 0 }); w.events.length = 0;
  for (const [x, y, more] of foes) { const e = createEnemy(w, 'hamleci', w.hero.x + x, w.hero.y + y); Object.assign(e, { hp: FAR, hpMax: FAR, poise: FAR, poiseMax: FAR, hopRest: 99 }, more); setState(e, 'roam', 99); w.enemies.push(e); }
  return w;
}
/* Bu kadar saniyede doğan olaylar */
function run(w, seconds, input = hand(), each = () => {}) { const out = []; for (let t = 0; t < seconds; t += TICK) { step(w, input); each(w); out.push(...w.events); w.events.length = 0; } return out; }
const kos = list => list.filter(e => e.type === 'isabet' && e.kind === 'kostum'), shown = list => list.filter(e => e.type === 'kostum');
const dodge = w => { w.hero.since = 0; strikeHero(w, { kind: 'disc', x: w.hero.x, y: w.hero.y, r: 60 }, w.enemies[0], 10); };

/* ==================== KURALLAR ==================== */
test('altı kostüm vardır; ilki baştan senin, bedelleri aynı, hepsinin tarzı ayrıdır', () => {
  assert.equal(IDS.length, 6); assert.equal(new Set(IDS.map(id => COSTUMES[id].tarz)).size, 6); assert.deepEqual(freshCostumes().seviye, { kizil: 1, gece: 0, dag: 0, simya: 0, kaftan: 0, sur: 0 });
  assert.equal(STEPS.price.length, STEPS.max); assert.deepEqual([1, 2, 3].map(n => Math.round(costumePower(n) * 100)), [100, 130, 160]);
  for (const id of IDS) { assert.ok(COSTUMES[id].ne.length <= 175, id); assert.notEqual(COSTUMES[id].guc(1), COSTUMES[id].guc(1.3), id); }
});
test('hiçbir kostüm canı, hızı, savuruş hasarını veya kritiği büyütmez', () => {
  const kit = kitOf(); for (const id of IDS) { const d = dressed(kit, { id, power: 1.6 }); for (const k of ['hp', 'speed', 'crit', 'regen']) assert.deepEqual(d[k], kit[k], `${id} ${k}`); assert.deepEqual(d.swing.map(s => s.dmg), kit.swing.map(s => s.dmg), id); assert.equal(d.spin.dmg, kit.spin.dmg); assert.equal(d.look.costume, id); }
  assert.ok(Math.abs(dressed(kit, { id: 'gece', power: 1 }).dash.perfect - kit.dash.perfect - GUISE.gece.wide) < 1e-9);
});

/* ==================== ALTI TETİK ==================== */
test('Kızıl Pelerin: yalnızca üçüncü savuruş değince önündeki sırayı keser', () => {
  const w = ring('kizil', { foes: [[64, 0], [190, 10], [-60, 0]] }), log = run(w, 1.6, hand('', 'vur')), first = log.findIndex(e => e.type === 'isabet' && e.step === 2);
  assert.ok(first > 0); assert.equal(kos(log.slice(0, first)).length, 0); const hit = kos(log).map(e => e.foe); assert.ok(hit.includes(w.enemies[1])); assert.ok(!hit.includes(w.enemies[2])); assert.equal(shown(log).length, 1);
  assert.equal(kos(run(ring('kizil', { foes: [[190, 0]] }), 0.01, hand())).length, 0);
});
test('Gece Kuşağı: kusursuz kaçınma avı açar, süresi dolunca kapanır', () => {
  const cut = wait => { const w = ring('gece'); dodge(w); run(w, wait); return kos(run(w, 0.5, hand('vur'))).length; };
  assert.equal(kos(run(ring('gece'), 0.5, hand('vur'))).length, 0); assert.equal(cut(0.1), 1); assert.equal(cut(GUISE.gece.time + 0.2), 0);
});
test('Dağ Kürkü: sersemleyen rakip çevresini sarsar; sarsıntı kendini yeniden doğurmaz', () => {
  const w = ring('dag', { foes: [[64, 0, { poise: 1 }], [70, 80, { poise: 1 }], [300, 0]] }), log = run(w, 0.3, hand('vur'));
  assert.equal(shown(log).length, 1); const hit = kos(log).map(e => e.foe); assert.ok(hit.includes(w.enemies[1])); assert.ok(!hit.includes(w.enemies[2]));
  assert.ok(Math.abs(dressed(kitOf(), { id: 'dag', power: 1 }).swing[0].poise / kitOf().swing[0].poise - GUISE.dag.crush) < 1e-9);
});
test('Simya Önlüğü: her beşinci isabet şişe kırar, rünsüz de tepkime doğurur', () => {
  const w = ring('simya'), log = run(w, 7, hand('', 'vur')), hits = log.filter(e => e.type === 'isabet' && e.kind === 'vur').length; assert.equal(shown(log).length, Math.floor(hits / GUISE.simya.every));
  assert.ok(log.some(e => e.type === 'tepkime')); assert.equal(kos(log).length, log.filter(e => e.type === 'tepkime').length); assert.ok(new Set(shown(log).map(e => e.el)).size > 1);
});
test('Yel Kaftanı: isabet DÖN\'ü erken getirir, DÖN\'ün ardından ilk savuruş üçüncüsüdür', () => {
  const rest = id => { const w = ring(id); w.hero.spinRest = 4; run(w, 0.4, hand('vur')); return w.hero.spinRest; }; assert.ok(Math.abs(rest('kizil') - rest('kaftan') - GUISE.kaftan.time) < 0.02);
  const w = ring('kaftan'), log = run(w, 0.75, hand('don')); assert.equal(kos(log).length, 1); assert.equal(run(w, 0.4, hand('vur')).find(e => e.type === 'savurus').step, 2);
});
test('Sur Zırhı: isabet kalkan örer ama payında durur, tutulan darbe geri patlar', () => {
  const w = ring('sur'), h = w.hero; run(w, 14, hand('', 'vur')); assert.ok(h.shield > 0); assert.ok(h.shield <= h.hpMax * GUISE.sur.most + 1e-6);
  h.safe = 0; strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, w.enemies[0], 5); assert.ok(kos(run(w, 0.05)).length >= 1);
  const bare = ring('sur'); strikeHero(bare, { kind: 'disc', x: bare.hero.x, y: bare.hero.y, r: 60 }, bare.enemies[0], 5); assert.equal(kos(run(bare, 0.05)).length, 0);
});
test('kostüm darbesi basamakla büyür; ultiyi doldurmaz, kendi kendini tetiklemez', () => {
  const total = power => { const w = ring('kaftan', { power }); return kos(run(w, 0.75, hand('don')))[0].dmg; }; assert.ok(Math.abs(total(1.6) / total(1) - 1.6) < 0.01);
  const fill = id => { const w = ring(id, { kit: { ...kitOf(), ulti: { id: 'yargi', power: 1 } } }); run(w, 0.75, hand('don')); return w.hero.ult; }; assert.equal(fill('kaftan'), fill('kizil'));
});

/* ==================== TAVANLAR ==================== */
test('gerçek savaşta altı kostüm de iyileşme, kalkan ve hız tavanını aşmaz', () => {
  const s = freshSave(); s.enBolum = 100; for (const p in PARTS) s.demirci.seviye[p] = 20; for (const b in MASTERY) s.ustalik.puan[b] = 6; s.tilsim.acik = ['kan', 'cark']; s.tilsim.yuva = ['muska', 'kan']; setUlti(s, 'siginak');
  for (const id of IDS) {
    s.kostum.seviye[id] = 3; s.kostum.secili = id; const kit = gearOf(s), w = createBattle({ kit, plan: actPlan(10), seed: 11 }), h = w.hero; let top = 0, room = w.room, healed = 0, tick = 0; h.ult = 1;
    const input = { move() { const e = w.enemies.find(x => x.state !== 'dead'); if (!e) return { x: 0, y: 0 }; const d = Math.hypot(e.x - h.x, e.y - h.y) || 1; return { x: (e.x - h.x) / d, y: (e.y - h.y) / d }; }, held: k => k === 'vur', consume: k => (k === 'don' && tick % 90 === 0) || (k === 'ulti' && h.ult >= 1) || (k === 'atil' && tick % 200 === 0) };
    while (!isOver(w) && w.time < 60) {
      tick++; step(w, input); w.events.length = 0; if (h.hp < h.hpMax * 0.3 && w.room === room) guardUp(w, 0.05);
      assert.ok(h.shield <= h.hpMax * HERO.shield + 1e-6, `${id} kalkan`); if (h.act === 'free') top = Math.max(top, Math.hypot(h.vx, h.vy)); if (w.room !== room) room = w.room; healed = Math.max(healed, w.healed);
    }
    assert.ok(healed <= h.hpMax * HERO.heal + 1e-6, `${id} iyileşme`); assert.ok(HERO.speed <= 240 && top > 0 && top <= HERO.speed + 1, `${id} hız ${top}`);
  }
  const w = ring('sur'); w.hero.hp = 1; for (let i = 0; i < 40; i++) { heal(w, 0.1); guardUp(w, 0.1); } assert.ok(w.hero.hp - 1 <= w.hero.hpMax * HERO.heal + 1e-6); assert.ok(w.hero.shield <= w.hero.hpMax * HERO.shield + 1e-6);
});
test('kostümler savaşa yalnızca haber kancasıyla bağlanır: battle.js ve combat.js kostüm adı bilmez', () => {
  for (const f of ['battle.js', 'combat.js', 'hero.js', 'enemies.js', 'mirror.js']) { const src = readFileSync(new URL(`../v2/js/core/${f}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''); for (const id of IDS) assert.doesNotMatch(src, new RegExp(`'${id}'`), `${f} ${id}`); }
});
test('Ayna kostümün gücünü hesaba katar: güçlü basamak daha dayanıklı Ayna demektir', () => {
  const kit = power => dressed(kitOf(), { id: 'kizil', power }); assert.ok(mirrorGrowth(kit(1.6), 3).hp > mirrorGrowth(kit(1), 3).hp); assert.ok(duelPlan(0, kit(1)).rooms.length === 1);
});

/* ==================== KIRIK ==================== */
test('kostüm Kırık ile açılır ve güçlenir; yetmezse veya son basamaktaysa hiçbir şey değişmez', () => {
  const s = freshSave(); s.enBolum = OPEN; assert.equal(costumeBlocked(s, 'dag'), 'kirik'); assert.equal(raiseCostume(s, 'dag'), false); assert.equal(wearCostume(s, 'dag'), false); assert.equal(raiseCostume(s, 'yok'), false);
  s.kirik = 26; for (const left of [23, 19, 14, 8, 0]) { assert.ok(raiseCostume(s, 'dag')); assert.equal(s.kirik, left); } s.kirik = 99; assert.equal(costumeBlocked(s, 'dag'), 'son'); assert.equal(raiseCostume(s, 'dag'), false); assert.equal(s.kirik, 99);
  assert.ok(wearCostume(s, 'dag')); assert.deepEqual(activeCostume(s), { id: 'dag', power: costumePower(5) }); assert.equal(gearOf(s).costume.id, 'dag');
});
test('kostümler ikişer perde arayla sırayla açılır; eskiden açılmış olan perdesine bakılmadan senindir ve güçlenir', () => {
  assert.deepEqual(Object.values(COSTUMES).map(c => c.perde), [0, 2, 4, 6, 8, 10]); const rich = n => Object.assign(freshSave(), { enBolum: n, kirik: 99 });
  for (const [id, c] of Object.entries(COSTUMES)) { if (!c.perde) continue; assert.equal(costumeBlocked(rich(c.perde * 10 - 1), id), 'yol', id); assert.ok(!raiseCostume(rich(c.perde * 10 - 1), id)); assert.ok(raiseCostume(rich(c.perde * 10), id)); }
  const old = rich(5); old.kostum.seviye.sur = 2; old.kostum.secili = 'sur'; const { durum, save } = openSave(copy(old)); assert.equal(durum, 'tamam'); assert.deepEqual([save.kostum.seviye.sur, save.kostum.secili], [2, 'sur']); assert.ok(raiseCostume(save, 'sur')); assert.equal(costumeBlocked(save, 'sur'), 'yol', 'dördüncü basamak yolda ilerleyince gelir');
  for (const [n, level] of [[199, 3], [200, 4], [349, 4], [350, 5]]) { const s = rich(n); while (raiseCostume(s, 'kizil')); assert.equal(s.kostum.seviye.kizil, level, String(n)); }
});
test('ulti iki parayla ayrı ayrı güçlenir: altın üç, Kırık beş basamak', () => {
  const s = freshSave(); assert.equal(rankBlocked(s, 'firtina', 'kirik'), 'kilit'); s.enBolum = 100; s.altin = 1000; setUlti(s, 'firtina'); assert.equal(rankBlocked(s, 'firtina', 'kirik'), 'kirik'); assert.equal(raiseUlti(s, 'firtina', 'kirik'), false);
  s.kirik = 20; assert.equal(RANK.kirik.price.length, RANK.kirik.max); for (let i = 0; i < 5; i++) assert.ok(raiseUlti(s, 'firtina', 'kirik')); assert.equal(s.kirik, 0); assert.equal(s.altin, 1000); assert.equal(rankBlocked(s, 'firtina', 'kirik'), 'son');
  assert.ok(raiseUlti(s, 'firtina')); assert.ok(s.altin < 1000); assert.equal(activeUlti(s).power, powerOf(1, 5)); assert.equal(s.ulti.kirik.yargi, 0); assert.ok(Object.keys(ULTIS).includes('yargi'));
});

/* ==================== KAYIT ==================== */
test('kostum alanı: gidiş dönüş aynı, bozuğu onarılır, senin olmayan giyilmez', () => {
  const s = freshSave(5); s.kirik = 30; s.enBolum = 100; raiseCostume(s, 'sur'); wearCostume(s, 'sur'); const back = openSave(copy(s)); assert.equal(back.durum, 'tamam'); assert.deepEqual(back.save, s);
  for (const bad of [null, 7, [], { secili: 'yok', seviye: 'x' }, { secili: 'gece', seviye: { gece: 0, kizil: 0 } }, { secili: '__proto__', seviye: { dag: 99, sur: -4, simya: 1.7 } }]) {
    const r = openSave({ ...copy(s), kostum: bad }); assert.equal(r.durum, 'onarildi'); assert.equal(r.save.kostum.secili, FIRST); assert.equal(r.save.kostum.seviye.kizil, 1); for (const id of IDS) assert.ok(Number.isInteger(r.save.kostum.seviye[id]) && r.save.kostum.seviye[id] <= STEPS.max); assert.equal(r.save.kirik, s.kirik);
  }
});
test('eski şemalar kostümsüz ama kayıpsız gelir; sıfırlama yalnızca Kurucu\'yu bırakır', () => {
  const s = freshSave(9, { kurucu: true }); Object.assign(s, { enBolum: 40, altin: 321, kirik: 6 }); s.demirci.seviye.namlu = 7;
  for (const v of [3, 4, 5]) { const old = { ...copy(s), v }; delete old.kostum; delete old.ayna; const r = openSave(old); assert.equal(r.durum, 'yukseldi'); assert.equal(r.save.v, SCHEMA); assert.deepEqual([r.save.enBolum, r.save.altin, r.save.demirci.seviye.namlu, r.save.kurucu], [40, 321, 7, true]); assert.deepEqual(r.save.kostum, freshCostumes()); }
  s.kostum.seviye.dag = 3; assert.deepEqual(resetSave(s).kostum, freshCostumes());
});
