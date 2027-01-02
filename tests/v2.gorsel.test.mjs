/* ============================================================================
 * tests/v2.gorsel.test.mjs — Çizim motoru, canlı Sığınak ve Admin'in görsel denetimi: kılıç izi motorun kestiği alandır, hiçbir kostüm ve rakip
 * ötekinin boyanmış kopyası değildir, örsün başında hikâyenin söylediği kişi durur, sekme değişince sahne de değişir.
 * Çalıştırma: node --test   (Tarayıcı açmaz; tuval taklittir ve çizilen her yolu not eder.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { chiefAt } from '../v2/js/core/bosses.js';
import { createBattle, step } from '../v2/js/core/battle.js';
import { COSTUMES, STEPS, raiseCostume, wearCostume } from '../v2/js/core/costumes.js';
import { createEnemy, startWindup } from '../v2/js/core/enemies.js';
import { FIGHTER_KITS } from '../v2/js/core/fighter-kits.js';
import { isComboFinisher, kitOf } from '../v2/js/core/forge.js';
import { gearOf } from '../v2/js/core/gear.js';
import { loverOf } from '../v2/js/core/lover.js';
import { freshSave, openSave } from '../v2/js/core/save.js';
import { styleOf } from '../v2/js/core/showcase.js';
import { garbOf, outfitLock, sealGarb, wearOutfit } from '../v2/js/core/outfits.js';
import { ENDINGS, EPOCHS, LOBBIES, bladeOf, chooseHero, smithOf } from '../v2/js/core/story.js';
import { testSave } from '../v2/js/core/testbed.js';
import { ROLES, TICK } from '../v2/js/core/tuning.js';

/* ==================== NOT TUTAN TUVAL ==================== */
const TAU = Math.PI * 2, HEROES = ['alaz', 'sera'], GARBS = Object.values(ENDINGS).map(e => e.odul.giysi[0]);
let ink = null, arcs = null; // null: not tutulmuyor
globalThis.Path2D = class { constructor(d) { this.d = d; } };
const paper = () => {
  const gradient = { addColorStop() {} }, own = { globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1 };
  const note = path => { if (path?.d) ink?.add(path.d); }, make = { fill: note, stroke: note, arc(x, y, r, from, to, back) { assert.ok(r >= 0); arcs?.push({ x, y, r, from, to, back }); } };
  return new Proxy(own, { get: (o, k) => (k in o ? o[k] : (o[k] = make[k] || (() => (String(k).startsWith('create') ? gradient : undefined)))), set(o, k, v) { assert.ok(typeof v !== 'number' || Number.isFinite(v), `${String(k)} = ${v}`); assert.doesNotMatch(String(v), /NaN|undefined/, String(k)); o[k] = v; return true; } });
};
const sheet = (width = 1, height = 1) => { const c = { width, height, style: {}, clientWidth: 390, clientHeight: 220, setAttribute() {}, append() {}, addEventListener() {}, classList: { add() {}, toggle() {} }, dataset: {} }, g = paper(); g.canvas = c; c.getContext = () => g; return c; };
globalThis.document = { body: sheet(), documentElement: sheet(), activeElement: null, getElementById: () => sheet(), querySelector: () => null, createElement: () => sheet(), createElementNS: () => sheet() }; globalThis.window ??= { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 };

const { drawEnemy, drawHero } = await import('../v2/js/view/figures.js'), { drawSlash, stabs, sweepOf } = await import('../v2/js/view/trails.js'), { sharpen, zoom } = await import('../v2/js/view/kit.js'), { GARB } = await import('../v2/js/view/garb.js'), { figure, still } = await import('../v2/js/view/rig.js');
const { lookOf, rigOf } = await import('../v2/js/view/heroes.js'), { TAVIRLAR, play } = await import('../v2/js/view/actor.js'), { BLOW, QUEUE, createHammer } = await import('../v2/js/view/hammer.js'), { FRESH, SHIFT, forget, leave, pending } = await import('../v2/js/view/veil.js');
const { MOODS } = await import('../v2/js/view/rooms.js'), { PLACES, createSanctuary } = await import('../v2/js/view/sanctuary.js'), { bladeOf: steelOf } = await import('../v2/js/view/blades.js'), { refugeOf, vowOf } = await import('../v2/js/refuge.js');
const { drilling, parading } = await import('../v2/js/practice.js'), { VIEWS } = await import('../v2/js/atlas-show.js'), { FRAME, createPortrait } = await import('../v2/js/view/portraits.js');

const g = paper(), read = f => readFileSync(new URL(`../v2/js/${f}`, import.meta.url), 'utf8'), player = (hero = 'alaz') => { const s = freshSave(3); chooseHero(s, hero, ''); return s; }, at = (bolum, hero = 'alaz') => testSave(player(hero), { bolum, kahraman: hero });
/* İşin boyadığı bütün yollar. Parçalar bir kez hazırlanıp saklandığı için önce keskinlik değiştirilir: hepsi yeniden boyanır. */
let turn = 0; const painted = draw => { sharpen(0.8 + (turn = (turn + 1) % 9) * 0.6); zoom(false); ink = new Set(); draw(); const seen = ink; ink = null; return seen; };
/* İki çizimin ortak yol payı: 1 aynı şekil, 0 bambaşka */
const alike = (a, b) => { assert.ok(a.size && b.size, 'hiçbir şey boyanmadı'); let n = 0; for (const d of a) if (b.has(d)) n++; return n / Math.min(a.size, b.size); };
const pairs = (list, check) => list.forEach(([idA, a], i) => list.slice(i + 1).forEach(([idB, b]) => check(alike(a, b), `${idA} / ${idB}`)));

