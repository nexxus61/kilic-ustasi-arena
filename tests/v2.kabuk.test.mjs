/* ============================================================================
 * tests/v2.kabuk.test.mjs — v2 kabuğu: kapı, depo, temizlik, kalite, girdi ve ses.
 * Çalıştırma: node --test   (Paket kurmaz, ağa çıkmaz; ağ ve depolama taklittir.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { SESSION_KEY, checkAdmin, sameUser } from '../v2/js/shell/gate.js';
import { LOCAL_LIMIT, createStore } from '../v2/js/shell/store.js';
import { hasTraces, installWorker, wipeTraces } from '../v2/js/shell/traces.js';
import { createQuality, suggestLevel } from '../v2/js/shell/quality.js';
import { BUFFER_MS, createInput } from '../v2/js/shell/input.js';
import { HERO } from '../v2/js/core/tuning.js';
import { createAudio } from '../v2/js/shell/audio.js';
import { freshSave, openBest, openSave } from '../v2/js/core/save.js';

const clone = v => JSON.parse(JSON.stringify(v));
const near = (a, b, text) => assert.ok(Math.abs(a - b) < 1e-9, `${text || ''} ${a} ≠ ${b}`);
function memoryStorage(seed = {}) {
  const m = new Map(Object.entries(seed)), writes = [];
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem(k, v) { writes.push(k); m.set(k, String(v)); }, removeItem(k) { writes.push(k); m.delete(k); }, key: i => [...m.keys()][i] ?? null, get length() { return m.size; }, dump: () => Object.fromEntries(m), writes };
}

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
  const again = createStore({ storage, idb: null }); storage.writes.length = 0; assert.deepEqual(await again.load(), [{ a: 2 }]); assert.deepEqual(storage.writes, [], 'okumak yazmaz'); again.keep(0); assert.equal(again.diag.local, true); assert.ok(again.diag.bytes > 0, 'açılışta durum satırı doğru');
  store.settings.set('gfx', 'low'); assert.equal(store.settings.get('gfx'), 'low');
  assert.ok(storage.writes.every(k => k.startsWith('kua2_')));
  store.halt(); storage.writes.length = 0; store.save({ a: 3 }, true); store.settings.set('gfx', 'high'); store.log.write('x', 'y'); await store.flush();
  assert.deepEqual(storage.writes, [], 'temizlikten sonra hiçbir şey yazılmaz');
});
test('depo: başka sekmenin yeni kaydı ezilmez, devralınır; sıfırlama ezer', async () => {
  let t = 100, got = null; const storage = memoryStorage(), a = createStore({ storage, idb: null, now: () => t, onExternal: d => { got = d; } }), b = createStore({ storage, idb: null, now: () => t });
  await a.load(); a.save({ n: 1 }); await b.load(); b.keep(0); t = 200; b.save({ n: 2 });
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
    let list = null; store.load().then(l => { list = l; store.keep(l.length ? 0 : -1); }); await lapse(t, 1499); assert.equal(list, null); await lapse(t, 2);
    assert.deepEqual(list, localCopy ? [old.veri] : [], 'süre dolunca açılış sürer');
    if (!localCopy) store.save({ n: 'boş başlangıç' });
    idb.unlock(); await settle(); await settle();
    assert.deepEqual(got, localCopy ? [] : [{ n: 'asıl' }]);
    assert.deepEqual([JSON.parse(storage.getItem('kua2_save')).veri, idb.data['kayit/ana'].veri], [{ n: 'asıl' }, { n: 'asıl' }]);
  }
});
/* Açılışın main.js'teki sırası: oku, sağlam kopyayı bul, bozuğu ayır, sağlamı asıl yap. */
async function boot(storage, idb, now = 900) {
  const got = [], store = createStore({ storage, idb, now: () => now, onExternal: d => { got.push(d); return openSave(d).durum !== 'yeni'; } }), opened = openBest(await store.load(), now), broken = opened.sira !== 0 && store.setAside();
  store.keep(opened.sira); await settle(); return { store, opened, broken, got };
}
const good = n => Object.assign(freshSave(1), { altin: n, enBolum: 7 }), bad = { ...good(9), v: 'bozuk' };
test('depo: en yeni kopya bozuksa sağlam yedek açılır, bozuk olan saklanır ve ikisi de onarılır', async () => {
  for (const [local, spare] of [[{ damga: 500, veri: bad }, { damga: 300, veri: good(42) }], [{ damga: 300, veri: good(42) }, { damga: 500, veri: bad }]]) {
    const storage = memoryStorage({ kua2_save: JSON.stringify(local) }), idb = fakeIdb({ 'kayit/ana': spare }), a = await boot(storage, idb);
    assert.deepEqual([a.opened.sira, a.opened.durum, a.opened.save.altin, a.opened.save.enBolum, a.broken], [1, 'tamam', 42, 7, true]); assert.match(storage.getItem('kua2_bozuk'), /bozuk/);
    const kept = JSON.parse(storage.getItem('kua2_save')); assert.ok(kept.damga > 500); assert.equal(kept.veri.altin, 42); assert.deepEqual(idb.data['kayit/ana'], kept);
    const b = await boot(storage, idb); assert.deepEqual([b.opened.sira, b.opened.save.altin, b.broken], [0, 42, false], 'sonraki açılış sağlamdır');
  }
});
test('depo: hiçbir kopya açılmazsa dosyalara dokunulmaz, ham hâli saklanır; okunmayan yazı da sayılır; boş cihazda soru yoktur', async () => {
  for (const [text, spare] of [[JSON.stringify({ damga: 5, veri: bad }), { damga: 4, veri: { v: -1 } }], ['{yarım', undefined]]) {
    const storage = memoryStorage({ kua2_save: text }), idb = fakeIdb(spare ? { 'kayit/ana': spare } : {}), a = await boot(storage, idb);
    assert.deepEqual([a.opened.sira, a.broken], [-1, true]); assert.equal(storage.getItem('kua2_save'), text); assert.deepEqual(idb.data['kayit/ana'], spare); const kept = JSON.parse(storage.getItem('kua2_bozuk')); assert.equal(kept.ham, text); assert.deepEqual(kept.yedek || undefined, spare);
    a.store.save(good(1)); assert.equal(JSON.parse(storage.getItem('kua2_save')).veri.altin, 1, 'oyuncu onaylayınca yazılır');
  }
  const none = await boot(memoryStorage(), fakeIdb()); assert.deepEqual([none.opened.sira, none.opened.durum, none.broken], [-1, 'yeni', false]);
  const half = memoryStorage({ kua2_save: '{yarım' }), c = await boot(half, fakeIdb({ 'kayit/ana': { damga: 3, veri: good(8) } })); assert.deepEqual([c.opened.sira, c.opened.save.altin], [0, 8]); assert.equal(JSON.parse(half.getItem('kua2_save')).veri.altin, 8);
});
test('depo: başka sekmenin bozuk kopyası alınmaz; sıradaki yazma onu düzeltir', async () => {
  const storage = memoryStorage(), { store } = await boot(storage, null); store.save(good(5)); storage.setItem('kua2_save', JSON.stringify({ damga: 5000, veri: bad }));
  assert.equal(store.checkExternal(), false); store.save(good(6)); const now = JSON.parse(storage.getItem('kua2_save')); assert.equal(now.veri.altin, 6); assert.ok(now.damga > 5000);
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
  idb.unlock(); const next = createStore({ storage, idb }); assert.deepEqual((await next.load())[0], { n: 4 }); next.keep(0); await settle(); assert.equal(idb.data['kayit/ana'].veri.n, 4);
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
  const i = createInput();
  assert.equal(BUFFER_MS, 120); assert.equal(HERO.dashBuffer, 220, 'ATIL daha uzun saklanır');
  i.press('vur', 'p1'); i.tick(120); assert.equal(i.consume('vur'), true); assert.equal(i.consume('vur'), false); assert.equal(i.held('vur'), true);
  i.press('atil', 'p2'); i.tick(121); assert.equal(i.consume('atil'), false, '121 ms geç');
  i.press('atil', 'p2'); assert.equal(i.consume('atil'), true, 'savaş donmuşken basış eskimez');
  i.release('p1'); assert.equal(i.held('vur'), false); assert.equal(i.held('atil'), true);
});
test('girdi: sayfa odağı kaybedince hiçbir tuş takılı kalmaz; menüde tuşlar sayfanındır', () => {
  const target = new EventTarget(), i = createInput(); let active = true;
  const key = (type, code, extra = {}) => { const e = Object.assign(new Event(type, { cancelable: true }), { code, ...extra }); target.dispatchEvent(e); return e; };
  i.listen(target, () => active);
  key('keydown', 'KeyD'); key('keydown', 'KeyS'); const m = i.move(); near(Math.hypot(m.x, m.y), 1); assert.ok(m.x > 0 && m.y > 0);
  assert.equal(key('keydown', 'Space').defaultPrevented, true); assert.equal(i.held('vur'), true);
  i.clear(true); assert.notDeepEqual(i.move(), { x: 0, y: 0 }, 'ekran değişiminde yürüme sürer'); assert.equal(i.held('vur'), false);
  key('keydown', 'Space'); i.setStick(1, 0); target.dispatchEvent(new Event('blur'));
  assert.deepEqual(i.move(), { x: 0, y: 0 }); assert.equal(i.held('vur'), false); assert.equal(i.consume('vur'), false);
  active = false; assert.equal(key('keydown', 'Space').defaultPrevented, false); assert.equal(i.held('vur'), false);
});

