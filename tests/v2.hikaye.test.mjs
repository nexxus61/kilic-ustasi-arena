/* ============================================================================
 * tests/v2.hikaye.test.mjs — Hikâye temeli: kayıt alanları ve taşınması, sahne tetikleri, dövüş kontratı, metin ve müzik klasörleri.
 * Çalıştır: node --test   (Kurallar: v2/STORY.md)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { PROLOGUE, SCORE, isStaged } from '../v2/js/lines.js';
import { BETRAYAL, advanceStory, atGate, crossGate, BOOKS, ENDINGS, EPOCHS, HEROES, LAST_SEAL, LOVER_AT, MEMORIES, MUSIC, NAME, PHASES, SCENES, THRONE, bossAt, chooseEnding, chooseHero, cleanName, cleanStory, dueMemory, dueScene, endingShelf, epochOf, freshStory, namesOf, openMemory, phaseOf, previewStory, sceneReady, seeScene, storyOf } from '../v2/js/core/story.js';
import { FIGHTER_KITS, SHARED, oathOf } from '../v2/js/core/fighter-kits.js';
import { SCHEMA, freshSave, openSave, resetSave } from '../v2/js/core/save.js';
import { ARENA, FAIR, HERO, ROLES } from '../v2/js/core/tuning.js';
import { MAX_LEVEL, kitOf } from '../v2/js/core/forge.js';
import { BRANCHES, BRANCH_MAX } from '../v2/js/core/mastery.js';
import { SHELVES } from '../v2/js/core/showcase.js';
import { ULTIS, activeUlti } from '../v2/js/core/ulti.js';
import { gearOf, plainOf } from '../v2/js/core/gear.js';
import { chiefAt } from '../v2/js/core/bosses.js';
import { COSTUMES } from '../v2/js/core/costumes.js';
import { TIERS } from '../v2/js/core/duel.js';
import { OPEN, isBoss } from '../v2/js/core/road.js';
import * as sema from '../v2/data/story/sema.js';
import { LOBI } from '../v2/data/story/lobi.js';
import { CAGLAR } from '../v2/data/story/caglar.js';
import { ANILAR } from '../v2/data/story/anilar.js';
import { IPUCLARI } from '../v2/data/story/ipuclari.js';

globalThis.document ??= { getElementById: () => null, querySelector: () => null, createElement: () => ({}), createElementNS: () => ({}) }; // kabuk, yüklenirken yalnızca sayfadaki yerini arar
const { bossName, createScenes, linesOf, memoryOf } = await import('../v2/js/scenes.js');
const v2 = new URL('../v2/', import.meta.url), read = f => readFileSync(new URL(f, v2), 'utf8'), copy = x => JSON.parse(JSON.stringify(x));
const near = (a, b, why) => assert.ok(Math.abs(a - b) < 1e-9, `${why}: ${a} ≠ ${b}`);
/* n bölümü geçmiş, kahramanını seçmiş kayıt. Yol 100'de bittiği için ilerisi yalnızca bellekte kurulur. */
const at = (n, story = {}) => { const s = freshSave(1); s.enBolum = n; chooseHero(s, 'alaz'); Object.assign(s.hikaye, story); return s; };
const repair = (n, raw) => { const s = freshSave(1); s.enBolum = n; cleanStory(s, raw); return s.hikaye; };

