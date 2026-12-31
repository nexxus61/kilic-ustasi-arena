/* ============================================================================
 * tests/v2.ayna.test.mjs — Ayna Düellosu: gecikmeli göz, niyetler, ayrık ayaklar, sayılı kaçış, kademeler, Kırık ve kayıt.
 * Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { HERO, ROLES, TICK, axesAt } from '../v2/js/core/tuning.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { setState, hitEnemy } from '../v2/js/core/combat.js';
import { DUEL, TIERS, dailyCap, dailyLeft, duelPlan, freshDuel, mightOf, mirrorGrowth, rollDuel, shardsFor, tierCount, tierOf, tierOpen, tierOpensAt, winDuel } from '../v2/js/core/duel.js';
import { DEEP, FOOT, HABITS, INTENTS, MINDS, RHYTHM, dangerOf, habitOf, mindAt } from '../v2/js/core/mirror.js';
import { LEAD, SHORTEST, clockOf, dayOf, turnDay } from '../v2/js/core/day.js';
import { PARTS, freshForge, kitOf } from '../v2/js/core/forge.js';
import { ACT, ACTS, OPEN } from '../v2/js/core/road.js';
import { gearOf } from '../v2/js/core/gear.js';
import { createRandom, touches } from '../v2/js/core/geometry.js';
import { journey } from '../v2/js/atlas/journey.js';
import { crossGate } from '../v2/js/core/story.js';
import { SCHEMA, freshSave, openSave, resetSave } from '../v2/js/core/save.js';

const copy = x => JSON.parse(JSON.stringify(x)), JS = new URL('../v2/js/', import.meta.url), read = f => readFileSync(new URL(f, JS), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
const ultiKit = id => ({ ...kitOf(), ulti: { id, power: 1 } });
const hands = () => { const taps = new Set(); return { x: 0, y: 0, hold: false, taps, move() { return { x: this.x, y: this.y }; }, held(a) { return a === 'vur' && this.hold; }, consume: a => taps.delete(a) }; };
/* Ayna ayağa kalkmış, aralarında d birim var. */
function ring(tier, { d = 100, seed = 1, kit = kitOf() } = {}) {
  const w = createBattle({ plan: duelPlan(tier, kit), kit, seed }), i = hands(); while (w.enemies[0]?.state !== 'roam' || !w.enemies[0].mind) step(w, i);
  const e = w.enemies[0]; Object.assign(w.hero, { x: 480, y: 500, vx: 0, vy: 0 }); Object.assign(e, { x: 480 + d, y: 500, vx: 0, vy: 0 }); w.events.length = 0; return { w, i, e, m: e.mind };
}
/* Üstüne yürüyüp VUR'u basılı tutan oyuncu: v1'de Ayna'yı donduran oynayış. */
function press(tier, seed, { most = 40, each = null, kit = kitOf() } = {}) {
  const w = createBattle({ plan: duelPlan(tier, kit), kit, seed }), i = hands(); i.hold = true;
  while (!isOver(w) && w.time < most) { const e = w.enemies.find(f => f.state !== 'dead'); if (e) { const d = Math.hypot(e.x - w.hero.x, e.y - w.hero.y) || 1; i.x = (e.x - w.hero.x) / d; i.y = (e.y - w.hero.y) / d; } step(w, i); each?.(w, e); w.events.length = 0; }
  return w;
}

