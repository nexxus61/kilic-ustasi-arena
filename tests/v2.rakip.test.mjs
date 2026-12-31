/* ============================================================================
 * tests/v2.rakip.test.mjs — 101'den sonrası: Mızraklı, Davulcu ve Akıncı, altı nitelik, tanıtım sırası ve kaçarak kazanamama.
 * Çalıştırma: node --test
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENA, EVOLVED, FAIR, HERO, HUNT, LINKED, ROLES, TICK, TRAPS, axesAt, movesOf } from '../v2/js/core/tuning.js';
import { createBattle, isOver, step } from '../v2/js/core/battle.js';
import { createEnemy, drum, startWindup } from '../v2/js/core/enemies.js';
import { hitEnemy, kill, stagger } from '../v2/js/core/combat.js';
import { ACT, ACTS, OPEN, PILOT, actPlan, actOf, helpersAt, isBoss, pressureAt, roomPlan } from '../v2/js/core/road.js';
import { MARKS, TRAITS, isTrait, paceOf } from '../v2/js/core/traits.js';
import { PARTS, capOf, freshForge, kitOf } from '../v2/js/core/forge.js';
import { freshSave, openSave } from '../v2/js/core/save.js';

const hands = () => { const h = { x: 0, y: 0, hold: new Set(), taps: new Set(), move: () => ({ x: h.x, y: h.y }), held: a => h.hold.has(a), consume: a => h.taps.delete(a) }; return h; };
function stage(phase = 'test') {
  const w = createBattle({ trial: 'hamleci', level: 'orta', seed: 5 }); w.phase = phase; w.wave = 9; w.hero.x = 400; w.hero.y = 500; w.hero.face = 0; w.axes = axesAt(0.5);
  const put = (role, x, y, trait = '') => { const e = createEnemy(w, role, x, y, 0, ROLES[role], trait); e.state = 'roam'; e.rest = e.hopRest = 99; w.enemies.push(e); return e; };
  const run = (sec, each) => { const all = [], i = hands(); for (let n = 0; n < Math.round(sec / TICK); n++) { w.events.length = 0; step(w, i); all.push(...w.events.map(e => ({ ...e }))); each?.(w); } return all; };
  return { w, h: w.hero, put, run };
}
const hit = (w, e, more = {}) => hitEnemy(w, e, { dmg: 10, poise: 0, push: 0, x: w.hero.x, y: w.hero.y, kind: 'vur', ...more });
const NEW = { mizrakci: 101, davulcu: 201, akinci: 301 }, all = Array.from({ length: OPEN }, (_, i) => i + 1);

/* ==================== KURGU ==================== */
test('üç yeni rakip kendi çağının ilk perdesinde, ilk üç odada tanıtılır; ilk çağda hiçbiri yoktur', () => {
  const first = {}; for (const n of all) for (const r of roomPlan(n).waves.flat()) first[r] ??= n;
  for (const [role, n] of Object.entries(NEW)) assert.ok(first[role] >= n && first[role] < n + 3, `${role}: ${first[role]}`);
  for (const n of all) for (const h of roomPlan(n).helpers) for (const r of h.list) assert.ok(first[r] < n, `bölüm ${n}: yardımcı ${r} önce odada görülür`);
  const met = new Set(); for (const n of all) { const fresh = [...new Set(roomPlan(n).waves.flat())].filter(r => !met.has(r)); assert.ok(fresh.length <= 1, `bölüm ${n}: ${fresh}`); fresh.forEach(r => met.add(r)); }
  for (const role of Object.keys(NEW)) { const late = all.filter(n => n > NEW[role] + 100 && !isBoss(n)), n = late.filter(x => roomPlan(x).waves.flat().includes(role)).length; assert.ok(n / late.length > 0.2, `${role}: ${n} / ${late.length}`); }
});
test('nitelikler tablosundaki bölümde açılır, boss odasında yoktur, bir odada en çok iki türdür ve aynı bölümde hep aynıdır', () => {
  const first = {}; for (const n of all) {
    const p = roomPlan(n), list = (p.marks || []).flat().filter(Boolean); assert.deepEqual(roomPlan(n).marks, p.marks);
    if (n <= PILOT || isBoss(n)) { assert.equal(p.marks, null); continue; }
    if (!p.marks) continue; assert.deepEqual(p.marks.map(v => v.length), p.waves.map(v => v.length)); assert.ok(list.length >= 1 && list.length <= p.waves.flat().length * 0.62, `bölüm ${n}: ${list.length}`);
    assert.ok(new Set(list).size <= (n >= MARKS.pair ? 2 : 1), `bölüm ${n}`); for (const id of list) { assert.ok(isTrait(id)); first[id] ??= n; }
  }
  for (const [id, t] of Object.entries(TRAITS)) assert.ok(first[id] >= t.from && actOf(first[id]) === actOf(t.from), `${id}: ${first[id]}`);
  for (let a = PILOT / ACT + 1; a <= ACTS; a++) { const n = actPlan(a).rooms.filter(r => r.marks).length; assert.ok(n === 6, `perde ${a}: ${n}`); }
});
test('işaretler doğan rakibe geçer; bilinmeyen nitelik düz rakip üretir', () => {
  const plan = actPlan(56), w = createBattle({ plan: { ...plan, rooms: plan.rooms.filter(r => r.marks) }, seed: 3 }), i = hands(); while (!w.enemies.length) step(w, i);
  assert.deepEqual(w.enemies.map(e => e.trait), w.plan.rooms[0].marks[0]); const s = stage(), e = s.put('hamleci', 600, 500, 'constructor'); assert.equal(e.trait, ''); assert.equal(e.hp, ROLES.hamleci.hp);
});
test('tanıtılan nitelik kayıtta kalır, uydurması silinir', () => {
  const s = freshSave(); s.tanidik = ['hamleci', 'mizrakci', 'cevik']; const o = openSave(JSON.parse(JSON.stringify(s))); assert.equal(o.durum, 'tamam'); assert.deepEqual(o.save.tanidik, ['hamleci', 'mizrakci', 'cevik']);
  s.tanidik.push('toString'); assert.deepEqual(openSave(JSON.parse(JSON.stringify(s))).save.tanidik, ['hamleci', 'mizrakci', 'cevik']);
});

