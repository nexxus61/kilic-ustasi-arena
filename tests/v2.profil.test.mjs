/* ============================================================================
 * tests/v2.profil.test.mjs — Sekiz ölçütlü Savaş DNA'sı, Bilek Karnesi, sicil, başarımlar ve unvanlar, Oyuncu Profili, Online paketi ve ödüllü reklam.
 * Çalıştır: node --test   (Tarayıcı açmaz; reklam ağı taklittir. Kurallar: v2/ARCHITECTURE.md)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createBattle, revive, step } from '../v2/js/core/battle.js';
import { HABITS, HABIT_KEYS, freshDna, habitsOf, learn, percentOf } from '../v2/js/core/dna.js';
import { LOVER, loverOf } from '../v2/js/core/lover.js';
import { chiefAt } from '../v2/js/core/bosses.js';
import { CALIBRATE, STYLES, leading, readWrist, styleOfWrist } from '../v2/js/core/wrist.js';
import { FEATS, FEAT_IDS, FEAT_TITLES, GROUPS, MASK, badgeRank, bestBadges, earnFeats, featShown, featView, fillBadges, groupShown, scoreOf, setBadge, setFeat } from '../v2/js/core/feats.js';
import { BADGES, freshRecord, recordDuel, recordLoss, recordRoom, recordWave, reopenRoom, winRate } from '../v2/js/core/record.js';
import { PROFILE_VERSION, buildPlayerProfile, cardOf, exportOnlineProfilePayload, rivalCard } from '../v2/js/core/profile.js';
import { ADS, adFree, adLeft, boostGold, chainPrizes, chanceOpen, claimAid, claimBoost, claimChain, claimChance, claimSpark, claimSwap, forgeAid, freshAds, rollAds, sparkShards, watchAd } from '../v2/js/core/ads.js';
import { clockOf } from '../v2/js/core/day.js';
import { rollDaily, swapTask, taskDone } from '../v2/js/core/daily.js';
import { SHELVES, onShelf, pieceLock, titleOf, wearPiece } from '../v2/js/core/showcase.js';
import { frameOwned, setFrame } from '../v2/js/core/goods.js';
import { kitOf } from '../v2/js/core/forge.js';
import { FIGHTER_KITS } from '../v2/js/core/fighter-kits.js';
import { plainOf, gearOf } from '../v2/js/core/gear.js';
import { actGold, actPlan, lastAct } from '../v2/js/core/road.js';
import { SCHEMA, clearRoom, freshSave, openSave, resetSave } from '../v2/js/core/save.js';
import { testSave } from '../v2/js/core/testbed.js';

const copy = x => JSON.parse(JSON.stringify(x)), at = (bolum, more = {}) => testSave(freshSave(1), { bolum, kahraman: 'alaz', ...more }), late = () => at(1000, { son: 'affet' }), read = f => readFileSync(new URL(`../v2/js/${f}`, import.meta.url), 'utf8');
const fists = (more = {}) => { const h = { bas: {}, tut: {}, x: 0, y: 0, ...more }; return Object.assign(h, { move: () => ({ x: h.x, y: h.y }), held: k => !!h.tut[k], consume: k => { const on = !!h.bas[k]; h.bas[k] = false; return on; } }); };
/* Gerçek motorda bir oda; ölçümü, sonucu ve savaşı döner. each: her adımda basılanlar */
function room(input, { hero = 'alaz', sec = 9, plan = actPlan(3, 20, 21) } = {}) {
  const w = createBattle({ plan, kit: { ...kitOf(undefined, FIGHTER_KITS[hero]), hp: 1e6 }, seed: 4 }); let iz;
  for (let i = 0; i < 60 * 90 && !iz; i++) { input.each?.(w, i); step(w, input); iz = w.events.find(e => e.type === 'temiz')?.iz; if (iz) break; w.events.length = 0; if (i > sec * 60) for (const e of w.enemies) if (e.state === 'roam') e.hp = Math.min(e.hp, 1); }
  return { iz, w };
}
const press = more => fists({ tut: { vur: true }, ...more });

