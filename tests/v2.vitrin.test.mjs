/* ============================================================================
 * tests/v2.vitrin.test.mjs — Vitrin: sıfır stat kuralı, bedel ve eşikler, Kurucu, renklerin okunurluğu, kayıt.
 * Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { SHELVES, buyPiece, cleanShowcase, freshShowcase, isPiece, onShelf, pieceLock, styleOf, titleOf, wearPiece } from '../v2/js/core/showcase.js';
import { EMBLEM, FOE, SPARK, TRACE, traceOf } from '../v2/js/view/styles.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { gearOf } from '../v2/js/core/gear.js';
import { ENDINGS } from '../v2/js/core/story.js';
import { FEATS, FEAT_IDS } from '../v2/js/core/feats.js';
import { TIERS } from '../v2/js/core/duel.js';
import { ACT, ACTS, OPEN, actPlan } from '../v2/js/core/road.js';
import { SCHEMA, freshSave, openSave, resetSave } from '../v2/js/core/save.js';

const KINDS = Object.keys(SHELVES), copy = x => JSON.parse(JSON.stringify(x)), all = KINDS.flatMap(k => Object.entries(SHELVES[k].liste).map(([id, x]) => [k, id, x]));
const read = p => readFileSync(new URL(`../v2/js/${p}`, import.meta.url), 'utf8');
/* Her şeyi açık kayıt */
const full = () => { const s = Object.assign(freshSave(), { enBolum: OPEN, altin: 99999, kurucu: true }); s.ayna.gecti = TIERS.length; s.gunluk.toplam = 99; s.hikaye.finalSecimi = 'affet'; s.sicil.acik = [...FEAT_IDS]; return s; };

/* ==================== SIFIR STAT ==================== */
/* Aynı tohum, aynı basışlar: savaşın bütün hâli tek metinde. */
function fightAs(style) {
  const kit = { ...gearOf(full()), style }, w = createBattle({ kit, plan: actPlan(3), seed: 42 }), log = [];
  const input = { move: () => ({ x: Math.cos(w.time * 1.7), y: Math.sin(w.time * 1.1) }), held: a => a === 'vur', consume: a => (a === 'don' ? w.time % 3 < 0.02 : a === 'atil' && w.time % 2 < 0.02) };
  for (let i = 0; i < 60 * 40 && !isOver(w); i++) { step(w, input); for (const e of w.events) log.push(e.type, e.dmg || 0); w.events.length = 0; }
  return JSON.stringify([log, w.hero.hp, w.hero.x, w.hero.y, w.time, w.enemies.map(e => [e.hp, e.x, e.y])]);
}
test('görünüş savaşın hiçbir sayısını değiştirmez: aynı tohum, aynı savaş', () => {
  const plain = fightAs(undefined); assert.ok(plain.length > 2000);
  for (const kind of ['iz', 'parilti', 'amblem']) for (const id of Object.keys(SHELVES[kind].liste)) assert.equal(fightAs({ ...styleOf(freshSave()), [kind]: id }), plain, `${kind}/${id}`);
});
test('çekirdekte görünüşü okuyan hiçbir kural yoktur; takım da görünüş dışında aynı kalır', () => {
  for (const f of readdirSync(new URL('../v2/js/core/', import.meta.url))) if (!['showcase.js', 'save.js', 'gear.js', 'goods.js', 'profile.js'].includes(f)) /* goods, profile: Mağaza ve profil kartı, savaşa bağlanmaz */ assert.doesNotMatch(read(`core/${f}`), /\.style\b|vitrin|showcase/i, f);
  const a = full(), b = full(); for (const [k, id] of all) { buyPiece(b, k, id); wearPiece(b, k, id); }
  const { style: x, ...one } = gearOf(a), { style: y, ...two } = gearOf(b); assert.deepEqual(one, two); assert.notDeepEqual(x, y); assert.deepEqual(Object.keys(y), ['iz', 'parilti', 'amblem']);
});

/* ==================== AÇILIŞ ==================== */
test('dört raf; her rafın yalnızca ilki baştan senindir, her parçanın tek koşulu vardır ve koşullar 100 bölümde tutar', () => {
  assert.deepEqual(KINDS, ['iz', 'parilti', 'amblem', 'unvan']); const s = freshSave();
  for (const k of KINDS) Object.keys(SHELVES[k].liste).forEach((id, i) => assert.equal(!pieceLock(s, k, id), i === 0, `${k}/${id}`));
  for (const [k, id, x] of all) { const need = ['altin', 'perde', 'ayna', 'gorev', 'kurucu', 'final', 'basarim'].filter(c => x[c]); assert.equal(need.length, id === Object.keys(SHELVES[k].liste)[0] ? 0 : 1, id); assert.ok(!(x.perde > ACTS) && !(x.ayna > TIERS.length) && (!x.basarim || Object.hasOwn(FEATS, x.basarim)), id); assert.ok(!['', undefined].includes(x.ad)); }
  const f = full(); for (const [k, id, x] of all) { if (x.altin) assert.ok(buyPiece(f, k, id), id); f.hikaye.finalSecimi = x.final || 'affet'; assert.ok(wearPiece(f, k, id), id); }
});
test('final unvanı: seçimden önce rafta görünmez, seçince yalnızca seçilen yolunki takılır; seçimsiz kayıtta takılı kalamaz', () => {
  const ends = Object.entries(ENDINGS), s = Object.assign(freshSave(), { enBolum: OPEN }), shown = () => onShelf(s, 'unvan').map(([id]) => id); for (const [, x] of ends) assert.ok(!shown().includes(x.odul.unvan[0]));
  for (const [id, { odul: { unvan: [title, ad] } }] of ends) { s.hikaye.finalSecimi = id; assert.equal(shown().length, Object.values(SHELVES.unvan.liste).filter(x => !x.basarim || !(FEATS[x.basarim].gizli || FEATS[x.basarim].kitap)).length, 'gizli veya aşaması gelmemiş başarımın unvanı adını söylemez'); for (const [o, x] of ends) assert.equal(pieceLock(s, 'unvan', x.odul.unvan[0]), o === id ? '' : 'final'); assert.equal(buyPiece(s, 'unvan', title), false); assert.ok(wearPiece(s, 'unvan', title)); assert.equal(titleOf(s), ad); }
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
  assert.deepEqual(Object.keys(TRACE), Object.keys(SHELVES.iz.liste)); assert.deepEqual(Object.keys(SPARK), Object.keys(SHELVES.parilti.liste)); assert.deepEqual(Object.keys(EMBLEM), Object.keys(SHELVES.amblem.liste));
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
