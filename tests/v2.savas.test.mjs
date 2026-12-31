/* ============================================================================
 * tests/v2.savas.test.mjs — v2 savaş motoru: hareket, VUR, ATIL, DÖN, üç rakip, oda akışı ve antrenman kaydı.
 * Çalıştırma: node --test   (Motorun kendisini tarayıcısız oynatır.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ARENA, FAIR, HERO, HUNT, LEVELS, ROLES, ROOM, TICK, TRIALS, VIEW_SHORT, axesAt } from '../v2/js/core/tuning.js';
import { ahead, createRandom, touches, turnTo } from '../v2/js/core/geometry.js';
import { createBattle, isOver, pressureOf, step } from '../v2/js/core/battle.js';
import { createEnemy, foresee, predictOf, urge } from '../v2/js/core/enemies.js';
import { breathe, guardUp, guarding, heal, healLeft, stagger, strikeHero } from '../v2/js/core/combat.js';
import { freezeOf } from '../v2/js/view/reactions.js';
import { actPlan } from '../v2/js/core/road.js';
import { SCHEMA, freshSave, openSave, recordKey, recordResult, resetSave } from '../v2/js/core/save.js';

/* Betikli girdi: move bir yön, held basılı tutulan hamleler, tap bir kez basılanlar. */
function hands() { const h = { x: 0, y: 0, hold: new Set(), taps: new Set(), move: () => ({ x: h.x, y: h.y }), held: a => h.hold.has(a), consume: a => h.taps.delete(a) }; return h; }
/* Boş arena: odaların rakipleri gelmez, her test kendi rakibini koyar. */
function stage(level = 'orta') {
  const w = createBattle({ trial: 'hamleci', level, seed: 5 }); w.phase = 'test'; w.hero.x = 400; w.hero.y = 500; w.hero.face = 0; w.axes = axesAt(0.5);
  const put = (role, x, y) => { const e = createEnemy(w, role, x, y); e.state = 'roam'; e.rest = e.hopRest = 99; w.enemies.push(e); return e; }; // okçunun sıçrayışı kendi testinde
  const run = (sec, input, each) => { const all = []; for (let i = 0; i < Math.round(sec / TICK); i++) { w.events.length = 0; step(w, input); all.push(...w.events.map(e => e.type)); each?.(w); } return all; };
  return { w, h: w.hero, put, run };
}
/* Saldırıyı elle başlatır: sıra dağıtımı beklenmez. */
const windup = e => { e.state = 'windup'; e.t = 0; e.time = 1; e.locked = e.done = false; e.shape = null; };

/* ==================== GEOMETRİ ==================== */
test('alanlar: çizgi ve koni gövdenin yarıçapını sayar; açı farkı en kısa yoldan ölçülür', () => {
  const lane = { kind: 'lane', x: 0, y: 0, x2: 100, y2: 0, half: 10 }, cone = { kind: 'cone', x: 0, y: 0, face: 0, half: 0.5, reach: 100 };
  assert.deepEqual([touches(lane, 50, 19, 10), touches(lane, 50, 21, 10), touches(lane, 109, 0, 0), touches(lane, 111, 0, 0)], [true, false, true, false]);
  assert.deepEqual([touches(cone, 90, 0, 0), touches(cone, -90, 0, 0), touches(cone, 109, 0, 10), touches(cone, 111, 0, 10), touches(cone, 50, 40, 0), touches(cone, 50, 40, 15)], [true, false, true, false, false, true]);
  assert.ok(Math.abs(turnTo(3.1, -3.1) - (Math.PI * 2 - 6.2)) < 1e-9);
});
test('aynı tohum ve aynı girdi aynı savaşı üretir; farklı tohum farklıdır', () => {
  const play = seed => {
    const w = createBattle({ trial: 'karma', level: 'zor', seed }), R = createRandom(9), i = hands();
    for (let n = 0; n < 1500; n++) { if (n % 12 === 0) { const a = R() * 7; i.x = Math.cos(a); i.y = Math.sin(a); if (R() < 0.3) i.taps.add('atil'); if (R() < 0.1) i.taps.add('don'); i.hold[R() < 0.6 ? 'add' : 'delete']('vur'); } step(w, i); w.events.length = 0; }
    return JSON.stringify([w.hero, w.enemies, w.arrows, w.tally, w.phase, w.room]);
  };
  assert.equal(play(3), play(3)); assert.notEqual(play(3), play(4));
});