/* ==================== YENİ RAKİPLER ==================== */
test('Mızraklı: çizgisini vurur, yana kayan yemez; dibine girene mızrağını çeviremez', () => {
  const strike = move => { const s = stage(), e = s.put('mizrakci', 560, 500); s.w.axes.speed = 0; startWindup(s.w, e); s.run(1.6, () => { if (move && e.locked && e.state === 'windup') s.h.y += HERO.speed * TICK; }); return s.w.tally.hits; }; assert.equal(strike(false), 1); assert.equal(strike(true), 0);
  const s = stage('fight'), e = s.put('mizrakci', 400 + ROLES.mizrakci.attack.min - 20, 500); e.rest = 0; s.w.axes.speed = 0; let far = 0; const seen = s.run(3, () => { e.x = 464; e.y = 500; e.rest = 0; far = Math.max(far, Math.hypot(e.x - s.h.x, e.y - s.h.y)); }); assert.ok(far < ROLES.mizrakci.attack.min); assert.ok(!seen.some(x => x.type === 'uyari'));
  e.x = 400 + 140; e.rest = 0; assert.ok(s.run(0.5, () => { e.rest = Math.min(e.rest, 0); }).some(x => x.type === 'uyari'));
});
test('Akıncı: yalnızca indiği dairenin içini vurur, inince açık kalır', () => {
  const s = stage(), e = s.put('akinci', 600, 500), a = ROLES.akinci.attack; s.w.axes.speed = 0; startWindup(s.w, e); s.run(1.4); assert.equal(s.w.tally.hits, 1); assert.equal(e.state, 'recover'); assert.ok(e.time >= 1);
  const t = stage(), f = t.put('akinci', 600, 500); startWindup(t.w, f); t.w.axes.speed = 0; f.lead = false; t.run(1.4, () => { if (f.locked && f.state === 'windup') t.h.y += HERO.speed * TICK; }); assert.equal(t.w.tally.hits, 0); assert.ok(a.lock * axesAt(1).lock * HERO.speed > a.r, 'daireden yürüyerek çıkılır');
});
test('Davulcu: menzilindekiler hızlanır ve daha sık saldırır; sersemleyince, düşünce ve uzakta etkisi biter', () => {
  const { w, put, run } = stage('fight'), d = put('davulcu', 640, 500), near = put('hamleci', 640, 640), far = put('hamleci', 60, 60); drum(w, TICK); assert.deepEqual([d.tempo, near.tempo, far.tempo], [1, ROLES.davulcu.beat.speed, 1]);
  const was = [near.rest, far.rest], stay = () => { near.x = d.x; near.y = d.y + 140; }; run(0.5, stay); assert.ok(was[0] - near.rest > (was[1] - far.rest) * 1.5); assert.ok(run(1.4, stay).some(e => e.type === 'davul'));
  stagger(w, d, 1); drum(w, TICK); assert.equal(near.tempo, 1); d.state = 'roam'; drum(w, TICK); assert.ok(near.tempo > 1); kill(w, d, 'vur'); drum(w, TICK); assert.equal(near.tempo, 1);
});
test('Davulcu: yoldaşı varken uzakta durur, yalnız kalınca üstüne yürüyüp saldırır; davulcuların odası tıkanmaz', () => {
  const s = stage(), d = s.put('davulcu', 620, 500), f = s.put('hamleci', 100, 100); d.rest = 0; f.r = 1; s.run(3, () => { f.x = f.y = 60; s.h.hp = s.h.hpMax; }); assert.ok(Math.hypot(d.x - 400, d.y - 500) > 170);
  const t = stage('fight'), a = t.put('davulcu', 640, 500), b = t.put('davulcu', 160, 500); a.rest = b.rest = 0.2; const seen = t.run(8, () => { t.h.hp = t.h.hpMax; }); assert.ok(seen.some(e => e.type === 'uyari') && t.w.tally.hits > 0);
});
test('yeni rakiplerin saldırısı da adildir: uyarı ekrandan uzakta başlamaz, kilit 0,24 sn\'nin altına inmez, darbe canın %30\'unu geçmez', () => {
  for (const role of Object.keys(NEW)) { const a = ROLES[role].attack; assert.ok(a.range <= FAIR, role); assert.ok(a.lock * axesAt(1).lock >= 0.24, role); assert.ok(a.recover >= 0.6, role); assert.ok(a.dmg * axesAt(1).dmg <= HERO.hp * 0.3, role); }
});

