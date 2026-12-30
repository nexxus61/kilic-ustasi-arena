/* ============================================================================
 * tests/v2.ocak.test.mjs — Yasak Ocak: Çatlak Özü'nün hesabı, on kırılımın kuralı, tavanlar ve kaydın onarımı.
 * Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HERO, TICK } from '../v2/js/core/tuning.js';
import { ACT, OPEN, goldAt } from '../v2/js/core/road.js';
import { COST, EMBER, EMBERS, EMBER_PARTS, GATE, TIERS, activeEmbers, emberBlocked, emberOpen, forgeEmber, forgeName, setEmber, shardsLeft, shardsOf, shardsSpent } from '../v2/js/core/embers.js';
import { MAX_LEVEL, kitOf, opensAt, takeApart } from '../v2/js/core/forge.js';
import { gearOf } from '../v2/js/core/gear.js';
import { SCHEMA, freshSave, openSave } from '../v2/js/core/save.js';
import { crossGate } from '../v2/js/core/story.js';
import { createBattle, step } from '../v2/js/core/battle.js';
import { createEnemy } from '../v2/js/core/enemies.js';
import { hitEnemy, kill, strikeHero } from '../v2/js/core/combat.js';
import { hear } from '../v2/js/core/hooks.js';
import { freezeOf, soundOf } from '../v2/js/view/reactions.js';

const near = (a, b, t = 0.01) => assert.ok(Math.abs(a - b) <= t, `${a} ≈ ${b}`);
const RULES = EMBER_PARTS.flatMap(p => EMBERS[p].map(r => r.id));
const rich = (n = OPEN) => { const s = Object.assign(freshSave(), { enBolum: n, altin: 1e7, kirik: 1e4 }); crossGate(s); return s; }; // 500'ü geçen, Büyük Kapı'dan da geçmiştir
/* Boş arenada bir kırılım: rakipler elle konur, kendi başlarına davranmaz. */
function ring(embers, foes = [['hamleci', 70, 0]], kit = {}) {
  const w = createBattle({ seed: 4, kit: { ...kitOf(), crit: 0, runes: ['', '', ''], charms: ['', ''], embers, ...kit } }), h = w.hero;
  w.phase = 'deney'; w.axes = { ...w.axes, speed: 0 }; Object.assign(h, { face: 0, aim: 0 }); w.events.length = 0;
  const list = foes.map(([role, dx, dy]) => { const e = createEnemy(w, role, h.x + dx, h.y + dy); Object.assign(e, { state: 'recover', stateT: 99, spawnT: 0, hp: 500, hpMax: 500, poise: 1e6, poiseMax: 1e6 }); w.enemies.push(e); return e; });
  return { w, h, list };
}
/* Kurallar haberi adımın sonunda duyar (hooks.js); burada her darbe kendi adımıdır. */
const cut = (w, e, more = {}) => { hitEnemy(w, e, { dmg: 20, poise: 0, push: 0, x: w.hero.x, y: w.hero.y, kind: 'vur', heavy: false, step: 0, ...more }); hear(w); };
const drop = (w, e) => { kill(w, e, 'vur'); hear(w); };
const told = (w, id) => w.events.filter(n => n.type === 'kirilim' && (!id || n.id === id));