/* ==================== HAREKET ==================== */
test('yürüme: 0,15 sn\'de tam hıza çıkar, çapraz gitmek hızlandırmaz, duvar durdurur', () => {
  const { h, run } = stage(), i = hands();
  i.x = i.y = Math.SQRT1_2; run(0.15, i); assert.ok(Math.abs(Math.hypot(h.vx, h.vy) - HERO.speed) < 1);
  run(6, i); assert.deepEqual([h.x, h.y], [ARENA.w - h.r, ARENA.h - h.r]);
  i.x = i.y = 0; run(0.15, i); assert.equal(Math.hypot(h.vx, h.vy), 0);
});

/* ==================== VUR ==================== */
test('VUR: basılı tutunca üç savuruş zincirlenir, her savuruş rakibe bir kez değer, üçüncüsü serttir', () => {
  const { w, h, put, run } = stage(), i = hands(), e = put('kalkanli', 470, 500), hp = [e.hp]; e.broken = true; e.poise = e.poiseMax = 999;
  i.hold.add('vur'); const steps = [];
  run(1.02, i, () => { if (hp.at(-1) !== e.hp) { hp.push(e.hp); steps.push(h.step); } });
  assert.deepEqual(steps, [0, 1, 2]); assert.deepEqual(hp.slice(1).map((v, k) => Math.round(hp[k] - v)), HERO.swing.map(s => s.dmg));
  assert.equal(w.tally.missed, 0);
});
test('VUR: yakındaki rakibe döner ve sokulur; arkadaki rakibe değmez; vururken yürüyüş yavaşlar', () => {
  const a = stage(), i = hands(), front = a.put('hamleci', 400, 400), back = a.put('hamleci', 400, 640); i.y = -1; i.taps.add('vur');
  a.run(0.25, i); assert.ok(front.hp < front.hpMax); assert.equal(back.hp, back.hpMax);
  const b = stage(), far = b.put('hamleci', 535, 500), j = hands(); j.taps.add('vur'); b.run(0.2, j); assert.ok(b.h.x > 415, 'hedefe sokuldu'); assert.ok(far.hp < far.hpMax);
  const c = stage(), k = hands(); k.x = 1; k.hold.add('vur'); c.run(1, k); assert.ok(c.h.x - 400 < HERO.speed * 0.8, 'vurarak kaçmak yürümekten yavaş');
  assert.ok(c.w.tally.missed >= 2, 'boşa savuruş sayılır');
});

/* ==================== ATIL ==================== */
test('ATIL: hep aynı yolu gider, savuruşu keser, bekleme süresi dolmadan yinelenmez; yön yoksa geri sıçrar', () => {
  const { w, h, run } = stage(), i = hands();
  i.x = 1; i.taps.add('atil'); run(HERO.dash.time, i, () => { if (h.act !== 'dash') i.x = 0; }); assert.ok(Math.abs(h.x - 400 - HERO.dash.dist) < 3, `${h.x - 400}`);
  i.taps.add('atil'); run(0.3, i); assert.equal(w.tally.dashes, 1); assert.ok(i.taps.has('atil'), 'basış yutulmaz, kabukta saklanır');
  const s = stage(), j = hands(); j.taps.add('vur'); s.run(0.05, j); assert.equal(s.h.act, 'swing'); j.taps.add('atil'); s.run(TICK, j); assert.equal(s.h.act, 'dash'); s.run(0.3, j); assert.ok(s.h.x < 400, 'yüzü sağa dönüktü, geri sıçradı');
});
test('ATIL: tam zamanında atılmak kusursuzdur: hasar yok, rakipler yavaşlar, ATIL geri gelir; erken atılmak değildir', () => {
  for (const [wait, want] of [[0.05, 1], [0.19, 0]]) {
    const { w, h, put, run } = stage(), i = hands(), e = put('kalkanli', 470, 500); i.x = -1; i.taps.add('atil'); run(wait, i);
    strikeHero(w, { kind: 'cone', x: 470, y: 500, face: Math.PI, half: 1, reach: 300 }, e, 20);
    assert.equal(w.tally.perfect, want); assert.equal(h.hp, HERO.hp, 'atılırken dokunulmaz');
    assert.equal(h.dashRest === 0, !!want); assert.equal(w.slow > 0, !!want);
  }
});

