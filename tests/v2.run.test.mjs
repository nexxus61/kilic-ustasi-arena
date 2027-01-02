/* ============================================================================
 * tests/v2.run.test.mjs — Rünler: iz, on tepkimenin ayrı ayrı işi, tuzakla birleşme, kancalar, kayıt ve açılma ekonomisi.
 * Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROLES, TICK, TRAPS, axesAt } from '../v2/js/core/tuning.js';
import { createBattle, step } from '../v2/js/core/battle.js';
import { createEnemy } from '../v2/js/core/enemies.js';
import { hitEnemy, setState, strikeHero, tell } from '../v2/js/core/combat.js';
import { areaOf } from '../v2/js/core/ground.js';
import { createTraps } from '../v2/js/core/traps.js';
import { hear, listen } from '../v2/js/core/hooks.js';
import { STATUS, afflict } from '../v2/js/core/status.js';
import { FIELDS } from '../v2/js/core/fields.js';
import { COOL, ELEMENTS, MARK, REACTIONS, SLOTS, TRAP_RUNE, activeRunes, freshRunes, imbue, reachable, react, reactionOf, runeLock, setRune, slotOpen } from '../v2/js/core/runes.js';
import { buy } from '../v2/js/core/unlock.js';
import { gearOf } from '../v2/js/core/gear.js';
import { MAX_LEVEL, PARTS, kitOf, priceOf } from '../v2/js/core/forge.js';
import { ACT, ACTS, actGold, actPlan } from '../v2/js/core/road.js';
import { SCHEMA, freshSave, openSave, resetSave } from '../v2/js/core/save.js';
import { INK } from '../v2/js/view/auras.js';
import { ICON_NAMES } from '../v2/js/shell/icons.js';

const copy = x => JSON.parse(JSON.stringify(x)), IDS = Object.keys(REACTIONS), ELS = Object.keys(ELEMENTS);
const hands = (hold = '') => { const taps = new Set(); return { x: 0, y: 0, taps, move() { return { x: this.x, y: this.y }; }, held: a => a === hold, consume(a) { const had = taps.has(a); taps.delete(a); return had; } }; };
/* Boş arena: rakip kendiliğinden saldırmaz ve yürümez. */
function stage(runes = ['kor', 'ayaz', 'simsek'], more = {}) {
  const w = createBattle({ seed: 7, kit: { ...kitOf(), crit: 0, runes, ...more } }), h = w.hero;
  w.phase = 'dur'; w.axes = { ...axesAt(0), speed: 0 }; w.events.length = w.news.length = 0; Object.assign(h, { x: 420, y: 500, face: 0 });
  const put = (role, x, y, extra = {}) => { const e = createEnemy(w, role, x, y); setState(e, 'roam'); e.rest = e.hopRest = 99; Object.assign(e, { hp: 5000, hpMax: 5000, poise: 5000, poiseMax: 5000, ...extra }); w.enemies.push(e); return e; };
  const run = (sec, input = hands(), each) => { const seen = []; for (let n = 0; n < Math.round(sec / TICK); n++) { step(w, input); seen.push(...w.events); w.events.length = 0; if (each?.()) break; } return seen; };
  return { w, h, put, run };
}
const types = seen => new Set(seen.map(e => e.type));