test('öz yalnızca 501 sonrasının bosslarından gelir ve yolun sonunda her kademeye tam yeter', () => {
  assert.equal(GATE, 500); for (let n = 0; n <= 509; n++) assert.equal(shardsOf(n), 0, String(n));
  assert.equal(shardsOf(510), 1); assert.equal(shardsOf(540), 4); assert.equal(shardsOf(550), 6); assert.equal(shardsOf(549), 4);
  assert.equal(shardsOf(OPEN), COST.oz.reduce((a, b) => a + b, 0) * EMBER_PARTS.length);
  for (let n = 510; n <= OPEN; n += ACT) assert.ok(shardsOf(n) > shardsOf(n - ACT), 'her perde öz bırakır: ilerleme donmaz');
});
test('demirci 1000\'e kadar sürer; 551 sonrasının altını kırılımların bedelini karşılar, ikisine birden yetmez', () => {
  assert.equal(opensAt(MAX_LEVEL), 991); let gold = 0; for (let n = 551; n <= OPEN; n++) gold += goldAt(n, false);
  const price = COST.altin.reduce((a, b) => a + b, 0) * EMBER_PARTS.length; assert.ok(price < gold && price > gold * 0.6, `${price} / ${gold}`);
});
test('kademe üç parayla kırılır, sırayla ilerler ve yetmeyen para söylenir', () => {
  const s = rich(550); assert.equal(emberBlocked(s, 'namlu'), ''); assert.ok(!setEmber(s, 'namlu', 'infaz'), 'kırılmamış parçaya kırılım seçilmez');
  assert.ok(forgeEmber(s, 'namlu')); assert.deepEqual([s.altin, s.kirik, shardsLeft(s)], [1e7 - COST.altin[0], 1e4, 5]); assert.deepEqual(activeEmbers(s), {});
  assert.ok(setEmber(s, 'namlu', 'infaz')); assert.ok(!setEmber(s, 'namlu', 'akis')); assert.deepEqual(gearOf(s).embers, { infaz: 1 });
  assert.ok(forgeEmber(s, 'namlu')); assert.equal(s.kirik, 1e4 - COST.kirik[1]); assert.equal(emberBlocked(s, 'namlu'), 'oz'); assert.ok(!forgeEmber(s, 'namlu'));
  assert.equal(emberBlocked(Object.assign(rich(), { altin: 0 }), 'zirh'), 'altin'); const poor = rich(); forgeEmber(poor, 'zirh'); poor.kirik = 0; assert.equal(emberBlocked(poor, 'zirh'), 'kirik');
  const all = rich(); for (const p of EMBER_PARTS) for (let i = 0; i < TIERS; i++) assert.ok(forgeEmber(all, p)); assert.equal(shardsLeft(all), 0); assert.equal(emberBlocked(all, 'agiz'), 'son'); assert.ok(!forgeEmber(all, 'yok'));
  assert.ok(!forgeEmber(rich(499), 'namlu')); assert.ok(!emberOpen(rich(499)) && emberOpen(rich(500))); assert.deepEqual([forgeName(rich(499)), forgeName(rich(500))], ['Demirci', 'Yasak Ocak']);
});
test('parçaları sökmek kırılıma dokunmaz', () => { const s = rich(); forgeEmber(s, 'kabza'); setEmber(s, 'kabza', 'soluk'); takeApart(s); assert.deepEqual(activeEmbers(s), { soluk: 1 }); });

test('kayıt: kırılım gidip gelir, bozuk alan tek başına onarılır, kazanılmamış öz harcanmış sayılmaz', () => {
  const s = rich(700); for (const p of EMBER_PARTS) forgeEmber(s, p); setEmber(s, 'zirh', 'sonkoz'); assert.deepEqual(openSave(JSON.parse(JSON.stringify(s))).save.kirilim, s.kirilim);
  const open = kirilim => openSave({ ...JSON.parse(JSON.stringify(s)), kirilim }).save, empty = freshSave().kirilim;
  for (const bad of [null, 7, 'x', [], {}, { kademe: 5, secim: 'a' }]) assert.deepEqual(open(bad).kirilim, empty);
  const odd = open({ kademe: { namlu: 2, agiz: -1, kabza: 1.5, balcak: '3', zirh: 1, baska: 3 }, secim: { namlu: 'yanki', agiz: 'infaz', zirh: 'constructor' } });
  assert.deepEqual(odd.kirilim, { kademe: { namlu: 2, agiz: 0, kabza: 0, balcak: 0, zirh: 1 }, secim: { namlu: 'yanki', agiz: '', kabza: '', balcak: '', zirh: '' } }); assert.equal(odd.altin, s.altin);
  const cheat = openSave({ ...rich(520), kirilim: { kademe: { namlu: 3, zirh: 99 }, secim: { namlu: 'infaz' } } }).save; assert.equal(shardsSpent(cheat.kirilim), shardsOf(520)); assert.deepEqual([cheat.kirilim.kademe.namlu, cheat.kirilim.kademe.zirh], [1, 1]); assert.equal(cheat.kirilim.secim.namlu, 'infaz');
  const old = openSave({ ...rich(100), v: 7, kirilim: undefined }).save; assert.equal(old.v, SCHEMA); assert.deepEqual(old.kirilim, empty); assert.equal(old.enBolum, 100);
});

