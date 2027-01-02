/* ============================================================================
 * tests/v2.kaynak.test.mjs — Kesedeki + düğmesi: pencerede yazan sayı, o kaynağın gerçekten verdiğidir; her satırın sözü ve kapısı vardır.
 * Çalıştırma: node --test   (Küçük bir sahte sayfa kullanır; ağa çıkmaz.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { SOURCES, sourcesOf } from '../v2/js/core/sources.js';
import { freshSave } from '../v2/js/core/save.js';
import { chooseEnding, chooseHero } from '../v2/js/core/story.js';
import { ACT, goldAt } from '../v2/js/core/road.js';
import { ADS, adLeft, claimAid, claimChain, claimSpark } from '../v2/js/core/ads.js';
import { bonusGold, taskGold } from '../v2/js/core/daily.js';
import { dailyLeft, tierOpen, winDuel } from '../v2/js/core/duel.js';
import { shardsOf } from '../v2/js/core/embers.js';
import { pointsOf } from '../v2/js/core/mastery.js';
import { clearWave, openRun } from '../v2/js/core/endless.js';
import { setLang } from '../v2/js/core/i18n.js';

const at = (n, more = {}) => { const s = freshSave(1); chooseHero(s, 'alaz', ''); s.enBolum = n; return Object.assign(s, more); }, of = (s, para) => Object.fromEntries(sourcesOf(s, para).map(x => [x.id, x]));
const LEVELS = [0, 4, 30, 255, 499, 560, 700, 1000];

test('altın: perdenin, görevlerin ve ocağın yazan altını gerçekten gelendir', () => {
  for (const n of LEVELS) {
    const s = at(n), { perde, gorev, ocak } = of(s, 'altin'), again = n >= perde.yer * ACT; let sum = 0; for (let b = (perde.yer - 1) * ACT + 1; b <= perde.yer * ACT; b++) sum += goldAt(b, again);
    assert.ok(Math.abs(sum - perde.kac) <= ACT, `${n}: ${sum} ≠ ${perde.kac}`); assert.equal(gorev.kac, 3 * taskGold(s) + bonusGold(s)); const kese = s.altin; claimAid(s); assert.equal(s.altin - kese, ocak.kac, `${n}: ocak`); assert.equal(of(s, 'altin').ocak.hak, ocak.hak - 1);
    claimAid(s); assert.ok(of(s, 'altin').ocak.bitti); s.gunluk.alindi = [true, true, true]; assert.ok(of(s, 'altin').gorev.bitti);
  }
});
test('Kırık: günün payı düelloyla birlikte azalır, kıvılcım bitince söylenir', () => {
  for (const n of LEVELS) {
    const s = at(n), { kivilcim } = of(s, 'kirik'), kese = s.kirik; claimSpark(s); assert.equal(s.kirik - kese, kivilcim.kac); assert.ok(of(s, 'kirik').kivilcim.bitti);
    for (let i = 0; i < 40; i++) { const { ayna } = of(s, 'kirik'), was = s.kirik; assert.equal(ayna.kac, dailyLeft(s)); if (!ayna.yeni) break; assert.ok(tierOpen(s, s.ayna.gecti)); winDuel(s, s.ayna.gecti, 100); assert.equal(s.kirik - was, ayna.yeni, `${n}: yeni kademe`); }
  }
});
test('Çatlak Özü ve ustalık puanı: söylenen perdeden önce gelmez, o perdede söylendiği kadar gelir; yol bitince biter', () => {
  for (const [para, id, total] of [['catlak', 'catlakBoss', shardsOf], ['puan', 'puanBoss', pointsOf]]) {
    for (const n of LEVELS) { const x = of(at(n), para)[id]; if (x.bitti) { assert.equal(total(1000), total(n)); continue; } assert.equal(total((x.yer - 1) * ACT), total(n), `${para} ${n}: daha önce geliyor`); assert.equal(total(x.yer * ACT) - total(n), x.kac); }
    assert.ok(of(at(1000), para)[id].bitti);
  }
});
test('Sonsuz Çember: sıradaki dalganın özü ve sıradaki eşiğin mührü, dalga geçilince aynen kazanılır', () => {
  const s = at(1000); chooseEnding(s, 'affet'); openRun(s);
  for (let n = 1; n <= 60; n++) { const { dalga } = of(s, 'oz'), { esik } = of(s, 'kul'); assert.equal(dalga.yer, n); const won = clearWave(s, n); assert.equal(won.oz, dalga.kac, `dalga ${n}`); if (n === esik.yer) assert.equal(won.kul, esik.kac); else assert.ok(!won.kul && esik.yer > n); }
});
test('Mağaza zincirleri: yazan sıradaki adımın karşılığıdır; Reklamları Kaldır sahibine kalanın tamamı beklemeden yazılır', () => {
  const s = at(300); s.reklam.kaldir = true; assert.ok(of(s, 'altin').ocak.hazir && of(s, 'kirik').kivilcim.hazir);
  for (const n of LEVELS) for (const free of [false, true]) for (const [para, id] of [['altin', 'altinZinciri'], ['kirik', 'kirikZinciri']]) {
    const x = at(n); x.reklam.kaldir = free; let turns = 0; while (adLeft(x, id)) { const step = of(x, para)[id], was = x[para]; assert.equal(step.hazir, free); claimChain(x, id); assert.equal(x[para] - was, step.kac, `${n} ${id}`); turns++; } assert.equal(turns, free ? 1 : ADS[id].gunde); assert.ok(of(x, para)[id].bitti);
  }
});

/* ==================== PENCERE ==================== */
class Node { constructor(tag) { this.tag = tag; this.kids = []; this.dataset = {}; this.classList = { add() {}, remove() {}, toggle() {} }; } append(...x) { this.kids.push(...x); } setAttribute(k, v) { this[k] = v; } querySelectorAll() { return []; } }
const said = []; Object.assign(globalThis, { window: globalThis, document: { getElementById: () => new Node('main'), createElement: t => new Node(t), createElementNS: (_, t) => new Node(t), querySelector: () => null }, alert: t => said.push(t) });
const { createPurse } = await import('../v2/js/purse.js'), { onEarn, stock, el } = await import('../v2/js/shell/ui.js');

