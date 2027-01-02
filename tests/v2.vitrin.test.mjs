/* ============================================================================
 * tests/v2.vitrin.test.mjs — Vitrin: görünüşün sayıya dokunmaması, tavanlı bonus, bedel ve eşikler, premium, Kurucu, renklerin okunurluğu, kayıt.
 * Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PERKS, PERK_TOP, PREMIUM, RARITIES, SHELVES, buyPiece, cleanShowcase, freshShowcase, isPiece, onShelf, perksOf, pieceLock, roadGold, styleOf, titleOf, wearPiece } from '../v2/js/core/showcase.js';
import { CREST, EMBLEM, FOE, RARITY, SHEEN, SPARK, STORE_SPARK, TRACE, traceOf } from '../v2/js/view/styles.js';
import { GOODS, giveGood } from '../v2/js/core/goods.js';
import { heal, guardUp } from '../v2/js/core/combat.js';
import { HERO } from '../v2/js/core/tuning.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { gearOf } from '../v2/js/core/gear.js';
import { ENDINGS, advanceStory } from '../v2/js/core/story.js';
import { FEATS, FEAT_IDS } from '../v2/js/core/feats.js';
import { TIERS } from '../v2/js/core/duel.js';
import { ACT, ACTS, OPEN, actPlan } from '../v2/js/core/road.js';
import { SCHEMA, freshSave, openSave, resetSave } from '../v2/js/core/save.js';

const KINDS = Object.keys(SHELVES), copy = x => JSON.parse(JSON.stringify(x)), all = KINDS.flatMap(k => Object.entries(SHELVES[k].liste).map(([id, x]) => [k, id, x]));
const read = p => readFileSync(new URL(`../v2/js/${p}`, import.meta.url), 'utf8');
/* Her şeyi açık kayıt */
const full = () => { const s = Object.assign(freshSave(), { enBolum: OPEN, altin: 99999, kurucu: true }); s.ayna.gecti = TIERS.length; s.gunluk.toplam = 99; s.hikaye.finalSecimi = 'affet'; s.sicil.acik = [...FEAT_IDS]; for (const g of GOODS) giveGood(s, g.id); return s; };
const wearAll = (s, set) => { for (const k of KINDS) { buyPiece(s, k, set[k]); assert.ok(wearPiece(s, k, set[k]), `${k}/${set[k]}`); } return s; };

/* ==================== GÖRÜNÜŞ SAYIYA DOKUNMAZ ==================== */
/* Aynı tohum, aynı basışlar: savaşın bütün hâli tek metinde. */
function fightAs(style) {
  const kit = { ...gearOf(full()), style }, w = createBattle({ kit, plan: actPlan(3), seed: 42 }), log = [];
  const input = { move: () => ({ x: Math.cos(w.time * 1.7), y: Math.sin(w.time * 1.1) }), held: a => a === 'vur', consume: a => (a === 'don' ? w.time % 3 < 0.02 : a === 'atil' && w.time % 2 < 0.02) };
  for (let i = 0; i < 60 * 40 && !isOver(w); i++) { step(w, input); for (const e of w.events) log.push(e.type, e.dmg || 0); w.events.length = 0; }
  return JSON.stringify([log, w.hero.hp, w.hero.x, w.hero.y, w.time, w.enemies.map(e => [e.hp, e.x, e.y])]);
}
test('görünüş savaşın hiçbir sayısını değiştirmez: aynı tohum, aynı savaş', () => {
  const plain = fightAs(undefined); assert.ok(plain.length > 2000);
  for (const kind of KINDS) for (const id of Object.keys(SHELVES[kind].liste)) assert.equal(fightAs({ ...styleOf(freshSave()), [kind]: id }), plain, `${kind}/${id}`);
});
test('çekirdekte görünüşü okuyan hiçbir kural yoktur; takım da görünüş dışında aynı kalır', () => {
  for (const f of readdirSync(new URL('../v2/js/core/', import.meta.url))) if (!['showcase.js', 'save.js', 'gear.js', 'goods.js', 'profile.js', 'sources.js'].includes(f)) /* goods, profile: Mağaza ve profil kartı • sources: kesedeki + listesi altın payını yazar */ assert.doesNotMatch(read(`core/${f}`), /\.style\b|vitrin|showcase/i, f);
  /* Bonussuz iki parça arasında geçiş takımda yalnızca style'ı değiştirir */
  const a = full(), b = wearAll(full(), { iz: 'kor', parilti: 'sade', amblem: 'kilic', unvan: 'cirak' }); b.vitrin.secili.iz = 'gumus'; const { style: x, ...one } = gearOf(a), { style: y, ...two } = gearOf(b); assert.deepEqual(one, two); assert.deepEqual(x, y); assert.deepEqual(Object.keys(y), ['iz', 'parilti', 'amblem', 'unvan']);
});

