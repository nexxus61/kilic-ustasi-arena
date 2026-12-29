/* ============================================================================
 * tests/v2.contract.test.mjs — v2 çekirdek kontratı ve kabuk modüllerinin birim testleri.
 * Çalıştırma: node --test   (Paket kurmaz, ağa çıkmaz; ağ ve depolama taklittir.)
 * ==========================================================================*/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CORE, EVENTS, HEALING, SAFE_POINTS, SHELL, STATS, SYSTEMS, SYSTEM_IDS, WORLD, contractProblems } from '../v2/js/core/contract.js';
import * as prog from '../v2/js/core/progression.js';
import { clampWorld, hardCap, powerIndex, resolveStats } from '../v2/js/core/stats.js';
import { createHealingBudget } from '../v2/js/core/healing-budget.js';
import { createBus } from '../v2/js/core/event-bus.js';
import { createCore } from '../v2/js/core/core.js';
import { PORTS, assertPorts, silentPorts } from '../v2/js/core/ports.js';
import * as schema from '../v2/js/core/save-schema.js';
import { SESSION_KEY, checkAdmin, sameUser } from '../v2/js/shell/gate.js';
import { LOCAL_LIMIT, createStore } from '../v2/js/shell/store.js';
import { hasTraces, installWorker, wipeTraces } from '../v2/js/shell/traces.js';
import { createQuality, suggestLevel } from '../v2/js/shell/quality.js';
import { BUFFER_MS, createInput } from '../v2/js/shell/input.js';
import { createAudio } from '../v2/js/shell/audio.js';
import { DOC, permanentAll, renderDoc } from './v2.tables.mjs';

const clone = v => JSON.parse(JSON.stringify(v));
const near = (a, b, text) => assert.ok(Math.abs(a - b) < 1e-9, `${text || ''} ${a} ≠ ${b}`);
const everything = Object.fromEntries(SYSTEMS.filter(s => s.katman).map(s => [s.id, s.stat]));

/* ==================== İLERLEME ==================== */
test('1000 bölüm: 100 perde × 10 oda, 80 ara ve 20 büyük boss, 500\'de tek final', () => {
  const all = Array.from({ length: 1000 }, (_, i) => prog.stageInfo(i + 1)), count = f => all.filter(f).length;
  assert.equal(new Set(all.map(s => s.perde)).size, 100);
  assert.ok(all.every(s => s.oda >= 1 && s.oda <= 10));
  assert.equal(count(s => s.tur === 'ara_boss'), 80);
  assert.equal(count(s => s.tur === 'buyuk_boss'), 20);
  assert.deepEqual(all.filter(s => s.final).map(s => s.bolum), [500]);
  assert.equal(count(s => s.ustaYolu), 500);
});
test('yenilgi perdenin ilk odasına döndürür; bozuk bölüm numarası sınıra kırpılır', () => {
  assert.deepEqual([1, 10, 11, 547, 550, 551, 1000].map(prog.actStart), [1, 1, 11, 541, 541, 551, 991]);
  assert.deepEqual([NaN, -5, 0, 99999, '12'].map(prog.clampStage), [1, 1, 1, 1000, 12]);
});
test('istenen beceri: hiç azalmaz, 550\'den sonra yalnızca zorluk büyür', () => {
  for (let n = 2; n <= 1000; n++) assert.ok(prog.skillDemand(n) >= prog.skillDemand(n - 1) - 1e-12, `bölüm ${n}`);
  assert.deepEqual([1, 200, 400, 550, 700, 850, 1000].map(n => prog.skillDemand(n).toFixed(2)), ['1.00', '1.08', '1.23', '1.38', '1.70', '2.08', '2.50']);
  assert.equal(prog.powerBudget(550), prog.powerBudget(1000));
});

/* ==================== STAT SINIRLARI ==================== */
test('kontrat kendi içinde tutarlı: paylar tavanı tam doldurur, izinler iki yönde eşleşir', () => {
  assert.deepEqual(contractProblems(), []);
  assert.deepEqual(SYSTEM_IDS, ['bolumler', 'rakipler', 'tuzaklar', 'ayna', 'demirci', 'tilsimlar', 'runler', 'kostumler', 'ustalik', 'ulti', 'gunluk', 'vitrin']);
});
test('kalıcı güç hiçbir bölümde bütçeyi aşmaz ve 550\'de tavana oturur', () => {
  for (let n = 1; n <= 1000; n++) assert.ok(powerIndex(resolveStats(permanentAll, n).stats) <= prog.powerBudget(n), `bölüm ${n}`);
  const at = n => resolveStats(permanentAll, n).stats;
  assert.deepEqual(at(550), at(1000));
  assert.ok(powerIndex(at(549)) < powerIndex(at(550)));
  assert.ok(powerIndex(at(550)) > 1.57, 'tavan boşa ayrılmış olmasın');
});
test('hız: kalıcı en çok 300, her şey dahil en çok 320', () => {
  near(resolveStats(permanentAll, 1000).stats.hareket_hizi, 300);
  near(resolveStats(everything, 1000).stats.hareket_hizi, 320);
  near(hardCap('hareket_hizi'), 320);
});
test('aşırı, eksi, bozuk ve izinsiz katkı stat tavanını delemez', () => {
  const wild = v => Object.fromEntries(SYSTEM_IDS.map(id => [id, Object.fromEntries(Object.keys(STATS).map(k => [k, v]))]));
  for (const v of [1e9, Infinity, NaN, -50]) {
    const { stats } = resolveStats(wild(v), 1000);
    for (const key of Object.keys(STATS)) {
      assert.ok(Number.isFinite(stats[key]), `${key} sonlu`);
      assert.ok(stats[key] <= hardCap(key) + 1e-9 && stats[key] >= STATS[key].taban - 1e-9, `${key} = ${stats[key]}`);
    }
  }
  const { stats, clipped } = resolveStats({ vitrin: { hasar: 5 }, gunluk: { max_can: 5 }, demirci: { hasar: 9 } }, 550);
  near(stats.hasar, 1.30); near(stats.max_can, 1);
  assert.equal(clipped.length, 3);
});
test('kilitli kritik çarpanı değişmez; dünya değerleri aralığa kırpılır', () => {
  assert.equal(resolveStats(everything, 1000).stats.kritik_hasar, 2);
  assert.equal(clampWorld('uyari_suresi', 0.1), 0.45);
  assert.equal(clampWorld('mermi_hizi', 9999), 520);
  assert.equal(clampWorld('rakip_sayisi', NaN), 0);
});

