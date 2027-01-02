/* ============================================================================
 * tests/v2.uyanis.test.mjs — Hikâyenin mekanik iskeleti: iki dövüş kiti, 500 → 501 kırılımı, Uyanış Katmanı, Savaş DNA'sı, 750 ve 1000.
 * Her sayı gerçek motorda ölçülür. Çalıştır: node --test   (Kurallar: v2/STORY.md, v2/ARCHITECTURE.md)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { FAIR, HERO, TICK } from '../v2/js/core/tuning.js';
import { createBattle, step } from '../v2/js/core/battle.js';
import { bossTip } from '../v2/js/lore.js';
import { bleed, guarding, hitEnemy, kill, setState, strikeHero } from '../v2/js/core/combat.js';
import { createEnemy, pickMove } from '../v2/js/core/enemies.js';
import { afflict, wear } from '../v2/js/core/status.js';
import { CORE, DEEP, MAX_LEVEL, PARTS, SHARD_STEPS, blocked, capOf, freshForge, gainOf, isComboFinisher, kitOf, opensAt, priceOf, shardPrice, shardsIn, spentOn, takeApart, upgrade } from '../v2/js/core/forge.js';
import { FIGHTER_KITS } from '../v2/js/core/fighter-kits.js';
import { trained, freshMastery, withRules } from '../v2/js/core/mastery.js';
import { raiseCostume, wearCostume } from '../v2/js/core/costumes.js';
import { ELEMENTS, setRune } from '../v2/js/core/runes.js';
import { ULTIS, setUlti } from '../v2/js/core/ulti.js';
import { buy } from '../v2/js/core/unlock.js';
import { gearOf } from '../v2/js/core/gear.js';
import { RANK_AT, RANKS, WAKES, awakeBlocked, awakeOpen, awaken } from '../v2/js/core/awaken.js';
import { BLEND, HABITS, freshDna, habitsOf, learn } from '../v2/js/core/dna.js';
import { LOVER, loverOf, weightsOf } from '../v2/js/core/lover.js';
import { ENDINGS, HEROES, chooseEnding, chooseHero, endingDue, endingShelf } from '../v2/js/core/story.js';
import { SCHEMA, clearRoom, freshSave, openSave } from '../v2/js/core/save.js';
import { ACT, OPEN, actPlan, goldAt } from '../v2/js/core/road.js';
import { TOUGH, chiefAt } from '../v2/js/core/bosses.js';

const copy = x => JSON.parse(JSON.stringify(x)), near = (a, b, pay, note) => assert.ok(Math.abs(a - b) <= Math.abs(b) * pay, `${note}: ${a} ≠ ${b}`), IDS = Object.keys(FIGHTER_KITS), KITS = [null, ...IDS];
const kitFor = id => kitOf(undefined, FIGHTER_KITS[id]);
/* Basılı tuşlar: move, tut (basılı), bas (bir kezlik basış) */
const hands = (more = {}) => { const h = { x: 0, y: 0, tut: {}, bas: {}, ...more }; return Object.assign(h, { move: () => ({ x: h.x, y: h.y }), held: k => !!h.tut[k], consume: k => { const on = !!h.bas[k]; h.bas[k] = false; return on; } }); };
/* Önünde bir kukla duran kahraman. d: aradaki uzaklık */
function bout(kit, { d = 80, role = 'bekci', state = 'recover', hp = 1e6, seed = 3 } = {}) {
  const w = createBattle({ kit: { crit: 0, ...kit }, seed }), h = w.hero; w.phase = 'deney'; h.face = h.aim = 0; w.events.length = 0;
  const put = (r, dx, dy = 0, st = state) => { const e = createEnemy(w, r, h.x + dx, h.y + dy); Object.assign(e, { state: st, t: 0, time: 1e9, rest: 1e9, hp, hpMax: hp, poise: 1e7, poiseMax: 1e7, face: Math.PI }); w.enemies.push(e); return e; };
  const e = put(role, d), seen = [];
  const run = (sec, input = hands(), each = () => {}) => { for (let i = 0; i < Math.round(sec / TICK); i++) { w.time += TICK; step(w, input); if (e.state === state) { e.x = h.x + d; e.y = h.y; e.t = 0; } seen.push(...w.events); w.events.length = 0; each(); } };
  return { w, h, e, put, run, seen, count: (type, id) => seen.filter(x => x.type === type && (!id || x.id === id)).length };
}
const dps = (kit, sec = 60) => { const b = bout({ ...kit, crit: 0 }); b.run(sec, hands({ tut: { vur: true } })); return (1e6 - b.e.hp) / sec; };

