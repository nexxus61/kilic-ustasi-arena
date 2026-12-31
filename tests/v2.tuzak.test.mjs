/* ============================================================================
 * tests/v2.tuzak.test.mjs — Tuzaklar: adil uyarı, iki tarafa da işleyen aynı kural, tohumlu yerleşim ve düğmelerin altında
 * kalmama. Çalıştır: node --test tests/*.test.mjs
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENA, HERO, HUNT, ROLES, TICK, TRAPS, TRIALS, VIEW_SHORT, axesAt } from '../v2/js/core/tuning.js';
import { touches } from '../v2/js/core/geometry.js';
import { LAY, areaOf, gapOf, layTraps, reachOf } from '../v2/js/core/ground.js';
import { createTraps, shun, stepTraps } from '../v2/js/core/traps.js';
import { ACT, ACTS, CURVES, OPEN, TRAP_ORDER, actPlan, isBoss, roomPlan, trapsAt } from '../v2/js/core/road.js';
import { createBattle, isOver, step, trialPlan } from '../v2/js/core/battle.js';
import { createEnemy } from '../v2/js/core/enemies.js';
import { hitEnemy, setState } from '../v2/js/core/combat.js';
import { createCamera } from '../v2/js/view/camera.js';
import { FOES, TIPS } from '../v2/js/lore.js';

const hands = () => { const taps = new Set(), hold = new Set(); return { x: 0, y: 0, taps, hold, move() { return { x: this.x, y: this.y }; }, held: a => hold.has(a), consume(a) { const had = taps.has(a); taps.delete(a); return had; } }; };
/* Boş arena, tek tuzak. Rakip kendiliğinden saldırmaz ve yürümez. */
function stage(kind, { x = 500, y = 500, a = 0, wait = 0, phase = 'dur', kit } = {}) {
  const w = createBattle({ seed: 7, ...(kit ? { kit } : {}) }), h = w.hero;
  w.phase = phase; w.axes = { ...axesAt(0), speed: 0 }; w.events.length = 0; Object.assign(h, { x: 420, y: 500, face: 0 });
  w.traps = createTraps([{ kind, x, y, area: areaOf(kind, { x, y, a }) }]); w.traps[0].wait = wait;
  const put = (role, ex, ey, more = {}) => { const e = createEnemy(w, role, ex, ey); setState(e, 'roam'); e.rest = e.hopRest = 99; Object.assign(e, { hp: 500, hpMax: 500, ...more }); w.enemies.push(e); return e; };
  const run = (sec, input, each) => { const seen = []; for (let n = 0; n < Math.round(sec / TICK); n++) { step(w, input); seen.push(...w.events.map(e => ({ ...e, at: n * TICK }))); w.events.length = 0; if (each?.()) break; } return seen; };
  return { w, h, tr: w.traps[0], put, run };
}
const KINDS = Object.keys(TRAPS), HOT = KINDS.filter(k => !TRAPS[k].slow);

