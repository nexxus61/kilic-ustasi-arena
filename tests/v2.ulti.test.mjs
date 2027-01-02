/* ============================================================================
 * tests/v2.ulti.test.mjs — Ulti: dolum, okunur hazırlık, üç ayrı iş, yükseltme ve Kırık'ın hazır yeri, düğme ve tuş.
 * Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HERO, ROLES, TICK } from '../v2/js/core/tuning.js';
import { createBattle, step } from '../v2/js/core/battle.js';
import { createEnemy } from '../v2/js/core/enemies.js';
import { hitEnemy, kill, setState, stagger, strikeHero } from '../v2/js/core/combat.js';
import { FIELDS } from '../v2/js/core/fields.js';
import { CHARGE, RANK, ULTIS, WINDUP, activeUlti, freshUlti, powerOf, raiseUlti, rankBlocked, setUlti, stormReach, ultiLock } from '../v2/js/core/ulti.js';
import { buy } from '../v2/js/core/unlock.js';
import { gearOf } from '../v2/js/core/gear.js';
import { MAX_LEVEL, PARTS, kitOf } from '../v2/js/core/forge.js';
import { freshSave, openSave, resetSave } from '../v2/js/core/save.js';
import { createInput } from '../v2/js/shell/input.js';
import { ICON_NAMES } from '../v2/js/shell/icons.js';

const copy = x => JSON.parse(JSON.stringify(x)), IDS = Object.keys(ULTIS), close = (a, b, why = '') => assert.ok(Math.abs(a - b) < 1e-6, `${why} ${a} ≠ ${b}`);
function stage(id, more = {}) { const w = createBattle({ seed: 5, kit: { ...kitOf(), crit: 0, ulti: id && { id, power: 1 }, ...more } }); w.phase = 'dur'; w.axes.speed = 0; Object.assign(w.hero, { x: 300, y: 500, face: 0 }); return w; }
const foe = (w, dx, dy = 0, role = 'hamleci') => { const e = createEnemy(w, role, w.hero.x + dx, w.hero.y + dy); setState(e, 'roam'); e.hp = e.hpMax = 5000; e.poise = e.poiseMax = 5000; e.rest = 1e9; w.enemies.push(e); return e; };
const hands = () => { const taps = new Set(); return { x: 0, y: 0, taps, move() { return { x: this.x, y: this.y }; }, held: () => false, consume: a => taps.delete(a) }; };
const run = (w, i, sec, each) => { for (let t = 0; t < sec - 1e-9; t += TICK) { step(w, i); each?.(t + TICK); } };
const fire = w => { const i = hands(); w.hero.ult = 1; i.taps.add('ulti'); step(w, i); assert.equal(w.hero.act, 'ulti'); return i; };

test('üç ulti üç ayrı iş yapar; her birinin adı, cümlesi, ikonu ve ortak hazırlığı var', () => {
  assert.equal(IDS.length, 3); assert.ok(WINDUP >= 0.35 && WINDUP <= 0.5); assert.equal(new Set(IDS.map(id => ULTIS[id].ne)).size, 3);
  for (const id of IDS) { assert.ok(ICON_NAMES.includes(id)); assert.ok(ULTIS[id].tam.length > 40 && !('windup' in ULTIS[id]), id); } assert.equal(ULTIS.firtina.altin, 0);
});
test('dolum: vurdukça dolar, kusursuz kaçınma on vuruşa bedeldir, dolunca bir kez haber verir', () => {
  const w = stage('yargi'), h = w.hero, e = foe(w, 70), i = hands(), hit = kind => { hitEnemy(w, e, { dmg: 1, poise: 0, push: 0, x: h.x, y: h.y, kind }); step(w, i); };
  hit('vur'); close(h.ult, CHARGE.hit.vur); hit('don'); close(h.ult, CHARGE.hit.vur + CHARGE.hit.don); const had = h.ult; for (const k of ['koz', 'tuzak', 'rakip', 'firtina', 'yargi', 'tepkime']) hit(k); close(h.ult, had);
  h.since = 0; strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, e, 10); step(w, i); close(h.ult, had + CHARGE.kusursuz); assert.ok(CHARGE.kusursuz >= CHARGE.hit.vur * 10);
  w.events.length = 0; for (let k = 0; k < 90; k++) hit('vur'); assert.equal(h.ult, 1); assert.equal(w.events.filter(x => x.type === 'ulti_hazir').length, 1); assert.ok(1 / CHARGE.hit.vur > 50);
  const bare = stage(null); foe(bare, 70); assert.deepEqual(bare.hooks, {});
});
test('dolmadan, rakip yokken veya takılı değilken basış işe yaramaz ve dolumu harcamaz', () => {
  const w = stage('yargi'), i = hands(); foe(w, 70); w.hero.ult = 0.99; i.taps.add('ulti'); step(w, i); assert.notEqual(w.hero.act, 'ulti'); assert.ok(i.taps.has('ulti'));
  const empty = stage('yargi'); empty.hero.ult = 1; const j = hands(); j.taps.add('ulti'); step(empty, j); assert.equal(empty.hero.ult, 1); assert.notEqual(empty.hero.act, 'ulti');
  const none = stage(null); foe(none, 70); none.hero.ult = 1; const k = hands(); k.taps.add('ulti'); step(none, k); assert.notEqual(none.hero.act, 'ulti');
});
test('hazırlık okunur: süresi dolmadan hiçbir ulti iş yapmaz, nişan başta kilitlenir, darbe onu bozmaz, hazırlıkta ATIL kaçırmaz', () => {
  for (const id of IDS) {
    const w = stage(id), e = foe(w, 80), i = fire(w), h = w.hero, aim = h.aim; assert.ok(w.events.some(x => x.type === 'ulti_basla' && x.id === id)); let first = 0;
    e.y += 160; run(w, i, WINDUP + 0.1, t => { if (!first && w.events.some(x => x.type === 'ulti')) first = t; if (!first) assert.ok(e.hp === 5000 && !w.fields.length && !h.shield, id); if (t < WINDUP - 0.02 || id !== 'firtina') i.taps.add('atil'); else i.taps.delete('atil'); });
    assert.ok(first >= 0.35 && first <= 0.5, `${id}: ${first}`); assert.equal(h.aim, aim); assert.equal(w.tally.dashes, 0, id); assert.equal(w.tally.ultis, 1);
  }
  const w = stage('yargi'), e = foe(w, 80), i = fire(w); w.hero.safe = 0; strikeHero(w, { kind: 'disc', x: w.hero.x, y: w.hero.y, r: 60 }, e, 5); assert.equal(w.hero.act, 'ulti'); run(w, i, 0.6); assert.ok(e.hp < 5000);
});
test('Fırtına hazırlığı bitince ATIL ile bırakılır: atılış ultiyi bitirir ve korur; ötekiler bırakılmaz', () => {
  for (const id of IDS) {
    const w = stage(id); foe(w, 80); const i = fire(w); run(w, i, WINDUP + 0.05); i.x = 1; i.taps.add('atil'); run(w, i, 0.05);
    if (id === 'firtina') { assert.equal(w.hero.act, 'dash'); assert.ok(w.hero.safe > 0); } else assert.equal(w.tally.dashes, 0, id); w.events.length = 0; run(w, i, 1); if (id === 'firtina') assert.ok(!w.events.some(e => e.kind === 'firtina'), 'bırakılan fırtına kesmez');
  }
});
test('ulti kritiğin ve hızın kazancını taşır: takım büyüdükçe VUR\'un gerisinde kalmaz', () => {
  const most = { seviye: Object.fromEntries(Object.keys(PARTS).map(p => [p, MAX_LEVEL])), damga: {}, agirlik: 'denge' };
  const cut = (kit, n, sec, id) => { // n: önünde ve çevresinde duran rakip
    const w = createBattle({ kit: { ...kit, ulti: id ? { id, power: 1 } : null }, seed: 5 }), h = w.hero; w.phase = 'deney'; w.enemies = [];
    const list = Array.from({ length: n }, (_, k) => { const e = createEnemy(w, 'hamleci', 0, 0); Object.assign(e, { state: 'roam', hp: 1e9, hpMax: 1e9, poise: 1e9, poiseMax: 1e9, at: (k - (n - 1) / 2) * 0.5 }); w.enemies.push(e); return e; });
    const i = hands(); if (id) { h.ult = 1; i.taps.add('ulti'); } else i.held = k => k === 'vur';
    for (let t = 0; t < Math.round(sec * 60); t++) { for (const e of list) { Object.assign(e, { x: h.x + Math.cos(e.at) * 72, y: h.y + Math.sin(e.at) * 72, kx: 0, ky: 0, rest: 99 }); } step(w, i); w.events.length = 0; }
    return list.reduce((s, e) => s + 1e9 - e.hp, 0);
  };
  for (const forge of [undefined, most]) {
    const kit = kitOf(forge), gain = (id, n) => { const { live, end } = ULTIS[id], sec = WINDUP + live + end; return cut(kit, n, sec, id) / (cut(kit, n, 60) / 60 * sec); };
    assert.ok(gain('yargi', 1) > 1.2, `Yargı tek rakipte: ${gain('yargi', 1)}`); assert.ok(gain('firtina', 3) > 1.2, `Fırtına üç rakipte: ${gain('firtina', 3)}`);
  }
});
test('dolum: aynı atılışta geçilen ikinci darbe az doldurur', () => {
  const w = stage('yargi'), h = w.hero, e = foe(w, 300), pass = () => { const was = h.ult; h.since = 0; strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, e, 5); step(w, hands()); return h.ult - was; }; h.ult = 0; h.slips = 0;
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`); near(pass(), CHARGE.kusursuz); near(pass(), CHARGE.ard); near(pass(), CHARGE.ard); assert.ok(CHARGE.kusursuz + CHARGE.ard * 2 < 0.25);
});
test('Kılıç Fırtınası: yürürken çevresini art arda keser, okları düşürür, menzilinin dışına değmez', () => {
  const w = stage('firtina'), inn = foe(w, 90), out = foe(w, 330), i = fire(w), x = w.hero.x; let hits = 0; w.arrows.push({ x: w.hero.x + 60, y: w.hero.y, px: 0, py: 0, vx: 0, vy: 0, a: 0, t: 0, owner: inn, gone: false, back: false });
  run(w, i, WINDUP + ULTIS.firtina.live + 0.3, t => { i.y = t > 1.4 ? 1 : 0; hits += w.events.filter(e => e.type === 'isabet' && e.kind === 'firtina').length; w.events.length = 0; });
  assert.ok(hits >= 3 && hits <= ULTIS.firtina.live / ULTIS.firtina.every, `${hits}`); assert.equal(out.hp, 5000); assert.equal(w.arrows.length, 0); assert.ok(w.hero.y > 650 && Math.abs(w.hero.x - x) < 5); assert.equal(w.hero.act, 'free'); assert.ok(stormReach(w.hero.kit) < w.hero.kit.spin.reach);
});
test('Yargı: önündeki sırayı bir kez vurur, kalkanı kırar; arkadakine ve yandakine değmez', () => {
  const w = stage('yargi'), line = [foe(w, 90, 0, 'kalkanli'), foe(w, 180, 20), foe(w, 330, -20)], safe = [foe(w, -80), foe(w, 180, 140)], i = fire(w); let hits = 0; line[0].face = Math.PI;
  run(w, i, 1.2, () => { hits += w.events.filter(e => e.type === 'isabet' && e.kind === 'yargi').length; w.events.length = 0; });
  assert.equal(hits, 3); for (const e of line) close(5000 - e.hp, ULTIS.yargi.dmg * HERO.swing[0].dmg); assert.ok(line[0].broken); for (const e of safe) assert.equal(e.hp, 5000);
});
test('Sığınak: kalkan verir, oku söndürür, gireni ağırlaştırır, az iyileştirir ve süresi dolunca kalkar', () => {
  const w = stage('siginak'), e = foe(w, 90), h = w.hero; h.hp = h.hpMax * 0.4; const i = fire(w); run(w, i, WINDUP + 0.05); close(h.shield, h.hpMax * ULTIS.siginak.shield); assert.equal(w.fields[0].kind, 'siginak');
  let slow = false; run(w, i, 1, t => { slow ||= e.haste < 1; if (Math.abs(t - 0.5) < TICK) w.arrows.push({ x: h.x + 200, y: h.y, px: 0, py: 0, vx: -560, vy: 0, a: Math.PI, t: 0, owner: e, gone: false, back: false }); }); assert.ok(slow); assert.equal(w.arrows.length, 0); assert.equal(w.tally.hits, 0);
  run(w, i, FIELDS.siginak.time); assert.equal(w.fields.length, 0); assert.equal(e.hp, 5000); const got = h.hp / h.hpMax - 0.4; assert.ok(got > 0.05 && got <= FIELDS.siginak.heal * FIELDS.siginak.time / FIELDS.siginak.every + 1e-9, `${got}`);
  h.hp = h.hpMax * 0.4; h.x = 700; const j = hands(); w.fields.length = 0; h.ult = 1; e.x = 760; j.taps.add('ulti'); step(w, j); run(w, j, 0.6); h.x = 300; const before = h.hp; run(w, j, 2); close(h.hp, before, 'çemberin dışında iyileşme yok');
});
test('yenilen kahramanın ultisi susar; ilk hamlesinden önce sersemleyen boss savaşı bozmaz', () => {
  const w = stage('firtina'), e = foe(w, 80), i = fire(w); run(w, i, WINDUP + 0.1); w.hero.hp = 0; const { hp } = e; run(w, i, 1); assert.equal(e.hp, hp);
  const b = stage('yargi'), boss = createEnemy(b, 'bekci', 380, 500); setState(boss, 'roam'); b.enemies.push(boss); stagger(b, boss, 0.2); run(b, hands(), 1); assert.ok(Number.isFinite(boss.rest)); assert.ok(kill && ROLES.bekci);
});

/* ==================== KAYIT VE YÜKSELTME ==================== */
const rich = (enBolum, altin = 5000) => { const s = freshSave(1); s.enBolum = enBolum; s.altin = altin; return s; };
test('açılma ve güç: altınla üç basamak; Kırık basamakları kayıtta hazır, gücü şimdiden sayılır ama satın alınamaz', () => {
  const s = rich(29); assert.equal(ultiLock(s, 'firtina'), 'yol'); assert.ok(!setUlti(s, 'firtina')); assert.equal(gearOf(s).ulti, null);
  s.enBolum = 70; assert.ok(setUlti(s, 'firtina')); assert.deepEqual(activeUlti(s), { id: 'firtina', power: 1 }); assert.ok(!setUlti(s, 'yargi')); assert.ok(!raiseUlti(s, 'yargi')); assert.equal(rankBlocked(s, 'yargi'), 'kilit');
  const cost = RANK.altin.price.reduce((a, b) => a + b, 0); for (let i = 0; i < RANK.altin.max; i++) assert.ok(raiseUlti(s, 'firtina')); assert.equal(s.altin, 5000 - cost); assert.equal(rankBlocked(s, 'firtina'), 'son'); assert.ok(!raiseUlti(s, 'firtina')); close(activeUlti(s).power, 1 + RANK.altin.max * RANK.altin.per);
  assert.ok(buy(s, ULTIS.siginak, 'siginak', s.ulti.acik)); s.altin = 0; assert.equal(rankBlocked(s, 'siginak'), 'altin');
  assert.equal(s.kirik, 0); assert.deepEqual(s.ulti.kirik, { firtina: 0, yargi: 0, siginak: 0 }); s.ulti.kirik.firtina = RANK.kirik.max; close(gearOf(s).ulti.power, powerOf(3, 5)); assert.ok(powerOf(3, 5) > powerOf(3, 0)); assert.ok(setUlti(s, '')); assert.equal(activeUlti(s), null);
  const one = stage('yargi'), two = stage('yargi', { ulti: { id: 'yargi', power: 1.3 } }); const [a, b] = [one, two].map(w => { const e = foe(w, 80); run(w, fire(w), 0.7); return 5000 - e.hp; }); close(b, a * 1.3);
});
test('kayıt şeması 5: ulti ve Kırık taşınır, bozuk alan yalnızca kendisi onarılır, sıfırlanınca gider', () => {
  const s = rich(75, 30); s.ulti = { acik: ['yargi'], secili: 'yargi', altin: { firtina: 1, yargi: 3, siginak: 0 }, kirik: { firtina: 0, yargi: 2, siginak: 0 }, yemin: freshUlti().yemin }; s.kirik = 12; assert.deepEqual(openSave(copy(s)), { durum: 'tamam', save: s, sorunlar: [] });
  for (const v of [2, 3, 4]) { const old = copy(s); old.v = v; for (const k of ['ulti', 'kirik', 'tilsim', 'runler']) delete old[k]; const o = openSave(old); assert.equal(o.durum, 'yukseldi'); assert.deepEqual(o.save.ulti, freshUlti()); assert.equal(o.save.kirik, 0); assert.equal(openSave(o.save).durum, 'tamam'); }
  const fix = (more, check) => { const o = openSave({ ...copy(s), ...more }); assert.equal(o.durum, 'onarildi'); assert.equal(o.save.altin, 30); check(o.save); assert.equal(openSave(o.save).durum, 'tamam'); };
  fix({ ulti: null }, x => { assert.deepEqual(x.ulti, freshUlti()); assert.equal(x.kirik, 12); }); fix({ kirik: -4 }, x => { assert.equal(x.kirik, 0); assert.deepEqual(x.ulti, s.ulti); });
  fix({ ulti: { ...copy(s.ulti), altin: { firtina: 99, yargi: 'x' } } }, x => { assert.deepEqual(x.ulti.altin, { firtina: 3, yargi: 0, siginak: 0 }); assert.equal(x.ulti.secili, 'yargi'); assert.deepEqual(x.ulti.kirik, s.ulti.kirik); });
  fix({ ulti: { acik: ['siginak', 'x'], secili: 'constructor', altin: { yargi: 2, siginak: 2 }, kirik: { siginak: 9 } } }, x => assert.deepEqual(x.ulti, { acik: ['siginak'], secili: '', altin: { firtina: 0, yargi: 0, siginak: 2 }, kirik: { firtina: 0, yargi: 0, siginak: 5 }, yemin: freshUlti().yemin }));
  fix({ enBolum: 35 }, x => { assert.equal(x.ulti.secili, ''); assert.equal(x.ulti.altin.yargi, 0); assert.equal(x.ulti.altin.firtina, 1); }); assert.deepEqual(resetSave(s).ulti, freshUlti()); assert.equal(resetSave(s).kirik, 0);
});