test('bir rün aynı anda tek yuvadadır: başka yuvadaki kopyalanmaz, taşınır ve yer değiştirir', () => {
  const s = at(50, 9e3); for (const id of ['ayaz', 'simsek', 'pas', 'kul']) assert.ok(buy(s, ELEMENTS[id], id, s.runler.acik)); const yuva = () => [...s.runler.yuva];
  assert.ok(setRune(s, 0, 'kor') && setRune(s, 1, 'ayaz')); assert.ok(setRune(s, 1, 'kor')); assert.deepEqual(yuva(), ['ayaz', 'kor', ''], 'yer değiştirir'); assert.ok(setRune(s, 2, 'kor')); assert.deepEqual(yuva(), ['ayaz', '', 'kor'], 'boş yuvaya taşınınca eskisi boşalır');
  assert.ok(setRune(s, 2, 'kor')); assert.deepEqual(yuva(), ['ayaz', '', 'kor'], 'kendi yuvasına takmak bir şey değiştirmez'); assert.ok(setRune(s, 0, '') && setRune(s, 1, '')); assert.deepEqual(yuva(), ['', '', 'kor']);
  const ids = ['', ...Object.keys(ELEMENTS)]; let n = 7; for (let i = 0; i < 600; i++) { n = n * 48271 % 2147483647; setRune(s, n % 3, ids[n % 7 % ids.length]); const on = s.runler.yuva.filter(Boolean); assert.equal(new Set(on).size, on.length, `${i}: ${on}`); assert.deepEqual(activeRunes(s), s.runler.yuva); }
});
test('eski kayıttaki yinelenen rün açılırken tek yuvaya iner; ilki kalır, öteki yuvalar boşalır', () => {
  const s = at(50, 9e3); s.runler.acik = ['ayaz', 'simsek']; const back = (yuva, v) => openSave({ ...copy(s), v, runler: { ...copy(s.runler), yuva } });
  for (const v of [5, 12, SCHEMA - 1, SCHEMA]) for (const [was, now] of [[['kor', 'kor', 'kor'], ['kor', '', '']], [['ayaz', 'kor', 'ayaz'], ['ayaz', 'kor', '']], [['', 'simsek', 'simsek'], ['', 'simsek', '']], [['kor', 'ayaz', 'simsek'], ['kor', 'ayaz', 'simsek']]]) {
    const o = back(was, v); assert.deepEqual(o.save.runler.yuva, now, `v${v} ${was}`); assert.deepEqual(gearOf(o.save).runes, now); assert.equal(openSave(copy(o.save)).durum, 'tamam', 'ikinci açılış bir şey değiştirmez'); assert.deepEqual(o.save.runler.acik, s.runler.acik, 'sahip olunan rün silinmez');
  }
});
test('beş element, on tepkime: her çift tek bir tepkime verir ve sırası önemsizdir', () => {
  assert.equal(ELS.length, 5); assert.equal(IDS.length, 10); assert.equal(SLOTS.length, 3); const seen = new Set();
  for (const a of ELS) for (const b of ELS) { const id = reactionOf(a, b); if (a === b) { assert.equal(id, ''); continue; } assert.ok(REACTIONS[id], `${a}+${b}`); assert.equal(id, reactionOf(b, a)); seen.add(id); }
  assert.equal(seen.size, 10); assert.equal(new Set(IDS.map(id => REACTIONS[id].ad)).size, 10);
  for (const id of IDS) assert.match(REACTIONS[id].tam, /^[A-ZÇĞİÖŞÜ].{12,80}\.$/u, id);
});
test('her savuruş kendi yuvasının izini bırakır, DÖN üçüncü yuvanınkini; başka element değince tepkime olur ve iz tükenir', () => {
  const { w, h, put, run } = stage(), e = put('hamleci', 490, 500), i = hands('vur'); const seen = run(3, i, () => w.tally.reactions || w.time > 3);
  assert.equal(seen.filter(s => s.type === 'tepkime')[0].id, 'buhar'); assert.equal(e.sign, '', 'iz tükendi'); assert.ok(h.step === 1);
  const b = stage(['', '', 'pas']), f = b.put('hamleci', 490, 500), j = hands(); j.taps.add('don'); b.run(1, j); assert.equal(f.sign, 'pas'); assert.ok(f.tags.pas > MARK - 1);
  const c = stage(['kor', 'kor', 'kor']), k = c.put('hamleci', 490, 500); c.run(1.2, hands('vur')); assert.equal(c.w.tally.reactions, 0, 'aynı element yalnızca tazelenir'); assert.equal(k.sign, 'kor');
});
test('rün takılı değilse hiçbir şey değişmez: kanca yok, iz yok, tuzağın elementi uyur', () => {
  const { w, put, run } = stage(['', '', '']), e = put('hamleci', 490, 500); assert.deepEqual(w.hooks, {}); w.traps = createTraps([{ kind: 'buz', x: 490, y: 500, area: areaOf('buz', { x: 490, y: 500, a: 0 }) }]);
  run(1.5, hands('vur')); assert.deepEqual(e.tags, {}); assert.equal(e.sign, ''); assert.equal(w.tally.reactions, 0);
});
test('iz tek başına küçük bir iştir ve süresi dolunca kalkar', () => {
  const { h, put, run, w } = stage(), base = h.kit.swing[0], marks = {};
  for (const el of ELS) { const e = put('hamleci', 700, 100 + ELS.indexOf(el) * 180); imbue(w, e, el); marks[el] = e; } run(TICK);
  assert.ok(marks.ayaz.haste < 1 && marks.simsek.frail > 1 && marks.pas.soft > 1 && marks.kul.force < 1); run(MARK);
  assert.ok(marks.kor.hp < 5000 && 5000 - marks.kor.hp <= base.dmg * MARK * STATUS.kor.burn + 0.5, 'yanık bir savuruşu geçmez'); for (const el of ELS) if (el !== 'kor') assert.equal(marks[el].hp, 5000, el);
  for (const e of Object.values(marks)) { assert.deepEqual(e.tags, {}); assert.equal(e.soft * e.force * e.frail * e.haste, 1); }
});