test('her yakıcı tuzak önce uyarır: süre okunur, zorlukla kısalmaz ve uyarı bitmeden kimse yanmaz', () => {
  for (const kind of HOT) for (const pressure of [0, 1]) {
    assert.ok(TRAPS[kind].warn >= 0.8, kind);
    const { w, h, tr, run, put } = stage(kind, kind === 'ates' ? { x: 260 } : { x: 420 }); w.axes = { ...axesAt(pressure), speed: 0 }; const e = put('hamleci', 440, 500);
    const seen = run(3, hands()), warn = seen.find(s => s.type === 'tuzak_uyari'), fire = seen.find(s => s.type === 'tuzak'), hurt = seen.find(s => s.type === 'yara' || s.type === 'isabet');
    assert.ok(warn && fire && hurt, kind); assert.ok(Math.abs(fire.at - warn.at - TRAPS[kind].warn) < TICK * 2, `${kind} ${fire.at - warn.at}`); assert.ok(hurt.at >= fire.at, kind); assert.ok(h.hp < h.hpMax && e.hp < 500, `${kind} iki tarafı da vurur`); assert.ok(tr);
  }
});
test('uyarıyı görüp çıkan yanmaz: en geniş tuzaktan bile yürüyerek kaçılır', () => {
  for (const kind of HOT) { const s = TRAPS[kind], far = (s.half || s.blast || s.r) + HERO.r * HERO.hitbox, need = far / HERO.speed + HERO.speed / HERO.accel; assert.ok(need < s.warn - 0.2, `${kind}: ${need} sn`); }
});
test('uyarının alanı yakılan alandır: kenardaki yanmaz, içindeki yanar', () => {
  for (const kind of HOT) for (const [k, hit] of [[-0.3, true], [1.5, false]]) {
    const { h, tr, run } = stage(kind, kind === 'ates' ? { x: 420, y: 300, a: Math.PI / 2 } : { x: 420 }), s = tr.area, edge = (s.half || s.r) + HERO.r * k; h.x = 420 + edge;
    if (TRAPS[kind].plate) { tr.state = 'warn'; tr.t = 0; }
    run(TRAPS[kind].warn + TRAPS[kind].live, hands()); assert.equal(h.hp < h.hpMax, hit, `${kind} ${k}`);
  }
});
test('tuzaktan kusursuz kaçınma doğmaz ve kalkanlıyı kalkanı korumaz', () => {
  const { w, h, tr, run, put } = stage('diken', { x: 420 }), i = hands(), e = put('kalkanli', 470, 500, { face: Math.PI }); i.x = 1;
  tr.state = 'warn'; tr.t = TRAPS.diken.warn - 0.05; i.taps.add('atil'); const seen = run(0.3, i); assert.ok(!seen.some(s => s.type === 'kusursuz')); assert.equal(w.tally.perfect, 0); assert.equal(h.hp, h.hpMax, 'ATIL yine de korur');
  assert.ok(e.hp <= 500 - TRAPS.diken.foe + 1e-6 && !seen.some(s => s.type === 'blok'), 'kalkan yerden geleni tutmaz');
});
test('plaka basılana kadar bekler; kahraman da rakip de tetikler, ATIL üstünden geçer', () => {
  const a = stage('yildirim', { x: 600 }); assert.ok(!a.run(3, hands()).some(s => s.type === 'tuzak_uyari')); a.put('hamleci', 600, 500); assert.ok(a.run(0.1, hands()).some(s => s.type === 'tuzak_uyari'), 'rakip bastı');
  const b = stage('yildirim', { x: 500 }), i = hands(); i.x = 1; i.taps.add('atil'); assert.ok(!b.run(HERO.dash.time - 0.02, i).some(s => s.type === 'tuzak_uyari')); const c = stage('yildirim', { x: 500 }), j = hands(); j.x = 1; assert.ok(c.run(0.4, j).some(s => s.type === 'tuzak_uyari'), 'yürüyen basar');
});
test('buz vurmaz, ağırlaştırır: kahramanın yürüyüşünü, rakibin her hareketini; ATIL etkilenmez', () => {
  const go = (kind, tap) => { const { h, run, put, w } = stage(kind, { x: 420 }), i = hands(), x = h.x; i.x = 1; if (tap) i.taps.add('atil'); run(tap ? HERO.dash.time : 0.3, i); assert.equal(h.hp, h.hpMax); assert.ok(put && w); return h.x - x; };
  assert.ok(go('buz', false) < go('yildirim', false) * 0.75); assert.ok(Math.abs(go('buz', true) - go('yildirim', true)) < 1);
  const time = x => { const { put, run } = stage('buz', { x }), e = put('hamleci', 600, 500); setState(e, 'windup'); e.blow = 1; let t = 0; run(4, hands(), () => { t += TICK; return e.state === 'strike'; }); return t; };
  assert.ok(Math.abs(time(600) - time(60) / TRAPS.buz.slow) < 0.05, 'uyarısı da uzar');
});
test('tuzak silahtır: üçüncü savuruşla veya DÖN ile itilen rakip yanar, dengesi kırılır; ölen altınını bırakır', () => {
  const { w, run, put } = stage('ates', { x: 575, y: 300, a: Math.PI / 2, wait: 0.05 }), i = hands(), e = put('hamleci', 510, 500); w.traps[0].t = 0;
  run(0.9, hands()); assert.equal(e.hp, 500); i.taps.add('don'); run(1.2, i); assert.ok(e.x > 540, `${e.x}`); assert.ok(w.tally.trapped >= 1); assert.ok(500 - e.hp > HERO.spin.dmg);
  const b = stage('diken', { x: 600 }), f = b.put('hamleci', 600, 500, { hp: 5, hpMax: 40, gold: 6 }); const seen = b.run(2, hands()); assert.equal(f.state, 'dead'); assert.equal(b.w.loot, 6); assert.equal(b.w.tally.kills, 1); assert.ok(seen.some(s => s.type === 'olum' && s.kind === 'tuzak'));
  const c = stage('diken', { x: 600 }), g = c.put('hamleci', 600, 500); assert.ok(c.run(2, hands()).some(s => s.type === 'sersem')); assert.ok(g.hp > 0);
});
test('peşinden koşan rakip tuzağa çekilir: plakanın üstünden geçen kahraman yanmaz, takipçisi çarpılır', () => {
  let caught = 0; for (let seed = 1; seed <= 12; seed++) {
    const { w, h, put, run } = stage('yildirim', { x: 420, y: 520, phase: 'dur' }); w.axes = axesAt(0.2); h.x = 420; h.y = 590; for (const dx of [-26, 26]) put('kalkanli', 420 + dx, 622 + seed * 2, { rest: 99 });
    const i = hands(); i.y = -1; run(2.6, i, () => { if (h.y < 280) i.y = 0; }); assert.equal(h.hp, h.hpMax, `tohum ${seed}`); caught += w.tally.trapped > 0;
  }
  assert.ok(caught >= 8, `${caught} / 12`);
});
test('yürüyen rakip uyaran tuzaktan geç de olsa çekilir; saldıran, sersem ve uykudaki tuzak karışmaz', () => {
  const { w, tr, put } = stage('diken', { x: 600 }), e = put('hamleci', 630, 500); assert.equal(shun(w, e), null); tr.state = 'warn'; tr.t = 0.05; assert.equal(shun(w, e), null, 'henüz fark etmedi'); tr.t = 0.6; assert.ok(shun(w, e).x > 0.9); e.x = 900; assert.equal(shun(w, e), null);
  const l = stage('ates', { x: 300, y: 300 }); l.tr.state = 'live'; const f = l.put('hamleci', 420, 315); assert.ok(shun(l.w, f).y > 0.9); f.y = 285; assert.ok(shun(l.w, f).y < -0.9);
});
test('kusursuz kaçınma tuzağı da yavaşlatır, av baskısı bekleyişi kısaltır ama uyarıyı kısaltmaz', () => {
  const time = (from, to, set) => { const { w, tr } = stage('diken', { x: 700, wait: 2 }); set?.(w); let t = 0, a = 0; for (let n = 0; n < 900; n++) { stepTraps(w, TICK); t += TICK; if (!a && tr.state === from) a = t; if (tr.state === to) return t - a; } return 99; };
  assert.ok(Math.abs(time('idle', 'warn') / time('idle', 'warn', w => { w.hunt = 1; }) - HUNT.trap) < 0.1); assert.ok(Math.abs(time('warn', 'live') - time('warn', 'live', w => { w.hunt = 1; })) < 1e-9);
});