/* ==================== BONUS VE TAVAN ==================== */
test('bonus: her ücretli parça küçük bir şey verir, baştan senin olan hiçbir şey vermez; premium ötekilerin hepsinden güçlüdür', () => {
  assert.equal(RARITIES.length, 5); assert.equal(RARITY.length, 5); assert.equal(PREMIUM, 4); const sum = b => Object.values(b).reduce((x, y) => x + y, 0), free = KINDS.map(k => Object.keys(SHELVES[k].liste)[0]);
  for (const [k, id, x] of all) { assert.ok(Number.isInteger(x.nadir) && x.nadir >= 0 && x.nadir <= PREMIUM, id); for (const p of Object.keys(x.bonus)) assert.ok(PERKS.includes(p), `${id}: ${p}`); if (free.includes(id)) assert.equal(sum(x.bonus), 0, id); assert.equal(x.nadir === PREMIUM, !!x.magaza, `${id}: premium yalnızca Mağaza'dan gelir`); }
  for (const k of KINDS) { const normal = all.filter(([a, , x]) => a === k && x.nadir < PREMIUM).map(([, , x]) => sum(x.bonus)), paid = all.filter(([a, , x]) => a === k && x.magaza && x.magaza !== 'kurucu47'); assert.equal(paid.length, 3, `${k}: üç premium ürün`); for (const [, id, x] of paid) assert.ok(sum(x.bonus) > Math.max(...normal), `${id} normal üründen güçlü değil`); }
  const range = { altin: 4, kritik: 2, ulti: 3, hasar: 3, can: 3 }; for (const [, id, x] of all) if (x.nadir < PREMIUM) for (const p of PERKS) assert.ok((x.bonus[p] || 0) <= range[p], `${id}: ${p}`);
});
test('tavan: dört rafın hiçbir birleşimi tavanı aşmaz; takıma ve altına yalnızca kesilmiş pay işlenir', () => {
  const lists = KINDS.map(k => Object.keys(SHELVES[k].liste)), s = full(), base = gearOf(wearAll(full(), Object.fromEntries(KINDS.map((k, i) => [k, lists[i][0]])))); const met = new Set(); let n = 0;
  for (const a of lists[0]) for (const b of lists[1]) for (const c of lists[2]) for (const d of lists[3]) { s.vitrin.secili = { iz: a, parilti: b, amblem: c, unvan: d }; const { ham, etki } = perksOf(s); for (const p of PERKS) { assert.equal(etki[p], Math.min(ham[p], PERK_TOP[p])); if (ham[p] > PERK_TOP[p]) met.add(p); } n++; }
  assert.ok(n > 1000); assert.ok(met.size, 'tavan en az bir bonusta gerçekten keser');
  for (const set of [{ iz: 'koryagmuru', parilti: 'supernova', amblem: 'anka', unvan: 'efsane' }, { iz: 'kintsugi', parilti: 'ejder', amblem: 'tac', unvan: 'efendi' }, { iz: 'hiclik', parilti: 'gokkirigi', amblem: 'goz', unvan: 'varis' }]) {
    const { etki } = perksOf(wearAll(s, set)), kit = gearOf(s), near = (x, y, m) => assert.ok(Math.abs(x - y) < 1e-9, m);
    near(kit.hp, base.hp * (1 + etki.can / 100), 'can'); near(kit.crit, base.crit + etki.kritik / 100, 'kritik'); near(kit.base.dmg, base.base.dmg * (1 + etki.hasar / 100), 'temel'); near(kit.spin.dmg, base.spin.dmg * (1 + etki.hasar / 100), 'DÖN'); kit.swing.forEach((c, i) => { near(c.dmg, base.swing[i].dmg * (1 + etki.hasar / 100), 'savuruş'); assert.equal(c.reach, base.swing[i].reach); assert.equal(c.windup, base.swing[i].windup); });
    for (const k of ['speed', 'dash', 'poise', 'charms', 'runes']) assert.deepEqual(kit[k], base[k], `${k} bonustan etkilenmez`);
    const g = actPlan(3, 999, 21, etki.altin).rooms.map(r => r.coins.flat().reduce((x, y) => x + y, 0)); for (let i = 0; i < 10; i++) assert.equal(g[i], roadGold(s, 21 + i), 'yerde düşen altın ödenenle aynıdır');
  }
});
test('merkezi tavanlar premium ile de durur: oda içi iyileşme %25, anlık kalkan %20, koşu 240', () => {
  const s = wearAll(full(), { iz: 'koryagmuru', parilti: 'ejder', amblem: 'anka', unvan: 'varis' }), w = createBattle({ kit: gearOf(s), plan: actPlan(3), seed: 7 }), h = w.hero; h.hp = 1; for (let i = 0; i < 20; i++) heal(w, 1); assert.ok(h.hp <= 1 + h.kit.hp * 0.25 + 1e-6, `${h.hp} / ${h.kit.hp}`);
  for (let i = 0; i < 20; i++) guardUp(w, 1); assert.ok(h.shield > 0 && h.shield <= h.kit.hp * 0.2 + 1e-6, `${h.shield}`); assert.equal(HERO.speed, 240);
  let top = 0, x = h.x, y = h.y; for (let i = 0; i < 90; i++) { step(w, { move: () => ({ x: 1, y: 0 }), held: () => false, consume: () => false }); top = Math.max(top, Math.hypot(h.x - x, h.y - y)); x = h.x; y = h.y; } assert.ok(top * 60 <= 240 + 1e-6, `${top * 60}`);
});
test('antrenman herkese eşittir: premium takılıyken kendi takımın aynı kalır', () => { const body = read('lobby.js').match(/function plainKit\(\) \{.*\}/)[0]; assert.doesNotMatch(body, /gearOf|perk/); assert.match(body, /stance\(\)/); });
test('premium: Mağaza\'dan alınmadıkça takılamaz, altınla veya ilerlemeyle açılmaz; sıfırlama satın alınanı silmez', () => {
  const s = full(); s.magaza = []; for (const [k, id, x] of all) if (x.magaza) { assert.equal(pieceLock(s, k, id), 'magaza', id); assert.equal(buyPiece(s, k, id), false); assert.equal(wearPiece(s, k, id), false); }
  giveGood(s, 'iz-hiclik'); assert.ok(wearPiece(s, 'iz', 'hiclik')); const back = openSave(copy(s)).save; assert.deepEqual(back.magaza, ['iz-hiclik']); assert.equal(back.vitrin.secili.iz, 'hiclik'); assert.equal(openSave({ ...copy(s), magaza: [] }).save.vitrin.secili.iz, 'gumus');
  for (const bad of [null, 'iz-hiclik', { 0: 'iz-hiclik' }, ['yok', 7, null, '__proto__']]) assert.deepEqual(openSave({ ...copy(s), magaza: bad }).save.magaza, [], JSON.stringify(bad)); assert.deepEqual(resetSave(s).magaza, ['iz-hiclik']);
  { const has = x => onShelf(x, 'iz').some(([id]) => id === 'hiclik' || id === 'kanliay'), early = Object.assign(freshSave(), { enBolum: 120 }), half = Object.assign(freshSave(), { enBolum: 620 }); advanceStory(half); assert.deepEqual([has(early), has(half)], [false, true], 'adı ikinci yarıyı söyleyen iz 500\'den önce rafta yoktur'); giveGood(early, 'iz-hiclik'); assert.ok(has(early), 'alınan parça her zaman raftadır'); }
  assert.ok(!onShelf(s, 'iz').some(([id]) => id === 'tutulma')); giveGood(s, 'kurucu47'); assert.ok(onShelf(s, 'iz').some(([id]) => id === 'tutulma')); assert.ok(wearPiece(s, 'iz', 'tutulma')); assert.ok(wearPiece(s, 'unvan', 'tanik47')); assert.equal(s.kurucu, true);
});

