/* ============================================================================
 * tests/v2.tilsim.test.mjs — Tılsımlar: her birinin işi, ortak iyileşme ve kalkan tavanı, ölümsüzlük olmadığı, açılma ve kayıt.
 * Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { HERO, ROLES, TICK } from '../v2/js/core/tuning.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { createEnemy } from '../v2/js/core/enemies.js';
import { guardUp, heal, hitEnemy, kill, setState, strikeHero } from '../v2/js/core/combat.js';
import { CHARM, CHARMS, CHARM_SLOTS, activeCharms, charmLock, charmSlotOpen, freshCharms, setCharm } from '../v2/js/core/charms.js';
import { ULTIS } from '../v2/js/core/ulti.js';
import { buy } from '../v2/js/core/unlock.js';
import { gearOf } from '../v2/js/core/gear.js';
import { MAX_LEVEL, PARTS, kitOf } from '../v2/js/core/forge.js';
import { ACTS, actPlan } from '../v2/js/core/road.js';
import { SCHEMA, freshSave, openSave } from '../v2/js/core/save.js';
import { ICON_NAMES } from '../v2/js/shell/icons.js';

const copy = x => JSON.parse(JSON.stringify(x)), IDS = Object.keys(CHARMS);
const near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-6, `${why || ''} ${a} ≠ ${b}`);
/* Boş arena: rakip kendiliğinden saldırmaz ve yürümez. */
function stage(charms, more = {}) {
  const w = createBattle({ seed: 3, kit: { ...kitOf(), crit: 0, charms, ...more } }); step(w); w.phase = 'dur'; w.axes.speed = 0;
  return w;
}
const foe = (w, role = 'hamleci', dx = 80, dy = 0) => { const e = createEnemy(w, role, w.hero.x + dx, w.hero.y + dy); setState(e, 'roam'); e.rest = 1e9; w.enemies.push(e); return e; };
const hand = act => { let left = act; return { move: () => ({ x: 0, y: 0 }), held: () => false, consume(a) { if (a !== left) return false; left = ''; return true; } }; };
const save = (enBolum, altin = 0) => { const s = freshSave(1); s.enBolum = enBolum; s.altin = altin; return s; };

test('beş tılsım, iki yuva: her birinin adı, ikonu ve sayısını söyleyen bir cümlesi var', () => {
  assert.equal(IDS.length, 5); assert.equal(CHARM_SLOTS.length, 2); assert.ok(CHARM_SLOTS[0] < CHARM_SLOTS[1] && CHARM_SLOTS[1] < ACTS);
  for (const [id, c] of Object.entries(CHARMS)) { assert.ok(ICON_NAMES.includes(id), id); assert.match(c.ne, /%\d/, id); assert.ok(c.perde >= CHARM_SLOTS[0] && c.perde < ACTS && c.altin % 10 === 0, id); }
  assert.equal(CHARMS.muska.perde, CHARM_SLOTS[0]); assert.equal(CHARMS.muska.altin, 0); // ilk yuva açılınca eli boş kalmaz
});
test('Kale Muskası: her odaya kalkanla girilir, eldeki kalkana eklenmez', () => {
  const w = stage(['muska', '']); near(w.hero.shield, w.hero.hpMax * CHARM.ward);
  const more = stage(['muska', '']); more.hero.shield = more.hero.hpMax * 0.15; more.news.push({ type: 'oda' }); step(more); near(more.hero.shield, more.hero.hpMax * 0.15);
});
test('Ak Tüy: kusursuz kaçınma can verir, sıradan kaçış vermez', () => {
  const w = stage(['tuy', '']), h = w.hero, e = foe(w); h.hp = h.hpMax * 0.5;
  h.since = 0; assert.equal(strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, e, 10), 'perfect'); step(w); near(h.hp, h.hpMax * (0.5 + CHARM.feather));
  h.since = 9; h.safe = 1; assert.equal(strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, e, 10), ''); step(w); near(h.hp, h.hpMax * (0.5 + CHARM.feather));
});
test('Kan Taşı: düşen rakip can verir, düşmeyen vermez', () => {
  const w = stage(['kan', '']), h = w.hero, e = foe(w); h.hp = h.hpMax * 0.5;
  hitEnemy(w, e, { dmg: 1, poise: 0, push: 0, x: h.x, y: h.y, kind: 'vur' }); step(w); near(h.hp, h.hpMax * 0.5);
  kill(w, e, 'vur'); step(w); near(h.hp, h.hpMax * (0.5 + CHARM.blood));
});
test('Demir Çark: DÖN\'ün kestiği her rakip kalkan verir, VUR vermez', () => {
  const w = stage(['cark', '']), h = w.hero; for (let i = 0; i < 3; i++) { const e = foe(w, 'hamleci', Math.cos(i * 2) * 70, Math.sin(i * 2) * 70); e.hp = e.hpMax = 900; }
  const cut = hand('don'); for (let t = 0; t < 1; t += TICK) step(w, cut); near(h.shield, h.hpMax * CHARM.wheel * 3);
  hitEnemy(w, w.enemies[0], { dmg: 1, poise: 0, push: 0, x: h.x, y: h.y, kind: 'vur' }); step(w); near(h.shield, h.hpMax * CHARM.wheel * 3);
});
test('Son Nefes: odada bir kez, ölümcül darbeyi durdurmaz; yeni odada yeniden hazırdır', () => {
  const w = stage(['nefes', '']), h = w.hero, e = foe(w), hit = d => { h.safe = 0; h.since = 9; strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, e, d / w.axes.dmg); step(w); };
  h.hp = h.hpMax * 0.5; hit(h.hpMax * 0.1); assert.equal(h.shield, 0);
  hit(h.hpMax * 0.2); near(h.shield, h.hpMax * CHARM.last.shield); assert.ok(h.safe > 0.6);
  h.shield = 0; hit(1); assert.equal(h.shield, 0);
  w.news.push({ type: 'oda' }); step(w); hit(1); near(h.shield, h.hpMax * CHARM.last.shield);
  h.shield = 0; w.news.push({ type: 'oda' }); step(w); hit(h.hpMax); assert.equal(h.hp, 0); assert.equal(h.shield, 0);
});
test('tılsımsız savaşta kanca kurulmaz; aynı tılsım iki yuvada bir kez işler', () => {
  assert.deepEqual(stage(['', '']).hooks, {}); const w = stage(['muska', 'muska']); assert.equal(w.hooks.oda.length, 1);
});