/* ==================== KILIÇ İZİ ==================== */
test('kılıç izi motorun kestiği alandır: Alaz 140°, Sera 95°; ne yayın dışına ne menzilin ötesine taşar', () => {
  for (const hero of HEROES) {
    const kit = kitOf(undefined, FIGHTER_KITS[hero]); assert.equal(kit.swing.length, hero === 'alaz' ? 2 : 3); kit.swing.forEach((cut, i) => {
      assert.equal(Math.round(cut.arc * 180 / Math.PI), hero === 'alaz' ? 140 : 95); const half = cut.arc / 2, aim = 0.4, h = { kit, act: 'swing', step: i, aim, face: aim, t: 0 }; let low = 0, high = 0; arcs = [];
      for (h.t = 0; h.t < cut.windup; h.t += TICK) drawSlash(g, h, 0, 0); assert.equal(arcs.length, 0, 'hazırlıkta iz yoktur');
      for (; h.t <= cut.windup + cut.active + 0.4; h.t += TICK) drawSlash(g, h, 0, 0);
      for (const a of arcs) for (const x of [a.from, a.to]) { assert.ok(a.r <= cut.reach + 1e-6, `${hero} ${i}: ${a.r}`); low = Math.min(low, x - aim); high = Math.max(high, x - aim); } assert.ok(low >= -half - 1e-6 && high <= half + 1e-6, `${hero} ${i}: ${low}…${high}`); assert.ok(high - low > cut.arc * 0.97, `${hero} ${i}: yayın tamamı çizilir`); assert.ok(arcs.some(a => Math.abs(a.r - cut.reach) < 1e-6)); arcs = null;
    });
  }
  assert.ok(stabs({ kahraman: 'sera' }, 2) && !stabs({ kahraman: 'sera' }, 1) && !stabs({ kahraman: 'alaz' }, 1)); for (let k = 0; k < 1; k += 0.05) assert.ok(sweepOf(k + 0.05) > sweepOf(k));
});
test('DÖN: iz tam menzildedir; Sera\'nın iki turu iki ayrı kesiktir', () => {
  for (const hero of HEROES) { const kit = kitOf(undefined, FIGHTER_KITS[hero]), s = kit.spin, h = { kit, act: 'spin', step: 0, aim: 0, face: 0, t: 0 }; let far = 0, turns = 1, was = null; for (h.t = s.windup + TICK; h.t < s.windup + s.active; h.t += TICK) { arcs = []; drawSlash(g, h, 0, 0); for (const a of arcs) far = Math.max(far, a.r); const lead = arcs.filter(a => Math.abs(a.r - s.reach) < 1e-6 && Math.abs(a.to - a.from) < TAU - 0.01).map(a => a.to)[0]; if (lead !== undefined && was !== null && lead > was + 1) turns++; if (lead !== undefined) was = lead; } arcs = null; assert.ok(Math.abs(far - s.reach) < 1e-6, hero); assert.equal(turns, s.tur || 1, hero); }
});

