/* ============================================================================
 * tests/v2.ekonomi.test.mjs — Altın ve Kırık'ın hesabı: her çağda kazanılan ile istenen, ödenenin aynen dönmesi ve yalnızca kazandığını
 * harcayan bir oyuncunun (atlas/journey.js) yolun neresinde ne kadar güçlü olduğu.
 * Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ACT, OPEN, goldAt, growthAt } from '../v2/js/core/road.js';
import { MAX_LEVEL, PARTS, SHARD_STEPS, capOf, priceOf, shardPrice, spentOn, takeApart, upgrade, worthOf } from '../v2/js/core/forge.js';
import { ELEMENTS } from '../v2/js/core/runes.js';
import { CHARMS } from '../v2/js/core/charms.js';
import { RANK, ULTIS } from '../v2/js/core/ulti.js';
import { COSTUMES, FIRST, STEPS } from '../v2/js/core/costumes.js';
import { COST, EMBER_PARTS, shardsOf } from '../v2/js/core/embers.js';
import { RANK_AT, WAKES } from '../v2/js/core/awaken.js';
import { SHELVES } from '../v2/js/core/showcase.js';
import { DUEL, tierCount, tierOf } from '../v2/js/core/duel.js';
import { freshSave, openSave } from '../v2/js/core/save.js';
import { gearOf } from '../v2/js/core/gear.js';
import { journey } from '../v2/js/atlas/journey.js';
import { bestKit } from '../v2/js/atlas/difficulty.js';

const AGES = [100, 500, OPEN], age = n => AGES.findIndex(to => n <= to), copy = x => JSON.parse(JSON.stringify(x)), sum = list => list.reduce((a, b) => a + b, 0);
/* Her işin bedeli, alınabildiği ilk bölümün çağına yazılır. */
function bills() {
  const gold = [0, 0, 0], shard = [0, 0, 0], add = (n, g, k = 0) => { gold[age(Math.max(1, n))] += g; shard[age(Math.max(1, n))] += k; };
  const opens = level => { for (let n = 0; n < OPEN; n += ACT) if (capOf(n) > level) return n + 1; };
  for (let l = 0; l < MAX_LEVEL; l++) add(opens(l), priceOf(l) * Object.keys(PARTS).length, shardPrice(l) * Object.keys(PARTS).length);
  for (const table of [ELEMENTS, CHARMS, ULTIS]) for (const x of Object.values(table)) add(x.perde * ACT, x.altin);
  for (const u of Object.values(ULTIS)) add(u.perde * ACT, sum(RANK.altin.price), sum(RANK.kirik.price));
  for (const shelf of Object.values(SHELVES)) for (const x of Object.values(shelf.liste)) add(1, x.altin || 0);
  for (const [id, c] of Object.entries(COSTUMES)) STEPS.price.forEach((p, i) => { if (id !== FIRST || i) add(Math.max(c.perde, STEPS.perde[i]) * ACT, 0, p); });
  let oz = 0; COST.oz.forEach((need, t) => { for (const _ of EMBER_PARTS) { oz += need; let n = 501; while (shardsOf(n) < oz) n++; add(n, COST.altin[t], COST.kirik[t]); } });
  for (const w of Object.values(WAKES)) for (const _ of Object.keys(w.liste)) RANK_AT.forEach((n, t) => add(n + 1, w.altin[t], w.kirik[t]));
  return { gold, shard };
}
const earned = AGES.map((to, i) => { let x = 0; for (let n = (AGES[i - 1] || 0) + 1; n <= to; n++) x += goldAt(n); return x; });