/* ==================== İYİLEŞME BÜTÇESİ ==================== */
const HEALERS = SYSTEMS.filter(s => s.iyilesme > 0).map(s => s.id);
/* Bütün kaynaklar `sec` saniye boyunca her karede sınırsız can ister. */
function drain(kind, sec, dt = 1 / 60, maxHp = 200) {
  const b = createHealingBudget(); let got = 0;
  b.start(kind);
  for (let t = 0; t < sec; t += dt) { b.tick(dt); for (const id of HEALERS) got += b.request(id, 1e6, 0, maxHp); }
  return { got: got / maxHp, b };
}
test('bütçe: bütün kaynaklar birlikte de oda tavanını aşamaz', () => {
  for (const [kind, cap] of Object.entries(HEALING.tavan)) {
    const { got } = drain(kind, 600);
    assert.ok(got <= cap + 1e-9, `${kind}: ${got}`); near(got, cap, kind);
  }
});
test('bütçe: ani iyileşme havuzla sınırlı, sonrası saniyede dolum kadar; kare hızından bağımsız', () => {
  const { got: first } = drain('oda', 0.001); assert.ok(first <= HEALING.havuz + 1e-4);
  for (const fps of [30, 60, 120]) assert.ok(Math.abs(drain('oda', 5, 1 / fps).got - (HEALING.havuz + 5 * HEALING.dolum)) < 0.001, `${fps} FPS`);
});
test('bütçe: tek kaynak kendi payını aşamaz; yeni oda bütçeyi yeniler', () => {
  const b = createHealingBudget(); let got = 0;
  b.start('oda');
  for (let i = 0; i < 600; i++) { b.tick(0.1); got += b.request('runler', 50, 0, 100); }
  near(got, 6);
  b.start('oda'); near(b.request('runler', 50, 0, 100), 6);
});
test('bütçe: dolu canda harcanmaz, eksik kadarını verir, bozuk ve izinsiz istek sıfırdır', () => {
  const b = createHealingBudget();
  assert.equal(b.request('demirci', 5, 10, 100), 0, 'oda başlamadan kapalı');
  b.start('oda');
  assert.equal(b.request('demirci', 5, 100, 100), 0);
  near(b.request('demirci', 5, 98, 100), 2);
  near(b.report().kalan, HEALING.tavan.oda - 0.02);
  for (const [id, n, hp, max] of [['demirci', NaN, 0, 100], ['demirci', Infinity, 0, 100], ['demirci', -5, 0, 100], ['demirci', 5, 0, 0], ['ulti', 5, 0, 100], ['vitrin', 5, 0, 100], ['toString', 5, 0, 100]]) assert.equal(b.request(id, n, hp, max), 0, `${id} ${n}`);
  b.stop(); b.tick(10);
  assert.equal(b.request('demirci', 5, 0, 100), 0, 'yenilgiden sonra kapalı');
});