/* ==================== GÖRÜNÜŞLER ==================== */
test('hiçbir kostüm ötekinin boyanmış kopyası değildir: göğüs, omuzluk, başlık ve kumaş altı kostümde ve dört Son Mühür zırhında ayrıdır', () => {
  const ids = [...Object.keys(COSTUMES), ...GARBS]; assert.equal(ids.length, 10);
  for (const hero of HEROES) {
    const only = (id, piece) => { const p = lookOf(hero, id), own = new Set(); ink = own; if (piece === 'pad') GARB[id].pad(g, p); else for (const rear of [false, true]) GARB[id][piece](g, p, rear); ink = null; return own; };
    for (const piece of ['torso', 'pad', 'helm']) { const list = ids.map(id => [id, only(id, piece)]), shared = [...list[0][1]].filter(d => list.every(x => x[1].has(d))); for (const [, own] of list) shared.forEach(d => own.delete(d)); pairs(list, (k, who) => assert.ok(k < 0.5, `${hero} ${piece} ${who}: %${Math.round(k * 100)} aynı`)); }
    const cloth = ids.map(id => JSON.stringify(rigOf(lookOf(hero, id)).cloth)); assert.equal(new Set(cloth).size, ids.length, `${hero}: pelerin kesimi`);
  }
});
test('iki kahraman iki ayrı bedendir; kılıçları da öyle: çelik, obsidyen, altın dikişli, mühürlü ve akkor hâl ayrı çizilir', () => {
  const [a, b] = HEROES.map(who => rigOf(lookOf(who, 'kizil')).b); assert.ok(a.sh > b.sh * 1.3 && a.thick > b.thick * 1.15 && a.stance > b.stance, 'Alaz geniş ve oturaklıdır'); assert.ok(b.thigh + b.shin > a.thigh + a.shin, 'Sera uzun bacaklı ve incedir');
  const tier = { tier: 0, long: false, wide: false }, steel = (who, kind, hot) => painted(() => play(g, {}, { pal: lookOf(who, 'kizil'), blade: steelOf(who, tier, kind, hot), act: 'gard', x: 0, y: 0, k: 1 }, 1));
  for (const who of HEROES) { const only = ['celik', 'obsidyen', 'altin', 'muhur'].map(kind => [kind, steel(who, kind)]); assert.equal(new Set(only.map(x => [...x[1]].sort().join())).size, 4, who); assert.notEqual(steelOf(who, tier, 'celik', true), steelOf(who, tier, 'celik'), 'Kızgın Uç ağzı akkor yapar'); assert.equal(steelOf(who, tier, 'celik'), steelOf(who, tier, 'celik'), 'aynı istek aynı nesnedir: hazır parça yeniden boyanmaz'); }
});
test('Uyanış her kademede yeni bir iz ekler; Ayna gölgesi senin kostümünü taşır', () => {
  for (const id of Object.keys(COSTUMES)) { const size = n => painted(() => play(g, {}, { pal: lookOf('alaz', id, 1, '', n), blade: null, act: 'gard', x: 0, y: 0, k: 1 }, 1)).size, sizes = [0, 1, 2, 3].map(size); assert.ok(sizes[1] > sizes[0] && sizes[2] > sizes[1] && sizes[3] > sizes[2], `${id}: ${sizes}`); assert.equal(lookOf('alaz', id, 1, 'ayna').robe, id); }
});
const w = createBattle({ seed: 5 }), foe = (role, cag, cfg) => { const e = createEnemy(w, role, 0, 0, 0, cfg); e.face = 0.3; e.state = 'roam'; return painted(() => { drawEnemy(g, e, 0, 0, false, 0.4, w.hero.kit, cag); e.face = -1.4; drawEnemy(g, e, 0, 0, false, 0.4, w.hero.kit, cag); }); };
test('sekiz rakibin sekiz ayrı bedeni ve silahı vardır; on çağın onunda da zırhları değişir', () => {
  const kin = Object.keys(ROLES).filter(r => r !== 'bekci' && r !== 'ayna' && !r.endsWith('_y')); assert.equal(kin.length, 8); pairs(kin.map(r => [r, foe(r, 1)]), (k, who) => assert.ok(k < 0.5, `${who}: %${Math.round(k * 100)} aynı`));
  for (const r of kin) pairs(Array.from({ length: 10 }, (_, i) => [`${r} ${i + 1}. çağ`, foe(r, i + 1)]), (k, who) => assert.ok(k < 1, who));
});
test('yirmi büyük bossun her biri kendi başlığıyla gelir; 750 ve 1000 seçmediğin kahramandır', () => {
  const big = Array.from({ length: 20 }, (_, i) => (i + 1) * 50).filter(n => n !== 750 && n !== 1000).map(n => [`${n}`, foe('bekci', Math.ceil(n / 100), chiefAt(n))]); assert.equal(big.length, 18); pairs(big, (k, who) => assert.ok(k < 0.97, `${who}: %${Math.round(k * 100)} aynı`));
  for (const hero of HEROES) { const es = hero === 'alaz' ? 'sera' : 'alaz'; for (const n of [750, 1000]) { const cfg = loverOf(chiefAt(n), hero), seen = foe('bekci', n / 100, cfg), own = painted(() => play(g, {}, { pal: lookOf(es, n === 750 ? 'ortulu' : 'tacli'), blade: null, act: 'gard', x: 0, y: 0, k: 1 }, 1)); assert.ok(alike(seen, own) > 0.6, `${n}: karşındaki ${es}`); } }
});
test('saldırı hazırlığı bedende okunur: her rolün gerilmesi bekleyişinden ayrıdır ve vuruşa doğru büyür', () => {
  const src = read('view/foes.js'); for (const r of Object.keys(ROLES).filter(k => !['bekci', 'ayna'].includes(k) && !k.endsWith('_y'))) assert.match(src, new RegExp(`\\n  ${r}\\(e, w`), r);
  for (const r of ['hamleci', 'okcu', 'kalkanli']) { const e = createEnemy(w, r, 40, 0); w.enemies = [e]; startWindup(w, e); assert.equal(e.state, 'windup'); for (const t of [0, 0.5, 1]) { e.t = e.time * t; drawEnemy(g, e, 0, 0, false, 0.4, w.hero.kit, 1); } }
});
test('savaş çizimi kural değiştirmez: çizilen ve çizilmeyen aynı savaş aynı biter', () => {
  const run = draw => { const b = createBattle({ seed: 9, kit: kitOf(undefined, FIGHTER_KITS.sera) }), input = { move: () => ({ x: 0.4, y: 0.1 }), held: a => a === 'vur', consume: a => a === 'don' }; for (let i = 0; i < 1200; i++) { step(b, input); b.events.length = 0; if (draw && i % 2) { drawHero(g, b.hero, b.hero.x, b.hero.y, false, i * TICK); for (const e of b.enemies) drawEnemy(g, e, e.x, e.y, false, i * TICK, b.hero.kit, 3); } } return [b.hero.hp, b.hero.x, b.enemies.map(e => [e.hp, e.x, e.y])]; }; assert.deepEqual(run(true), run(false));
});