/* ==================== AKIL ==================== */
test('altı kademe: gecikme 0,45 → 0,20 sn, kaçış hakkı 1–2, her basamak bir öncekinden uyanık', () => {
  assert.equal(MINDS.length, 6); assert.equal(MINDS[0].see, 0.45); assert.equal(MINDS[5].see, 0.2); assert.ok(MINDS.every(m => m.dodge >= 1 && m.dodge <= 2));
  for (let i = 1; i < 6; i++) { const a = MINDS[i - 1], b = MINDS[i]; for (const k of ['see', 'think', 'rest', 'noise']) assert.ok(b[k] < a[k], `${i} ${k}`); for (const k of ['react', 'care', 'bait', 'punish']) assert.ok(b[k] > a[k], `${i} ${k}`); assert.ok(b.dodge >= a.dodge && b.combo >= a.combo && a.moves.every(x => b.moves.includes(x))); }
  assert.deepEqual(Object.keys(INTENTS).sort(), ['bekle', 'ceza', 'kac', 'yaklas', 'yemle']); for (const k of MINDS[5].moves) assert.ok(ROLES.ayna.moves[k], k);
});
test('tuşları okumaz: aklın kaynağında girdi yoktur ve hamleni gecikmesinden önce göremez', () => {
  assert.doesNotMatch(read('core/mirror.js'), /\binput\b|\bheld\b|\bconsume\b|\bmove\(\)/);
  for (let tier = 0; tier < 6; tier++) for (let seed = 1; seed <= 12; seed++) for (const what of ['don', 'ulti']) {
    const { w, i, m } = ring(tier, { d: 95, seed, kit: ultiKit('firtina') }); w.hero.ult = 1; i.taps.add(what); let from = -1, seenAt = -1, hop = -1;
    for (let n = 0; n < 60; n++) { step(w, i); w.hero.safe = 9; const type = what === 'don' ? 'spin' : 'ulti'; if (from < 0 && w.hero.act === type) from = n; if (seenAt < 0 && m.log[m.eye].act === type) seenAt = n; if (hop < 0 && w.events.some(x => x.type === 'sicra')) hop = n; w.events.length = 0; }
    assert.ok(from >= 0 && seenAt >= 0, `${tier} ${what}`); const late = (seenAt - from) * TICK; assert.ok(Math.abs(late - MINDS[tier].see) < TICK * 2.1, `${tier} ${what}: ${late}`);
    if (hop > from) assert.ok(hop >= seenAt || m.key.startsWith('kalk') || w.tally.hits, `${tier}/${seed} ${what}: görmeden kaçtı`);
  }
});
test('kaçınır: üçüncü savuruş, DÖN ve ULTİ; ilk iki savuruştan kaçmaz, üst kademe daha sık kaçar', () => {
  const rate = (tier, what) => { let hops = 0; const N = 40; for (let seed = 1; seed <= N; seed++) { const { w, i, e, m } = ring(tier, { d: 92, seed, kit: ultiKit('yargi') }); w.hero.ult = 1; if (what === 'vur') { w.hero.step = 0; w.hero.chain = 1; } i.taps.add(what); let hit = false; for (let n = 0; n < 55 && !hit; n++) { if (what === 'vur' && n === 8) i.taps.add('vur'); step(w, i); w.hero.safe = 9; m.hunger = 0; if (e.state === 'hop') hit = true; } hops += hit; } return hops / N; };
  for (const what of ['vur', 'don', 'ulti']) { const top = rate(5, what); assert.ok(top > 0.45, `${what}: ${top}`); }
  assert.ok(rate(5, 'ulti') > rate(0, 'ulti') + 0.2, `${rate(5, 'ulti')} / ${rate(0, 'ulti')}`);
  for (let seed = 1; seed <= 20; seed++) { const { w, i, e, m } = ring(5, { d: 92, seed }); i.taps.add('vur'); for (let n = 0; n < 30; n++) { step(w, i); w.hero.safe = 9; m.hunger = 0; assert.notEqual(e.state, 'hop', `ilk savuruştan kaçtı (${seed})`); } }
});
test('vurulamayan Ayna yoktur: hak bitince kaçamaz, atılırken de darbe yer', () => {
  for (const tier of [0, 5]) {
    let hops = 0, low = 9; const w = press(tier, 3, { each: (w, e) => { hops += w.events.filter(x => x.type === 'sicra').length; if (e?.mind) { low = Math.min(low, e.mind.charges); assert.ok(e.mind.charges >= 0 && e.mind.charges <= MINDS[tier].dodge); } } });
    assert.ok(hops <= MINDS[tier].dodge + w.time / MINDS[tier].refill + 1, `${hops} atılış / ${w.time}`); assert.ok(w.tally.landed > 3, `${w.tally.landed} isabet`);
  }
  const { w, e, m, i } = ring(5, { d: 90 }); m.charges = 0; for (let n = 0; n < 12; n++) { m.refill = 0; w.hero.spinRest = 0; i.taps.add('don'); step(w, i); assert.notEqual(e.state, 'hop'); }
  setState(e, 'hop', FOOT.time); const { hp } = e; assert.equal(hitEnemy(w, e, { dmg: 5, poise: 0, push: 0, x: w.hero.x, y: w.hero.y, kind: 'vur' }) !== false && e.hp < hp, true);
});
test('donmaz: üstüne yürüyen oyuncuya karşı altı kademede de hareketsiz kalma %10\'un altındadır', () => {
  for (let tier = 0; tier < 6; tier++) {
    let live = 0, still = 0, x = 0, y = 0; const by = { windup: [0, 0], recover: [0, 0] };
    for (let seed = 1; seed <= 6; seed++) press(tier, seed, { each(w, e) { if (e && !['dead', 'spawn'].includes(e.state) && w.phase === 'fight') { const v = Math.hypot(e.x - x, e.y - y) / TICK; live++; if (v < 20) still++; if (by[e.state]) { by[e.state][0]++; if (v >= 20) by[e.state][1]++; } } x = e?.x; y = e?.y; } });
    assert.ok(still / live < 0.1, `${tier}: %${(still / live * 100).toFixed(1)}`); for (const [k, [n, moved]] of Object.entries(by)) assert.ok(moved / n > 0.7, `${tier} ${k}: ${moved}/${n}`);
  }
});
test('mesafe ayarlar: beklerken menzilinin dışında durur, boşa giden DÖN\'ün üstüne gelir', () => {
  const goals = new Set(); let far = 0, n = 0;
  for (const tier of [2, 4, 5]) for (let seed = 1; seed <= 4; seed++) { const { w, i, e, m } = ring(tier, { d: 260, seed }), danger = dangerOf(w.hero.kit); for (let t = 0; t < 10; t += TICK) { step(w, i); w.hero.safe = 9; if (e.state !== 'roam') continue; goals.add(m.goal); if (m.goal === 'bekle') { assert.ok(m.want > danger, `${m.want}`); far += Math.hypot(w.hero.x - e.x, w.hero.y - e.y) / danger; n++; } if (m.goal === 'yaklas') assert.ok(m.want < danger); } }
  assert.ok(n > 60 && far / n > 0.8, `${n} an, ${far / n}`); for (let seed = 1; seed <= 4; seed++) press(4, seed, { each(_, e) { if (e?.mind) goals.add(e.mind.goal); } }); assert.deepEqual([...goals].sort(), ['bekle', 'ceza', 'kac', 'yaklas', 'yemle']); // beş niyetin hepsi savaşta görülür
  const near = tier => { let punished = 0; for (let seed = 1; seed <= 30; seed++) { const { w, i, e, m } = ring(tier, { d: 215, seed }); m.charges = 0; m.hunger = 0.2; i.taps.add('don'); for (let k = 0; k < 60; k++) { step(w, i); w.hero.safe = 9; if (m.goal === 'ceza') { punished++; break; } } assert.ok(e); } return punished; }; assert.ok(near(5) > near(0) && near(5) >= 20, `${near(5)} / ${near(0)}`);
});
test('her darbesi uyarılır: uyarı → kilit → saldırı; kilitlenince alan sana doğru kaymaz', () => {
  for (const tier of [0, 3, 5]) for (let seed = 1; seed <= 4; seed++) {
    let stage = '', gap = 0, near = 0; press(tier, seed, { each(w, e) {
      for (const x of w.events) { if (x.type === 'uyari') stage = 'uyari'; if (x.type === 'kilit') { assert.equal(stage, 'uyari'); stage = 'kilit'; gap = 0; near = Math.hypot(e.shape.x - w.hero.x, e.shape.y - w.hero.y); } if (x.type === 'saldiri') { assert.equal(stage, 'kilit'); stage = 'saldiri'; assert.ok(gap * TICK > 0.1, `kaçış süresi ${gap * TICK}`); } if (x.type === 'yara') assert.equal(stage, 'saldiri'); }
      gap++; if (stage === 'kilit' && e?.state === 'windup') { const a = Math.atan2(w.hero.y - e.y, w.hero.x - e.x); assert.ok(e.vx * Math.cos(a) + e.vy * Math.sin(a) < 2, 'kilitliyken yaklaştı'); assert.ok(near >= 0); }
    } });
  }
});
test('hız tavanı onun için de geçerlidir ve aynı tohum aynı düelloyu üretir', () => {
  for (const tier of [0, 5]) press(tier, 2, { each(w, e) { if (e && ['roam', 'windup', 'recover'].includes(e.state)) assert.ok(Math.hypot(e.vx, e.vy) <= HERO.speed + (e.t < 0.1 ? 400 : 1e-6), `${Math.hypot(e.vx, e.vy)}`); assert.ok(Math.hypot(w.hero.vx, w.hero.vy) <= HERO.speed + 1e-6 || w.hero.act !== 'free'); } });
  const a = press(4, 9), b = press(4, 9); assert.deepEqual([a.time, a.hero.hp, a.tally], [b.time, b.hero.hp, b.tally]);
});