/* ==================== SAVAŞ DNA'SI ==================== */
test('DNA: sekiz ölçüt 0–1 arasındadır, aynı savaş aynı ölçümü verir ve yeni dördü gerçekten yapılanı okur', () => {
  assert.deepEqual(HABIT_KEYS, ['atilSikligi', 'donOrani', 'mesafeTercihi', 'ultiZamanlamasi', 'komboDisiplini', 'agresiflikBaskisi', 'pasifUstaligi', 'tehlikeRefleksi']);
  const go = () => room(press({ each(w) { const e = w.enemies.find(x => x.state !== 'dead'); if (e) { this.x = Math.sign(e.x - w.hero.x) * 0.6; this.y = Math.sign(e.y - w.hero.y) * 0.6; } } })).iz, hot = go(); assert.deepEqual(go(), hot);
  for (const [id, v] of Object.entries(hot)) assert.ok(v === null || v >= 0 && v <= 1, `${id}: ${v}`);
  const tap = room(fists({ each(w, i) { if (i % 90 === 0) this.bas.vur = true; const e = w.enemies.find(x => x.state !== 'dead'); if (e) { this.x = Math.sign(e.x - w.hero.x) * 0.6; this.y = Math.sign(e.y - w.hero.y) * 0.6; } } })).iz;
  assert.ok(hot.agresiflikBaskisi > tap.agresiflikBaskisi + 0.3, `${hot.agresiflikBaskisi} ${tap.agresiflikBaskisi}`); assert.ok(hot.komboDisiplini > (tap.komboDisiplini ?? 0) + 0.3, 'basılı tutan zinciri bitirir');
  const chase = tut => room(fists({ tut: { vur: tut }, each(w, i) { if (i % 150 === 0) this.bas.vur = true; const e = w.enemies.find(x => x.state !== 'dead'); if (e) { this.x = Math.sign(e.x - w.hero.x) * 0.6; this.y = Math.sign(e.y - w.hero.y) * 0.6; } } }), { hero: 'sera' }).iz.pasifUstaligi; assert.ok(chase(true) > chase(false) + 0.2, `Akış: ${chase(true)} ${chase(false)}`);
});
test('DNA: eski dört alışkanlıklı kayıt ölçtüklerini korur, yeni dördü nötr başlar; ilerleme ve öteki alanlar aynen kalır', () => {
  const old = at(320); delete old.sicil; delete old.reklam; old.v = 12; old.hikaye.dna = { ornek: 44, atilSikligi: 0.81, donOrani: 0.12, mesafeTercihi: 0.3, ultiZamanlamasi: 0.66 };
  const { durum, save } = openSave(copy(old)); assert.equal(durum, 'yukseldi'); assert.equal(save.v, SCHEMA); assert.deepEqual(save.hikaye.dna, { ...old.hikaye.dna, komboDisiplini: 0.5, agresiflikBaskisi: 0.5, pasifUstaligi: 0.5, tehlikeRefleksi: 0.5 });
  const { v, sicil, reklam, hikaye, ...rest } = save, { v: was, hikaye: before, ...kept } = old; assert.deepEqual(rest, kept); assert.deepEqual({ ...hikaye, dna: 0 }, { ...before, dna: 0 }); assert.deepEqual([sicil.zafer, sicil.buyuk], [319, 6]); assert.deepEqual(reklam, freshAds()); assert.equal(openSave(copy(save)).durum, 'tamam');
  assert.ok(learn(save.hikaye.dna, { atilSikligi: 0, komboDisiplini: 1, pasifUstaligi: null })); assert.ok(save.hikaye.dna.komboDisiplini > 0.5); assert.equal(save.hikaye.dna.pasifUstaligi, 0.5, 'yaşanmayan ölçüt katılmaz'); assert.equal(save.hikaye.dna.ornek, 45);
  assert.deepEqual(percentOf(freshDna()), Object.fromEntries(HABIT_KEYS.map(id => [id, 50])));
});
test('750 en baskın bir, 1000 en baskın iki alışkanlığa uyarlanır; seçim payı hiçbir hamlede %15\'ten çok kaymaz, hasar ve uyarı değişmez', () => {
  for (const [n, most] of [[750, 1], [1000, 2]]) for (const id of HABIT_KEYS) for (const v of [0, 1]) {
    const dna = { ...freshDna(), ornek: 50, [id === 'donOrani' ? 'atilSikligi' : 'donOrani']: 0.95, [id]: v }, l = loverOf(chiefAt(n), 'alaz', dna), bare = loverOf(chiefAt(n), 'alaz'); assert.equal(l.aliskanlik.length, most); assert.ok(l.aliskanlik.some(x => x.id === id)); assert.deepEqual(l.moves, bare.moves, 'hamlelerin hiçbir sayısı değişmez');
    const open = Object.keys(l.moves).filter(k => !(l.moves[k].from > 1)); for (const k of Object.keys(l.tart)) assert.ok(open.includes(k), `${id}: ${k} tek başına seçilemez`);
    /* O an seçilebilen her hamle kümesinde */
    for (let mask = 1; mask < 1 << open.length; mask++) { const set = open.filter((_, i) => mask >> i & 1), sum = set.reduce((a, k) => a + (l.tart[k] || 1), 0); for (const k of set) assert.ok(Math.abs((l.tart[k] || 1) / sum - 1 / set.length) <= 0.15, `${n} ${id} ${k}`); }
  }
  assert.equal(habitsOf(freshDna(), 2).length, 0); assert.ok(LOVER.uyum <= 0.5);
});

/* ==================== BİLEK KARNESİ ==================== */
test('Bilek Karnesi: en az on tarz vardır ve her birine ulaşılır; ilk beş oda kalibrasyondur, sonra her odada değişir', () => {
  assert.ok(Object.keys(STYLES).length >= 10); for (const name of ['Hayalet Kaçınmacı', 'Ağır Kasırga', 'Uç Menzil Ustası', 'Keskin Bitirici', 'Soğukkanlı Yargıç', 'Kör Fırtına', 'Ritim Ustası', 'Gölge Avcısı', 'Sakin Stratejist', 'Dengeli Düellocu']) assert.ok(Object.values(STYLES).some(x => x.ad === name), name);
  const usual = { atilSikligi: 0.5, donOrani: 0.4, mesafeTercihi: 0.38, ultiZamanlamasi: 0.5, komboDisiplini: 0.55, agresiflikBaskisi: 0.5, pasifUstaligi: 0.45, tehlikeRefleksi: 0.55 };
  for (const [id, { yon }] of Object.entries(STYLES)) assert.equal(styleOfWrist({ ...usual, ...Object.fromEntries(Object.entries(yon).map(([h, d]) => [h, d > 0 ? 1 : 0])) }), id);
  const s = at(40); for (let i = 0; i < CALIBRATE; i++) { const w = readWrist(s); assert.equal(w.hazir, false); assert.equal(w.soz, `Sırça henüz bileğini okuyor (${i}/5 oda)`); assert.equal(w.ad, ''); assert.deepEqual(w.baskin, []); learn(s.hikaye.dna, { atilSikligi: 1, tehlikeRefleksi: 1 }); }
  const w = readWrist(s); assert.ok(w.hazir); assert.equal(w.ad, 'Hayalet Kaçınmacı'); assert.equal(w.soz.match(/[.!?](\s|$)/g).length, 2, 'yorum iki cümledir'); assert.equal(w.satirlar.length, 8); assert.equal(w.baskin.length, 3); assert.ok(w.satirlar.every(x => Number.isInteger(x.yuzde) && x.yuzde >= 0 && x.yuzde <= 100 && HABITS[x.id].ad === x.ad));
  for (let i = 0; i < 15; i++) learn(s.hikaye.dna, { atilSikligi: 0, tehlikeRefleksi: 0.5, mesafeTercihi: 0 }); assert.equal(readWrist(s).ad, 'Yerinden Oynamayan', 'alışkanlık değişince tarz da değişir'); assert.equal(leading(s.hikaye.dna, 3).length, 3);
});