test('Düşük seviye: yürüyen rakip iki karede bir boyanır; vuran, darbe yiyen, doğan, ölen rakip ve boss her karede', async () => {
  const { createThrift } = await import('../v2/js/view/thrift.js'), all = createThrift(); sharpen(1.05); zoom(false); // en: hazır parçanın değil, bedenin ortak tuvalinin kopyası
  const count = (e, n = 20) => { let direct = 0; const own = paper(); own.save = () => { direct++; }; for (let i = 0; i < n; i++) { all.next(); const was = direct; all.draw(own, e, 100, 100, 1, 0, 0, i * TICK, w.hero.kit, 1); direct = was + (direct > was ? 1 : 0); } return direct; };
  const e = createEnemy(w, 'hamleci', 100, 100); e.state = 'roam'; assert.equal(count(e), 0, 'kopyadan basılır'); w.enemies = [e]; startWindup(w, e); assert.equal(count(e), 0);
  for (const state of ['strike', 'recover', 'stagger', 'dead']) { e.state = state; e.time = 1; e.t = 0.2; assert.equal(count(e), 20, state); } e.state = 'roam'; e.flash = 0.1; assert.equal(count(e), 20, 'darbe anı'); e.flash = 0;
  const boss = createEnemy(w, 'bekci', 100, 100, 0, chiefAt(50)); boss.state = 'roam'; assert.equal(count(boss), 20); all.drop(); assert.equal(count(e), 0, 'bırakılan tuval yeniden kurulur');
  assert.match(read('view/scene.js'), /if \(profile\.body\) drawEnemy/, 'öteki seviyeler her karede boyar');
});

