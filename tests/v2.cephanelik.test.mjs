/* ============================================================================
 * tests/v2.cephanelik.test.mjs — Rünler, Tılsım ve Ulti, Kostümler, Vitrin, Ayna Düellosu sayfaları: her kayıtta kurulur, her düğmesine basılır.
 * Çalıştırma: node --test   (Küçük bir sahte sayfa kullanır; ağa çıkmaz.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import { gearOf } from '../v2/js/core/gear.js';
import test from 'node:test';
import assert from 'node:assert/strict';

/* ==================== SAHTE SAYFA ==================== */
const ink = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 10 }) : () => ink()), set: (o, k, v) => { o[k] = v; return true; } });
class Node {
  constructor(tag) { this.tag = tag; this.kids = []; this.dataset = {}; this.style = { setProperty() {} }; this.attrs = {}; this.width = 300; this.height = 200; this.clientWidth = 300; this.clientHeight = 200; this.classList = { toggle() {}, add() {}, remove() {}, contains: () => false }; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; }
  append(...x) { this.kids.push(...x); } replaceChildren(...x) { this.kids = x; } remove() {} focus() {} addEventListener() {} removeEventListener() {} contains() { return false; }
  getContext() { return ink(); } getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 200 }; }
  querySelectorAll() { return []; } querySelector() { return null; }
  all(tag, out = []) { for (const k of this.kids) if (k instanceof Node) { if (k.tag === tag) out.push(k); k.all(tag, out); } return out; }
}
const app = new Node('main'), make = tag => new Node(tag);
Object.assign(globalThis, {
  window: globalThis,
  document: { getElementById: () => app, createElement: make, createElementNS: (_, tag) => make(tag), activeElement: null, addEventListener() {}, removeEventListener() {}, hidden: false, body: new Node('body'), documentElement: new Node('html') },
  alert() {}, scrollTo() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), devicePixelRatio: 1, innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {},
  ResizeObserver: class { observe() {} disconnect() {} }, Path2D: class { addPath() {} }
});

const { createArsenal } = await import('../v2/js/arsenal.js');
const { createWardrobe } = await import('../v2/js/wardrobe.js');
const { createShowroom } = await import('../v2/js/showroom.js');
const { createDuelRoom } = await import('../v2/js/duel-room.js');
const { createWorkshop } = await import('../v2/js/workshop.js');
const { createBattle } = await import('../v2/js/core/battle.js');
const { freshSave } = await import('../v2/js/core/save.js');
const { COSTUMES, costumeBlocked } = await import('../v2/js/core/costumes.js');
const { ELEMENTS } = await import('../v2/js/core/runes.js');
const { CHARMS } = await import('../v2/js/core/charms.js');
const { ULTIS } = await import('../v2/js/core/ulti.js');
const { crossGate } = await import('../v2/js/core/story.js');

/* ==================== KAYITLAR ==================== */
const saveAt = (enBolum, altin, dress) => { const s = freshSave(0); Object.assign(s, { enBolum, altin }); dress?.(s); return s; };
const full = s => {
  s.runler.acik = Object.keys(ELEMENTS); s.runler.yuva = ['kor', 'ayaz', 'simsek']; s.tilsim.acik = Object.keys(CHARMS); s.tilsim.yuva = Object.keys(CHARMS).slice(0, 2);
  s.ulti.acik = Object.keys(ULTIS); s.ulti.secili = Object.keys(ULTIS)[0];
};
const SAVES = {
  yeni: () => saveAt(0, 0), 'perde 1 bitti': () => saveAt(10, 300), 'tek rün takılı': () => saveAt(73, 5000, s => { s.runler.acik = ['ayaz']; s.runler.yuva = ['kor', 'ayaz', '']; s.tilsim.yuva = ['muska', '']; s.ulti.secili = 'firtina'; }),
  'altın yok': () => saveAt(73, 0), 'her şey takılı': () => saveAt(100, 99999, full)
};
function open(page, save) {
  let draw = null; const arsenal = createArsenal({ getSave: () => save, persist() {}, audio: { play() {} }, quality: { view: () => ({}), level: 'low' }, visit: f => { draw = f; }, onward: () => ({ text: 'Savaş', run() {} }), onBack() {} });
  arsenal[page](); return { draw };
}
const closet = save => createWardrobe({ getSave: () => save, persist() {}, audio: { play() {} }, quality: { view: () => ({}), level: 'low' }, visit() {}, onward: () => ({ text: 'Savaş', run() {} }), onBack() {} });
const live = () => app.all('button').filter(b => b.onclick && !b.disabled);

