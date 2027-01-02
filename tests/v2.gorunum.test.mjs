/* Kozmetik kostümler: görünüm ile gücün ayrılması, sabitleme önceliği, kayıt onarımı ve Kostümler sayfasının iki rafı. */
import test from 'node:test';
import assert from 'node:assert/strict';
import './v2.turkce.mjs';
import { COSTUMES, FIRST, raiseCostume, wearCostume } from '../v2/js/core/costumes.js';
import { OUTFITS, SHELF, garbOf, isOutfit, lookName, outfitLock, ownsLook, pinLook, sealGarb, visibleLook, wearOutfit } from '../v2/js/core/outfits.js';
import { RARITIES, styleOf } from '../v2/js/core/showcase.js';
import { gearOf } from '../v2/js/core/gear.js';
import { giveGood } from '../v2/js/core/goods.js';
import { FEATS, setFeat } from '../v2/js/core/feats.js';
import { ENDINGS, chooseEnding, chooseHero } from '../v2/js/core/story.js';
import { createBattle } from '../v2/js/core/battle.js';
import { SCHEMA, freshSave, openSave, resetSave } from '../v2/js/core/save.js';
import { GARB } from '../v2/js/view/garb.js';
import { lookOf } from '../v2/js/view/heroes.js';

globalThis.document ??= { getElementById: () => null, createElement: () => ({}) }; const { refugeOf } = await import('../v2/js/refuge.js');
const copy = x => JSON.parse(JSON.stringify(x));
/* Gece Kuşağı'nı, Dev Avcısı başarımını ve Kül Göçebesi setini almış oyuncu */
function rich(bolum = 120) { const s = freshSave(1); chooseHero(s, 'sera', 'Deniz'); s.enBolum = bolum; s.kirik = 9999; raiseCostume(s, 'gece'); setFeat(s, 'dev10', true); giveGood(s, 'set-kul'); return openSave(copy(s)).save; }