/* Her tepkimenin işi ayrı ayrı: yalnızca hasar çarpanı değil, savaşın kendisi değişir. */
const WORKS = {
  buhar({ w, put, run }) { const e = put('hamleci', 600, 500), f = put('hamleci', 600, 600), x = f.y; react(w, e, 'buhar'); run(0.6); assert.ok(f.y > x + 40, 'savruldu'); assert.ok(f.hp < 5000); },
  kivilcim({ w, put, run }) { const e = put('hamleci', 500, 500), near = [put('hamleci', 600, 560), put('hamleci', 620, 420)], far = put('hamleci', 720, 640); react(w, e, 'kivilcim'); run(TICK); for (const f of near) { assert.equal(f.sign, 'kor'); assert.ok(f.hp < 5000); } assert.equal(far.sign, '', 'iki rakibe sıçrar'); },
  erime({ w, put }) { const e = put('kalkanli', 490, 500, { face: Math.PI }); react(w, e, 'erime'); assert.ok(e.broken); const hit = () => { const hp = e.hp; hitEnemy(w, e, { dmg: 10, poise: 0, push: 0, x: 420, y: 500, kind: 'deney' }); return hp - e.hp; }; const cold = hit(); step(w); assert.ok(hit() > cold * 1.2, 'daha çok hasar alır'); },
  koz({ w, h, put, run }) { const e = put('hamleci', 440, 500, { kx: 0 }); react(w, e, 'koz'); assert.equal(w.fields.length, 1); const seen = run(FIELDS.koz.time + 0.2); assert.ok(seen.filter(s => s.type === 'isabet' && s.kind === 'koz').length >= 5); assert.equal(h.hp, h.hpMax, 'köz sana dokunmaz'); assert.equal(w.fields.length, 0, 'söner'); },
  kirilma({ w, put }) { const e = put('bekci', 520, 500, { poise: 50 }); react(w, e, 'kirilma'); assert.equal(e.state, 'stagger'); },
  kiragi({ w, put, run }) { const time = frozen => { const s = stage(), e = s.put('hamleci', 560, 500); setState(e, 'windup'); e.blow = 1; if (frozen) react(s.w, e, 'kiragi'); let t = 0; s.run(4, hands(), () => { t += TICK; return e.state === 'strike'; }); return t; }; assert.ok(time(true) - time(false) > REACTIONS.kiragi.time * 0.85, 'saldırısı durdu'); assert.ok(w && put && run); },
  sis({ w, put }) { const e = put('hamleci', 520, 500), a = put('hamleci', 560, 560), b = put('hamleci', 560, 440); for (const x of [a, b]) { setState(x, 'windup'); x.blow = 1; } b.locked = true; react(w, e, 'sis'); assert.equal(a.state, 'roam'); assert.equal(b.state, 'windup', 'kilitlenen saldırı bozulmaz'); b.locked = false; a.rest = 0; react(w, e, 'sis'); assert.ok(a.rest >= REACTIONS.sis.time); },
  miknatis({ w, put, run }) { const e = put('hamleci', 500, 500), f = put('hamleci', 660, 560), d = () => Math.hypot(f.x - e.x, f.y - e.y), was = d(); react(w, e, 'miknatis'); run(0.7); assert.ok(d() < was * 0.55, `${was} → ${d()}`); },
  cakim({ w, h, put }) { h.dashRest = 0.8; h.spinRest = 4; react(w, put('hamleci', 500, 500), 'cakim'); assert.equal(h.dashRest, 0); assert.ok(Math.abs(h.spinRest - 4 + REACTIONS.cakim.time) < 1e-9); },
  curume({ w, h, put, run }) { const e = put('hamleci', 500, 500), f = put('hamleci', 560, 560), blow = src => { const hp = h.hp; h.safe = 0; strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 30 }, src, 10); const lost = hp - h.hp; h.hp = h.hpMax; return lost; }; const full = blow(f); react(w, e, 'curume'); run(TICK); assert.ok(blow(f) < full * 0.7); }
};
for (const id of IDS) test(`tepkime: ${REACTIONS[id].ad}`, () => { const s = stage(); WORKS[id](s); s.run(0.2); assert.ok(s.w.tally.reactions >= (id === 'kiragi' ? 0 : 1)); assert.ok(s.h.hp === s.h.hpMax && s.h.shield === 0, 'tepkime can veya kalkan vermez'); });
test('on tepkimenin onu da sınanır; aynı rakip art arda tepkimeye giremez', () => {
  assert.deepEqual(Object.keys(WORKS).sort(), [...IDS].sort());
  const { w, put, run } = stage(), e = put('bekci', 520, 500); imbue(w, e, 'kor'); imbue(w, e, 'ayaz'); assert.equal(w.tally.reactions, 1); imbue(w, e, 'kor'); imbue(w, e, 'ayaz'); assert.equal(w.tally.reactions, 1); run(COOL + 0.1); imbue(w, e, 'kor'); assert.equal(w.tally.reactions, 2);
});
test('tuzak element taşır: izli rakibi yakan, delen, çarpan ve üşüten tuzak tepkime doğurur', () => {
  for (const [kind, mark, id] of [['diken', 'kor', 'erime'], ['yildirim', 'ayaz', 'kirilma'], ['ates', 'pas', 'erime']]) {
    const { w, put, run } = stage(), e = put('kalkanli', 560, 500, { face: Math.PI }), x = kind === 'ates' ? 470 : 560; assert.equal(reactionOf(TRAP_RUNE[kind], mark), id);
    w.traps = createTraps([{ kind, x, y: 500, area: areaOf(kind, { x, y: 500, a: 0 }) }]); w.traps[0].wait = 0; Object.assign(w.hero, { x: 100, y: 900 }); imbue(w, e, mark); const seen = run(1.6); assert.ok(seen.some(s => s.type === 'tepkime' && s.id === id), kind);
  }
  const { w, put } = stage(['kor', '', '']), e = put('hamleci', 490, 500); w.traps = createTraps([{ kind: 'buz', x: 490, y: 500, area: areaOf('buz', { x: 490, y: 500, a: 0 }) }]); imbue(w, e, 'kor'); assert.equal(w.tally.reactions, 1, 'buzda duran izli sayılır'); assert.deepEqual(Object.keys(TRAP_RUNE).sort(), Object.keys(TRAPS).sort());
});
test('boss donup kalmaz: yavaşlatan hâl ona az işler; yanarak düşen rakip altınını bırakır', () => {
  const { w, put, run } = stage(), b = put('bekci', 600, 300), e = put('hamleci', 600, 700); afflict(b, 'donuk', 1); afflict(e, 'donuk', 1); run(TICK); assert.ok(b.haste > 0.55 && e.haste < 0.1); assert.ok(ROLES.bekci.boss);
  Object.assign(e, { hp: 0.2, gold: 7 }); imbue(w, e, 'kor'); const seen = run(0.5); assert.ok(seen.some(s => s.type === 'olum' && s.kind === 'yanma' && s.gold === 7));
});