/* ==================== OLAY VERİYOLU ==================== */
const HIT = { hamle: 'vur', hasar: 5, kritik: false, x: 0, y: 0 };
const KILL = { rakip: 'okcu', x: 0, y: 0 };
test('olaylar: istenen katalog tam, her olayın yayıncısı ve yükü tanımlı', () => {
  for (const name of ['oda_basladi', 'rakip_kesildi', 'hasar_alindi', 'kusursuz_kacinma', 'clash', 'ulti_kullanildi', 'boss_gecildi', 'perde_tamamlandi', 'yenilgi', 'altin_kazanildi']) assert.ok(EVENTS[name], name);
  for (const [name, ev] of Object.entries(EVENTS)) assert.ok(ev.yayan.length && ev.alanlar.length && ev.aciklama, name);
});
test('olaylar: teslim sırası bağlanma sırasına değil kontrata bağlıdır', () => {
  const bus = createBus(), seen = [];
  for (const id of [SHELL, 'gunluk', 'ustalik', 'bolumler', 'kostumler', CORE, 'runler']) bus.on(id, 'rakip_kesildi', () => seen.push(id));
  assert.equal(bus.emit(CORE, 'rakip_kesildi', KILL), true);
  assert.deepEqual(seen, [CORE, 'bolumler', 'runler', 'kostumler', 'ustalik', 'gunluk', SHELL]);
});
test('olaylar: izinsiz dinleme bağlanırken patlar; izinsiz veya eksik yayın yutulur ve bildirilir', () => {
  const problems = [], bus = createBus({ onProblem: p => problems.push(p) });
  assert.throws(() => bus.on('vitrin', 'rakip_kesildi', () => {}), /dinleyemez/);
  assert.throws(() => bus.on('runler', 'olmayan_olay', () => {}), /Tanınmayan/);
  assert.equal(bus.emit('vitrin', 'rakip_kesildi', KILL), false);
  assert.equal(bus.emit(SHELL, 'yenilgi', { bolum: 1, perde: 1, neden: 'x' }), false);
  assert.equal(bus.emit(CORE, 'rakip_kesildi', { rakip: 'okcu' }), false);
  assert.equal(bus.emit(CORE, 'uydurma'), false);
  assert.equal(problems.length, 4);
});
test('olaylar: hata veren dinleyici diğerlerini durdurmaz, yük değiştirilemez', () => {
  const problems = [], bus = createBus({ onProblem: p => problems.push(p) }); let reached = false;
  bus.on('runler', 'vurus_isabet', e => { e.hasar = 999; });
  bus.on('kostumler', 'vurus_isabet', e => { reached = e.hasar === 5; });
  bus.emit(CORE, 'vurus_isabet', HIT);
  assert.equal(reached, true); assert.equal(problems.length, 1); assert.match(problems[0], /runler \/ vurus_isabet/);
});
test('olaylar: iç içe yayın sıraya girer, sonsuz zincir kesilir ve veriyolu çalışmayı sürdürür', () => {
  const problems = [], bus = createBus({ onProblem: p => problems.push(p) }), seen = [];
  bus.on(CORE, 'clash', () => { seen.push('clash:1'); bus.emit(CORE, 'kusursuz_kacinma', { kaynak: 'a' }); });
  bus.on('gunluk', 'clash', () => seen.push('clash:2'));
  bus.on('gunluk', 'kusursuz_kacinma', () => seen.push('kacinma'));
  bus.emit(CORE, 'clash', { kaynak: 'ayna' });
  assert.deepEqual(seen, ['clash:1', 'clash:2', 'kacinma']);
  let n = 0;
  bus.on(CORE, 'atilma_yapildi', e => { n++; bus.emit(CORE, 'atilma_yapildi', e); });
  bus.emit(CORE, 'atilma_yapildi', { x: 0, y: 0, dx: 1, dy: 0 });
  assert.equal(n, 64); assert.match(problems.at(-1), /kesildi/);
  assert.equal(bus.emit(CORE, 'clash', { kaynak: 'ayna' }), true); assert.equal(seen.length, 6);
});
test('olaylar: teslim sürerken çıkan dinleyici turu bozmaz', () => {
  const bus = createBus(), seen = [];
  const off = bus.on('bolumler', 'yenilgi', () => { seen.push('a'); off(); });
  bus.on('rakipler', 'yenilgi', () => seen.push('b'));
  for (let i = 0; i < 2; i++) bus.emit(CORE, 'yenilgi', { bolum: 1, perde: 1, neden: 'x' });
  assert.deepEqual(seen, ['a', 'b', 'b']);
});

/* ==================== ÇEKİRDEK ÇATI ==================== */
function mount(options) { const core = createCore(options), ctx = {}; for (const id of SYSTEM_IDS) core.attach({ id, start(c) { ctx[id] = c; } }); return { core, ctx }; }
const ROOM = { bolum: 1, perde: 1, oda: 1, tur: 'oda' };
test('çatı: 12 iskelet takılır; izni olmayan yetenek ctx\'te hiç yoktur', () => {
  const { core, ctx } = mount();
  assert.deepEqual(core.attached, SYSTEM_IDS);
  for (const s of SYSTEMS) {
    assert.equal(typeof ctx[s.id].contribute === 'function', !!s.katman, `${s.id} contribute`);
    assert.equal(typeof ctx[s.id].heal === 'function', s.iyilesme > 0, `${s.id} heal`);
    assert.equal(typeof ctx[s.id].world === 'function', s.dunya.length > 0, `${s.id} world`);
    assert.equal(typeof ctx[s.id].earn === 'function', ['kazanir', 'ikisi'].includes(s.cuzdan), `${s.id} earn`);
    assert.equal(typeof ctx[s.id].spend === 'function', ['harcar', 'ikisi'].includes(s.cuzdan), `${s.id} spend`);
  }
  assert.throws(() => core.attach({ id: 'demirci' }), /iki kez/);
  assert.throws(() => core.attach({ id: 'on_ucuncu' }), /olmayan sistem/);
  assert.throws(() => ctx.kostumler.contribute({ hasar: 0.1 }), /dokunamaz/);
  assert.throws(() => ctx.rakipler.world('zorluk', 2), /belirleyemez/);
});
test('çatı: iyileşme yalnızca oda içinde, ortak havuzdan; yenilgide kapanır', () => {
  const { core, ctx } = mount();
  Object.assign(core.hero, { can: 50, maxCan: 100 });
  assert.equal(ctx.demirci.heal(10), 0);
  ctx.bolumler.emit('oda_basladi', ROOM);
  near(ctx.demirci.heal(100), 6); near(ctx.tilsimlar.heal(100), 2); assert.equal(ctx.runler.heal(100), 0);
  near(core.hero.can, 58);
  ctx.bolumler.emit('oda_bitti', { bolum: 1, sure: 15, hasarsiz: false });
  core.update(1); assert.ok(ctx.bolumler.heal(100) > 0, 'oda sonu iyileşmesi kalan bütçeden');
  core.bus.emit(CORE, 'yenilgi', { bolum: 1, perde: 1, neden: 'x' });
  core.update(5); assert.equal(ctx.runler.heal(100), 0);
});
test('çatı: altın tek cüzdandan geçer, olay para işlendikten sonra yayınlanır', () => {
  const { core, ctx } = mount(), seen = [];
  core.bus.on(SHELL, 'altin_kazanildi', e => seen.push([e.miktar, e.kaynak, core.save.cuzdan.altin]));
  assert.equal(ctx.gunluk.earn(250.9), 250);
  for (const bad of [-5, NaN, Infinity, 0]) assert.equal(ctx.gunluk.earn(bad), 0);
  assert.deepEqual(seen, [[250, 'gunluk', 250]]);
  assert.equal(ctx.demirci.spend(251), false); assert.equal(ctx.demirci.spend(-1), false); assert.equal(ctx.demirci.spend(1.5), false);
  assert.equal(ctx.demirci.spend(200), true); assert.equal(core.save.cuzdan.altin, 50);
  core.save.cuzdan.altin = schema.GOLD_CAP; assert.equal(ctx.gunluk.earn(10), 0);
});
test('çatı: yeni bölüm açılınca kalıcı tavan yükselir; kayıt değişince sistemler yeniden yüklenir', () => {
  const core = createCore(); let ctx = null, loads = 0;
  core.attach({ id: 'demirci', start(c) { ctx = c; }, load() { loads++; ctx.contribute({ hasar: ctx.drawer.seviye.hasar ? 0.30 : 0 }); } });
  let road = null; core.attach({ id: 'bolumler', start(c) { road = c; } });
  const next = schema.freshSave(); next.demirci.seviye.hasar = 10;
  core.replaceSave(next);
  assert.equal(loads, 2); near(core.stats.hasar, 1 + 0.30 / 550);
  road.drawer.enBolum = 550; road.touch(); near(core.stats.hasar, 1.30);
  core.replaceSave(schema.freshSave()); near(core.stats.hasar, 1, 'eski katkı kalmaz');
});
test('çatı: değişmeyen kayıt yazılmaz, yazılamayan kayıt sonra yeniden denenir', () => {
  const saved = []; let works = false;
  const { core, ctx } = mount({ ports: { ...silentPorts(), store: { save: d => { if (works) saved.push(clone(d)); return works; } } } });
  assert.equal(core.persist(), false);
  ctx.gunluk.earn(5);
  assert.equal(core.persist(), false); works = true;
  assert.equal(core.persist(), true); assert.equal(core.persist(), false);
  assert.equal(saved.length, 1); assert.equal(saved[0].cuzdan.altin, 5);
  core.replaceSave(schema.freshSave()); assert.equal(core.persist(), false, 'devralınan kayıt geri yazılmaz');
  for (const name of SAFE_POINTS) assert.ok(EVENTS[name]);
});