/* ==================== KAYIT ==================== */
test('kayıt: yeni kayıtta hikâye boştur; istenen alanların hepsi vardır', () => {
  const h = freshSave(1).hikaye; assert.deepEqual(h, freshStory());
  assert.deepEqual([h.seciliKarakter, h.oyuncuAdi, h.oyuncuAdiKilitli, h.kitap, h.lobiDurumu, h.acilanAnilar, h.finalSecimi, h.sahne.ihanet500, h.sahne.lobi501], [null, '', false, 1, 'sicak', [], null, false, false]);
  assert.equal(openSave(copy(freshSave(1))).durum, 'tamam'); assert.notEqual(freshStory().sahne, freshStory().sahne);
});
test('kayıt: şema 6 ve öncesi ilerlemesiyle taşınır, hikâyesiz gelir; ikinci açılışta onarım istemez', () => {
  const old = freshSave(7, { kurucu: true }); Object.assign(old, { altin: 640, enBolum: 57, kirik: 9, kosu: { bolum: 58, can: 0.4 } }); old.demirci.seviye.namlu = 8; old.demirci.odenen.namlu = 236; old.ayna.gecti = 2; old.kostum.seviye.gece = 2; old.gunluk.toplam = 4; delete old.hikaye;
  for (const v of [3, 4, 5, 6]) {
    const o = openSave({ ...copy(old), v }); assert.equal(o.durum, 'yukseldi', String(v)); assert.equal(o.save.v, SCHEMA); assert.deepEqual(o.save.hikaye, freshStory());
    assert.deepEqual([o.save.altin, o.save.enBolum, o.save.kurucu, o.save.kosu, o.save.demirci.seviye.namlu], [640, 57, true, old.kosu, 8]);
    assert.deepEqual(openSave(copy(o.save)), { durum: 'tamam', save: o.save, sorunlar: [] });
  }
  const { hikaye, v, sicil, ...rest } = openSave({ ...copy(old), v: 6 }).save, { v: six, sicil: none, ...was } = old; assert.deepEqual(rest, was); assert.deepEqual([sicil.zafer, sicil.buyuk, sicil.ayna, none.zafer], [57, 1, 2, 0]); // şema 6'nın hiçbir alanı değişmez
  assert.equal(openSave({ v: SCHEMA + 1, hikaye }).durum, 'ileri');
});
test('kayıt: seçim, ad, görülen sahne ve Ayna kaydı aynen geri gelir; sıfırlayınca hikâye de başa döner', () => {
  const s = freshSave(1); s.enBolum = 42; assert.ok(chooseHero(s, 'sera', 'Işıl Öztürk')); assert.ok(seeScene(s, 'acilis')); s.hikaye.dna = { ornek: 12, atilSikligi: 0.4, donOrani: 0.7, mesafeTercihi: 0.1, ultiZamanlamasi: 1, komboDisiplini: 0.2, agresiflikBaskisi: 0.9, pasifUstaligi: 0.35, tehlikeRefleksi: 0.6 };
  const o = openSave(copy(s)); assert.equal(o.durum, 'tamam'); assert.deepEqual(o.save.hikaye, s.hikaye); assert.deepEqual(resetSave(s, 2).hikaye, freshStory());
});
test('kayıt: bozuk hikâye alanı yalnızca kendisi onarılır, ilerlemeye dokunmaz', () => {
  const s = at(20); s.altin = 55;
  for (const hikaye of [undefined, null, 5, 'x', [], { sahne: 'a', acilanAnilar: {}, dna: 3 }, { seciliKarakter: 'constructor', finalSecimi: 'toString', acilanAnilar: ['__proto__'], sahne: { __proto__: null, yok: true } }]) {
    const o = openSave({ ...copy(s), hikaye }); assert.equal(o.durum, 'onarildi'); assert.deepEqual(o.save.hikaye, freshStory()); assert.deepEqual([o.save.altin, o.save.enBolum], [55, 20]); assert.equal(openSave(copy(o.save)).durum, 'tamam');
  }
  const bad = openSave({ ...copy(s), hikaye: { ...copy(s.hikaye), kitap: 7, lobiDurumu: 'soguk', dna: { ornek: 1e99, atilSikligi: -9, donOrani: 'a', mesafeTercihi: 4 } } }).save.hikaye;
  assert.deepEqual([bad.seciliKarakter, bad.kitap, bad.lobiDurumu, bad.dna], ['alaz', 1, 'sicak', { ornek: 1e6, atilSikligi: 0, donOrani: 0.5, mesafeTercihi: 1, ultiZamanlamasi: 0.5, komboDisiplini: 0.5, agresiflikBaskisi: 0.5, pasifUstaligi: 0.5, tehlikeRefleksi: 0.5 }]);
});
test('kayıt: oyuncunun yetişmediği kitap, sahne, anı ve final alınmaz', () => {
  const all = { seciliKarakter: 'sera', kitap: 2, lobiDurumu: 'bos', acilanAnilar: Object.keys(MEMORIES), finalSecimi: 'affet', sahne: Object.fromEntries(Object.keys(SCENES).map(id => [id, true])) };
  const o = openSave({ ...copy(at(100)), hikaye: all }).save.hikaye; assert.deepEqual([o.kitap, o.lobiDurumu, o.acilanAnilar, o.finalSecimi, o.sahne.ihanet500, o.sahne.cag2], [1, 'sicak', [], null, false, true]);
  const mid = repair(700, all); assert.deepEqual([mid.kitap, mid.lobiDurumu, mid.acilanAnilar, mid.finalSecimi, mid.sahne.yuzlesme750, mid.sahne.cag8], [2, 'bos', ['elYazisi', 'dongu1', 'dongu14'], null, false, true]);
  const end = repair(THRONE, all); assert.equal(end.finalSecimi, 'affet'); assert.ok(Object.values(end.sahne).every(Boolean)); assert.equal(repair(THRONE, { ...all, finalSecimi: null }).sahne.final1000, false);
});
test('kayıt: kitap, sığınak ve ihanet bayrağı hiçbir kayıtta ayrışmaz', () => {
  for (const n of [0, 499, 500, 501, 1000]) for (const kitap of [1, 2, 'x']) for (const lobiDurumu of ['sicak', 'bos', 0]) for (const seen of [true, false]) {
    const h = repair(n, { kitap, lobiDurumu, sahne: { ihanet500: seen, lobi501: seen } }), two = n >= 500; // 500 zaferi kitabı kendisi çevirir
    assert.deepEqual([h.kitap, h.lobiDurumu, h.ihanetGecildi, h.sahne.ihanet500, h.sahne.lobi501], [two ? 2 : 1, two ? 'bos' : 'sicak', two, two, two && seen], `${n} ${kitap} ${lobiDurumu} ${seen}`);
  }
});

