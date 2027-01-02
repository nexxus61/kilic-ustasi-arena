/* ============================================================================
 * tests/v2.cag.test.mjs — Görünen tavan, çağ arenaları, çağ tehlikeleri ve ortam sesleri: ikinci yarı söylenmez, tehlike adildir ve sahnede kalkar,
 * her çağın kendi zemini, havası ve sesi vardır, ortam sesi iz bırakmaz.
 * Çalıştırma: node --test   (Tuval ve ses bağlamı taklittir; kurallar ve çizim gerçektir.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARENA, HERO, TICK } from '../v2/js/core/tuning.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { setState } from '../v2/js/core/combat.js';
import { createEnemy } from '../v2/js/core/enemies.js';
import { HAZARDS, HAZARD_IDS, HAZARD_RULES, clearHazards, fireHazard, hazardOf, withHazards } from '../v2/js/core/hazards.js';
import { ENDINGS, EPOCHS, SCENES, advanceStory, chooseEnding, chooseHero, getVisibleProgressionCap, seeScene } from '../v2/js/core/story.js';
import { ACTS, actPlan } from '../v2/js/core/road.js';
import { duelPlan } from '../v2/js/core/duel.js';
import { freshSave, openSave } from '../v2/js/core/save.js';
import { gearOf } from '../v2/js/core/gear.js';
import { setCap } from '../v2/js/atlas/admin.js';
import { AMBIENCES, createAmbience, epochSound, refugeSound } from '../v2/js/shell/ambience.js';

const read = f => readFileSync(new URL(`../v2/js/${f}`, import.meta.url), 'utf8');
const player = (hero = 'alaz', n = 0) => { const s = freshSave(); chooseHero(s, hero, ''); seeScene(s, 'acilis'); s.enBolum = n; if (n) advanceStory(s); return s; };

/* ==================== GÖRÜNEN TAVAN ==================== */
test('görünen tavan: 500 → ihanet izlenince 1000 → final seçilince Sonsuz Çember; her kapı kendi anında açılır', () => {
  const cap = s => { const c = getVisibleProgressionCap(s); return [c.bolum, c.perde, c.cag, c.sonsuz]; }, BOOK1 = [500, 50, 5, false], BOOK2 = [1000, 100, 10, false];
  for (const n of [0, 1, 250, 499]) assert.deepEqual(cap(player('alaz', n)), BOOK1, `${n}`);
  const s = player('alaz', 500); assert.equal(s.hikaye.ihanetGecildi, true); assert.deepEqual(cap(s), BOOK1, 'sahne borçken son hâlâ 500'); seeScene(s, 'ihanet500'); assert.deepEqual(cap(s), BOOK2);
  const t = player('sera', 1000); for (const id of Object.keys(SCENES)) if (id !== 'final1000') seeScene(t, id); assert.deepEqual(cap(t), BOOK2, 'final seçilmeden Çember söylenmez');
  for (const id of Object.keys(ENDINGS)) { const x = structuredClone(t); assert.ok(chooseEnding(x, id)); assert.deepEqual(cap(x), [1000, 100, 10, true], id); assert.deepEqual(cap(openSave(x).save), [1000, 100, 10, true]); }
  assert.ok(Object.isFrozen(getVisibleProgressionCap(s)));
});
test('Admin önizlemesi üç tavanı da tek adımda kurar, geri dönebilir ve kaydın onarımından aynen çıkar', () => {
  let s = player('alaz', 40); for (const n of [2, 3, 1, 3, 2, 1]) { s = setCap(s, n); assert.equal(getVisibleProgressionCap(s).kademe, n); assert.deepEqual(openSave(s).save, s); }
});
test('ekranlar tavanı tek yerden okur; ikinci yarı ve Çember kilitli düğme olarak bile kurulmaz', () => {
  for (const f of ['lobby.js', 'refuge.js', 'duel-room.js']) assert.match(read(f), /getVisibleProgressionCap\(/, f);
  assert.match(read('lobby.js'), /ring = cap\.sonsuz \? circle\.home\(s\) : null/); assert.doesNotMatch(read('lobby.js'), /cap\.kademe/); assert.doesNotMatch(read('shell/home-screen.js') + read('shell/road-screen.js'), /1000|Sonsuz/);
});

/* ==================== TEHLİKELER ==================== */
/* Boş arena: rakip gelmez, tek iş tehlikedir. */
function stage(id, { x = 420, y = 500, hero = 'alaz', seed = 7 } = {}) {
  const w = createBattle({ seed, kit: gearOf(player(hero)) }), h = w.hero; w.traps = []; w.hazard = null; w.rooms[0] = [['hamleci']]; w.wave = 1; Object.assign(h, { x, y, face: 0 }); const put = (ex, ey) => { const e = createEnemy(w, 'hamleci', ex, ey); setState(e, 'roam'); e.rest = e.hopRest = 99; Object.assign(e, { hp: 5000, hpMax: 5000 }); w.enemies.push(e); return e; };
  const e = put(60, 60); w.phase = 'fight'; w.axes = { ...w.axes, speed: 0 }; w.events.length = 0; fireHazard(w, id);
  const mv = { x: 0, y: 0 }, tap = new Set(), input = { move: () => mv, held: () => false, consume: k => tap.delete(k) };
  const run = (sec, each) => { const seen = []; for (let n = 0; n < Math.round(sec / TICK); n++) { each?.(w.hazard.z, mv, tap); step(w, input); seen.push(...w.events.map(x => ({ ...x, at: (n + 1) * TICK }))); w.events.length = 0; } return seen; };
  return { w, h, e, put, run };
}
const BITES = HAZARD_IDS.filter(id => HAZARDS[id].pay);
test('on çağın her birinin tek ve kendi tehlikesi vardır; yol yalnızca o çağınkini getirir', () => {
  assert.equal(HAZARD_IDS.length, EPOCHS.length); EPOCHS.forEach((_, i) => assert.equal(HAZARDS[hazardOf(i + 1)].cag, i + 1));
  for (let act = 1; act <= ACTS; act++) { const p = actPlan(act), r = withHazards(p).rooms; for (const x of r) if (x.bolum < HAZARD_RULES.from) assert.equal(x.hazards, undefined); else assert.deepEqual(x.hazards.ids, [hazardOf(Math.ceil(act / 10))]); assert.ok(p.rooms.every(x => !x.hazards), 'yolun kendi planı değişmez'); }
});
test('uyarı 1,1–1,4 sn\'dir, zorlukla kısalmaz; uyarı bitmeden kimse incinmez', () => {
  for (const id of HAZARD_IDS) { const { warn } = HAZARDS[id]; assert.ok(warn >= 1.1 && warn <= 1.4, id); const { run, h } = stage(id), seen = run(warn - 0.05); assert.ok(!seen.some(x => ['tehlike', 'yara', 'hazardHit'].includes(x.type)), id); assert.equal(h.hp, h.hpMax); assert.ok(run(0.2).some(x => x.type === 'tehlike'), id); }
});
test('ilk 3 sn güvenlidir, iki tehlike arası 8–14 sn\'dir', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const w = createBattle({ plan: withHazards(actPlan(5)), kit: gearOf(player()), seed }), at = []; let began = 0, last = 0; const still = { move: () => ({ x: 0, y: 0 }), held: () => false, consume: () => false };
    for (let t = 0; t < 60 * 60; t++) { w.hero.hp = w.hero.hpMax; step(w, still); if (!began && w.phase === 'fight') began = w.time; for (const x of w.events) if (x.type === 'tehlike_uyari') at.push(w.time - (last || began)); if (w.hazard.z) last = w.time; w.events.length = 0; }
    assert.ok(at.length >= 3, `${at.length}`); assert.ok(at[0] >= HAZARD_RULES.safe, `ilk ${at[0]}`); for (const gap of at.slice(1)) assert.ok(gap > 7.9 && gap < 14.2, `ara ${gap}`);
  }
});
test('hiçbir tehlike haksız öldürmez: darbesi canın en çok %12\'sidir, Çember\'de bile %20\'yi aşmaz, bir tehlike bir kez vurur; iki kahramana eşit gelir', () => {
  for (const id of BITES) { assert.ok(HAZARDS[id].pay <= 0.12, id); const lost = ['alaz', 'sera'].map(hero => { const { w, h, run } = stage(id, { hero }); let hits = 0; for (const x of run(5, z => { if (z && id === 'cekim') Object.assign(h, { x: z.x, y: z.y }); })) hits += x.type === 'yara'; assert.equal(hits, 1, `${id}/${hero}`); assert.equal(w.phase, 'fight'); return 1 - h.hp / h.hpMax; }); assert.ok(Math.abs(lost[0] - lost[1]) < 0.012, `${id} ${lost}`); assert.ok(lost[0] > 0.05 && lost[0] <= 0.125, `${id} ${lost[0]}`); }
  const { w, h, run } = stage('zincir'); w.hazard.force = 99; w.growth = { ...w.growth, dmg: 1e6 }; run(2); assert.ok(1 - h.hp / h.hpMax <= HAZARD_RULES.most + 0.01);
});
test('ATIL her tehlikenin içinden geçirir; yürüyerek de yarıktan ve çemberden çıkılır', () => {
  for (const hero of ['alaz', 'sera']) {
    const ring = stage('nabiz', { hero, x: 700, y: 500 }), seen = ring.run(5, (z, mv, tap) => { mv.x = mv.y = 0; if (z?.state !== 'live') return; const dx = z.x - ring.h.x, dy = z.y - ring.h.y, d = Math.hypot(dx, dy), gap = d - z.shapes[0].rad; if (gap > 0 && gap < 56) { mv.x = dx / d; mv.y = dy / d; tap.add('atil'); } });
    const out = seen.find(x => x.type === 'hazardDodged'); assert.ok(out?.perfect, `${hero}: halkanın içinden`); assert.ok(!seen.some(x => x.type === 'hazardHit' || x.type === 'yara'));
    const lav = stage('lav', { hero }), walked = lav.run(3, (z, mv) => { mv.x = z ? -Math.sin(z.a) : 0; mv.y = z ? Math.cos(z.a) : 0; }); assert.ok(!walked.some(x => x.type === 'yara'), `${hero}: yarıktan yürüyerek`); assert.equal(walked.filter(x => x.type === 'hazardDodged').length, 1);
  }
  for (const id of ['zincir', 'catlak', 'cekim']) { const c = HAZARDS[id], need = (c.r || c.half) / (HERO.speed - (c.push || 0)); assert.ok(need < c.warn + (id === 'cekim' ? c.live : 0) - 0.3, `${id}: ${need} sn`); }
});
test('olaylar temizdir: isabet hazardHit, sıyrılış hazardDodged olur ve ikisi birden çıkmaz; uzaktan geçen tehlike sıyrılma saymaz', () => {
  for (const id of BITES.filter(x => x !== 'cekim')) { const seen = stage(id).run(5), hit = seen.filter(x => x.type === 'hazardHit'); assert.equal(hit.length, 1, id); assert.equal(hit[0].hazard, id); assert.ok(!seen.some(x => x.type === 'hazardDodged'), id); }
  const far = stage('zincir'); Object.assign(far.h, { x: 60, y: 940 }); assert.ok(!far.run(4).some(x => /^hazard/.test(x.type)));
});
test('konum baskısı: fırtına iter, girdap iki tarafı da ağırlaştırır, ikisi de can götürmez', () => {
  const wind = stage('firtina'), x = wind.h.x; wind.run(4); assert.ok(Math.abs(wind.h.x - x) > 60 && wind.h.hp === wind.h.hpMax);
  const swirl = stage('girdap'), z = swirl.w.hazard.z, foe = swirl.put(z.x + 50, z.y); let slow = 1; Object.assign(swirl.h, { x: z.x, y: z.y }); swirl.run(4, () => { slow = Math.min(slow, swirl.h.haste, foe.haste); }); assert.ok(slow < 0.7); assert.equal(swirl.h.hp, swirl.h.hpMax);
});
test('sahne, yüz değişimi ve oda bitişi tehlikeyi o anda kaldırır; kalkan tehlike kimseye değmez', () => {
  for (const id of HAZARD_IDS) for (const at of [0.5, HAZARDS[id].warn + 0.05]) { const { w, h, run } = stage(id); run(at); const hp = h.hp; if (!w.hazard.z) continue; clearHazards(w); assert.equal(w.hazard.z, null); assert.ok(w.hazard.wait >= HAZARD_RULES.safe); const seen = run(2.5); assert.ok(!seen.some(x => x.type === 'yara' || /^hazard/.test(x.type)), id); assert.equal(h.hp, hp); }
  const fight = read('fight.js'), lover = read('core/lover.js'); assert.match(fight, /function aside\([^)]*\) \{ halt\(\); hushPeril\(\);[^\n]*if \(!stopped\) \{ hushPeril\(\);/, 'sahnenin başında ve sonunda'); assert.match(fight, /function hushPeril\(\) \{ clearHazards\(w\); w\.events = [^\n]*'tehlike'[^\n]*screen\.unsay\(\);/); assert.match(fight, /function stop\(\)[^\n]*halt\(\); hushPeril\(\);/, 'savaştan çıkış'); assert.match(read('main.js'), /onShift: \(\) => lobby\?\.fight\(\)\?\.hushPeril\(\)/, 'savaşın üstüne açılan her sahne'); assert.equal(lover.match(/clearHazards\(w\);/g).length, 2, 'kaçış ve ikinci yüz');
  const { w, run } = stage('lav'); w.phase = 'won'; run(0.05); assert.equal(w.hazard.z, null);
});
test('tehlikenin yazısı tehlikeyle birlikte gider: sahne, tanıtım, sonuç, yeniden başlama ve oda geçişinde ekranda kalmaz', () => {
  const fight = read('fight.js'), body = name => fight.slice(fight.indexOf(`  function ${name}(`)).split(/\n  }\n|\}\n  (?=function|\/\*)/)[0];
  for (const name of ['hushPeril', 'introduce', 'begin', 'finish']) assert.match(body(name), /screen\.unsay\(\)/, name); assert.match(fight, /\.ne, 4200, 'tehlike'\)/); assert.match(fight, /if \(HUSHES\.has\(e\.type\)\) screen\.unsay\('tehlike'\)/);
  const ends = fight.match(/HUSHES = new Set\(\[(.*?)\]/)[1]; for (const type of ['tehlike_sondu', 'temiz', 'oda', 'yenilgi', 'kacis', 'faz']) assert.ok(ends.includes(`'${type}'`), type);
  const { w, run } = stage('lav'); run(0.3); w.events.length = 0; clearHazards(w); assert.deepEqual(w.events.map(e => e.type), ['tehlike_sondu'], 'kalkan tehlike bunu ekrana söyler');
  const trail = stage('lav'); Object.assign(trail.w.hazard, { trail: [1], past: [1], trailT: 3 }); clearHazards(trail.w); assert.deepEqual([trail.w.hazard.trail, trail.w.hazard.past, trail.w.hazard.trailT], [null, null, 0], 'iz ve sayaç da sıfırlanır');
});
test('1000\'in ikinci yüzünde mühürler önce gelir: yerde mühür varken tehlike başlamaz, başlamış olan çekilir', () => {
  const { w, e, run } = stage('kiliclar'); e.faz = 2; e.sealT = 99; w.seals.push({ x: 600, y: 600, state: 'warn', warn: 9, t: 0, shape: { kind: 'disc', x: 600, y: 600, r: 50 } }); run(0.1); assert.equal(w.hazard.z, null, 'süren çekildi');
  w.hazard.wait = 0; for (let i = 0; i < 20; i++) { run(0.1); assert.equal(w.hazard.z, null); }
});
test('tehlikesiz savaş bir adım bile değişmez; Ayna ve antrenman tehlike tanımaz', () => {
  const play = plan => { const w = createBattle({ plan, kit: gearOf(player()), seed: 5 }); let k = 0; const input = { move: () => ({ x: Math.cos(k / 40), y: Math.sin(k / 40) }), held: () => true, consume: () => false }; for (; k < 60 * 6 && !isOver(w); k++) { step(w, input); w.events.length = 0; } return JSON.stringify([w.hero.x, w.hero.y, w.hero.hp, w.enemies.map(e => [e.x, e.y, e.hp]), w.random()]); };
  const plan = actPlan(3), quiet = withHazards(plan); for (const r of quiet.rooms) r.hazards = { ...r.hazards, pace: 1e-6 }; assert.equal(play(plan), play({ ...quiet, rooms: quiet.rooms }), 'tehlikenin zarı savaşın zarını tüketmez');
  assert.equal(createBattle({ seed: 1 }).hazard, null); const s = player('alaz', 400); assert.equal(createBattle({ plan: duelPlan(0, gearOf(s)), kit: gearOf(s), seed: 1 }).hazard, null); assert.doesNotMatch(read('duel-room.js') + read('practice.js'), /withHazards/);
});