/* ==================== NİTELİKLER ==================== */
test('hiçbir nitelik uyarıyı kısaltmaz: hazırlık süresi hepsinde aynıdır', () => {
  const time = trait => { const s = stage(), e = s.put('hamleci', 560, 500, trait); e.mad = trait === 'ofkeli'; e.grudge = trait === 'kindar' ? 9 : 0; e.tempo = 1.2; startWindup(s.w, e); let n = 0; while (e.state === 'windup') { step(s.w, hands()); n++; } return n; }, plain = time('');
  for (const id of Object.keys(TRAITS)) assert.equal(time(id), plain, id);
});
test('Çevik cılızdır, Demir geç sersemler ve az itilir', () => {
  const { w, put, run } = stage(), h = put('hamleci', 600, 300), c = put('hamleci', 600, 400, 'cevik'), d = put('hamleci', 600, 500, 'demir'); assert.ok(c.hpMax < h.hpMax && d.poiseMax > h.poiseMax * 1.7 && d.hpMax === h.hpMax); assert.ok(paceOf(c) > 1 && paceOf(d) < 1);
  w.axes.speed = 0; const at = [h.x, d.x]; for (const e of [h, d]) hit(w, e, { push: 400, x: e.x - 50, y: e.y }); run(0.6); assert.ok((d.x - at[1]) < (h.x - at[0]) * 0.7);
});
test('Öfkeli: canı yarıya inince bir kez öfkelenir, dinlenmesi yarılanır', () => {
  const s = stage(), e = s.put('hamleci', 640, 500, 'ofkeli'); assert.equal(paceOf(e), 1); hit(s.w, e, { dmg: e.hpMax * 0.55 }); const seen = s.run(0.5); assert.equal(seen.filter(x => x.type === 'kizdi').length, 1); assert.ok(e.mad && paceOf(e) > 1);
});
test('Siperli: ilk darbe işlemez, ikincisi işler', () => {
  const { w, put } = stage(), e = put('hamleci', 460, 500, 'siperli'); assert.equal(hit(w, e, { poise: 99 }), 'block'); assert.equal(e.hp, e.hpMax); assert.equal(e.state, 'roam'); hit(w, e); assert.equal(e.hp, e.hpMax - 10);
});
test('İki Vuruşlu: saldırısını bir kez yineler, sonra tam açık kalır', () => {
  const strikes = trait => { const s = stage('fight'), e = s.put('kalkanli', 480, 500, trait), open = []; e.rest = 0; s.w.axes.speed = 0; let last = ''; s.run(3.2, () => { s.h.safe = 9; if (e.state !== last) { if (e.state === 'recover') open.push(+e.time.toFixed(2)); last = e.state; } }); return open; };
  const [plain, twice] = [strikes(''), strikes('ikili')], full = ROLES.kalkanli.attack.recover; assert.equal(plain[0], full); assert.ok(twice[0] < full * 0.5 && twice[1] === full, String(twice));
});
test('Kindar: yoldaşı düşünce sıraya girer ve bir süre hızlanır', () => {
  const { w, put, run } = stage(), e = put('hamleci', 640, 500, 'kindar'), f = put('hamleci', 200, 200); assert.equal(paceOf(e), 1); kill(w, f, 'vur'); assert.ok(e.rest <= 0 && paceOf(e) === TRAITS.kindar.speed); run(TRAITS.kindar.time + 0.1); assert.equal(paceOf(e), 1);
});
test('nitelik ve davul üst üste binse de yürüyüş tavanı aşılmaz; av yokken geri çekilen hiçbir rakip kahramandan hızlı değildir', () => {
  const { w, put } = stage(); for (const role of Object.keys(ROLES).filter(r => !ROLES[r].boss)) for (const id of ['', ...Object.keys(TRAITS)]) {
    const e = put(role, 600, 500, id); e.tempo = ROLES.davulcu.beat.speed; e.mad = id === 'ofkeli'; e.grudge = 1; assert.ok(paceOf(e) <= MARKS.most); assert.ok(ROLES[role].speed * axesAt(1).speed * paceOf(e) * 0.85 < HERO.speed, `${role} ${id}`);
  }
  assert.ok(HUNT.speed > 1 && w);
});