/* ==================== DÖN ==================== */
test('DÖN: hazırlıktan sonra çevredeki herkesi bir kez keser, okları düşürür, bekleme ister', () => {
  const { w, h, put, run } = stage(), i = hands(), all = [put('hamleci', 480, 500), put('hamleci', 320, 500), put('okcu', 400, 590)], far = put('hamleci', 700, 500);
  w.arrows.push({ x: 400, y: 380, px: 400, py: 380, vx: 0, vy: 40, a: 0, owner: far, t: 0, gone: false });
  i.taps.add('don'); run(HERO.spin.windup - TICK, i); assert.ok(all.every(e => e.hp === e.hpMax), 'hazırlıkta hasar yok');
  run(0.4, i); for (const e of all) assert.ok(e.hp <= e.hpMax - HERO.spin.dmg && e.hp > e.hpMax - HERO.spin.dmg * 2, 'bir kez');
  assert.equal(far.hp, far.hpMax); assert.equal(w.tally.cut, 1); assert.equal(w.arrows.length, 0);
  i.taps.add('don'); run(1, i); assert.equal(w.tally.spins, 1); assert.ok(h.spinRest > 0);
});

/* ==================== KALKANLI ==================== */
test('Kalkanlı: önden VUR neredeyse işlemez, arkadan işler, DÖN kalkanı kalıcı kırar', () => {
  const hit = (face, tap) => { const s = stage(), i = hands(), e = s.put('kalkanli', 470, 500); e.face = face; i.taps.add(tap); const seen = s.run(tap === 'don' ? 0.4 : 0.14, i); return { lost: e.hpMax - e.hp, e, seen }; };
  const front = hit(Math.PI, 'vur'), back = hit(0, 'vur'), spin = hit(Math.PI, 'don');
  assert.ok(front.seen.includes('blok')); assert.ok(front.lost <= HERO.swing[0].dmg * 0.11 && front.lost > 0); assert.ok(back.lost >= HERO.swing[0].dmg);
  assert.ok(spin.seen.includes('kalkan_kir')); assert.equal(spin.e.broken, true); assert.equal(spin.e.state, 'stagger'); assert.equal(guarding(spin.e), false);
});
test('Kalkanlı: kendi saldırısından sonra kalkanı iner; dövüle dövüle de dengesi bozulur', () => {
  const { h, put, run } = stage(), e = put('kalkanli', 480, 500); windup(e); assert.equal(guarding(e), true);
  h.x = 200; run(1.2, hands()); assert.equal(e.state, 'recover'); assert.equal(guarding(e), false);
  const s = stage(), i = hands(), f = s.put('kalkanli', 470, 500); i.hold.add('vur'); assert.ok(s.run(6, i).includes('sersem'));
});

