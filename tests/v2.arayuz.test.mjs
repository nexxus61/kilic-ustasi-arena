/* ============================================================================
 * tests/v2.arayuz.test.mjs — v2 arayüzünün kuralları: geri tuşu, ses kapatma, tanıtım sahneleri, ikonlar ve metinler.
 * Çalıştırma: node --test   (Tarayıcı açmaz; ekranların kendisi tarayıcıda denenir.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ROLES, LEVELS, TRIALS } from '../v2/js/core/tuning.js';
import { PARTS, kitOf } from '../v2/js/core/forge.js';
import { fighterOf, plainOf } from '../v2/js/core/gear.js';
import { freshSave } from '../v2/js/core/save.js';
import { HEROES, chooseHero } from '../v2/js/core/story.js';
import { FLOOR_MAX, WHOLE, floorScale } from '../v2/js/view/arena.js';
import { createQuality } from '../v2/js/shell/quality.js';
import { ACTS, actPlan } from '../v2/js/core/road.js';
import { BOSS_TIPS, FOES, LESSONS, RULES, TIPS, moveTexts } from '../v2/js/lore.js';
import { createBack } from '../v2/js/shell/back.js';
import { createAudio } from '../v2/js/shell/audio.js';

const v2 = new URL('../v2/', import.meta.url), read = f => readFileSync(new URL(f, v2), 'utf8');
const scripts = ['js/', 'js/shell/', 'js/atlas/'].flatMap(d => readdirSync(new URL(d, v2)).filter(f => f.endsWith('.js')).map(f => d + f));

/* Geçmişi gerçeği gibi geç işleyen sahte pencere. */
function fakeWindow() {
  const list = [null]; let at = 0, on = null; const queue = [];
  const win = { history: { get state() { return list[at]; }, pushState(s) { list.length = ++at; list.push(s); }, back() { queue.push(() => { at = Math.max(0, at - 1); on?.(); }); } }, addEventListener(type, fn) { if (type === 'popstate') on = fn; } };
  win.parent = win;
  return { win, flush() { while (queue.length) queue.shift()(); }, press() { win.history.back(); this.flush(); }, get size() { return list.length; }, get at() { return at; } };
}

test('geri tuşu: alt sayfada bir kez tüketilir, menüde sayfaya kalır', () => {
  const f = fakeWindow(); let calls = 0; const back = createBack(() => { calls++; return false; }, f.win);
  back.set(true); assert.equal(f.at, 1);
  back.set(true); assert.equal(f.size, 2, 'aynı kayıt ikinci kez konmaz');
  f.press(); assert.equal(calls, 1); assert.equal(f.at, 0);
  f.press(); assert.equal(calls, 1, 'menüdeyken geri sayfanındır');
});
test('geri tuşu: savaşta duraklatınca kayıt yeniden konur; düğmeyle dönüşte geri alınır', () => {
  const f = fakeWindow(); let deep = true; const back = createBack(() => deep, f.win);
  back.set(true); f.press(); assert.equal(f.at, 1, 'hâlâ savaştayız');
  deep = false; f.press(); assert.equal(f.at, 0);
  back.set(true); back.set(false); f.flush(); assert.equal(f.at, 0);
  back.set(true); back.set(false); back.set(true); f.flush(); assert.equal(f.at, 1, 'çabuk gidip gelince kayıt kaybolmaz');
});
test('geri tuşu: çerçeve içindeyken geçmişe dokunmaz', () => {
  const f = fakeWindow(); f.win.parent = {}; createBack(() => true, f.win).set(true);
  assert.equal(f.size, 1);
});

