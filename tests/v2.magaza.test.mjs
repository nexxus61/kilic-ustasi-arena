/* ============================================================================
 * tests/v2.magaza.test.mjs — Mağaza, Online kapısı ve seçim kartının sözü: hiçbiri satış, ağ veya kayıt işi yapmaz; Online 100. bölüm geçilince açılır.
 * Çalıştırma: node --test   (Tarayıcı açmaz; belge taklittir, kurulan öğeler okunur ve tıklanır.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLOSED, FRAMES, GOODS, ONLINE_AT, SHOP, SOON, STORE_OPEN, THEMES, onlineOpen } from '../v2/js/core/goods.js';
import { gearOf } from '../v2/js/core/gear.js';
import { PREMIUM, SHELVES, styleOf } from '../v2/js/core/showcase.js';
import { CREST, TRACE, sparkBy } from '../v2/js/view/styles.js';
import { GARB } from '../v2/js/view/garb.js';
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

const { createMarket } = await import('../v2/js/market.js'), { kitLook, roomLook, setKeeping, wear, worn } = await import('../v2/js/fitting.js'), { showHome } = await import('../v2/js/shell/home-screen.js'), { ICON_NAMES } = await import('../v2/js/shell/icons.js'), { heroCards } = await import('../v2/js/lines.js'), { keeperOf } = await import('../v2/js/shell/scene-screen.js');
const read = f => readFileSync(new URL(`../v2/js/${f}`, import.meta.url), 'utf8'), popup = () => body.kids.find(n => n.className === 'ask'), at = n => testSave(freshSave(1), { bolum: n, kahraman: 'alaz' });
const shut = async () => { popup().all().find(n => n.tag === 'button').click(); await null; assert.equal(popup(), undefined, 'pencere kapanmadı'); };

/* ==================== MAĞAZA ==================== */
test('Mağaza etkin değildir: bedel ve bonus alanı taşımaz, düğmesi sönüktür ve yalnızca bilgi verir; Canlı Önizle çalışır', async () => {
  assert.equal(STORE_OPEN, false); assert.deepEqual(SHOP.map(s => [s.id, s.liste.length]), [['konfor', 3], ['izler', 12], ['zirhlar', 4], ['siginak', 7]]); assert.equal(new Set(GOODS.map(x => x.id)).size, 26);
  for (const name of ['Reklamları Kaldır', '47. Döngü Kurucu Paketi', 'Usta Dizilim Yuvaları', 'Kor Yağmuru İzi', 'Altın Kintsugi İzi', 'Hiçlik Alevi', 'Süpernova', 'Ejder Nefesi', 'Gök Kırığı', 'Anka', 'Hükümdar Tacı', 'Ejder Gözü', 'Yaşayan Efsane', 'Kılıçların Efendisi', 'Tutulmanın Varisi', 'Kül Göçebesi Seti', 'Karanlık Saray Muhafızı Seti', 'Ay Işığı Düellocusu Seti', 'Obsidyen Mühür Kılıcı', 'Yağmurlu Gece Sığınağı', 'Kanlı Ay Ocağı', 'Altın Şafak Harabeleri', 'Kor Alevi Çerçevesi', 'Buz Kristali Çerçevesi', 'Kintsugi Altını Çerçevesi', 'Son Vuruş Efekt Paketi']) assert.ok(GOODS.some(x => x.ad === name), name);
  for (const x of GOODS) { assert.ok(ICON_NAMES.includes(x.ico), x.ico); for (const k of Object.keys(x)) assert.ok(['ad', 'alt', 'dene', 'icinde', 'ico', 'id', 'ne', 'one'].includes(k), `${x.id}: fiyat, güç veya bedel alanı yoktur (${k})`); for (const k of Object.keys(x.dene || {})) assert.ok(['iz', 'parilti', 'giysi', 'kilic', 'tema', 'cerceve', 'vurus', 'unvan', 'amblem', 'yuva'].includes(k), k); assert.doesNotMatch(`${x.ad} ${x.ne} ${x.icinde.join(' ')}`, /hasar|can\b|altın (kazan|ver)|güç|₺|\btl\b/i); }
  let page = null; createMarket({ visit(show) { page = show; }, onBack() {} }).open(); assert.equal(typeof page, 'function', 'geri tuşu sayfayı bilir'); assert.match(app.textContent, new RegExp(CLOSED())); assert.equal(app.find('odul-altinZinciri'), undefined, 'kaydı olmayan yerde zincir kurulmaz'); let seen = 0;
  for (const shelf of SHOP) {
    app.find(`raf-${shelf.id}`).click();
    for (const x of shelf.liste) {
      const buy = app.find(`urun-${x.id}`), look = app.find(`bak-${x.id}`); assert.equal(buy.attrs['aria-disabled'], 'true'); assert.equal(buy.textContent, SOON()); assert.equal(!!look, x.id !== 'reklamsiz', x.id);
      buy.onclick({ target: buy }); assert.ok(popup().open); assert.ok(popup().textContent.startsWith(`${x.ad}${SOON()}`), x.ad); assert.match(popup().textContent, /henüz etkin değil/); assert.equal(popup().all().filter(n => n.tag === 'button').length, 1, 'satın alma düğmesi yoktur'); await shut();
      if (look) { look.onclick({ target: look }); assert.equal(popup(), undefined); assert.match(app.find(`raf-${shelf.id}`).up.up.up.textContent, new RegExp(x.ad)); assert.match(app.find(`bak-${x.id}`).up.up.className, / on/); seen++; }
    }
  }
  assert.equal(seen, 25); assert.equal(worn(), null, 'prova sayfadan dışarı taşmaz'); assert.deepEqual(touched, [], 'ağa, ödemeye veya depoya dokunuldu');
  for (const f of ['market.js', 'fitting.js', 'core/goods.js', 'shell/store-screen.js']) assert.doesNotMatch(read(f).replace(/\/\*[\s\S]*?\*\//g, ''), /persist|fetch|http|PaymentRequest|supabase|\baltin\s*[-+]?=/i, f);
});
test('Mağaza görünüşü savaşın takımında yalnızca çizimin okuduğu alanlara girer; Admin anahtarı kapanınca söner', () => {
  const kit = { ...gearOf(at(200)), style: styleOf(at(200)) }; assert.equal(kitLook(kit, null), kit); assert.equal(roomLook(null), null);
  for (const x of GOODS.filter(x => x.dene)) { const { style: a, kilic: k, ...one } = kitLook(kit, x.dene), { style: b, kilic: l, ...two } = kit; assert.deepEqual(one, two, x.id); }
  wear({ iz: 'kor' }); assert.equal(worn(), null, 'anahtar kapalıyken hiçbir şey giyilmez'); setKeeping(true); wear({ iz: 'hiclik' }); wear({ giysi: 'kulGocebesi' }); assert.deepEqual(worn(), { iz: 'hiclik', giysi: 'kulGocebesi' }); setKeeping(false); assert.equal(worn(), null);
});
test('her ürünün çizimi vardır; premium ürünün her parçası Vitrin\'in premium satırıdır ve bonusu oradan okunur', () => {
  for (const { dene } of GOODS) { if (!dene) continue; if (dene.iz) assert.ok(TRACE[dene.iz], dene.iz); if (dene.amblem) assert.ok(CREST[dene.amblem], dene.amblem); if (dene.unvan) assert.ok(SHELVES.unvan.liste[dene.unvan], dene.unvan); if (dene.parilti) assert.ok(sparkBy(dene.parilti), dene.parilti); if (dene.tema) assert.ok(THEMES[dene.tema]); if (dene.cerceve) assert.ok(FRAMES[dene.cerceve]); if (dene.giysi) assert.ok(Object.hasOwn(GARB, dene.giysi), dene.giysi); }
  for (const x of SHOP[1].liste) { const [kind] = Object.keys(x.dene), id = x.dene[kind], row = SHELVES[kind].liste[id]; assert.equal(row.magaza, x.id); assert.equal(row.nadir, PREMIUM); assert.equal(row.ad, x.ad); }
});

test('günlük zincirler yalnızca ilk raftadır; adımı, ödülü ve sıçramayı gösterir, kese üstte durur, kapıdaki söz zincirle değişir', () => {
  const s = at(300), ran = []; s.altin = 1234; s.reklam.sayac.altinZinciri = 4; const ads = { chain: id => ({ k: id, para: 'altin', ad: id, at: 4, of: 10, off: false, text: 'İzle', note: '+5', steps: Array.from({ length: 10 }, (_, i) => ({ no: i + 1, kac: `${i * 7}`, big: i % 5 === 4, is: i < 4 ? 'al' : i === 4 ? 'sira' : '' })), run: async () => { ran.push(id); } }) };
  const market = createMarket({ visit() {}, onBack() {}, getSave: () => s, ads }); market.open(); const links = app.all().filter(n => n.tag === 'li' && /\b(al|sira)\b/.test(n.className)); assert.equal(links.length, 10); assert.equal(links.filter(n => /sira big/.test(n.className)).length, 2); assert.match(app.textContent, /4 \/ 10/); assert.ok(app.find('kazan-altin') && app.find('kazan-kirik'));
  app.find('odul-altinZinciri').click(); assert.deepEqual(ran, ['altinZinciri']); app.find('raf-izler').click(); assert.equal(app.find('odul-altinZinciri'), undefined); assert.equal(market.door().note, 'Günlük Ödül'); Object.assign(s.reklam.sayac, { altinZinciri: 10, kirikZinciri: 3 }); assert.equal(market.door().note, SOON());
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