/* ==================== DEMİRCİ ==================== */
test('örsün başı: 500\'e kadar ortak, sonra her yolda oyuncu döver; sargı, kılıç ve kıvılcım hikâyenindir', () => {
  const WANT = { sicak: ['ortak', true, 'celik', 'sicak'], bos: ['oyuncu', false, 'obsidyen', 'soguk'], final_affet: ['oyuncu', false, 'altin', 'altin'], final_infaz: ['oyuncu', false, 'obsidyen', 'soguk'], final_muhurle: ['oyuncu', false, 'muhur', 'sicak'], final_reddet: ['oyuncu', false, 'obsidyen', 'soguk'] };
  assert.deepEqual([...LOBBIES], Object.keys(WANT)); assert.deepEqual(Object.keys(MOODS), Object.keys(WANT));
  for (const [state, [kim, sargi, kilic, kivilcim]] of Object.entries(WANT)) {
    assert.deepEqual({ ...smithOf(state) }, { kim, sargi, kilic, kivilcim }, state); assert.equal(MOODS[state].ortak, kim === 'ortak', state); assert.equal(!!MOODS[state].sargi, sargi, state);
    for (const hero of HEROES) { const s = at(state === 'sicak' ? 40 : 1001, hero), room = createSanctuary(sheet()); room.draw(refugeOf(s, state, { yer: 'demirci' }), null, 390, 220, { top: 0, left: 0, right: 0, bottom: 0 }, 1, 1, false, 5); const here = JSON.stringify(room.head('ortak', 1)) !== JSON.stringify(room.head('yok', 1)); assert.equal(here, kim === 'ortak', `${state}: ortak ${here ? 'burada' : 'yok'}`); assert.equal(refugeOf(s, state).usta, smithOf(state)); }
  }
});
test('500\'den sonra ortak sığınakta ve ocakta hiç görünmez: boş sığınakta, sahnesi borç kalınca ve dört finalde', () => {
  const owing = hero => { const s = at(501, hero); assert.ok(s.hikaye.kopru, 'sahne borçtur'); return s; }, none = { top: 0, left: 0, right: 0, bottom: 0 };
  for (const hero of HEROES) for (const [ad, s] of [['501', owing(hero)], ['502', at(502, hero)], ['999', at(999, hero)], ...Object.keys(ENDINGS).map(son => [son, testSave(player(hero), { bolum: 1000, kahraman: hero, son })])]) {
    for (const yer of Object.keys(PLACES)) if (yer !== 'yemin') { const room = createSanctuary(sheet()); for (let i = 0; i < 4; i++) room.draw(refugeOf(s, '', { yer, ...vowOf(s) }), null, 390, 220, none, 1, i, false, 5); assert.ok(!room.framing().seen.es, `${ad}/${hero}/${yer}: ortak görünüyor`); } // yemin: ultinin gölgesi, kişinin kendisi değil
    assert.equal(refugeOf(s, '').usta.kim, 'oyuncu', ad);
  }
  for (const hero of HEROES) { const room = createSanctuary(sheet()); room.draw(refugeOf(at(499, hero)), null, 390, 220, none, 1, 1, false, 5); assert.ok(room.framing().seen.es, '500\'den önce oradadır'); }
});
test('çekiç kolun, omuzluğun ve gövdenin önündedir; parmaklar sapın üstünde kalır. Kılıcın sırası değişmez', () => {
  for (const who of HEROES) {
    const pal = lookOf(who, 'kizil'), after = tool => { let n = 0; const on = paper(), p = { ...still(), hx: 11, hy: -9, ang: -0.9, front: true, tool }; const count = () => { n++; }; for (const k of ['drawImage', 'fill', 'stroke']) on[k] = count; figure(on, rigOf(pal), pal, p, () => { n = 0; }, null); return n; };
    sharpen(1); zoom(false); const over = after(true), under = after(false); assert.ok(over > 0, 'sapı tutan el sonra çizilir'); assert.ok(under > over * 2, `${who}: çekiçten sonra ${over}, kılıçtan sonra ${under} parça`);
  }
  assert.match(read('view/actor.js'), /p\.tool = !!o\.tool/);
});
test('elindeki kılıç hikâyeyi izler: 500\'e dek çelik, ihanetten sonra obsidyen, affedince altın dikişli, mühürleyince eski kılıç', () => {
  assert.equal(bladeOf(at(1)), 'celik'); assert.equal(bladeOf(at(499)), 'celik'); assert.equal(bladeOf(at(501)), 'celik', 'ihanet sahnesi bitene dek'); assert.equal(bladeOf(at(502)), 'obsidyen'); assert.equal(bladeOf(at(1000)), 'obsidyen'); const end = id => bladeOf(testSave(player(), { kahraman: 'alaz', son: id })); assert.deepEqual(Object.keys(ENDINGS).map(end), ['altin', 'obsidyen', 'muhur', 'obsidyen']);
});
test('çekiç: her basış bir vuruştur, art arda basınca kilitlenmez; hiçbiri kare hızına bağlı değildir', () => {
  const first = createHammer(); first.strike(); let t = 0; while (!first.step(1 / 60)) t += 1 / 60; assert.ok(Math.abs(t - BLOW.hit) < 0.03, 'ses ve kıvılcım çekicin değdiği andadır');
  for (const fps of [20, 60, 144]) { const h = createHammer(); let hits = 0, sec = 0; for (let i = 0; i < 1 + QUEUE; i++) { h.strike(); hits += h.step(0.04); } assert.ok(h.busy()); while (h.busy() && sec < 9) { hits += h.step(1 / fps); sec += 1 / fps; } assert.equal(hits, 1 + QUEUE, `${fps} kare/sn`); assert.ok(sec < 1.9, `${sec} sn`); assert.equal(h.waiting(), 0); }
  const h = createHammer(); for (let i = 0; i < 50; i++) h.strike(); assert.equal(h.waiting(), QUEUE, 'sıra sınırlıdır: basmayı bırakınca çekiç de durur'); assert.equal(createHammer().step(3), 0);
  const room = createSanctuary(sheet()), look = refugeOf(at(40), 'sicak', { yer: 'demirci' }), draw = t2 => room.draw(look, null, 390, 220, { top: 0, left: 0, right: 0, bottom: 0 }, 1, t2, false, 5); draw(0); room.act('dov'); room.act('dov'); let hits = 0; for (let i = 0; i < 120; i++) { hits += room.step(1 / 60); draw(i / 60); } assert.equal(hits, 2); assert.ok(!room.busy());
  assert.match(read('workshop.js'), /onHit: \(\) => audio\.play\('dovme'\)/); assert.match(read('workshop.js'), /tab\.act\('dov'\)/);
});