/* ==================== KANCALAR ==================== */
test('kanca haberi aynı adımda duyar, kendi doğurduğunu da; sonsuz zincir kesilir', () => {
  const { w, run } = stage(); let n = 0; listen(w, { deneme(world) { n++; tell(world, 'deneme', 0, 0, {}); } }); tell(w, 'deneme', 0, 0, {}); hear(w); assert.ok(n > 100 && n < 1000); assert.equal(w.news.length, 0); run(TICK);
});
test('kural ekrana bağlı değildir: olayları hiç boşaltılmayan savaş da aynı biter, aynı tohum aynı savaştır', () => {
  const play = drain => { const w = createBattle({ plan: actPlan(5, 40), seed: 11, kit: { ...kitOf(), runes: ['kor', 'ayaz', 'simsek'] } }), i = hands('vur'); for (let n = 0; n < 1500; n++) { const e = w.enemies.find(f => f.state !== 'dead'); i.x = e ? Math.sign(e.x - w.hero.x) : 0; i.y = e ? Math.sign(e.y - w.hero.y) : 0; if (n % 200 === 0) i.taps.add('don'); step(w, i); if (drain) w.events.length = 0; } return JSON.stringify([w.hero.x, w.hero.hp, w.room, w.gold, w.tally, w.enemies.map(e => [e.x, e.hp, e.tags])]); };
  const a = play(true); assert.equal(a, play(false)); assert.equal(a, play(true)); assert.ok(JSON.parse(a)[4].reactions > 0);
});