/* ==================== KAHRAMAN VE AD ==================== */
test('seçim: ad ve kahraman birlikte, bir kez kilitlenir; Sevgili öteki kahramandır ve adı değişmez', () => {
  assert.deepEqual([HEROES.alaz.ad, HEROES.sera.ad, HEROES.alaz.es, HEROES.sera.es], ['Alaz', 'Sera', 'sera', 'alaz']);
  const s = freshSave(); assert.deepEqual(namesOf(s), { sen: '', sevgili: '' }); assert.equal(chooseHero(s, 'yok'), false); assert.equal(chooseHero(s, '__proto__'), false); assert.equal(s.hikaye.oyuncuAdiKilitli, false);
  assert.ok(chooseHero(s, 'sera', '  Kor   Kızı ')); assert.deepEqual(namesOf(s), { sen: 'Kor Kızı', sevgili: 'Alaz' }); assert.equal(chooseHero(s, 'alaz', 'Başka'), false); assert.equal(namesOf(s).sen, 'Kor Kızı');
  const plain = freshSave(); chooseHero(plain, 'alaz'); assert.deepEqual(namesOf(plain), { sen: 'Alaz', sevgili: 'Sera' }); assert.equal(chooseHero(plain, 'alaz', 'Sonradan'), false);
});
test('ad: görünmez ve yön değiştiren karakter kalmaz, boyu sınırlıdır, iki kez temizlemek değiştirmez', () => {
  assert.equal(cleanName('A\u202Eli\u200B\n Can'), 'Ali Can'); assert.equal(cleanName('I\u0307pek'), '\u0130pek'); assert.equal(cleanName('\u3164\u2800'), ''); assert.equal(cleanName('{ORTAK}'), 'ORTAK', 'ham yer tutucu görünümü adda kalmaz'); assert.equal(cleanName('x'), ''); for (const v of [null, 5, {}, undefined]) assert.equal(cleanName(v), '');
  for (const t of ['a'.repeat(99), '⚔️'.repeat(30), `${'b'.repeat(19)} c`, '\uD800ab', 'e\u0301'.repeat(40)]) { const once = cleanName(t); assert.ok([...once].length <= NAME.max); assert.equal(cleanName(once), once); }
});