/* ==================== UYARILAR ==================== */
test('her saldırı önce uyarır: kilitten vuruşa kadar kaçmaya yeter süre kalır, kilitli alan artık seni izlemez', () => {
  for (const role of ['hamleci', 'okcu', 'kalkanli']) for (const p of [0, 1]) {
    const { w, h, put, run } = stage(), e = put(role, 540, 500); w.axes = axesAt(p); w.axes.predict = 0; windup(e); let locked = 0, at = 0, frozen = '';
    run(3, hands(), () => { if (e.locked && !locked) { locked = w.hero.t; frozen = JSON.stringify([e.shape.x2 ?? e.shape.face, e.shape.y2 ?? 0]); at = 0; } if (locked && e.state === 'windup') { at += TICK; h.y = 700; assert.equal(JSON.stringify([e.shape.x2 ?? e.shape.face, e.shape.y2 ?? 0]), frozen, role); } });
    assert.ok(at >= 0.24, `${role} baskı ${p}: ${at.toFixed(2)} sn`);
  }
});
test('kilitlenince yana yürüyen kurtulur, yerinde duran vurulur', () => {
  for (const role of ['hamleci', 'okcu']) for (const walk of [false, true]) {
    const { w, put, run } = stage(), e = put(role, 600, 500), i = hands(); w.axes.predict = 0; w.axes.lock = 1; windup(e);
    run(2, i, () => { i.y = walk && e.locked ? 1 : 0; }); assert.equal(w.tally.hits, walk ? 0 : 1, `${role} ${walk}`);
  }
});
test('hep aynı yöne koşanın önü kesilir, yön değiştiren kurtulur', () => {
  for (const [turn, hits] of [[false, 1], [true, 0]]) {
    const { w, h, put, run } = stage(), e = put('hamleci', 580, 420), i = hands(); h.y = 300; i.y = 1; windup(e); e.lead = true; w.axes.lock = 1;
    run(1.2, i, () => { if (turn && e.locked) i.y = -1; }); assert.equal(w.tally.hits, hits);
  }
});
test('Hamleci duvara çarparsa sersemler; saldırısı yolundaki yoldaşına da değer', () => {
  const { h, put, run } = stage(), e = put('hamleci', 120, 500); h.x = 30; h.y = 500; windup(e); h.safe = 9; assert.ok(run(1.6, hands()).includes('duvar'));
  const s = stage(), f = s.put('hamleci', 600, 500), mate = s.put('okcu', 500, 500); s.w.axes.speed = 0; windup(f); s.h.safe = 9; s.run(1.2, hands()); assert.ok(mate.hp < mate.hpMax); assert.equal(s.w.tally.friendly, 1);
});
test('ekran dışından saldırı başlamaz; aynı anda izin verilenden çok rakip saldırmaz', () => {
  assert.ok(FAIR <= VIEW_SHORT / 2, 'adil mesafe her ekranda görünür');
  for (const level of Object.keys(LEVELS)) for (let seed = 1; seed <= 6; seed++) {
    const w = createBattle({ trial: 'karma', level, seed }), i = hands(), R = createRandom(seed), was = new Map();
    for (let n = 0; n < 60 * 60 && !isOver(w); n++) {
      if (n % 20 === 0) { const a = R() * 7; i.x = Math.cos(a); i.y = Math.sin(a); i.hold.add('vur'); } step(w, i); w.events.length = 0; w.hero.hp = HERO.hp;
      let busy = 0; for (const e of w.enemies) { if (e.state === 'windup' || e.state === 'strike') busy++; if (e.state === 'windup' && was.get(e.id) === 'roam') assert.ok(Math.hypot(e.x - w.hero.x, e.y - w.hero.y) < FAIR + 20); was.set(e.id, e.state); }
      assert.ok(busy <= Math.floor(w.axes.attackers) + 1);
    }
  }
});

/* ==================== DARBE VE SERSEMLEME ==================== */
test('darbe yiyen kısa süre dokunulmazdır; hiçbir darbe tek başına öldürmez', () => {
  const { w, h, put } = stage(), e = put('kalkanli', 440, 500), cone = { kind: 'cone', x: 440, y: 500, face: Math.PI, half: 1, reach: 120 };
  assert.equal(strikeHero(w, cone, e, 20), 'hit'); const hp = h.hp; assert.equal(strikeHero(w, cone, e, 20), ''); assert.equal(h.hp, hp);
  const worst = Math.max(...['hamleci', 'okcu', 'kalkanli'].map(r => ROLES[r].attack.dmg)) * axesAt(1).dmg; assert.ok(worst <= HERO.hp * 0.3, `${worst}`);
});
test('sersemlemiş rakip daha çok hasar alır, her sersemlemede dengesi büyür', () => {
  const { put, run } = stage(), i = hands(), e = put('hamleci', 470, 500); e.poise = 5; const max = e.poiseMax; i.taps.add('vur'); run(0.14, i);
  assert.equal(e.state, 'stagger'); assert.ok(e.poiseMax > max); const hp = e.hp; i.taps.add('vur'); run(0.36, i); assert.ok(hp - e.hp > HERO.swing[1].dmg * 1.3);
});

