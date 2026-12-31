/* ============================================================================
 * tests/v2.admin.test.mjs — v2 Admin Modu: yedek kasası, kayıt metni, ışınlanma, bayraklar, yükseltme kolları, hazır profiller ve savaşa karışma.
 * Panelin verdiği her kayıt, yenilenen sayfanın açacağı kayıtla aynı olmalıdır; savaş müdahaleleri motorun kurallarını ve kaydı değiştirmez.
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as A from '../v2/js/atlas/admin.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { MAX_LEVEL, PARTS, capOf } from '../v2/js/core/forge.js';
import { gearOf } from '../v2/js/core/gear.js';
import { kitOf } from '../v2/js/core/forge.js';
import { ACT, OPEN, actOf, actPlan } from '../v2/js/core/road.js';
import { freshSave, openSave } from '../v2/js/core/save.js';
import { ENDINGS, HEROES, SCENES, THRONE, chooseHero, dueScene, endingDue, oathState } from '../v2/js/core/story.js';
import { TICK } from '../v2/js/core/tuning.js';
import { shardsOf } from '../v2/js/lines.js';

const copy = x => JSON.parse(JSON.stringify(x)), read = f => readFileSync(new URL(`../v2/${f}`, import.meta.url), 'utf8');
const player = (hero = 'alaz', ad = '') => { const s = freshSave(7); chooseHero(s, hero, ad); s.hikaye.sahne.acilis = true; return openSave(s).save; };
/* Panelin verdiği kayıt onarıma gerek bırakmaz: yenilenen sayfa bayt bayt aynısını açar. */
const steady = (s, why) => { const o = openSave(copy(s)); assert.equal(o.durum, 'tamam', why); assert.deepEqual(o.save, s, why); return s; };
const FULL = A.profile(player(), 'kitap2');

/* ==================== YEDEK VE KAYIT METNİ ==================== */
test('kasa: ilk değişiklikten önceki asıl kayıt kendiliğinden saklanır, sonraki denemeler onun yerini almaz', () => {
  let disk = null, t = 100; const vault = () => A.createVault({ read: () => copy(disk), write(x) { disk = copy(x); return true; }, now: () => ++t }), mine = player('sera', 'Deniz'); mine.altin = 55;
  const v = vault(), one = A.setPurse(mine, 'altin', 9e6); assert.deepEqual(v.list(), { elle: null, oto: null }); v.guard(mine, one); v.guard(one, A.jump(one, 750)); assert.equal(v.list().oto.altin, 55);
  const wiped = freshSave(999); v.guard(one, wiped); v.guard(wiped, A.setPurse(wiped, 'altin', 3)); assert.equal(vault().list().oto.altin, 55, 'yenilenen sayfada, sıfırlanan kayıtta bile asıl kayıt durur');
  assert.deepEqual(vault().open('oto'), mine); const next = A.setPurse(mine, 'altin', 60); v.open('oto'); v.guard(next, one); assert.equal(v.list().oto.altin, 60, 'yedeğe dönünce yeni deneme yeni yedek alır');
  v.take(mine); mine.altin = 1; assert.equal(v.open('elle').altin, 55, 'yedek kopyadır'); assert.ok(v.open('elle'), 'dönülen yedek yerinde kalır'); assert.equal(A.createVault({ read: () => null, write: () => false, now: () => 1 }).open('elle'), null);
});
test('kasa oyunun kendi kaydından ayrı bir anahtardadır ve kapalı depoda sayfa boyunca bellekte sürer', () => {
  const v = A.createVault({ read: () => null, write: () => false, now: () => 1 }); assert.equal(v.take(FULL), false); assert.deepEqual(v.open('elle'), FULL); assert.match(read('js/shell/store.js'), /VAULT_KEY/); assert.match(read('js/shell/config.js'), /VAULT_KEY = 'kua2_yedek'/);
});
test('kayıt metni: dışa verilen aynen geri gelir; zarf da okunur, bozuk ve yabancı metin anlaşılır biçimde geri çevrilir', () => {
  assert.deepEqual(A.readImport(A.exportText(FULL)), { save: FULL, onarildi: false }); assert.deepEqual(A.readImport(JSON.stringify({ damga: 5, veri: FULL })).save, FULL);
  for (const t of ['', '{', 'null', '[]', '{"a":1}', '"x"']) assert.ok(A.readImport(t).hata, t); assert.match(A.readImport(JSON.stringify({ ...FULL, v: 999 })).hata, /yeni bir sürüm/);
  const odd = A.readImport(JSON.stringify({ ...FULL, altin: -5, demirci: null })); assert.ok(odd.onarildi); steady(odd.save);
});