/* ==================== İKİ KİT ==================== */
test('kitler: tam zincirin saniyedeki hasarı motorda da eşittir; ağırlık, damga ve seviye eşitliği bozmaz', () => {
  const forge = { ...freshForge(), seviye: { namlu: 60, agiz: 0, kabza: 40, balcak: 60, zirh: 60 }, agirlik: 'agir' };
  for (const f of [undefined, forge]) { const [base, ...two] = KITS.map(id => dps({ ...kitOf(f, FIGHTER_KITS[id]), pasif: null })); two.forEach((x, i) => near(x, base, 0.08, IDS[i])); }
});
test('kitler: eşit tavanlar kahramana göre değişmez; ortak ölçü iki kitte de aynıdır', () => {
  const [a, s] = IDS.map(kitFor), base = kitOf();
  for (const k of [a, s]) { assert.deepEqual([k.hp, k.crit, k.dash, k.base], [base.hp, base.crit, base.dash, base.base]); near(k.spin.dmg * k.spin.tur, base.spin.dmg, 1e-9, 'DÖN'); }
  assert.ok(a.swing[0].dmg > base.swing[0].dmg * 1.4, 'Alaz\'ın ilk savuruşu ağırdır'); assert.equal(a.base.dmg, s.base.dmg, 'ama ölçü o değildir');
  const { w } = bout(a), { w: v } = bout(s); assert.deepEqual([w.hero.hpMax, HERO.speed], [v.hero.hpMax, HERO.speed]);
});
test('ortak ölçü: ulti, rün ve kostüm darbesi iki kahramanda da aynı canı götürür', () => {
  const ulti = id => { const b = bout({ ...kitFor(id), pasif: null, ulti: { id: 'yargi', power: 1 } }, { d: 120 }); b.h.ult = 1; b.run(1.5, hands({ bas: { ulti: true } })); return 1e6 - b.e.hp; };
  assert.ok(ulti('alaz') > 0); near(ulti('alaz'), ulti('sera'), 1e-9, 'Yargı'); near(ulti('alaz'), ulti(null), 1e-9, 'Yargı, ortak kit');
  const burn = id => { const b = bout({ ...kitFor(id), pasif: null }); afflict(b.e, 'kor', 3); for (let i = 0; i < 60; i++) wear(b.w, TICK); return 1e6 - b.e.hp; }; assert.ok(burn('alaz') > 0); near(burn('alaz'), burn('sera'), 1e-9, 'Kor izi');
});
test('bitirici: Alaz\'da ikinci, Sera\'da üçüncü savuruştur; zincir de orada başa döner', () => {
  for (const [id, n] of [['alaz', 2], ['sera', 3]]) {
    const kit = kitFor(id); assert.deepEqual(kit.swing.map((_, i) => isComboFinisher(kit, i)), Array.from({ length: n }, (_, i) => i === n - 1));
    const b = bout(kit); b.run(4, hands({ tut: { vur: true } })); const steps = b.seen.filter(x => x.type === 'savurus'); assert.deepEqual(steps.slice(0, n * 2).map(x => x.step), [...Array(n).keys(), ...Array(n).keys()]); steps.forEach(x => assert.equal(x.son, x.step === n - 1));
  }
});
test('Ustalık: VUR kuralları iki zincirde de çalışır ve aynı oranda kazandırır', () => {
  for (const rule of ['saplama', 'belkir']) {
    const gain = KITS.map(id => { const k = { ...kitFor(id), pasif: null, crit: 0 }, poise = kit => { const b = bout(kit); b.run(30, hands({ tut: { vur: true } })); return 1e7 - b.e.poise; }, read = rule === 'saplama' ? dps : poise; return read(withRules(k, [rule])) / read(k); });
    gain.forEach((g, i) => { assert.ok(g > 1.04, `${rule} ${KITS[i]}: ${g}`); near(g, gain[0], 0.04, `${rule} ${KITS[i]}`); });
  }
  const full = freshMastery(); full.puan = { vur: 5, atil: 5, don: 5 }; for (const id of IDS) { const k = trained(kitFor(id), full); assert.ok([...k.swing.flatMap(c => Object.values(c)), ...Object.values(k.spin)].every(x => typeof x !== 'number' || Number.isFinite(x)), id); assert.ok(dps(k, 10) > dps(kitFor(id), 10)); }
});
test('Alaz: geniş yay ve tek ağır DÖN; Sera: dar yay, uzun uç ve çift DÖN, itmesiz', () => {
  const deg = r => r * 180 / Math.PI, [a, s] = [FIGHTER_KITS.alaz, FIGHTER_KITS.sera], far = k => Math.max(...k.swing.map(c => c.reach)), stock = Math.max(...HERO.swing.map(c => c.reach));
  assert.ok(deg(a.swing[0].arc) >= 130 && deg(s.swing[0].arc) <= 100); assert.ok(far(s) / stock >= 1.08 && far(s) / far(a) <= 1.08, `${far(s) / stock}`); assert.ok(far(a) / stock <= 1.03 && s.swing[0].reach / a.swing[0].reach <= 1.08, 'uzunluk bir üslup, üstünlük değil');
  const spin = id => { const b = bout({ ...kitFor(id), pasif: null }, { d: 70 }); let moved = 0; b.run(1.2, hands({ bas: { don: true } }), () => { moved = Math.max(moved, Math.hypot(b.e.kx, b.e.ky)); }); return { n: b.seen.filter(x => x.type === 'isabet' && x.kind === 'don').length, moved, lost: 1e6 - b.e.hp }; };
  const [x, y] = IDS.map(spin); assert.deepEqual([x.n, y.n], [1, 2]); assert.ok(x.moved > 0 && y.moved === 0, `${x.moved} ${y.moved}`); near(x.lost, y.lost, 0.001, 'DÖN\'ün toplamı');
});
test('Kızgın Uç: ucuyla veya hazırlanan rakibe vurunca ısınır, sıradaki vuruş kalkanı kırar; iç beklemesi vardır', () => {
  const kit = kitFor('alaz'), reach = kit.swing[0].reach, near1 = bout(kit, { d: 50 }); near1.run(3, hands({ tut: { vur: true } })); assert.equal(near1.count('pasif'), 0, 'dipten, açık rakibe vurmak ısıtmaz');
  const tip = bout(kit, { d: reach - 6 }); tip.run(12, hands({ tut: { vur: true } })); const hot = tip.count('pasif', 'isindi'), hits = tip.count('pasif', 'kor'); assert.ok(hits >= 3 && hot - hits <= 1, `${hot} ${hits}`); assert.ok(hits <= 12 / kit.pasif.olcu.rest + 1, 'iç bekleme');
  const guard = bout(kit, { d: 60, role: 'kalkanli', state: 'windup' }); guard.e.move = guard.e.cfg.attack; assert.ok(guarding(guard.e)); guard.w.hero.yuk = 0; guard.run(3, hands({ tut: { vur: true } })); assert.ok(guard.count('pasif', 'isindi') > 0, 'hazırlanan rakip ısıtır'); assert.ok(guard.e.broken, 'sıradaki vuruş kalkanı kırar');
});
test('Akış: temiz bitirici ve kusursuz ATIL yük verir, üçte Gümüş Kanama; darbe yükü siler', () => {
  const b = bout(kitFor('sera')), most = []; b.run(6, hands({ tut: { vur: true } }), () => most.push(b.h.yuk)); assert.equal(Math.max(...most), 3); assert.ok(b.count('pasif', 'kanama') >= 1); assert.deepEqual(b.seen.filter(x => x.type === 'pasif').slice(0, 4).map(x => x.id), ['yuk', 'yuk', 'yuk', 'kanama']);
  const c = bout(kitFor('sera')); c.h.yuk = 3; c.run(1, hands({ bas: { don: true } })); assert.equal(c.h.yuk, 0, 'DÖN de harcar'); assert.ok(c.e.gumus > 1.5 && c.e.gumus <= 3); const was = c.e.hp; c.run(0.5); assert.ok(c.e.hp < was, 'kanar'); c.run(3); const end = c.e.hp; c.run(0.5); assert.equal(c.e.hp, end, 'üç saniyede diner');
  const d = bout(kitFor('sera')); d.h.yuk = 2; strikeHero(d.w, { kind: 'disc', x: d.h.x, y: d.h.y, r: 60 }, d.e, 5); d.run(TICK); assert.ok(d.h.hp < d.h.hpMax); assert.equal(d.h.yuk, 0);
});
test('pasifler birbirine yakın katkı verir ve seçim yapılmamış kayıtta hiçbiri yoktur', () => {
  const [a, s] = IDS.map(id => { const kit = kitFor(id), d = id === 'alaz' ? kit.swing[0].reach - 4 : 80, sum = k => { const b = bout({ ...k, crit: 0 }, { d }); b.run(60, hands({ tut: { vur: true } })); return 1e6 - b.e.hp; }; return sum(kit) / sum({ ...kit, pasif: null }) - 1; });
  for (const x of [a, s]) assert.ok(x > 0.03 && x < 0.16, `${a} ${s}`); const w = freshSave(); assert.deepEqual(gearOf(w).kahraman, ''); assert.equal(gearOf(w).pasif, null); chooseHero(w, 'sera'); assert.equal(gearOf(w).kahraman, 'sera'); assert.equal(gearOf(w).swing.length, 3);
});