/* ==================== KAYIT VE EKONOMİ ==================== */
const at = (n, gold = 0) => Object.assign(freshSave(), { enBolum: n, altin: gold });
test('yuva perdeyle, element perde ve altınla açılır; alınmamış element takılmaz', () => {
  const s = at(9, 500); assert.ok(!slotOpen(s, 0) && !setRune(s, 0, 'kor')); s.enBolum = 10; assert.ok(slotOpen(s, 0) && setRune(s, 0, 'kor')); assert.ok(!setRune(s, 1, 'kor')); assert.equal(runeLock(s, 'ayaz'), 'yol');
  s.enBolum = 20; assert.equal(runeLock(s, 'ayaz'), 'al'); assert.ok(!setRune(s, 1, 'ayaz'), 'almadan takılmaz'); assert.ok(buy(s, ELEMENTS.ayaz, 'ayaz', s.runler.acik)); assert.equal(s.altin, 440); assert.ok(!buy(s, ELEMENTS.ayaz, 'ayaz', s.runler.acik), 'iki kez alınmaz'); assert.ok(setRune(s, 1, 'ayaz') && setRune(s, 1, ''));
  s.altin = 5; s.enBolum = 30; assert.equal(runeLock(s, 'simsek'), 'altin'); assert.ok(!buy(s, ELEMENTS.simsek, 'simsek', s.runler.acik)); assert.ok(!setRune(s, 0, 'yok') && !setRune(s, 7, 'kor') && !setRune(s, 0, 'constructor')); assert.deepEqual(gearOf(s).runes, ['kor', '', '']);
});
test('her perde yeni bir şey açar ve bedelleri yolun altınına oranla küçüktür', () => {
  const costs = ELS.map(id => ELEMENTS[id].altin), acts = ELS.map(id => ELEMENTS[id].perde); assert.deepEqual(acts, [...acts].sort((a, b) => a - b)); assert.equal(ELEMENTS.kor.altin, 0); assert.equal(ELEMENTS.kor.perde, SLOTS[0]);
  for (const id of ELS) assert.ok(ELEMENTS[id].altin <= actGold(ELEMENTS[id].perde) * 0.45, `${id}: perdenin altınının yarısından azı`); assert.ok(Math.max(...acts, ...SLOTS) <= ACTS / 2, 'yolun ilk yarısında tamamlanır');
  const total = Array.from({ length: ACTS }, (_, i) => actGold(i + 1)).reduce((a, b) => a + b), forge = Object.keys(PARTS).length * Array.from({ length: MAX_LEVEL }, (_, i) => priceOf(i)).reduce((a, b) => a + b); assert.ok((total - costs.reduce((a, b) => a + b)) / forge > 0.6, 'Demirci geri kalmaz');
});
test('şema 5: eski kayıt kayıpsız taşınır, bozuk rün alanı onarılır', () => {
  for (const v of [2, 3, 4]) { const old = copy(at(34, 210)); old.v = v; delete old.runler; const o = openSave(old); assert.equal(o.durum, 'yukseldi', String(v)); assert.equal(o.save.v, SCHEMA); assert.deepEqual(o.save.runler, freshRunes()); if (v >= 3) { assert.equal(o.save.enBolum, 34); assert.equal(o.save.altin, 210); } }
  const good = at(60, 10); good.runler = { acik: ['ayaz', 'pas'], yuva: ['kor', 'pas', 'ayaz'], asim: freshRunes().asim }; assert.equal(openSave(copy(good)).durum, 'tamam'); assert.deepEqual(openSave(copy(good)).save.runler, good.runler);
  const fix = (runler, n = 60) => { const s = copy(at(n)); s.runler = runler; const o = openSave(s); assert.equal(o.durum, 'onarildi'); assert.equal(openSave(copy(o.save)).durum, 'tamam'); return o.save.runler; };
  for (const junk of [undefined, null, 5, 'x', [], { acik: 'ayaz', yuva: 'kor' }, { acik: [null, 3], yuva: [1, {}, null] }]) assert.deepEqual(fix(junk), freshRunes());
  assert.deepEqual(fix({ acik: ['ayaz', 'ayaz', 'zehir', '__proto__'], yuva: ['ayaz', 'kul', 'toString', 'kor'] }), { ...freshRunes(), acik: ['ayaz'], yuva: ['ayaz', '', ''] }, 'alınmamış element takılı kalmaz');
  assert.deepEqual(fix({ acik: ['kul'], yuva: ['kor', 'kor', 'kor'] }, 20), { ...freshRunes(), yuva: ['kor', '', ''] }, 'perdesi geçilmemiş element ve ikinci kopya kapanır'); assert.deepEqual(fix({ acik: ['ayaz'], yuva: ['', 'ayaz', 'kor'] }, 20), { ...freshRunes(), acik: ['ayaz'], yuva: ['', 'ayaz', ''] }, 'perdesi geçilmemiş yuva kapanır'); assert.deepEqual(resetSave(good).runler, freshRunes());
});