/* ==================== KAHRAMAN ==================== */
test('kahraman ve ad: kilidi yalnızca panel aşar; yol ve takım değişmez, ortağın adı yine alınamaz', () => {
  const s = A.swapHero(FULL, 'sera'); assert.equal(s.hikaye.seciliKarakter, 'sera'); for (const k of ['enBolum', 'altin', 'demirci', 'runler', 'ulti', 'kostum']) assert.deepEqual(s[k], FULL[k], k); steady(s);
  for (const t of ['Alaz', ' a l a z ', 'ALAZ', 'âlaz']) assert.ok(A.rename(s, t).hata, t); assert.ok(A.rename(s, 'x').hata); assert.equal(A.rename(s, 'Işıl').save.hikaye.oyuncuAdi, 'Işıl'); assert.equal(A.rename(A.rename(s, 'Işıl').save, '').save.hikaye.oyuncuAdi, '');
  assert.equal(A.swapHero(A.rename(s, 'Sera').save, 'alaz').hikaye.oyuncuAdi, '', 'yeni ortağın adı düşer'); assert.equal(A.swapHero(freshSave(1), 'sera').hikaye.seciliKarakter, 'sera');
});
test('Savaş DNA\'sı: kaydırıcı bossun okuduğu değeri yazar, karşıdaki Sevgili hemen uyarlanır', () => {
  let s = A.jump(FULL, 750); for (const id of A.HABIT_IDS) { const x = A.setHabit(s, id, 0.93); assert.equal(x.hikaye.dna[id], 0.93); assert.ok(x.hikaye.dna.ornek >= 1); steady(x); } assert.equal(A.HABIT_IDS.length, 8);
  s = A.setHabit(s, 'atilSikligi', 0.97); const w = fightAt(s, 750), e = until(w, () => A.bossIn(w)) && A.bossIn(w), was = copy(e.cfg); assert.equal(e.cfg.aliskanlik[0].id, 'atilSikligi'); assert.ok(A.retrain(w, A.setHabit(A.clearHabits(s), 'donOrani', 0.02).hikaye.dna)); assert.equal(A.bossIn(w).cfg.aliskanlik[0].id, 'donOrani');
  for (const k of ['hp', 'dmg', 'moves', 'speed']) assert.deepEqual(copy(A.bossIn(w).cfg)[k], was[k], `${k}: yalnızca hamle tercihi değişir`); assert.equal(A.retrain(fightAt(s, 10), s.hikaye.dna), false);
});