/* ==================== YOL VE SAHNELER ==================== */
test('yol: on çağ boşluksuz dizilir, her 50. bölümün bir büyük bossu vardır ve o bölüm gerçekten boss odasıdır', () => {
  assert.equal(EPOCHS.length, 10); EPOCHS.forEach((e, i) => { assert.deepEqual([e.no, e.ilk, e.son, e.kitap], [i + 1, i * 100 + 1, i * 100 + 100, i < 5 ? 1 : 2]); assert.equal(epochOf(e.ilk), e); assert.equal(epochOf(e.son), e); });
  const names = []; for (let n = 1; n <= THRONE; n++) { assert.equal(!!bossAt(n), n % 50 === 0, String(n)); if (bossAt(n)) { names.push(bossAt(n)); assert.ok(isBoss(n)); } }
  assert.equal(new Set(names).size, 20); assert.deepEqual([50, 100, BETRAYAL, 550, 950].map(bossAt), ['Zincirli Cellat', 'Pas Lordu Demirkıran', 'Mühür Bekçisi', 'Küllerin Muhafızı', 'Kusursuz Yankı']);
  for (const n of LOVER_AT) assert.match(bossAt(n), /Sevgilin/); assert.equal(bossAt(0), ''); assert.equal(bossAt(1050), '');
});
test('evre: sığınak konuşmaları 1, 151 ve 351. bölümde değişir; dördüncüsünü bölüm değil ihanet açar', () => {
  assert.deepEqual([0, 149, 150, 349, 350, 499, 500].map(n => phaseOf(at(n))), [1, 1, 2, 2, 3, 3, 3]); const s = at(500); seeScene(s, 'ihanet500'); assert.equal(phaseOf(s), PHASES.length + 1);
});
test('sahneler: yolun başından sonuna hepsi doğru yerde, bir kez ve sırayla oynar', () => {
  const s = freshSave(1), seen = [], memories = [], play = (an, n) => { for (let id; (id = dueScene(s, an, n));) { if (id === 'acilis') { assert.equal(seeScene(s, id), false); chooseHero(s, 'alaz'); } if (id === 'final1000') { assert.equal(seeScene(s, id), false); assert.ok(chooseEnding(s, 'reddet')); } assert.ok(seeScene(s, id)); seen.push(`${an}:${n || 0}:${id}`); } };
  play('secim');
  for (let n = 1; n <= THRONE; n++) { play('oda', n); play('esik', n); s.enBolum = n; play('temiz', n); for (let id; (id = dueMemory(s));) { assert.ok(openMemory(s, id)); assert.equal(openMemory(s, id), false); memories.push(`${n}:${id}`); } play('temiz'); play('lobi'); }
  assert.deepEqual(seen, ['secim:0:acilis', 'temiz:100:cag2', 'temiz:200:cag3', 'temiz:300:cag4', 'temiz:400:cag5', 'temiz:500:ihanet500', 'lobi:0:lobi501', 'temiz:600:cag7', 'temiz:700:cag8', 'oda:750:yuzlesme750', 'esik:750:kacis750', 'temiz:800:cag9', 'temiz:900:cag10', 'oda:1000:giris1000', 'esik:1000:faz1000', 'temiz:1000:final1000']);
  assert.deepEqual(memories, ['550:elYazisi', '650:dongu1', '700:dongu14', '850:dongu32', '900:dongu41']); assert.equal(seen.length, Object.keys(SCENES).length); assert.deepEqual(storyOf(s).sahneler, []);
});
test('ihanet: 500 geçilince kitap değişmez, sahne bitince kitap ve sığınak birlikte değişir; yarıda kalan sahne menüde yakalanır', () => {
  const s = at(499); assert.equal(dueScene(s, 'temiz', 499), ''); assert.equal(seeScene(s, 'ihanet500'), false); s.enBolum = 500;
  assert.deepEqual([s.hikaye.kitap, dueScene(s, 'lobi'), dueScene(s, 'temiz', 500), dueScene(s, 'temiz', 30), storyOf(s).bolum], [1, '', 'ihanet500', '', 500]);
  for (const id of ['cag2', 'cag3', 'cag4', 'cag5']) seeScene(s, id); assert.equal(dueScene(s, 'temiz'), 'ihanet500'); // oyun kapanıp açıldı
  assert.ok(seeScene(s, 'ihanet500')); assert.deepEqual([s.hikaye.kitap, s.hikaye.lobiDurumu, dueScene(s, 'lobi'), storyOf(s).bolum, storyOf(s).cag.ad], [2, 'bos', 'lobi501', 501, 'Kırık Eşik']); assert.ok(seeScene(s, 'lobi501')); assert.equal(dueScene(s, 'lobi'), '');
});
test('köprü: 500\'ün odası temizlenince kapı kayıtta hemen geçilir; ihanet borç kalır, sahne bitince kapanır', () => {
  const s = at(499); assert.ok(!atGate(s) && !crossGate(s)); s.enBolum = 500; assert.ok(atGate(s)); assert.ok(crossGate(s)); assert.ok(!atGate(s) && !crossGate(s));
  assert.deepEqual([s.hikaye.kitap, s.hikaye.lobiDurumu, s.hikaye.kopru, dueScene(s, 'temiz', 500)], [2, 'bos', true, 'ihanet500']); s.enBolum = 640; for (const id of ['cag2', 'cag3', 'cag4', 'cag5']) seeScene(s, id);
  const o = openSave(copy(s)); assert.equal(o.durum, 'tamam'); assert.equal(dueScene(o.save, 'temiz'), 'ihanet500'); assert.ok(seeScene(o.save, 'ihanet500')); assert.equal(o.save.hikaye.kopru, false); assert.equal(dueScene(o.save, 'temiz'), 'cag7'); assert.equal(openSave(copy(o.save)).save.hikaye.kopru, false);
});
test('köprü: bozuk alan onarılır; bayraksız ama 500\'ü aşmış kayıt ihaneti borçlu sayılır, birinci kitapta köprü yoktur', () => {
  const h = (n, raw) => { const x = repair(n, raw); return [x.kitap, x.kopru]; };
  assert.deepEqual([h(300, { kopru: true }), h(500, { kopru: true }), h(500, { kitap: 2 }), h(620, null), h(620, { kopru: 'evet', sahne: { ihanet500: true } }), h(620, { kopru: true, sahne: { ihanet500: true } })], [[1, false], [2, true], [2, true], [2, true], [2, false], [2, true]]);
  const old = copy(freshSave(1)); Object.assign(old, { v: 7, enBolum: 100, altin: 77 }); delete old.hikaye.kopru; delete old.kirilim; const o = openSave(old); assert.equal(o.durum, 'yukseldi'); assert.equal(o.save.hikaye.kopru, false); assert.deepEqual([o.save.enBolum, o.save.altin], [100, 77]);
  const mid = at(500); crossGate(mid); mid.kosu = { bolum: 503, can: 0.5 }; mid.enBolum = 502; assert.deepEqual(openSave(copy(mid)), { durum: 'tamam', save: mid, sorunlar: [] });
});
test('cinsiyet kayda yazılmaz: seçilen kahramandan okunur, Sevgili hep ötekidir', () => {
  assert.deepEqual([HEROES.alaz.cinsiyet, HEROES.sera.cinsiyet], ['erkek', 'kadin']); for (const h of Object.values(HEROES)) assert.notEqual(h.cinsiyet, HEROES[h.es].cinsiyet); assert.ok(!('cinsiyet' in freshStory()));
});
test('uçtan uca: 1000 bölüm ve dört finalin her biri kayıtta gidip gelir', () => {
  for (const id of Object.keys(ENDINGS)) { const s = at(500); crossGate(s); s.enBolum = THRONE; advanceStory(s); assert.equal(seeScene(s, 'final1000'), false); assert.ok(chooseEnding(s, id)); assert.ok(seeScene(s, 'final1000')); const o = openSave(copy(s)); assert.equal(o.durum, 'tamam'); assert.deepEqual(o.save, s); assert.equal(endingShelf(o.save).filter(x => x.durum === 'muhurlendi')[0].id, id); }
});
test('final: yalnızca 1000 geçilince, bir kez seçilir; dört unvan Vitrin rafındadır, giysilerin kimliği Kostümler ile çakışmaz', () => {
  const s = at(999, { kitap: 2 }); assert.equal(chooseEnding(s, 'affet'), false); s.enBolum = THRONE; assert.equal(chooseEnding(s, 'yok'), false); assert.ok(chooseEnding(s, 'affet')); assert.equal(chooseEnding(s, 'infaz'), false); assert.equal(s.hikaye.finalSecimi, 'affet');
  assert.deepEqual(Object.keys(ENDINGS), ['affet', 'infaz', 'muhurle', 'reddet']); const ids = Object.values(ENDINGS).flatMap(e => [e.odul.unvan[0], e.odul.giysi[0]]); assert.equal(new Set(ids).size, 8);
  for (const [final, { odul: { unvan: [id, ad], giysi: [suit] } }] of Object.entries(ENDINGS)) { const row = SHELVES.unvan.liste[id]; assert.deepEqual([row.ad, row.final], [ad, final]); assert.deepEqual(row.bonus, SHELVES.unvan.liste[ENDINGS.affet.odul.unvan[0]].bonus, 'karar güç kararı değildir'); assert.ok(!Object.hasOwn(COSTUMES, suit), suit); }
});
test('önizleme: istenen bölümün sahnesi bekler, öncekiler görülmüştür; gerçek kayıt bayt bayt aynı kalır', () => {
  const s = at(34), was = JSON.stringify(s);
  for (const [n, due] of [[0, 'acilis'], [100, 'cag2'], [BETRAYAL, 'ihanet500'], [501, 'lobi501'], [749, 'yuzlesme750 kacis750'], [THRONE - 1, 'giris1000 faz1000'], [THRONE, 'final1000']]) assert.equal(storyOf(previewStory(s, n)).sahneler.join(' '), due, String(n));
  const p = previewStory(s, 700, 'sera'); assert.deepEqual([p.hikaye.kitap, p.hikaye.acilanAnilar, storyOf(p).ani, storyOf(p).sevgili, storyOf(p).evre], [2, ['elYazisi', 'dongu1'], 'dongu14', 'Alaz', 4]);
  assert.equal(JSON.stringify(s), was); assert.equal(previewStory(s, NaN).enBolum, 0);
});

