/* ============================================================================
 * tests/v2.yol.test.mjs — v2'nin yolu, ilk boss, altın, Demirci ve kayıt.
 * Çalıştırma: node --test   (Motorun kendisini tarayıcısız oynatır.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENA, HERO, ROLES, TICK, axesAt } from '../v2/js/core/tuning.js';
import { createRandom, touches } from '../v2/js/core/geometry.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { createEnemy, movesFor } from '../v2/js/core/enemies.js';
import { hitEnemy, stagger, strikeHero } from '../v2/js/core/combat.js';
import { ACT, ACTS, CURVES, OPEN, PILOT, actGold, actOf, actPlan, budgetAt, climb, goldAt, growthAt, helpersAt, isBoss, lastAct, pressureAt, roomPlan } from '../v2/js/core/road.js';
import { DEEP, MAX_LEVEL, PARTS, STAMPS, STAMP_AT, WEIGHTS, blocked, capOf, freshForge, kitOf, opensAt, priceOf, setStamp, setWeight, takeApart, upgrade, worthOf } from '../v2/js/core/forge.js';
import { CHIEFS, MOVES as DRILL, MOVE_NAMES, chiefAt } from '../v2/js/core/bosses.js';
import { loverOf } from '../v2/js/core/lover.js';
import { EPOCHS, HEROES, LOVER_AT, bossAt, epochOf } from '../v2/js/core/story.js';
import { AGES, ageOf } from '../v2/js/view/styles.js';
import { AGE_NAMES, bossTip } from '../v2/js/lore.js';
import { SCHEMA, clearRoom, freshSave, leaveRoom, openSave } from '../v2/js/core/save.js';
import { GOLD_CAP, earn } from '../v2/js/core/unlock.js';

function hands() { const h = { x: 0, y: 0, hold: new Set(), taps: new Set(), move: () => ({ x: h.x, y: h.y }), held: a => h.hold.has(a), consume: a => h.taps.delete(a) }; return h; }
const forgeWith = (levels = {}, stamps = {}) => { const f = freshForge(); Object.assign(f.seviye, levels); Object.assign(f.damga, stamps); return f; };
/* Boş arena: rakibi test koyar. */
function stage({ kit = kitOf(), act = 3 } = {}) {
  const w = createBattle({ plan: actPlan(act, 0, act * ACT), kit, seed: 5 }); w.phase = 'test'; Object.assign(w.hero, { x: 400, y: 500, face: 0 }); w.axes = axesAt(0.4); w.axes.predict = 0; w.growth = { hp: 1, dmg: 1, poise: 1 };
  const put = (role, x, y) => { const e = createEnemy(w, role, x, y); e.state = 'roam'; e.rest = e.hopRest = 99; w.enemies.push(e); return e; };
  const run = (sec, input = hands(), each) => { const all = []; for (let i = 0; i < Math.round(sec / TICK); i++) { w.events.length = 0; step(w, input); all.push(...w.events.map(e => ({ ...e }))); each?.(w); } return all; };
  const begin = (e, id) => { e.move = ROLES[e.role].attack || DRILL[id]; e.state = 'windup'; e.t = 0; e.time = 1; e.locked = e.done = false; e.shape = null; e.blow = ++w.blows; };
  return { w, h: w.hero, put, run, begin };
}
const all = Array.from({ length: OPEN }, (_, i) => i + 1);
/* Yolun mührü (2.11.0): çağ başına on perde özeti, yanında tuzakların ve bossların özeti. Bilerek yapılan bir değişiklikte hata iletisindeki yenisi yazılır. */
const PILOT_MARK = {
  1: 't3xdzu thgbts 9q7z4o 1r0drs3 1sle4yg 1jaw6xx 19vmrr1 jw1j4n fr9z9p yh737l 1wsiuwz 1kipulc',
  2: '16uwdw3 1ydqvem ras24x hc0igt e57b3o hy5bw5 18g63rg 13tng8f 1czqc17 1hgm328 1rhcshr 1qewa0t',
  3: 'qhwy2t 1gm0izc g483iw 10p9jel qijufk 13wlc19 102qlhu 5td4qh 2g7in0 1fgfkok 1uy9j1x 40zxal',
  4: '15n1nd4 134iiyd brmox3 1b8p9q 132ozrq 19fu9hr yleaty 19orxv3 ysfpwt 1y5q9d5 1tfk853 dm0h9w',
  5: 'c6e3cu gbwbek pjkb38 1e376r 1yw1pld 1twnfrw 1afhmaz 1w9yecy r52ok7 y4ullx wdmzvt liq07n',
  6: '1vzmhbx 80qdkq tc221o rejju2 1unfhws 17bbmx2 j14jja a15pk3 45u5r4 1tups1u 1grzu5d ebug16',
  7: 'i11cdt 1swzoqu 1jsti8m 1wpmjh2 j0uz6o gqaby1 1n1aafa dr6nji 1wt18n9 k7npbg 1ordqzz 1veb9x',
  8: '19sc72h 7a9c20 ubdnqu 1jueztu uamapa 17h4q0z dodewq 1qx28e3 9nwykp 1n6b848 f1ilpt 6otnvz',
  9: '1aaybyn q4pesw 1ksmu3r 1y79pba tbij3u 17ot3gl rm3c4v hsyatd c2fxm2 1sflma4 yrop5n 1rovn8c',
  10: '1x6x1uj glsodi 1mosg2i nmm3ha 1tphrep v4n8gj 1iw5ohz 1i1kcwf jvxr26 1qhxq5i 46k8or ujaf3n'
};