/* ==================== YOL VE BAYRAKLAR ==================== */
test('ışınlanma: ilk oynanışta oda ve sahneleri yaşanmamış, tekrarda ikisi de geçilmiştir', () => {
  assert.deepEqual([...A.SPOTS], [1, 50, 150, 300, 499, 500, 501, 550, 750, 950, 999, 1000]);
  for (const from of [player(), FULL, A.setEnding(FULL, 'infaz')]) for (const n of [...A.SPOTS, 2, 10, 11, 751]) {
    const s = steady(A.jump(from, n), `${n}`); assert.equal(s.enBolum, n - 1); assert.equal(s.hikaye.kitap, n > 500 ? 2 : 1); assert.equal(s.hikaye.finalSecimi, null); assert.equal((n - 1) % ACT ? s.kosu.bolum : n, n); if (from.hikaye.oyuncuAdi) assert.equal(s.hikaye.oyuncuAdi, from.hikaye.oyuncuAdi);
    for (const [id, { bolum }] of Object.entries(SCENES)) if (bolum === n) assert.equal(s.hikaye.sahne[id], false, `${n}: ${id} yeniden yaşanır`);
    const again = steady(A.jump(from, n, { ilk: false }), `${n} tekrar`); assert.ok(again.enBolum >= n); assert.equal(again.kosu.bolum, n); for (const [id, { bolum }] of Object.entries(SCENES)) if (bolum && bolum <= n) assert.equal(again.hikaye.sahne[id], true, `${n}: ${id} açılmaz`);
    assert.equal(again.hikaye.finalSecimi !== null, again.enBolum >= THRONE);
  }
  for (const [bad, n] of [[0, 1], [-4, 1], [5000, OPEN], ['x', 1], [12.9, 12]]) assert.equal(A.jump(player(), bad).enBolum, n - 1);
});
test('ışınlanan oyuncu geçtiği odaların rakiplerini tanır; ilk odaya dönünce ders yeniden verilir', () => {
  const s = A.jump(player(), 501); for (const id of ['hamleci', 'okcu', 'bekci', 'diken', 'ates', 'kancaci']) assert.ok(s.tanidik.includes(id), id); assert.ok(!s.tanidik.includes('hamleci_y'), 'Yeminsizler ilk kez 501\'de'); assert.deepEqual(A.jump(s, 1).tanidik, []);
  const met = copy(FULL); met.tanidik.push('ayna'); assert.ok(A.jump(openSave(met).save, 1).tanidik.includes('ayna'), 'yolda çıkmayan rakip unutulmaz');
});
test('bayraklar: her anahtar geri okunur, bağlı olanlar da onunla döner', () => {
  for (const n of [500, 750, 1000]) { const on = steady(A.setGate(player(), n, true)), off = steady(A.setGate(on, n, false)); assert.ok(A.flagsOf(on).gecildi[n]); assert.ok(!A.flagsOf(off).gecildi[n]); assert.equal(off.enBolum, n - 1); for (const [id, { bolum }] of Object.entries(SCENES)) if (bolum === n) assert.equal(off.hikaye.sahne[id], false, id); }
  for (const id of A.ENDING_IDS) { const s = steady(A.setEnding(player(), id)); assert.equal(s.hikaye.finalSecimi, id); assert.equal(s.hikaye.lobiDurumu, `final_${id}`); assert.equal(oathState(s), id === 'affet' ? 'onarilmis' : oathState(FULL)); const none = steady(A.setEnding(s, null)); assert.equal(none.hikaye.finalSecimi, null); assert.ok(endingDue(none), 'karar yeniden beklenir'); }
  for (const id of ['sicak', 'bos', ...A.ENDING_IDS.map(x => `final_${x}`)]) for (const from of [player(), FULL, A.setEnding(FULL, 'affet')]) assert.equal(steady(A.setLobby(from, id)).hikaye.lobiDurumu, id);
  const late = A.setGate(player(), 500, true), dark = steady(A.setSeen(late, 'lobi501', false)); assert.equal(A.flagsOf(dark).lobiDonusumuGoruldu, false); assert.equal(dueScene(dark, 'lobi'), 'lobi501'); const cut = steady(A.setSeen(late, 'ihanet500', false)); assert.equal(A.flagsOf(cut).ihanetIzlendi, false); assert.equal(dueScene(cut, 'temiz', 500), 'ihanet500');
});