test('girdi: VUR daha uzun saklanabilir; yön çubuğu parmağı izler, ölü bölgesi vardır, bırakınca sıfırlanır', () => {
  const i = createInput(), zone = new EventTarget(), seen = [];
  i.press('vur', 'p1'); i.tick(250); assert.equal(i.consume('vur', 260), true); i.press('vur', 'p1'); i.tick(261); assert.equal(i.consume('vur', 260), false);
  const send = (type, x, y, extra = {}) => zone.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerId: 7, pointerType: 'touch', button: 0, clientX: x, clientY: y, ...extra }));
  i.bindStick(zone, { reach: 50, accepts: e => e.clientX < 200, show: s => seen.push(s) });
  send('pointerdown', 300, 100); send('pointermove', 350, 100); assert.deepEqual(i.move(), { x: 0, y: 0 }, 'sağ yarı çubuk değildir');
  send('pointerdown', 100, 100); send('pointermove', 104, 100); assert.deepEqual(i.move(), { x: 0, y: 0 }, 'ölü bölge');
  send('pointermove', 100, 180); near(i.move().y, 1); near(i.move().x, 0);
  send('pointermove', 100, 90); assert.ok(i.move().y < -0.9, 'çubuk parmağın peşinden gelir: geri dönüş hemen yön değiştirir');
  send('pointermove', 10, 10, { pointerId: 8 }); assert.ok(i.move().y < -0.9, 'ikinci parmak karışmaz');
  send('pointerup', 100, 100); assert.deepEqual(i.move(), { x: 0, y: 0 }); assert.equal(seen.at(-1), null);
  send('pointerdown', 400, 100, { pointerType: 'mouse' }); assert.equal(i.held('vur'), true, 'farede sol tuş VUR');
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