/* ==================== 500 → 501 ==================== */
const rich = (bolum, more = {}) => { const s = freshSave(1); s.enBolum = bolum - 1; clearRoom(s, bolum, 1); return Object.assign(s, { altin: 1e6, kirik: 500, kosu: null }, more); };
test('500 zaferi: kitap, sığınak ve bayrak tek yazmada döner; altın, Kırık ve hiçbir yükseltme silinmez', () => {
  const s = freshSave(1); s.enBolum = 499; Object.assign(s, { altin: 4321, kirik: 17 }); for (const p of Object.keys(PARTS)) s.demirci.seviye[p] = 40; chooseHero(s, 'alaz', 'Deniz'); const kit = JSON.stringify(gearOf(s)), was = copy(s);
  assert.deepEqual([s.hikaye.kitap, s.hikaye.lobiDurumu, s.hikaye.ihanetGecildi], [1, 'sicak', false]); clearRoom(s, 500, 1);
  assert.deepEqual([s.hikaye.kitap, s.hikaye.lobiDurumu, s.hikaye.ihanetGecildi, s.enBolum], [2, 'bos', true, 500]); assert.equal(JSON.stringify(gearOf(s)), kit); for (const k of Object.keys(was).filter(k => !['hikaye', 'enBolum', 'kosu'].includes(k))) assert.deepEqual(s[k], was[k], k);
  assert.equal(openSave(copy(s)).durum, 'tamam'); clearRoom(s, 12, 1); assert.equal(s.hikaye.kitap, 2, 'eski bölümü oynamak geri almaz');
});
test('göç: şema 8 kaydı kayıpsız yükselir; 501 alanları boş gelir, 500\'ü geçmiş kaydın bayrağı kurulur', () => {
  for (const [n, book] of [[40, 1], [500, 2], [760, 2]]) {
    const s = rich(n), old = copy(s); s.demirci.seviye.namlu = old.demirci.seviye.namlu = 21; old.v = 8; for (const k of ['ihanetGecildi', 'ilkYuzlesmeGecildi']) delete old.hikaye[k]; old.hikaye.dna = { ornek: 0, kacis: 0, ritim: 0, tereddut: 0 }; delete old.kostum.uyanis; delete old.runler.asim; delete old.ulti.yemin;
    const o = openSave(old); assert.equal(o.durum, 'yukseldi'); assert.equal(o.save.v, SCHEMA); assert.deepEqual([o.save.altin, o.save.kirik, o.save.enBolum, o.save.demirci.seviye.namlu], [1e6, 500, n, 21]);
    assert.deepEqual([o.save.hikaye.kitap, o.save.hikaye.ihanetGecildi, o.save.hikaye.ilkYuzlesmeGecildi], [book, book === 2, n >= 750]); assert.deepEqual(o.save.hikaye.dna, freshDna()); for (const w of Object.values(WAKES)) assert.ok(Object.values(w.of(o.save)).every(x => x === 0)); assert.equal(openSave(copy(o.save)).durum, 'tamam');
  }
});

