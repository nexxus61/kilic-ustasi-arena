/* ============================================================================
 * tests/v2.ustalik.test.mjs — v2'nin Ustalık'ı: puan, kural seçimi, takıma işleme, 18 kuralın savaştaki etkisi ve kayıt.
 * Çalıştırma: node --test   (Motorun kendisini tarayıcısız oynatır.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENA, HERO, ROLES, TICK, axesAt } from '../v2/js/core/tuning.js';
import { TAU, createRandom } from '../v2/js/core/geometry.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { createEnemy } from '../v2/js/core/enemies.js';
import { setState, strikeHero } from '../v2/js/core/combat.js';
import { ACT, ACTS, OPEN, actPlan } from '../v2/js/core/road.js';
import { PARTS, WEIGHTS, freshForge, kitOf } from '../v2/js/core/forge.js';
import { BRANCHES, BRANCH_MAX, GATES, MASTERY, POINTS, RULES, activeRules, freshMastery, gateOpen, givePoint, pointAct, pointsLeft, pointsOf, setRule, spentPoints, takeBack, trained, unchosen, withRules } from '../v2/js/core/mastery.js';
import { SCHEMA, clearRoom, freshSave, openSave, resetSave } from '../v2/js/core/save.js';
import { DEMOS, rehearse } from '../v2/js/practice.js';

const RULE_IDS = BRANCHES.flatMap(b => MASTERY[b].kat.flat().map(r => r.id)), copy = v => JSON.parse(JSON.stringify(v));
const saveAt = enBolum => Object.assign(freshSave(1), { enBolum });
function hands() { const h = { x: 0, y: 0, hold: new Set(), taps: new Set(), move: () => ({ x: h.x, y: h.y }), held: a => h.hold.has(a), consume: a => h.taps.delete(a) }; return h; }
/* Rakiplerin yerinde durduğu boş sahne. */
function stage(rules = [], kit = kitOf()) {
  const w = createBattle({ kit: { ...withRules(kit, rules), crit: 0 }, seed: 3 }), h = w.hero, i = hands(); w.phase = 'resim'; w.axes = { ...axesAt(0), speed: 0 }; Object.assign(h, { x: 420, y: 500, px: 420, py: 500, face: 0 }); w.events.length = 0;
  const put = (role, x, y, more = {}) => { const e = createEnemy(w, role, x, y); setState(e, 'roam'); Object.assign(e, { hp: 5000, hpMax: 5000, poise: 5000, poiseMax: 5000, ...more }); w.enemies.push(e); return e; };
  const run = (sec, each) => { const seen = []; for (let t = 0; t < sec - 1e-9; t += TICK) { each?.(t); step(w, i); seen.push(...w.events); w.events.length = 0; } return seen; };
  return { w, h, i, put, run };
}
const cone = { kind: 'cone', x: 480, y: 500, face: Math.PI, half: 1, reach: 120 };