/* ==================== EKRAN ==================== */
test('on gösterimin onunda da kendi tepkimesi çıkar ve kahraman darbe yemez', async () => {
  globalThis.window ??= { matchMedia: () => ({ matches: false }) }; const { SHOWS, showing } = await import('../v2/js/practice.js'); assert.deepEqual(Object.keys(SHOWS).sort(), [...IDS].sort());
  for (const id of IDS) for (const level of [0, 20]) {
    const kit = kitOf({ seviye: { namlu: level, agiz: level, kabza: level, balcak: level, zirh: level }, damga: { namlu: '', agiz: '', kabza: '', balcak: '', zirh: '' }, agirlik: 'denge' }), m = showing(id, kit), hp = m.w.hero.hp, seen = [];
    while (!m.done()) { m.tick(); seen.push(...m.w.events); m.w.events.length = 0; } assert.ok(seen.some(e => e.type === 'tepkime' && e.id === id), `${id} ${level}`); assert.equal(m.w.hero.hp, hp, id);
  }
});
test('elementin rengi savaşta ve menüde aynıdır, ikonu çizilidir', () => {
  const css = readFileSync(new URL('../v2/css/menu.css', import.meta.url), 'utf8'); for (const el of ELS) { assert.ok(css.includes(`.el-${el} { color: rgb(${INK[el].split(',').join(', ')}); }`), el); assert.ok(ICON_NAMES.includes(el), el); }
  assert.ok(reachable(['kor', 'ayaz', 'simsek']).length === 3 && reachable(['kor', 'kor', '']).length === 0); assert.ok(types([]).size === 0 && ACT === 10 && activeRunes(freshSave()).every(x => !x));
});