/* ==================== SEKMELER ==================== */
const VIEW = { top: 0, left: 0, right: 0, bottom: 0 }, show = (room, look, t = 1, ms = 5) => room.draw(look, null, 390, 220, VIEW, 1, t, false, ms);
test('her sekmenin kendi sahnesi vardır: duran eşyası ve kişilerin tavrı bambaşkadır, altı hâlin hepsinde hatasız çizilir', () => {
  const ids = Object.keys(PLACES); assert.deepEqual(ids.sort(), ['antrenman', 'ayar', 'ayna', 'demirci', 'donguler', 'ev', 'gorev', 'kostum', 'rehber', 'run', 'tilsim', 'vitrin', 'yemin', 'yol']); assert.deepEqual(VIEWS.map(v => v[0]).sort(), ids);
  const files = { ev: 'lobby.js', yol: 'lobby.js', antrenman: 'lobby.js', rehber: 'lobby.js', demirci: 'workshop.js', yemin: 'workshop.js', run: 'arsenal.js', tilsim: 'arsenal.js', kostum: 'wardrobe.js', vitrin: 'showroom.js', ayna: 'duel-room.js', gorev: 'quests.js', donguler: 'loops.js', ayar: 'settings.js' }; for (const id of ids) if (id !== 'ev') assert.ok(ids.includes(id) && new RegExp(`yer: '${id}'`).test(read(files[id]) + read('main.js')), `${id} sekmesi bağlı`);
  const sketch = {}; for (const state of LOBBIES) for (const id of ids) { const s = at(state === 'sicak' ? 160 : 1001, 'sera'), look = refugeOf(s, state, { yer: id, ...vowOf(s), runler: ['kor', 'ayaz'], tilsimlar: ['muska'], gorevler: [true, false, false], anilar: 12 }), room = createSanctuary(sheet()), seen = painted(() => { for (const t of [0, 0.7, 2.1]) show(room, look, t); }); assert.ok(room.head('oyuncu', 1), `${state} ${id}`); if (state === 'bos') sketch[id] = seen; }
  for (const id of ids) for (const other of ids) if (id !== other) assert.ok([...sketch[id]].some(d => !sketch[other].has(d)) || TAVIR[id] !== TAVIR[other], `${id} ile ${other} aynı`);
});
const TAVIR = Object.fromEntries(Object.entries(PLACES).map(([id, p]) => [id, String(p.live)]));
test('kişilerin on sekiz tavrı da kılıçlı ve kılıçsız, her yöne hatasız oynar', () => {
  assert.ok(TAVIRLAR.length >= 18); for (const who of HEROES) for (const act of TAVIRLAR) for (const armed of [true, false]) for (const aim of [0, 3.1]) { const key = {}; for (let t = 0; t < 1.6; t += 0.2) assert.ok(play(g, key, { pal: lookOf(who, 'gece'), blade: armed ? steelOf(who, { tier: 0 }, 'celik') : null, act, t, x: 0, y: 0, k: 1, aim, sargi: 1, walk: act === 'dur' ? 1 : 0 }, t), `${who} ${act}`); }
});
test('geçiş 250–350 ms sürer: eski sahnenin karesi yenisinin üstünde erir; araya savaş girince eski kare kullanılmaz', () => {
  assert.ok(SHIFT >= 0.25 && SHIFT <= 0.35); forget(); assert.equal(pending(10), false); leave(sheet(40, 40), 1000); assert.ok(pending(1000)); assert.ok(pending(1000 + FRESH - 1)); assert.equal(pending(1000 + FRESH), false); assert.equal(pending(999), false);
  const s = at(40), a = createSanctuary(sheet()); show(a, refugeOf(s, 'sicak', { yer: 'demirci' }), 0, 5000); assert.ok(!a.busy(), 'ilk açılışta geçiş yoktur'); a.release(5000); const b = createSanctuary(sheet()); show(b, refugeOf(s, 'sicak', { yer: 'kostum' }), 0, 5010); assert.ok(b.busy()); b.step(0.2); assert.ok(b.busy()); b.step(0.2); assert.ok(!b.busy(), 'geçiş bitince sahne menü hızına döner');
  const calm = createSanctuary(sheet()); leave(sheet(40, 40), 6000); calm.draw(refugeOf(s, 'sicak', { yer: 'run' }), null, 390, 220, VIEW, 1, 0, true, 6001); assert.ok(!calm.busy(), 'hareketi azaltan cihazda geçiş oynamaz'); forget();
});

/* ==================== KOSTÜM DENEME ==================== */
test('kostüm deneme: satın alınmamış kostüm bile sahnede hemen giyilir, kayıt değişmez; giysi değişince kılıç çevirme bir kez oynar', () => {
  const s = at(120), was = JSON.stringify(s), room = createSanctuary(sheet()), look = tarz => refugeOf(s, 'sicak', { yer: 'kostum', tarz, giysi: '', uyanis: 0 }); show(room, look('kizil')); assert.ok(!room.busy());
  for (const id of ['gece', 'sur', 'kaftan']) { assert.equal(s.kostum.seviye[id], 0, 'henüz senin değil'); assert.equal(look(id).tarz, id); show(room, look(id)); assert.ok(room.busy(), `${id}: gösteri başlar`); for (let i = 0; i < 80; i++) { room.step(1 / 60); show(room, look(id)); } assert.ok(!room.busy(), `${id}: gösteri biter, yinelenmez`); } assert.equal(JSON.stringify(s), was);
  s.kirik = STEPS.price[0] * 9; assert.ok(raiseCostume(s, 'gece')); wearCostume(s, 'gece'); assert.equal(refugeOf(s, 'sicak').tarz, 'gece', 'kuşanınca bütün sekmelerde üstündedir'); assert.equal(gearOf(s).look.costume, 'gece');
  assert.match(read('wardrobe.js'), /tarz: looked/); for (const f of ['wardrobe.js', 'showroom.js']) assert.match(read(f), /tab\.act\('savur'\)/);
});
test('Son Mühür zırhı: yalnızca kendi finalinin zırhı giyilir, güç vermez, kayıtta kalır; seçilmeyen yol silüettir', () => {
  const s = at(1001); assert.equal(sealGarb(s), ''); for (const id of GARBS) assert.equal(wearOutfit(s, id), false); assert.equal(garbOf(s), '');
  for (const [id, { odul }] of Object.entries(ENDINGS)) { const c = testSave(player(), { kahraman: 'alaz', son: id }),  { style: _, ...bare } = gearOf(c); assert.ok(wearOutfit(c, odul.giysi[0])); for (const other of GARBS) if (other !== odul.giysi[0]) assert.equal(outfitLock(c, other), 'final'); assert.equal(garbOf(c), odul.giysi[0]); assert.equal(styleOf(c).giysi, odul.giysi[0]); const { style: __, ...worn } = gearOf(c); assert.deepEqual(worn, bare, 'savaş sayıları aynıdır'); const again = openSave(JSON.parse(JSON.stringify(c))).save; assert.equal(garbOf(again), odul.giysi[0]); assert.equal(refugeOf(c, c.hikaye.lobiDurumu).giysi, odul.giysi[0]); wearOutfit(c, ''); assert.equal(garbOf(c), '', 'çıkarınca güç kostümü görünür'); }
  const room = createSanctuary(sheet()); for (const giysi of GARBS) for (const kilitli of [false, true]) show(room, refugeOf(s, 'bos', { yer: 'kostum', giysi, kilitli })); assert.match(read('wardrobe.js'), /kilitli: outfitLock\(s, tried\) === 'final'/);
});

