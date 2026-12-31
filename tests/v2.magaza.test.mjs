/* ============================================================================
 * tests/v2.magaza.test.mjs — Mağaza, Online kapısı ve seçim kartının sözü: hiçbiri satış, ağ veya kayıt işi yapmaz; Online 100. bölüm geçilince açılır.
 * Çalıştırma: node --test   (Tarayıcı açmaz; belge taklittir, kurulan öğeler okunur ve tıklanır.)
 * ==========================================================================*/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLOSED, GOODS, ONLINE_AT, SOON, STORE_OPEN, onlineOpen } from '../v2/js/core/goods.js';
import { freshSave } from '../v2/js/core/save.js';
import { testSave } from '../v2/js/core/testbed.js';

/* ==================== TAKLİT BELGE ==================== */
class Node {
  constructor(tag = '') { Object.assign(this, { tag, kids: [], attrs: {}, dataset: {}, className: '', own: '', style: { vars: {}, setProperty(k, v) { this.vars[k] = v; } } }); this.classList = { toggle() {}, add() {}, remove() {} }; }
  set textContent(t) { this.own = String(t); this.kids = []; } get textContent() { return this.own + this.kids.map(k => (typeof k === 'string' ? k : k.textContent)).join(''); }
  append(...list) { this.kids.push(...list); for (const k of list) if (k instanceof Node) k.up = this; } replaceChildren(...list) { this.kids = []; this.own = ''; this.append(...list); } remove() { if (this.up) this.up.kids = this.up.kids.filter(k => k !== this); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return this.attrs[k] ?? null; } addEventListener() {} removeEventListener() {} focus() {} contains() { return false; } getContext() { return {}; } getBoundingClientRect() { return { top: 0, bottom: 0, left: 0, right: 0 }; }
  all() { return this.kids.flatMap(k => (k instanceof Node ? [k, ...k.all()] : [])); } find(k) { return this.all().find(n => n.dataset.k === k); } querySelector() { return null; } querySelectorAll() { return []; }
  click() { for (let n = this; n; n = n.up) n.onclick?.({ target: this }); }
  showModal() { this.open = true; } close(v) { this.returnValue = v; this.open = false; this.onclose(); }
}
const app = new Node('app'), toastEl = new Node('toast'), body = new Node('body'), touched = [];
Object.assign(globalThis, { HTMLDialogElement: Node, document: { body, activeElement: null, documentElement: new Node(), getElementById: id => (id === 'app' ? app : id === 'toast' ? toastEl : null), createElement: t => new Node(t), createElementNS: (_, t) => new Node(t), querySelector: () => null, addEventListener() {} } });
globalThis.window ??= { scrollTo() {}, matchMedia: () => ({ matches: false }), addEventListener() {} }; globalThis.window.scrollTo ??= () => {};
for (const k of ['fetch', 'XMLHttpRequest', 'PaymentRequest', 'localStorage']) Object.defineProperty(globalThis, k, { configurable: true, get() { touched.push(k); return undefined; } });

const { createMarket } = await import('../v2/js/market.js'), { showHome } = await import('../v2/js/shell/home-screen.js'), { ICON_NAMES } = await import('../v2/js/shell/icons.js'), { heroCards } = await import('../v2/js/lines.js'), { keeperOf } = await import('../v2/js/shell/scene-screen.js');
const read = f => readFileSync(new URL(`../v2/js/${f}`, import.meta.url), 'utf8'), popup = () => body.kids.find(n => n.className === 'ask'), at = n => testSave(freshSave(1), { bolum: n, kahraman: 'alaz' });
const shut = async () => { popup().all().find(n => n.tag === 'button').click(); await null; assert.equal(popup(), undefined, 'pencere kapanmadı'); };