/* ==================== AÇILIŞ ==================== */
test('dört raf; her rafın yalnızca ilki baştan senindir, her parçanın tek koşulu vardır ve koşullar 100 bölümde tutar', () => {
  assert.deepEqual(KINDS, ['iz', 'parilti', 'amblem', 'unvan']); const s = freshSave();
  for (const k of KINDS) Object.keys(SHELVES[k].liste).forEach((id, i) => assert.equal(!pieceLock(s, k, id), i === 0, `${k}/${id}`));
  for (const [k, id, x] of all) { const need = ['altin', 'perde', 'ayna', 'gorev', 'kurucu', 'final', 'basarim', 'magaza'].filter(c => x[c]); assert.equal(need.length, id === Object.keys(SHELVES[k].liste)[0] ? 0 : 1, id); assert.ok(!(x.perde > ACTS) && !(x.ayna > TIERS.length) && (!x.basarim || Object.hasOwn(FEATS, x.basarim)), id); assert.ok(!['', undefined].includes(x.ad)); }
  const f = full(); for (const [k, id, x] of all) { if (x.altin) assert.ok(buyPiece(f, k, id), id); f.hikaye.finalSecimi = x.final || 'affet'; assert.ok(wearPiece(f, k, id), id); }
});
test('final unvanı: seçimden önce rafta görünmez, seçince yalnızca seçilen yolunki takılır; seçimsiz kayıtta takılı kalamaz', () => {
  const ends = Object.entries(ENDINGS), s = Object.assign(freshSave(), { enBolum: OPEN }), shown = () => onShelf(s, 'unvan').map(([id]) => id); for (const [, x] of ends) assert.ok(!shown().includes(x.odul.unvan[0]));
  for (const [id, { odul: { unvan: [title, ad] } }] of ends) { s.hikaye.finalSecimi = id; assert.equal(shown().length, Object.values(SHELVES.unvan.liste).filter(x => x.magaza !== 'kurucu47' && (!x.basarim || !(FEATS[x.basarim].gizli || FEATS[x.basarim].kitap))).length, 'gizli veya aşaması gelmemiş başarımın unvanı adını söylemez'); for (const [o, x] of ends) assert.equal(pieceLock(s, 'unvan', x.odul.unvan[0]), o === id ? '' : 'final'); assert.equal(buyPiece(s, 'unvan', title), false); assert.ok(wearPiece(s, 'unvan', title)); assert.equal(titleOf(s), ad); }
  const raw = copy(s); assert.equal(titleOf(openSave(raw).save), ends.at(-1)[1].odul.unvan[1]); raw.hikaye.finalSecimi = null; assert.equal(openSave(raw).save.vitrin.secili.unvan, 'cirak');
});
test('altınla alınan: yetmezse alınmaz, bir kez ödenir; koşullu parça satın alınamaz', () => {
  const s = Object.assign(freshSave(), { altin: 249 }); assert.equal(pieceLock(s, 'iz', 'kor'), 'altin'); assert.equal(buyPiece(s, 'iz', 'kor'), false); assert.equal(s.altin, 249);
  s.altin = 600; assert.equal(pieceLock(s, 'iz', 'kor'), 'al'); assert.equal(wearPiece(s, 'iz', 'kor'), false); assert.ok(buyPiece(s, 'iz', 'kor')); assert.equal(s.altin, 350); assert.equal(buyPiece(s, 'iz', 'kor'), false); assert.equal(s.altin, 350); assert.ok(wearPiece(s, 'iz', 'kor')); assert.equal(styleOf(s).iz, 'kor');
  s.altin = 99999; for (const [k, id, x] of all) if (!x.altin) assert.equal(buyPiece(s, k, id), false, id); assert.equal(s.kirik, 0);
  for (const [k, id] of [['iz', 'yok'], ['yok', 'kor'], ['iz', '__proto__'], ['iz', null], ['toString', 'kor']]) { assert.equal(isPiece(k, id), false); assert.equal(buyPiece(s, k, id), false); assert.equal(wearPiece(s, k, id), false); }
});
test('perde, Ayna ve görev eşikleri tam yerinde açılır', () => {
  for (const [k, id, x] of all) {
    const s = freshSave(), set = n => { if (x.perde) s.enBolum = n * ACT; else if (x.ayna) s.ayna.gecti = n; else s.gunluk.toplam = n; }, need = x.perde || x.ayna || x.gorev; if (!need) continue;
    set(need - 1); assert.ok(pieceLock(s, k, id), id); set(need); assert.equal(pieceLock(s, k, id), '', id);
  }
});
test('Kurucu unvanı yalnızca kayıttaki bayrakla gelir; altın, yol ve Ayna onu açmaz', () => {
  const s = full(); s.kurucu = false; assert.equal(pieceLock(s, 'unvan', 'kurucu'), 'kurucu'); assert.equal(wearPiece(s, 'unvan', 'kurucu'), false); s.kurucu = true; assert.ok(wearPiece(s, 'unvan', 'kurucu')); assert.equal(titleOf(s), 'Kurucu');
  assert.equal(openSave({ ...copy(s), kurucu: false }).save.vitrin.secili.unvan, 'cirak'); assert.equal(titleOf(openSave(copy(s)).save), 'Kurucu');
  assert.match(read('shell/home-screen.js'), /v\.founder && founder\(\)/); assert.match(read('lobby.js'), /founder: s\.kurucu/);
});