test('kozmetik listesi: üç Mağaza seti, üç başarım ve dört final zırhı; her birinin çizimi, adı ve rengi vardır', () => {
  assert.equal(SHELF.length, 6); assert.equal(Object.keys(OUTFITS).length, 10); assert.deepEqual(SHELF.filter(id => OUTFITS[id].magaza).length, 3);
  for (const [id, x] of Object.entries(OUTFITS)) {
    assert.ok(Object.hasOwn(GARB, id), `${id}: çizimi yok`); assert.ok(GARB[id].prestij, `${id}: Demirci'nin metali rengini bozar`); assert.ok(x.ad && RARITIES[x.nadir], id); assert.ok(!Object.hasOwn(COSTUMES, id), id); assert.equal([x.magaza, x.basarim, x.final].filter(Boolean).length, 1, id);
    if (x.basarim) assert.ok(FEATS[x.basarim], id); for (const who of ['alaz', 'sera']) assert.equal(lookOf(who, id).robe, id);
  }
  const s = freshSave(1); for (const id of Object.keys(OUTFITS)) { assert.ok(outfitLock(s, id), id); assert.equal(wearOutfit(s, id), false); assert.equal(pinLook(s, id), false); } assert.equal(isOutfit('constructor'), false); assert.equal(ownsLook(s, 'gece'), false); assert.equal(ownsLook(s, FIRST), true);
});
test('güç ve görünüm aynı anda giyilir: kozmetik üstteyken güç kostümünün hamlesi sürer, hiçbir savaş sayısı değişmez', () => {
  const s = rich(); wearCostume(s, 'gece'); const { style: _, ...bare } = gearOf(s), was = s.altin;
  for (const id of ['devAvcisi', 'kulGocebesi']) { assert.ok(wearOutfit(s, id)); assert.equal(s.kostum.secili, 'gece'); assert.equal(s.kostum.gorunum.giyili, id); const { style, ...worn } = gearOf(s); assert.equal(style.giysi, id); assert.equal(worn.costume.id, 'gece'); assert.deepEqual(worn, bare, `${id}: savaş sayısı değişti`); }
  const hero = createBattle({ kit: gearOf(s) }).hero; assert.equal(hero.kit.costume.id, 'gece'); assert.equal(hero.kit.style.giysi, 'kulGocebesi'); assert.equal(s.altin, was); assert.equal(refugeOf(s, 'sicak').giysi, 'kulGocebesi'); assert.equal(refugeOf(s, 'sicak').tarz, 'gece');
});
test('görünüm önceliği: sabitlenen → en son giyilen; sabit görünüş hangi kostüm giyilirse giyilsin değişmez', () => {
  const s = rich(); assert.equal(visibleLook(s), FIRST); assert.equal(garbOf(s), ''); assert.ok(!('giysi' in styleOf(s)));
  wearOutfit(s, 'devAvcisi'); assert.equal(visibleLook(s), 'devAvcisi'); wearCostume(s, 'gece'); assert.equal(visibleLook(s), 'gece', 'son giyilen güç kostümü görünür'); assert.equal(s.kostum.gorunum.giyili, 'devAvcisi', 'kozmetik yuvasında kalır'); wearOutfit(s, 'devAvcisi'); assert.equal(visibleLook(s), 'devAvcisi');
  assert.ok(pinLook(s, 'devAvcisi')); wearCostume(s, FIRST); assert.equal(visibleLook(s), 'devAvcisi'); wearOutfit(s, 'kulGocebesi'); assert.equal(visibleLook(s), 'devAvcisi', 'sabit görünüş yeni kozmetiğe de direnir'); assert.equal(s.kostum.gorunum.giyili, 'kulGocebesi');
  assert.ok(pinLook(s, 'devAvcisi')); assert.equal(s.kostum.gorunum.sabit, '', 'ikinci dokunuş çözer'); assert.equal(visibleLook(s), 'kulGocebesi');
  assert.ok(pinLook(s, 'gece')); wearCostume(s, FIRST); assert.equal(visibleLook(s), 'gece', 'sahip olduğun güç kostümü de görünüş olur'); assert.equal(garbOf(s), 'gece'); assert.equal(gearOf(s).costume.id, FIRST); wearCostume(s, 'gece'); assert.equal(garbOf(s), '', 'kendi görünüşündeyken giysi yazılmaz');
  pinLook(s, 'kulGocebesi'); wearOutfit(s, ''); assert.deepEqual(s.kostum.gorunum, { giyili: '', onde: false, sabit: '' }, 'çıkarılan kozmetiğin sabitliği de kalkar'); assert.equal(wearOutfit(s, ''), false); assert.equal(visibleLook(s), 'gece'); assert.equal(lookName('gece'), COSTUMES.gece.ad);
});
test('kayıt: görünüş yuvası yeniden açılışta aynıdır; senin olmayan, bozuk ve eski kayıt onarılır; eski Son Mühür zırhı sabit gelir', () => {
  const s = rich(); wearOutfit(s, 'kulGocebesi'); pinLook(s, 'devAvcisi'); wearOutfit(s, 'kulGocebesi'); wearCostume(s, 'gece'); const again = openSave(copy(s)); assert.equal(again.durum, 'tamam'); assert.deepEqual(again.save, s);
  for (const bad of [null, 7, 'x', [], {}, { giyili: 'constructor', onde: 1, sabit: {} }, { giyili: 'ayDuellocusu', onde: true, sabit: 'sur' }, { giyili: 'kizil', onde: true, sabit: 'altinCatlak' }]) { const raw = copy(s); raw.kostum.gorunum = bad; const o = openSave(raw); assert.equal(o.durum, 'onarildi'); assert.deepEqual(o.save.kostum.gorunum, { giyili: '', onde: false, sabit: '' }, JSON.stringify(bad)); assert.equal(openSave(copy(o.save)).durum, 'tamam'); }
  for (const [son, { odul }] of Object.entries(ENDINGS)) { const old = rich(1000); chooseEnding(old, son); const raw = copy(openSave(copy(old)).save); raw.v = 13; delete raw.kostum.gorunum; delete raw.magaza; raw.vitrin.giysi = true; const { durum, save } = openSave(raw); assert.equal(durum, 'yukseldi'); assert.equal(save.v, SCHEMA); assert.ok(!('giysi' in save.vitrin)); assert.equal(sealGarb(save), odul.giysi[0]); wearCostume(save, FIRST); assert.equal(visibleLook(save), odul.giysi[0], 'eskiden kostüm değişse de zırh üstte kalırdı'); delete raw.vitrin.giysi; assert.equal(garbOf(openSave(raw).save), ''); }
  const reset = resetSave(s, 5); assert.equal(visibleLook(reset), FIRST); assert.equal(outfitLock(reset, 'kulGocebesi'), '', 'satın alınan set sıfırlanınca da senindir'); assert.equal(outfitLock(reset, 'devAvcisi'), 'basarim');
});