/* ==================== YÜKSELTMELER ==================== */
test('para: kesin değer yazılır, tavan ve taban aşılmaz', () => { for (const k of ['altin', 'kirik']) { assert.equal(A.setPurse(FULL, k, 1234)[k], 1234); assert.equal(A.setPurse(FULL, k, 1e12)[k], A.GOLD_CAP); assert.equal(A.setPurse(FULL, k, -3)[k], 0); assert.equal(A.setPurse(FULL, k, 'x')[k], 0); } });
test('kollar: her kademe tek tek açılır ve kapanır, tavan yolun izin verdiği yerdir, onarım geri almaz', () => {
  const ids = A.LEVERS.flatMap(g => g.rows.map(r => r.id)); assert.equal(new Set(ids).size, ids.length); assert.deepEqual(A.LEVERS.map(g => g.id), ['demirci', 'kirilim', 'ustalik', 'kostum', 'uyanis', 'run', 'asim', 'tilsim', 'ulti', 'yemin', 'ayna']);
  const end = A.setEnding(player(), 'affet'); for (const g of A.LEVERS) for (const r of g.rows) { const top = A.ceiling(end, r.id); assert.ok(top === r.top || top > r.get(end), `${r.id}: tavan ${top}`); const s = steady(A.pull(end, r.id, top), r.id); assert.equal(r.get(s), top, r.id); assert.equal(r.get(A.pull(s, r.id, 0)), A.bottom(end, r.id), `${r.id}: en alçak`); assert.ok(A.bottom(end, r.id) <= 1, r.id); assert.equal(r.get(A.pull(end, r.id, 9999)) <= r.top, true); }
  const early = A.jump(player(), 20); for (const id of ['uyanis', 'asim', 'yemin', 'kirilim']) for (const r of A.LEVERS.find(g => g.id === id).rows) assert.equal(A.ceiling(early, r.id), 0, `${r.id}: 2. Kitap ister`);
});
test('hepsini maxla ve sıfırla: her sistem tavanında, yuvalar dolu; sıfırlama yolu ve parayı bırakır', () => {
  const s = steady(A.maxAll(A.setEnding(player('sera'), 'affet'))); for (const g of A.LEVERS) for (const r of g.rows) if (g.id !== 'ustalik' && g.id !== 'demirci') assert.equal(r.get(s), r.top, r.id); for (const p of Object.keys(PARTS)) { assert.equal(s.demirci.seviye[p], Math.min(MAX_LEVEL, capOf(s.enBolum))); assert.ok(s.demirci.damga[p]); }
  assert.ok(s.runler.yuva.every(Boolean)); assert.ok(s.tilsim.yuva.every(Boolean)); assert.ok(s.ulti.secili); assert.deepEqual(A.maxAll(s), s, 'ikinci basış bir şey değiştirmez');
  const bare = steady(A.strip(s)); assert.equal(bare.enBolum, s.enBolum); assert.equal(bare.altin, s.altin); for (const g of A.LEVERS) for (const r of g.rows) assert.equal(r.get(bare), A.bottom(s, r.id), r.id);
});
test('hazır profiller: 499 ve 999\'un kapısında, o bölümün izin verdiği her şey açık', () => {
  for (const hero of Object.keys(HEROES)) for (const [id, kitap, far] of [['kitap1', 1, 498], ['kitap2', 2, 998]]) { const s = steady(A.profile(player(hero, 'Deniz'), id)); assert.deepEqual([s.enBolum, s.kosu.bolum, s.hikaye.kitap, s.altin, s.kirik, s.hikaye.seciliKarakter, s.hikaye.oyuncuAdi], [far, far + 1, kitap, A.GOLD_CAP, A.GOLD_CAP, hero, 'Deniz']); assert.deepEqual(A.maxAll(s), s); assert.equal(s.hikaye.finalSecimi, null); assert.ok(gearOf(s).ulti); }
});
test('raf: yol geri gidince kırpılan takım, yol ilerleyince geri gelir; arada değişen takım eskisini unutturur', () => {
  const power = s => [s.demirci.seviye, s.runler, s.ulti, s.kostum, s.kirilim, s.ayna], shelf = A.createShelf(); let s = shelf(FULL, x => A.jump(x, 1)); assert.notDeepEqual(power(s), power(FULL)); s = shelf(s, x => A.jump(x, 750)); s = shelf(s, x => A.jump(x, 999)); assert.deepEqual(power(s), power(FULL));
  s = shelf(s, x => A.jump(x, 1)); s = A.strip(s); assert.deepEqual(power(shelf(s, x => A.jump(x, 999))), power(A.jump(s, 999)));
});
test('geçici kırık kararı yalnızca görünüştür', () => { const s = A.jump(player(), 20), list = shardsOf(s, { 'yok': true }); assert.equal(list.filter(x => x.open).length, 0); const id = list[0].id, one = shardsOf(s, { [id]: true }); assert.ok(one[0].open); assert.ok(one[0].text); assert.equal(one.filter(x => x.open).length, 1); assert.equal(shardsOf(FULL, { [id]: false })[0].open, false); });