/* ==================== ÇİZİM ==================== */
test('her parçanın çizimi vardır; izler uyarı kırmızısına ve Ayna\'nın moruna benzemez', () => {
  assert.deepEqual(Object.keys(TRACE), Object.keys(SHELVES.iz.liste)); assert.deepEqual(Object.keys(SPARK), Object.keys(SHELVES.parilti.liste)); assert.deepEqual(Object.keys(EMBLEM), Object.keys(SHELVES.amblem.liste)); assert.deepEqual(Object.keys(SHEEN), Object.keys(TRACE)); assert.deepEqual(Object.keys(CREST), Object.keys(EMBLEM));
  for (const [k, id, x] of all) { const power = k === 'iz' ? SHEEN[id]?.[2] : k === 'parilti' ? SPARK[id]?.[3] : k === 'amblem' ? CREST[id]?.[1] : x.nadir; assert.ok((power || 0) === 4 === (x.nadir === PREMIUM), `${id}: en gösterişli kademe yalnızca premiumundur`); } for (const id of Object.keys(STORE_SPARK)) assert.ok(!SPARK[id], id);
  const far = (a, b) => Math.hypot(...a.split(',').map((n, i) => n - b.split(',')[i]));
  for (const [id, list] of Object.entries(TRACE)) { assert.equal(list.length, 3); for (const c of list) { assert.ok(far(c, '255,75,58') > 80, `${id} uyarıya benziyor`); assert.ok(far(c, FOE) > 45, `${id} Ayna'ya benziyor`); } }
  assert.equal(traceOf({}), TRACE.gumus); assert.equal(traceOf({ style: { iz: 'yok' } }), TRACE.gumus);
});