/* ==================== KAYIT ŞEMASI ==================== */
test('kayıt: başlangıç kaydı geçerli, 12 çekmecenin hepsi sürüm numaralı, kurucu kapalı', () => {
  const s = schema.freshSave(1000);
  assert.deepEqual(schema.saveProblems(s), []); assert.deepEqual(schema.saveProblems(clone(s)), []);
  for (const id of SYSTEM_IDS) assert.equal(s[id].v, schema.DRAWER_VERSIONS[id], id);
  assert.equal(s.v, schema.SCHEMA); assert.equal(s.kurucu, false); assert.equal(s.bolumler.enBolum, 1);
  assert.equal(schema.openSave(clone(s)).durum, 'tamam');
  assert.notEqual(schema.freshSave().bolumler.perde, schema.freshSave().bolumler.perde, 'kayıtlar dizi paylaşmaz');
});
test('kayıt: 1000 bölüm ve 600 ayna kademesi eksiksiz saklanır, boyut küçük kalır', () => {
  const s = schema.freshSave(1);
  s.bolumler.enBolum = 1000;
  for (let act = 1; act <= 100; act++) {
    schema.setBit(s.bolumler.perde, act, schema.ACT_BITS.bossOdulu);
    for (let tier = 0; tier < schema.MIRROR_TIERS; tier++) schema.setBit(s.ayna.kademe, act, schema.mirrorBit(tier));
  }
  const { durum, save } = schema.openSave(clone(s));
  assert.equal(durum, 'tamam');
  let kept = 0;
  for (let act = 1; act <= 100; act++) for (let tier = 0; tier < schema.MIRROR_TIERS; tier++) kept += schema.hasBit(save.ayna.kademe, act, schema.mirrorBit(tier));
  assert.equal(kept, 600);
  assert.ok(JSON.stringify(save).length < 4096, `${JSON.stringify(save).length} karakter`);
});
test('kayıt: bozuk alan yalnızca kendisi onarılır, yolu bildirilir', () => {
  const s = clone(schema.freshSave(1));
  s.cuzdan.altin = -5; s.bolumler.enBolum = 5000; s.ayna.kademe[3] = 9999; s.bolumler.perde.length = 40;
  s.kurucu = 'evet'; s.runler = { v: 1, sahip: ['kor', 'kor', '__proto__', 7], takili: ['kor', 'yok'] }; s.gunluk.gun = '2026-13-40'; s.fazlalik = 1;
  s.demirci.seviye = { hasar: 7, can: 'çok' };
  const { durum, save, sorunlar } = schema.openSave(s);
  assert.equal(durum, 'onarildi'); assert.deepEqual(schema.saveProblems(save), []);
  assert.deepEqual([save.cuzdan.altin, save.bolumler.enBolum, save.ayna.kademe[3], save.bolumler.perde.length, save.kurucu, save.gunluk.gun], [0, 1000, 63, 100, false, '']);
  assert.deepEqual(save.runler, { v: 1, sahip: ['kor'], takili: ['kor'] }); assert.deepEqual(save.demirci.seviye, { hasar: 7 });
  for (const path of ['cuzdan.altin', 'bolumler.enBolum', 'ayna.kademe.3', 'kurucu', 'gunluk.gun', 'fazlalik', 'demirci.seviye.can']) assert.ok(sorunlar.includes(path), path);
  for (const junk of [null, undefined, 5, 'x', []]) assert.equal(schema.openSave(junk).durum, 'yeni');
  assert.deepEqual(schema.saveProblems(schema.openSave({}).save), []);
});
test('kayıt: yuva sınırı ve sahiplik; başka perdeden kalma koşu düşer', () => {
  const s = clone(schema.freshSave(1));
  Object.assign(s.runler, { sahip: ['a', 'b', 'c', 'd'], takili: ['a', 'b', 'c', 'd'] });
  s.kostumler.takili = 'sahipsiz'; s.ulti.takili = 'meteor';
  s.bolumler.kosu = { perde: 9, oda: 2, can: 500, tohum: 1, kartlar: { keskin: 2 } };
  const { save } = schema.openSave(s);
  assert.deepEqual([save.runler.takili, save.kostumler.takili, save.ulti.takili, save.bolumler.kosu], [['a', 'b', 'c'], 'gezgin', null, null]);
  s.bolumler.enBolum = 85; assert.deepEqual(schema.openSave(s).save.bolumler.kosu, s.bolumler.kosu);
});
test('kayıt: daha yeni sürümün kaydı açılmaz; sıfırlama yalnızca Kurucu\'yu korur', () => {
  const s = clone(schema.freshSave(1)); s.kurucu = true; s.cuzdan.altin = 900;
  assert.equal(schema.openSave({ ...s, v: 2 }).durum, 'ileri');
  assert.equal(schema.openSave({ ...s, ayna: { ...s.ayna, v: 2 } }).durum, 'ileri');
  assert.deepEqual(schema.resetSave(s, 7), { ...schema.freshSave(7), kurucu: true });
});