/* ==================== TAVAN ==================== */
const pairs = IDS.flatMap((a, i) => IDS.slice(i + 1).map(b => [a, b]));
const strong = () => kitOf({ seviye: Object.fromEntries(Object.keys(PARTS).map(p => [p, MAX_LEVEL])), damga: { zirh: 'dokuma' }, agirlik: 'denge' });
test('tavan serttir: hangi tılsım, rün ve ulti birleşirse birleşsin odadaki iyileşme %25\'i, kalkan %20\'yi aşmaz', () => {
  assert.ok(HERO.heal >= 0.25 && HERO.heal <= 0.3); assert.equal(HERO.shield, 0.2); let healed = 0, shield = 0, seed = 0;
  for (const charms of pairs) for (const id of Object.keys(ULTIS)) {
    const w = createBattle({ plan: actPlan(1 + ++seed % ACTS, 0), seed, kit: { ...strong(), charms, runes: ['kor', 'ayaz', 'kul'], ulti: { id, power: 1.55 } } }), h = w.hero; let n = 0;
    const input = { move: () => { const e = w.enemies.find(x => x.state !== 'dead'); if (!e) return { x: 0, y: 0 }; const d = Math.hypot(e.x - h.x, e.y - h.y) || 1; return d > 80 ? { x: (e.x - h.x) / d, y: (e.y - h.y) / d } : { x: 0, y: 0 }; }, held: a => a === 'vur', consume: a => a !== 'atil' || n % 70 < 2 };
    for (; n < 60 * 45 && !isOver(w); n++) {
      h.ult = Math.max(h.ult, n % 240 ? 0 : 1); if (n % 90 === 0) h.hp = Math.max(1, h.hp * 0.8); // sürekli yaralı ve dolu ulti: tavan en çok zorlanan hâl
      step(w, input); healed = Math.max(healed, w.healed / h.hpMax); shield = Math.max(shield, h.shield / h.hpMax);
      assert.ok(w.healed <= h.hpMax * HERO.heal + 1e-6 && h.shield <= h.hpMax * HERO.shield + 1e-6, `${charms} ${id}`);
    }
  }
  assert.ok(healed > 0.2 && shield > 0.19, `sınanmadı: ${healed} ${shield}`); // ölçüm gerçekten tavana dayandı
});
test('ölümsüzlük yok: en güçlü takım da yerinde durursa her tılsım çiftiyle yenilir', () => {
  for (const charms of pairs) {
    const w = createBattle({ plan: actPlan(ACTS, 0), seed: 11, kit: { ...strong(), charms, ulti: { id: 'siginak', power: 1.55 } } }); let n = 0;
    const stand = { move: () => ({ x: 0, y: 0 }), held: a => a === 'vur', consume: a => a === 'ulti' || a === 'don' };
    while (!isOver(w) && n++ < 60 * 240) step(w, stand); assert.equal(w.phase, 'lost', `${charms}: ${n / 60} sn`);
  }
});
test('tavanın tek yolu combat.js\'tir: heal ve guardUp dışarıdan ne istenirse istensin payı aşmaz', () => {
  const w = stage(['', '']), h = w.hero; h.hp = 1; for (let i = 0; i < 50; i++) { heal(w, 0.2); guardUp(w, 0.2); }
  near(h.hp, 1 + h.hpMax * HERO.heal); near(h.shield, h.hpMax * HERO.shield);
});