/* ==================== YOL ==================== */
test('yol: her bölümün odası vardır, her onuncusu bosstur, aynı bölüm hep aynı odadır', () => {
  for (const n of all) {
    const p = roomPlan(n); assert.deepEqual(roomPlan(n), p); assert.equal(p.boss, n % 10 === 0);
    assert.ok(p.waves.length >= 1 && p.waves.every(v => v.length >= 1 && v.length <= 5 && v.every(r => ROLES[r])), `bölüm ${n}`);
    assert.equal(p.waves.flat().some(r => ROLES[r].boss), p.boss); if (p.boss) assert.ok(p.helpers.length);
    assert.ok(isBoss(n) || n < ACT || p.waves.flat().reduce((s, r) => s + ROLES[r].cost, 0) >= budgetAt(n) - 0.5);
  }
  assert.deepEqual(all.slice(0, ACT).map(n => new Set(roomPlan(n).waves.flat()).size > 0), Array(ACT).fill(true));
  const first = r => all.find(n => roomPlan(n).waves.flat().includes(r)); assert.ok(first('hamleci') < first('okcu') && first('okcu') < first('kalkanli') && first('kalkanli') < ACT);
});
test('yol: baskı ve rakip gücü hiç gerilemez (perde başındaki kısa nefes dışında), sınırı aşmaz', () => {
  for (const n of all.slice(1)) {
    assert.ok(pressureAt(n) > pressureAt(n - 1) || n % ACT === 1, `baskı ${n}`); assert.ok(pressureAt(n) >= 0 && pressureAt(n) <= 1);
    for (const k of ['hp', 'dmg', 'poise']) assert.ok(growthAt(n)[k] > growthAt(n - 1)[k]);
  }
  for (let a = 2; a <= ACTS; a++) assert.ok(pressureAt(a * ACT) > pressureAt((a - 1) * ACT));
  assert.deepEqual(growthAt(1), { hp: 1, dmg: 1, poise: 1 });
});
test('yol: perde planı istenen bölümden başlar; açılan en ileri perde bosstan sonra ilerler', () => {
  assert.deepEqual(actPlan(3).rooms.map(r => r.bolum), [21, 22, 23, 24, 25, 26, 27, 28, 29, 30]); assert.deepEqual(actPlan(3, 26, 27).rooms.map(r => r.bolum), [27, 28, 29, 30]);
  assert.deepEqual([0, 9, 10, 11, 99, 100, 999, 1000].map(lastAct), [1, 1, 2, 2, 10, 11, 100, 100]);
});