test('her kaynağın iki dilde kısa sözü, simgesi ve gerçek bir kapısı vardır', async () => {
  const doors = ['yol', 'gorev', 'magaza', 'ayna', 'ocak', 'cember'];
  for (const dil of ['tr', 'en']) { setLang(dil); for (const n of LEVELS) for (const spent of [false, true]) {
    const s = at(n); if (n === 1000) { chooseEnding(s, 'affet'); openRun(s); } if (spent) { claimAid(s); claimAid(s); claimSpark(s); s.gunluk.alindi = [true, true, true]; } const purse = createPurse({ getSave: () => s, go: {} });
    for (const para of Object.keys(SOURCES)) { const rows = purse.rows(para); assert.equal(rows.length, SOURCES[para].length); assert.equal(new Set(rows.map(r => r.k)).size, rows.length); for (const r of rows) { assert.ok(r.ad.length > 2 && r.ico, r.k); assert.ok(r.ne.length > 4 && r.ne.length <= 46, `${dil} ${r.k}: ${r.ne}`); assert.doesNotMatch(r.ne + r.ad + r.tag, /[{}]|undefined|NaN|purse\./, r.k); } }
  } } setLang('tr');
  const source = await (await import('node:fs/promises')).readFile(new URL('../v2/js/purse.js', import.meta.url), 'utf8'), lobby = await (await import('node:fs/promises')).readFile(new URL('../v2/js/lobby.js', import.meta.url), 'utf8'), go = lobby.match(/createPurse\(\{.*?go: \{(.*?)\} \}\)/)[1];
  for (const [, door] of source.matchAll(/ekran: '(\w+)'/g)) assert.ok(doors.includes(door) && new RegExp(`\\b${door}:`).test(go), door);
});
test('+ düğmesi kendi parasını sorar; günü çevirir, pencere açılamayan eski tarayıcıda kaynakları yine söyler', async () => {
  const s = at(700), asked = []; let turned = 0; const purse = createPurse({ getSave: () => s, turn() { turned++; }, go: {} }); onEarn(para => { asked.push(para); return purse.open(para); });
  for (const para of Object.keys(SOURCES)) { const b = stock(para, el('b', { textContent: '5' })); assert.equal(b.dataset.k, `kazan-${para}`); await b.onclick(); } assert.deepEqual(asked, Object.keys(SOURCES)); assert.equal(turned, 6); assert.equal(said.length, 6); assert.match(said[0], /Altın Kazan[^]*Bölümler: Perde 71/); onEarn(null);
});
