/* ============================================================================
 * tests/v1.3.4.test.mjs — Grafik kalitesi, Otomatik Kalite Koruması ve yayın listesi birim testleri.
 * Çalıştırma: node --test   (Ağa çıkmaz; sw.js ASSETS listesine eklenmez.)
 * ==========================================================================*/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

/* ==================== MİNİMAL TARAYICI ORTAMI (DOM + STORAGE) ==================== */
const storage = new Map();
globalThis.localStorage = {
  getItem: k => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: k => { storage.delete(k); },
  clear: () => { storage.clear(); }
};
globalThis.sessionStorage = {
  _m: new Map(),
  getItem(k) { return this._m.has(k) ? this._m.get(k) : null; },
  setItem(k, v) { this._m.set(k, String(v)); },
  removeItem(k) { this._m.delete(k); }
};

function stubCtx2d() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return new Proxy({
    save: noop, restore: noop, beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop,
    arc: noop, ellipse: noop, rect: noop, fill: noop, stroke: noop, fillRect: noop, strokeRect: noop,
    clearRect: noop, drawImage: noop, translate: noop, rotate: noop, scale: noop, setTransform: noop,
    quadraticCurveTo: noop, bezierCurveTo: noop, fillText: noop, strokeText: noop, clip: noop,
    setLineDash: noop, createRadialGradient: () => grad, createLinearGradient: () => grad,
    measureText: () => ({ width: 0 })
  }, { get: (t, p) => (p in t ? t[p] : noop) });
}
function stubEl(tag = 'div') {
  return {
    tagName: tag.toUpperCase(),
    width: 800, height: 600,
    style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    getContext: () => stubCtx2d(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }),
    addEventListener() {}, removeEventListener() {},
    setAttribute() {}, querySelector: () => null, querySelectorAll: () => []
  };
}

globalThis.window = {
  name: '',
  innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  location: { origin: 'http://localhost:8000', pathname: '/kilic-ustasi-arena/', href: 'http://localhost:8000/kilic-ustasi-arena/' },
  history: { state: null, replaceState() {} },
  matchMedia: () => ({ matches: false }),
  addEventListener() {}, removeEventListener() {},
  fetch: async () => { throw new Error('Test ortamında gerçek ağ isteği yasak'); }
};
globalThis.matchMedia = globalThis.window.matchMedia;
Object.defineProperty(globalThis, 'navigator', {
  value: { onLine: true, vibrate: () => false },
  configurable: true
});
globalThis.document = {
  hidden: false,
  body: stubEl('body'),
  getElementById: id => stubEl(id === 'gameCanvas' ? 'canvas' : 'div'),
  createElement: tag => stubEl(tag),
  addEventListener() {}
};
globalThis.Path2D = class Path2D {
  rect() {} moveTo() {} lineTo() {} arc() {} closePath() {} ellipse() {} bezierCurveTo() {} quadraticCurveTo() {} addPath() {}
};
globalThis.ResizeObserver = class ResizeObserver { observe() {} disconnect() {} };
globalThis.requestAnimationFrame = () => 1;

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

/* v1.3.3'ten gelen cihaz: grafik ayarı oyun kaydının içinde. */
storage.set('kilic_ustasi_final_v1', JSON.stringify({ v: 3, updatedAt: 5000, gold: 10, maxStage: 3, gfx: 'med' }));
const state = await import('../js/state.js');
const q = await import('../js/quality.js');
const { MASTERY_POOL } = await import('../js/data.js');
const device = () => JSON.parse(storage.get(q.DEVICE_KEY));

/* Koruma penceresi: verilen kare süresiyle `sec` saniye savaş. */
function play(ms, sec) { for (let t = 0; t < sec * 1000; t += ms) q.guardPace(ms); }

test('v1.3.3 kaydındaki grafik ayarı aynen devralınır, oyun kaydına bir daha yazılmaz', () => {
  assert.equal(q.gfxLevel(), 'med');
  assert.deepEqual(device(), { gfx: 'med', guard: true });
  const before = storage.get('kilic_ustasi_final_v1'), stamp = state.save.updatedAt;
  q.setGfx('low'); q.setGuard(false);
  assert.deepEqual(device(), { gfx: 'low', guard: false });
  assert.equal(state.save.gfx, 'med', 'kayıttaki eski alan değişmez');
  state.persist(false);
  assert.equal(state.save.updatedAt, stamp, 'ayar değişikliği kaydı "daha yeni" göstermez');
  assert.equal(JSON.parse(before).gfx, 'med');
  q.setGfx('ultra');
  assert.equal(q.gfxLevel(), 'low', 'tanınmayan seviye yok sayılır');
});

test('ilk açılış önerisi donanıma uyar', () => {
  const pc = { cores: 8, memory: 8, pixels: 2e6 };
  assert.equal(q.suggestLevel(pc), 'high');
  assert.equal(q.suggestLevel({ ...pc, memory: undefined }), 'high', 'bellek ipucu vermeyen masaüstü tarayıcı');
  assert.equal(q.suggestLevel({ ...pc, memory: 4 }), 'med');
  assert.equal(q.suggestLevel({ ...pc, cores: 4, software: true }), 'low', 'ekran kartsız eski bilgisayar');
  assert.equal(q.suggestLevel({ cores: 8, memory: 2, touch: true, pixels: 1e6 }), 'low', 'zayıf Android');
  assert.equal(q.suggestLevel({ cores: 8, memory: 4, touch: true, pixels: 1.4e6 }), 'med', 'orta sınıf Android');
  assert.equal(q.suggestLevel({ cores: 8, memory: 8, touch: true, pixels: 1.5e6 }), 'high', 'güçlü Android');
  assert.equal(q.suggestLevel({ cores: 8, touch: true, pixels: 1.5e6 }), 'med', 'belleği bilinmeyen telefon');
  assert.equal(q.suggestLevel({ apple: true, touch: true, cores: 2, pixels: 1.3e6 }), 'high', 'iPhone çekirdek sayısını gizler');
  assert.equal(q.suggestLevel({ apple: true, touch: true, pixels: 1.0e6 }), 'med', 'küçük ekranlı eski iPhone');
  assert.ok(q.LEVELS.includes(q.suggestLevel()), 'hiç ipucu yokken de geçerli bir seviye');
});