/* ==================== SİCİL ==================== */
const won = (tally = {}, more = {}) => ({ tally: { hits: 0, finished: 0, perfect: 0, sparks: 0, dashes: 0, chains: 0, ...tally }, time: 10, hazard: null, iz: { bas: 0, ilk: {} }, phase: 'won', ...more });
test('sicil: zafer, yenilgi, seri, hasarsız ve büyük boss savaşın kendi sayaçlarından toplanır', () => {
  const s = freshSave(1); recordRoom(s, won({ finished: 3, perfect: 2, sparks: 6 }, { hazard: { siyrilma: 4, isabet: 1 } }), 49); recordRoom(s, won(), 50); recordRoom(s, won({ hits: 2 }), 100);
  assert.deepEqual([s.sicil.zafer, s.sicil.enSeri, s.sicil.lekesiz, s.sicil.buyuk, s.sicil.buyukLekesiz, s.sicil.bitirici, s.sicil.kacis, s.sicil.siyrilma, s.sicil.pasif, s.sicil.sure], [3, 3, 2, 2, 1, 3, 2, 4, 6, 30]);
  recordLoss(s, won({ hits: 9 })); assert.deepEqual([s.sicil.yenilgi, s.sicil.seri, s.sicil.enSeri], [1, 0, 3]); assert.equal(winRate(s.sicil), 75); assert.equal(winRate(freshRecord()), 0);
  recordDuel(s, won()); recordDuel(s, won({}, { phase: 'lost' })); assert.equal(s.sicil.ayna, 1); const was = s.sicil.zafer; recordWave(s, won({ finished: 2 })); assert.deepEqual([s.sicil.zafer, s.sicil.bitirici], [was, 5], 'Çember dalgası bölüm zaferi sayılmaz');
  /* Gerçek savaşın sayaçları aynı adları taşır */
  const { w } = room(press()); for (const k of ['hits', 'finished', 'perfect', 'sparks', 'chains', 'dashes']) assert.equal(typeof w.tally[k], 'number', k);
});

/* ==================== BAŞARIMLAR ==================== */
/* Her başarımın koşulunu tek başına dolduran değişiklik */
const DO = {
  ilkKapi: s => { s.enBolum = 10; }, cukur: s => { s.enBolum = 100; }, yariYol: s => { s.enBolum = 250; }, kapi500: () => {}, yuzlesme: () => {}, taht: () => {}, anilar: () => {}, muhur: () => {},
  lekesiz1: s => { s.sicil.lekesiz = 1; }, lekesiz10: s => { s.sicil.lekesiz = 10; }, lekesiz50: s => { s.sicil.lekesiz = 50; }, devLekesiz: s => { s.sicil.buyukLekesiz = 1; }, pasif5: s => { s.sicil.pasif = 5; }, tehlike25: s => { s.sicil.siyrilma = 25; }, ayna1: s => { s.sicil.ayna = 1; }, ayna25: s => { s.sicil.ayna = 25; }, seri25: s => { s.sicil.enSeri = 25; }, dev10: s => { s.sicil.buyuk = 10; },
  demir10: s => { s.demirci.seviye.namlu = 10; }, demirTam: s => { for (const k in s.demirci.seviye) s.demirci.seviye[k] = 20; }, yuvalar: s => { s.runler.yuva = ['kor', 'kor', 'kor']; }, gardirop: s => { for (const k in s.kostum.seviye) s.kostum.seviye[k] = 1; }, gunler: s => { s.gunluk.toplam = 30; },
  yasakOcak: s => { s.kirilim.kademe.namlu = 1; }, ocakDip: s => { s.demirci.seviye.namlu = 110; }, uyanis: s => { s.kostum.uyanis.gece = 1; }, asim: s => { s.runler.asim.kor = 1; }, yeminEvrimi: s => { s.ulti.yemin.firtina = 1; },
  tas1: s => { s.sonsuz.tas = { dalga: 10 }; }, dalga25: s => { s.sonsuz.sonsuzEnYuksekDalga = 25; }, dalga50: s => { s.sonsuz.sonsuzEnYuksekDalga = 50; }, dalga100: s => { s.sonsuz.sonsuzEnYuksekDalga = 100; }, tassiz30: s => { s.sonsuz.muhurTasiCakmadanEnYuksekDalga = 30; },
  yalniz: s => { s.hikaye.yalnizUlti = true; }, bitirici500: s => { s.sicil.bitirici = 500; }, kacis200: s => { s.sicil.kacis = 200; }, bilekRuzgar: s => { s.hikaye.dna = { ...freshDna(), ornek: 40, atilSikligi: 0.9 }; }, bilekSogukkan: s => { s.hikaye.dna = { ...freshDna(), ornek: 40, tehlikeRefleksi: 0.9 }; }, bilekZincir: s => { s.hikaye.dna = { ...freshDna(), ornek: 40, komboDisiplini: 0.9 }; }, uzunGece: s => { s.sicil.sure = 36000; }
};
test('başarımlar: beş kategoride en az 33; her birini yalnızca kendi koşulu açar ve bir kez açılır', () => {
  assert.equal(Object.keys(GROUPS).length, 5); assert.ok(FEAT_IDS.length >= 33); assert.deepEqual(Object.keys(DO).sort(), [...FEAT_IDS].sort()); assert.equal(FEAT_IDS.filter(id => FEATS[id].grup === 'cember').length, 5); assert.ok(FEAT_IDS.some(id => FEATS[id].gizli)); assert.equal(new Set(FEAT_IDS.map(id => FEATS[id].ad)).size, FEAT_IDS.length);
  const story = ['kapi500', 'yuzlesme', 'taht', 'anilar', 'muhur'];
  for (const id of FEAT_IDS) { const s = FEATS[id].kitap || story.includes(id) ? late() : at(1); s.sicil.acik = []; const before = earnFeats(s); assert.equal(before.includes(id), story.includes(id), `${id}: koşulsuz`); DO[id](s); const got = [...before, ...earnFeats(s)]; assert.ok(got.includes(id), id); assert.deepEqual(earnFeats(s), [], 'ikinci kez açılmaz'); assert.ok(featView(s, id).done); }
  const s = at(1); s.sicil.acik = ['lekesiz1', 'yok', 'taht']; assert.deepEqual(openSave(copy(s)).save.sicil.acik, ['lekesiz1'], 'tanınmayan ve aşaması gelmemiş olan düşer'); assert.ok(setFeat(s, 'demir10', true)); assert.ok(!setFeat(s, '__proto__', true)); s.sicil.acik = ['lekesiz1', 'demir10']; assert.equal(scoreOf(s), FEATS.lekesiz1.puan + FEATS.demir10.puan);
});
test('spoiler: İkinci Kitap 500\'den, Sonsuz Çember finalden önce ne adını söyler ne kazanılır; gizli olan kazanılana dek maskelidir', () => {
  const early = at(480), second = at(620), end = late(), two = FEAT_IDS.filter(id => FEATS[id].kitap === 2 && !FEATS[id].gizli), ring = FEAT_IDS.filter(id => FEATS[id].kitap === 3);
  const told = s => JSON.stringify(FEAT_IDS.map(id => ({ ...featView(s, id), id: 0 })));
  for (const id of two) { assert.equal(featShown(early, id), false, id); assert.equal(featShown(second, id), true, id); assert.deepEqual([featView(early, id).ad, featView(early, id).puan, featView(early, id).of, featView(early, id).unvan], [MASK, 0, 0, '']); assert.ok(!told(early).includes(FEATS[id].ne)); }
  for (const id of ring) { assert.equal(featShown(second, id), false, id); assert.equal(featShown(end, id), true, id); } assert.deepEqual([early, second, end].map(s => groupShown(s, 'cember')), [false, false, true]);
  assert.doesNotMatch(told(early), /\b(500\. |750|1000)|Taht|Yemin|Mühür|Dalga|Yasak Ocak|Kitap/); assert.doesNotMatch(told(second), /Mühür Taşı|dalga/);
  /* Admin veya bozuk kayıt sayacı doldursa da aşama gelmeden kazanılmaz */
  early.sonsuz.sonsuzEnYuksekDalga = 100; early.kirilim.kademe.namlu = 1; assert.deepEqual(earnFeats(early).filter(id => FEATS[id].kitap), []);
  for (const id of FEAT_IDS.filter(id => FEATS[id].gizli)) { const s = late(); s.sicil.acik = []; assert.equal(featView(s, id).ad, MASK); setFeat(s, id, true); assert.equal(featView(s, id).ad, FEATS[id].ad); }
  assert.match(featView(end, 'muhur').ad, /^Son Mühür: ./); const shelf = onShelf(early, 'unvan').map(([, x]) => x.ad); for (const ad of ['Kırık Yeminli', 'Taht\'ın Yargıcı', 'Sonsuzluk Yürüyeni', 'Hiçlik Kıran']) assert.ok(!shelf.includes(ad), ad);
});
test('unvanlar: istenen adların hepsi bir başarımdan gelir, kazanılmadan takılamaz, kayıtta ve pakette görünür', () => {
  const names = Object.values(FEAT_TITLES).map(x => x.ad); for (const ad of ['Çukurdan Çıkan', 'Sırça Kıran', 'Kırık Yeminli', 'Taht\'ın Yargıcı', 'Tek Çiziksiz', 'Kül Yürüyen', 'Gümüş Rüzgâr', 'Kor Demircisi', 'Sonsuzluk Yürüyeni', 'Hiçlik Kıran']) assert.ok(names.includes(ad), ad);
  for (const [id, x] of Object.entries(FEAT_TITLES)) { const s = late(); s.sicil.acik = []; assert.ok(SHELVES.unvan.liste[id]); assert.equal(pieceLock(s, 'unvan', id), 'basarim'); assert.equal(wearPiece(s, 'unvan', id), false); setFeat(s, x.basarim, true); assert.ok(wearPiece(s, 'unvan', id)); assert.equal(titleOf(s), x.ad); assert.equal(buildPlayerProfile(s).unvan.ad, x.ad); assert.equal(exportOnlineProfilePayload(s).oyuncu.unvan, id); assert.equal(titleOf(openSave(copy(s)).save), x.ad); }
  const s = at(150); s.sicil.acik = []; s.vitrin.secili.unvan = 'ciziksiz'; assert.equal(openSave(copy(s)).save.vitrin.secili.unvan, 'cirak', 'kazanılmamış unvan takılı kalamaz');
});