/* ==================== KAÇARAK VE TEK TUŞLA KAZANILMAZ ==================== */
const armed = act => { const f = freshForge(); for (const p in PARTS) f.seviye[p] = capOf((act - 1) * ACT); return kitOf(f); };
const corners = [[40, 40], [800, 40], [800, 960], [40, 960]];
test('kenarda durmadan koşan 1000 bölümün hiçbir yerinde yaşayamaz', () => {
  for (const act of [11, 21, 31, 46, 56, 71, 100]) {
    const w = createBattle({ plan: actPlan(act), kit: armed(act), seed: 40 + act }), i = hands(); let k = 0;
    for (let n = 0; n < 60 * 240 && !isOver(w); n++) { const h = w.hero; if (Math.hypot(corners[k][0] - h.x, corners[k][1] - h.y) < 24) k = (k + 1) % 4; const a = Math.atan2(corners[k][1] - h.y, corners[k][0] - h.x); i.x = Math.cos(a); i.y = Math.sin(a); step(w, i); w.events.length = 0; }
    assert.equal(w.phase, 'lost', `perde ${act}: ${w.time.toFixed(0)} sn`);
  }
});
/* En yakına yürüyüp VUR'u basılı tutan el. Dönen: canının %70'inden çoğuyla kazandığı oda sayısı ve bütün zaferleri. */
function masher(n, room, seeds = 12) {
  const act = actOf(n), plan = { act, cag: 1, heal: 0, rooms: [{ ...roomPlan(n), coins: null, boss: false, chief: null, helpers: [], ...room }] }; let easy = 0, won = 0;
  for (let seed = 1; seed <= seeds; seed++) { const w = createBattle({ plan, kit: armed(act), seed: seed * 77 }), i = hands(); i.hold.add('vur');
    for (let k = 0; k < 60 * 120 && !isOver(w); k++) { const h = w.hero; let t = null, b = 1e9; for (const e of w.enemies) if (e.state !== 'dead' && e.state !== 'spawn') { const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < b) { b = d; t = e; } } i.x = i.y = 0; if (t && b > 70) { i.x = (t.x - h.x) / b; i.y = (t.y - h.y) / b; } step(w, i); w.events.length = 0; }
    won += w.phase === 'won'; easy += w.phase === 'won' && w.hero.hp > w.hero.hpMax * 0.7; }
  return { easy, won };
}
test('yalnız okçular 1000 ölçeğinde de yürüyüp VUR\'a basana teslim olmaz: 12 odanın en çok üçü rahat geçilir', () => {
  for (const n of [195, 495, 595, 995]) { const { easy } = masher(n, { waves: [Array(3).fill('okcu'), Array(4).fill('okcu')], marks: [['', 'cevik', ''], ['cevik', '', '', 'kindar']], traps: [] }); assert.ok(easy <= 3, `bölüm ${n}: ${easy} / 12 rahat zafer`); }
});
test('karma oda: yürüyüp VUR\'a basmak yolun hiçbir çağında rahat zafer vermez, sonunda hiç yetmez', () => {
  for (const n of [195, 395, 595, 795, 995]) { const { easy, won } = masher(n, {}); assert.ok(easy <= 3, `bölüm ${n}: ${easy} / 12 rahat zafer`); if (n > 900) assert.ok(won <= 3, `bölüm ${n}: ${won} / 12 zafer`); }
});
test('yeni rakipler tuzağa da yakalanır, havadaki Akıncı yakalanmaz', () => {
  const on = state => { const s = stage('fight'), e = s.put('akinci', 600, 300); s.w.traps = [{ kind: 'diken', x: 600, y: 300, area: { kind: 'disc', x: 600, y: 300, r: TRAPS.diken.r }, state: 'live', t: 0, wait: 0, blast: 1, struck: {} }]; e.state = state; e.time = 9; if (state === 'strike') e.shape = { kind: 'disc', x: 600, y: 300, r: 78 }; const { hp } = e; step(s.w, hands()); return hp - e.hp; };
  assert.ok(on('roam') > 0); assert.equal(on('strike'), 0); assert.ok(ARENA.w > 0 && helpersAt(100).length);
});