/* ==================== KADEMELER ==================== */
test('kademeler perdeyle ve sırayla açılır: 1, 2, 4, 6, 8, 10', () => {
  assert.deepEqual(TIERS.map((_, i) => tierOpensAt(i)), [1, 2, 4, 6, 8, 10]); assert.equal(tierCount(10), 6); assert.equal(tierCount(), 15); assert.equal(new Set(TIERS.map(t => t.ad)).size, 6);
  const s = freshSave(); assert.ok(!tierOpen(s, 0)); s.enBolum = 10; assert.ok(tierOpen(s, 0) && !tierOpen(s, 1)); s.enBolum = OPEN; assert.ok(tierOpen(s, 0) && !tierOpen(s, 1)); s.ayna.gecti = 1; assert.ok(tierOpen(s, 1) && !tierOpen(s, 2)); assert.ok(!tierOpen(s, -1) && !tierOpen(s, 15));
});
test('1000 bölüme parametrik uzar: ilk altısı yerinde kalır, sonra her çağda bir kademe, hepsi yolun içinde ve giderek güçlü', () => {
  for (const acts of [10, 30, 50, 100]) { const n = tierCount(acts); assert.equal(n, 6 + (acts - 10) / DUEL.step); assert.equal(tierOpensAt(n - 1), acts); assert.deepEqual([0, 1, 2, 3, 4, 5].map(tierOpensAt), [1, 2, 4, 6, 8, 10]); for (let i = 6; i < n; i++) assert.equal(tierOpensAt(i) - tierOpensAt(i - 1), 10); }
  let last = 0; const names = new Set(); for (let i = 0; i < tierCount(100); i++) { const t = tierOf(i); assert.ok(t.can > last && t.odul === i + 1, `${i}`); last = t.can; names.add(t.ad); } assert.equal(names.size, 15); assert.equal(tierOf(6).ad, 'Gerçek Ayna II'); assert.equal(tierOf(14).ad, 'Gerçek Ayna X');
  const w = createBattle({ plan: duelPlan(14, kitOf()), seed: 1 }); for (let n = 0; n < 200; n++) step(w); assert.equal(w.enemies[0].role, 'ayna'); assert.equal(w.plan.duel.akil, 14); assert.equal(mindAt(99), mindAt(14));
});
test('yansımalar giderek uyanıktır, huyları sırayla döner; gözü, kaçış hakkı ve kilidi adil sınırların içinde kalır', () => {
  assert.equal(MINDS.length + DEEP.count, tierCount()); assert.deepEqual([6, 7, 8, 9].map(habitOf), ['avci', 'sabirli', 'hircin', 'avci']);
  for (let i = 6; i < tierCount(); i++) {
    const a = mindAt(i - 1), b = mindAt(i), t = tierOf(i); assert.ok(b.see < a.see && b.think < a.think && b.noise < a.noise, `${i}`); assert.ok(b.see >= 0.16, 'insan gözünden hızlı değil'); assert.ok(b.dodge <= 2 && b.react <= 0.97 && b.combo >= 2 && b.combo <= 4);
    if (i > 8) { const c = mindAt(i - 3); for (const k of ['rest', 'refill']) assert.ok(b[k] < c[k], `${i} ${k}`); assert.ok(b.punish > c.punish && b.combo >= c.combo); }
    assert.equal(t.ne, HABITS[habitOf(i)].ne); assert.ok(t.baski > tierOf(i - 1).baski && t.baski <= 1); for (const k of b.moves) assert.ok(ROLES.ayna.moves[k].lock * axesAt(t.baski).lock >= 0.24, `${i} ${k}`);
  }
  assert.ok(tierOf(14).darbe / tierOf(5).darbe < 1.3, 'yansıma güçten çok akılla zorlaşır'); for (let i = 6; i < tierCount(); i++) { const a = mindAt(i - 1), b = mindAt(i); assert.ok(b.steady > a.steady && b.steady <= 1 && b.chase >= a.chase && b.least >= a.least && b.least < b.combo, `${i}`); }
});
test('yansımalar da donmaz, hız tavanını aşmaz ve vurulabilir', () => {
  for (const tier of [6, 7, 8, 14]) {
    let live = 0, still = 0, x = 0, y = 0, landed = 0; for (let seed = 1; seed <= 5; seed++) landed += press(tier, seed, { each(w, e) { if (e && !['dead', 'spawn'].includes(e.state) && w.phase === 'fight') { live++; if (Math.hypot(e.x - x, e.y - y) / TICK < 20) still++; if (['roam', 'windup', 'recover'].includes(e.state)) assert.ok(Math.hypot(e.vx, e.vy) <= HERO.speed + (e.t < 0.1 ? 400 : 1e-6)); } x = e?.x; y = e?.y; } }).tally.landed;
    assert.ok(still / live < 0.1, `${tier}: %${(still / live * 100).toFixed(1)}`); assert.ok(landed > 10, `${tier}: ${landed}`);
  }
});
test('Ayna senin gücünü yansıtır: güçlenince o da güçlenir ama sen öne geçersin', () => {
  const strong = (() => { const f = freshForge(); for (const p in PARTS) f.seviye[p] = 20; return kitOf(f); })(), base = kitOf(), a = mightOf(base), b = mightOf(strong); for (const k of ['dmg', 'hp', 'poise']) { assert.ok(Math.abs(a[k] - 1) < 1e-9, k); assert.ok(b[k] > 1.3, k); }
  for (let i = 0; i < 6; i++) { const x = mirrorGrowth(base, i), y = mirrorGrowth(strong, i); assert.ok(y.hp > x.hp && y.dmg > x.dmg && y.poise > x.poise); assert.ok(y.hp / b.dmg < x.hp, 'güçlenen daha çabuk yener'); assert.ok(y.dmg / b.hp < x.dmg, 'güçlenen daha uzun dayanır'); }
  const plan = duelPlan(2, base); assert.equal(plan.rooms.length, 1); assert.deepEqual(plan.rooms[0].waves, [['ayna']]); assert.equal(plan.heal, 0); assert.equal(plan.rooms[0].coins, null); assert.deepEqual(plan.rooms[0].traps, []);
});

