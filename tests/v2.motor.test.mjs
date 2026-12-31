/* ============================================================================
 * tests/v2.motor.test.mjs — Motor Odası (v2/js/atlas) koddan ayrılamaz: her işlev, düğme, bağ ve hesap gerçek motorla karşılaştırılır.
 * Çalıştırma: node --test   (Tarayıcı açmaz; ekranın kendisi tarayıcıda denenir.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { FILES, blank, rawOf, readGraph, textOf, writeCalls } from './v2.source.mjs';
import { createRandom } from '../v2/js/core/geometry.js';
import { CHARMS } from '../v2/js/core/charms.js';
import { COSTUMES } from '../v2/js/core/costumes.js';
import { EMBERS } from '../v2/js/core/embers.js';
import { PARTS, kitOf } from '../v2/js/core/forge.js';
import { MASTERY } from '../v2/js/core/mastery.js';
import { OPEN } from '../v2/js/core/road.js';
import { ELEMENTS } from '../v2/js/core/runes.js';
import { freshSave } from '../v2/js/core/save.js';
import { SCREENS, chainOf } from '../v2/js/atlas/buttons.js';
import { CALLS } from '../v2/js/atlas/calls.js';
import { AXES, affordKit, axisAt, balance, bestKit, foeAt, raceResult } from '../v2/js/atlas/difficulty.js';
import { BOOK, LAYERS, fileOf, layerOf, nameOf } from '../v2/js/atlas/functions.js';
import { GROUPS, MACHINES, outcome, turn } from '../v2/js/atlas/machines.js';
import { EVENTS, LINKS, NODES, STEPS, echoOf, linksOf, spread } from '../v2/js/atlas/systems.js';
import { BUFFER_MS } from '../v2/js/shell/input.js';

const read = f => readFileSync(new URL(`../v2/${f}`, import.meta.url), 'utf8');
const graph = readGraph(), by = Object.fromEntries(graph.map(f => [f.id, f]));
const saves = {
  yeni: freshSave(),
  orta: Object.assign(freshSave(), { enBolum: 33, altin: 500, kosu: { bolum: 34, can: 0.6 } }),
  son: (() => { const s = Object.assign(freshSave(), { enBolum: OPEN, altin: 9999 }); for (const k in PARTS) s.demirci.seviye[k] = 20; for (const k in MASTERY) s.ustalik.puan[k] = k === 'don' ? 0 : 5; return s; })()
};

test('işlev ağı kaynak koddan üretilmiştir (yenilemek için: node tests/v2.source.mjs > v2/js/atlas/calls.js)', () => {
  assert.equal(read('js/atlas/calls.js'), writeCalls(graph));
  assert.deepEqual(Object.values(CALLS).flatMap(Object.keys), graph.map(f => f.id));
  for (const f of graph) for (const to of f.calls) assert.ok(by[to], `${f.id} → ${to}`);
});
test('oyunun her işlevi bir cümleyle anlatılır, doğru dosyada durur; olmayan işlev anlatılmaz', () => {
  assert.deepEqual(Object.keys(BOOK).sort(), [...new Set(graph.map(f => f.file))].sort());
  for (const f of graph) assert.equal(fileOf(f.id), f.file, f.id);
  const told = Object.values(BOOK).flatMap(b => Object.entries(b.islev));
  assert.equal(told.length, graph.length);
  for (const [id, says] of told) { assert.ok(by[id], `${id} kodda yok`); assert.match(says, /^.{8,140}[.?]$/u, id); assert.ok(nameOf(id), id); }
  for (const file of Object.keys(BOOK)) assert.ok(LAYERS[layerOf(file)], file);
});

test('her düğme gerçek işlevleri, gerçekten çağrıldıkları sırayla gösterir', () => {
  const live = new Set(), go = id => { if (live.has(id) || !by[id]) return; live.add(id); by[id].calls.forEach(go); }; go('fight.frame'); // savaş döngüsü durmadan çalışır
  const linked = (from, id) => by[from].calls.includes(id) || new RegExp(`(?<![\\w$])${nameOf(id)}(?![\\w$])`).test(textOf(from));
  const seen = new Set();
  for (const s of SCREENS) for (const b of s.dugme) {
    assert.ok(!seen.has(b.id + s.id), b.id); seen.add(b.id + s.id);
    const before = [];
    for (const part of chainOf(b)) {
      part.forEach(id => assert.ok(by[id], `${s.id}/${b.id}: ${id} yok`));
      assert.ok(!before.length || live.has(part[0]) || before.some(p => linked(p, part[0])), `${s.id}/${b.id}: ${part[0]} öncekilere bağlı değil`);
      part.forEach((id, i) => assert.ok(!i || part.slice(0, i).some(p => linked(p, id)), `${s.id}/${b.id}: ${part[i - 1]} → ${id}`));
      before.push(...part);
    }
  }
});
test('yazıdaki bekletme süresi girdinin gerçek süresidir (oda kabuğu import edemez, sayı burada denetlenir)', () => {
  const texts = [...LINKS.map(l => l.ne), ...SCREENS.flatMap(s => s.dugme.map(b => b.ne))].filter(t => / ms bekletilir/.test(t));
  assert.equal(texts.length, 2); for (const t of texts) assert.ok(t.includes(`${BUFFER_MS} ms`), t);
});
test('düğmenin önce / sonra örneği her kayıtta gerçekten değişir', () => {
  for (const [ad, save] of Object.entries(saves)) for (const s of SCREENS) for (const b of s.dugme) {
    if (!b.dene) { assert.ok(s.canli, `${b.id}: örneği yok`); continue; }
    const k = b.dene(structuredClone(save));
    assert.notEqual(k.once, k.sonra, `${ad}/${s.id}/${b.id}`); assert.doesNotMatch(JSON.stringify(k), /undefined|NaN|null/, b.id);
  }
});

test('38 hesabın hepsi, ayarları nasıl çevrilirse çevrilsin motorun ölçtüğü sayıyı verir', () => {
  const pick = createRandom(7), any = list => list[Math.floor(pick() * list.length)]; let count = 0;
  assert.equal(MACHINES.length, 38); assert.equal(new Set(MACHINES.map(m => m.id)).size, 38);
  for (const m of MACHINES) {
    assert.ok(GROUPS[m.grup] && m.islev.length, m.id); m.islev.forEach(id => assert.ok(by[id], `${m.id}: ${id}`));
    const all = m.ayar.map(a => [a.k, a.tip === 'cubuk' ? [a.min, Math.round((a.min + a.max) / 2 / a.adim) * a.adim, a.max] : a.tip === 'sec' ? a.liste.map(x => x[0]) : [false, true]]);
    const tries = [[], ...all.flatMap(([k, o]) => o.map(x => [[k, x]])), ...Array.from({ length: 40 }, () => all.map(([k, o]) => [k, any(o)]))];
    for (const save of Object.values(saves)) for (const t of tries) {
      const v = { ...m.bas(save) }; for (const [k, x] of t) turn(m, v, k, x);
      const r = m.hesap(v), at = `${m.id} ${JSON.stringify(v)}`; count++;
      assert.ok(Number.isFinite(outcome(r)), at); assert.ok(Math.abs(r.motor.beklenen - r.motor.olculen) <= r.motor.pay + 1e-9, `${at}: ${r.motor.beklenen} yerine ${r.motor.olculen}`);
      assert.doesNotMatch(`${r.yani} ${r.motor.ad} ${r.cevap || ''}`, /undefined|NaN|Infinity/, at);
    }
  }
  assert.ok(count > 3000);
});
test('her hesabın çizimi vardır', async () => {
  const shapes = /const DRAW = \{([\s\S]*?)\n\};/.exec(read('js/shell/atlas-parts.js'))[1], have = new Set([...shapes.matchAll(/^ {2}(\w+)(?:\(|:)/gm)].map(m => m[1]));
  for (const m of MACHINES) assert.ok(have.has(m.hesap(m.bas(saves.orta)).cizim.tip), m.id);
});

test('haritadaki her bağın kanıtı motorda ölçülür: ilk parça değişince ikincisi de değişir', () => {
  const ids = new Set(NODES.map(n => n.id)), pairs = new Set();
  for (const l of LINKS) {
    assert.ok(ids.has(l.a) && ids.has(l.b), `${l.a} → ${l.b}`); assert.ok(!pairs.has(l.a + l.b), `${l.a} → ${l.b} iki kez`); pairs.add(l.a + l.b);
    const k = l.kanit(); assert.notEqual(k.once, k.sonra, `${l.a} → ${l.b}`); assert.equal(typeof k.once, typeof k.sonra, `${l.a} → ${l.b}`);
  }
  for (const n of NODES) {
    const { gelen, giden } = linksOf(n.id); assert.ok(gelen.length + giden.length, `${n.id} hiçbir şeye bağlı değil`); assert.equal(spread(n.id)[n.id], 0);
    (n.islev || []).forEach(id => assert.ok(by[id], `${n.id}: ${id}`)); (n.hesap || []).forEach(id => assert.ok(MACHINES.some(m => m.id === id), `${n.id}: ${id}`));
  }
});
test('bir adımın sırası savaş döngüsündeki sıradır', () => {
  const at = (id, from) => new RegExp(`(?<![\\w$.])${from ? '\\w+\\.' : ''}${nameOf(id)}\\(`).exec(textOf(from || 'battle.step').slice(20))?.index ?? -1;
  const core = STEPS.filter(s => !/^(fight|scene)\./.test(s.fn)).map(s => at(s.fn)); assert.ok(core.every(i => i > 0), String(core)); assert.deepEqual(core, [...core].sort((a, b) => a - b));
  const frame = textOf('fight.frame'), places = ['step(', 'react(', 'scene.draw('].map(x => frame.indexOf(x)); assert.ok(places.every(i => i >= 0)); assert.deepEqual(places, [...places].sort((a, b) => a - b));
});
test('motorun söylediği her olay gösterilir ve doğru işlevden gelir', () => {
  const told = new Set(readdirSync(new URL('../v2/js/core/', import.meta.url)).flatMap(f => [...read(`js/core/${f}`).matchAll(/\btell\(w, (?:\w+ \? '(\w+)' : )?'(\w+)'/g)].flatMap(m => [m[1], m[2]].filter(Boolean))));
  const shown = new Set(EVENTS.map(e => e.tip)); for (const t of told) assert.ok(shown.has(t), `${t} gösterilmiyor`);
  for (const e of EVENTS) { assert.ok(rawOf(e.kim)?.includes(`'${e.tip}'`), `${e.tip} ← ${e.kim}`); const x = echoOf(e); assert.ok(x.donma <= 140 && x.sarsinti <= 1, e.ad); }
});

test('zorluğun sekiz ayarı baskıyla sıkışır ve fark motorda ölçülür', () => {
  for (const a of AXES) {
    let last = -1; for (let n = 10; n <= OPEN; n += 10) { const h = axisAt(a.k, n).hard; assert.ok(h >= last && h >= 0 && h <= 1, `${a.k} ${n}`); last = h; }
    const first = raceResult(a, 1, true), end = raceResult(a, OPEN, true); assert.ok(Number.isFinite(first) && Number.isFinite(end)); assert.notEqual(first.toFixed(2), end.toFixed(2), a.k);
  }
});
test('terazi: en iyi takım yükseltmesizden daha çabuk devirir ve daha uzun dayanır', () => {
  for (const n of [30, 60, OPEN]) { const bare = balance(kitOf(), n), best = balance(bestKit(n), n); assert.ok(best.vurus < bare.vurus && best.darbe > bare.darbe, String(n)); }
});

test('oda yalnızca okur: kayda yazmaz, oyundan ayrı yüklenir, her girişte oyun ekranı açılır', () => {
  const room = ['js/atlas-room.js', 'js/atlas-scenes.js', ...['js/atlas/', 'js/shell/'].flatMap(d => readdirSync(new URL(`../v2/${d}`, import.meta.url)).filter(f => d === 'js/atlas/' || f.startsWith('atlas-')).map(f => d + f))];
  for (const f of room) assert.doesNotMatch(blank(read(f)), /persist|setItem|localStorage|indexedDB|store\.|settings\.set|\bfetch\(/, f);
  const main = read('js/main.js'); assert.match(main, /import\('\.\/atlas-room\.js'\)/); assert.doesNotMatch(main, /from '\.\/atlas/);
  for (const f of FILES.filter(f => f !== 'main.js')) assert.doesNotMatch(read(`js/${f}`), /atlas(?:-|\/)/, `${f} odayı bilmez`);
});

test('Zorluk: 750 ve 1000 gerçek Sevgili\'yi tartar, "altının yettiği takım" sınırı aşmaz', () => {
  for (const hero of ['alaz', 'sera']) for (const n of [750, 1000]) {
    const foe = foeAt(n, hero); assert.equal(foe.cfg?.kahraman ?? foe.kahraman, hero === 'alaz' ? 'sera' : 'alaz', `${n}: karşına öteki kahraman çıkar`);
  }
  for (const n of [40, 100, 300, 500, 750, 1000]) {
    const can = affordKit(n, 'alaz'), best = bestKit(n, 'alaz'), a = balance(can, n), b = balance(best, n);
    assert.ok(can.hp <= best.hp && can.base.dmg <= best.base.dmg + 1e-9, `${n}: altının yettiği, sınırdakinden güçlü olamaz`); assert.ok(a.vurus >= b.vurus, `${n}: daha az güç, daha çok savuruş`);
  }
});

test('işlev ağı: kural tablolarının satırları ağdadır ve bağlandıkları işlevden okunur', () => {
  const all = Object.assign({}, ...Object.values(CALLS)), tables = {
    'charms.joinCharms': Object.keys(CHARMS), 'costumes.joinCostume': Object.keys(COSTUMES), 'embers.joinEmbers': Object.values(EMBERS).flat().map(r => r.id),
    'awaken.joinAwake': [...Object.keys(ELEMENTS), 'yemin'], 'instinct.joinPassive': ['kalkanKir', 'gumusKanama']
  };
  for (const [join, rules] of Object.entries(tables)) for (const r of rules) { const id = `${join.split('.')[0]}.${r}`; assert.ok(id in all, `ağda yok: ${id}`); assert.ok(all[join].split(' ').includes(id), `${join} → ${id}`); }
});