/* ==================== DÜĞME VE TUŞ ==================== */
test('Q ultiye bağlıdır; ULTİ düğmesi öteki üçüne değmez, parmağa yeter ve düğme payının içindedir', () => {
  const input = createInput({ now: () => 0 }), on = {}, target = { addEventListener(t, f) { on[t] = f; } }; input.listen(target, () => true); on.keydown({ code: 'KeyQ', repeat: false, preventDefault() {} }); assert.ok(input.consume('ulti'));
  const css = readFileSync(new URL('../v2/css/fight.css', import.meta.url), 'utf8'), num = (id, prop) => +new RegExp(`\\.act\\.${id} \\{[^}]*${prop}: (?:calc\\()?(\\d+)px`).exec(css)[1];
  const keys = ['vur', 'atil', 'don', 'ulti'].map(id => { const d = num(id, 'width'); return { id, d, x: num(id, 'right') + d / 2, y: num(id, 'bottom') + d / 2 }; }), pad = +/\.pad \{[^}]*height: calc\((\d+)px/.exec(css)[1];
  for (const [i, a] of keys.entries()) { assert.ok(a.d >= 60 && a.y + a.d / 2 <= pad && a.x + a.d / 2 <= 200, a.id); for (const b of keys.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= (a.d + b.d) / 2 + 6, `${a.id} ile ${b.id}`); }
});