test('kayıt: öz fazlaysa yalnızca fazla olan kademe düşer, altını ve Kırık\'ı geri verilir', () => {
  const s = rich(OPEN); for (const p of EMBER_PARTS) forgeEmber(s, p); for (let i = 0; i < 2; i++) forgeEmber(s, 'namlu'); forgeEmber(s, 'zirh'); s.enBolum = 610; const have = shardsOf(610), spent = shardsSpent(s.kirilim); assert.ok(spent > have);
  const { durum, save } = openSave(JSON.parse(JSON.stringify(s))); assert.equal(durum, 'onarildi'); assert.deepEqual(save.kirilim.kademe, { ...s.kirilim.kademe, namlu: 2 }, 'en yüksek kademe düşer, ötekiler durur'); assert.deepEqual([save.altin - s.altin, save.kirik - s.kirik], [COST.altin[2], COST.kirik[2]]); assert.ok(shardsLeft(save) >= 0);
  assert.equal(openSave(JSON.parse(JSON.stringify(save))).durum, 'tamam', 'iade bir kez yapılır');
});

test('her kırılımın iki seçeneği, üç büyüyen kademesi, düz bir cümlesi ve sesi vardır', () => {
  assert.equal(RULES.length, 10); assert.equal(new Set(RULES).size, 10);
  for (const p of EMBER_PARTS) { assert.equal(EMBERS[p].length, 2); for (const r of EMBERS[p]) { const says = [0, 1, 2].map(r.ne); assert.equal(new Set(says).size, 3, r.id); for (const t of says) assert.match(t, /^[A-ZÇĞİÖŞÜ].{30,140}\.$/u, t); } }
  for (const c of Object.values(EMBER)) for (const list of Object.values(c)) if (Array.isArray(list)) assert.ok(list.length === 3 && list[0] < list[1] && list[1] < list[2]);
  const src = readFileSync(new URL('../v2/js/core/embers.js', import.meta.url), 'utf8'), shown = new Set([...src.matchAll(/flare\(w, '(\w+)'/g)].map(m => m[1])); assert.equal(shown.size, 7);
  for (const id of shown) assert.ok(soundOf({ type: 'kirilim', id }), id); assert.equal(freezeOf({ type: 'isabet', kind: 'kirilim' }), 0);
  assert.doesNotMatch(src, /\.(hp|shield) *[-+]?= /, 'can ve kalkan yalnızca combat.js\'ten geçer'); assert.doesNotMatch(src, /\.speed/);
});

test('İnfaz: canı azalanı bitirir, bossta sınır çok daha dardır', () => {
  const { w, list: [e] } = ring({ infaz: 1 }); e.hp = 71; cut(w, e); assert.equal(e.hp, 51, 'sınırın üstündeki durur'); cut(w, e); assert.equal(e.hp, 0); assert.equal(told(w, 'infaz').length, 1);
  const b = ring({ infaz: 1 }, [['bekci', 80, 0]]), boss = b.list[0]; boss.hp = 60; cut(b.w, boss); assert.equal(boss.hp, 40); boss.hp = 34; cut(b.w, boss); assert.equal(boss.hp, 0); assert.ok(EMBER.infaz.boss[2] < 0.1);
});
test('Çelik Yankısı: yalnızca üçüncü savuruş iki kez keser', () => {
  const { w, list: [e] } = ring({ yanki: 3 }); cut(w, e); near(e.hp, 480); cut(w, e, { step: 2, heavy: true }); near(e.hp, 460 - 20 * EMBER.yanki.share[2]);
});
test('Kızgın Ağız ve Sıçrayan Kesik kritiği bekler; kırılımın darbesi yeni kırılım başlatmaz', () => {
  const ulti = { id: 'firtina', power: 1 }, a = ring({ kivilcimli: 2 }, undefined, { ulti }); cut(a.w, a.list[0], { crit: true }); near(a.h.ult, EMBER.kivilcimli.ult[1] + 0.014, 1e-6);
  const cold = ring({ kivilcimli: 2 }, undefined, { ulti }); cut(cold.w, cold.list[0]); near(cold.h.ult, 0.014, 1e-6);
  const b = ring({ sicrama: 1 }, [['hamleci', 70, 0], ['hamleci', 150, 0], ['hamleci', 230, 0]]); cut(b.w, b.list[0], { crit: true }); const jump = EMBER.sicrama.dmg[0] * b.h.kit.swing[0].dmg;
  near(b.list[1].hp, 500 - jump); assert.equal(b.list[2].hp, 500, 'bir kez sıçrar'); assert.equal(told(b.w, 'sicrama').length, 1);
  const c = ring({ sicrama: 1 }); cut(c.w, c.list[0], { crit: true }); near(c.list[0].hp, 480 - jump * EMBER.sicrama.alone, 0.2);
});
test('Kor Akışı savuruşu hızlandırır, yürüyüşü hızlandırmaz', () => {
  const run = surge => { const { w, h } = ring({ akis: 1 }); h.surge = surge; let n = 0; const input = { move: () => ({ x: 0, y: 0 }), held: () => true, consume: () => false }; for (let i = 0; i < 180; i++) { h.surge = surge; step(w, input); n += w.events.filter(e => e.type === 'savurus').length; w.events.length = 0; } return n; };
  assert.ok(run(1) > run(0));
  const { w, h } = ring({ akis: 3 }), v = []; for (const s of [0, 4]) { h.surge = s; const x = h.x; for (let i = 0; i < 30; i++) step(w, { move: () => ({ x: -1, y: 0 }), held: () => false, consume: () => false }); v.push(Math.abs(h.x - x)); } assert.ok(v[1] / (30 * TICK) <= 240 + 1e-6);
});
test('Derin Soluk ATIL\'ı erken doldurur; kalabalıkta bir savuruş bir kez sayılır', () => {
  const { w, h, list } = ring({ soluk: 1 }, [['hamleci', 70, 0], ['hamleci', 70, 30]]); h.dashRest = 1; h.strike = 5; for (const e of list) cut(w, e, { step: 2 }); near(h.dashRest, 1 - EMBER.soluk.dash[0], 1e-9); h.strike = 6; cut(w, list[0], { step: 2 }); near(h.dashRest, 1 - 2 * EMBER.soluk.dash[0], 1e-9);
});
test('Çatlak Zemin zinciri kendini beslemez; Örs Darbesi yalnızca sersemi derin keser', () => {
  const { w, list } = ring({ deprem: 3 }, [['hamleci', 70, 0], ['hamleci', 110, 40], ['hamleci', 110, -40], ['hamleci', 330, 0]]); for (const e of list) e.poise = 5; cut(w, list[0], { poise: 9 });
  assert.equal(told(w, 'deprem').length, 1); assert.ok(list[1].hp < 500 && list[2].hp < 500 && list[3].hp === 500); assert.equal(list[1].state, 'stagger');
  const o = ring({ ezici: 2 }), e = o.list[0]; cut(o.w, e); near(e.hp, 480); e.state = 'stagger'; const before = e.hp; cut(o.w, e); assert.ok(before - e.hp > 20 * (1 + EMBER.ezici.share[1]) - 0.01);
});
test('Son Köz kalkan tavanını aşmaz, Kül Kabuğu ölürken işlemez', () => {
  const { w, h, list } = ring({ sonkoz: 3 }, Array.from({ length: 6 }, (_, i) => ['hamleci', 90, i * 20])); drop(w, list[0]); assert.equal(h.shield, 0, 'canı yerindeyken vermez'); h.hp = h.hpMax * 0.4;
  for (const e of list.slice(1)) { drop(w, e); assert.ok(h.shield <= h.hpMax * HERO.shield + 1e-9); } near(h.shield, h.hpMax * HERO.shield);
  const k = ring({ kulkabuk: 1 }), e = k.list[0]; const hurt = dmg => { strikeHero(k.w, { kind: 'disc', x: k.h.x, y: k.h.y, r: 60 }, e, dmg); hear(k.w); }; hurt(5); near(e.hp, 500 - EMBER.kulkabuk.dmg[0] * k.h.kit.swing[0].dmg, 0.2);
  k.h.safe = 0; const left = e.hp; hurt(1e6); assert.equal(k.h.hp, 0); assert.equal(e.hp, left);
});