/* ==================== TESTLER ==================== */
for (const page of ['openRunes', 'openBoons']) for (const [name, make] of Object.entries(SAVES)) {
  test(`${page}: "${name}" kaydıyla açılır ve her düğmesi çalışır`, () => {
    const save = make(); open(page, save); const count = live().length; assert.ok(count >= 5, `${count} düğme`);
    for (let i = 0; i < count; i++) { live()[i]?.onclick(); assert.ok(live().length >= 5, `${i}. düğmeden sonra sayfa boş`); }
  });
}
/* Her ekranda tek ana iş öne çıkar: altın düğme bir tanedir, basılabilir; sırada iş yoksa savaş düğmesidir. */
const golden = () => app.all('button').filter(b => /(^| )primary( |$)/.test(b.className));
for (const [name, make] of Object.entries(SAVES)) test(`altın düğme tektir: "${name}"`, () => {
  const only = where => { const g = golden(); assert.equal(g.length, 1, `${where}: ${g.map(b => b.dataset.k)}`); assert.ok(!g[0].disabled, where); return g[0].dataset.k; };
  const tour = (where, show) => { show(); only(where); const count = live().length; for (let i = 0; i < count; i++) { live()[i]?.onclick(); only(`${where}, ${i}. düğme`); } };
  const bench = (save, page) => () => createWorkshop({ getSave: () => save, persist() {}, audio: { play() {} }, quality: { view: () => ({}), level: 'low' }, visit() {}, onward: () => ({ text: 'Savaş', run() {} }), onBack() {} })[page]();
  const wise = Object.assign(make(), { enBolum: 560, kirik: 60 }); crossGate(wise);
  for (const save of [make(), wise]) for (const page of ['openRunes', 'openBoons']) tour(page, () => open(page, save));
  for (const save of [make(), wise]) { tour('Kostümler', () => closet(save).open()); tour('Demirci', bench(save, 'openForge')); tour('Ustalık', bench(save, 'openMastery')); }
});
test('kısa etki bir satıra sığar, kuralın tamamı ? düğmesinde durur: hiçbir açıklama kaybolmaz', async () => {
  const { MASTERY } = await import('../v2/js/core/mastery.js'), { PARTS, WEIGHTS } = await import('../v2/js/core/forge.js'), { REACTIONS } = await import('../v2/js/core/runes.js'), { EMBERS } = await import('../v2/js/core/embers.js'), { WAKES } = await import('../v2/js/core/awaken.js');
  const plain = [...Object.values(MASTERY).flatMap(b => b.kat.flat()), ...Object.values(PARTS).flatMap(p => p.damga), ...[REACTIONS, ELEMENTS, CHARMS, ULTIS, COSTUMES].flatMap(t => Object.values(t))].map(x => [x.ne, x.tam]);
  for (const r of Object.values(EMBERS).flat()) for (const k of [0, 1, 2]) plain.push([r.ne(k), r.tam(k)]);
  for (const [ne, tam] of plain) { assert.ok(ne.length <= 48, ne); assert.ok(tam.length >= 20 && /[.]$/.test(tam), tam); assert.ok(!/[.]$/.test(ne), ne); }
  for (const w of Object.values(WAKES)) for (const r of Object.values(w.liste)) for (const k of [0, 1, 2]) assert.ok(r.ne(k, 'sera').length <= 76 && r.tam(k, 'sera').length > r.ne(k, 'sera').length - 20, r.ne(k, 'sera'));
  /* ? düğmesinin penceresi: sahte sayfada uyarı penceresiyle aynı metni yazar */
  const said = []; globalThis.alert = x => said.push(x); const ask = () => { const b = app.all('button').find(x => x.dataset.k === 'bilgi'); said.length = 0; b.onclick(); return said.join(''); }, s = Object.assign(SAVES['her şey takılı'](), { enBolum: 560 }); crossGate(s);
  const bench = page => createWorkshop({ getSave: () => s, persist() {}, audio: { play() {} }, quality: { view: () => ({}), level: 'low' }, visit() {}, onward: () => ({ text: 'Savaş', run() {} }), onBack() {} })[page]();
  const tells = (page, list) => { const text = ask(); for (const x of list) assert.ok(text.includes(x), `${page}: ${x}`); };
  bench('openMastery'); for (const b of ['vur', 'atil', 'don']) { live().find(x => x.dataset.k === `dal-${b}`).onclick(); tells('Ustalık', MASTERY[b].kat.flat().map(r => r.tam)); }
  bench('openForge'); for (const [id, p] of Object.entries(PARTS)) { live().find(x => x.dataset.k === `parca-${id}`).onclick(); tells('Ocak', [p.ne, ...p.damga.map(d => d.tam), ...EMBERS[id].map(r => r.tam(0)), ...Object.values(WEIGHTS).map(w => w.tam || w.ne)]); }
  open('openRunes', s); tells('Rünler', [...Object.values(ELEMENTS), ...Object.values(REACTIONS)].map(x => x.tam));
  open('openBoons', s); const first = ask(); live().find(x => x.dataset.k === 'sekme-ulti').onclick(); const both = first + ask(); for (const x of [...Object.values(CHARMS), ...Object.values(ULTIS)]) assert.ok(both.includes(x.tam), x.tam);
  closet(s).open(); tells('Kostümler', Object.values(COSTUMES).map(c => c.tam));
});
for (const [name, make] of Object.entries(SAVES)) for (const kirik of [0, 99]) test(`Kostümler: "${name}" kaydı, ${kirik} Kırık`, () => {
  const save = make(); save.kirik = kirik; const room = closet(save); room.open(); const count = live().length; assert.ok(count >= 8, `${count} düğme`); const opens = Object.keys(COSTUMES).some(id => ['', 'kirik'].includes(costumeBlocked(save, id))); assert.equal(room.mark(save), kirik && opens ? '!' : '');
  for (let i = 0; i < count; i++) { live()[i]?.onclick(); assert.ok(live().length >= 7); }
  const press = k => live().find(b => b.dataset.k === k)?.onclick(); press('raf-kozmetik'); const robes = live().map(b => b.dataset.k).filter(k => k?.startsWith('kostum-')); assert.equal(robes.length, 6); for (const k of robes) { press(k); press('tak'); assert.ok(!live().some(b => b.dataset.k === 'gorunum'), 'senin olmayan görünüş sabitlenmez'); } assert.equal(save.kostum.gorunum.giyili, '', 'kilitli kozmetik giyilmez');
  press('raf-guc'); for (const id of Object.keys(COSTUMES)) for (const k of [`kostum-${id}`, 'tak']) press(k); // kapalı olana dokununca düğmesi söner
  press('gorunum'); assert.equal(save.kostum.gorunum.sabit, save.kostum.seviye.sur ? 'sur' : ''); press('gorunum'); assert.equal(save.kostum.gorunum.sabit, '');
  assert.equal(save.kirik < kirik, kirik > 0 && opens); assert.ok(save.kostum.seviye[save.kostum.secili] > 0);
});
for (const [name, make] of Object.entries(SAVES)) for (const kurucu of [false, true]) test(`Vitrin: "${name}" kaydı${kurucu ? ', Kurucu' : ''}`, () => {
  const save = Object.assign(make(), { kurucu }), before = save.altin; const room = createShowroom({ getSave: () => save, persist() {}, audio: { play() {} }, quality: { view: () => ({}), level: 'low' }, visit() {}, onward: () => ({ text: 'Savaş', run() {} }), onBack() {} }); room.open();
  for (const raf of ['iz', 'parilti', 'amblem', 'unvan']) { const press = k => live().find(b => b.dataset.k === k)?.onclick(); press(`raf-${raf}`); const keys = live().map(b => b.dataset.k).filter(k => k?.startsWith('parca-')); assert.ok(keys.length >= 6, raf); for (const k of keys) { press(k); press('tak'); } assert.equal(app.all('span').some(n => n.className === 'founder'), kurucu && raf === 'unvan'); }
  assert.ok(save.altin >= 0); assert.equal(save.altin < before, before >= 250); assert.equal(save.vitrin.secili.unvan === 'kurucu', kurucu); assert.match(room.note(save), /^Unvanın: ./);
});
test('Ulti sayfası iki parayı ayrı gösterir: Kırık düğmesi yalnızca Kırık harcar', () => {
  const save = SAVES['her şey takılı'](); save.kirik = 5; open('openBoons', save); live().find(b => b.dataset.k === 'sekme-ulti').onclick();
  const buy = live().find(b => b.dataset.k === 'guc-kirik'); assert.ok(buy); buy.onclick(); assert.deepEqual([save.kirik, save.altin, save.ulti.kirik.firtina], [3, 99999, 1]);
});
test('takılı yuvada ikon çizilir, boş yuvada delik kalır', () => {
  const save = SAVES['tek rün takılı'](); open('openRunes', save);
  const holes = app.all('svg').filter(n => /hole/.test(n.attrs.class ?? n.className ?? '')).length, runes = app.all('button').filter(b => /slot-pick/.test(b.className)); assert.equal(runes.length, 3); assert.equal(holes, 1);
});

