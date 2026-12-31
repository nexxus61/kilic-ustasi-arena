/* ============================================================================
 * tests/v2.cizim.test.mjs — Çizim hiçbir savaşta hata vermez: tarayıcının reddettiği sayılar (eksi yarıçap, NaN) burada da reddedilir.
 * Çalıştırma: node --test   (Tarayıcı açmaz; tuval taklittir, savaş ve çizim gerçektir.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAIR, ROLES, TICK, axesAt } from '../v2/js/core/tuning.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { createEnemy, prepare, startWindup } from '../v2/js/core/enemies.js';
import { createRandom } from '../v2/js/core/geometry.js';
import { ACT, OPEN, actPlan } from '../v2/js/core/road.js';
import { duelPlan, tierCount } from '../v2/js/core/duel.js';
import { FIGHTER_KITS } from '../v2/js/core/fighter-kits.js';
import { loverOf } from '../v2/js/core/lover.js';
import { chiefAt } from '../v2/js/core/bosses.js';
import { kitOf } from '../v2/js/core/forge.js';
import { withRules } from '../v2/js/core/mastery.js';
import { drawWarning } from '../v2/js/view/warnings.js';
import { drawEcho, drawEnemy, drawHero, drawSlash } from '../v2/js/view/figures.js';
import { sharpen } from '../v2/js/view/kit.js';
import { lookOf } from '../v2/js/view/heroes.js';
import * as costumes from '../v2/js/core/costumes.js';

/* Tarayıcının kuralı: eksi yarıçap IndexSizeError atar. NaN'ı tarayıcı sessizce çizmez; burada o da hatadır. */
const RADIUS = { arc: [2], ellipse: [2, 3], arcTo: [4], createRadialGradient: [2, 5] };
function strictContext() {
  const own = { canvas: { width: 1, height: 1 }, globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1 }; // gerçek tuvalin başlangıç değerleri
  const check = (name, args) => { for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${name}(${args.join()})`); for (const i of RADIUS[name] || []) if (args[i] < 0) throw new Error(`IndexSizeError: ${name}(${args.join()})`); };
  const gradient = { addColorStop(k, c) { check('addColorStop', [k]); assert.doesNotMatch(c, /NaN|undefined/); } };
  return new Proxy(own, {
    get: (o, k) => (k in o ? o[k] : (o[k] = (...args) => { check(k, args); return String(k).startsWith('create') ? gradient : undefined; })),
    set(o, k, v) { assert.ok(typeof v !== 'number' || Number.isFinite(v), `${String(k)} = ${v}`); assert.doesNotMatch(String(v), /NaN|undefined/, String(k)); o[k] = v; return true; }
  });
}
/* Yol metni bozuksa tarayıcı onu sessizce yarıda keser; burada hatadır. Her komut beklediği sayı kadar sonlu sayı alır. */
const PATH = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6, A: 7, Z: 0 };
globalThis.Path2D = class { constructor(d) {
  assert.match(d, /^M/, d); const parts = d.match(/[a-zA-Z][^a-zA-Z]*/g);
  for (const s of parts) { const need = PATH[s[0].toUpperCase()], n = (s.slice(1).match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).length; assert.ok(need !== undefined && (need ? n > 0 && n % need === 0 : n === 0), `${s} (${d})`); assert.doesNotMatch(s, /NaN|undefined|e[-+]/); }
} };
globalThis.document ??= { createElement: () => { const own = strictContext(); own.canvas = { getContext: () => own, width: 1, height: 1 }; return own.canvas; } };
const g = strictContext(), HEROES = Object.keys(FIGHTER_KITS), QUICK = [0.05, 0.55, 1];
test('sahte tuval gerçekten eksi yarıçapı ve NaN\'ı reddeder', () => {
  assert.throws(() => g.arc(0, 0, -0.1, 0, 1), /IndexSizeError/); assert.throws(() => g.lineTo(NaN, 0)); assert.throws(() => { g.strokeStyle = `rgba(0,0,0,${NaN})`; }); g.arc(0, 0, 0, 0, 1);
});

/* Bütün hamleler: roller, büyük bosslar ve Sevgili'nin iki yüzü. */
const FACES = [750, 1000], MOVES = [
  ...Object.entries(ROLES).flatMap(([role, c]) => Object.entries(c.moves || { attack: c.attack }).map(([id, move]) => [role, `${role}/${id}`, move, null])),
  ...Array.from({ length: OPEN / ACT }, (_, i) => (i + 1) * ACT).flatMap(n => (FACES.includes(n) ? HEROES : HEROES.slice(0, 1)).flatMap(hero => { const chief = chiefAt(n), cfg = FACES.includes(n) ? loverOf(chief, hero) : chief; return Object.entries(cfg.moves || {}).map(([id, move]) => ['bekci', `${n}/${hero}/${id}`, move, cfg]); }))
];
test('her hamlenin uyarısı, ne kadar çabuk hazırlanırsa hazırlansın, baştan vuruşa dek çizilir', () => {
  let count = 0;
  for (const [role, ad, move, cfg] of MOVES) for (const quick of QUICK) for (const p of [0, 1]) {
    const w = createBattle({ seed: 3 }), h = w.hero; w.phase = 'deney'; w.axes = axesAt(p); const e = createEnemy(w, role, h.x + 140, h.y + 20, cfg || undefined); e.move = move; w.enemies.push(e); startWindup(w, e, quick);
    for (let i = 0; i < 600 && e.state === 'windup'; i++) { e.t += TICK; prepare(w, e, TICK); try { drawWarning(g, w, e); if (i % 4 === 0) drawEnemy(g, e, e.x, e.y, true, i * TICK, h.kit); } catch (x) { assert.fail(`${ad} ×${quick} ${e.t.toFixed(3)}: ${x.message}`); } count++; }
    assert.equal(e.state, 'strike', ad); for (; e.t <= e.time + 0.3; e.t += TICK) { drawWarning(g, w, e); drawEnemy(g, e, e.x, e.y, true, 0, h.kit); drawEcho(g, e, e.x, e.y); }
  }
  assert.ok(count > 10000 && FAIR > 0);
});

/* Savaşı oynayan basit el: yaklaşır, savurur, arada atılır ve döner. */
function brawler(w, seed) {
  const R = createRandom(seed); let act = '', turn = 0, x = 0, y = 0;
  return { move: () => ({ x, y }), held: a => a === 'vur', consume(a) { if (a !== act) return false; act = ''; return true; }, think() {
    const h = w.hero, e = w.enemies.find(k => k.state !== 'dead'); if (!e || (turn = (turn + 1) % 9)) return;
    const d = Math.hypot(e.x - h.x, e.y - h.y) || 1, k = d > 80 ? 1 : R() - 0.6; x = (e.x - h.x) / d * k; y = (e.y - h.y) / d * k; const r = R(); act = r < 0.1 ? 'atil' : r < 0.18 ? 'don' : r < 0.22 ? 'ulti' : '';
  } };
}
const { createScene } = await import('../v2/js/view/scene.js');
const PROFILE = { id: 'high', trim: true, light: true, halo: true, body: true, maxParticles: 260, pMult: 1 };
function watch(w, sec, seed) {
  const canvas = document.createElement('canvas'), scene = createScene(canvas, {}), hand = brawler(w, seed); scene.resize(390, 844, { top: 60, left: 0, right: 0, bottom: 160 }, 1, PROFILE);
  let frames = 0; for (let i = 0; i < sec / TICK && !isOver(w); i++) { hand.think(); w.hero.hp = Math.max(w.hero.hp, w.hero.hpMax * 0.2); step(w, hand); for (const e of w.events) scene.react(e); w.events.length = 0; for (const e of w.enemies) drawWarning(g, w, e); if (i % 3 === 0) { scene.draw(w, 0.5, TICK * 3); frames++; } }
  return frames;
}
const strong = hero => ({ ...withRules(kitOf(undefined, FIGHTER_KITS[hero]), ['cabuk', 'girdap']), hp: 4000, ulti: { id: 'firtina', power: 1 } });
test('Ayna: 15 kademenin hepsinde, iki kahramanla da tek kare kaybolmaz', () => {
  assert.equal(tierCount(), 15);
  for (let i = 0; i < tierCount(); i++) for (const hero of HEROES) assert.ok(watch(createBattle({ plan: duelPlan(i, strong(hero)), kit: strong(hero), seed: 11 + i }), 12, i) > 60, `${i} ${hero}`);
});
test('yol: her çağın bir perdesi ve iki büyük yüzleşme baştan sona çizilir', () => {
  for (const act of [1, 11, 21, 31, 41, 51, 61, 75, 81, 91, 100]) for (const from of [1, ACT]) { const n = (act - 1) * ACT + from; watch(createBattle({ plan: actPlan(act, from, n), kit: strong(HEROES[act % 2]), seed: act }), 14, act); }
});
test('kahramanın her hamlesi her anında çizilir', () => {
  for (const hero of [null, ...HEROES]) for (const id of ['firtina', 'yargi', 'siginak']) { const w = createBattle({ kit: { ...kitOf(undefined, FIGHTER_KITS[hero]), ulti: { id, power: 1 } }, seed: 2 }), h = w.hero; w.phase = 'deney'; for (const act of ['vur', 'don', 'atil', 'ulti']) { h.ult = 1; let once = true; for (let i = 0; i < 200; i++) { step(w, { move: () => ({ x: 0, y: 0 }), held: a => a === act && act === 'vur', consume(a) { if (a !== act || !once) return false; once = false; return true; } }); w.events.length = 0; drawHero(g, h, h.x, h.y, true); drawSlash(g, h, h.x, h.y); } } }
});

/* ==================== GÖRÜNÜŞ ==================== */
const VIEWS = [0.3, 2.8, -1.4, 1.5]; // sağ, sol, sırttan, önden
test('görünüş: iki kahraman, altı kostüm, iki kitabın kılıcı ve Ayna her yönden boyanır', () => {
  sharpen(2); const { COSTUMES } = costumes;
  for (const hero of HEROES) for (const costume of Object.keys(COSTUMES)) for (const armor of [0, 1, 2]) for (const kitap of [1, 2]) for (const face of VIEWS) {
    const kit = kitOf(undefined, FIGHTER_KITS[hero]), w = createBattle({ kit: { ...kit, kitap, look: { tier: armor * 3, long: !!armor, wide: armor > 1, armor, costume } } }), h = w.hero; h.face = h.aim = face; h.flash = armor === 1 ? 1 : 0; drawHero(g, h, 0, 0, true, 1.2);
    const e = createEnemy(w, 'ayna', 0, 0); e.state = 'roam'; e.face = face; drawEnemy(g, e, 0, 0, true, 0, h.kit);
  }
  assert.equal(lookOf('sera', 'gece', 1), lookOf('sera', 'gece', 1), 'aynı görünüş aynı nesnedir: hazır parça yeniden boyanmaz'); assert.notEqual(lookOf('sera', 'kizil').hair, lookOf('alaz', 'kizil').hair);
});
test('görünüş: yüz boss ve bütün rakipler, Yeminsiz dahil, her yönden ve öfkeyle boyanır', () => {
  const w = createBattle({ seed: 5 }), show = (role, cfg) => { for (const face of VIEWS) for (const state of ['roam', 'stagger', 'dead']) { const e = createEnemy(w, role, 0, 0, 0, cfg); Object.assign(e, { state, face, t: 0.1, time: 0.5, rage: face > 1 }); drawEnemy(g, e, 0, 0, true, 0.4); } };
  for (const role of Object.keys(ROLES)) if (role !== 'ayna') show(role); for (let n = ACT; n <= OPEN; n += ACT) show('bekci', chiefAt(n)); for (const n of FACES) for (const hero of HEROES) show('bekci', loverOf(chiefAt(n), hero));
});