test('zinciri sersemlemeyle kesilen rakip kalkar kalkmaz vurmaz', () => {
  const { w, put, run } = stage(), i = hands(), e = put('hamleci', 470, 500); e.chain = true; e.state = 'recover'; e.t = 0; e.time = 9; stagger(w, e, 0.3); assert.equal(e.chain, false);
  i.x = -1; run(0.32, i); assert.equal(e.state, 'roam'); assert.ok(e.rest > 0.1, `${e.rest}`);
});
test('vuruş donması: senin savuruşun olmayan darbe savaşı dondurmaz', () => {
  for (const kind of ['tuzak', 'rakip', 'pasif', 'koz', 'firtina', 'kostum', 'kirilim', 'uyanis']) for (const more of [{}, { heavy: true }, { crit: true }]) assert.equal(freezeOf({ type: 'isabet', kind, ...more }), 0, kind);
  for (const kind of ['vur', 'don']) assert.ok(freezeOf({ type: 'isabet', kind, heavy: true }) > 0, kind);
});

/* ==================== CAN VE KALKAN TAVANI ==================== */
test('oda içi iyileşme: bütün kaynaklar tek bütçeden düşer, oda başına canın %25\'ini aşamaz; yeni oda bütçeyi yeniler', () => {
  const { w, h } = stage(); assert.ok(HERO.heal >= 0.25 && HERO.heal <= 0.3); h.hp = 10; let got = 0;
  for (let n = 0; n < 40; n++) { got += heal(w, 0.02 + (n % 3) * 0.03); assert.ok(w.healed <= h.hpMax * HERO.heal + 1e-9); if (h.hp > 20) h.hp -= 6; } // canı sürekli eksilen de fazlasını alamaz
  assert.ok(Math.abs(got - h.hpMax * HERO.heal) < 1e-9); assert.equal(healLeft(w), 0); assert.equal(heal(w, 1), 0); assert.ok(Math.abs(w.tally.healed - got) < 1e-9);
  const b = createBattle({ trial: 'hamleci', level: 'kolay', seed: 2 }); b.hero.hp = 20; assert.equal(heal(b, 9), b.hero.hpMax * HERO.heal); b.phase = 'clear'; b.phaseT = ROOM.clear; step(b); assert.equal(b.room, 1); assert.equal(healLeft(b), b.hero.hpMax * HERO.heal);
});
test('iyileşme: dolu cana ve düşmüş kahramana işlemez; oda arası dinlenme bütçeden düşmez, bütçe yalnızca gerçekten dolan canı sayar', () => {
  const { w, h } = stage(); assert.equal(heal(w, 0.1), 0); assert.equal(w.healed, 0); h.hp = h.hpMax - 3; assert.equal(heal(w, 0.1), 3); assert.equal(w.healed, 3);
  h.hp = 50; breathe(w, 0.1); assert.equal(h.hp, 60); assert.equal(w.healed, 3); h.hp = 0; assert.equal(heal(w, 0.1), 0); assert.equal(h.hp, 0);
});
test('kalkan: hangi kaynaktan ve kaç kez gelirse gelsin canın %20\'sinde durur; yenilenen kalkan birikmez', () => {
  const { w, h } = stage(); assert.equal(HERO.shield, 0.2); for (let n = 0; n < 60; n++) { guardUp(w, 0.07); guardUp(w, 0.5, true); assert.ok(h.shield <= h.hpMax * HERO.shield); } assert.equal(h.shield, h.hpMax * HERO.shield);
  h.shield = 0; guardUp(w, 0.04, true); guardUp(w, 0.04, true); assert.equal(h.shield, 4); h.shield = 12; assert.equal(guardUp(w, 0.04, true), 0); assert.equal(h.shield, 12, 'yenileme var olanı düşürmez');
});
test('can ve kalkan yalnızca combat.js\'te değişir: hiçbir sistem tavanın çevresinden dolaşamaz', () => {
  const dir = new URL('../v2/js/core/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => f !== 'combat.js')) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /\b(?:h|hero)\.(?:hp|shield)\s*(?:[-+*/]?=)(?!=)|\bhealed\s*[-+]=/, f);
});

/* ==================== AV VE OKÇU ==================== */
const runner = () => { const i = hands(), P = [[40, 40], [800, 40], [800, 960], [40, 960]]; let k = 0; i.steer = h => { if (Math.hypot(P[k][0] - h.x, P[k][1] - h.y) < 24) k = (k + 1) % 4; const a = Math.atan2(P[k][1] - h.y, P[k][0] - h.x); i.x = Math.cos(a); i.y = Math.sin(a); }; return i; };
test('av: vurmadan koşana baskı tırmanır, isabet ve durmak onu düşürür; dövüşen oyuncu hiç görmez', () => {
  const { w, h, put, run } = stage(), i = runner(), e = put('kalkanli', 420, 500); w.phase = 'fight'; w.wave = 9; w.axes.speed = 0; e.poise = e.poiseMax = e.hp = e.hpMax = 1e9;
  const go = sec => run(sec, i, () => { i.steer(h); e.rest = 99; }); go(HUNT.calm - 0.5); assert.equal(w.hunt, 0); assert.equal(urge(w, 'speed'), 1); assert.equal(predictOf(w), w.axes.predict);
  go(HUNT.full); assert.equal(w.hunt, 1); assert.equal(predictOf(w), 1); assert.equal(urge(w, 'speed'), HUNT.speed); assert.ok(urge(w, 'rest') < 1 && urge(w, 'gap') < 1);
  const still = hands(); run(HUNT.full, still, () => { e.rest = 99; }); assert.equal(w.hunt, 0, 'duran avlanmaz');
  const f = createBattle({ trial: 'hamleci', level: 'orta', seed: 4 }), j = hands(); j.hold.add('vur'); let most = 0; for (let n = 0; n < 60 * 60 && !isOver(f); n++) { const t = f.enemies.find(x => x.state !== 'dead'); if (t) { const a = Math.atan2(t.y - f.hero.y, t.x - f.hero.x); j.x = Math.cos(a); j.y = Math.sin(a); } f.hero.safe = 9; step(f, j); f.events.length = 0; most = Math.max(most, f.hunt); } assert.ok(most < 0.35, `${most}`);
});
test('kenarda durmadan koşan sonsuza dek yaşayamaz: P1, P2 ve antrenmanın her zorluğunda avlanır', () => {
  const runs = [1, 2].map(act => ({ plan: actPlan(act) })).concat(Object.keys(LEVELS).flatMap(level => ['karma', 'okcu', 'hamleci'].map(trial => ({ trial, level }))));
  for (const [n, opts] of runs.entries()) { const w = createBattle({ ...opts, seed: 31 + n }), i = runner(); for (let k = 0; k < 60 * 240 && !isOver(w); k++) { i.steer(w.hero); step(w, i); w.events.length = 0; } assert.equal(w.phase, 'lost', JSON.stringify([opts.trial, opts.level, w.time.toFixed(0)])); }
});
test('öngörü: düz koşanın da daire çizenin de önüne kurulur; duvarın dışına nişan alınmaz', () => {
  const p = ahead(0, 0, 100, 0, 1, Math.PI); assert.ok(Math.abs(p.x) < 1e-9 && Math.abs(p.y - 200) < 1e-9, 'yarım daire'); assert.deepEqual(ahead(5, 5, 10, 0, 0, 2), { x: 25, y: 5 });
  const { h, run } = stage(), i = hands(); let a = 0; run(1.5, i, () => { a += 1.6 * TICK; i.x = Math.cos(a); i.y = Math.sin(a); }); assert.ok(Math.abs(h.veer - 1.6) < 0.1, `${h.veer}`);
  const want = foresee(h, 0.6), was = { x: h.x, y: h.y }; run(0.6, i, () => { a += 1.6 * TICK; i.x = Math.cos(a); i.y = Math.sin(a); }); assert.ok(Math.hypot(h.x - want.x, h.y - want.y) < 8); assert.ok(Math.hypot(h.x - was.x, h.y - was.y) > 100);
  h.x = 30; h.vx = -240; h.veer = 0; assert.equal(foresee(h, 2).x, h.r);
});
test('Okçu: dibine girilince geri sıçrar ve hemen ok kurar; sıçrayışı dinlenirken yakalanır, kilitlenmiş atışını bırakmaz', () => {
  const { w, h, put, run } = stage(), e = put('okcu', 500, 500); e.hopRest = 0; const seen = run(0.35, hands()); assert.ok(seen.includes('sicra')); assert.ok(Math.hypot(e.x - h.x, e.y - h.y) > 200);
  e.x = 480; e.y = 500; e.state = 'roam'; assert.ok(!run(0.3, hands()).includes('sicra'), 'arka arkaya sıçrayamaz');
  const s = stage(), f = s.put('okcu', 500, 500); windup(f); f.locked = true; f.t = 0.7; f.shape = { kind: 'lane', x: 500, y: 500, x2: 100, y2: 500, a: Math.PI, half: 5 }; f.hopRest = 0; assert.ok(!s.run(0.1, hands()).includes('sicra')); assert.ok(w.axes);
});
test('Yalnız Okçu: üstüne yürüyüp yalnızca VUR\'a basmak artık her zorlukta kazandırmaz', () => {
  const rate = level => { let won = 0; for (let seed = 1; seed <= 16; seed++) { const w = createBattle({ trial: 'okcu', level, seed: seed * 101 }), i = hands(); i.hold.add('vur'); for (let n = 0; n < 60 * 150 && !isOver(w); n++) { const h = w.hero; let t = null, b = 1e9; for (const e of w.enemies) if (e.state !== 'dead' && e.state !== 'spawn') { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < b) { b = d; t = e; } } i.x = i.y = 0; if (t && b > 70) { i.x = (t.x - h.x) / b; i.y = (t.y - h.y) / b; } step(w, i); w.events.length = 0; } won += w.phase === 'won'; } return won / 16; };
  const [easy, mid, hard] = Object.keys(LEVELS).map(rate); assert.ok(easy <= 0.8 && mid <= 0.5 && hard <= 0.2, `${easy} ${mid} ${hard}`);
});