/* ==================== AYNA DÜELLOSU ==================== */
function duel(save) {
  let set = null, left = null; const saved = [], room = createDuelRoom({ getSave: () => save, geared: () => gearOf(save), persist: () => saved.push(JSON.stringify(save)), quality: { view: () => ({}), level: 'low' }, visit() {}, fight(x) { set = x; }, onBack() {} });
  const end = phase => { const x = set.setup(), w = createBattle(x); w.phase = phase; return set.onResult(w, { again() { left = 'yine'; }, leave(to) { left = to; } }); };
  return { room, saved, end, set: () => set, left: () => left };
}
for (const [name, make] of Object.entries(SAVES)) test(`düello: "${name}" kaydıyla açılır, kademeler seçilir`, () => {
  const save = make(); duel(save).room.open(); const count = live().length; assert.ok(count >= 7, `${count} düğme`); for (let i = 0; i < count; i++) { live()[i]?.onclick(); assert.ok(live().length >= 7); }
});
test('düello: zafer Kırık verir ve sıradaki kademeye geçer, yenilgi hiçbir şey götürmez', () => {
  const save = SAVES['her şey takılı'](), d = duel(save); d.room.open(); const go = () => live().find(b => /primary/.test(b.className)); go().onclick(); assert.match(d.set().title(), /Acemi/);
  const lost = d.end('lost'); assert.equal(save.kirik, 0); assert.equal(save.ayna.gecti, 0); assert.equal(save.ayna.kac, 1); assert.deepEqual(lost.gains, []);
  const won = d.end('won'); assert.equal(save.kirik, 2); assert.equal(save.ayna.gecti, 1); assert.deepEqual(won.gains.map(g => [g.ico, g.value]), [['kirik', 2]]); assert.match(won.actions[0][0], /Çırak/); assert.equal(JSON.parse(d.saved.at(-1)).kirik, 2);
  won.actions[0][1](); assert.equal(d.left(), 'yine'); assert.match(d.set().title(), /Çırak/); d.end('won'); assert.equal(save.ayna.gecti, 2); assert.equal(d.room.mark(save), '!'); assert.match(d.room.note(save), /Kalfa/);
});
test('Demirci Büyük Kapı\'dan sonra Yasak Ocak olur; kırma ve kırılım düğmeleri çalışır', () => {
  const show = save => createWorkshop({ getSave: () => save, persist() {}, audio: { play() {} }, quality: { view: () => ({}), level: 'low' }, visit() {}, onward: () => ({ text: 'Savaş', run() {} }), onBack() {} }).openForge();
  const at = k => app.all('button').find(b => b.dataset.k === k), title = () => app.all('h1')[0].textContent, parts = ['namlu', 'agiz', 'kabza', 'balcak', 'zirh'];
  for (const n of [499, 500]) { show(saveAt(n, 99999)); assert.equal(title(), 'Demirci'); assert.ok(!at('kir-namlu')); }
  const s = saveAt(550, 1e6, crossGate); show(s); assert.equal(title(), 'Yasak Ocak'); assert.ok(at('kirilim-infaz').disabled); assert.deepEqual(app.all('span').filter(n => /ember/.test(n.className)).length, 2, 'kese ve açık parçanın bedeli');
  at('kir-namlu').onclick(); assert.equal(s.kirilim.kademe.namlu, 1); at('kirilim-infaz').onclick(); assert.equal(s.kirilim.secim.namlu, 'infaz'); at('kirilim-yanki').onclick(); assert.equal(s.kirilim.secim.namlu, 'yanki');
  for (const p of parts.slice(1)) { assert.ok(!at(`kir-${p}`), 'kapalı parçanın kırılımı yazmaz'); at(`parca-${p}`).onclick(); assert.ok(!at(`kir-${p}`).disabled); at(`kir-${p}`).onclick(); } assert.deepEqual(Object.values(s.kirilim.kademe), [1, 1, 1, 1, 1]); assert.ok(at('kir-zirh').disabled);
});