/* ==================== UYANIŞ KATMANI ==================== */
test('Yasak Ocak: 1000\'e kadar yeni seviye gelir, her seviye bir öncekinden az güç verir, eşikler Kırık ister', () => {
  assert.deepEqual([capOf(500), capOf(990), capOf(OPEN)], [DEEP + 1, MAX_LEVEL, MAX_LEVEL]); for (let l = DEEP + 1; l <= MAX_LEVEL; l++) assert.equal(opensAt(l), (l - CORE + 9) * ACT + 1);
  for (const p of Object.keys(PARTS)) for (let l = DEEP + 1; l < MAX_LEVEL; l++) { const up = gainOf(p, l + 1) - gainOf(p, l), last = gainOf(p, l) - gainOf(p, l - 1); assert.ok(up > 0 && up < last, `${p} ${l}`); assert.ok(priceOf(l) > priceOf(l - 1)); }
  const s = rich(OPEN, { kirik: 2 }); s.demirci.seviye.namlu = 69; assert.equal(shardPrice(69), SHARD_STEPS[70]); assert.ok(upgrade(s, 'namlu')); assert.equal(s.kirik, 0); while (upgrade(s, 'namlu')); assert.deepEqual([s.demirci.seviye.namlu, blocked(s, 'namlu')], [79, 'kirik']);
  const gold = s.altin + spentOn(s.demirci), shards = shardsIn(s.demirci); assert.equal(shards, 2); takeApart(s); assert.deepEqual([s.altin, s.kirik], [gold, shards], 'sökmek ikisini de verir');
});
test('Uyanış: üç sütun da 500 geçilince açılır, altın ve Kırık birlikte düşer, kademe yolla açılır', () => {
  const locked = rich(499); assert.ok(!awakeOpen(locked)); for (const [kol, w] of Object.entries(WAKES)) for (const id of Object.keys(w.liste)) { assert.equal(awakeBlocked(locked, kol, id), 'kitap'); assert.ok(!awaken(locked, kol, id)); }
  for (const [kol, w] of Object.entries(WAKES)) for (const id of Object.keys(w.liste)) {
    const s = rich(500); if (kol === 'kostum') { if (!s.kostum.seviye[id]) { assert.equal(awakeBlocked(s, kol, id), 'kilit'); raiseCostume(s, id); } } else if (kol === 'run') { if (ELEMENTS[id].altin) { assert.equal(awakeBlocked(s, kol, id), 'kilit'); buy(s, ELEMENTS[id], id, s.runler.acik); } } else if (ULTIS[id].altin) { assert.equal(awakeBlocked(s, kol, id), 'kilit'); buy(s, ULTIS[id], id, s.ulti.acik); }
    const { altin, kirik } = s; assert.ok(awaken(s, kol, id), `${kol} ${id}`); assert.deepEqual([w.of(s)[id], altin - s.altin, kirik - s.kirik], [1, w.altin[0], w.kirik[0]]); assert.equal(awakeBlocked(s, kol, id), 'yol');
    s.enBolum = RANK_AT[2]; const poor = copy(s); poor.kirik = 0; assert.equal(awakeBlocked(poor, kol, id), 'kirik'); poor.altin = 0; assert.equal(awakeBlocked(poor, kol, id), 'altin'); assert.ok(awaken(s, kol, id) && awaken(s, kol, id)); assert.equal(awakeBlocked(s, kol, id), 'son'); assert.equal(openSave(copy(s)).save && w.of(openSave(copy(s)).save)[id], RANKS);
    for (let k = 0; k < RANKS; k++) assert.doesNotMatch(w.liste[id].ne(k), /undefined|NaN/); assert.notEqual(w.liste[id].ne(0), w.liste[id].ne(2));
  }
  assert.ok(!awaken(rich(900), 'kostum', 'constructor') && !awaken(rich(900), 'yok', 'kor'));
});
test('Uyanış: bozuk, sahipsiz veya yolun açmadığı kademe kayıttan alınmaz', () => {
  const s = rich(660); awaken(s, 'kostum', s.kostum.secili); const bad = copy(s); bad.kostum.uyanis = { [s.kostum.secili]: 9, sur: 2, constructor: 3 }; bad.runler.asim = { kor: 'x', kul: 3 }; bad.ulti.yemin = 5; const o = openSave(bad); assert.equal(o.durum, 'onarildi');
  assert.deepEqual([o.save.kostum.uyanis[s.kostum.secili], o.save.kostum.uyanis.sur, o.save.runler.asim.kor, o.save.runler.asim.kul], [2, 0, 0, 0]); assert.ok(Object.values(o.save.ulti.yemin).every(x => x === 0)); assert.equal(openSave(copy(o.save)).durum, 'tamam');
  const back = copy(s); back.enBolum = 300; assert.ok(Object.values(openSave(back).save.kostum.uyanis).every(x => x === 0));
});
/* Bütün sütunları açık, istenen kostümü giymiş kayıt */
const woken = (rank, { costume = 'gece', runes = ['kor'], ulti = 'firtina', hero = null } = {}) => {
  const s = rich(OPEN); s.altin = 1e8; s.kirik = 1e4; if (hero) chooseHero(s, hero); raiseCostume(s, costume); wearCostume(s, costume); for (const id of Object.keys(ELEMENTS)) if (ELEMENTS[id].altin) buy(s, ELEMENTS[id], id, s.runler.acik); for (const id of Object.keys(ULTIS)) if (ULTIS[id].altin) buy(s, ULTIS[id], id, s.ulti.acik);
  runes.forEach((id, i) => setRune(s, i, id)); setUlti(s, ulti); for (let i = 0; i < rank; i++) { awaken(s, 'kostum', costume); awaken(s, 'yemin', ulti); for (const id of runes) awaken(s, 'run', id); } return s;
};
test('Uyanış ham güç satmaz: can, darbe, kritik ve DÖN\'ün gücü aynı kalır; yalnızca takılı olan işler', () => {
  for (const costume of Object.keys(WAKES.kostum.liste)) { const [a, b] = [0, 3].map(n => gearOf(woken(n, { costume }))); assert.deepEqual([b.hp, b.crit, b.swing, b.base, b.spin.dmg, b.ulti.power], [a.hp, a.crit, a.swing, a.base, a.spin.dmg, a.ulti.power], costume); assert.ok(b.uyanis && !a.uyanis); }
  const s = woken(3), k = gearOf(s); assert.ok(k.dash.rest < gearOf(woken(0)).dash.rest); assert.ok(k.ulti.tempo > 1 && k.asim.kor > 1); s.kostum.secili = 'kizil'; assert.equal(gearOf(s).uyanis.kostum, '', 'uyanmamış kostüm'); setRune(s, 0, 'ayaz'); assert.deepEqual(gearOf(s).uyanis.asim, {});
});
test('Kostüm Uyanışı: altısının da işi savaşta ölçülür', () => {
  const wearing = (costume, n, hero) => ({ ...gearOf(woken(n, { costume, runes: [], hero })), crit: 0 });
  const cut = n => { const b = bout(wearing('kizil', n)); b.run(8, hands({ tut: { vur: true } })); return 1e6 - b.e.hp; }; assert.ok(cut(3) > cut(1) && cut(1) > cut(0), 'Açık Yara');
  for (const hero of IDS) { const b = bout(wearing('kizil', 2, hero)); b.run(6, hands({ tut: { vur: true } })); assert.ok(b.count('uyanis', 'kizil') >= 3, `${hero}: bitirici tetikler`); }
  const blow = (kit, source) => { const { w, h, e, run } = bout(kit), was = h.hp; strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, { x: e.x, y: e.y, role: 'hamleci', ...source }, 20); run(TICK); return { lost: was - h.hp, safe: h.safe }; };
  const thorn = { role: 'diken', trap: 'diken' }; assert.ok(blow(wearing('dag', 3), thorn).lost < blow(wearing('dag', 0), thorn).lost * 0.6, 'Taş Post'); assert.equal(blow(wearing('dag', 3)).lost, blow(wearing('dag', 0)).lost, 'rakibin darbesine dokunmaz');
  assert.ok(wearing('simya', 3).tepkimeAra < 1); const [k0, k3] = [0, 3].map(n => wearing('kaftan', n)); assert.ok(k3.spin.recover < k0.spin.recover && k3.pasifGuc > 1);
  assert.ok(blow(wearing('sur', 3)).safe > blow(wearing('sur', 0)).safe + 0.2, 'Sağlam Duruş');
});
test('Rün Aşımı: izi derinleştirir, ikinci kademede koşullu tetik açar; bitiriciye bakan tetik iki kahramanda da çalışır', () => {
  const burn = n => { const b = bout({ ...gearOf(woken(n)), costume: null }); afflict(b.e, 'kor', 9); for (let i = 0; i < 60; i++) wear(b.w, TICK); return 1e6 - b.e.hp; }; near(burn(1) / burn(0), 1.15, 0.01, 'iz'); assert.ok(burn(3) > burn(1));
  for (const hero of IDS) for (const el of ['ayaz', 'pas']) for (const slots of [[el, '', ''], hero === 'alaz' ? ['', el, ''] : ['', '', el]]) { const on = n => { const b = bout({ ...gearOf(woken(n, { hero, runes: slots })), costume: null, crit: 0 }); b.run(8, hands({ tut: { vur: true } })); return b.count('uyanis', el); }; const s = woken(1, { hero, runes: slots }); assert.equal(gearOf(s).uyanis.asim[el] >= 1, true); assert.ok(on(3) > 0, `${hero} ${el} ${slots}`); }
  const b = bout({ ...gearOf(woken(2)), costume: null }), other = b.put('hamleci', 130); afflict(b.e, 'kor', 5); b.e.hp = 0; kill(b.w, b.e, 'vur'); b.run(TICK * 2); assert.ok(other.tags.kor > 0, 'yanarken düşen, izi yanındakine sıçratır');
});
test('Kırık Yemin: ulti daha çabuk dolar, ikinci kademe zırhı parçalar, üçüncüsü arkasında etki bırakır', () => {
  const fill = n => { const b = bout({ ...gearOf(woken(n)), costume: null }); b.run(3, hands({ tut: { vur: true } })); return b.h.ult; }; near(fill(1) / fill(0), 1.12, 0.02, 'tempo');
  const use = (n, ulti, d = 90) => { const b = bout({ ...gearOf(woken(n, { ulti, runes: [] })), costume: null }, { d }); b.h.ult = 1; b.run(1.6, hands({ bas: { ulti: true } })); return b; };
  for (const ulti of Object.keys(ULTIS)) { assert.ok(!use(1, ulti).e.tags.erimis, ulti); assert.ok(use(3, ulti).e.tags.erimis > 0, ulti); } assert.ok(use(3, 'siginak').e.tags.curuk > 0); assert.ok(use(3, 'firtina').h.surge > use(2, 'firtina').h.surge);
});