test('oda başında ve biterken tuzak uykudadır; yeni odada kahramanın ayağının altında hemen yanmaz', () => {
  const w = createBattle({ plan: actPlan(4), seed: 3 }); assert.ok(w.traps.length); for (let n = 0; n < 40; n++) { step(w); assert.ok(w.phase === 'intro'); assert.ok(w.traps.every(t => t.state === 'idle')); }
  for (const c of HOT) assert.ok(TRAPS[c].first + TRAPS[c].warn > 2.2, c);
  w.phase = 'clear'; w.phaseT = 0; for (const t of w.traps) t.state = 'live'; step(w); assert.ok(w.traps.filter(t => !TRAPS[t.kind].slow).every(t => t.state === 'idle'));
});

/* ==================== YERLEŞİM ==================== */
const everyRoom = () => [...Array.from({ length: OPEN }, (_, i) => [`bölüm ${i + 1}`, roomPlan(i + 1).traps]), ...Object.keys(TRIALS).flatMap(t => trialPlan(t, 'orta').rooms.map((r, i) => [`${t} ${i + 1}`, r.traps]))];
test('yol: tuzaklar 5. bölümde başlar, ilk dört perde birer yenisini öğretir, sayıları perdeyle artar ve tavanı aşmaz', () => {
  for (let n = 1; n < 5; n++) assert.deepEqual(trapsAt(n), []); assert.deepEqual(trapsAt(5), ['diken']);
  for (let act = 1; act <= ACTS; act++) for (let i = 1; i <= ACT; i++) { const n = (act - 1) * ACT + i, list = trapsAt(n); if (n < 5 || isBoss(n) && act < 3) continue; assert.ok(list.length >= 1 && list.length <= (n >= CURVES.trap.late ? 5 : 4), `${n}`); assert.equal(list[0], TRAP_ORDER[(act - 1) % 4]); for (const k of list) assert.ok(TRAP_ORDER.indexOf(k) < act, `${n}: ${k} erken`); if (isBoss(n)) assert.ok(list.length <= 2); }
  const mean = act => Array.from({ length: 9 }, (_, i) => trapsAt((act - 1) * ACT + i + 1).length).reduce((a, b) => a + b) / 9; assert.ok(mean(2) < mean(5) && mean(5) < mean(9) && mean(60) === 4 && mean(61) === 5, 'İkinci Kitap\'ın duvarından sonra beşinci tuzak'); assert.ok(new Set(Array.from({ length: OPEN }, (_, i) => trapsAt(i + 1)).flat()).size === 4);
});
test('yerleşim: aynı bölüm aynı zemindir; hepsi arenada, başlangıçtan uzak, aralarından geçilir ve ilki duvar dibindedir', () => {
  assert.deepEqual(roomPlan(63).traps, roomPlan(63).traps); assert.notDeepEqual(roomPlan(63).traps, roomPlan(64).traps);
  for (const [at, traps] of everyRoom()) {
    traps.forEach((t, i) => {
      const s = t.area, pts = s.kind === 'lane' ? [[s.x, s.y], [s.x2, s.y2]] : [[s.x - s.r, s.y - s.r], [s.x + s.r, s.y + s.r]]; for (const [x, y] of pts) assert.ok(x >= -1 && y >= -1 && x <= ARENA.w + 1 && y <= ARENA.h + 1, `${at} ${t.kind}`);
      assert.ok(reachOf(s, ARENA.w / 2, ARENA.h * 0.62) >= LAY.home, at); for (const o of traps.slice(i + 1)) assert.ok(gapOf(s, o.area) >= LAY.gap - 1, `${at}: ${t.kind} ile ${o.kind} bitişik`);
    });
    if (traps.length) { const s = traps[0].area; let run = 0; for (let k = 0; k < 400; k++) { const p = k / 400 * 2 * (ARENA.w + ARENA.h - 160), W = ARENA.w - 80, H = ARENA.h - 80; const [x, y] = p < W ? [40 + p, 40] : p < W + H ? [ARENA.w - 40, 40 + p - W] : p < 2 * W + H ? [ARENA.w - 40 - (p - W - H), ARENA.h - 40] : [40, ARENA.h - 40 - (p - 2 * W - H)]; run += touches(s, x, y, 0); } assert.ok(run > 6, `${at}: kenarı kesmiyor`); }
  }
  for (const [at, list] of [['yol', Array.from({ length: OPEN }, (_, i) => [trapsAt(i + 1).length, roomPlan(i + 1).traps.length])]]) for (const [a, b] of list) assert.equal(a, b, at);
});
test('hiçbir tuzak düğmelerin altında yakalamaz: kahraman tuzağın dibindeyken tuzağın tamamı serbest alandadır', () => {
  /* fight-screen.js → insets(): dikeyde altta 212 px'e kadar, yatayda iki yanda pay. */
  const pad = 212, hud = 96, screens = [[320, 568], [360, 640], [375, 667], [390, 844], [412, 915], [768, 1024], [568, 320], [667, 375], [844, 390], [1024, 768]];
  for (const [w, h] of screens) {
    const tall = h > w, inset = { top: tall ? hud : 60, left: tall ? 0 : w * 0.17, right: tall ? 0 : Math.min(w * 0.26, pad + 8), bottom: tall ? Math.min(h * 0.3, pad) : 0 }, c = createCamera(VIEW_SHORT); c.resize(w, h, inset);
    for (const [at, traps] of everyRoom()) for (const { area: s } of traps) for (let k = 0; k < 8; k++) {
      /* Alanın kahramana en yakın noktası: tehlike oradan başlar. */
      const a = k / 8 * Math.PI * 2, mid = s.kind === 'lane' ? [(s.x + s.x2) / 2, (s.y + s.y2) / 2] : [s.x, s.y], out = (s.half || s.r) + 40, x = Math.max(18, Math.min(ARENA.w - 18, mid[0] + Math.cos(a) * out)), y = Math.max(18, Math.min(ARENA.h - 18, mid[1] + Math.sin(a) * out));
      c.follow(x, y, 0, 0, -1); const px = c.left() + mid[0] * c.scale, py = c.top() + mid[1] * c.scale;
      assert.ok(px >= inset.left - 1 && px <= w - inset.right + 1 && py >= inset.top - 1 && py <= h - inset.bottom + 1, `${w}×${h} ${at}: ${px | 0}, ${py | 0}`);
    }
  }
});
test('tuzaklı savaş: kalıcı stat vermez, aynı tohum aynı savaşı üretir, dünya hiç bozulmaz', () => {
  const play = seed => { const w = createBattle({ trial: 'tuzakli', level: 'orta', seed }), i = hands(); i.hold.add('vur'); const kit = JSON.stringify(w.hero.kit); let log = ''; for (let n = 0; n < 60 * 90 && !isOver(w); n++) { const t = w.enemies.find(e => e.state !== 'dead'); i.x = i.y = 0; if (t) { const d = Math.hypot(t.x - w.hero.x, t.y - w.hero.y); if (d > 70) { i.x = (t.x - w.hero.x) / d; i.y = (t.y - w.hero.y) / d; } } if (n % 200 === 0) i.taps.add('don'); step(w, i); w.events.length = 0; for (const e of [w.hero, ...w.enemies]) assert.ok(Number.isFinite(e.x + e.y + e.hp + e.haste) && e.x >= 0 && e.x <= ARENA.w && e.y >= 0 && e.y <= ARENA.h); if (n % 60 === 0) log += `${w.hero.x.toFixed(2)},${w.hero.hp.toFixed(2)},${w.enemies.length};`; } assert.equal(JSON.stringify(w.hero.kit), kit); return log + w.phase + w.tally.trapped; };
  assert.equal(play(5), play(5)); assert.notEqual(play(5), play(6)); let trapped = 0; for (let s = 1; s <= 10; s++) trapped += +/\d+$/.exec(play(s))[0]; assert.ok(trapped >= 5, `${trapped}`);
});
test('her tuzağın metni, ipucu ve tanıtım sahnesi vardır; sahnede kahraman yanmaz, rakip etkilenir', async () => {
  globalThis.window ??= { matchMedia: () => ({ matches: false }) };
  const { MEET, meeting } = await import('../v2/js/practice.js');
  for (const kind of KINDS) {
    assert.ok(FOES[kind]?.length > 20 && TIPS[kind]?.length > 20 && MEET[kind] && TRAPS[kind].ad, kind); const m = meeting(kind), hp = m.w.hero.hp, seen = []; let slow = false;
    while (!m.done()) { m.tick(); seen.push(...m.w.events); m.w.events.length = 0; slow ||= m.w.enemies.some(e => e.haste < 1); }
    assert.equal(m.w.hero.hp, hp, `${kind}: gösterimde darbe yenmez`); if (TRAPS[kind].slow) assert.ok(slow); else assert.ok(seen.some(e => e.type === 'isabet' && e.kind === 'tuzak'), kind); assert.ok(seen.some(e => e.type === 'isabet' && e.kind !== 'tuzak') , `${kind}: kahraman karşılık verir`);
  }
  assert.ok(hitEnemy && layTraps && ROLES.hamleci);
});