/* ==================== SAVAŞA KARIŞMAK ==================== */
function fightAt(s, n, more = {}) { return createBattle({ plan: { ...actPlan(actOf(n), s.enBolum, n), dna: s.hikaye.dna }, kit: { ...gearOf(s), kahraman: s.hikaye.seciliKarakter }, seed: 11, ...more }); }
function tickBy(w, set, input) { A.before(w, set); step(w, input); A.after(w, set); const out = w.events.map(e => ({ ...e })); w.events.length = 0; return out; }
function until(w, done, set = A.freshMeddling(), most = 20, input) { for (let i = 0; i < most / TICK; i++) { if (done()) return true; tickBy(w, set, input); } return done(); }
test('ölümsüzlük: hiçbir oda, boss ve tuzak kahramana değemez; kapatınca darbe yeniden işler', () => {
  const idle = { move: () => ({ x: 0, y: 0, mag: 0 }), consume: () => false, held: () => false }, bare = A.strip(FULL);
  for (const n of [1, 45, 499, 600, 750, 999, 1000]) { const w = fightAt(bare, n), set = Object.assign(A.freshMeddling(), { olumsuz: true }); for (let i = 0; i < 25 / TICK; i++) { const out = tickBy(w, set); assert.ok(!out.some(e => e.type === 'yara' || e.type === 'yenilgi'), `${n}`); } assert.equal(w.hero.hp, w.hero.hpMax, `${n}`); assert.ok(w.phase === 'fight'); }
  const w = fightAt(bare, 999), set = A.freshMeddling(); assert.ok(until(w, () => w.phase === 'lost', set, 120), 'kapalıyken düşülür'); assert.ok(idle);
});
test('tek vuruşta öldür: vurulan düşer, eşiği olan boss eşiğine iner, vurulmayana dokunulmaz', () => {
  const swing = { move: () => ({ x: 0, y: 0, mag: 0 }) }, w = fightAt(A.strip(FULL), 999), set = Object.assign(A.freshMeddling(), { tek: true, olumsuz: true }); assert.ok(until(w, () => w.enemies.some(e => !(e.iron > 0) && e.state !== 'spawn')));
  const e = w.enemies[0], rest = w.enemies.slice(1).map(x => x.hp); w.events.push({ type: 'isabet', foe: e, x: 0, y: 0, dmg: 1, kind: 'savur' }); A.after(w, set); assert.ok(e.hp <= 0); assert.deepEqual(w.enemies.filter(x => x !== e).map(x => x.hp).slice(0, rest.length), rest); assert.ok(swing);
  const b = fightAt(FULL, 750); assert.ok(until(b, () => A.bossIn(b) && A.bossIn(b).state !== 'spawn' && !(A.bossIn(b).iron > 0))); const boss = A.bossIn(b); b.events.push({ type: 'isabet', foe: boss, x: 0, y: 0, dmg: 1, kind: 'savur' }); A.after(b, set); assert.equal(boss.hp, boss.floor); assert.notEqual(boss.state, 'dead');
  const own = fightAt(FULL, 999); until(own, () => own.enemies.length); const f = own.enemies[0], hp = f.hp; own.events.push({ type: 'isabet', foe: f, x: 0, y: 0, dmg: 1, kind: 'tuzak' }); A.after(own, set); assert.equal(f.hp, hp, 'tuzağın vuruşu oyuncunun değildir');
});
test('odayı anında kazan ve kaybet: yalnızca istenen oda; altın ve zafer motorun kendi yolundan gelir', () => {
  for (const n of [1, 499, 500, 750, 1000]) { const w = fightAt(FULL, n), set = A.freshMeddling(), seen = []; set.kazan = { w, room: w.room }; for (let i = 0; i < 40 / TICK && !seen.some(e => e.type === 'temiz' && e.bolum === n); i++) seen.push(...tickBy(w, set)); assert.ok(seen.some(e => e.type === 'temiz' && e.bolum === n), `${n} kazanıldı`); if (n === 750) assert.ok(seen.some(e => e.type === 'kacis')); if (n === 1000) assert.ok(seen.some(e => e.type === 'faz'), 'ikinci yüz de gelir'); }
  const w = fightAt(FULL, 495), set = A.freshMeddling(); set.kazan = { w, room: w.room }; assert.ok(until(w, () => w.room === 1, set, 40)); const n = w.enemies.length; until(w, () => w.phase === 'fight' && w.enemies.length, set, 10); assert.ok(w.enemies.length >= n && w.room === 1); assert.equal(set.kazan, null, 'sonraki odaya geçmez');
  const l = fightAt(FULL, 300), lose = A.freshMeddling(); until(l, () => l.phase === 'fight'); lose.kaybet = true; assert.ok(tickBy(l, lose).some(e => e.type === 'yenilgi')); assert.ok(until(l, () => l.phase === 'lost', lose, 3)); assert.ok(isOver(l)); assert.equal(lose.kaybet, false);
});
test('bossun canı: %50 1000\'de ikinci yüzü, %30 750\'de kaçışı getirir; %1 eşiğin altına inmez; boss yoksa söylenir', () => {
  const room = n => { const w = fightAt(FULL, n); assert.ok(until(w, () => A.bossIn(w) && w.phase === 'fight' && A.bossIn(w).state !== 'spawn', Object.assign(A.freshMeddling(), { olumsuz: true }))); return w; };
  const a = room(1000); assert.equal(A.setBossLife(a, 0.01), 0.5, 'ilk yüzde eşik %50\'dir'); const b = room(750); assert.ok(Math.abs(A.setBossLife(b, 0.01) - 0.3) < 1e-9); const c = room(490); assert.ok(Math.abs(A.setBossLife(c, 0.01) - 0.01) < 0.002); assert.ok(A.bossIn(c).hp >= 1);
  assert.equal(A.setBossLife(fightAt(FULL, 491), 0.5), -1);
});
test('ulti, pasif ve can: oyunun kendi haberiyle dolar; ultisiz ve kahramansız takımda sessizce geri döner', () => {
  for (const hero of Object.keys(HEROES)) { const w = fightAt(A.swapHero(FULL, hero), 999); assert.ok(A.fillUlti(w)); assert.equal(w.hero.ult, 1); assert.ok(w.events.some(e => e.type === 'ulti_hazir')); assert.ok(A.chargePassive(w)); assert.equal(w.hero.yuk, w.hero.kit.pasif.yuk); w.hero.hp = 1; A.healUp(w); assert.equal(w.hero.hp, w.hero.hpMax); }
  const plain = createBattle({ plan: actPlan(1), kit: kitOf(), seed: 1 }); assert.equal(A.fillUlti(plain), false); assert.equal(A.chargePassive(plain), '');
});
test('müdahale yokken savaş kendi başınadır: iki yandaki kancalar dünyayı değiştirmez', () => {
  const run = hook => { const w = fightAt(FULL, 499), set = A.freshMeddling(); for (let i = 0; i < 12 / TICK; i++) { if (hook) A.before(w, set); step(w); if (hook) A.after(w, set); w.events.length = 0; } return [w.hero.hp, w.hero.x, w.hero.y, w.enemies.map(e => [e.x, e.y, e.hp, e.state])]; }; assert.deepEqual(run(true), run(false));
});