/* ==================== ZORLUK ==================== */
const armed = (() => { const seen = {}; return i => (seen[i] ||= gearOf(journey(Math.min(OPEN, tierOpensAt(i) * ACT + 1), { gunluk: 0.5 }).save)); })();
/* Ortalama el: üstüne yürür, vurur; kilitlenen alanın içindeyse üç seferin ikisinde yana atılır. */
function rival(tier, seed) {
  const kit = armed(tier), w = createBattle({ plan: duelPlan(tier, kit), kit, seed }), i = hands(), dice = createRandom(seed * 31 + 7); let blow = 0, go = false;
  while (!isOver(w) && w.time < 90) {
    const h = w.hero, e = w.enemies.find(f => f.state !== 'dead'); i.hold = false; i.x = i.y = 0;
    if (e) { const a = Math.atan2(e.y - h.y, e.x - h.x), d = Math.hypot(e.x - h.x, e.y - h.y), locked = e.state === 'windup' && e.locked && e.shape; if (locked && e.blow !== blow) { blow = e.blow; go = dice() < 0.67; }
      i.hold = d < 150; i.x = Math.cos(a); i.y = Math.sin(a); if (d < 60) i.x = i.y = 0; if (locked && go && e.time - e.t < 0.2 && touches(e.shape, h.x, h.y, h.r)) { i.x = Math.cos(a + 1.9); i.y = Math.sin(a + 1.9); i.taps.add('atil'); } if (h.spinRest <= 0 && d < 110) i.taps.add('don'); }
    step(w, i); w.events.length = 0; i.taps.clear();
  }
  const e = w.enemies.find(f => f.role === 'ayna'); return { won: w.phase === 'won', left: Math.max(0, w.hero.hp / w.hero.hpMax) - (w.phase === 'won' || !e ? 0 : Math.max(0, e.hp / e.hpMax)) };
}
test('yalnızca VUR\'u basılı tutan Ayna\'yı geçemez: Çırak en çok %60, Kalfa %30, Gerçek Ayna ve sonrası %5', () => {
  const N = 40, rate = i => { let won = 0; for (let s = 1; s <= N; s++) won += press(i, s, { most: 90, kit: armed(i) }).phase === 'won'; return won / N; };
  for (const [i, most] of [[1, 0.6], [2, 0.3], [5, 0.05], [8, 0.05], [11, 0.05], [14, 0.05]]) { const x = rate(i); assert.ok(x <= most, `${tierOf(i).ad}: ${x}`); }
});
test('kademeler tekdüze zorlaşır: hiçbiri öncekinden onda birden fazla yumuşak değildir, sonuncusu ilkinden çok serttir', () => {
  const N = 40, list = Array.from({ length: tierCount() }, (_, i) => { let left = 0; for (let s = 1; s <= N; s++) left += rival(i, s).left; return left / N; }), text = list.map(x => x.toFixed(2)).join(' ');
  for (let i = 1; i < list.length; i++) assert.ok(list[i] <= list[i - 1] + 0.1, `${tierOf(i).ad}: ${text}`); assert.ok(list[0] > 0.2 && list.at(-1) < list[0] - 0.6, text);
});
test('aynı ritim okunur: altı kesikte bir kaçış hakkı ve cezalandırma isteği gelir; DÖN, ATIL veya bir boşluk sayacı siler', () => {
  const { w, i, m, e } = ring(3, { d: 95, seed: 2 }); i.hold = true; m.charges = 0; let had = 0; for (let n = 0; n < 240 && !had; n++) { step(w, i); w.hero.safe = 9; m.refill = 0; m.hunger = 0; e.hp = e.hpMax; e.poise = e.poiseMax; const d = Math.hypot(e.x - w.hero.x, e.y - w.hero.y); i.x = d > 90 ? (e.x - w.hero.x) / d : 0; i.y = d > 90 ? (e.y - w.hero.y) / d : 0; w.events.length = 0; if (m.same >= RHYTHM.n) had = m.charges; } assert.equal(had, 1);
  const view = { m, b: MINDS[3], d: 100, whiff: false }; assert.equal(INTENTS.ceza(view), RHYTHM.want); m.same = 0; assert.equal(INTENTS.ceza(view), 0);
  m.same = 4; i.hold = false; for (let n = 0; n < 60; n++) { step(w, i); w.hero.safe = 9; } assert.equal(m.same, 0, 'boşluk siler');
});
test('Ayna güçlenen her parçayı görür: uyanış, kırılım ve kahraman pasifi de gücüne geçer', () => {
  const kit = kitOf(), base = mightOf(kit).dmg; assert.ok(Math.abs(mightOf({ ...kit, pasif: 'ruzgar' }).dmg / base - 1 - DUEL.gear.pasif) < 1e-9); assert.ok(Math.abs(mightOf({ ...kit, uyanis: { kostum: 'kizil', kademe: 3, asim: { kor: 3, pas: 2 }, yemin: 1 } }).dmg / base - 1 - 9 * DUEL.gear.wake) < 1e-9); assert.ok(mightOf({ ...kit, embers: { zirh: 3 } }).hp > mightOf(kit).hp);
});