/* ==================== SAVAŞ DNA'SI ==================== */
const fight = (input, { seed = 4, plan = actPlan(3, 20, 21), sec = 8, kit = {} } = {}) => { const w = createBattle({ plan, kit: { ...kitOf(), hp: 1e6, ...kit }, seed }); let iz; for (let i = 0; i < 60 * 90 && !iz; i++) { input.each?.(w, i); step(w, input); iz = w.events.find(e => e.type === 'temiz')?.iz; w.events.length = 0; if (i > sec * 60) for (const e of w.enemies) if (e.state === 'roam') { e.bleed = 1; e.bleedBy = 1e7; } } return iz; };
test('DNA: aynı savaş aynı ölçümü verir; dört ölçüt oyuncunun yaptığını okur', () => {
  const idle = fight(hands()), dodge = fight(hands({ each(_, i) { if (i % 50 === 0) this.bas.atil = true; } })), spin = fight(hands({ each() { this.bas.don = true; } }));
  assert.deepEqual(fight(hands()), idle); assert.deepEqual(Object.keys(idle), Object.keys(HABITS)); assert.ok(dodge.atilSikligi > idle.atilSikligi + 0.2); assert.ok(spin.donOrani > 0.6 && idle.donOrani === 0); assert.equal(idle.ultiZamanlamasi, null, 'ulti dolmadıysa ölçülmez');
  const ult = use => fight(hands({ each(w) { if (w.time < 0.1 || use) { if (w.hero.act !== 'ulti') w.hero.ult = 1; } this.bas.ulti = use; } }), { kit: { ulti: { id: 'firtina', power: 1 } } }); assert.ok(ult(false).ultiZamanlamasi > 0.9 && ult(true).ultiZamanlamasi < 0.5);
  const drift = way => fight(hands({ each(w) { const h = w.hero, e = w.enemies[0]; if (!e) return; const d = Math.hypot(h.x - e.x, h.y - e.y) || 1; this.x = (h.x - e.x) / d * way; this.y = (h.y - e.y) / d * way; } })).mesafeTercihi; assert.ok(drift(1) > drift(-1) + 0.05, `${drift(1)} ${drift(-1)}`);
});
test('DNA: her bölüm sonunda kayan ortalamayla yazılır, kayıtta aynen gidip gelir', () => {
  const s = freshSave(1), high = { atilSikligi: 1, donOrani: 0, mesafeTercihi: 0.5, ultiZamanlamasi: null }; clearRoom(s, 1, 1, high); assert.deepEqual(s.hikaye.dna, { ornek: 1, atilSikligi: 1, donOrani: 0, mesafeTercihi: 0.5, ultiZamanlamasi: 0.5, komboDisiplini: 0.5, agresiflikBaskisi: 0.5, pasifUstaligi: 0.5, tehlikeRefleksi: 0.5 }, 'ölçülmeyen alışkanlık yerinde kalır');
  for (let n = 2; n <= 12; n++) clearRoom(s, n, 1, high); clearRoom(s, 13, 1, { ...high, atilSikligi: 0 }); near(s.hikaye.dna.atilSikligi, 1 - BLEND, 0.001, 'yeni bölümün payı'); assert.equal(s.hikaye.dna.ornek, 13); clearRoom(s, 13, 1, null); assert.equal(s.hikaye.dna.ornek, 13, 'ölçülemeyen bölüm katılmaz');
  const o = openSave(copy(s)); assert.equal(o.durum, 'tamam'); assert.deepEqual(o.save.hikaye.dna, s.hikaye.dna); assert.equal(learn(freshDna(), null), false);
  assert.deepEqual(habitsOf(freshDna(), 2), []); assert.deepEqual(habitsOf({ ornek: 5, atilSikligi: 0.9, donOrani: 0.05, mesafeTercihi: 0.5, ultiZamanlamasi: 0.6 }, 2).map(x => [x.id, x.yon]), [['donOrani', -1], ['atilSikligi', 1]]);
});