/* ==================== SINIRLAR ==================== */
test('Admin yalnızca test sürümünde ve yalnızca yerelde: hesap yazmaz, sunucu adresi bilmez, kapanınca izi kalmaz', () => {
  const core = read('js/atlas/admin.js'), hand = read('js/atlas-admin.js'), main = read('js/main.js'); assert.doesNotMatch(core, /localStorage|indexedDB|\bfetch\b|persist/); assert.doesNotMatch(hand, /localStorage|indexedDB|supabase|persist\(/); assert.match(read('js/shell/config.js'), /export const ADMIN_MODE = (true|false);/);
  assert.match(main, /if \(!ADMIN_MODE \|\| admin/); assert.match(main, /import\('\.\/atlas-admin\.js'\)/); assert.match(hand, /delete probe\.before; delete probe\.after; delete probe\.kirik/); assert.equal(Object.keys(ENDINGS).length, 4);
});
test('Admin Paneli ekranın kenarında durmaz: Ayarlar\'daki ve duraklatma kartındaki düğme açar', () => {
  const drawer = read('js/shell/atlas-admin.js'), main = read('js/main.js'); assert.doesNotMatch(drawer + read('css/admin.css'), /adm-tab/); assert.match(drawer, /document\.body\.append\(box\)/);
  assert.match(read('js/shell/side-screens.js'), /button\(txt\('sideScreens\.showSettings\.6'\), admin,/); assert.match(main, /admin: ADMIN_MODE \? openAdmin : null/); assert.doesNotMatch(main, /settings\.(get|set)\('admin'/); // eski anahtarı kapatmış cihazda da düğme çalışır
  assert.match(read('js/shell/fight-screen.js'), /onAdmin && keyed/); assert.match(read('js/fight.js'), /onAdmin: probe\.open/); assert.match(read('js/atlas-admin.js'), /delete probe\.open/);
});