/* ==================== KIRIK ==================== */
test('ödül kademeyle büyür: her biri öncekinden bir fazla, ilk zafer iki kat, sonra günde bir kez', () => {
  assert.deepEqual(Array.from({ length: tierCount() }, (_, i) => tierOf(i).odul), Array.from({ length: 15 }, (_, i) => i + 1)); const s = freshSave(); s.enBolum = OPEN; const gold = s.altin, day = d => [0, 1, 2, 3].map(i => winDuel(s, i, d).won);
  assert.deepEqual(day(100), [2, 4, 6, 8]); assert.equal(s.kirik, 20); assert.equal(s.altin, gold); assert.equal(s.ayna.gecti, 4);
  assert.deepEqual(day(100), [1, 2, 3, 4], 'ilk zafer günün payını yemez'); assert.deepEqual(day(100), [0, 0, 0, 0]); assert.equal(shardsFor(s, 3), 0); rollDuel(s, 101); assert.equal(shardsFor(s, 3), 4); assert.deepEqual(winDuel(s, 3, 101), { won: 4, first: false }); assert.equal(s.kirik, 34);
});
test('günde en çok 12, İkinci Kitap\'ta 18 Kırık: yukarı kademe günü daha az düelloyla doldurur, tavanı büyütmez', () => {
  const s = freshSave(); s.enBolum = OPEN; const n = tierCount(), day = d => Array.from({ length: n }, (_, i) => winDuel(s, i, d).won).reduce((a, b) => a + b, 0); assert.equal(day(50), n * (n + 1)); assert.equal(dailyLeft(s), DUEL.daily); assert.equal(day(50), DUEL.daily); assert.equal(dailyLeft(s), 0);
  assert.equal(day(51), DUEL.daily); assert.equal(day(51), 0); rollDuel(s, 52); assert.deepEqual([winDuel(s, 14, 52).won, winDuel(s, 13, 52).won], [12, 0], 'X tek başına günü doldurur');
  const t = freshSave(); t.enBolum = OPEN; for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) winDuel(t, i, 9); assert.equal(dailyLeft(t), 0); assert.equal(winDuel(t, 5, 9).won, 12, 'ilk zafer günlük paydan bağımsızdır');
  crossGate(t); assert.equal(dailyCap(t), 18); assert.equal(dailyLeft(t), 3); assert.equal(winDuel(t, 5, 9).won, 3); assert.equal(dailyLeft(t), 0);
});
test('gün yalnızca ileri gider: saati geri alan ödülü yenileyemez, ileri alan günlerce beklemez', () => {
  assert.equal(dayOf(0), 0); assert.equal(dayOf(86400000 * 5 + 1), 5); assert.equal(dayOf(86400000 * 5 - 60000, -180), 5); assert.equal(dayOf(86400000 * 5 + 60000, 300), 4);
  const turn = (gun, now) => { const { day, fresh } = turnDay({ gun }, now); return [day, fresh]; }; assert.deepEqual([turn(10, 11), turn(10, 10), turn(10, 10 - LEAD), turn(400, 10)], [[11, true], [10, false], [10, false], [10, false]]);
  const s = freshSave(); s.enBolum = 10; winDuel(s, 0, 50); assert.equal(winDuel(s, 0, 50).won, 1); assert.equal(winDuel(s, 0, 49).won, 0); assert.equal(winDuel(s, 0, 300).won, 1); assert.equal(winDuel(s, 0, 50).won, 0); assert.equal(s.ayna.gun, 50); assert.equal(winDuel(s, 0, 51).won, 1);
});
test('saat dilimi değiştirmek günü yenilemez: iki gün dönüşü arasında 18 gerçek saat gerekir, gece yarısını bekleyen etkilenmez', () => {
  const H = 3600000, noon = 20000 * 24 * H + 12 * H, home = -180, turn = (from, now) => turnDay({ gun: from.day, an: from.an }, now), first = turn({ day: 0, an: 0 }, clockOf(noon, home)); assert.deepEqual([first.day, first.fresh], [20000, true]);
  assert.equal(turn(first, clockOf(noon + 60000, -14 * 60)).fresh, false, 'dilimi ileri almak yetmez'); assert.equal(turn(first, clockOf(noon + 60000, -14 * 60)).day, 20000);
  const late = turn({ day: 0, an: 0 }, clockOf(noon + 8.9 * H, home)), midnight = clockOf(noon + 9 * H + 1000, home); assert.equal(midnight.gun, 20001); assert.equal(turn(late, midnight).fresh, true, 'gece 23.54\'te oynayan 00.00\'da yenisini alır'); assert.ok(SHORTEST === 18 * H);
  const s = freshSave(); s.enBolum = 10; winDuel(s, 0, clockOf(noon, home)); assert.equal(winDuel(s, 0, clockOf(noon, home)).won, 1); assert.equal(winDuel(s, 0, clockOf(noon + H, -14 * 60)).won, 0); assert.equal(winDuel(s, 0, clockOf(noon + 24 * H, home)).won, 1);
});
test('Kırık yalnızca düelloda ve oyuncunun seçtiği ödüllü reklamda kazanılır; Demirci sökünce, ocak da fazla kademeyi düşürünce kendi aldığını geri verir', () => {
  const files = readdirSync(JS, { recursive: true }).filter(f => f.endsWith('.js') && !f.startsWith('atlas')); const adds = files.filter(f => /\.kirik\s*(\+=|=\s*[^=].*\+)/.test(read(f)));
  assert.deepEqual(adds.map(f => f.replaceAll('\\', '/')), ['core/ads.js', 'core/duel.js', 'core/embers.js', 'core/forge.js']);
});

