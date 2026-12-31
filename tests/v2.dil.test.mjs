/* ============================================================================
 * tests/v2.dil.test.mjs — İki dil: sözlükler ve hikâye bire bir eş mi, açılışta hangi dil seçilir, dil oyun açıkken değişince her şey yeni dili söyler mi?
 * ==========================================================================*/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { OUTPUT, PACK, readPack, readWords } from './v2.paket.mjs';
import { HOME, LANGS, addWords, detect, isLang, known, lang, live, locale, onLang, percent, setLang, txt } from '../v2/js/core/i18n.js';
import { SCHEMA, freshSave, openSave, resetSave } from '../v2/js/core/save.js';
import { chooseHero, endingShelf } from '../v2/js/core/story.js';
import { FIGHTER_KITS } from '../v2/js/core/fighter-kits.js';
import { ROLES } from '../v2/js/core/tuning.js';
import { HAZARDS } from '../v2/js/core/hazards.js';
import { SHELVES } from '../v2/js/core/showcase.js';
import { testSave } from '../v2/js/core/testbed.js';
import * as TR_KANON from '../v2/data/story/kanon.js';
import * as EN_KANON from '../v2/data/story/en/kanon.js';
import { BOOK_EN } from '../v2/data/i18n/islev-en.js';

globalThis.document ??= { getElementById: () => null, querySelector: () => null, createElement: () => ({}), createElementNS: () => ({}) }; // kabuk, yüklenirken yalnızca sayfadaki yerini arar
const lines = await import('../v2/js/lines.js'), { AGE_NAMES } = await import('../v2/js/lore.js'), { BOOK, LAYERS } = await import('../v2/js/atlas/functions.js');
const v2 = new URL('../v2/', import.meta.url), read = f => readFileSync(new URL(f, v2), 'utf8'), sorted = a => [...a].sort();
const walk = d => readdirSync(new URL(d, v2), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
const inBoth = fn => { for (const id of LANGS) { setLang(id); fn(id); } setLang(HOME); };
/* Yer tutucular: {ad} ve {ad|tekil|çoğul}; çoğul yazımı dilden dile değişebilir, adlar değişemez. */
const holes = t => sorted(new Set([...t.matchAll(/\{(\w+)(?:\|[^{}]*)?\}/g)].map(m => m[1])));
/* İngilizce metinde kalabilecek Türkçe harfler: dil seçicinin kendi adı ve geliştiricinin adı */
const TURKISH = /[çğışöüÇĞİŞÖÜ]/, sayTr = t => t.replaceAll('Türkçe', '').replaceAll('Hüseyin Kadıoğlu', '');

/* ==================== KAPSAMA ==================== */
for (const name of ['', 'motor']) test(`sözlük${name && ` (${name})`}: en ve tr aynı anahtarları taşır; boş söz, bozuk yer tutucu ve İngilizcede kalmış Türkçe yoktur`, () => {
  const en = readWords('en', name), tr = readWords('tr', name); assert.ok(Object.keys(tr).length > 1500);
  assert.deepEqual(Object.keys(tr).filter(k => !(k in en)), [], 'en.json\'da eksik'); assert.deepEqual(Object.keys(en).filter(k => !(k in tr)), [], 'tr.json\'da eksik');
  for (const k of Object.keys(tr)) {
    for (const [id, w] of [['tr', tr[k]], ['en', en[k]]]) { assert.ok(typeof w === 'string' && w.trim(), `${id} ${k}: boş`); assert.equal((w.match(/\{/g) || []).length, (w.match(/\}/g) || []).length, `${id} ${k}: açık kalan ayraç`); }
    assert.deepEqual(holes(en[k]), holes(tr[k]), `${k}: yer tutucu`); assert.doesNotMatch(sayTr(en[k]), TURKISH, `${k}: ${en[k]}`);
    assert.deepEqual([/^\s/.test(en[k]), /\s$/.test(en[k])], [/^\s/.test(tr[k]), /\s$/.test(tr[k])], `${k}: baştaki veya sondaki boşluk`);
  }
});
/* İki ağacı birlikte gezer: aynı alan, aynı uzunluk, aynı sayı; metinde aynı yer tutucular. */
function twin(tr, en, at, keep) {
  assert.equal(Array.isArray(en) ? 'dizi' : en === null ? 'boş' : typeof en, Array.isArray(tr) ? 'dizi' : tr === null ? 'boş' : typeof tr, at);
  if (tr && typeof tr === 'object') { const a = Object.keys(tr), b = Object.keys(en), list = /^kanon.*\.metin\.\d+$/.test(at) && !Array.isArray(tr); /* kanonda madde listesinin alan adı da sözdür */ if (list) assert.equal(b.length, a.length, at); else assert.deepEqual(b, a, `${at}: alanlar`); a.forEach((k, i) => twin(tr[k], en[b[i]], `${at}.${k}`, keep)); return; }
  if (typeof tr !== 'string') return assert.equal(en, tr, at);
  if (keep.test(at)) return assert.equal(en, tr, `${at}: kimlik değişmez`);
  assert.equal(!!en.trim(), !!tr.trim(), `${at}: boş metin`); assert.deepEqual(holes(en), holes(tr), `${at}: yer tutucu`); assert.doesNotMatch(en, TURKISH, `${at}: ${en}`);
}
const ID = /\.(id|mode|visual|sfx|hero|choice|emblem|key|state|phase|trigger|musicCue|music|version|kim|an|icin|alt_id|controlledBy|position)$/;
for (const name of Object.values(PACK)) test(`hikâye: ${name}.json'un İngilizcesi aynı şemadadır; {OYUNCU} ve {ORTAK} yerindedir`, () => {
  const tr = readPack(name), en = readPack(name, 'en'); twin(tr, en, name, ID);
  const count = (o, w) => JSON.stringify(o).split(w).length - 1; for (const w of ['{OYUNCU}', '{ORTAK}']) assert.equal(count(en, w) > 0, count(tr, w) > 0, w);
});
test('hikâyenin öteki havuzları ve Admin\'in kanon özeti de iki dilde eştir', async () => {
  for (const f of ['caglar', 'anilar', 'lobi']) { const key = f.toUpperCase(), [tr, en] = [(await import(`../v2/data/story/${f}.js`))[key], (await import(`../v2/data/story/en/${f}.js`))[key]]; assert.equal(en.length, tr.length); twin(tr, en, f, /\.(id|an|icin|ani)$|\.(satir|alaz|sera)\.\d+\.0$/); }
  twin(TR_KANON.KANON, EN_KANON.KANON, 'kanon', /\.id$/);
});
test('Motor Odası\'nın her dosyası ve işlevi İngilizce de anlatılır; kod defterinde olmayan cümle yoktur', () => {
  setLang('tr'); const files = Object.keys(BOOK), ids = files.flatMap(f => Object.keys(BOOK[f].islev)), said = files.flatMap(f => [BOOK[f].ad, BOOK[f].ne, ...Object.values(BOOK[f].islev)]); setLang(HOME);
  assert.deepEqual(sorted(Object.keys(BOOK_EN.dosya)), sorted(files)); assert.deepEqual(sorted(Object.keys(BOOK_EN.islev)), sorted(ids)); assert.deepEqual(Object.keys(BOOK_EN.katman), Object.keys(LAYERS));
  for (const [id, w] of Object.entries(BOOK_EN.islev)) { assert.ok(w.trim(), id); assert.doesNotMatch(sayTr(w), TURKISH, id); } const now = files.flatMap(f => [BOOK[f].ad, BOOK[f].ne, ...Object.values(BOOK[f].islev)]); assert.equal(now.length, said.length); assert.ok(now.filter((w, i) => w === said[i]).length < 5);
});
test('üretilen dosyalar JSON\'larla bire bir aynıdır (yenilemek için: node tests/v2.paket.mjs)', () => { for (const [path, make] of Object.entries(OUTPUT)) assert.equal(read(`data/${path}`), make(), path); });

test('koddaki her anahtar sözlükte vardır; sözlükte kullanılmayan anahtar durmaz', () => {
  const words = { ...readWords('tr'), ...readWords('tr', 'motor') }, code = walk('js/').filter(f => f.endsWith('.js') && f !== 'js/atlas/calls.js').map(f => [f, read(f).replace(/\/\*[\s\S]*?\*\//g, '')]), used = new Set(), parts = [];
  for (const [f, src] of code) {
    for (const m of src.matchAll(/(?<![\w$])txt\(\s*'([^']+)'/g)) { assert.ok(m[1] in words, `${f}: ${m[1]}`); used.add(m[1]); }
    for (const m of src.matchAll(/(?<![\w$])txt\(\s*`([^`]+)`/g)) { const shape = new RegExp(`^${m[1].split(/\$\{[^}]*\}/).map(s => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('[^.]+')}$`), hit = Object.keys(words).filter(k => shape.test(k)); assert.ok(hit.length, `${f}: ${m[1]}`); hit.forEach(k => used.add(k)); }
    parts.push(...[...src.matchAll(/'([\w.-]+\.[\w.-]+)'/g)].map(m => m[1]));
  }
  for (const p of parts) used.add(p); assert.deepEqual(Object.keys(words).filter(k => !used.has(k)), []);
});
test('ekrana çıkan yazı kodda durmaz: Türkçe harfli metin yalnızca sözlükte, hikâyede ve işlev defterindedir', () => {
  /* Bunlar söz değildir: dilin kendi adı, ad temizleme ve Türkçe büyük harf kuralı, Türkçe ek seçimi */
  const spared = { 'js/atlas/functions.js': 1, 'js/atlas/calls.js': 1 };
  for (const f of walk('js/').filter(f => f.endsWith('.js') && !spared[f])) {
    const src = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
    for (const m of src.matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)) { const w = m[1] ?? m[2].replace(/\$\{[^}]*\}/g, ''); assert.ok(!/[çğışöüÇĞİŞÖÜ]\p{L}|\p{L}[çğışöüÇĞİŞÖÜ]/u.test(sayTr(w)), `${f}: ${w.slice(0, 80)}`); }
  }
});

/* ==================== AÇILIŞ DİLİ ==================== */
test('dil algılama: seçim yoksa cihazın birincil dili Türkçe ise tr, her başka durumda en', () => {
  assert.equal(HOME, 'en'); assert.deepEqual(LANGS, ['en', 'tr']);
  for (const list of [['tr-TR'], ['tr'], ['TR'], ['tr_TR'], ['tr-CY', 'en-US'], ['', 'tr-TR']]) for (const none of ['', null, undefined, 'de', 7]) assert.equal(detect(none, list), 'tr', JSON.stringify([none, list]));
  for (const list of [['en-US'], ['en-GB'], ['de-DE'], ['fr-FR'], ['ja-JP'], ['en-US', 'tr-TR'], ['trv'], ['trx-TR'], [], [''], [undefined], [null], null, undefined, 'tr', {}]) assert.equal(detect('', list), 'en', JSON.stringify(list));
});
test('dil önceliği: elle seçilen dil cihazın dilini ezer', () => {
  for (const list of [['tr-TR'], ['en-US'], ['de-DE'], [], undefined]) for (const id of LANGS) assert.equal(detect(id, list), id);
  const main = read('js/main.js'); assert.match(main, /setLang\(detect\(chosen\(\), navigator\.languages/); assert.match(main, /store\.settings\.set\('dil', id\)/); assert.match(main, /dilTercihi = id/);
});
test('kayıt: dilTercihi yalnızca elle seçilince vardır; açılışta ve sıfırlamada korunur, bozuğu düşer, şema değişmez', () => {
  const s = freshSave(1); assert.ok(!('dilTercihi' in s)); assert.equal(SCHEMA, 13); const back = x => openSave(JSON.parse(JSON.stringify(x))).save;
  assert.ok(!('dilTercihi' in back(s)));
  for (const id of LANGS) { const x = { ...s, dilTercihi: id }; assert.equal(back(x).dilTercihi, id); assert.equal(resetSave(back(x), 2).dilTercihi, id); }
  for (const bad of ['de', '', 5, null, { a: 1 }]) assert.ok(!('dilTercihi' in back({ ...s, dilTercihi: bad })), String(bad));
});

/* ==================== CANLI GEÇİŞ ==================== */
test('söz: yer tutucu, çoğul, yüzde ve sayı iki dilde işler; eksik anahtar sessizce İngilizceye düşer', () => {
  addWords('en', { 'deneme.tek': 'Only {n} {n|shard|shards} left for {OYUNCU}, {yok}' }); addWords('tr', { 'deneme.tr': 'x' });
  inBoth(id => { assert.equal(lang(), id); assert.equal(txt('deneme.tek', { n: 1, OYUNCU: '$& Işıl' }), 'Only 1 shard left for $& Işıl, {yok}'); assert.equal(txt('deneme.tek', { n: 0, OYUNCU: 'A' }), 'Only 0 shards left for A, {yok}'); assert.equal(txt('hic.yok'), 'hic.yok'); });
  assert.ok(known('deneme.tek', 'en') && !known('deneme.tek', 'tr')); setLang('tr'); assert.deepEqual([percent(5), (1234.5).toLocaleString(locale())], ['%5', '1.234,5']); setLang('en'); assert.deepEqual([percent(5), (1234.5).toLocaleString(locale())], ['5%', '1,234.5']);
  let told = 0; const off = onLang(() => told++); assert.equal(setLang('en'), false); assert.equal(setLang('fr'), false); assert.ok(setLang('tr')); off(); setLang('en'); assert.equal(told, 1); assert.ok(isLang('en') && !isLang('de'));
  let made = 0; const t = live(() => (made++, { ad: lang() })); assert.equal(t.ad + t.ad, 'enen'); assert.equal(made, 1, 'dil değişmeden yeniden kurulmaz'); setLang('tr'); assert.equal(t.ad, 'tr'); setLang('en');
});
test('canlı geçiş: çağlar, tehlikeler, rakipler, stiller, unvanlar ve hikâye sayfa yenilenmeden yeni dili söyler', () => {
  const s = testSave(freshSave(1), { bolum: 1000, kahraman: 'alaz', son: 'affet' });
  const say = () => [...AGE_NAMES, ...Object.values(HAZARDS).map(h => h.ad), ...Object.values(ROLES).filter(r => !r.duel).map(r => r.ad), FIGHTER_KITS.alaz.stil, FIGHTER_KITS.sera.pasif.ad, SHELVES.unvan.liste.merhametli.ad, endingShelf(s)[0].son, lines.lobbyText(s).label, lines.bossLine(s, 100, 'entry').text, JSON.stringify(lines.scriptOf(s, 'ihanet500')), JSON.stringify(lines.sealCards(s)), ...lines.PROLOGUE, lines.RESET.step1Title];
  setLang('tr'); const tr = say(); setLang('en'); const en = say(); setLang('tr'); assert.deepEqual(say(), tr); setLang('en'); assert.deepEqual(say(), en);
  assert.equal(en.length, tr.length); en.forEach((w, i) => { if (w) assert.notEqual(w, tr[i], w); assert.doesNotMatch(w, TURKISH); assert.doesNotMatch(w, /\{(OYUNCU|ORTAK|STAGE)\}/); }); assert.ok(en.includes('Lava Fissure') && tr.includes('Lav Yarığı')); assert.ok(en.includes('Ember Cleave'));
});
test('İngilizce hikâyede adlar yerine oturur: oyuncu, ortak ve dört final', () => {
  setLang('en'); for (const hero of ['alaz', 'sera']) { const s = testSave(freshSave(1), { bolum: 999, kahraman: hero, son: '' }); for (const id of ['ihanet500', 'lobi501', 'yuzlesme750', 'giris1000', 'son-affet', 'son-infaz', 'son-muhurle', 'son-reddet']) { const w = JSON.stringify(lines.scriptOf(s, id)); assert.doesNotMatch(w, /\{[A-Z]+\}|undefined/); assert.doesNotMatch(w, TURKISH); assert.ok(w.length > 200, id); } }
  const named = freshSave(1); chooseHero(named, 'alaz', 'Mira'); named.enBolum = 500; assert.match(JSON.stringify(lines.scriptOf(named, 'ihanet500')), /Mira/);
});