/* ==================== BASKI VE AKIŞ ==================== */
test('baskı arttıkça savaş her eksende sertleşir; rakip canı değişmez', () => {
  const a = axesAt(0), b = axesAt(1); for (const k of ['attackers', 'dmg', 'speed', 'predict']) assert.ok(b[k] > a[k], k); for (const k of ['rest', 'gap', 'track', 'lock']) assert.ok(b[k] < a[k], k);
  assert.deepEqual(axesAt(9), b); assert.deepEqual(axesAt(NaN), a); assert.ok(pressureOf('zor', 7, 8) <= 1); assert.ok(!('hp' in a));
});
test('deneme: dalgalar biter, oda temizlenir, can gelir, son odadan sonra zafer', () => {
  for (const trial of Object.keys(TRIALS)) {
    const w = createBattle({ trial, level: 'kolay', seed: 2 }), rooms = w.rooms.length, total = TRIALS[trial].rooms.flat(2).length; let seen = new Set();
    for (let n = 0; n < 60 * 200 && !isOver(w); n++) { w.hero.safe = 9; if (w.phase === 'fight') for (const e of w.enemies) if (e.state === 'roam') { e.hp = 0.01; e.x = w.hero.x + 60; e.y = w.hero.y; } const i = hands(); i.hold.add('vur'); if (n % 300 === 0) i.taps.add('don'); if (w.phase === 'clear' && w.phaseT < TICK * 2) w.hero.hp = 50; step(w, i); seen.add(w.room); w.events.length = 0; }
    assert.equal(w.phase, 'won', trial); assert.equal(w.tally.kills, total); assert.equal(seen.size, rooms); if (rooms > 1) assert.equal(w.hero.hp, 50);
  }
  const w = createBattle({ trial: 'hamleci', level: 'kolay', seed: 2 }); w.phase = 'clear'; w.hero.hp = 50; w.phaseT = ROOM.clear; step(w); assert.equal(w.hero.hp, 50 + HERO.hp * ROOM.heal); assert.equal(w.room, 1);
});
test('ölünce deneme biter ve girdi işlemez; rakip kahramanın dibinde doğmaz', () => {
  const w = createBattle({ trial: 'karma', level: 'zor', seed: 8 }); for (let n = 0; n < 60 * 120 && !isOver(w); n++) { step(w); for (const e of w.events) if (e.type === 'dogus') assert.ok(Math.hypot(e.x - w.hero.x, e.y - w.hero.y) > 120); w.events.length = 0; }
  assert.equal(w.phase, 'lost'); const x = w.hero.x, i = hands(); i.x = 1; for (let n = 0; n < 60; n++) step(w, i); assert.ok(Math.abs(w.hero.x - x) < 40);
});
test('rastgele basılan tuşlar hiçbir yerde sayı bozmaz, kimse arenadan çıkmaz', () => {
  for (let seed = 1; seed <= 24; seed++) {
    const w = createBattle({ trial: Object.keys(TRIALS)[seed % 4], level: Object.keys(LEVELS)[seed % 3], seed }), R = createRandom(seed * 7), i = hands();
    for (let n = 0; n < 60 * 40; n++) {
      if (n % 5 === 0) { const a = R() * 7, k = R() < 0.2 ? 0 : 1; i.x = Math.cos(a) * k; i.y = Math.sin(a) * k; for (const m of ['vur', 'atil', 'don']) if (R() < 0.3) i.taps.add(m); i.hold[R() < 0.5 ? 'add' : 'delete']('vur'); }
      step(w, i); assert.ok(w.events.length <= 160); w.events.length = 0; if (seed % 2) w.hero.hp = HERO.hp;
      for (const o of [w.hero, ...w.enemies]) { assert.ok(Number.isFinite(o.x + o.y + o.face + o.hp + o.vx), `tohum ${seed}`); assert.ok(o.x >= 0 && o.y >= 0 && o.x <= ARENA.w && o.y <= ARENA.h); }
    }
  }
});