/* ==================== KAYIT ==================== */
test('şema 6: eski kayıtlar kayıpsız taşınır, bozuk Ayna alanı tek başına onarılır, sıfırlanınca gider', () => {
  const s = freshSave(3); Object.assign(s, { enBolum: 65, altin: 420, kirik: 9 }); s.runler.yuva[0] = 'kor';
  for (const v of [2, 3, 4, 5]) { const old = copy(s); old.v = v; delete old.ayna; const o = openSave(old); assert.equal(o.durum, 'yukseldi', String(v)); assert.equal(o.save.v, SCHEMA); assert.deepEqual(o.save.ayna, freshDuel()); if (v >= 3) assert.equal(o.save.altin, 420); if (v >= 5) { assert.equal(o.save.kirik, 9); assert.equal(o.save.runler.yuva[0], 'kor'); } }
  s.ayna = { gecti: 3, gun: 20000, an: 20000 * 864e5, bugun: [0, 2], kac: 7 }; assert.equal(openSave(copy(s)).durum, 'tamam');
  for (const junk of [null, 5, [], { gecti: 99, gun: -4, bugun: [0, 0, 7, 'x'], kac: 'çok' }, { gecti: 2.7, gun: Infinity, bugun: 'hepsi' }]) { const c = copy(s); c.ayna = junk; const o = openSave(c); assert.equal(o.durum, 'onarildi'); assert.equal(o.save.altin, 420); assert.equal(o.save.kirik, 9); assert.ok(o.save.ayna.gecti <= 4 && o.save.ayna.bugun.every(i => i < o.save.ayna.gecti)); assert.equal(openSave(copy(o.save)).durum, 'tamam'); }
  const early = copy(s); early.enBolum = 9; assert.equal(openSave(early).save.ayna.gecti, 0); assert.deepEqual(resetSave(s).ayna, freshDuel()); assert.equal(resetSave(s).kirik, 0);
});
test('şema 7\'nin sonuna gelmiş kayıt 1000 bölümlük yola kayıpsız geçer: altı kademe, görünüşleri ve ilerleme durur', () => {
  const s = freshSave(3); Object.assign(s, { enBolum: 100, altin: 900, kirik: 40, kurucu: true }); s.ayna = { gecti: 6, gun: 20000, an: 0, bugun: [0, 5], kac: 30 }; s.vitrin.secili.unvan = 'kiran'; s.vitrin.secili.amblem = 'kirik'; for (const p of Object.keys(PARTS)) { s.demirci.seviye[p] = 20; s.demirci.odenen[p] = 1190; }
  const o = openSave({ ...copy(s), v: 7 }); assert.equal(o.durum, 'yukseldi'); const { sicil, ...rest } = o.save, { sicil: none, ...was } = copy(s); assert.deepEqual(rest, { ...was, v: SCHEMA }); assert.deepEqual([sicil.zafer, sicil.buyuk, sicil.ayna, none.zafer], [100, 2, 6, 0], 'sicil yalnızca yoldan bilineni yazar'); assert.equal(openSave(copy(o.save)).durum, 'tamam');
});