/* ==================== KAYIT ==================== */
test('kayıt: eski şema varsayılanla açılır, geçerli Vitrin aynen döner, bozuk olan yalnızca kendisi onarılır', () => {
  const s = full(); buyPiece(s, 'iz', 'zumrut'); wearPiece(s, 'iz', 'zumrut'); wearPiece(s, 'amblem', 'kirik'); wearPiece(s, 'unvan', 'gunler'); assert.deepEqual(openSave(copy(s)).save.vitrin, s.vitrin);
  const old = copy(s); old.v = SCHEMA - 1; delete old.vitrin; const up = openSave(old).save; assert.deepEqual(up.vitrin, freshShowcase()); assert.equal(up.altin, s.altin); assert.equal(up.kurucu, true);
  for (const bad of [null, 5, 'x', [], { secili: 3, acik: 'kor' }, { secili: { iz: 'kor', parilti: {}, unvan: ['x'] }, acik: { iz: ['yok', 'firtina', '__proto__', 7] } }]) { const { save } = openSave({ ...copy(s), vitrin: bad }); assert.deepEqual(save.vitrin, freshShowcase(), JSON.stringify(bad)); assert.equal(save.altin, s.altin); }
  const poor = copy(s); poor.enBolum = 0; poor.ayna = { gecti: 0, gun: 0, bugun: [] }; poor.gunluk.toplam = 0; const back = openSave(poor).save.vitrin.secili; assert.equal(back.iz, 'zumrut'); assert.equal(back.amblem, 'kilic'); assert.equal(back.unvan, 'cirak');
  const t = { enBolum: 0, ayna: { gecti: 0 }, gunluk: { toplam: 0 }, altin: 0 }; cleanShowcase(t, { acik: { iz: ['zumrut', 'zumrut', 'kor'] } }); assert.deepEqual(t.vitrin.acik.iz, ['kor', 'zumrut']);
});
test('ilerlemeyi sıfırlamak Vitrin\'i de başa döndürür, Kurucu bayrağı kalır', () => { const s = full(); buyPiece(s, 'iz', 'kor'); const r = resetSave(s); assert.deepEqual(r.vitrin, freshShowcase()); assert.equal(r.kurucu, true); assert.equal(pieceLock(r, 'unvan', 'kurucu'), ''); });