/* ==================== PROFİL ==================== */
test('profil: tavan 500 → 1000 diye açılır; İkinci Kitap, final ve Çember aşaması gelmeden hiç yoktur; okumak kaydı değiştirmez', () => {
  const [a, b, c] = [at(121), at(620), late()], was = JSON.stringify(a), [p, q, r] = [a, b, c].map(buildPlayerProfile); assert.equal(JSON.stringify(a), was);
  assert.deepEqual([p.bolum, p.kitap, p.ani, p.final, p.sonsuz], [{ en: 120, of: 500 }, 1, null, null, null]); assert.equal(p.muhur, 'tam-tutulma'); assert.equal(p.ocak.ad, 'Demirci');
  assert.deepEqual([q.bolum, q.kitap, q.final, q.sonsuz], [{ en: 619, of: 1000 }, 2, null, null]); assert.equal(q.ani.of, 10); assert.equal(q.muhur, 'kirik-yemin'); assert.equal(q.ocak.ad, 'Yasak Ocak');
  assert.deepEqual(r.bolum, { en: 1000, of: 1000 }); assert.equal(r.final.id, 'affet'); assert.ok(r.final.rozet && r.final.ad); assert.equal(r.muhur, 'onarilmis-yemin'); assert.deepEqual(Object.keys(r.sonsuz), ['dalga', 'boss', 'tassiz']); assert.doesNotMatch(JSON.stringify(p), /1000|Kitap|Yasak|Sonsuz/);
  assert.deepEqual([at(100), at(101)].map(s => buildPlayerProfile(s).online.hazir), [false, true]); for (const [id, n] of [['alaz', 'Alaz'], ['sera', 'Sera']]) { const s = at(20, { kahraman: id }); assert.equal(buildPlayerProfile(s).kahraman, id); assert.equal(buildPlayerProfile(s).ad, n); }
  const f = at(5); assert.ok(!frameOwned(f, 'kor') && !setFrame(f, 'kor') && !setFrame(f, 'tutulma')); f.kurucu = true; assert.ok(setFrame(f, 'tutulma')); assert.equal(buildPlayerProfile(f).cerceve.id, 'tutulma'); assert.equal(openSave(copy(f)).save.sicil.cerceve, 'tutulma');
});
test('Online paketi: şeması sabittir, düz veridir; altın, Kırık, ayar ve cihaz bilgisi taşımaz, hiçbir yere gönderilmez', () => {
  const pay = exportOnlineProfilePayload(late()); assert.equal(pay.v, PROFILE_VERSION); assert.deepEqual(copy(pay), pay, 'JSON\'a kayıpsız çevrilir');
  assert.deepEqual(Object.keys(pay), ['v', 'hazir', 'oyuncu', 'ilerleme', 'savas', 'dna', 'final', 'sonsuz']); assert.deepEqual(Object.keys(pay.oyuncu), ['ad', 'kahraman', 'kostum', 'gorunum', 'iz', 'parilti', 'amblem', 'unvan', 'cerceve', 'muhur', 'rozet']); assert.deepEqual(Object.keys(pay.ilerleme), ['bolum', 'kitap', 'ocak', 'ani', 'basarimPuani']); assert.deepEqual(Object.keys(pay.savas), ['zafer', 'yenilgi', 'oran', 'buyukBoss', 'lekesiz', 'enSeri', 'ayna', 'sure']);
  assert.deepEqual(Object.keys(pay.dna), ['ornek', 'tarz', ...HABIT_KEYS]); assert.equal(pay.final, 'affet'); assert.deepEqual(Object.keys(pay.sonsuz), ['dalga', 'boss', 'tassiz']); assert.doesNotMatch(JSON.stringify(pay), /altin|kirik"|basladi|reklam|demirci|damga"/); assert.deepEqual([exportOnlineProfilePayload(at(300)).final, exportOnlineProfilePayload(at(300)).sonsuz], [null, null]);
  for (const f of readdirSync(new URL('../v2/js/', import.meta.url), { recursive: true }).filter(f => f.endsWith('.js') && !f.startsWith('atlas'))) if (f.replaceAll('\\', '/') !== 'core/profile.js') assert.ok(!read(f).includes('exportOnlineProfilePayload'), `${f}: paket henüz hiçbir yere gitmez`);
});