/* ==================== KABUK ==================== */
function memoryStorage(seed = {}) {
  const m = new Map(Object.entries(seed)), writes = [];
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem(k, v) { writes.push(k); m.set(k, String(v)); }, removeItem(k) { writes.push(k); m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, dump: () => Object.fromEntries(m), writes };
}
test('sınır: eksik arayüz açılışta yakalanır, sessiz arayüzler tam', () => {
  assertPorts(silentPorts());
  for (const [name, methods] of Object.entries(PORTS)) for (const m of methods) { const p = silentPorts(); delete p[name][m]; assert.throws(() => createCore({ ports: p }), new RegExp(`${name}\\.${m}`)); }
});

const NOW = 1_800_000_000_000, UID = 'kullanici-1';
const session = (over = {}, user = {}) => JSON.stringify({ access_token: 'anahtar', expires_at: NOW / 1000 + 600, user: { id: UID, is_anonymous: false, ...user }, ...over });
/* Sahte sunucu: çağrıları kaydeder, verilen yanıtları sırayla döner. */
function server(...replies) {
  const calls = [];
  return { calls, fetch: async (url, init) => { calls.push({ url, ...init }); const r = replies[calls.length - 1]; if (r instanceof Error) throw r; return { ok: r.status < 400, status: r.status, json: async () => r.body }; } };
}
const gate = (seed, srv, online = true) => { const storage = memoryStorage(seed === null ? {} : { [SESSION_KEY]: seed }); return checkAdmin({ storage, fetch: srv.fetch, now: () => NOW, online: () => online }).then(r => ({ r: r.sonuc, storage })); };
test('kapı: admin iki GET ile doğrulanır, depoya hiçbir şey yazılmaz', async () => {
  const srv = server({ status: 200, body: { id: UID } }, { status: 200, body: [{ role: 'admin' }] });
  const { r, storage } = await gate(session(), srv);
  assert.equal(r, 'admin'); assert.deepEqual(storage.writes, []);
  assert.deepEqual(srv.calls.map(c => [c.method, new URL(c.url).pathname]), [['GET', '/auth/v1/user'], ['GET', '/rest/v1/profiles']]);
  assert.ok(srv.calls.every(c => c.body === undefined && c.headers.Authorization === 'Bearer anahtar'));
  assert.equal(sameUser(storage, UID), true); assert.equal(sameUser(memoryStorage(), UID), false);
});
test('kapı: oturum yok, süresi dolmuş, misafir ve çevrimdışı sunucuya hiç sormaz', async () => {
  for (const [seed, want, online] of [[null, 'oturum_yok'], ['bozuk{', 'oturum_yok'], ['{}', 'oturum_yok'], ['null', 'oturum_yok'], [session({ expires_at: NOW / 1000 - 1 }), 'sure_doldu'], [session({ expires_at: undefined }), 'sure_doldu'], [session({}, { is_anonymous: true }), 'misafir'], [session(), 'cevrimdisi', false]]) {
    const srv = server(); assert.equal((await gate(seed, srv, online)).r, want); assert.equal(srv.calls.length, 0, want);
  }
});
test('kapı: yetkisiz, başkasının kimliği, düşen oturum ve sunucu hatası kilitli kalır', async () => {
  const me = { status: 200, body: { id: UID } };
  for (const [want, ...replies] of [
    ['yetkisiz', me, { status: 200, body: [{ role: 'player' }] }], ['yetkisiz', me, { status: 200, body: [] }],
    ['yetkisiz', { status: 200, body: { id: 'baskasi' } }], ['yetkisiz', { status: 200, body: { id: UID, is_anonymous: true } }],
    ['sure_doldu', { status: 401 }], ['sure_doldu', { status: 403 }], ['sure_doldu', me, { status: 401 }],
    ['ulasilamadi', { status: 500 }], ['ulasilamadi', me, { status: 503 }], ['ulasilamadi', new TypeError('Failed to fetch')], ['ulasilamadi', me, { status: 200, body: { role: 'admin' } }]
  ]) assert.equal((await gate(session(), server(...replies))).r, want);
});