/* ==================== KAYIT ==================== */
test('kayıt: boş iskeletin kaydı yenilenir, Kurucu korunur; bozuk alan onarılır, ileri kayıt açılmaz', () => {
  assert.deepEqual(openSave(null, 5), { durum: 'yeni', save: freshSave(5), sorunlar: [] });
  assert.deepEqual(openSave({ v: 1, kurucu: true, cuzdan: { altin: 9 } }, 5).save, freshSave(5, { kurucu: true }));
  assert.equal(openSave({ v: SCHEMA + 1 }).durum, 'ileri');
  const bad = openSave({ v: SCHEMA, basladi: 5, kurucu: 'evet', deneme: { karma_orta: { oda: 99, sure: -4, kac: 'x' }, __proto__x: { oda: 1 }, yok_orta: {} } });
  assert.equal(bad.durum, 'onarildi'); assert.deepEqual(bad.save, { ...freshSave(5), deneme: { karma_orta: { oda: 8, sure: 0, kac: 0 } } });
  assert.equal(openSave(JSON.parse(JSON.stringify(bad.save))).durum, 'tamam'); assert.deepEqual(resetSave({ kurucu: true, deneme: { a: 1 } }, 7), freshSave(7, { kurucu: true }));
});
test('kayıt: en iyi sonuç yalnızca iyileşince değişir', () => {
  const save = freshSave(), w = (phase, room, time) => ({ trial: 'karma', level: 'orta', rooms: TRIALS.karma.rooms, phase, room, time }), r = () => save.deneme[recordKey('karma', 'orta')];
  assert.equal(recordResult(save, w('lost', 3, 40)), true); assert.equal(recordResult(save, w('lost', 2, 90)), false); assert.deepEqual(r(), { oda: 3, sure: 0, kac: 2 });
  assert.equal(recordResult(save, w('won', 7, 120)), true); assert.equal(recordResult(save, w('won', 7, 130)), false); assert.equal(recordResult(save, w('won', 7, 99.5)), true); assert.deepEqual(r(), { oda: 8, sure: 99500, kac: 5 });
});