test('yol mühürlüdür: her perdenin odaları ve sayıları, çağın tuzakları ve bossları bilerek değiştirilmedikçe aynı kalır', () => {
  const digest = x => { let h = 7; for (const ch of JSON.stringify(x)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h.toString(36); }, six = x => +x.toFixed(6), now = {};
  for (let c = 0; c < OPEN / 100; c++) {
    const rooms = all.slice(c * 100, c * 100 + 100).map(n => roomPlan(n)), acts = Array.from({ length: 10 }, (_, a) => rooms.slice(a * ACT, a * ACT + ACT).map(p => [p.waves, p.coins, p.marks, six(p.pressure), six(p.growth.hp), six(p.growth.dmg), six(p.growth.poise)]));
    now[c + 1] = [...acts, rooms.map(p => p.traps.map(t => t.kind)), rooms.filter(p => p.boss).map(p => [p.helpers, p.chief])].map(digest).join(' ');
  }
  assert.deepEqual(now, PILOT_MARK);
});
test('yol: 101 sonrasında aynı perdede iki oda aynı kurguyu oynamaz, komşu perdeler ayrıdır', () => {
  const look = n => roomPlan(n).waves.map(v => v.join()).join('|');
  for (let a = PILOT / ACT + 1; a <= ACTS; a++) { const rooms = Array.from({ length: ACT - 1 }, (_, i) => look((a - 1) * ACT + i + 1)); assert.equal(new Set(rooms).size, ACT - 1, `perde ${a}`); if (a > PILOT / ACT + 1) assert.ok(rooms.filter((r, i) => r === look((a - 2) * ACT + i + 1)).length <= 1, `perde ${a}`); assert.notDeepEqual(helpersAt(a), helpersAt(a - 1)); }
  assert.ok(new Set(all.slice(PILOT).filter(n => !isBoss(n)).map(look)).size > 300);
});
test('yol: tek parça tırmanır; ilk yüz ikinciden 1,85–2,5 kat diktir, 500–600 duvardır, hiçbir yüz bölüm düzleşmez', () => {
  const curves = { baskı: CURVES.pressure, can: CURVES.growth.hp, darbe: CURVES.growth.dmg, denge: CURVES.growth.poise, bütçe: CURVES.budget };
  for (const [ad, c] of Object.entries(curves)) {
    const f = n => climb(c, n), span = f(OPEN) - f(1), rise = a => f(a + 100) - f(a), first = (f(100) - f(1)) / (f(200) - f(101));
    for (const n of all.slice(1)) assert.ok(f(n) > f(n - 1), `${ad} ${n}`); assert.ok(first > 1.85 && first < 2.5, `${ad}: ilk yüz ikinciden ${first.toFixed(2)} kat dik`);
    for (let n = 100; n < OPEN; n += 100) { assert.ok(rise(n) > span * 0.05, `${ad} ${n}: ${(rise(n) / span).toFixed(3)}`); if (n !== CURVES.gate) assert.ok(rise(n) < rise(CURVES.gate) * 0.75, `${ad} ${n} duvardan dik`); }
    for (let n = CURVES.wall; n < OPEN - 100; n += 100) assert.ok(rise(n + 100) >= rise(n) * 0.93, `${ad}: ${n} sonrası gevşiyor`); // duvarın ardında gevşeme yoktur
  }
});
test('on çağ: yolu eksiksiz böler; adı, zemini, duvarı ve lambası ayrıdır, zemin uyarıdan soluktur', () => {
  assert.equal(EPOCHS.length, 10); assert.equal(AGES.length, 10); assert.equal(AGE_NAMES.length, 10); assert.equal(new Set(AGE_NAMES).size, 10);
  for (const n of all) assert.equal(actPlan(actOf(n), 0, n).cag, Math.ceil(n / 100));
  assert.equal(new Set(AGES.map(a => `${a.ton} ${a.duvar}`)).size, 10); for (let c = 1; c <= 10; c++) assert.ok(ageOf(c).doy <= 14, `çağ ${c}: zemin doygun`);
});

/* ==================== ALTIN ==================== */
test('altın: odanın payı rakiplere eksiksiz bölünür, geçilmiş bölüm yarısını verir, perde tablosu tutar', () => {
  for (const n of all) for (const best of [0, OPEN]) { const p = roomPlan(n, best); assert.equal(p.coins.flat().reduce((a, b) => a + b, 0), goldAt(n, n <= best)); assert.ok(p.coins.flat().every(c => Number.isInteger(c) && c >= 0)); }
  for (let a = 1; a <= ACTS; a++) { const sum = Array.from({ length: ACT }, (_, i) => goldAt((a - 1) * ACT + i + 1)).reduce((x, y) => x + y); assert.ok(Math.abs(sum - actGold(a)) <= 5, `perde ${a}: ${sum}`); }
  assert.ok(goldAt(30, true) <= goldAt(30) / 2 + 0.5);
});
test('altın: ölen rakip yere bırakır, oda temizlenince kazanılır; temizlenmeyen oda vermez', () => {
  const w = createBattle({ plan: actPlan(1, 0, 2), kit: kitOf(), seed: 3 }); let cleared = null;
  for (let n = 0; n < 60 * 60 && !cleared; n++) { w.hero.safe = 9; for (const e of w.enemies) if (e.state === 'roam' && w.phaseT > 2) { e.bleed = 1; e.bleedBy = 1e6; break; } step(w); cleared = w.events.find(e => e.type === 'temiz'); if (!cleared) assert.equal(w.gold, 0); w.events.length = 0; }
  assert.equal(w.gold, goldAt(2)); assert.equal(cleared.gold, goldAt(2)); assert.equal(cleared.bolum, 2); assert.equal(w.loot, 0);
});

/* ==================== BOSS ==================== */
const MOVES = Object.keys(ROLES.bekci.moves), EVERY = Object.keys(DRILL);
test('boss: her hamlesi önce uyarır, kilitten vuruşa kaçacak süre kalır, sonra açık kalır', () => {
  for (const id of EVERY) for (const p of [0, 1]) {
    const { w, put, run, begin } = stage(), e = put('bekci', 560, 500); w.axes = axesAt(p); w.axes.predict = 0; begin(e, id); w.hero.safe = 99; let lock = 0, open = 0;
    run(4, hands(), () => { if (e.state === 'windup' && e.locked) lock += TICK; if (e.state === 'recover') open += TICK; }); assert.ok(lock >= 0.24, `${id} ${p}: ${lock.toFixed(2)}`); assert.ok(open >= 0.6, `${id}: ${open.toFixed(2)}`);
  }
});
test('boss: yerinde duran vurulur, zamanında kaçan kurtulur', () => {
  /* Kaçış: savurmadan ve atlamadan uzağa ATIL, halkanın içinden ATIL, yarığın arasına yürüme. */
  const out = {
    savur: (h, i, e) => { if (e.locked && e.t > e.time - 0.2) { i.x = -1; i.taps.add('atil'); } }, atla: (h, i, e) => { if (e.locked) { i.x = -1; if (e.t > e.time - 0.1) i.taps.add('atil'); } },
    halka: (h, i, e) => { if (e.state === 'strike' && Math.abs(h.x - e.x) - e.shape.rad < 60) { i.x = 1; i.taps.add('atil'); } }, yarik: (h, i, e) => { i.y = e.locked ? 1 : 0; }
  };
  out.pence = out.cark = out.savur; out.ucurum = (h, i, e) => { if (e.locked) { i.x = -1; if (e.t > e.time - 0.24) i.taps.add('atil'); } }; out.yelpaze = (h, i, e) => { if (e.locked) { i.y = Math.abs(h.y - 500) < 26 ? 1 : 0; } }; out.zincir = out.hamle = out.yaylim = (h, i, e) => { if (e.locked) { i.y = 1; i.taps.add('atil'); } };
  for (const id of EVERY) for (const dodge of [false, true]) {
    const { w, h, put, run, begin } = stage(), i = hands(), far = { savur: 530, pence: 530, cark: 520 }[id] || 640, e = put('bekci', far, 500); begin(e, id); w.axes.lock = 1;
    run(id === 'halka' ? 2.2 : 1.6, i, () => { i.x = i.y = 0; if (dodge && (e.state === 'windup' || e.state === 'strike')) out[id](h, i, e); }); assert.equal(w.tally.hits, dodge ? 0 : 1, `${id} kaçış ${dodge}`);
  }
});
test('boss: hamleler perdeyle açılır, aynısı arka arkaya gelmez, uzaklığa uyanlar seçilir', () => {
  for (const [act, list] of [[1, ['savur', 'atla']], [2, ['savur', 'atla', 'halka']], [3, MOVES]]) { const { w, put } = stage({ act }), e = put('bekci', 560, 500); assert.deepEqual(movesFor(w, e, 150), list); e.last = 'savur'; e.run = 1; assert.ok(!movesFor(w, e, 150).includes('savur')); }
  const { w, put } = stage(), e = put('bekci', 460, 500); assert.ok(!movesFor(w, e, 60).includes('atla')); assert.ok(movesFor(w, e, 60).length);
});
test('yüz boss: her 50\'de adı hikâyeden gelen büyük boss, aralarında seksen perde bossu; adları ve takımları ayrıdır', () => {
  assert.equal(CHIEFS.length, ACTS); assert.equal(CHIEFS.filter(c => c.buyuk).length, 20); assert.equal(new Set(CHIEFS.map(c => c.ad)).size, 100);
  const sets = CHIEFS.filter(c => c.no > PILOT).map(c => `${Object.keys(c.moves).sort()} ${c.r}`); assert.equal(new Set(sets).size, sets.length, 'iki bossun dövüşü aynı');
  for (const c of CHIEFS) {
    const n = c.no, list = Object.keys(c.moves); assert.equal(chiefAt(n), c); assert.equal(roomPlan(n).chief, c); assert.equal(chiefAt(n + 1), null); assert.equal(c.buyuk, n % 50 === 0); assert.ok(c.ad.length > 3 && c.ad.length <= 28, c.ad); assert.equal(c.look.cag, epochOf(n).no);
    assert.ok(list.length >= 2 && list.every(k => DRILL[k] && MOVE_NAMES[k])); assert.ok(list.includes(c.imza)); assert.ok(bossTip(n / ACT, c).length > 20, n); assert.ok(list.some(k => DRILL[k].min === 0) && list.some(k => DRILL[k].range > 200), `${n}: dibinde de uzakta da hamlesi olmalı`);
    if (LOVER_AT.includes(n)) { assert.ok(c.sevgili); assert.doesNotMatch(c.ad, /Alaz|Sera|Sevgili/); } else { assert.ok(!c.sevgili); if (c.buyuk) assert.equal(c.ad, bossAt(n)); }
  }
  for (let i = 1; i < 100; i++) assert.notDeepEqual(Object.keys(CHIEFS[i].moves).sort().join() + CHIEFS[i].ad, Object.keys(CHIEFS[i - 1].moves).sort().join() + CHIEFS[i - 1].ad);
});
test('yüz boss: her biri motorda dövüşür (Sevgili kendi kitiyle); dağarcığın hepsi kullanılır, sayılar bozulmaz', () => {
  const used = new Set();
  for (const c of CHIEFS) {
    const w = createBattle({ plan: actPlan(c.no / ACT, 0, c.no), kit: { ...kitOf(), hp: 1e6 }, seed: c.no }), done = new Set(), i = hands(), R = createRandom(c.no);
    for (let t = 0; t < 26 / TICK; t++) { if (t % 40 === 0) { const a = R() * 6.28; i.x = Math.cos(a); i.y = Math.sin(a); } w.hero.hp = w.hero.hpMax; step(w, i); w.events.length = 0; const b = w.enemies.find(e => e.cfg.boss); if (b) { if (c.sevgili) assert.equal(b.cfg.ad, c.ad); else assert.equal(b.cfg, c); assert.ok(Number.isFinite(b.x + b.y + b.hp)); if (b.state === 'recover') done.add(Object.keys(b.cfg.moves).find(k => b.cfg.moves[k] === b.move)); } }
    assert.ok(done.size >= 2, `${c.no} ${c.ad}: ${[...done]}`); if (!c.sevgili) done.forEach(k => used.add(k));
  }
  assert.deepEqual([...used].sort(), [...EVERY].sort(), 'dağarcıkta hiç kullanılmayan hamle var');
});
test('yüz boss: ilk hamlesinden önce sersemleyen de toparlanır', () => {
  for (const c of CHIEFS) { const w = createBattle({ plan: actPlan(c.no / ACT, 0, c.no), seed: 2 }); for (let i = 0; i < 2.4 / TICK; i++) step(w); const b = w.enemies[0]; assert.ok(b.move, c.ad); b.move = createEnemy(w, 'bekci', 0, 0, 0, c).move; stagger(w, b, 0.1); w.hero.safe = 99; for (let i = 0; i < 1 / TICK; i++) step(w); assert.notEqual(b.state, 'stagger', c.ad); }
});
test('boss: canı azalınca bir kez yardım çağırır ve öfkelenir; düşünce yardımcıları da düşer', () => {
  const w = createBattle({ plan: actPlan(1, 0, 10), kit: kitOf(), seed: 4 }), seen = []; const go = (sec, each) => { for (let i = 0; i < sec / TICK; i++) { w.hero.safe = 9; step(w); seen.push(...w.events.map(e => e.type)); w.events.length = 0; each?.(); } };
  go(4); const b = w.enemies[0]; assert.equal(b.role, 'bekci'); assert.equal(w.enemies.length, 1); b.hp = b.hpMax * 0.49; go(3);
  assert.equal(seen.filter(t => t === 'cagri').length, 1); assert.equal(seen.filter(t => t === 'ofke').length, 1); assert.ok(b.rage); assert.equal(w.enemies.length, 2);
  b.hp = 0.1; b.bleed = 1; b.bleedBy = 99; go(3); assert.equal(w.enemies.length, 0); assert.equal(w.gold, goldAt(10)); go(3); assert.equal(w.phase, 'won');
});
test('boss: dengesi bozulunca uzun sersemler; atlarken itilip yolundan sapmaz', () => {
  const { w, put, run, begin } = stage(), e = put('bekci', 520, 500); hitEnemy(w, e, { dmg: 1, poise: 999, push: 0, x: 0, y: 500, kind: 'don' }); assert.equal(e.state, 'stagger'); assert.equal(e.time, ROLES.bekci.stun);
  const f = put('bekci', 640, 300); begin(f, 'atla'); w.hero.safe = 99; let aim = null; run(1.6, hands(), () => { if (f.state === 'strike') { aim = [f.shape.x, f.shape.y]; f.kx = 900; } if (f.state === 'recover' && aim && !f.seen) { f.seen = [f.fromX, f.shape.x]; } }); assert.ok(aim); assert.ok(Math.hypot(f.shape.x - aim[0], f.shape.y - aim[1]) < 1);
});
test('boss: hiçbir hamlesi tek başına öldürmez; yarısı kadar can bile en geç iki darbe kaldırır', () => {
  const casts = n => (LOVER_AT.includes(n) ? Object.keys(HEROES).map(id => loverOf(chiefAt(n), id)) : [chiefAt(n)]); // Sevgili iki kahramanın kitiyle de gelir
  for (const n of all.filter(isBoss)) { const worst = Math.max(...casts(n).flatMap(c => Object.values(c.moves)).map(m => m.dmg)) * axesAt(pressureAt(n)).dmg * growthAt(n).dmg, armor = kitOf(forgeWith({ zirh: capOf(n - ACT) - 1 })).hp; assert.ok(worst < armor * 0.42, `bölüm ${n}: ${worst.toFixed(0)} / ${armor}`); if (n <= PILOT) assert.ok(worst < HERO.hp * 0.75); }
});
test('alanlar: daire, halka ve yelpaze gövdeyi doğru sayar', () => {
  const disc = { kind: 'disc', x: 0, y: 0, r: 50 }, ring = { kind: 'ring', x: 0, y: 0, rad: 100, band: 20 }, fan = { kind: 'fan', lanes: [{ kind: 'lane', x: 0, y: 0, x2: 100, y2: 0, half: 5 }, { kind: 'lane', x: 0, y: 0, x2: 0, y2: 100, half: 5 }] };
  assert.deepEqual([touches(disc, 59, 0, 10), touches(disc, 61, 0, 10), touches(ring, 80, 0, 10), touches(ring, 79, 0, 10), touches(ring, 121, 0, 10), touches(fan, 50, 8, 4), touches(fan, 50, 50, 10), touches(fan, 3, 70, 0)], [true, false, true, false, false, true, false, true]);
});

/* ==================== DEMİRCİ ==================== */
test('Demirci: altın bir kez düşer, yetmeyince ve yol açmayınca dövülmez', () => {
  const s = freshSave(); s.altin = priceOf(0) + priceOf(1); assert.ok(upgrade(s, 'namlu')); assert.ok(upgrade(s, 'namlu')); assert.equal(s.altin, 0); assert.equal(blocked(s, 'namlu'), 'altin'); assert.ok(!upgrade(s, 'namlu')); assert.equal(s.demirci.seviye.namlu, 2);
  s.altin = 1e6; assert.ok(upgrade(s, 'namlu')); assert.equal(blocked(s, 'namlu'), 'kilit'); assert.ok(!upgrade(s, 'namlu')); assert.ok(!upgrade(s, 'yok')); assert.ok(!upgrade(s, 'constructor')); assert.equal(s.altin, 1e6 - priceOf(2));
  s.enBolum = OPEN; while (upgrade(s, 'namlu')); assert.deepEqual([s.demirci.seviye.namlu, blocked(s, 'namlu')], [69, 'kirik'], 'ilk eşik Kırık ister'); s.kirik = 20; while (upgrade(s, 'namlu')); assert.equal(s.kirik, 0); assert.equal(s.demirci.seviye.namlu, MAX_LEVEL); assert.equal(blocked(s, 'namlu'), 'son');
});
test('Demirci: ekranda yazan açılış bölümü gerçek sınırla aynıdır', () => {
  for (let level = 1; level <= MAX_LEVEL; level++) { const at = opensAt(level); if (at <= 1) { assert.ok(capOf(0) >= level); continue; } assert.ok(capOf(at - 1) >= level, `sv ${level} bölüm ${at}`); assert.ok(capOf(at - 2) < level, `sv ${level}`); }
});
test('Demirci: her parça savaşta tek başına işe yarar, sonuç her seviyede artar', () => {
  const read = { namlu: k => k.swing[2].dmg, agiz: k => k.crit, kabza: k => -(k.swing[0].windup + k.swing[0].recover), balcak: k => k.swing[0].poise, zirh: k => k.hp };
  for (const p of Object.keys(PARTS)) for (let l = 1; l <= MAX_LEVEL; l++) { assert.ok(read[p](kitOf(forgeWith({ [p]: l }))) > read[p](kitOf(forgeWith({ [p]: l - 1 }))), `${p} ${l}`); assert.notEqual(PARTS[p].etki(l), PARTS[p].etki(l - 1), `${p} ${l} yazısı`); }
  const base = kitOf(); assert.equal(base.hp, HERO.hp); assert.deepEqual(base.swing.map(s => s.dmg), HERO.swing.map(s => s.dmg));
});
test('Demirci: sökmek harcanan altının tamamını verir; damga seviye ister ve parçasına özeldir', () => {
  const s = freshSave(); s.altin = 5000; s.enBolum = OPEN; for (const p of Object.keys(PARTS)) for (let i = 0; i < 7; i++) upgrade(s, p); assert.ok(setStamp(s, 'namlu', 'enli')); assert.ok(setStamp(s, 'namlu', 'uzun')); assert.ok(!setStamp(s, 'namlu', 'tel')); assert.ok(setWeight(s, 'agir')); assert.ok(!setWeight(s, 'toString'));
  const back = 5000 - s.altin; assert.equal(takeApart(s), back); assert.equal(s.altin, 5000); assert.deepEqual(s.demirci, { ...freshForge(), agirlik: 'agir' }); assert.equal(takeApart(s), 0); assert.ok(!setStamp(s, 'namlu', 'enli'));
  assert.deepEqual(kitOf(forgeWith({ namlu: STAMP_AT - 1 }, { namlu: 'enli' })).has, {});
});
test('Demirci: ağırlık güç satmaz; hafif daha hızlı, ağır daha çok sersemletir', () => {
  const rate = id => { const k = kitOf({ ...freshForge(), agirlik: id }), t = k.swing.reduce((s, c) => s + c.windup + c.active + c.recover, 0); return [k.swing.reduce((s, c) => s + c.dmg, 0) / t, k.swing.reduce((s, c) => s + c.poise, 0) / t]; }, [h, d, a] = Object.keys(WEIGHTS).map(rate);
  assert.ok(Math.max(h[0], d[0], a[0]) / Math.min(h[0], d[0], a[0]) <= 1.05); assert.ok(h[1] < d[1] && d[1] < a[1]);
});
test('damgalar savaşta gerçekten işler', () => {
  const L = { namlu: 5, agiz: 5, kabza: 5, balcak: 5, zirh: 5 }, make = (p, id) => stage({ kit: kitOf(forgeWith(L, id ? { [p]: id } : {})) }), i = () => { const x = hands(); x.taps.add('vur'); return x; };
  const wide = id => { const s = make('namlu', id), e = s.put('kalkanli', 480, 500), f = s.put('hamleci', 400 + 80 * Math.cos(1.5), 500 + 80 * Math.sin(1.5)); s.w.axes.speed = 0; s.run(0.2, i()); return [e.hp < e.hpMax, f.hp < f.hpMax]; }; assert.deepEqual([wide('')[1], wide('enli')[1]], [false, true]);
  assert.ok(kitOf(forgeWith(L, { namlu: 'uzun' })).swing[0].reach > kitOf(forgeWith(L)).swing[0].reach);
  const back = id => { const s = make('agiz', id), e = s.put('okcu', 470, 500); s.w.axes.speed = 0; s.w.random = () => 0.99; s.run(TICK, hands()); e.face = 0; s.run(0.14, i(), () => { e.face = 0; }); return s.w.tally.crits; }; assert.deepEqual([back(''), back('jilet')], [0, 1]);
  { const s = make('agiz', 'testere'), e = s.put('bekci', 480, 500); s.w.random = () => 0; s.run(0.2, i()); const hp = e.hp; assert.ok(e.bleed > 0); s.run(1); assert.ok(e.hp < hp); s.run(4); const end = e.hp; s.run(1); assert.equal(e.hp, end); }
  { const s = make('kabza', 'tel'), e = s.put('bekci', 480, 500); s.h.spinRest = 5; s.run(0.2, i()); assert.ok(e.hp < e.hpMax); assert.ok(s.h.spinRest < 5 - 0.2 - STAMPS.wire * 0.9); }
  const cone = { kind: 'cone', x: 440, y: 500, face: Math.PI, half: 1, reach: 120 };
  { const s = make('kabza', 'deri'), e = s.put('kalkanli', 440, 500); s.h.spinRest = 4; strikeHero(s.w, cone, e, 10); assert.ok(Math.abs(s.h.spinRest - 4 * STAMPS.leather) < 1e-9); }
  const heavy = id => { const s = make('zirh', id), e = s.put('kalkanli', 440, 500); strikeHero(s.w, cone, e, 40); return s.h.hpMax - s.h.hp; }; assert.ok(heavy('dovme') < heavy(''));
  assert.ok(kitOf(forgeWith(L, { zirh: 'dokuma' })).dash.rest < HERO.dash.rest);
  const daze = id => { const s = make('balcak', id), e = s.put('hamleci', 470, 500); stagger(s.w, e, 1); return [e.time, s.h.shield]; }; assert.ok(daze('cengel')[0] > daze('')[0]); assert.ok(daze('kanat')[1] > 0 && !daze('')[1]);
});
test('kalkan: candan önce kırılır, birikmesi sınırlıdır', () => {
  const s = stage({ kit: kitOf(forgeWith({ balcak: 5 }, { balcak: 'kanat' })) }), e = s.put('kalkanli', 440, 500); for (let n = 0; n < 50; n++) stagger(s.w, e, 1); assert.ok(Math.abs(s.h.shield - s.h.hpMax * HERO.shield) < 1e-9);
  const cone = { kind: 'cone', x: 440, y: 500, face: Math.PI, half: 1, reach: 120 }; strikeHero(s.w, cone, e, 5); assert.equal(s.h.hp, s.h.hpMax); s.h.safe = 0; s.h.shield = 1; strikeHero(s.w, cone, e, 20); assert.equal(s.h.shield, 0); assert.ok(s.h.hp < s.h.hpMax);
});

/* ==================== KAYIT ==================== */
const copy = v => JSON.parse(JSON.stringify(v));
test('kayıt: şema 2\'deki antrenman sonuçları taşınır, yeni kayıt kendini tanır', () => {
  const old = { v: 2, basladi: 9, kurucu: true, deneme: { karma_kolay: { oda: 8, sure: 91000, kac: 3 } } }, o = openSave(old, 50); assert.equal(o.durum, 'yukseldi'); assert.deepEqual(o.save, { ...freshSave(9, { kurucu: true }), deneme: old.deneme });
  assert.deepEqual(openSave(copy(o.save)), { durum: 'tamam', save: o.save, sorunlar: [] }); assert.equal(openSave(freshSave(3)).durum, 'tamam'); assert.equal(openSave({ v: SCHEMA + 1, altin: 5 }).durum, 'ileri');
});
test('kayıt: uçuk veya bozuk alan kırpılır, sağlam alanlar kalır', () => {
  const s = freshSave(4); s.altin = 77; s.enBolum = 14; s.kosu = { bolum: 15, can: 0.5 }; s.demirci.seviye.namlu = 5; s.demirci.odenen.namlu = 140; s.demirci.damga.namlu = 'uzun'; s.tanidik = ['hamleci', 'bekci']; assert.equal(openSave(copy(s)).durum, 'tamam');
  const bad = openSave({ ...copy(s), altin: 1e99, demirci: { seviye: { namlu: 999, agiz: -3, yok: 4 }, damga: { namlu: 'tel', agiz: 'jilet' }, agirlik: 'constructor' }, tanidik: ['bekci', 'x', 'bekci'] }); assert.equal(bad.durum, 'onarildi');
  assert.equal(bad.save.altin, GOLD_CAP); assert.deepEqual(bad.save.demirci, { seviye: { namlu: MAX_LEVEL, agiz: 0, kabza: 0, balcak: 0, zirh: 0 }, damga: { namlu: '', agiz: '', kabza: '', balcak: '', zirh: '' }, agirlik: 'denge', odenen: { namlu: worthOf(MAX_LEVEL), agiz: 0, kabza: 0, balcak: 0, zirh: 0 } }); assert.deepEqual(bad.save.tanidik, ['bekci']); assert.deepEqual(bad.save.kosu, s.kosu); assert.equal(openSave(copy(bad.save)).durum, 'tamam');
  for (const kosu of [{ bolum: 16, can: 1 }, { bolum: 0, can: 1 }, { bolum: 15, can: 0 }, { bolum: 15, can: 'x' }, { bolum: 15 }, 7, []]) assert.equal(openSave({ ...copy(s), kosu }).save.kosu, null, JSON.stringify(kosu)); assert.equal(openSave({ ...copy(s), kosu: { bolum: 15, can: 40 } }).save.kosu.can, 1);
  for (const junk of [{ v: SCHEMA }, { v: SCHEMA, demirci: 5, kosu: 'a', tanidik: {}, deneme: [] }, { v: SCHEMA, altin: NaN, enBolum: -4 }]) assert.equal(openSave(junk).durum, 'onarildi');
});
test('kayıt: temizlenen oda ilerletir, bosstan sonra yarım koşu kalmaz, çıkan aynı canla döner', () => {
  const s = freshSave(); clearRoom(s, 1, 0.8); assert.deepEqual([s.enBolum, s.kosu], [1, { bolum: 2, can: 0.8 }]); leaveRoom(s, 2, 0.3); assert.deepEqual(s.kosu, { bolum: 2, can: 0.3 }); leaveRoom(s, 2, -1); assert.equal(s.kosu.can, 0.01); leaveRoom(s, 2, 5); assert.equal(s.kosu.can, 1);
  clearRoom(s, 10, 1); assert.deepEqual([s.enBolum, s.kosu], [10, null]); clearRoom(s, 3, 1); assert.equal(s.enBolum, 10); clearRoom(s, OPEN, 1); assert.equal(s.enBolum, OPEN); earn(s, 2 * GOLD_CAP); assert.equal(s.altin, GOLD_CAP); earn(s, NaN); earn(s, -5); assert.equal(s.altin, GOLD_CAP);
  const w = createBattle({ plan: actPlan(2, 12, 13), kit: kitOf(forgeWith({ zirh: 10 })), life: 0.4, seed: 1 }); assert.equal(w.hero.hpMax, 130); assert.equal(w.hero.hp, 52); assert.equal(w.rooms.length, 8);
});

/* ==================== DAYANIKLILIK ==================== */
test('rastgele oyuncu bütün perdelerde ve rastgele takımlarla hiçbir sayıyı bozmaz', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const R = createRandom(seed * 11), act = 1 + seed % ACTS, f = freshForge(); for (const p of Object.keys(PARTS)) { f.seviye[p] = R() * 21 | 0; f.damga[p] = PARTS[p].damga[R() * 2 | 0].id; } f.agirlik = Object.keys(WEIGHTS)[seed % 3];
    const w = createBattle({ plan: actPlan(act, 0, act * ACT - seed % 3), kit: kitOf(f), seed }), i = hands();
    for (let n = 0; n < 60 * 45 && !isOver(w); n++) {
      if (n % 5 === 0) { const a = R() * 7, k = R() < 0.2 ? 0 : 1; i.x = Math.cos(a) * k; i.y = Math.sin(a) * k; for (const m of ['vur', 'atil', 'don']) if (R() < 0.3) i.taps.add(m); i.hold[R() < 0.6 ? 'add' : 'delete']('vur'); }
      step(w, i); assert.ok(w.events.length <= 160); w.events.length = 0; if (seed % 2) w.hero.hp = w.hero.hpMax;
      for (const o of [w.hero, ...w.enemies]) { assert.ok(Number.isFinite(o.x + o.y + o.face + o.hp + o.vx + (o.poise ?? 0) + (o.shield ?? 0)), `tohum ${seed}`); assert.ok(o.x >= 0 && o.y >= 0 && o.x <= ARENA.w && o.y <= ARENA.h, `tohum ${seed}`); }
      assert.ok(w.enemies.length <= 8);
    }
  }
});