/* ==================== PUAN ==================== */
test('puan: ilk on perde birer puandır, sonra seyrelir; 550. bölümde üç dal da tamamlanır', () => {
  assert.deepEqual([0, 9, 10, 19, 20, 100, 189, 190, 499, 549, 550, OPEN].map(pointsOf), [0, 0, 1, 1, 2, 10, 10, 11, 14, 14, 15, 15]); assert.equal(POINTS, 3 * BRANCH_MAX); for (let k = 1; k <= POINTS; k++) assert.deepEqual([pointsOf(pointAct(k) * 10 - 1), pointsOf(pointAct(k) * 10)], [k - 1, k]);
  const s = freshSave(); for (let n = 1; n <= OPEN; n++) clearRoom(s, n, 1); assert.equal(pointsLeft(s), POINTS); clearRoom(s, 10, 1); assert.equal(pointsLeft(s), POINTS, 'tekrar geçmek puan vermez');
});
test('puan: yoksa, dal doluysa veya dal uydurmaysa verilmez; geri alınca hepsi döner, seçim durur', () => {
  const s = saveAt(70); assert.equal(givePoint(s, 'constructor'), false); for (let n = 0; n < BRANCH_MAX; n++) assert.ok(givePoint(s, 'vur')); assert.equal(givePoint(s, 'vur'), false); assert.ok(givePoint(s, 'don') && givePoint(s, 'don')); assert.equal(givePoint(s, 'atil'), false); assert.equal(pointsLeft(s), 0);
  assert.ok(setRule(s, 'vur', 2, 'belkir')); takeBack(s); assert.equal(spentPoints(s.ustalik), 0); assert.equal(pointsLeft(s), 7); assert.deepEqual(activeRules(s.ustalik), []); for (let n = 0; n < 5; n++) givePoint(s, 'vur'); assert.deepEqual(activeRules(s.ustalik), ['belkir']);
});
test('kural: yalnızca kapısı açılınca ve kendi katında seçilir; seçim değişir, seçilmeyen işlemez', () => {
  const s = saveAt(40); assert.equal(setRule(s, 'vur', 0, 'yay'), false); givePoint(s, 'vur'); assert.equal(unchosen(s.ustalik), 1); assert.deepEqual(activeRules(s.ustalik), []);
  for (const [b, i, id] of [['vur', 1, 'acik'], ['vur', 0, 'acik'], ['vur', 0, 'cift'], ['vur', 7, 'yay'], ['yok', 0, 'yay']]) assert.equal(setRule(s, b, i, id), false, id);
  assert.ok(setRule(s, 'vur', 0, 'yay')); assert.equal(unchosen(s.ustalik), 0); assert.ok(setRule(s, 'vur', 0, 'saplama')); assert.deepEqual(activeRules(s.ustalik), ['saplama']); givePoint(s, 'vur'); assert.ok(!gateOpen(s.ustalik, 'vur', 1)); givePoint(s, 'vur'); assert.ok(gateOpen(s.ustalik, 'vur', 1));
});
test('takım: puanlar ekranda yazan kadar işler, Demirci takımı değişmez, bütün kurallar birlikte bozulmaz', () => {
  const base = kitOf(), before = copy(base), m = freshMastery(); m.puan = { vur: 5, atil: 5, don: 5 }; const k = trained(base, m); assert.deepEqual(copy(base), before);
  assert.ok(Math.abs(k.swing[0].dmg / base.swing[0].dmg - 1.1) < 1e-9 && MASTERY.vur.etki(5).includes('10')); assert.ok(Math.abs(k.dash.rest / base.dash.rest - 0.85) < 1e-9 && MASTERY.atil.etki(5).includes('15')); assert.ok(Math.abs(k.spin.rest / base.spin.rest - 0.8) < 1e-9 && MASTERY.don.etki(5).includes('20'));
  assert.deepEqual(copy(trained(base)), copy(base), 'puansız ustalık hiçbir şey değiştirmez');
  for (const weight of Object.keys(WEIGHTS)) { const f = freshForge(); f.agirlik = weight; for (const p of Object.keys(PARTS)) { f.seviye[p] = 20; f.damga[p] = PARTS[p].damga[0].id; } const all = withRules(kitOf(f), RULE_IDS); for (const c of all.swing) assert.ok(c.arc > 0 && c.arc < TAU && c.windup > 0 && c.reach < 260); assert.ok(all.spin.windup > TICK && all.dash.rest > 0); }
});