test('depo: yalnızca kua2_ yazar, kota payını aşmaz, en yeni kopya kazanır', async () => {
  let t = 100; const storage = memoryStorage({ baska_oyun: 'x'.repeat(1000) }), store = createStore({ storage, idb: null, now: () => t });
  assert.deepEqual(await store.load(), []); assert.equal(store.diag.local, null);
  assert.equal(store.save({ a: 1 }), true); t = 50; // cihaz saati geri alındı
  store.save({ a: 2 });
  assert.deepEqual(JSON.parse(storage.getItem('kua2_save')), { damga: 101, veri: { a: 2 } });
  assert.equal(store.save({ dev: 'x'.repeat(LOCAL_LIMIT) }), false); assert.equal(JSON.parse(storage.getItem('kua2_save')).veri.a, 2);
  const again = createStore({ storage, idb: null }); assert.deepEqual(await again.load(), [{ a: 2 }]); assert.equal(again.diag.local, true); assert.ok(again.diag.bytes > 0, 'açılışta durum satırı doğru');
  store.settings.set('gfx', 'low'); assert.equal(store.settings.get('gfx'), 'low');
  assert.ok(storage.writes.every(k => k.startsWith('kua2_')));
  store.halt(); storage.writes.length = 0; store.save({ a: 3 }, true); store.settings.set('gfx', 'high'); store.log.write('x', 'y'); await store.flush();
  assert.deepEqual(storage.writes, [], 'temizlikten sonra hiçbir şey yazılmaz');
});
test('depo: başka sekmenin yeni kaydı ezilmez, devralınır; sıfırlama ezer', async () => {
  let t = 100, got = null; const storage = memoryStorage(), a = createStore({ storage, idb: null, now: () => t, onExternal: d => { got = d; } }), b = createStore({ storage, idb: null, now: () => t });
  await a.load(); a.save({ n: 1 }); await b.load(); t = 200; b.save({ n: 2 });
  assert.equal(a.save({ n: 'eski' }), false); assert.deepEqual(got, { n: 2 }); assert.equal(JSON.parse(storage.getItem('kua2_save')).veri.n, 2);
  assert.equal(a.checkExternal(), false);
  t = 300; b.save({ n: 3 }); a.save({ n: 0 }, true); const last = JSON.parse(storage.getItem('kua2_save')); assert.equal(last.veri.n, 0); assert.ok(last.damga > 300);
});
/* Gerçeğinin bu depoda kullanılan kadarı. `lock()`: Safari'nin dondurduğu eski sayfanın tuttuğu kilit; `unlock()` sırayı yürütür. */
function fakeIdb(data = {}) {
  const f = { data, locked: false, waiting: [], opens: 0, closes: 0, aborts: 0, puts: 0, tx: 0 };
  const run = job => { if (f.locked) f.waiting.push(job); else queueMicrotask(job); };
  f.lock = () => { f.locked = true; }; f.unlock = () => { f.locked = false; for (const job of f.waiting.splice(0)) job(); };
  function transaction() {
    const tx = new EventTarget(), ops = []; let over = false; f.tx++;
    const end = type => { if (over) return; over = true; tx[`on${type}`]?.(); tx.dispatchEvent(new Event(type)); };
    const op = work => { const req = {}; ops.push(() => { req.result = work(); req.onsuccess?.({ target: req }); }); return req; };
    tx.objectStore = name => ({
      get: k => op(() => f.data[`${name}/${k}`]), put: (v, k) => op(() => { f.puts++; f.data[`${name}/${k}`] = clone(v); }),
      add: v => op(() => { (f.data[name] ||= []).push(v); }), count: () => op(() => (f.data[name] || []).length), getAll: () => op(() => f.data[name] || [])
    });
    tx.abort = () => { f.aborts++; end('abort'); }; tx.commit = () => {};
    run(() => { for (const o of ops) if (!over) o(); end('complete'); });
    return tx;
  }
  f.open = () => { f.opens++; const req = {}; queueMicrotask(() => { req.result = { transaction, close: () => { f.closes++; } }; req.onsuccess?.(); }); return req; };
  return f;
}
const settle = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); };
/* Bekleme süreleri gerçekten beklenmez. */
async function lapse(t, ms) { await settle(); t.mock.timers.tick(ms); await settle(); }