/* ==================== KAYIT ==================== */
test('açılma: önce perde, sonra altın; yuva kapalıyken takılmaz, aynı tılsım iki yuvada durmaz', () => {
  const s = save(19); assert.equal(charmLock(s, 'muska'), 'yol'); assert.ok(!charmSlotOpen(s, 0)); assert.ok(!setCharm(s, 0, 'muska'));
  s.enBolum = 20; assert.equal(charmLock(s, 'muska'), ''); assert.ok(setCharm(s, 0, 'muska')); assert.ok(!setCharm(s, 1, 'muska')); assert.ok(!setCharm(s, 0, 'yok')); assert.ok(!setCharm(s, 7, 'muska'));
  s.enBolum = 50; assert.equal(charmLock(s, 'tuy'), 'altin'); assert.ok(!setCharm(s, 1, 'tuy')); s.altin = 100; assert.ok(buy(s, CHARMS.tuy, 'tuy', s.tilsim.acik)); assert.equal(s.altin, 100 - CHARMS.tuy.altin); assert.ok(!buy(s, CHARMS.tuy, 'tuy', s.tilsim.acik));
  assert.ok(setCharm(s, 1, 'tuy')); assert.deepEqual(gearOf(s).charms, ['muska', 'tuy']); assert.ok(setCharm(s, 1, 'muska')); assert.deepEqual(s.tilsim.yuva, ['', 'muska']); assert.ok(setCharm(s, 1, '')); assert.deepEqual(activeCharms(s), ['', '']);
});
test('kayıt: eski şema boş tılsımla taşınır, bozuk alan yalnızca kendisi onarılır', () => {
  const s = save(70, 40); s.tilsim = { acik: ['tuy', 'kan'], yuva: ['kan', 'muska'] }; assert.deepEqual(openSave(copy(s)), { durum: 'tamam', save: s, sorunlar: [] });
  for (const v of [2, 3, 4]) { const old = copy(s); old.v = v; delete old.tilsim; delete old.ulti; delete old.runler; delete old.kirik; const o = openSave(old); assert.equal(o.durum, 'yukseldi'); assert.equal(o.save.v, SCHEMA); assert.deepEqual(o.save.tilsim, freshCharms()); if (v > 2) assert.equal(o.save.altin, 40); }
  for (const bad of [null, 5, [], {}, { acik: 'tuy', yuva: 'kan' }, { acik: [null, 'x', 'tuy'], yuva: [{}, 'tuy', 'kan'] }]) { const raw = { ...copy(s), tilsim: bad }, o = openSave(raw); assert.equal(o.durum, 'onarildi', JSON.stringify(bad)); assert.equal(o.save.altin, 40); assert.equal(o.save.tilsim.yuva.length, 2); assert.equal(openSave(o.save).durum, 'tamam'); }
  const early = openSave({ ...copy(s), enBolum: 25 }).save; assert.deepEqual(early.tilsim, { acik: [], yuva: ['', ''] }); // perdesi geçilmemiş tılsım ve yuva geri kapanır
  assert.ok(ROLES.hamleci);
});
test('her tılsımın ve ultinin sahnesi savaşın kendi motoruyla oynar ve işini gösterir', async () => {
  globalThis.window ??= { matchMedia: () => ({ matches: false }) };
  const { BOONS, boasting } = await import('../v2/js/practice.js'); assert.deepEqual(Object.keys(BOONS), [...IDS, ...Object.keys(ULTIS)]);
  const SHOWS = { muska: 'kalkan', tuy: 'iyiles', kan: 'iyiles', cark: 'kalkan', nefes: 'kalkan', firtina: 'ulti', yargi: 'kalkan_kir', siginak: 'ok_kes' };
  for (const id of Object.keys(BOONS)) { const m = boasting(id, kitOf()), seen = []; while (!m.done()) { m.tick(); seen.push(...m.w.events.map(e => e.type)); m.w.events.length = 0; } assert.ok(seen.includes(SHOWS[id]), `${id}: ${[...new Set(seen)]}`); assert.ok(m.w.hero.hp > 0, id); }
});