/* ==================== ADMIN ==================== */
test('resmigeçit: her rakip ve yirmi boss bütün hamlelerini sırayla yapar, sonunda düşer; kahramanın dört hamlesi oynar', () => {
  const kit = () => kitOf(undefined, FIGHTER_KITS.alaz), play1 = (pick, turn) => { const d = parading(pick, turn); for (let i = 0; i < 60 * 14 && !d.done(); i++) d.tick(); return d; };
  for (const role of Object.keys(ROLES).filter(r => r !== 'bekci' && r !== 'ayna')) for (let turn = 0; turn < 3; turn++) assert.ok(play1({ role, cag: 4, kit }, turn), role);
  for (let n = 50; n <= 1000; n += 50) { const c = chiefAt(n), chief = c.sevgili ? loverOf(c, 'alaz') : c; for (const faz of n === 1000 ? [1, 2] : [1]) assert.ok(play1({ role: 'bekci', chief, cag: Math.ceil(n / 100), faz, kit }, 0), n); }
  for (const id of ['zincir', 'don', 'atil', 'pasif']) assert.ok(drilling(id, kit(), 2), id);
});
test('kanon özeti: oyun içi replik dökümü değil, belgenin bütün kritik olaylarını taşıyan ve ondan kısa bir özettir', async () => {
  const { KANON } = await import('../v2/data/story/kanon.js'), flat = x => (typeof x === 'string' ? [x] : Array.isArray(x) ? x.flatMap(flat) : Object.entries(x).flat()), chapters = KANON.map(c => ({ ...c, text: [c.ad, c.alt, ...c.parca.flatMap(p => [p.ad, ...p.metin.flatMap(flat)])].join('\n') })), all = chapters.map(c => c.text).join('\n');
  assert.deepEqual(KANON.map(c => c.id), ['cember', 'kahramanlar', 'uyanis', 'gizem', 'kitap1', 'ihanet', 'kitap2', 'taht', 'finaller', 'farklar']); for (const c of KANON) assert.ok(c.ad && c.alt && c.parca.every(p => p.ad && p.metin.length), c.id);
  const has = (id, ...words) => { const { text } = chapters.find(c => c.id === id); for (const w of words) assert.ok(text.includes(w), `${id}: ${w}`); };
  has('cember', 'Unutuş', 'Obsidyen Taht', 'Pas Çukuru', 'Kan Kilidi', 'Seçilmiş Tanık Laneti', 'kırk yedinci'); has('kahramanlar', 'Alaz, Kor Kesimi', 'Sera, Gümüş Akış', 'Tam Tutulma Mührü'); has('uyanis', 'sargı', 'kolum kırıldı', '1–150', '151–350', '351–499', '501–1000');
  has('gizem', 'Yenilgi', 'Demirci', 'Ayna Düellosu', 'Tılsımlar', 'Rünler', 'Kostümler', 'Ustalık', 'Ulti', 'Günlük görevler', 'Vitrin', 'Bosslar', 'Tuzaklar'); // belgenin on iki sistemi
  has('ihanet', 'Mühür Bekçisi', 'Çember Anahtarı', 'hançer', 'Yemin Kılıcı', 'Kırk altı kez', 'yemin yüzüğü', 'Kırık Eşik', 'Obsidyen Kılıç Kırığı', 'ilk kez silinmemiştir'); has('kitap2', 'Yasak Ocak', 'Döngü 1:', 'Döngü 14:', 'Döngü 32:', 'Döngü 41:', 'el yazısı', 'Ölmeliydin', 'kontrol arzusu'); has('taht', 'Savaş DNA', 'sol omzu', 'diz çöken', 'kararı sen ver');
  has('finaller', ...Object.values(ENDINGS).flatMap(e => [e.ad, e.son, e.odul.unvan[1]])); for (const e of EPOCHS) assert.ok(all.includes(e.ad), e.ad); for (let n = 50; n <= 1000; n += 50) assert.match(all, new RegExp(`\\(${n}\\)`), `${n}. bölümün bossu`);
  const words = all.split(/\s+/).length; assert.ok(words > 1200 && words < 2200, `${words} kelime`); assert.doesNotMatch(all, /[{}<>]|undefined|\p{Extended_Pictographic}/u); // belge ~3850 kelimedir
  const admin = read('atlas-admin.js') + read('shell/atlas-admin.js'); assert.match(admin, /tale\(KANON\)/); assert.doesNotMatch(admin, /BANTER|paket\.js|h-kim|satir/, 'replik dökümü kalmadı');
});
/* ==================== KADRAJ, SAÇ VE SEÇİM KARTI ==================== */
test('sığınakta hiç kimse kesilmez: her sekmede başı, kolları, pelerini ve kılıcıyla oyuncu da ortak da sahnenin içindedir', () => {
  for (const hero of HEROES) for (const state of ['sicak', 'bos', 'final_affet']) for (const kilicim of [{ tier: 0 }, { tier: 5, long: true, wide: true }]) for (const id of Object.keys(PLACES)) {
    const s = at(state === 'sicak' ? 160 : 1001, hero), look = { ...refugeOf(s, state, { yer: id, ...vowOf(s) }), kilicim }, room = createSanctuary(sheet()); let met = false;
    for (let i = 0; i < 42; i++) {
      if (i === 14) { room.act('dov'); room.act('savur'); room.act('parla'); } room.step(0.06); room.draw(look, null, 390, 220, { top: 0, left: 0, right: 0, bottom: 0 }, 1, i * 0.06, false, 5);
      const { seen, frame: [left, top, right, low] } = room.framing(); assert.ok(seen.sen, `${id}: oyuncu yok`); met ||= !!seen.es;
      for (const [who, b] of Object.entries(seen)) assert.ok(b[0] >= left - 0.5 && b[1] >= top - 0.5 && b[2] <= right + 0.5 && b[3] <= low + 0.5, `${id}/${state}/${hero}/${who}: ${b.map(Math.round)} çerçeve ${[left, top, right, low].map(Math.round)}`);
    }
    if (['ev', 'demirci', 'kostum'].includes(id)) assert.equal(met, state === 'sicak', `${id}/${state}: ortak yalnızca 500'den önce yanındadır`);
  }
});
test('çekiç ustanın yüzünü örtmez: kalkan el başın önünden değil yanından geçer', () => {
  for (const who of HEROES) for (let t = 0; t < BLOW.end; t += 0.02) { const { hx } = play(g, {}, { pal: lookOf(who, 'kizil'), blade: null, tool: 'cekic', act: 'dov', x: 0, y: 0, k: 1 }, t); assert.ok(hx > 6, `${who} ${t.toFixed(2)}: ${hx}`); }
});
test('Alaz\'ın saçı tek ortak parçadandır; başlık altında kısalır, kapalı miğferde hiç yoktur', () => {
  const src = read('view/heroes.js'); assert.equal(src.match(/const HAIR = /g).length, 1); for (const f of readdirSync(new URL('../v2/js/view/', import.meta.url))) if (f !== 'heroes.js') assert.doesNotMatch(read(`view/${f}`), /\bHAIR\b|p\.streak/, `${f}: saç yalnızca heroes.js'te çizilir`);
  for (const [id, x] of Object.entries(GARB)) assert.ok([true, false, undefined, 'alt'].includes(x.hair), id); for (const id of ['kaftan', 'ortulu']) assert.equal(GARB[id].hair, 'alt', id); assert.ok(['kizil', ...GARBS].every(id => GARB[id]));
  const body = robe => { const { pal, blade } = { pal: lookOf('alaz', robe), blade: steelOf('alaz', { tier: 1 }, 'celik') }; return [...painted(() => play(g, {}, { pal, blade, act: 'dur', x: 0, y: 0, k: 1 }, 1))]; };
  const long = 'M-8,-5.8 L-9.2,-14', short = 'M-8.2,-6.4 L-10,-12'; for (const [id, x] of Object.entries(GARB)) { const d = body(id); assert.equal(d.some(p => p.startsWith(long)), x.hair === true, `${id}: uzun saç`); assert.equal(d.some(p => p.startsWith(short)), x.hair === 'alt', `${id}: başlık altı`); }
});
test('seçim kartı: iki kahraman da başından kılıcının ucuna kartın içindedir ve kımıldar', () => {
  for (const who of HEROES) { const man = createPortrait(who), c = sheet(300, 366), seen = new Set(); for (let t = 0; t < 8; t += 0.25) for (const picked of [false, true]) { const [left, top, right, low] = man.draw(c, null, 300, 366, t, false, picked); seen.add(`${top.toFixed(2)} ${left.toFixed(2)}`); assert.ok(left >= FRAME[0] && top >= FRAME[1] && right <= FRAME[2] && low <= FRAME[3], `${who} ${t}: ${[left, top, right, low].map(Math.round)}`); } assert.equal(seen.size > 4, true, `${who} kımıldamıyor`); }
});
test('Kombo zinciri görüntüde de kontratla biter: son vuruşun izi ayrıdır', () => { for (const hero of HEROES) { const kit = kitOf(undefined, FIGHTER_KITS[hero]); assert.equal(kit.swing.filter((_, i) => isComboFinisher(kit, i)).length, 1); } });