/* ==================== KURALLAR ==================== */
test('gösterim: her kuralın bir sahnesi vardır; kurallı ve kuralsız hâli savaşta gerçekten ayrışır', () => {
  assert.deepEqual(Object.keys(DEMOS).sort(), [...RULE_IDS].sort()); assert.equal(new Set(RULE_IDS).size, 18);
  const strong = freshForge(); for (const p of Object.keys(PARTS)) strong.seviye[p] = 20;
  for (const kit of [kitOf(), kitOf({ ...freshForge(), agirlik: 'hafif' }), kitOf({ ...strong, agirlik: 'agir' })]) for (const id of RULE_IDS) {
    const [off, on] = [false, true].map(flag => { const r = rehearse(id, kit, flag), seen = []; let n = 0; while (!r.done() && n++ < 900) { r.tick(); seen.push(...r.w.events.map(e => `${e.type}${e.crit ? '!' : ''}`)); r.w.events.length = 0; } const { hero: h, enemies } = r.w; return JSON.stringify([seen, Math.round(h.x), Math.round(h.shield), h.hp > 0, enemies.map(e => Math.round(e.hp))]); });
    assert.notEqual(off, on, id);
  }
});
test('VUR: Geniş Yay arkadakini, Saplama uzaktakini keser; Açık Yakala yalnızca açık kalana işler', () => {
  const third = (rules, x, y) => { const s = stage(rules), e = s.put('hamleci', 490, 500, { kx: 0 }), far = s.put('hamleci', x, y); s.h.step = 1; s.h.chain = 1; s.i.hold.add('vur'); s.run(0.25); return [5000 - e.hp, 5000 - far.hp]; };
  assert.equal(third([], 350, 500)[1], 0); assert.ok(third(['yay'], 350, 500)[1] > 0); assert.equal(third([], 590, 500)[1], 0); assert.ok(third(['saplama'], 590, 500)[1] > 0); assert.equal(third(['saplama'], 420, 590)[1], 0);
  const cut = (state, rules) => { const s = stage(rules), e = s.put('hamleci', 490, 500); setState(e, state, 9); s.i.hold.add('vur'); s.run(0.2); return 5000 - e.hp; };
  assert.equal(cut('roam', ['acik']), cut('roam', [])); for (const st of ['stagger', 'recover']) assert.ok(Math.abs(cut(st, ['acik']) / cut(st, []) - RULES.open) < 1e-9, st);
});
test('VUR: Ritim dolar, sınırı aşmaz, darbeyle ve beklemeyle söner; Biçme bir kez işler; Bel Kır yalnızca üçüncüdedir', () => {
  const s = stage(['ritim']); s.put('bekci', 510, 500); s.i.hold.add('vur'); s.run(4); assert.equal(s.h.rhythm, RULES.rhythm.max); s.h.safe = 0; assert.equal(strikeHero(s.w, cone, s.w.enemies[0], 5), 'hit'); assert.equal(s.h.rhythm, 0);
  const t = stage(['ritim']); t.put('bekci', 510, 500); t.i.hold.add('vur'); t.run(1); assert.ok(t.h.rhythm > 0); t.i.hold.clear(); t.run(RULES.rhythm.keep + 1); assert.equal(t.h.rhythm, 0);
  const b = stage(['bicme']); b.put('hamleci', 490, 500, { hp: 1 }); b.put('hamleci', 500, 560); b.i.hold.add('vur'); const steps = b.run(1.4).filter(e => e.type === 'savurus').map(e => e.step); assert.deepEqual(steps.slice(0, 3), [0, 2, 0]);
  const k = withRules(kitOf(), ['belkir']); assert.equal(k.swing[0].poise, HERO.swing[0].poise); assert.ok(k.swing[2].poise > HERO.swing[2].poise);
});
test('ATIL: Çift Adım iki kez atılır, üçüncüsü beklenir; kuralsızken ikincisi gelmez', () => {
  const count = rules => { const s = stage(rules); let n = 0; for (let k = 0; k < 3; k++) { s.i.x = k % 2 ? -1 : 1; s.i.taps.add('atil'); n += s.run(0.24).filter(e => e.type === 'atil').length; s.i.taps.clear(); } return [n, s]; };
  assert.equal(count([])[0], 1); const [n, s] = count(['cift']); assert.equal(n, 2); s.i.x = 0; s.run(2); assert.deepEqual([s.h.spare, s.h.dashRest], [1, 0]);
  const go = rules => { const q = stage(rules); q.i.x = 1; q.i.taps.add('atil'); q.run(HERO.dash.time); return q.h.x - 420; }; assert.ok(Math.abs(go([]) - HERO.dash.dist) < 4); assert.ok(Math.abs(go(['uzunadim']) - HERO.dash.dist * RULES.far) < 4);
});
test('ATIL: Karşılık bir savuruşa işler; Gölge İzi rakip başına bir kez keser; Kalkan Adımı birikmez', () => {
  const s = stage(['karsilik', 'kalkanadim']), e = s.put('bekci', 510, 500), dodge = () => { s.h.since = 0; s.h.safe = 0; assert.equal(strikeHero(s.w, cone, e, 5), 'perfect'); }; dodge(); const once = s.h.shield; assert.ok(Math.abs(once - s.h.hpMax * RULES.guard) < 1e-9); dodge(); assert.equal(s.h.shield, once);
  s.h.since = 9; s.i.hold.add('vur'); const hits = s.run(1).filter(x => x.type === 'isabet').map(x => x.crit); assert.equal(hits[0], true); assert.ok(hits.length > 1 && !hits.slice(1).includes(true)); dodge(); s.h.since = 9; s.i.hold.clear(); s.run(RULES.riposte + 0.1); assert.equal(s.h.riposte, 0);
  const g = stage(['golge']), a = g.put('hamleci', 500, 505), far = g.put('hamleci', 500, 640); g.i.x = 1; g.i.taps.add('atil'); assert.equal(g.run(0.5).filter(x => x.type === 'isabet').length, 1); assert.ok(a.hp < 5000 && far.hp === 5000);
});
test('ATIL: Soğukkanlı aralığı genişletir ama sınırsız değildir; kusursuz sayılan hiçbir an darbe yemez', () => {
  const at = (rules, since) => { const s = stage(rules), e = s.put('bekci', 480, 500); s.h.since = since; s.h.safe = Math.max(0, s.h.kit.dash.safe - since); return strikeHero(s.w, cone, e, 5); };
  assert.equal(at([], 0.2), ''); assert.equal(at(['sogukkan'], 0.2), 'perfect'); assert.equal(at(['sogukkan'], 0.3), 'hit'); assert.equal(at([], 0.1), 'perfect'); for (const rules of [[], ['sogukkan'], ['uzunadim'], ['sogukkan', 'uzunadim']]) for (let t = 0; t < withRules(kitOf(), rules).dash.safe - 1e-6; t += TICK) assert.notEqual(at(rules, t), 'hit', `${rules} ${t}`);
});
test('DÖN: Girdap çeker ama saldırandan çekmez; Savurma çarpanı ezer, bossu fırlatmaz', () => {
  const pull = (rules, state) => { const s = stage(rules), e = s.put('hamleci', 620, 500); if (state) Object.assign(e, { state, time: 9, done: true, shape: { kind: 'lane', x: 0, y: 0, x2: 1, y2: 1, half: 1 }, face: -Math.PI / 2 }); s.i.taps.add('don'); s.run(HERO.spin.windup); return 620 - e.x; }; assert.ok(Math.abs(pull([])) < 1); assert.ok(pull(['girdap']) > 12); assert.ok(Math.abs(pull(['girdap'], 'strike')) < 1);
  const s = stage(['savurma']); Object.assign(s.h, { y: 150, py: 150 }); const e = s.put('hamleci', 420, 70), boss = s.put('bekci', 520, 150); s.i.taps.add('don'); const seen = s.run(1.2); assert.ok(seen.some(x => x.type === 'carpti')); assert.ok(5000 - e.hp > HERO.spin.dmg * 2); assert.equal(5000 - boss.hp, HERO.spin.dmg); assert.equal(boss.flung, 0);
});
test('DÖN: Siper yalnızca dönerken korur, oku sahibine yollar; giden ok sana değmez; Çelik Yel dolumu eksiye indirmez', () => {
  const s = stage(['siper']), e = s.put('okcu', 600, 500), melee = s.put('bekci', 480, 500); s.i.taps.add('don'); s.run(0.05); assert.equal(strikeHero(s.w, cone, melee, 5), 'siper'); assert.equal(s.h.hp, s.h.hpMax); s.w.enemies.pop();
  s.w.arrows.push({ x: 520, y: 500, px: 520, py: 500, vx: -560, vy: 0, a: Math.PI, owner: e, half: 4, dmg: 9, t: 0, gone: false }); const seen = s.run(0.6); assert.ok(seen.some(x => x.type === 'siper')); assert.ok(e.hp < 5000); assert.equal(s.h.hp, s.h.hpMax); assert.equal(s.w.arrows.length, 0);
  s.run(0.3); s.h.safe = 0; assert.equal(strikeHero(s.w, cone, e, 5), 'hit');
  const y = stage(['yel']); for (let n = 0; n < 7; n++) y.put('hamleci', 420 + Math.cos(n) * 90, 500 + Math.sin(n) * 90); y.i.taps.add('don'); y.run(HERO.spin.windup + HERO.spin.active); assert.ok(y.h.spinRest >= 2, `${y.h.spinRest}`); assert.equal(y.h.spinBack, y.h.kit.spin.rest * RULES.wind.most);
  y.i.taps.add('don'); y.run(y.h.spinRest + 0.6); assert.ok(y.h.spinBack <= y.h.kit.spin.rest * RULES.wind.most, 'her dönüşün payı ayrıdır');
});
test('Siper: sahibi ölmüş ok geri döner, kimseye değmezse duvarda biter', () => {
  const s = stage(['siper']), dead = s.put('okcu', 700, 500); setState(dead, 'dead', 0.1); s.i.taps.add('don'); s.run(0.18); s.w.arrows.push({ x: 500, y: 500, px: 500, py: 500, vx: -560, vy: 0, a: Math.PI, owner: dead, half: 4, dmg: 9, t: 0, gone: false }); s.run(2); assert.equal(s.w.arrows.length, 0); assert.equal(s.h.hp, s.h.hpMax);
});