test('depo: kilitli veritabanı açılışı bekletmez; yedek sonra okununca kaybolan ilerleme geri gelir', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const localCopy of [true, false]) {
    const old = { damga: 100, veri: { n: 'asıl' } }, idb = fakeIdb({ 'kayit/ana': old }); idb.lock();
    const storage = memoryStorage(localCopy ? { kua2_save: JSON.stringify(old) } : {}), got = [];
    const store = createStore({ storage, idb, now: () => 500, onExternal: d => got.push(d) });
    let list = null; store.load().then(l => { list = l; }); await lapse(t, 1499); assert.equal(list, null); await lapse(t, 2);
    assert.deepEqual(list, localCopy ? [old.veri] : [], 'süre dolunca açılış sürer');
    if (!localCopy) store.save({ n: 'boş başlangıç' });
    idb.unlock(); await settle(); await settle();
    assert.deepEqual(got, localCopy ? [] : [{ n: 'asıl' }]);
    assert.deepEqual([JSON.parse(storage.getItem('kua2_save')).veri, idb.data['kayit/ana'].veri], [{ n: 'asıl' }, { n: 'asıl' }]);
  }
});
test('depo: sayfadan çıkarken süren işlem bırakılır, bağlantı kapanır, arkada kilit kalmaz', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const idb = fakeIdb(), storage = memoryStorage(), store = createStore({ storage, idb, now: () => 5 });
  await store.load(); store.save({ n: 1 }); await settle(); idb.lock(); store.save({ n: 2 }); await settle();
  assert.equal(idb.waiting.length, 1, 'yazma sürüyor'); const before = [idb.tx, idb.opens];
  store.log.write('x', 'y'); store.save({ n: 3 }); store.leave();
  assert.deepEqual([idb.aborts, idb.closes], [1, 1]);
  store.save({ n: 4 }); await store.flush(); await lapse(t, 60000);
  assert.deepEqual([idb.tx, idb.opens], before, 'çıkıştan sonra veritabanına dokunulmaz');
  assert.equal(JSON.parse(storage.getItem('kua2_save')).veri.n, 4, 'son hâl localStorage\'da');
  /* Yeni sayfa: kilit yok, geride kalan yedek tamamlanır. */
  idb.unlock(); const next = createStore({ storage, idb }); assert.deepEqual((await next.load())[0], { n: 4 }); await settle(); assert.equal(idb.data['kayit/ana'].veri.n, 4);
});
test('depo: aynı anda tek yedek yazılır, son hâl kaybolmaz, güncel yedek yeniden yazılmaz', async () => {
  const idb = fakeIdb(), store = createStore({ storage: memoryStorage(), idb, now: () => 5 }); await store.load();
  idb.lock(); for (let n = 1; n <= 20; n++) store.save({ n }); await settle(); assert.equal(idb.waiting.length, 1);
  idb.unlock(); await settle(); await settle(); assert.equal(idb.data['kayit/ana'].veri.n, 20); assert.ok(idb.puts <= 2, `${idb.puts} yazma`);
  const puts = idb.puts; await store.flush(); store.wake(); await settle(); assert.equal(idb.puts, puts); assert.equal(store.diag.idb, true);
});
test('açılış: yanıt vermeyen sunucu, service worker ve veritabanı kapıyı süresiz bekletmez', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const never = new Promise(() => {}), storage = memoryStorage({ [SESSION_KEY]: session() });
  for (const fetch of [() => never, async () => ({ ok: true, status: 200, json: () => never })]) {
    let r = null; checkAdmin({ storage, fetch, now: () => NOW }).then(x => { r = x.sonuc; }); await lapse(t, 10001); assert.equal(r, 'ulasilamadi');
  }
  const dead = { storage: memoryStorage(), scope: 'https://ornek.dev/v2/', sw: { getRegistrations: () => never }, caches: { keys: () => never }, idb: { deleteDatabase: () => ({}) } };
  let seen = null; hasTraces(dead).then(x => { seen = x; }); await lapse(t, 2001); assert.equal(seen, true);
  let report = null; wipeTraces(dead).then(x => { report = x; }); for (let i = 0; i < 4; i++) await lapse(t, 5001); assert.deepEqual(report, { sw: false, onbellek: false, yerel: true, veritabani: false });
  assert.equal(await installWorker({ register() { throw new Error('kapalı'); } }, dead.scope), null); assert.equal(await installWorker(undefined, dead.scope), null);
});
test('temizlik: v2\'nin izleri gider; v1 kaydı, önbelleği ve üst klasörün service worker\'ı durur', async () => {
  const v1 = { v1_kaydi: '{"gold":5}', [SESSION_KEY]: session(), kua_baska: '1' }, scope = 'https://ornek.dev/oyun/v2/';
  const storage = memoryStorage({ ...v1, kua2_save: 'x', kua2_ayar: 'y', kua2_eski: 'z' });
  let regs = ['https://ornek.dev/oyun/', scope, 'https://ornek.dev/baska/v2/'].map(s => ({ scope: s, unregister: async () => { regs = regs.filter(r => r.scope !== s); return true; } }));
  let names = ['v1-onbellek', 'kua2-cache-v1', 'kua2-cache-eski', 'kua2-baska']; const deleted = [];
  const env = { storage, scope, sw: { getRegistrations: async () => regs }, caches: { keys: async () => names, delete: async n => { names = names.filter(x => x !== n); } },
    idb: { deleteDatabase(name) { deleted.push(name); const req = {}; queueMicrotask(() => req.onsuccess()); return req; } } };
  assert.equal(await hasTraces(env), true);
  assert.deepEqual(await wipeTraces(env), { sw: true, onbellek: true, yerel: true, veritabani: true });
  assert.deepEqual(storage.dump(), v1); assert.deepEqual(names, ['v1-onbellek', 'kua2-baska']);
  assert.deepEqual(regs.map(r => r.scope), ['https://ornek.dev/oyun/', 'https://ornek.dev/baska/v2/']); assert.deepEqual(deleted, ['kua2_db']);
  assert.equal(await hasTraces(env), false);
});

const memorySettings = (seed = {}) => ({ get: k => seed[k], set: (k, v) => { seed[k] = v; }, seed });
const play = (q, ms, sec) => { for (let t = 0; t < sec * 1000; t += ms) q.frame(ms); };
test('kalite: elle seçilen seviye hiç değişmez; Otomatik yavaşlayınca iner, akıcı olunca çıkar', () => {
  const settings = memorySettings(), q = createQuality({ settings, hardware: () => ({ cores: 8, memory: 8, pixels: 2e6 }) });
  assert.equal(q.choice(), 'auto'); assert.equal(q.profile().id, 'high');
  play(q, 40, 5); assert.equal(q.profile().id, 'med'); assert.equal(q.pixelRatio(900, 400, 3), 2, 'çözünürlük güvenli anı bekler');
  assert.equal(q.settle(), true); assert.equal(q.pixelRatio(900, 400, 3), 1.5);
  play(q, 16.7, 40); assert.equal(q.profile().id, 'high');
  for (const level of ['low', 'med', 'high']) { q.choose(level); play(q, 60, 30); assert.equal(q.profile().id, level); }
  q.choose('ultra'); assert.equal(q.choice(), 'high'); assert.equal(settings.seed.gfx, 'high');
  assert.equal(createQuality({ settings: memorySettings({ gfx: 'bozuk' }), hardware: () => { throw new Error('yok'); } }).profile().id, 'med');
});
test('kalite: 30 FPS sınırı çizim sorunu sayılmaz; sekme arası boşluk ölçülmez', () => {
  const q = createQuality({ settings: memorySettings(), hardware: () => ({ cores: 8, memory: 8 }) });
  play(q, 33.4, 6); q.settle(); play(q, 33.4, 36); assert.equal(q.profile().id, 'high');
  q.choose('auto'); for (const ms of [NaN, 4000, -1, 0]) for (let i = 0; i < 100; i++) q.frame(ms);
  assert.equal(q.profile().id, 'high'); assert.equal(suggestLevel({ cores: 8, memory: 2, touch: true }), 'low');
});

