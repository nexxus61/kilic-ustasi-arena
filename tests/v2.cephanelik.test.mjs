/* ============================================================================
 * tests/v2.cephanelik.test.mjs — Rünler ile Tılsım ve Ulti sayfaları: her kayıtta kurulur, her düğmesine basılır.
 * Çalıştırma: node --test   (Küçük bir sahte sayfa kullanır; ağa çıkmaz.)
 * ==========================================================================*/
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
  scrollTo() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), devicePixelRatio: 1, innerWidth: 390, innerHeight: 844, addEventListener() {}, removeEventListener() {},
  ResizeObserver: class { observe() {} disconnect() {} }, Path2D: class { addPath() {} }
});

const { createArsenal } = await import('../v2/js/arsenal.js');
const { freshSave } = await import('../v2/js/core/save.js');
const { ELEMENTS } = await import('../v2/js/core/runes.js');
const { CHARMS } = await import('../v2/js/core/charms.js');
const { ULTIS } = await import('../v2/js/core/ulti.js');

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
const live = () => app.all('button').filter(b => b.onclick && !b.disabled);

/* ==================== TESTLER ==================== */
for (const page of ['openRunes', 'openBoons']) for (const [name, make] of Object.entries(SAVES)) {
  test(`${page}: "${name}" kaydıyla açılır ve her düğmesi çalışır`, () => {
    const save = make(); open(page, save); const count = live().length; assert.ok(count >= 5, `${count} düğme`);
    for (let i = 0; i < count; i++) { live()[i]?.onclick(); assert.ok(live().length >= 5, `${i}. düğmeden sonra sayfa boş`); }
  });
}
test('takılı yuvada ikon çizilir, boş yuvada delik kalır', () => {
  const save = SAVES['tek rün takılı'](); open('openRunes', save);
  const holes = app.all('svg').filter(n => /hole/.test(n.attrs.class ?? n.className ?? '')).length, runes = app.all('button').filter(b => /slot-pick/.test(b.className)); assert.equal(runes.length, 3); assert.equal(holes, 1);
});