test('ses kapalıyken hiçbir kaynak kurulmaz, açılınca çalar', async () => {
  let made = 0;
  const node = () => ({ connect() {}, disconnect() {}, start() {}, stop() {}, gain: param(), frequency: param(), Q: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class Context { state = 'running'; currentTime = 1; sampleRate = 100; destination = {}; createGain = node; createDynamicsCompressor = node; createBiquadFilter = node; createBuffer() { return { getChannelData: () => new Float32Array(60) }; } createOscillator() { made++; return node(); } createBufferSource() { made++; return node(); } }
  const audio = createAudio({ hidden: () => false, Context }); await audio.unlock();
  audio.mute(true); assert.equal(audio.play('vurus'), false); assert.equal(made, 0);
  audio.mute(false); assert.equal(audio.play('vurus'), true); assert.ok(made > 0);
  audio.mute(true); assert.equal(audio.play('dokun'), false);
});

test('her rakibin tanıtımı, ipucu ve sahnesi vardır; sahnede kahraman darbe yemez ve karşılık verir', async () => {
  globalThis.window ??= { matchMedia: () => ({ matches: false }) };
  const { MEET, meeting } = await import('../v2/js/practice.js');
  for (const role of Object.keys(ROLES)) {
    assert.ok(FOES[role]?.length > 20 && TIPS[role]?.length > 20 && MEET[role], role);
    const m = meeting(role), hp = m.w.hero.hp, seen = new Set();
    while (!m.done()) { m.tick(); for (const e of m.w.events) seen.add(e.type); m.w.events.length = 0; }
    assert.equal(m.w.hero.hp, hp, `${role}: gösterimde darbe yenmez`);
    for (const type of ['kilit', 'saldiri', 'isabet']) assert.ok(seen.has(type), `${role}: ${type}`);
  }
});
test('menü gösterimleri iki kahramanın kitiyle de işini gösterir: tanıtım darbesiz, tepkime, kostüm ve her ustalık kuralı görünür', async () => {
  globalThis.window ??= { matchMedia: () => ({ matches: false }) }; const P = await import('../v2/js/practice.js'), run = m => { const seen = []; while (!m.done()) { m.tick(); for (const e of m.w.events) seen.push(e.type); m.w.events.length = 0; } return seen; };
  for (const hero of Object.keys(HEROES)) for (const level of [0, 60]) {
    const s = freshSave(1); chooseHero(s, hero); for (const p of Object.keys(PARTS)) s.demirci.seviye[p] = level; const kit = plainOf(s), stance = kitOf(undefined, fighterOf(s)), why = id => `${hero} ${level} ${id}`;
    for (const id of Object.keys(P.MEET)) { const m = P.meeting(id, stance), hp = m.w.hero.hp, seen = run(m); assert.equal(m.w.hero.hp, hp, why(id)); assert.ok(seen.includes('isabet'), why(id)); }
    for (const id of Object.keys(P.SHOWS)) { const m = P.showing(id, kit), hp = m.w.hero.hp, seen = run(m); assert.ok(seen.includes('tepkime'), why(id)); assert.equal(m.w.hero.hp, hp, why(id)); }
    for (const id of Object.keys(P.GUISES)) { const m = P.posing(id, kit), seen = run(m); assert.ok(seen.includes('kostum') && m.w.hero.hp > 0, why(id)); } for (const id of Object.keys(P.BOONS)) { const m = P.boasting(id, kit); run(m); assert.ok(m.w.hero.hp > 0, why(id)); }
    for (const id of Object.keys(P.DEMOS)) { const [off, on] = [false, true].map(flag => { const m = P.rehearse(id, kit, flag), seen = run(m); return JSON.stringify([seen, Math.round(m.w.hero.x), Math.round(m.w.hero.shield), m.w.enemies.map(e => Math.round(e.hp))]); }); assert.notEqual(off, on, why(id)); }
  }
});
test('menü sahneleri kaydı her karede metne çevirmez: takım yalnızca kayıt yazılınca yeniden okunur', async () => {
  globalThis.window ??= { matchMedia: () => ({ matches: false }) }; const { renew, watchKit } = await import('../v2/js/practice.js'); let times = 0; const kit = { a: 1 }, look = watchKit(() => { times++; return kit; });
  const first = look(); for (let i = 0; i < 100; i++) look(); assert.equal(times, 1); kit.a = 2; assert.equal(look(), first); renew(); assert.notEqual(look(), first); assert.equal(times, 2);
  assert.equal((read('js/practice.js').match(/JSON\.stringify/g) || []).length, 1); assert.match(read('js/main.js'), /const persist = [^\n]*renew\(\)/); assert.match(read('js/main.js'), /save = take\(opened\); renew\(\)/);
});
test('tablet belleği: zemin önbelleği ve tuval 8 milyon pikseli aşmaz, küçük ekranda ölçek değişmez', () => {
  for (const scale of [0.8, 1.4, 2, 3, 4.5]) { const s = floorScale(scale), px = WHOLE.w * s * WHOLE.h * s; assert.ok(px <= FLOOR_MAX * 1.001 && FLOOR_MAX <= 8e6, `${scale}: ${px}`); if (WHOLE.w * WHOLE.h * scale * scale < FLOOR_MAX) assert.equal(s, scale); }
  const q = createQuality({ settings: { get: () => 'high', set() {} }, hardware: () => ({}) }); for (const [w, h] of [[1032, 1376], [1366, 1024], [1920, 1080], [2560, 1440]]) { const k = q.pixelRatio(w, h, 2); assert.ok(k >= 1 && (k === 1 || w * h * k * k <= 6e6 * 1.001), `${w}: ${k}`); } assert.equal(q.pixelRatio(390, 844, 3), 2);
});
test('dar düzen: Motor Odası\'nın biçimi açılışta inmez; on kapılı menü iki eşit sıradır; hiçbir dokunma hedefi 44 pikselin altında yazılmaz', () => {
  assert.doesNotMatch(read('index.html'), /atlas\.css/); assert.match(read('js/main.js'), /loadStyle\('\.\/css\/atlas\.css'\)/); const menu = read('css/menu.css');
  assert.doesNotMatch(menu, /\.door:nth-child\(6\) \{/); const wide = menu.match(/\.doors \{ grid-template-columns: repeat\(10,/g).length; assert.equal(wide, 3); assert.equal(menu.match(/\.door:nth-child\(6\):nth-last-child\(4\) \{ grid-column: 2 \/ span 2; \}/g).length, wide, 'dokuz kapıda ikinci sıra ortalanır'); assert.match(menu, /\.road \.act-detail \{[^}]*top: calc\(84px \+ var\(--pt\)\)/);
  for (const f of ['shell', 'menu', 'fight', 'atlas', 'admin']) for (const m of read(`css/${f}.css`).matchAll(/([^{}]*)\{([^{}]*)\}/g)) if (/\.(btn|seg|tool|take|quest-strip|door|where|act-row|trial|nudge)(?![\w-])[^ ]*$/.test(m[1].trim())) for (const [, n] of m[2].matchAll(/min-height: (\d+)px/g)) assert.ok(+n >= 44, `${f}: ${m[1].trim()} ${n}`);
});
/* Sonradan inen biçim dosyası sayfada kalır: kökü dışına taşan tek kural oyunun aynı adlı parçasını bozar. Mağaza'nın rafı böyle dikey şeritlere bölünmüştü. */
test('sonradan inen biçimler kendi köklerinin dışına taşmaz; Mağaza\'nın sağ sütunu her zaman dikey akar', () => {
  const bare = f => read(`css/${f}.css`).replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes [\w-]+ \{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  for (const [f, root] of [['atlas', /^(:where\(\.room\) |\.room(?![\w-]))/], ['admin', /\.adm(?![\w])/]]) for (const [, head] of bare(f).matchAll(/([^{}]+)\{(?=[^{}]*\})/g)) for (const one of head.split(/,(?![^()]*\))/)) assert.match(one.trim(), root, `${f}.css: ${one.trim()}`);
  const menu = read('css/menu.css'); assert.match(menu, /\.store \.shelf \{ display: flex; flex-direction: column;[^}]*min-width: 0; \}/); assert.match(menu, /\.store \.shelf > \* \{[^}]*width: 100%; \} \.store \.shelf > \.tabs \{ flex-shrink: 0; \}/); assert.doesNotMatch(menu, /(^|\} )\.shelf[ .{]/m);
});
test('ilk perde her odada en çok bir yeni rakip tanıtır: iki kart arka arkaya gelmez', () => {
  const met = new Set();
  for (const room of actPlan(1).rooms) {
    const fresh = [...new Set(room.waves.flat())].filter(r => !met.has(r));
    assert.ok(fresh.length <= 1, `bölüm ${room.bolum}: ${fresh}`);
    fresh.forEach(r => met.add(r));
  }
  assert.deepEqual([...met].sort(), ['bekci', 'hamleci', 'kalkanli', 'okcu']); // sonrakiler kendi çağında, Ayna düelloda tanıtılır
  for (let act = 1; act <= ACTS; act++) assert.ok(actPlan(act).rooms.at(-1).boss);
  for (const n of Object.keys(LESSONS)) assert.ok(n < 10); assert.ok(BOSS_TIPS[1] && BOSS_TIPS[3]);
});
test('dokunmatikte tuş, klavyede dokunma anlatılmaz', () => {
  for (const short of [true, false]) {
    assert.ok(moveTexts(true, short).every(m => !m.key && !/tuş|tık|Shift/.test(m.ne)));
    assert.ok(moveTexts(false, short).every(m => m.key && !/dokun/i.test(m.ne)));
  }
});

test('kullanılan her ikon çizilidir; Demirci parçalarının ikonu vardır', async () => {
  const { ICON_NAMES } = await import('../v2/js/shell/icons.js'), used = new Set([...Object.keys(PARTS), ...RULES.map(r => r.ico), ...moveTexts(true).map(m => m.ico)]);
  for (const f of scripts) for (const m of read(f).matchAll(/\bicon\('(\w+)'|\btool\('(\w+)'|\bico: '(\w+)'|'btn[^']*', '(\w+)'/g)) used.add(m[1] || m[2] || m[3] || m[4]);
  used.delete('altin'); // altın bir öğedir, ikon değil
  for (const name of used) assert.ok(ICON_NAMES.includes(name), name);
});
test('sayfa açıkken altındaki katman sızmaz: zemini bütün ekranı örter, görünmeyen bildirim çizilmez', () => {
  const menu = read('css/menu.css'), shell = read('css/shell.css'); assert.match(menu, /\.page \{ position: relative; isolation: isolate; min-height: 100vh;/); assert.match(menu, /\.page::before \{ content: ""; position: fixed; inset: -120px; z-index: -1; background: var\(--bg\)/);
  assert.match(shell, /#toast \{[^}]*visibility: hidden/); assert.match(shell, /#toast\.show \{[^}]*visibility: visible/); assert.match(shell, /#band \{[^}]*visibility: hidden/);
});
test('arayüzde geliştirici dili, emoji ve satır içi stil yoktur', () => {
  for (const f of scripts.filter(f => !/config|gate|store|traces/.test(f))) {
    const text = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');
    assert.doesNotMatch(text, /[\u{1F000}-\u{1FFFF}\u2600-\u27BF]/u, `${f}: emoji`);
    assert.doesNotMatch(text, /innerHTML|insertAdjacentHTML|setAttribute\('style'/, f);
    assert.doesNotMatch(text, /['"`][^'"`\n]*\b(Test Kaydı|Ses Testi|test alanı|alpha)\b/i, `${f}: geliştirici dili`);
  }
  assert.doesNotMatch(read('index.html').replace(/<!--[\s\S]*?-->/g, ''), /\(test\)|style=|onclick/);
});
test('yazı karakterleri oyunun harflerini taşır ve sayfa izni vardır', () => {
  assert.match(read('index.html'), /font-src 'self'/);
  for (const f of ['fonts/grenze.woff2', 'fonts/grenze-gotisch.woff2']) { const b = readFileSync(new URL(f, v2)); assert.equal(b.subarray(0, 4).toString(), 'wOF2', f); assert.ok(b.length < 20000, `${f} küçük kalır`); }
  assert.match(read('fonts/OFL.txt'), /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.ok(Object.keys(TRIALS).length && Object.keys(LEVELS).length);
});
/* Yoğun satırlarda araya giren "//" satırın kalanını sessizce söndürür: örsün gölgesi böyle hiç çizilmemişti. */
test('yorumun içinde kalmış kod yoktur', () => {
  const walk = d => readdirSync(new URL(d, v2), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(`${d}${e.name}/`) : [`${d}${e.name}`]));
  for (const f of walk('js/').filter(f => f.endsWith('.js'))) read(f).split('\n').forEach((l, i) => { const note = l.match(/(?<![:'"`/])\/\/ (.*)$/)?.[1]; assert.ok(!note || !/(^|[ ;])(const |let |if \(|for \(|return |[a-z]{1,3}\.\w+( = |\()).*[;}]\s*$/.test(note), `${f}:${i + 1}: ${note}`); });
});