/* ==================== KAYIT ==================== */
test('kayıt: şema 3 ilerlemesiyle taşınır ve geçilen perdelerin puanı hazır bekler', () => {
  const old = copy(saveAt(34)); delete old.ustalik; old.v = 3; old.altin = 512; old.kosu = { bolum: 35, can: 0.6 }; old.demirci.seviye.namlu = 6; const o = openSave(old); assert.equal(o.durum, 'yukseldi'); assert.equal(pointsLeft(o.save), 3); assert.deepEqual([o.save.altin, o.save.kosu, o.save.demirci.seviye.namlu], [512, { bolum: 35, can: 0.6 }, 6]);
  assert.equal(openSave(copy(o.save)).durum, 'tamam'); assert.equal(openSave({ v: SCHEMA + 1 }).durum, 'ileri'); assert.deepEqual(resetSave(o.save).ustalik, freshMastery());
});
test('kayıt: kazanılmamış puan işlemez, uydurma kural silinir, sağlam seçim kalır', () => {
  const s = saveAt(50); for (let n = 0; n < 5; n++) givePoint(s, 'atil'); setRule(s, 'atil', 0, 'cift'); setRule(s, 'atil', 2, 'sogukkan'); assert.equal(openSave(copy(s)).durum, 'tamam');
  const cheat = openSave({ ...copy(s), ustalik: { puan: { vur: 5, atil: 5, don: 5 }, secim: { vur: ['yay', 'constructor', 'yay'], atil: ['cift', 'golge', ''], don: 'x' } } }); assert.equal(cheat.durum, 'onarildi'); assert.equal(spentPoints(cheat.save.ustalik), 0); assert.deepEqual(cheat.save.ustalik.secim, { vur: ['yay', '', ''], atil: ['cift', 'golge', ''], don: ['', '', ''] });
  for (const ustalik of [null, 5, [], {}, { puan: 7 }, { puan: { vur: NaN, atil: -2, don: '3' }, secim: [] }, { puan: { vur: 1e99 } }]) { const o = openSave({ ...copy(s), ustalik }); assert.ok(spentPoints(o.save.ustalik) <= 5); assert.equal(openSave(copy(o.save)).durum, 'tamam'); }
});