test('ihanet hiçbir gücü almaz: altın, Demirci, ulti ve bütün takım bire bir aynı kalır; yalnızca kimlikler döner', () => {
  const s = at(500); s.altin = 4321; s.kirik = 17; for (const p of Object.keys(s.demirci.seviye)) s.demirci.seviye[p] = MAX_LEVEL; s.demirci.damga.namlu = 'uzun'; s.ulti.acik = ['yargi']; s.ulti.secili = 'yargi'; s.ulti.altin.yargi = 3; s.ulti.kirik.yargi = 5;
  const rest = () => { const { hikaye, ...x } = s; return JSON.stringify(x); }, was = rest(), kit = JSON.stringify(gearOf(s)), power = activeUlti(s).power, warm = storyOf(s); assert.ok(seeScene(s, 'ihanet500')); const cold = storyOf(s);
  assert.equal(rest(), was); assert.equal(JSON.stringify(gearOf(s)), kit); assert.equal(activeUlti(s).power, power);
  assert.deepEqual([warm.ocak, warm.ceken, cold.ocak, cold.ceken], ['Demirci', 'sevgili', 'Yasak Ocak', 'muhur']); assert.deepEqual([BOOKS[1].lobi, BOOKS[2].lobi], [warm.lobi, cold.lobi]);
});
test('Son Mühür rafı: seçimden önce yoktur; sonra yalnızca seçilen yol açılır, üçü kalıcı kilitlidir', () => {
  assert.equal(LAST_SEAL(), 'Kırk Yedinci Döngü — Son Mühür');
  for (const mine of Object.keys(ENDINGS)) {
    const s = at(THRONE, { kitap: 2 }); assert.deepEqual(endingShelf(s), []); assert.ok(chooseEnding(s, mine)); const shelf = endingShelf(s); assert.deepEqual(shelf.map(x => x.id), Object.keys(ENDINGS));
    for (const x of shelf) { assert.equal(x.durum, x.id === mine ? 'muhurlendi' : 'secilmeyen'); assert.ok(x.unvan.length === 2 && x.giysi.length === 2); }
    for (const other of Object.keys(ENDINGS)) assert.equal(chooseEnding(s, other), false); assert.deepEqual(endingShelf(s), shelf);
  }
});