/* ==================== ROZETLER VE RAKİP KARTI ==================== */
const earned = (...ids) => { const s = at(150); s.sicil.acik = []; for (const id of ids) setFeat(s, id, true); return s; };
test('rozet: yalnızca kazanılmış başarım konur, dolu yuvayla yer değişir, aynı rozet iki yuvada durmaz; güç vermez', () => {
  const s = earned('ilkKapi', 'dev10', 'ayna25', 'seri25', 'cukur'), kit = JSON.stringify(plainOf(s)); assert.deepEqual(s.sicil.rozet, Array(BADGES).fill('')); assert.equal(BADGES, 4);
  assert.ok(setBadge(s, 0, 'dev10') && setBadge(s, 2, 'ayna25')); assert.deepEqual(s.sicil.rozet, ['dev10', '', 'ayna25', '']); assert.ok(setBadge(s, 2, 'dev10')); assert.deepEqual(s.sicil.rozet, ['ayna25', '', 'dev10', ''], 'yer değişir');
  for (const [slot, id] of [[0, 'ayna25'], [1, 'ayna1'], [1, 'yokBoyle'], [4, 'seri25'], [-1, 'seri25'], [1, '']]) assert.equal(setBadge(s, slot, id), false, `${slot} ${id}`); assert.ok(setBadge(s, 0, '')); assert.deepEqual(s.sicil.rozet, ['', '', 'dev10', '']); assert.equal(JSON.stringify(plainOf(s)), kit);
  assert.ok(fillBadges(s)); const order = s.sicil.rozet.map(id => FEATS[id].puan); assert.deepEqual(order, [...order].sort((a, b) => b - a)); assert.deepEqual(s.sicil.rozet, bestBadges(s)); assert.equal(fillBadges(s), false, 'değişmeyen dizilim kaydedilmez'); setFeat(s, 'dev10', false); assert.ok(!s.sicil.rozet.includes('dev10'), 'geri alınan başarımın rozeti düşer');
  const ranks = FEAT_IDS.map(badgeRank); assert.deepEqual([...new Set(ranks)].sort(), [0, 1, 2, 3]); for (const a of FEAT_IDS) for (const b of FEAT_IDS) if (FEATS[a].puan > FEATS[b].puan) assert.ok(badgeRank(a) >= badgeRank(b));
});
test('rozet: kayıttan aynen döner; uydurma, yinelenen ve kazanılmamış olanın yuvası boşalır, alanı olmayan eski kayıt boş gelir', () => {
  const s = at(150); earnFeats(s); fillBadges(s); const was = [...s.sicil.rozet], back = openSave(copy(s)); assert.equal(back.durum, 'tamam'); assert.deepEqual(back.save.sicil.rozet, was); assert.ok(was[0] && was[1]);
  const raw = copy(s); raw.sicil.rozet = [was[1], was[1], 'dalga100', 7, was[0]]; assert.deepEqual(openSave(raw).save.sicil.rozet, [was[1], '', '', '']); for (const bad of [null, 'x', {}, undefined]) { const r = copy(s); r.sicil.rozet = bad; assert.deepEqual(openSave(r).save.sicil.rozet, ['', '', '', '']); }
  const old = copy(s); old.v = 13; delete old.sicil.rozet; const now = openSave(old).save; assert.deepEqual(now.sicil.rozet, ['', '', '', '']); assert.deepEqual(now.sicil.acik, s.sicil.acik); assert.deepEqual(resetSave(s, 2).sicil.rozet, ['', '', '', '']);
});
test('rakip kartı: yalnızca Online paketinden kurulur; güç ve cüzdan sayısı taşımaz, aşaması gelmeyeni söylemez', () => {
  const s = late(); earnFeats(s); fillBadges(s); wearPiece(s, 'unvan', 'yolacan'); const c = rivalCard(s), p = buildPlayerProfile(s); assert.deepEqual(c, cardOf(copy(exportOnlineProfilePayload(s))), 'ağdan gelen paketle aynı kart');
  assert.deepEqual([c.ad, c.unvan, c.cerceve, c.gorunum, c.final, c.rozet], [p.ad, p.unvan, p.cerceve, p.gorunum.id, p.final, p.rozet.filter(Boolean)]); assert.equal(c.bolum, 1000); assert.equal(c.rozet.length, 4); assert.doesNotMatch(JSON.stringify(Object.keys(c)), /altin|kirik|ocak|guc|demirci|sure/);
  const e = at(121); earnFeats(e); fillBadges(e); const early = rivalCard(e); assert.deepEqual([early.final, early.dalga], [null, 0]); assert.doesNotMatch(JSON.stringify(early), /1000|Kitap|Yasak|Sonsuz/); assert.equal(early.tarz, null, 'kalibrasyon bitmeden tarz yok');
});
test('rakip kartı: daha yeni sürümden gelen tanınmaz kimlik sade hâline düşer, kartı bozmaz', () => {
  const pay = copy(exportOnlineProfilePayload(late())), yeni = { kostum: 'yeniA', gorunum: 'yeniB', iz: 'yeniC', parilti: '__proto__', amblem: 'constructor', unvan: 'yeniD', cerceve: 'yeniE', rozet: ['yeniF', 'dev10', 'ayna1', 'ayna25', 'seri25', 'cukur'] }, c = cardOf({ ...pay, final: 'yeniG', dna: { ...pay.dna, tarz: 'yeniH' }, oyuncu: { ...pay.oyuncu, ...yeni } });
  assert.deepEqual([c.kostum, c.gorunum, c.iz, c.parilti, c.amblem, c.unvan.id, c.cerceve.id, c.final, c.tarz], ['kizil', 'kizil', 'gumus', 'sade', 'kilic', 'cirak', 'sade', null, null]); assert.deepEqual(c.rozet.map(x => x.id), ['dev10', 'ayna1', 'ayna25', 'seri25']);
});