/* ==================== DAYANIKLILIK ==================== */
test('rastgele oyuncu rastgele kurallarla bütün perdelerde hiçbir sayıyı bozmaz', () => {
  for (let seed = 1; seed <= 24; seed++) {
    const R = createRandom(seed * 13), act = 1 + seed % ACTS, f = freshForge(); for (const p of Object.keys(PARTS)) { f.seviye[p] = R() * 21 | 0; f.damga[p] = PARTS[p].damga[R() * 2 | 0].id; } f.agirlik = Object.keys(WEIGHTS)[seed % 3];
    const rules = seed % 6 === 0 ? RULE_IDS : RULE_IDS.filter(() => R() < 0.5), w = createBattle({ plan: actPlan(act, 0, act * ACT - seed % 3), kit: withRules(kitOf(f), rules), seed }), i = hands();
    for (let n = 0; n < 60 * 40 && !isOver(w); n++) {
      if (n % 5 === 0) { const a = R() * 7, k = R() < 0.2 ? 0 : 1; i.x = Math.cos(a) * k; i.y = Math.sin(a) * k; for (const m of ['vur', 'atil', 'don']) if (R() < 0.3) i.taps.add(m); i.hold[R() < 0.6 ? 'add' : 'delete']('vur'); }
      step(w, i); w.events.length = 0; if (seed % 2) w.hero.hp = w.hero.hpMax;
      const h = w.hero; assert.ok(h.shield <= h.hpMax * HERO.shield + 1e-9 && h.spinRest >= 0 && h.dashRest >= 0 && h.rhythm <= RULES.rhythm.max);
      for (const o of [h, ...w.enemies]) { assert.ok(Number.isFinite(o.x + o.y + o.face + o.hp + o.vx + o.kx + (o.poise ?? 0)), `tohum ${seed}`); assert.ok(o.x >= 0 && o.y >= 0 && o.x <= ARENA.w && o.y <= ARENA.h, `tohum ${seed}`); }
      for (const a of w.arrows) assert.ok(Number.isFinite(a.x + a.y + a.vx)); for (const e of w.enemies) assert.ok(e.state === 'dead' || e.hp > 0, `tohum ${seed} ${ROLES[e.role].ad} ${e.state}`);
    }
  }
});