/* ==================== İKİNCİ KİTAP ==================== */
const YEMINSIZ = Object.keys(ROLES).filter(r => ROLES[r].soy);
test('101–1000: rakip kadrosu yol boyunca büyür; her çağ yeni bir rakip, kurgu veya nitelik getirir', () => {
  const first = {}; for (const n of all) { const p = roomPlan(n); for (const r of p.waves.flat()) first[r] ??= n; for (const t of (p.marks || []).flat()) if (t) first[`n_${t}`] ??= n; }
  assert.equal(Object.keys(first).filter(k => !k.startsWith('n_')).length, Object.values(ROLES).filter(r => !r.duel).length, 'her rol yolda görünür');
  for (let c = 0; c < OPEN / 100; c++) assert.ok(Object.values(first).some(n => n > c * 100 && n <= c * 100 + 100), `çağ ${c + 1}: yeni bir şey yok`);
  for (const id of YEMINSIZ) { const n = first[id]; assert.ok(n >= ROLES[id].from && n < ROLES[id].from + 30, `${id}: ${n}`); assert.ok(n > first[ROLES[id].soy], `${id}: önce kendisi tanınır`); assert.equal(EVOLVED[ROLES[id].soy], id); }
  assert.equal(YEMINSIZ.length, 8); const late = all.filter(n => n > 900 && !isBoss(n)).flatMap(n => roomPlan(n).waves.flat()); assert.ok(late.filter(r => ROLES[r].soy).length > late.length * 0.5, 'son çağda çoğunluk Yeminsizdir');
});
test('Yeminsiz de adildir: her hamlesi uyarır, kilitte ve bağlı hamlede kaçacak süre kalır, darbesi sınırı aşmaz', () => {
  for (const id of [...YEMINSIZ, 'kancaci', 'havanci']) for (const [k, m] of Object.entries(movesOf(ROLES[id]))) {
    assert.ok(m.lock * axesAt(1).lock >= 0.24, `${id} ${k}: kilit`); if (m.from < LINKED || !m.from) assert.ok(m.range <= FAIR, `${id} ${k}: menzil`); assert.ok(m.dmg * axesAt(1).dmg <= HERO.hp * 0.32, `${id} ${k}: darbe`);
    if (m.sonra) assert.ok(movesOf(ROLES[id])[m.sonra], `${id} ${k}`); assert.ok(m.recover >= (m.sonra ? 0.15 : 0.6), `${id} ${k}: ${m.recover} sn açık`);
  }
  for (const id of YEMINSIZ) { const a = JSON.stringify(movesOf(ROLES[id])), b = JSON.stringify(movesOf(ROLES[ROLES[id].soy])); assert.notEqual(a, b, `${id}: deseni ayrı`); assert.ok(ROLES[id].speed * axesAt(1).speed <= HERO.speed * 1.02, id); }
});
test('Kancacı: zincir değerse kahramanı önüne çeker, yana kayan kurtulur', () => {
  const s = stage(), e = s.put('kancaci', 640, 500); s.w.axes.speed = 0; s.w.axes.predict = 0; startWindup(s.w, e); const seen = s.run(1.8); assert.equal(s.w.tally.hits, 1); assert.ok(seen.some(x => x.type === 'cekti')); assert.ok(Math.hypot(s.h.x - e.x, s.h.y - e.y) < 150, 'önüne geldi');
  const t = stage(), f = t.put('kancaci', 640, 500); t.w.axes.speed = 0; t.w.axes.predict = 0; startWindup(t.w, f); t.run(1.6, () => { if (f.locked && f.state === 'windup') t.h.y += HERO.speed * TICK; }); assert.equal(t.w.tally.hits, 0);
});
test('Havancı: gülle yalnızca çizilen daireye iner; oradan yürüyerek çıkılır', () => {
  const s = stage(), e = s.put('havanci', 640, 500); s.w.axes.speed = 0; startWindup(s.w, e); s.run(2.4); assert.equal(s.w.tally.hits, 1);
  const t = stage(), f = t.put('havanci', 640, 500); t.w.axes.speed = 0; t.w.axes.predict = 0; startWindup(t.w, f); t.run(2.4, () => { if (f.locked && f.state !== 'recover') t.h.y += HERO.speed * TICK; }); assert.equal(t.w.tally.hits, 0);
});
test('Mühürlü: düşünce yerine uyaran bir mühür bırakır; çıkan yanmaz, duran da yakınındaki rakip de yanar', () => {
  const drop = (walk = false) => { const s = stage(), e = s.put('hamleci', 440, 500, 'muhurlu'), f = s.put('hamleci', 480, 520); kill(s.w, e, 'vur'); assert.equal(s.w.seals.length, 1); const hp = f.hp; let early = 0; s.run(1.4, () => { if (walk) s.h.x -= HERO.speed * TICK; if (s.w.seals[0]?.state === 'warn') early += s.w.tally.hits; f.x = 480; f.y = 520; }); assert.equal(early, 0, 'uyarı yakmaz'); return [s.w.tally.hits, f.hp < hp]; };
  assert.deepEqual(drop(), [1, true]); assert.deepEqual(drop(true), [0, true]);
});
test('bağlı hamle zinciri sonsuza gitmez: İki Vuruşlu Yeminsiz de sonunda açık kalır', () => {
  for (const id of YEMINSIZ) { const s = stage('fight'), e = s.put(id, 560, 500, 'ikili'); e.rest = 0; let chain = 0, most = 0, last = ''; s.w.axes.speed = 0; s.run(20, () => { s.h.hp = s.h.hpMax; s.h.safe = 9; e.hp = e.hpMax; if (e.state !== last) { if (e.state === 'windup') chain++; if (e.state === 'roam') chain = 0; most = Math.max(most, chain); last = e.state; } }); assert.ok(most >= 1 && most <= 4, `${id}: ${most} hamle ardı ardına`); }
});