test('girdi: erken basış 120 ms saklanır ve bir kez kullanılır; basılı tutma parmakla biter', () => {
  let t = 0; const i = createInput({ now: () => t });
  assert.equal(BUFFER_MS, 120);
  i.press('vur', 'p1'); t = 120; assert.equal(i.consume('vur'), true); assert.equal(i.consume('vur'), false); assert.equal(i.held('vur'), true);
  i.press('atil', 'p2'); t = 241; assert.equal(i.consume('atil'), false, '121 ms geç');
  i.release('p1'); assert.equal(i.held('vur'), false); assert.equal(i.held('atil'), true);
});
test('girdi: sayfa odağı kaybedince hiçbir tuş takılı kalmaz; menüde tuşlar sayfanındır', () => {
  const target = new EventTarget(), i = createInput({ now: () => 0 }); let active = true;
  const key = (type, code, extra = {}) => { const e = Object.assign(new Event(type, { cancelable: true }), { code, ...extra }); target.dispatchEvent(e); return e; };
  i.listen(target, () => active);
  key('keydown', 'KeyD'); key('keydown', 'KeyS'); const m = i.move(); near(Math.hypot(m.x, m.y), 1); assert.ok(m.x > 0 && m.y > 0);
  assert.equal(key('keydown', 'Space').defaultPrevented, true); assert.equal(i.held('vur'), true);
  i.clear(true); assert.notDeepEqual(i.move(), { x: 0, y: 0 }, 'ekran değişiminde yürüme sürer'); assert.equal(i.held('vur'), false);
  key('keydown', 'Space'); i.setStick(1, 0); target.dispatchEvent(new Event('blur'));
  assert.deepEqual(i.move(), { x: 0, y: 0 }); assert.equal(i.held('vur'), false); assert.equal(i.consume('vur'), false);
  active = false; assert.equal(key('keydown', 'Space').defaultPrevented, false); assert.equal(i.held('vur'), false);
});

/* Bağlamın durumlarını taklit eder; iOS dokunuşsuz resume() çağrısını yanıtsız bırakır. */
function fakeAudio() {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const made = [];
  class Context {
    constructor() { this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 8000; this.sources = 0; this.touch = true; made.push(this); }
    node() { return { gain: param(), frequency: param(), Q: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect() {}, disconnect() {}, start: () => { this.sources++; }, stop() {} }; }
    createGain() { return this.node(); } createDynamicsCompressor() { return this.node(); } createOscillator() { return this.node(); }
    createBufferSource() { return this.node(); } createBiquadFilter() { return this.node(); } createBuffer() { return { getChannelData: () => new Float32Array(16) }; }
    set(state) { this.state = state; this.onstatechange?.(); }
    async resume() { if (!this.touch) return new Promise(() => {}); this.set('running'); }
    async suspend() { this.set('suspended'); }
  }
  return { Context, made };
}
test('ses: ilk dokunuşta açılır, kesintiden ve kapanan bağlamdan kurtulur, kapalıyken kaynak üretmez', async () => {
  const { Context, made } = fakeAudio(); let hidden = false; const a = createAudio({ hidden: () => hidden, Context });
  assert.equal(a.state(), 'bekliyor'); assert.equal(a.play('vurus'), false); a.resume(); assert.equal(made.length, 0, 'dokunuşsuz bağlam kurulmaz');
  assert.equal(await a.unlock(), true); assert.equal(a.play('vurus'), true); assert.equal(a.play('olmayan'), false);
  const n = made[0].sources; made[0].set('interrupted'); assert.equal(a.state(), 'askida'); assert.equal(a.play('clash'), false); assert.equal(made[0].sources, n);
  assert.equal(await a.unlock(), true); assert.equal(made.length, 1);
  made[0].state = 'closed'; assert.equal(await a.unlock(), true); assert.equal(made.length, 2);
  hidden = true; made[1].set('running'); assert.equal(made[1].state, 'suspended', 'arka planda açılan bağlam geri kapanır'); assert.equal(await a.unlock(), false);
  assert.equal(createAudio({ hidden: () => false, Context: null }).state(), 'yok');
});
test('ses: aynı anda en çok 24 kaynak; acil ses yer açar', async () => {
  const { Context, made } = fakeAudio(), a = createAudio({ hidden: () => false, Context }); await a.unlock();
  for (let i = 0; i < 12; i++) { made[0].currentTime += 0.05; assert.equal(a.play('vurus'), true); }
  made[0].currentTime += 0.05; assert.equal(a.play('vurus'), false); assert.equal(a.play('clash'), true); assert.equal(a.play('clash'), false, '35 ms kuralı');
});

/* ==================== BELGE ==================== */
test('ARCHITECTURE.md tabloları kontratla aynı (yenilemek için: node tests/v2.tables.mjs)', () => {
  const text = readFileSync(DOC, 'utf8');
  assert.equal(renderDoc(text), text);
  assert.equal([...text.matchAll(/<!-- tablo:(\w+) -->/g)].length, 6);
  assert.doesNotMatch(text, /\$[^$\n]+\$|\\\(|\\\[/, 'LaTeX yok');
  for (const s of SYSTEMS) assert.ok(text.includes(s.ad), s.ad);
  assert.ok(Object.keys(WORLD).every(k => text.includes(k)));
});