/* ==================== 750 VE 1000 ==================== */
const DNA = { ornek: 40, atilSikligi: 0.95, donOrani: 0.02, mesafeTercihi: 0.6, ultiZamanlamasi: 0.5 };
/* Sevgili'nin odası; kahraman ölmez. */
function duel(n, hero = null, seed = 5) {
  const s = rich(n - 1); if (hero) chooseHero(s, hero); const w = createBattle({ plan: { ...actPlan(n / ACT, n - 1, n), dna: DNA }, kit: { ...gearOf(s), hp: 1e6, crit: 0 }, seed }), seen = []; w.traps.length = 0;
  const run = (sec, input = hands(), each = () => {}) => { for (let i = 0; i < Math.round(sec / TICK); i++) { step(w, input); seen.push(...w.events); w.events.length = 0; if (each() === false) break; } };
  run(6, hands(), () => { const b = w.enemies[0]; return !(b && b.state !== 'spawn'); }); return { s, w, b: w.enemies[0], seen, run, n: type => seen.filter(e => e.type === type).length };
}
test('Sevgili oyuncunun seçmediği kahramanın kitiyle dövüşür; her hamlesi uyarır ve kaçacak süre bırakır', () => {
  for (const n of [750, 1000]) for (const [hero, other] of [['alaz', 'sera'], ['sera', 'alaz'], [null, 'sera']]) {
    const c = loverOf(chiefAt(n), hero, DNA), kit = FIGHTER_KITS[other], chain = Object.keys(c.moves).filter(k => k.startsWith('kesik')); assert.equal(c.kahraman, other); assert.equal(chain.length, kit.swing.length); chain.forEach((k, i) => assert.equal(c.moves[k].sonra, i < chain.length - 1 ? `kesik${i + 2}` : undefined)); assert.equal(!!c.moves.don2, kit.spin.tur === 2); assert.equal('yemin' in c.moves, n === 1000);
    for (const [k, m] of Object.entries(c.moves)) { assert.ok(m.lock >= 0.3 && m.recover > 0 && m.dmg > 0, k); assert.ok(m.range <= FAIR, k); } const sum = chain.reduce((t, k) => t + c.moves[k].dmg, 0); near(sum, LOVER.zincir * (1 - TOUGH.darbe * n / OPEN) * (n === OPEN ? LOVER.tac.dmg : 1), 0.05, 'zincirin toplamı kitten bağımsızdır');
    const d = duel(n, hero); assert.equal(d.b.cfg.kahraman, other); const kinds = new Set(); d.run(40, hands(), () => { d.b.hp = d.b.hpMax; if (d.b.state === 'windup') kinds.add(d.b.move); }); assert.ok(kinds.size >= chain.length + 1, `${n} ${hero}: ${kinds.size} hamle`); assert.equal(d.w.enemies.length, 1, 'düelloda yardım yoktur');
  }
});
test('uyarlanma gerçektir ama yalnızca sıklıktır: 750 bir, 1000 iki alışkanlığa bakar; hiçbir hamle yarısından çok ağırlaşmaz', () => {
  const [a, b] = [750, 1000].map(n => loverOf(chiefAt(n), 'alaz', DNA)), bare = loverOf(chiefAt(1000), 'alaz'); assert.deepEqual([a.aliskanlik.map(x => x.id), b.aliskanlik.map(x => x.id)], [['donOrani'], ['donOrani', 'atilSikligi']]); assert.deepEqual(bare.tart, {}); for (const c of [a, b]) for (const [k, x] of Object.entries(c.tart)) assert.ok(k in c.moves && x > 1 && x <= 1 + LOVER.uyum, `${k} ${x}`);
  assert.deepEqual(b.moves, bare.moves, 'uyarı ve hasar değişmez');
  for (const id of Object.keys(HABITS)) for (const yon of [1, -1]) for (const c of [a, b]) { const w = weightsOf([{ id, yon, guc: 1 }], c.moves, LOVER.uyum); assert.equal(Object.keys(w).length, 1); assert.ok(Object.keys(w)[0] in c.moves); }
  const w = createBattle({ seed: 9 }), list = ['kesik1', 'don', 'atil'], got = { kesik1: 0, don: 0, atil: 0 }; for (let i = 0; i < 60000; i++) got[pickMove(w, list, { kesik1: 1.5 })]++; near(got.kesik1 / got.don, 1.5, 0.03, 'seçim ağırlığı');
});
test('Savaş DNA\'sı gerçek dövüşte iş görür: çok atılana hızlı kesik sıklaşır; aynı hamle en çok iki kez üst üste gelir', () => {
  const fight = dna => { const got = {}; let all = 0, most = 0;
    for (let seed = 1; seed <= 10; seed++) { const s = rich(999); chooseHero(s, 'alaz'); const w = createBattle({ plan: { ...actPlan(100, 999, 1000), dna }, kit: { ...gearOf(s), hp: 1e6 }, seed }), i = hands(); w.traps.length = 0; let last = '', run = 0;
      for (let t = 0; t < 60 / TICK; t++) { const h = w.hero, b = w.enemies[0]; if (b && b.state !== 'spawn') { b.hp = b.hpMax; const a = Math.atan2(b.y - h.y, b.x - h.x), d = Math.hypot(b.x - h.x, b.y - h.y), k = d > 190 ? 1 : d < 120 ? -1 : 0; i.x = Math.cos(a) * k; i.y = Math.sin(a) * k; } w.hero.hp = w.hero.hpMax; w.events.length = 0; step(w, i);
        for (const e of w.events) if (e.type === 'uyari' && e.role === 'bekci') { const id = Object.keys(b.cfg.moves).find(x => b.cfg.moves[x] === b.move); if (b.cfg.moves[id].from > 900) continue; run = id === last ? run + 1 : 1; last = id; most = Math.max(most, run); got[id] = (got[id] || 0) + 1; all++; } } }
    assert.ok(most <= LOVER.ustuste, `${most} kez üst üste`); return id => (got[id] || 0) / all; };
  const plain = fight(null), learned = fight({ ...DNA, atilSikligi: 1, donOrani: 0.12, mesafeTercihi: 0.5 }); assert.ok(learned('kesik1') > plain('kesik1') * 1.12, `${plain('kesik1').toFixed(3)} → ${learned('kesik1').toFixed(3)}`);
});
test('750: canı %30\'a inince kaçar; hiçbir hasar yolu eşiği delmez, zafer ve ödül tamdır, 751 açılır', () => {
  const ways = { darbe: (w, b) => hitEnemy(w, b, { dmg: 1e9, poise: 1, push: 0, x: 0, y: 0, kind: 'vur' }), ulti: (w, b) => hitEnemy(w, b, { dmg: 1e9, poise: 1e9, push: 0, x: 0, y: 0, kind: 'yargi', through: true }), infaz: (w, b) => kill(w, b, 'kirilim'), kanama: (w, b) => { b.bleed = 1; b.bleedBy = 1e9; bleed(w, b, TICK); }, gumus: (w, b) => { b.gumus = 1; b.gumusBy = 1e9; bleed(w, b, TICK); }, iz: (w, b) => { afflict(b, 'kor', 5); w.hero.kit = { ...w.hero.kit, base: { ...w.hero.kit.base, dmg: 1e9 } }; wear(w, TICK); } };
  for (const [ad, hurt] of Object.entries(ways)) for (const hero of IDS) {
    const d = duel(750, hero), { b, w } = d; hurt(w, b); if (ad === 'infaz') { assert.ok(b.hp > 0 && b.state !== 'dead', 'İnfaz eşiği atlamaz'); hitEnemy(w, b, { dmg: 1e9, poise: 1, push: 0, x: 0, y: 0, kind: 'vur' }); }
    assert.equal(b.hp, b.hpMax * LOVER.kacis, ad); d.run(TICK); assert.equal(b.state, 'dead'); assert.equal(d.n('kacis'), 1); assert.equal(d.n('olum'), 0, 'ölmedi, kaçtı'); const life = w.hero.hp; d.run(4); assert.equal(w.phase, 'won', ad); assert.equal(w.gold, goldAt(750)); assert.equal(w.tally.kills, 1); assert.equal(w.hero.hp >= life, true); assert.equal(d.n('faz'), 0);
    const done = d.seen.find(e => e.type === 'temiz'); assert.equal(done.bolum, 750); clearRoom(d.s, 750, 1, done.iz); assert.deepEqual([d.s.enBolum, d.s.hikaye.ilkYuzlesmeGecildi], [750, true]); assert.equal(openSave(copy(d.s)).durum, 'tamam');
  }
  const d = duel(750, 'alaz'); d.b.hp = d.b.hpMax * 0.31; d.run(3); assert.notEqual(d.b.state, 'dead', '%31\'de sürer'); assert.equal(rich(749).hikaye.ilkYuzlesmeGecildi, false);
});
test('1000: yarı canda ikinci yüz: can yenilenmez, kısa dokunulmazlık ve itme gelir, sonra ölür', () => {
  const d = duel(1000, 'sera'), { b, w } = d, hit = dmg => hitEnemy(w, b, { dmg, poise: 0, push: 0, x: 0, y: 0, kind: 'vur' }); b.bleed = 9; b.bleedBy = 1; hit(1e9); assert.equal(b.hp, b.hpMax / 2); const { x, y } = w.hero, far = () => Math.hypot(w.hero.x - from.x, w.hero.y - from.y), from = { x: b.x, y: b.y }; w.hero.kx = w.hero.ky = 0; const at = far(); d.run(TICK);
  assert.equal(d.n('faz'), 1); assert.ok(b.iron > 0 && b.rage && b.faz === 2 && !b.bleed); hit(1e9); kill(w, b, 'kirilim'); assert.equal(b.hp, b.hpMax / 2, 'dokunulmaz ve iyileşmedi'); d.run(0.3); assert.ok(far() > at + 20 && Math.hypot(w.hero.x - x, w.hero.y - y) < 80, 'hafifçe geri iter');
  d.run(LOVER.gecis.iron); assert.equal(b.iron, 0); assert.equal(b.hp, b.hpMax / 2); setState(b, 'recover', 1); hit(b.hpMax * 0.1); assert.ok(b.hp < b.hpMax * 0.41); d.run(20); assert.equal(d.n('faz'), 1, 'geçiş bir kezdir'); setState(b, 'recover', 1); hit(1e9); d.run(4); assert.equal(d.n('olum'), 1); assert.equal(w.phase, 'won'); assert.equal(w.seals.length, 0);
});
test('1000: hamlesi çıkana kadar VUR\'u karşılar, DÖN\'ü ve ultiyi karşılayamaz; açıkken her darbe işler; 750 karşılamaz', () => {
  const lose = (n, state, kind) => { const { b, w } = duel(n, 'alaz'); setState(b, state, 1); const was = b.hp, dmg = b.hpMax * 0.05; const out = hitEnemy(w, b, { dmg, poise: 1, push: 0, x: 0, y: 0, kind }); return [Math.round((was - b.hp) / dmg * 100) / 100, out]; }, { karsi } = LOVER.tac;
  for (const state of ['roam', 'windup']) { assert.deepEqual(lose(1000, state, 'vur'), [karsi, 'block'], state); for (const kind of ['don', 'firtina', 'yargi']) assert.deepEqual(lose(1000, state, kind), [1, 'hit'], `${state} ${kind}`); assert.deepEqual(lose(750, state, 'vur'), [1, 'hit']); }
  for (const state of ['strike', 'recover']) assert.deepEqual(lose(1000, state, 'vur'), [1, 'hit'], state); assert.ok(lose(1000, 'stagger', 'vur')[0] > 1);
  assert.notEqual(bossTip(100, chiefAt(1000)), bossTip(75, chiefAt(750)), 'Taht\'ın kendi ipucu vardır');
});
test('1000: Bozuk Tutulma mühürleri yalnızca ikinci yüzde iner, önce uyarır; çıkan yanmaz, duran yanar', () => {
  const d = duel(1000, 'alaz'), { b, w } = d; d.run(12); assert.equal(d.n('muhur_uyari'), 0); b.hp = b.hpMax / 2; d.run(TICK); Object.assign(w.axes, { predict: 0 }); let laid = 0, waited = 0; const still = () => { b.rest = 99; if (b.state !== 'roam') setState(b, 'roam'); b.x = 80; b.y = 80; };
  d.run(3, hands(), () => { still(); if (w.seals.some(s => s.state === 'warn')) { if (!laid) laid = w.hero.hp; waited += TICK; assert.equal(w.hero.hp, laid, 'uyarı sürerken yakmaz'); } }); near(waited, LOVER.muhur.warn, 0.05, 'uyarı süresi'); assert.ok(d.seen.some(e => e.type === 'yara'), 'duran yanar'); assert.equal(d.n('muhur'), LOVER.muhur.n);
  const e = duel(1000, 'alaz', 8); e.b.hp = e.b.hpMax / 2; e.run(TICK); e.w.hero.hp = e.w.hero.hpMax; const walk = hands(); e.seen.length = 0; e.run(3.2, walk, () => { e.b.rest = 99; if (e.b.state !== 'roam') setState(e.b, 'roam'); e.b.x = 80; e.b.y = 80; const s = e.w.seals[0]; walk.x = s ? Math.cos(Math.atan2(e.w.seals[1].y - s.y, e.w.seals[1].x - s.x) + Math.PI / 2) : 0; walk.y = s ? Math.sin(Math.atan2(e.w.seals[1].y - s.y, e.w.seals[1].x - s.x) + Math.PI / 2) : 0; }); assert.equal(e.n('muhur'), LOVER.muhur.n); assert.equal(e.n('yara'), 0, 'yürüyerek çıkılır');
});
test('1000 zaferi: final bir kez seçilir, kalıcı yazılır ve raf açılır', () => {
  for (const id of Object.keys(ENDINGS)) { const s = rich(999); assert.ok(!endingDue(s)); clearRoom(s, 1000, 1); assert.ok(endingDue(s)); assert.deepEqual(endingShelf(s), []); assert.ok(chooseEnding(s, id)); assert.ok(!endingDue(s) && !chooseEnding(s, 'affet')); const o = openSave(copy(s)); assert.equal(o.durum, 'tamam'); assert.equal(o.save.hikaye.finalSecimi, id); assert.equal(endingShelf(o.save).find(x => x.durum === 'muhurlendi').id, id); }
  assert.deepEqual(Object.keys(HEROES), IDS);
});