/* ==================== ÖDÜLLÜ REKLAM ==================== */
const today = (n = 20000) => clockOf(n * 864e5);
test('reklam: ödül yalnızca sonuna kadar izlenince verilir; Reklamları Kaldır beklemeden alır, haklar aynı kalır', async () => {
  const s = at(60); assert.equal(await watchAd(s, async () => true), true); for (const bad of [async () => false, async () => undefined, async () => { throw new Error('ağ yok'); }, () => { throw new Error('ağ yok'); }]) assert.equal(await watchAd(s, bad), false);
  let shown = 0; s.reklam.kaldir = true; assert.ok(adFree(s)); assert.equal(await watchAd(s, () => { shown++; }), true); assert.equal(shown, 0); for (let i = 0; i < ADS.ocak.gunde; i++) assert.ok(claimAid(s) > 0); assert.equal(claimAid(s), 0, 'günlük hak kaldırılmaz'); const k = at(60); k.kurucu = true; assert.ok(adFree(k));
});
test('reklam: zafer +%35, ilk büyük bossta +1 Kırık; destek ve kıvılcım günlük hakla sınırlı ve küçüktür', () => {
  const s = at(60); Object.assign(s, { altin: 100, kirik: 0 }); assert.equal(boostGold(200), 70); assert.deepEqual(claimBoost(s, 200, 49, true), { altin: 70, kirik: 0 }); assert.deepEqual(claimBoost(s, 200, 50, true), { altin: 70, kirik: 1 }); assert.deepEqual(claimBoost(s, 200, 50, false), { altin: 70, kirik: 0 }); assert.deepEqual([s.altin, s.kirik], [310, 1]);
  assert.deepEqual([ADS.gorev.gunde, ADS.ocak.gunde, ADS.kivilcim.gunde], [2, 2, 1]);
  for (const n of [1, 50, 300, 501, 990]) { const x = at(n), before = x.kirik, share = forgeAid(x) / actGold(lastAct(x.enBolum)); assert.ok(share <= 0.13, `${n}: destek ${share}`); assert.equal(claimSpark(x), n > 500 ? 2 : 1); assert.equal(claimSpark(x), 0); assert.equal(x.kirik - before, sparkShards(x)); assert.equal(adLeft(x, 'kivilcim'), 0); }
  rollAds(s, today()); claimAid(s); claimAid(s); assert.equal(adLeft(s, 'ocak'), 0); assert.equal(rollAds(s, today(19999)), false, 'saat geri alınınca hak dolmaz'); assert.equal(adLeft(s, 'ocak'), 0); assert.ok(rollAds(s, today(20002))); assert.equal(adLeft(s, 'ocak'), 2);
  const raw = copy(s); raw.reklam = { sayac: { ocak: -5, gorev: 99, kivilcim: 'x' }, sans: 1e9, kaldir: 'evet' }; const fixed = openSave(raw).save.reklam; assert.deepEqual([fixed.sayac, fixed.kaldir], [{ gorev: 2, ocak: 0, kivilcim: 0, altinZinciri: 0, kirikZinciri: 0 }, false]); assert.deepEqual(resetSave(s, 2).reklam, freshAds());
});
test('günlük zincirler: her adım öncekinden çok verir, beşinci ve onuncuda sıçrar; toplamı ulaşılan perdenin altınıdır', () => {
  for (let act = 1; act <= 100; act++) {
    const s = at(Math.max(1, act * 10 - 5)), list = chainPrizes(s, 'altinZinciri'), full = actGold(lastAct(s.enBolum)), sum = list.reduce((a, b) => a + b, 0), up = list.map((n, i) => (i ? n / list[i - 1] : 0)); assert.equal(list.length, 10); assert.ok(up.slice(1).every(r => r > 1), `perde ${act}: ${list}`); assert.ok(Math.abs(sum - full) <= full * 0.03, `perde ${act}: ${sum} / ${full}`);
    for (const i of [4, 9]) assert.ok(up[i] > 1.8 && up.every((r, k) => k === 4 || k === 9 || r < 1.4), `perde ${act}: sıçrama ${up}`); assert.equal(s.hikaye.kitap === 2, act > 50); assert.deepEqual([...chainPrizes(s, 'kirikZinciri')], act > 50 ? [1, 2, 3] : [1, 1, 2]);
  }
  assert.ok(chainPrizes(at(700), 'altinZinciri')[0] > chainPrizes(at(70), 'altinZinciri')[0], 'perdeyle büyür');
});
test('günlük zincirler: yarım kalan kayıttan kaldığı adımda döner, yalnızca yeni oyun gününde sıfırlanır; Ayna\'nın günlük tavanına dokunmaz', () => {
  let s = at(300); Object.assign(s, { altin: 0, kirik: 0 }); rollAds(s, today()); const list = chainPrizes(s, 'altinZinciri'), mirror = JSON.stringify(s.ayna); let sum = 0;
  for (let i = 0; i < 4; i++) { assert.equal(claimChain(s, 'altinZinciri'), list[i]); sum += list[i]; } assert.equal(s.altin, sum);
  const back = openSave(copy(s)); assert.equal(back.durum, 'tamam'); s = back.save; assert.equal(s.reklam.sayac.altinZinciri, 4); assert.equal(rollAds(s, today()), false); assert.equal(claimChain(s, 'altinZinciri'), list[4], 'aynı gün beşinci adımdan sürer');
  for (let i = 5; i < 10; i++) claimChain(s, 'altinZinciri'); assert.equal(adLeft(s, 'altinZinciri'), 0); const full = s.altin; assert.equal(claimChain(s, 'altinZinciri'), 0); assert.equal(s.altin, full, 'günde bir zincir');
  while (claimChain(s, 'kirikZinciri')); assert.equal(s.kirik, 4); assert.equal(JSON.stringify(s.ayna), mirror, 'düellonun günlük payı azalmaz');
  assert.equal(rollAds(s, today(19999)), false, 'saat geri alınınca yenilenmez'); assert.equal(adLeft(s, 'altinZinciri'), 0); assert.ok(rollAds(s, today(20001))); assert.deepEqual([adLeft(s, 'altinZinciri'), adLeft(s, 'kirikZinciri')], [10, 3]);
  const raw = copy(s); raw.reklam.sayac = { ...raw.reklam.sayac, altinZinciri: 99, kirikZinciri: -1 }; const fixed = openSave(raw).save.reklam.sayac; assert.deepEqual([fixed.altinZinciri, fixed.kirikZinciri], [10, 0]);
});
test('günlük zincirler: Reklamları Kaldır sahibi kalanın hepsini tek dokunuşta, beklemeden ve aynı toplamla alır', () => {
  const a = at(420), b = at(420); for (const s of [a, b]) Object.assign(s, { altin: 0, kirik: 0 }); b.reklam.kaldir = true; for (const id of ['altinZinciri', 'kirikZinciri']) { claimChain(a, id); b.reklam.sayac[id] = 1; while (claimChain(a, id)); claimChain(b, id); assert.equal(adLeft(b, id), 0); assert.equal(claimChain(b, id), 0); }
  const first = chainPrizes(a, 'altinZinciri')[0]; assert.equal(a.altin - first, b.altin); assert.equal(a.kirik - 1, b.kirik);
});
test('ikinci şans: bölümün başından %50 canla ve perdede bir kez; Ayna, 500, Sonsuz Çember ve antrenmanda yoktur', () => {
  const s = at(34), road = { rooms: [] }; assert.ok(claimChance(s, road, 34)); assert.deepEqual(s.kosu, { bolum: 34, can: 0.5 }); assert.equal(openSave(copy(s)).durum, 'tamam'); assert.equal(claimChance(s, road, 34), false); assert.equal(chanceOpen(s, road, 39), false, 'aynı perde'); assert.ok(chanceOpen(s, road, 41), 'sonraki perde');
  const x = at(500); for (const [plan, n] of [[{ duel: {} }, 34], [{ sonsuz: { dalga: 4 } }, 34], [{ trial: 'karma' }, 34], [road, 500], [road, undefined]]) { const was = JSON.stringify(x); assert.equal(chanceOpen(x, plan, n), false); assert.equal(claimChance(x, plan, n), false); assert.equal(JSON.stringify(x), was); }
  assert.doesNotMatch(read('endless-room.js') + read('duel-room.js'), /ads\.|core\/ads|offer/, 'Çember ve Ayna sonuç kartında reklam düğmesi kurulmaz');
});
test('görev yenileme: bitmemiş görev başkasıyla değişir, günde iki kez; değişmediyse hak harcanmaz', () => {
  const s = at(200); rollDaily(s, 20000); const was = [...s.gunluk.gorev]; assert.ok(claimSwap(s, () => swapTask(s, 0))); assert.notEqual(s.gunluk.gorev[0], was[0]); assert.deepEqual(s.gunluk.gorev.slice(1), was.slice(1)); assert.equal(s.gunluk.sayac[0], 0); assert.equal(claimSwap(s, () => ''), false); assert.equal(adLeft(s, 'gorev'), 1); assert.ok(claimSwap(s, () => swapTask(s, 1))); assert.equal(claimSwap(s, () => swapTask(s, 2)), false);
  s.gunluk.sayac[2] = 1e6; assert.ok(taskDone(s, 2)); assert.equal(swapTask(s, 2), '', 'biten görev değişmez');
});
test('reklamsız oyuncunun dengesi aynıdır: savaş, yolun altını ve takım reklam alanından etkilenmez; reklam yalnızca düğmeden açılır', () => {
  const plain = at(300, { tam: true }), used = copy(plain); used.reklam = { ...used.reklam, sans: 3, kaldir: true, sayac: { gorev: 2, ocak: 2, kivilcim: 1, altinZinciri: 10, kirikZinciri: 3 } }; assert.deepEqual(gearOf(used), gearOf(plain)); assert.deepEqual(plainOf(used), plainOf(plain));
  for (const s of [plain, used]) clearRoom(s, 301, 1); assert.equal(used.altin, plain.altin);
  const files = readdirSync(new URL('../v2/js/', import.meta.url), { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.js') && !f.startsWith('atlas')); assert.deepEqual(files.filter(f => /\bwatchAd\(/.test(read(f))).sort(), ['ads-room.js', 'core/ads.js']); assert.deepEqual(files.filter(f => /\bpreviewAd\b/.test(read(f))).sort(), ['main.js', 'shell/ad-screen.js']); assert.deepEqual(files.filter(f => /\bearnBy\(/.test(read(f))), ['ads-room.js']); assert.equal(read('ads-room.js').match(/run\(\) \{[^}]*earnBy\(/g).length, read('ads-room.js').match(/earnBy\(/g).length - 1, 'her reklam bir düğmenin run\'ındadır');
  for (const f of files.filter(f => f.startsWith('core/') && !['core/ads.js', 'core/save.js', 'core/profile.js', 'core/goods.js'].includes(f))) assert.doesNotMatch(read(f).replace(/\/\*[\s\S]*?\*\//g, ''), /reklam/i, f);
});

test('İkinci Şans düştüğün yerden sürer: rakiplerin canı, boss\'un yüzü ve dalga aynen kalır; %50 can ve kısa dokunulmazlık gelir', () => {
  for (const [n, sec] of [[50, 6], [34, 5], [600, 6]]) {
    const w = createBattle({ plan: actPlan(Math.ceil(n / 10), n, n), kit: kitOf(undefined, FIGHTER_KITS.alaz), seed: 5 }), h = w.hero, still = fists(); assert.equal(revive(w, 0.5, 1.8), false, 'düşmeyen kalkmaz');
    for (let i = 0; i < sec * 60; i++) { h.hp = h.hpMax; step(w, still); w.events.length = 0; } const live = () => w.enemies.filter(e => e.state !== 'dead'); assert.ok(live().length, `${n}: rakip yok`);
    for (const e of live()) { e.hp = Math.round(e.hpMax * 0.4); if (e.cfg.boss) e.faz = 2; } h.safe = 0; h.hp = 0; step(w, still); assert.equal(w.phase, 'lost');
    for (let i = 0; i < 90; i++) step(w, still); // düşme anı ekranda oynarken savaş akar
    const read = () => live().map(e => [e.id, e.hp, e.hpMax, e.faz, e.state]), was = JSON.stringify([read(), w.room, w.wave, w.time, w.tally]); w.events.length = 0;
    assert.ok(revive(w, ADS.sans.can, ADS.sans.sure)); assert.equal(JSON.stringify([read(), w.room, w.wave, w.time, w.tally]), was, `${n}`); assert.equal(w.phase, 'fight'); assert.equal(h.hp, h.hpMax * 0.5); assert.ok(h.safe >= 1.5 && h.safe <= 2); assert.ok(!w.hazard?.z); assert.ok(w.events.some(e => e.type === 'kalkis'));
    let hurt = 0; for (let i = 0; i < 1.7 * 60; i++) { step(w, still); hurt += w.events.filter(e => e.type === 'yara').length; w.events.length = 0; } assert.equal(hurt, 0, 'dokunulmaz'); assert.equal(w.phase, 'fight'); assert.equal(revive(w, 0.5, 1.8), false);
  }
});
test('İkinci Şans\'tan sonra odanın hüneri iki kez sayılmaz, yenilgi yazılı kalır', () => {
  const s = at(33), w = { plan: { act: 4 }, tally: {}, time: 0 }; Object.assign(s.sicil, { bitirici: 7, kacis: 6, siyrilma: 5, pasif: 4, sure: 3 }); const was = { ...s.sicil }; Object.assign(s.sicil, { bitirici: 9, kacis: 9, siyrilma: 9, pasif: 9, sure: 9, yenilgi: was.yenilgi + 1, seri: 0 });
  reopenRoom(s, was); assert.deepEqual(s.sicil, { ...was, yenilgi: was.yenilgi + 1, seri: 0 });
});

/* ==================== DÜĞMELERİN AKLI ==================== */
test('ödüllü düğmeler: karşılık üstünde yazar, erken kapanan ödül vermez, aynı anda ikinci reklam açılmaz, zafer bir kez ödenir', async () => {
  globalThis.document ??= { getElementById: () => ({ classList: { add() {}, remove() {} } }), createElement: () => ({}), addEventListener() {} }; const { createAds } = await import('../v2/js/ads-room.js');
  const s = at(60); Object.assign(s, { altin: 0, kirik: 0 }); let ok = false, asked = [], writes = 0; const ads = createAds({ getSave: () => s, persist: () => { writes++; }, audio: { play() {} }, today: () => today(), play: async words => { asked.push(words); return ok; } });
  const v = ads.victory(200, 50, true); assert.match(v.text, /^Reklam İzle: Altını \+%35 Artır$/); assert.equal(v.note, '+70 altın ve 1 Kırık'); assert.equal(ads.victory(0, 50, true), null);
  assert.equal(await v.run(), null); assert.deepEqual([s.altin, s.kirik], [0, 0]); ok = true; const [one, two] = await Promise.all([v.run(), v.run()]); assert.ok(one); assert.equal(two, null); assert.equal(await v.run(), null); assert.deepEqual([s.altin, s.kirik], [70, 1]); assert.equal(asked.length, 2); assert.ok(writes >= 1);
  ok = false; const aid = ads.aid(() => {}); await aid.run(); assert.equal(adLeft(s, 'ocak'), 2, 'erken kapanan hak harcamaz'); ok = true; await ads.aid(() => {}).run(); assert.equal(ads.aid(() => {}).left, '1 / 2'); await ads.aid(() => {}).run(); assert.ok(ads.aid(() => {}).off);
  let life = 0; assert.equal(ads.chance({ duel: {} }, 34, () => {}), null); assert.equal(ads.chance({ sonsuz: {} }, 34, () => {}), null); assert.equal(ads.chance({}, 500, () => {}), null); const c = ads.chance({}, 34, (x, safe) => { life = x; assert.ok(safe >= 1.5 && safe <= 2); }); assert.match(c.text, /Kaldığın Yerden Kalk/); assert.match(c.note, /%50 canla[^]*1,8 sn dokunulmaz[^]*Rakiplerin canı aynı kalır/); await c.run(); assert.equal(life, 0.5); assert.equal(ads.chance({}, 35, () => {}), null);
  const c0 = ads.chain('altinZinciri', () => {}), gold = s.altin; assert.deepEqual([c0.at, c0.of, c0.steps.length, c0.steps.filter(x => x.big).map(x => x.no)], [0, 10, 10, [5, 10]]); assert.match(c0.text, /^Reklam İzle: 1\. Adım$/); ok = false; await c0.run(); assert.equal(adLeft(s, 'altinZinciri'), 10, 'erken kapanan adım ilerletmez'); ok = true; await ads.chain('altinZinciri', () => {}).run(); assert.ok(s.altin > gold); const c1 = ads.chain('altinZinciri', () => {}); assert.deepEqual([c1.at, c1.steps[0].is, c1.steps[1].is, c1.steps[2].is], [1, 'al', 'sira', '']);
  s.reklam.kaldir = true; asked = []; ok = false; assert.match(c1.note, /altın/); const all = ads.chain('altinZinciri', () => {}); assert.match(all.text, /Hepsini Topla/); await all.run(); assert.ok(ads.chain('altinZinciri', () => {}).off); assert.equal(asked.length, 0, 'reklamsız hesap beklemez'); assert.match(ads.spark(() => {}).text, /^Anında Al/); await ads.spark(() => {}).run(); assert.equal(asked.length, 0); assert.equal(s.kirik, 2);
});
