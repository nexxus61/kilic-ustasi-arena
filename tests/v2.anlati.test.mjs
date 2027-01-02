/* ============================================================================
 * tests/v2.anlati.test.mjs — Hikâyenin ekrana çıkan yüzü: paket, adlar, sığınak, konuşma havuzu, fısıltılar, boss bantları, Yemin, raf ve Test Modu.
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { packText } from './v2.paket.mjs';
import { freshSave, openSave, resetSave } from '../v2/js/core/save.js';
import { EMBLEMS, ENDINGS, HEROES, LOBBIES, SHARDS, bossAt, chooseEnding, chooseHero, lobbyOf, nameClash, oathState, stranded } from '../v2/js/core/story.js';
import { ULTIS } from '../v2/js/core/ulti.js';
import { TEST_PURSE, testSave } from '../v2/js/core/testbed.js';
import { BANNER_AT, BANNER_MS, CHOICE, LOBBY_LIST, LOOPS, PROLOGUE, RESET, WHISPERS, banterPool, bossLine, clashText, fill, heroCards, lobbyText, oathText, replaysOf, sealShelf, shardsOf, speak, wakeText, whisperOf } from '../v2/js/lines.js';

const v2 = new URL('../v2/', import.meta.url), read = f => readFileSync(new URL(f, v2), 'utf8'), copy = x => JSON.parse(JSON.stringify(x));
const at = (n, hero = 'alaz', son = '') => testSave(freshSave(1), { bolum: n, kahraman: hero, son });
const clean = (t, why) => { assert.ok(typeof t === 'string' && t.trim(), why); assert.doesNotMatch(t, /[{}<>]|undefined|null/, `${why}: ${t}`); };

/* ==================== PAKET ==================== */
test('paket.js, JSON dosyalarından üretilenle bire bir aynıdır; onu yalnızca lines.js okur', () => {
  assert.equal(read('data/story/paket.js'), packText()); assert.equal(read('data/story/paket-en.js'), packText('en'));
  const walk = d => readdirSync(new URL(d, v2), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
  assert.deepEqual(walk('js/').filter(f => /paket(-en)?\.js'/.test(read(f))), ['js/lines.js']);
});
test('beş simge optimize WebP dosyasıdır; ekran onlara yalnızca shell/emblem.js ile ulaşır', () => {
  const files = readdirSync(new URL('assets/emblems/', v2)); assert.deepEqual(files.sort(), Object.values(EMBLEMS).map(x => `${x}.webp`).sort());
  for (const f of files) { const url = new URL(`assets/emblems/${f}`, v2), b = readFileSync(url); assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP'); assert.ok(statSync(url).size < 100 * 1024, f); }
  const users = ['js/', 'js/shell/', 'js/view/'].flatMap(d => readdirSync(new URL(d, v2)).filter(f => f.endsWith('.js')).map(f => d + f)).filter(f => /assets\/emblems\/\$|\.webp/.test(read(f).replace(/\/\*[\s\S]*?\*\//g, ''))); assert.deepEqual(users, ['js/shell/emblem.js']);
});

/* ==================== AÇILIŞ ==================== */
test('açılış: iki kahramanın kartı, tek seferlik ad ve kilit; ortağın adı hiçbir yazılışla alınamaz', () => {
  PROLOGUE.forEach(t => clean(t, 'açılış')); for (const t of [CHOICE.title, CHOICE.note, CHOICE.name.lockWarning, CHOICE.name.confirmButton]) clean(t, 'seçim');
  assert.deepEqual(heroCards().map(h => [h.id, h.emblem]), [['alaz', EMBLEMS.alaz], ['sera', EMBLEMS.sera]]);
  for (const [id, h] of Object.entries(HEROES)) {
    const es = HEROES[h.es].ad; clean(clashText(id), id); assert.ok(clashText(id).includes(es));
    for (const typed of [es, es.toUpperCase(), ` ${es.toLowerCase()}  `]) { assert.ok(nameClash(id, typed), typed); const s = freshSave(1); assert.equal(chooseHero(s, id, typed), false); assert.equal(s.hikaye.seciliKarakter, null); }
    assert.equal(nameClash(id, h.ad), false); const s = freshSave(1); assert.ok(chooseHero(s, id, 'Deniz')); assert.equal(chooseHero(s, h.es, 'Başka'), false); assert.deepEqual([s.hikaye.seciliKarakter, s.hikaye.oyuncuAdi, s.hikaye.oyuncuAdiKilitli], [id, 'Deniz', true]); assert.deepEqual(openSave(copy(s)).save, s);
  }
});
test('hikâyeden önceki ilerlemiş kayıt yarım taşınmaz; sıfırlama iki adım sorar ve kahramanı da siler', () => {
  const old = freshSave(1); assert.equal(stranded(old), false); old.enBolum = 40; assert.ok(stranded(old)); chooseHero(old, 'sera'); assert.equal(stranded(old), false);
  const fresh = resetSave(old, 2); assert.equal(fresh.hikaye.seciliKarakter, null); assert.equal(fresh.enBolum, 0);
  for (const k of ['settingsButton', 'step1Title', 'step1Body', 'step1Confirm', 'step2Title', 'step2Body', 'step2Confirm']) clean(RESET[k], k);
  const main = read('js/main.js'); assert.match(main, /ask\(RESET\.step1Title[^)]*\) \|\| !await ask\(RESET\.step2Title/); assert.match(main, /stranded\(save\)[^\n]*setAside\(\)/);
});

/* ==================== SIĞINAK ==================== */
test('sığınağın altı hâli vardır; ihanet izlenmeden ne sığınak ne mühür değişir', () => {
  assert.deepEqual(LOBBY_LIST.map(x => x[0]), LOBBIES); assert.equal(LOBBIES.length, 6);
  for (const son of ['', ...Object.keys(ENDINGS)]) { const s = at(600, 'alaz', son), t = lobbyText(s); assert.equal(lobbyOf(s), son ? `final_${son}` : 'bos'); assert.equal(oathState(s), son === 'affet' ? 'onarilmis' : 'kirik'); clean(t.label, son); clean(t.atmosphere, son); }
  const s = at(500); assert.deepEqual([lobbyOf(s), oathState(s)], ['sicak', 'tam']); s.enBolum = 500; s.hikaye.kitap = 2; s.hikaye.lobiDurumu = 'bos'; s.hikaye.kopru = true; assert.deepEqual([lobbyOf(s), oathState(s)], ['sicak', 'tam']); assert.deepEqual(banterPool(s), []);
});
test('konuşma: havuz bitmeden söz tekrar etmez, boşta sözün arasında 3–5 oda vardır, adlar yerine oturur', () => {
  for (const hero of Object.keys(HEROES)) for (const n of [20, 200, 400, 470, 520, 700, 900]) {
    const s = at(n, hero), heard = []; s.hikaye.sohbet.kalan = 0; const pool = banterPool(s).length; assert.ok(pool > 0, `${n}`);
    for (let i = 0; i < pool; i++) { const x = speak(s, '', () => 0.4); assert.ok(x, `${hero} ${n} ${i}`); heard.push(x.id); assert.ok(s.hikaye.sohbet.kalan >= 3 && s.hikaye.sohbet.kalan <= 5); assert.equal(speak(s), null, 'ara verilmeden konuşuldu'); s.hikaye.sohbet.kalan = 0; for (const l of x.lines) { clean(l.text, x.id); if (l.kim === 'ortak') { assert.equal(l.ad, HEROES[HEROES[hero].es].ad); assert.ok(n <= 500, 'boş sığınakta ortak konuşmaz'); } } }
    if (n !== 470) assert.equal(new Set(heard).size, pool, `${hero} ${n}`);
    assert.deepEqual(openSave(copy(s)).save.hikaye.sohbet, s.hikaye.sohbet);
  }
  for (const an of ['demirci', 'kostum', 'yenilgi', 'ayna']) { const s = at(an === 'ayna' ? 200 : 100); s.hikaye.sohbet.kalan = 5; assert.ok(speak(s, an), an); }
  for (const son of Object.keys(ENDINGS)) { const s = at(1000, 'sera', son); s.hikaye.sohbet.kalan = 0; const told = speak(s); assert.ok(told, son); assert.ok(told.lines.every(l => l.kim !== 'ortak'), 'ortak sahnede değildir'); if (son === 'affet') assert.ok(told.lines.some(l => l.kim === 'yanki' && l.ad === HEROES.alaz.ad), 'sesi adıyla duyulur'); assert.equal(wakeText(s), ''); }
  const s = freshSave(1); assert.equal(speak(s), null); chooseHero(s, 'sera', 'Deniz'); assert.equal(fill('{OYUNCU} {ORTAK} {sen} {sevgili}', s), 'Deniz Alaz Deniz Alaz');
});

/* ==================== FISILTI, BANT, YEMİN ==================== */
test('on iki sistemin fısıltısı 300 öncesi, sonrası ve 501 sonrası ayrıdır', () => {
  assert.equal(WHISPERS.length, 12); for (const w of WHISPERS) { const all = [at(100), at(400), at(600)].map(s => whisperOf(s, w)); all.forEach(t => clean(t, w)); assert.equal(new Set(all).size, 3, w); }
  const used = ['workshop', 'wardrobe', 'arsenal', 'duel-room', 'quests', 'showroom', 'lobby'].map(f => read(`js/${f}.js`)).join('\n'); for (const w of WHISPERS) assert.ok(used.includes(`'${w}'`), `${w} hiçbir ekranda görünmüyor`);
  assert.equal(wakeText(at(300)), ''); for (const k of [0, 0.5, 0.99]) clean(wakeText(at(600), () => k), 'uyanış');
});
test('on yedi büyük boss bantla konuşur; 500, 750 ve 1000 sahnelidir', () => {
  const all = Array.from({ length: 20 }, (_, i) => (i + 1) * 50); assert.deepEqual(BANNER_AT, all.filter(n => ![500, 750, 1000].includes(n))); assert.ok(BANNER_MS >= 2500 && BANNER_MS <= 3000);
  for (const n of BANNER_AT) for (const an of ['entry', 'defeat']) { const x = bossLine(at(n), n, an); clean(x.text, `${n} ${an}`); assert.equal(x.ad, bossAt(n), String(n)); assert.equal(x.ms, BANNER_MS); }
  for (const n of [1, 10, 500, 750, 1000]) assert.equal(bossLine(at(n), n, 'entry'), null);
});
test('Yemin her ultiyi üç hâlde giydirir; gölge yalnızca yemin sağlamken gelir', () => {
  for (const hero of Object.keys(HEROES)) for (const u of Object.keys(ULTIS)) {
    const [tam, kirik, yeni] = [at(300, hero), at(600, hero), at(1000, hero, 'affet')].map(s => oathText(s, u)); for (const o of [tam, kirik, yeni]) for (const k of ['yemin', 'ad', 'alt', 'soz']) clean(o[k], `${u} ${k}`);
    assert.deepEqual([tam.golge, kirik.golge, yeni.golge], [HEROES[hero].es, '', HEROES[hero].es]); assert.deepEqual([tam.emblem, kirik.emblem, yeni.emblem], [EMBLEMS.tam, EMBLEMS.kirik, EMBLEMS.onarilmis]); assert.equal(tam.alt, ULTIS[u].ad);
  }
  assert.match(read('js/lobby.js'), /if \(used && oathState\(s\) !== 'tam' && !hikaye\.yalnizUlti\) \{ hikaye\.yalnizUlti = true; persist\(\); return null; \}/, 'ilk yalnız ulti sessizdir');
});

/* ==================== KAYIP DÖNGÜLER, RAF ==================== */
test('Kayıp Döngüler: on kırık eşiğinde açılır, kilitlisi sözünü vermez; yalnızca izlenmiş sahne yeniden izlenir', () => {
  assert.equal(Object.keys(SHARDS).length, 10); const s = at(700), list = shardsOf(s); assert.equal(list.length, 10);
  for (const x of list) { assert.equal(x.open, s.enBolum >= x.bolum); clean(x.ad, x.id); if (x.open) clean(x.text, x.id); else { assert.equal(x.text, ''); assert.ok(x.ad.includes(x.bolum)); } }
  assert.ok(shardsOf(at(400)).every(x => !x.open)); assert.ok(shardsOf(at(1000)).every(x => x.open)); assert.deepEqual(replaysOf(at(400)), []);
  const end = at(1000, 'sera', 'infaz'); assert.deepEqual(replaysOf(end).map(x => x.id), ['ihanet500', 'lobi501', 'yuzlesme750', 'final1000', 'son-infaz']); assert.deepEqual(replaysOf(at(760)).map(x => x.id), ['ihanet500', 'lobi501', 'yuzlesme750']); replaysOf(end).forEach(x => clean(x.ad, x.id)); clean(LOOPS.title, 'ad');
});
test('final sonrası fısıltılar ekrandakiyle çelişmez: sönen sığınaktan ve gölgesiz ultiden söz edilmez', () => {
  for (const id of Object.keys(ENDINGS)) { const s = at(1000, 'alaz', id); assert.equal(whisperOf(s, 'siginak_yenilgi'), '', id); assert.equal(whisperOf(s, 'ulti') === '', id === 'affet', id); for (const w of WHISPERS) if (!['siginak_yenilgi', 'ulti'].includes(w)) clean(whisperOf(s, w), w); }
  for (const n of [100, 400, 600]) assert.ok(whisperOf(at(n), 'siginak_yenilgi'));
});
test('çağ kapısı ve anı kartı: Esc atlar, atlanan da görülmüş sayılır', async () => {
  const made = []; globalThis.document = { body: { append(n) { made.push(n); } }, activeElement: null, getElementById: () => ({}), createElement: () => node(), createElementNS: () => node(), documentElement: node() }; globalThis.window ??= { matchMedia: () => ({ matches: false }) };
  function node() { const n = { dataset: {}, style: { setProperty() {} }, classList: { add() {}, remove() {}, toggle() {} }, lastChild: {}, append() {}, prepend() {}, replaceChildren() {}, setAttribute() {}, removeAttribute() {}, focus() {}, remove() {}, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} }; return n; }
  const { createScenes } = await import('../v2/js/scenes.js'), s = at(101); s.hikaye.sahne.cag2 = false; let wrote = 0, went = 0;
  const run = createScenes({ getSave: () => s, persist() { wrote++; }, audio: { play() {} }, director: { active: () => false }, visit() {} }); run.interlude('temiz', 100)(() => went++); const box = made.at(-1); assert.ok(box, 'kart açılmadı'); assert.ok(run.active()); assert.equal(wrote, 0);
  box.onkeydown({ key: 'Escape', stopPropagation() {}, preventDefault() {} }); assert.equal(run.active(), false); assert.deepEqual([wrote, went, s.hikaye.sahne.cag2], [1, 1, true]);
});
test('Son Mühür rafı seçimden önce hiç yoktur; sonra bir yol açık, üçü kalıcı kapalıdır', () => {
  assert.equal(sealShelf(at(1000)), null); assert.equal(sealShelf(at(100)), null);
  for (const id of Object.keys(ENDINGS)) { const s = at(1000, 'alaz', id), { title, items } = sealShelf(s); clean(title, 'raf'); assert.equal(items.length, 4); assert.deepEqual(items.filter(x => x.on).map(x => x.id), [id]); for (const x of items) { for (const k of ['ad', 'yol', 'badge', 'text']) clean(x[k], x.id); assert.equal(x.ad, ENDINGS[x.id].odul.giysi[1]); } for (const other of Object.keys(ENDINGS)) assert.equal(chooseEnding(s, other), false); }
});

/* ==================== TEST MODU ==================== */
test('Test Modu kopyayla çalışır: gerçek kayda dokunmaz, istenen odaya gelir, güçler o bölümün sınırını aşmaz', () => {
  const real = freshSave(1); chooseHero(real, 'sera', 'Deniz'); real.enBolum = 12; const was = JSON.stringify(real);
  for (const n of [1, 5, 10, 11, 250, 500, 501, 750, 1000, 5000, -3]) for (const tam of [false, true]) { const s = testSave(real, { bolum: n, tam }), want = Math.max(1, Math.min(1000, n)); assert.equal(s.enBolum, want - 1); assert.equal(s.altin, TEST_PURSE); assert.equal(s.hikaye.seciliKarakter, 'sera'); assert.equal(openSave(copy(s)).durum, 'tamam'); }
  assert.equal(JSON.stringify(real), was); assert.equal(testSave(real, { bolum: 3, son: 'infaz' }).hikaye.finalSecimi, 'infaz');
  assert.match(read('js/main.js'), /if \(!real[^\n]*store\.save|!real[^\n]*store\.save/, 'deneme kaydı saklanmaz');
});