/* ==================== ARENA ÇİZİMİ ==================== */
/* Çizilenin özeti: iki arena aynı fırça darbelerinden çıkmışsa parmak izi de aynıdır. */
const tape = [];
const pen = () => { const own = { canvas: { width: 1, height: 1 }, globalAlpha: 1, lineWidth: 1, made: 0 }, grad = { addColorStop(k, c) { assert.doesNotMatch(c, /NaN|undefined/); } }; return new Proxy(own, { get: (o, k) => (k in o ? o[k] : (o[k] = (...a) => { for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${String(k)}(${a})`); if (['arc', 'ellipse'].includes(k)) assert.ok(a[2] >= 0); if (['lineTo', 'fillRect', 'arc'].includes(k)) tape.push(a[0], a[1]); if (String(k).startsWith('create')) own.made++; return String(k).startsWith('create') ? grad : undefined; })), set(o, k, v) { assert.ok(typeof v !== 'number' || Number.isFinite(v), String(k)); assert.doesNotMatch(String(v), /NaN|undefined/, String(k)); if (k === 'fillStyle' && typeof v === 'string') tape.push(v); o[k] = v; return true; } }); };
globalThis.document ??= { createElement: () => { const own = pen(); own.canvas = { getContext: () => own, width: 1, height: 1 }; return own.canvas; } };
globalThis.Path2D ??= class {};
const { paintArena } = await import('../v2/js/view/arena.js'), { airOf, drawAir, drawGlow } = await import('../v2/js/view/weather.js'), { drawPeril, drawPerilSky } = await import('../v2/js/view/perils.js');
const print = dress => { tape.length = 0; paintArena(0.5, true, undefined, dress); return JSON.stringify(tape); };
test('on çağın ve Ayna\'nın zemini birbirinden ayrıdır; 500, 750 ve 1000\'in kendi hâli vardır; aynı çağ hep aynı çizilir', () => {
  const all = [...Array.from({ length: 10 }, (_, i) => ({ cag: i + 1 })), { cag: 5, oda: 500 }, { cag: 8, oda: 750 }, { cag: 10, oda: 1000 }, { cag: 2, ayna: true }], prints = all.map(print); assert.equal(new Set(prints).size, all.length); assert.equal(print({ cag: 3 }), prints[2]);
  assert.equal(new Set(Array.from({ length: 10 }, (_, i) => airOf(i + 1))).size, 10); assert.notEqual(airOf(2, true), airOf(2));
});
test('hareketli katman her karede gradyan, gölge veya filtre kurmaz; zemin yalnızca giysisi değişince yenilenir', () => {
  const p = { light: true, trim: true, halo: true, pMult: 1 }, see = { x: 0, y: 0, w: 420, h: 800 }, g = pen(); for (let c = 1; c <= 10; c++) for (const oda of [0, c === 5 ? 500 : c === 8 ? 750 : 1000]) { drawGlow(g, airOf(c), oda, p, 1, see); drawAir(g, airOf(c), p, 1, see, false); }
  for (const id of HAZARD_IDS) { const { w, run } = stage(id); for (let t = 0; t < 40 && w.hazard.z; t++) { drawPeril(g, w, p, t / 10); drawPerilSky(g, w, p, t / 10); drawPeril(g, w, { ...p, halo: false, trim: false, pMult: 0.3 }, t / 10); run(0.1); } }
  assert.equal(g.made, 0, 'kare başına gradyan yok'); for (const f of ['view/weather.js', 'view/perils.js']) assert.doesNotMatch(read(f), /shadowBlur|\.filter ?=|Math\.random/); assert.match(read('fight.js'), /if \(dressed !== look\) \{ dressed = look; layout\(\); \}/); assert.ok(ARENA.w > 0);
});

/* ==================== ORTAM SESLERİ ==================== */
function studio() {
  const live = new Set(); let time = 0, up = true, run = null; const param = () => ({ value: 0, cancelScheduledValues() {}, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime(v) { this.value = v; } });
  const node = (more = {}) => { const n = { gain: param(), frequency: param(), Q: param(), connect() { live.add(n); }, disconnect() { live.delete(n); }, start() { live.add(n); }, stop(t) { n.end = t; }, ...more }; return n; };
  const ctx = { sampleRate: 100, get currentTime() { return time; }, createGain: () => node(), createOscillator: () => node(), createBufferSource: () => node(), createBiquadFilter: () => node(), createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }) };
  const jobs = new Map(); let id = 0; const timer = { set(fn, ms) { jobs.set(++id, { fn, at: time + ms / 1000 }); return id; }, clear: x => jobs.delete(x) };
  return { live, jobs, timer, audio: { host: () => (up ? { ctx, out: node() } : null), onRun(fn) { run = fn; } }, power(v) { up = v; run?.(); }, pass(sec) { const end = time + sec; while (time < end) { time += 0.1; for (const [k, j] of [...jobs]) if (j.at <= time) { jobs.delete(k); j.fn(); } for (const n of [...live]) if (n.end !== undefined && n.end <= time) { n.end = undefined; n.onended?.(); live.delete(n); } } } };
}
test('sığınağın iki hâli, on çağ ve Ayna ayrı sesler çalar; hepsi dosyasız ve kısıktır', () => {
  for (const s of ['sicak', 'final_affet']) assert.equal(refugeSound(s), 'ocak'); for (const s of ['bos', 'final_infaz', 'final_muhurle', 'final_reddet']) assert.equal(refugeSound(s), 'tas');
  const ids = [...Array.from({ length: 10 }, (_, i) => epochSound(i + 1)), epochSound(3, true), 'ocak', 'tas']; assert.equal(new Set(ids).size, 13); assert.deepEqual([...ids].sort(), Object.keys(AMBIENCES).sort()); assert.equal(new Set(Object.values(AMBIENCES).map(a => JSON.stringify(a))).size, 13);
  for (const [id, a] of Object.entries(AMBIENCES)) { assert.ok(a.bed.reduce((s, b) => s + b[3], 0) <= 0.12, `${id} yüksek`); for (const g of a.grain.of.flat()) assert.ok(g[4] <= 0.06, id); }
  assert.doesNotMatch(read('shell/ambience.js'), /AudioContext\(|fetch\(|\.mp3|\.ogg/, 'kendi bağlamını kurmaz, dosya sormaz');
});
test('ortam: duraklatınca, kapatınca ve sekme uyuyunca susar, dönünce sürer; geçişler düğüm biriktirmez', () => {
  const s = studio(); let on = true; const a = createAmbience({ audio: s.audio, on: () => on, timer: s.timer }), idle = () => { s.pass(3); return s.live.size; };
  a.play('cag3'); assert.equal(a.state().calan, 'cag3'); const busy = s.live.size; a.hold(true); assert.equal(a.state().calan, ''); assert.equal(idle(), 0, 'duraklatınca iz kalmaz'); assert.equal(s.jobs.size, 0); a.hold(false); assert.equal(a.state().calan, 'cag3');
  on = false; a.sync(); assert.equal(idle(), 0); on = true; a.sync(); assert.equal(a.state().calan, 'cag3'); s.power(false); a.sync(); s.pass(20); const slept = s.live.size; assert.ok(slept <= busy, 'uyuyan bağlamda tane kurulmaz'); s.power(true); assert.equal(a.state().calan, 'cag3'); assert.equal(s.live.size, slept, 'uyanınca ikinci kat kurulmaz');
  a.soften(true); assert.equal(a.state().kisik, true); a.soften(false);
  for (let i = 0; i < 60; i++) { a.play(`cag${i % 10 + 1}`); s.pass(0.5); } s.pass(12); assert.ok(s.live.size < busy * 4 + 30, `${s.live.size} düğüm`); a.stop(); assert.equal(idle(), 0); s.pass(5); assert.equal(s.live.size, 0); a.play('yok'); assert.equal(a.state().calan, '');
});
test('ortam savaşa, sahneye ve Ayarlar\'a bağlıdır; kendi anahtarı vardır ve ana sessizliğin içinden geçer', () => {
  const fight = read('fight.js'), director = read('director.js'), main = read('main.js'); assert.match(fight, /paused = true; ambience\.hold\(true\)/); assert.match(fight, /stopped = true; ambience\.stop\(\)/); assert.match(director, /ambience\.soften\(true\)/); assert.match(director, /ambience\.soften\(false\)/);
  assert.match(main, /feel\.on\('ses'\) && feel\.on\('ortam'\)/); assert.match(read('shell/side-screens.js'), /switcher\(txt\('sideScreens\.showSettings\.ambient'\)/); assert.match(read('shell/audio.js'), /host: \(\) => \(running\(\) && !muted \? \{ ctx, out: master \}/, 'sahnenin tam sessizliği ana kazançtadır: ortam da onun içindedir');
});