test('koruma kapalıyken seçilen seviye hiç değişmez', () => {
  q.setGfx('high'); q.setGuard(false);
  play(60, 30);
  assert.equal(q.gfxProfile().id, 'high');
  assert.equal(q.settlePace(), false);
  assert.equal(q.pixelRatio(900, 400, 3), 2);
});

test('koruma: efektler hemen, çözünürlük yalnızca güvenli anda iner; oyuncunun ayarı değişmez', () => {
  q.setGfx('high'); q.setGuard(true);
  play(40, 5);
  assert.equal(q.gfxProfile().id, 'med');
  assert.equal(q.pixelRatio(900, 400, 3), 2, 'savaşın ortasında tuval yeniden kurulmaz');
  assert.equal(q.settlePace(), true);
  assert.equal(q.pixelRatio(900, 400, 3), 1.5);
  assert.equal(q.settlePace(), false, 'aynı kademe ikinci kez kurulmaz');
  assert.equal(q.gfxLevel(), 'high'); assert.equal(device().gfx, 'high');
  play(16.7, 40); // akıcı: kalite geri verilir
  assert.equal(q.gfxProfile().id, 'high');
  assert.equal(q.settlePace(), true);
  assert.equal(q.pixelRatio(900, 400, 3), 2);
});

test('koruma: 30 FPS sınırı çizim sorunu değildir, kalite geri verilir ve bir daha denenmez', () => {
  q.setGfx('high'); q.setGuard(true);
  play(33.4, 6); q.settlePace(); play(33.4, 6);
  assert.equal(q.gfxProfile().id, 'high');
  assert.equal(q.settlePace(), true, 'çözünürlük de güvenli anda geri gelir');
  play(33.4, 30);
  assert.equal(q.gfxProfile().id, 'high');
});

test('koruma: sekme arası boşluk ve bozuk kare süresi sayılmaz, en alt seviyenin altına inilmez', () => {
  q.setGfx('high'); q.setGuard(true);
  for (const ms of [NaN, Infinity, -5, 0, 4000]) for (let i = 0; i < 200; i++) q.guardPace(ms);
  assert.equal(q.gfxProfile().id, 'high');
  q.setGfx('low'); play(60, 30);
  assert.equal(q.gfxProfile().id, 'low');
});

test('çözünürlük tavanı: seviyeler sırayla azalır, küçük ekranda hiçbiri CSS pikselinin altına inmez', () => {
  const at = (level, ...box) => { q.setGfx(level); return q.pixelRatio(...box); };
  assert.deepEqual(q.LEVELS.map(l => at(l, 915, 412, 3)), [1, 1.5, 2]);
  assert.deepEqual(q.LEVELS.map(l => at(l, 740, 360, 1)), [1, 1, 1]);
  assert.ok(at('low', 1920, 1080, 1) >= 0.8 && at('low', 1920, 1080, 1) < 1);
  assert.equal(at('high', 1920, 1080, 1), 1);
});

test('Sandbox: grafik denemesi cihaza yazılmaz ve çıkınca geri döner', async () => {
  q.setGfx('high'); q.setGuard(true);
  await state.hydrateFromIDB(() => {});
  assert.equal(state.enterSandbox(), true);
  q.setGfx('low'); q.setGuard(false);
  assert.deepEqual(device(), { gfx: 'high', guard: true });
  state.exitSandbox(); q.restoreDevice();
  assert.equal(q.gfxLevel(), 'high'); assert.equal(q.guardOn(), true);
});

test('sw.js listesi: yayınlanan her dosya var, ölü kayıt yok', () => {
  const listed = [...read('sw.js').match(/const ASSETS = \[([\s\S]*?)\];/)[1].matchAll(/'\.\/([^']*)'/g)].map(m => m[1]).filter(Boolean);
  for (const file of listed) assert.ok(existsSync(new URL(file, root)), `${file} yok`);
  const files = dir => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(`${dir}${e.name}/`) : [`${dir}${e.name}`]));
  const live = [...files('js/'), ...files('css/'), ...files('icons/'), 'index.html', 'privacy.html', 'terms.html', 'manifest.json'].filter(f => !/\.(md|txt)$|LICENSE/.test(f));
  assert.deepEqual([...listed].sort(), live.sort());
});

test('sürüm tek kaynaktan: config.js, README ve değişen önbellek adı', async () => {
  const { APP_VERSION } = await import('../js/config.js');
  assert.match(read('README.md'), new RegExp(`Sürüm \\*\\*${APP_VERSION.replaceAll('.', '\\.')}\\*\\*`));
  assert.ok(Number(read('sw.js').match(/kilic-ustasi-v(\d+)'/)[1]) >= 15);
});

test('metin: İnfazcı eşiği doğru ekle yazılır', () => {
  assert.match(MASTERY_POOL.find(m => m.id === 'executioner').desc, /%35’in altına/);
});