/* ==================== DÖVÜŞ KONTRATI ==================== */
const time = k => k.swing.reduce((t, c) => t + c.windup + c.active + c.recover, 0), total = (k, x) => k.swing.reduce((t, c) => t + c[x], 0), [alaz, sera] = [FIGHTER_KITS.alaz, FIGHTER_KITS.sera];
test('kontrat: iki stil aynı tavanı paylaşır: can, hız, ATIL, iyileşme, saniyedeki hasar ve denge', () => {
  assert.deepEqual(Object.keys(FIGHTER_KITS), Object.keys(HEROES)); assert.deepEqual([SHARED.can, SHARED.hiz, SHARED.iyilesme, SHARED.kalkan, SHARED.kritik], [HERO.hp, HERO.speed, HERO.heal, HERO.shield, HERO.crit]);
  const base = { swing: HERO.swing };
  for (const [id, k] of Object.entries(FIGHTER_KITS)) {
    assert.deepEqual([k.id, k.ad, k.es], [id, HEROES[id].ad, HEROES[id].es]); assert.equal(k.dash, HERO.dash); assert.ok(!['hp', 'speed', 'heal', 'shield', 'crit'].some(x => x in k), 'tavan stilin içinde yazılmaz');
    for (const x of ['dmg', 'poise']) near(total(k, x) / time(k), total(base, x) / time(base), `${id} ${x}`);
    near(k.pay.isabet * k.swing.length / time(k), SHARED.isabet, `${id} isabet`);
    for (const x of ['dmg', 'poise']) near(k.spin[x] * k.spin.tur, HERO.spin[x], `${id} DÖN ${x}`); for (const x of ['windup', 'active', 'recover', 'rest', 'reach', 'walk']) assert.equal(k.spin[x], HERO.spin[x]);
  }
  const stock = kitOf(); near(total(stock, 'dmg') / time(stock), SHARED.dps, 'bugünkü takım');
});
test('kontrat: stiller belgedeki gibi ayrışır; biçimleri motorun savuruşuyla aynıdır', () => {
  assert.deepEqual([alaz.swing.length, sera.swing.length, alaz.spin.tur, sera.spin.tur, sera.spin.push], [2, 3, 1, 2, 0]); const deg = c => Math.round(c.arc * 180 / Math.PI);
  assert.ok(alaz.swing.every(c => deg(c) === 140) && sera.swing.every(c => deg(c) === 95)); assert.ok(sera.swing.at(-1).reach > alaz.swing.at(-1).reach && sera.swing[0].reach > alaz.swing[0].reach); assert.ok(alaz.swing[0].dmg > Math.max(...sera.swing.map(c => c.dmg))); assert.ok(alaz.spin.push > 0);
  for (const k of [alaz, sera]) for (const c of k.swing) {
    assert.deepEqual(Object.keys(c).sort(), Object.keys(HERO.swing[0]).sort()); assert.ok(Object.values(c).every(v => Number.isFinite(v) && v > 0)); assert.ok(c.reach + c.step + HERO.r < FAIR, 'vuruş ekranın dışına yetişmez');
    assert.ok(c.recover > 0.1 && c.windup >= 0.04);
  }
  assert.ok(Object.isFrozen(alaz.swing[0]) && Object.isFrozen(SHARED)); assert.ok(ARENA.w > 0 && ROLES.hamleci.speed < SHARED.hiz);
});
test('kontrat: rün yuvası, pasif ve ulti iki kitapta da tanımlıdır; pasif gerçekten var olan haberleri bekler', () => {
  const told = new Set(readdirSync(new URL('js/core/', v2)).flatMap(f => [...read(`js/core/${f}`).matchAll(/\btell\(w, (?:\w+ \? '(\w+)' : )?'(\w+)'/g)].flatMap(m => [m[1], m[2]].filter(Boolean)))), names = [];
  for (const k of [alaz, sera]) {
    assert.equal(k.yuva.length, k.swing.length); assert.ok(k.yuva.every(i => i >= 0 && i < 3)); for (const e of [...k.pasif.dolar, ...k.pasif.siler]) assert.ok(told.has(e), e);
    names.push(k.yemin[1].ad, k.yemin[2].ad, k.pasif.ad); assert.ok(k.kilic[1] && k.kilic[2] && k.ses && k.iz);
  }
  assert.deepEqual(names, ['Tutulma Yarığı', 'Yalnız Kor', 'Kızgın Uç', 'Gümüş Kafes', 'Çatlak Hilal', 'Akış']); assert.equal(sera.pasif.yuk, 3); assert.equal(SHARED.hazirlik, 0.42);
});
test('Yemin: üç ultinin her birine giyilir; gölge yalnızca Birinci Kitap\'tadır, kimlik hiçbir sayı taşımaz', () => {
  for (const [id, k] of Object.entries(FIGHTER_KITS)) for (const ulti of Object.keys(ULTIS)) {
    const one = oathOf(id, 1, ulti), two = oathOf(id, 2, ulti); assert.deepEqual([one.yemin, one.muhur, one.golge, two.yemin, two.muhur, two.golge], ['İkili Yemin', 'tam', k.es, 'Kırık Yemin', 'kirik', '']);
    for (const x of [one, two]) { assert.equal(x.ulti, ulti); assert.equal(x.alt, ULTIS[ulti].ad); assert.ok(Object.values(x).flat().every(v => typeof v === 'string'), 'sayı yok'); } assert.notEqual(one.ad, two.ad); assert.notDeepEqual(one.renk, two.renk);
  }
});
test('hikâyeyi yalnızca yol, bosslar, kayıt, takım, Vitrin, kozmetik kostüm, başarım, profil, ikinci şans, Mağaza provası, Sonsuz Çember, görünen tavanı soran sayfalar, Sahne Yönetmeni ve Motor Odası okur; savaş döngüsü, çizim ve ekran okumaz', () => {
  const walk = d => readdirSync(new URL(d, v2), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
  const users = walk('js/').filter(f => !f.startsWith('js/atlas/') && /from '[^']*(story|fighter-kits)\.js'|data\/story/.test(read(f)) && !f.endsWith('core/story.js')); assert.deepEqual(users.sort(), ['js/atlas-admin.js', 'js/atlas-room.js', 'js/atlas-show.js', 'js/atlas-story.js', 'js/core/ads.js', 'js/core/bosses.js', 'js/core/endless-ending.js', 'js/core/endless.js', 'js/core/feats.js', 'js/core/fighter-kits.js', 'js/core/gear.js', 'js/core/lover.js', 'js/core/outfits.js', 'js/core/profile.js', 'js/core/road.js', 'js/core/save.js', 'js/core/showcase.js', 'js/core/testbed.js', 'js/director.js', 'js/duel-room.js', 'js/lines.js', 'js/lobby.js', 'js/lore.js', 'js/main.js', 'js/market.js', 'js/refuge.js', 'js/scenes.js', 'js/wardrobe.js']);
});

/* ==================== METİN VE MÜZİK ==================== */
const POOL = { lobi: LOBI, caglar: CAGLAR, anilar: ANILAR, ipuclari: IPUCLARI };
test('metinler: her satır şemaya uyar, kimlikler çekirdekte vardır, dosyalar kod ve import taşımaz', () => {
  const text = (t, where) => { assert.ok(typeof t === 'string' && t.trim() === t && t.length > 0 && t.length <= sema.LINE, where); assert.doesNotMatch(t.replace(/\{(sen|sevgili)\}/g, ''), /[{}<>]|\p{Extended_Pictographic}/u, where); };
  const KIND = { sayi: v => assert.ok(Number.isInteger(v)), metin: text, metinler: (v, w) => { assert.ok(Array.isArray(v), w); v.forEach(t => text(t, w)); }, konusma: (v, w) => { assert.ok(v.length > 0, w); for (const [who, t] of v) { assert.ok(sema.SPEAKERS.includes(who), w); text(t, w); } } };
  assert.deepEqual(Object.keys(POOL), Object.keys(sema.POOLS));
  for (const [name, rows] of Object.entries(POOL)) {
    const shape = sema.POOLS[name], ids = new Set(); assert.ok(rows.length > 0, name);
    for (const row of rows) {
      for (const key of Object.keys(row)) assert.ok(key in shape, `${name}: ${key} şemada yok`);
      for (const [key, type] of Object.entries(shape)) { const where = `${name}/${JSON.stringify(row).slice(0, 40)}/${key}`; if (type === 'kimlik') { assert.ok(!ids.has(row[key]) && row[key], where); ids.add(row[key]); } else if (key in row) KIND[type.replace('?', '')](row[key], where); else assert.ok(type.endsWith('?'), where); }
      if (row.icin) assert.ok(Object.hasOwn(HEROES, row.icin));
    }
  }
  for (const r of LOBI) assert.ok(r.evre >= 1 && r.evre <= PHASES.length + 1 && sema.MOMENTS.includes(r.an), r.id); for (const r of CAGLAR) assert.ok(EPOCHS.some(e => e.no === r.cag) && r.satir.length <= 2); for (const r of ANILAR) assert.ok(Object.hasOwn(MEMORIES, r.ani) && r.satir.length <= 2);
  for (const f of readdirSync(new URL('data/story/', v2))) { if (f.endsWith('.json') || f === 'en') continue; assert.ok(f.endsWith('.js') && (['sema.js', 'paket.js', 'paket-en.js', 'kanon.js'].includes(f) || Object.hasOwn(POOL, f.slice(0, -3))), f); assert.doesNotMatch(read(`data/story/${f}`).replace(/\/\*[\s\S]*?\*\//g, ''), /\bimport\b|=>|\bfunction\b/, f); }
});
test('eksik metin yok: her sahnenin, anının, finalin, yenilginin ve iki kahramanın sözü yazılmıştır; iki ad da söze doğru oturur', () => {
  for (const [hero, k] of Object.entries(HEROES)) {
    const s = freshSave(1); chooseHero(s, hero); const said = (list, why) => { assert.ok(list.length > 0, `${hero}: ${why}`); for (const [who, t] of list) assert.ok(sema.SPEAKERS.includes(who) && t.trim(), why); };
    for (const id of Object.keys(SCENES)) if (id !== 'acilis' && !isStaged(id)) said(linesOf(id), id); // ötekiler scenes.json'dadır (v2.sahne.test.mjs)
    assert.ok(PROLOGUE.length >= 2 && PROLOGUE.every(t => t.trim()), 'açılış pakettedir');
    for (const id of Object.keys(MEMORIES)) said(memoryOf(s, id), id);
    for (const evre of new Set([1, 100, 300, 501, 650, 900].map(n => { const x = at(n, { kitap: n > 500 ? 2 : 1 }); return phaseOf(x); }))) assert.ok(LOBI.some(x => x.evre === evre && x.an === 'yenilgi' && (!x.icin || x.icin === hero)), `yenilgi ${evre}`);
    s.enBolum = 760; s.hikaye.kitap = 2; const chief = chiefAt(THRONE), first = chiefAt(LOVER_AT[0]); assert.equal(bossName(s, chief), chief.ad); s.hikaye.sahne.ihanet500 = true; s.hikaye.kopru = true; assert.equal(bossName(s, chief), chief.ad, 'ihanet görülmeden tanınmaz'); s.hikaye.kopru = false;
    assert.equal(bossName(s, first), first.ad, '750\'de yüzü ancak karşılaşınca açılır'); s.hikaye.sahne.yuzlesme750 = true; assert.ok(bossName(s, first).includes(HEROES[k.es].ad)); assert.equal(bossName(s, chief), `Taçlı ${HEROES[k.es].ad}`); assert.equal(bossName(s, chiefAt(740)), chiefAt(740).ad);
  }
});
test('Sahne Yönetmeni: savaşın akışını yalnızca sırası gelen sahne keser; 500\'ün zaferi bir kez sessizdir', () => {
  const director = { active: () => false }, s = at(499), run = createScenes({ getSave: () => s, persist() {}, audio: { play() {} }, director, visit() {} }); let went = 0; run.gate(() => went++); assert.equal(went, 1, 'kahramanı olan doğruca savaşa girer'); assert.ok(s.hikaye.sahne.acilis);
  assert.equal(run.interlude('oda', 499), null); assert.equal(run.interlude('temiz', 499), null); assert.equal(run.hushed(499), false); s.enBolum = 500; advanceStory(s); assert.ok(run.hushed(500)); assert.equal(typeof run.interlude('temiz', 500), 'function'); assert.ok(seeScene(s, 'ihanet500')); assert.equal(run.hushed(500), false); assert.equal(run.interlude('temiz', 500), null);
  s.enBolum = 749; assert.equal(typeof run.interlude('oda', 750), 'function'); assert.equal(run.interlude('oda', 749), null); s.enBolum = 550; assert.equal(typeof run.interlude('temiz', 550), 'function', 'anı'); assert.ok(run.fallen()); assert.equal(run.active(), false);
  const none = freshSave(1), blank = createScenes({ getSave: () => none, persist() {}, audio: { play() {} }, director, visit() {} }); assert.equal(blank.fallen(), ''); assert.equal(blank.interlude('temiz', 1), null);
});
test('menü gösterimleri kahramanın yoluyla dövüşür: Demirci gösterimi savaştaki takımla aynı savuruşu taşır', () => {
  for (const id of Object.keys(HEROES)) { const s = freshSave(1); chooseHero(s, id); assert.deepEqual(plainOf(s).swing, gearOf(s).swing); assert.deepEqual(plainOf(s).spin, gearOf(s).spin); assert.equal(plainOf(s).pasif, gearOf(s).pasif); }
  for (const f of ['arsenal', 'wardrobe', 'workshop']) assert.doesNotMatch(read(`js/${f}.js`), /\bkitOf\(/, f);
});
test('ipuçları: on iki sistemin hepsi gerçek bir kayıt alanına bağlıdır, eşiğine yolda varılabilir', () => {
  assert.equal(IPUCLARI.length, 12); const save = freshSave(), most = { bolum: THRONE, seviye: MAX_LEVEL, puan: BRANCHES.length * BRANCH_MAX, kademe: TIERS.length };
  for (const c of IPUCLARI) { assert.ok(Object.hasOwn(save, c.alan), c.alan); assert.ok(c.esik > 0 && c.esik <= most[c.olcu], c.id); }
});
test('müzik: iki anın yeri hazırdır; klasöre yalnızca adı, türü ve boyu uyan dosya girer', () => {
  const { most, ...songs } = MUSIC, dir = new URL('assets/audio/', v2), note = read('assets/audio/README.md'); assert.deepEqual(Object.values(songs).map(s => s.bolum), [BETRAYAL, THRONE]); assert.deepEqual(Object.keys(songs), [SCORE.betrayal, SCORE.throne]); for (const id of Object.keys(songs)) assert.ok(note.includes(id));
  for (const f of readdirSync(dir)) { if (f === 'README.md') continue; const [, id] = /^([\w-]+)\.(ogg|mp3|webm)$/.exec(f) || []; assert.ok(id && Object.hasOwn(songs, id), f); assert.ok(statSync(new URL(f, dir)).size <= most, f); }
});
test('belge: STORY.md tablolardaki her kimliği anlatır', () => {
  const text = read('STORY.md'); for (const id of [...Object.keys(ENDINGS), ...Object.keys(freshStory()), 'ihanet500', 'lobi501', 'yuzlesme750', 'kacis750', 'giris1000', 'faz1000', 'final1000', 'acilis']) assert.ok(text.includes(id), id);
  for (const k of Object.values(FIGHTER_KITS)) for (const w of [k.ad, k.stil, k.simge.ad, k.yemin[1].ad, k.yemin[2].ad]) assert.ok(text.includes(w), w); for (const w of [LAST_SEAL(), 'Mühürlendi', 'Seçilmeyen Yol', BOOKS[2].ocak, 'Kırık Yemin Mührü']) assert.ok(text.includes(w), w); for (const e of EPOCHS) assert.ok(text.includes(e.ad), e.ad); for (const e of Object.values(ENDINGS)) for (const w of [e.son, e.odul.unvan[1], e.odul.giysi[1]]) assert.ok(text.includes(w), w);
  assert.ok(sceneReady(at(0), 'acilis'));
});