/* ==================== MAĞAZA ==================== */
test('Mağaza etkin değildir: dört ürünün hiçbiri güç satmaz, düğmesi sönüktür, karta dokunmak yalnızca bilgi verir', async () => {
  assert.equal(STORE_OPEN, false); assert.deepEqual(GOODS.map(x => x.id), ['reklamsiz', 'destekci', 'izler', 'atmosfer']); for (const x of GOODS) { assert.ok(ICON_NAMES.includes(x.ico), x.ico); assert.deepEqual(Object.keys(x).sort(), ['ad', 'alt', 'icinde', 'ico', 'id', 'ne'], 'fiyat, güç veya bedel alanı yoktur'); assert.doesNotMatch(`${x.ad} ${x.ne}`, /hasar|can\b|altın (kazan|ver)|güç|₺|TL/i); }
  let page = null; createMarket({ visit(show) { page = show; }, onBack() {} }).open(); assert.equal(typeof page, 'function', 'geri tuşu sayfayı bilir'); assert.match(app.textContent, new RegExp(`Mağaza${CLOSED}`)); const saved = JSON.stringify(at(50));
  for (const x of GOODS) {
    const buy = app.find(`urun-${x.id}`); assert.equal(buy.attrs['aria-disabled'], 'true'); assert.equal(buy.textContent, SOON);
    for (const spot of [buy, buy.up]) { spot.click(); assert.ok(popup().open); assert.match(popup().textContent, new RegExp(`^${x.ad.replace('/', '\\/')}${SOON}.*henüz etkin değil`)); assert.equal(popup().all().filter(n => n.tag === 'button').length, 1, 'satın alma düğmesi yoktur'); await shut(); }
  }
  assert.equal(JSON.stringify(at(50)), saved); assert.deepEqual(touched, [], 'ağa, ödemeye veya depoya dokunuldu'); for (const f of ['market.js', 'core/goods.js', 'shell/store-screen.js']) assert.doesNotMatch(read(f).replace(/\/\*[\s\S]*?\*\//g, ''), /persist|fetch|http|PaymentRequest|supabase|\baltin\s*[-+]?=/i, f);
});

/* ==================== ONLINE ==================== */
test('Online: 100. bölüm geçilene dek kilitli, geçilince "Yakında"; kayıt değişince menü anında yenilenir', async () => {
  const market = createMarket({ visit() {}, onBack() {} }), home = showHome({ loops: 'Kayıp Döngüler', onLoops() {}, onGuide() {}, onSound() {}, onSettings() {}, headOf: () => null });
  const draw = s => { home.show({ gold: 0, shards: 0, founder: false, title: '', act: '', range: '', rooms: [], quests: null, notice: '', onRoad() {}, main: { text: '', note: '', run() {} }, doors: [], shop: market.door(), online: market.online(s) }); return app.find('online'); };
  assert.equal(ONLINE_AT, 100); assert.deepEqual([0, 1, 99, 100, 101, 1000].map(enBolum => onlineOpen({ enBolum })), [false, false, false, true, true, true]);
  for (const [bolum, open] of [[99, false], [100, false], [101, true], [100, false], [102, true]]) { // Admin'in seçtiği, sıradaki bölümdür: 101, yüzüncünün geçildiği demektir
    const s = at(bolum), b = draw(s); assert.equal(s.enBolum, bolum - 1); assert.equal(b.textContent, open ? 'Online — Yakında' : 'Online — 100. Bölümü Geçince Açılır'); assert.equal(/ shut/.test(b.className), !open); toastEl.textContent = ''; b.click();
    if (open) { assert.match(popup().textContent, /^OnlineYakındaSıralama ve çevrimiçi arena yakında/); await shut(); } else { assert.equal(popup(), undefined); assert.match(toastEl.textContent, /100\. bölümü geçince açılır/); }
  }
  assert.match(read('lobby.js'), /shop: market\.door\(\), online: market\.online\(s\)/); assert.equal(app.find('magaza').textContent, 'Mağaza — Yakında'); assert.deepEqual(touched, []);
});

/* ==================== SEÇİM KARTI ==================== */
test('seçim kartı yalındır: canlı görsel, ad, stil, simge ve tırnak içindeki tek söz; mekanik anlatmaz', () => {
  const SAY = { alaz: ['Alaz', 'Kor Kesimi', 'Ağır inerim. Çelik bir kez konuştuysa ikincisine gerek kalmaz.'], sera: ['Sera', 'Gümüş Akış', 'Bana yetişemeyen kılıç, beni kesemez.'] };
  for (const h of heroCards()) {
    assert.deepEqual(Object.keys(h).sort(), ['ad', 'emblem', 'id', 'soz', 'stil']); assert.deepEqual([h.ad, h.stil, h.soz], SAY[h.id]);
    const canvas = new Node('canvas'), parts = keeperOf({ ...h, face: { canvas } }); assert.deepEqual(parts.map(p => p.tag), ['span', 'b', 'i', 'q'], 'söz q öğesindedir: tırnağı tarayıcı koyar'); assert.equal(parts.map(p => p.textContent).join('|'), `|${SAY[h.id].join('|')}`); assert.ok(parts[0].kids.includes(canvas)); assert.ok(parts[2].all().some(n => n.src?.includes(h.emblem)));
  }
});