test('altın: her çağın ilk geçişi o çağın işlerinin %60–70\'ini karşılar, bütün yol da öyle', () => {
  const { gold } = bills(); gold.forEach((need, i) => { const r = earned[i] / need; assert.ok(r >= 0.6 && r <= 0.7, `${AGES[i]}: ${(r * 100).toFixed(1)}`); });
  const all = sum(earned) / sum(gold); assert.ok(all >= 0.6 && all <= 0.7, `${all}`);
});
test('altın: bedel yolla birlikte büyür, hiçbir seviye öncekinden ucuz değildir', () => { for (let l = 1; l < MAX_LEVEL; l++) assert.ok(priceOf(l) >= priceOf(l - 1), `Sv. ${l}`); });
test('Kırık: günlük tavanla bütün işler, on beş kademeyi de yenen oyuncuda bile 34 gün kadar sürer; her çağın kendi işi vardır', () => {
  const { shard } = bills(), first = sum(Array.from({ length: tierCount() }, (_, i) => tierOf(i).odul * DUEL.first)), days = (sum(shard) - first) / DUEL.dailyLate;
  assert.ok(days >= 32 && days <= 36, `${days.toFixed(1)} gün`); assert.ok(shard.every(x => x > 0), String(shard)); assert.ok(DUEL.dailyLate > DUEL.daily);
});
test('yalnızca kazandığını harcayan oyuncu yolun hiçbir yerinde seviyesiz kalmaz; görevlerini yapan tavana yakın gezer', () => {
  for (const [n, plain, tasks] of [[51, 0.75, 0.9], [101, 0.9, 0.95], [251, 0.8, 0.9], [500, 0.8, 0.9], [751, 0.7, 0.8], [OPEN, 0.7, 0.85]]) {
    const at = more => { const { save } = journey(n, more); assert.equal(openSave(copy(save)).durum, 'tamam', String(n)); return sum(Object.values(save.demirci.seviye)) / 5 / capOf(n - 1); };
    const a = at(), b = at({ gunluk: 1 }); assert.ok(a >= plain, `${n}: ${a.toFixed(2)}`); assert.ok(b >= tasks && b >= a, `${n}, görevlerle: ${b.toFixed(2)}`);
  }
  const { save } = journey(OPEN); assert.ok(Object.values(save.kirilim.kademe).every(t => t === 3), 'son kırılım 1000\'den önce gelir'); assert.equal(save.kostum.seviye[save.kostum.secili], STEPS.max);
});
test('süre endeksi: kazandığını harcayan oyuncunun bir rakibi kesme süresi 100\'de tepe yapmaz; 500\'den 1000\'e hiç gevşemez', () => {
  const cut = kit => sum(kit.swing.map(c => c.dmg)) * (1 + kit.crit * 0.8) / sum(kit.swing.map(c => c.windup + c.active + c.recover)), bare = cut(gearOf(freshSave()));
  const at = n => growthAt(n).hp * bare / cut(gearOf(journey(n, { gunluk: 0.5 }).save)), list = [1, 101, 201, 301, 401, 501, 601, 701, 801, 901, OPEN].map(n => [n, at(n)]);
  for (let i = 1; i < list.length; i++) assert.ok(list[i][1] >= list[i - 1][1] * 0.995, `${list[i - 1]} → ${list[i]}`);
  const x = Object.fromEntries(list); assert.ok(x[501] > x[101] * 1.2, 'yüzden sonra da tırmanır'); assert.ok(x[601] > x[501] * 1.1, 'duvar'); assert.ok(x[OPEN] > x[601] * 1.15, 'duvardan sonra da artar');
  const top = n => growthAt(n).hp * bare / cut(bestKit(n)), [wall, end] = [top(600), top(OPEN)]; assert.ok(Math.abs(wall - 1.7) < 0.05 && end >= 2, `tavandaki takım: ${wall.toFixed(2)} → ${end.toFixed(2)}`);
});
test('ödenen altın kayda yazılır: fiyat değişse de sökünce verdiğin döner', () => {
  const s = Object.assign(freshSave(), { enBolum: 300, altin: 1e6 }); for (let i = 0; i < 25; i++) upgrade(s, 'namlu'); assert.equal(spentOn(s.demirci), worthOf(25)); assert.equal(s.altin, 1e6 - worthOf(25));
  s.demirci.odenen.namlu = 1234; const { durum, save } = openSave(copy(s)); assert.equal(durum, 'tamam'); const had = save.altin; assert.equal(takeApart(save), 1234); assert.equal(save.altin, had + 1234); assert.equal(spentOn(save.demirci), 0); assert.equal(takeApart(save), 0);
});
test('şema 9 kaydı o günün fiyatıyla taşınır: sökmek altın basmaz', () => {
  const s = Object.assign(freshSave(), { enBolum: 700 }); Object.assign(s.demirci.seviye, { namlu: 70, zirh: 20 }); const old = { ...copy(s), v: 9 }; delete old.demirci.odenen; delete old.gunluk.an; delete old.ayna.an;
  const { durum, save } = openSave(old); assert.equal(durum, 'yukseldi'); assert.deepEqual(save.demirci.odenen, { namlu: 1190 + 22780 + 11350, agiz: 0, kabza: 0, balcak: 0, zirh: 1190 }); assert.ok(save.demirci.odenen.namlu < worthOf(70)); assert.equal(openSave(copy(save)).durum, 'tamam');
  assert.ok(Object.keys(SHARD_STEPS).length === 5);
});
