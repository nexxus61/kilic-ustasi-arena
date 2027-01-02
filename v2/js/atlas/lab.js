/* ============================================================================
 * lab.js — Motor Odası'nın deney masası: savaşın gerçek motorunu boş bir arenada koşturur ve ölçer.
 * Hesap makineleri kendi sonucunu buradaki ölçümle karşılaştırır; ekranda yazan sayı oyundakinden ayrılamaz.
 * ==========================================================================*/
import { ARENA, HERO, ROLES, TICK, axesAt } from '../core/tuning.js';
import { createBattle, step } from '../core/battle.js';
import { createEnemy, drum, stepEnemy } from '../core/enemies.js';
import { wearTrait } from '../core/traits.js';
import { pickTarget } from '../core/hero.js';
import { hitEnemy, hitFriend, kill, setState, strikeHero } from '../core/combat.js';
import { kitOf } from '../core/forge.js';
import { ACT, OPEN, actPlan, growthAt, pressureAt } from '../core/road.js';
import { areaOf } from '../core/ground.js';
import { createTraps } from '../core/traps.js';
import { duelPlan, winDuel } from '../core/duel.js';
import { dressed } from '../core/costumes.js';
import { TASKS, collectDaily, joinDaily, rollDaily } from '../core/daily.js';
import { buyPiece } from '../core/showcase.js';
import { gearOf } from '../core/gear.js';
import { imbue } from '../core/runes.js';
import { EMBERS, EMBER_PARTS, emberBlocked, forgeEmber, shardsLeft } from '../core/embers.js';
import { freshSave } from '../core/save.js';
import { crossGate } from '../core/story.js';

const FAR = 1e6, EVEN = Object.freeze({ hp: 1, dmg: 1, poise: 1 });
const HERE = Object.freeze({ x: ARENA.w / 2, y: ARENA.h / 2 });

/* Dalgası ve sırası gelmeyen dünya: yalnızca konan rakip durur, yürümez. */
export function bench({ kit = kitOf(), pressure = 0, growth = EVEN, at = HERE } = {}) {
  const w = createBattle({ kit, seed: 7 });
  w.phase = 'deney'; w.axes = { ...axesAt(pressure), speed: 0 }; w.growth = growth; w.events.length = 0;
  Object.assign(w.hero, { x: at.x, y: at.y, px: at.x, py: at.y, face: 0 });
  return w;
}
/* Kahramandan dx, dy uzağa bir rakip koyar. Verilmeyen can ve denge bitmez. */
export function dummy(w, role, dx, dy = 0, { state = 'roam', hp = FAR, poise = FAR, face = Math.atan2(-dy, -dx) } = {}) {
  const e = createEnemy(w, role, w.hero.x + dx, w.hero.y + dy);
  Object.assign(e, { hp, hpMax: hp, poise, poiseMax: poise, face });
  if (e.move?.sonra) e.move = { ...e.move, sonra: null }; // ölçülen rakip bağlı hamlesini yapmaz
  setState(e, state, 99); e.hopRest = 99; w.enemies.push(e); // hopRest: okçu ölçülürken sıçramaz
  return e;
}
/* Tek hamlelik el: hold basılı tutulan, tap bir kez basılan hamle. */
const hand = ({ hold = '', tap = '', x = 0, y = 0 } = {}) => { let left = tap; return { move: () => ({ x, y }), held: k => k === hold, consume(k) { if (k !== left) return false; left = ''; return true; } }; };
/* done(w) doğru olana kadar yürütür; olaylar biriktirilir. Dönen: geçen adım. */
function run(w, input, done, most = 1200) {
  for (let n = 1; n <= most; n++) { step(w, input); if (done(w, n)) return n; w.events.length = 0; }
  return most;
}
const seen = (w, ...types) => w.events.find(e => types.includes(e.type));

/* ==================== KAHRAMAN ==================== */
/* Bir savuruşun götürdüğü can ve denge. state: 'roam' ayakta • 'recover' ıskalayıp açık kaldı • 'stagger' sersem • 'kalkan' kalkanı önde */
export function measureHit(kit, { index = 0, state = 'roam', crit = false, tip = false } = {}) {
  const w = bench({ kit: { ...kit, crit: crit ? 1 : 0 } }), h = w.hero, guard = state === 'kalkan';
  const e = dummy(w, guard ? 'kalkanli' : 'hamleci', tip ? Math.max(165, kit.swing[index].reach + 8) : 64, 0, { state: guard ? 'roam' : state });
  h.step = index - 1; h.chain = index ? 1 : 0;
  run(w, hand({ tap: 'vur' }), () => seen(w, 'isabet', 'blok'));
  return { dmg: FAR - e.hp, poise: FAR - e.poise };
}
/* Bu sürede kaç savuruş başlar. */
export function measureSwings(hold, seconds) {
  const w = bench(); let n = 0;
  for (let t = 0; t < seconds; t += TICK) { step(w, hand({ hold: hold ? 'vur' : '' })); if (seen(w, 'savurus')) n++; w.events.length = 0; }
  return n;
}
/* Kritik yiyen rakibin saniyede kanaması. */
export function measureBleed(kit) {
  const w = bench({ kit: { ...kit, crit: 1, has: { ...kit.has, testere: true } } }), e = dummy(w, 'hamleci', 64);
  run(w, hand({ tap: 'vur' }), () => e.bleed > 0);
  return e.bleedBy;
}
/* Üç savuruşluk zincirin süresi (sn). */
export function measureChain(kit, rhythm = 0) {
  const w = bench({ kit }), starts = []; let t = 0;
  while (starts.length < 4 && t < 900) { if (rhythm) { w.hero.rhythm = rhythm; w.hero.rhythmT = 9; } step(w, hand({ hold: 'vur' })); t++; if (seen(w, 'savurus')) starts.push(t); w.events.length = 0; }
  return (starts[3] - starts[0]) * TICK;
}
/* Rakip kaçıncı savuruşta sersemler. round: kaçıncı sersemleme (her birinde denge büyür) */
export function measureStagger(kit, role, poise, round = 1) {
  const w = bench({ kit }), e = dummy(w, role, 60, 0, { poise }); let swings = 0, left = round;
  e.broken = true; // kalkan önden vurmayı ölçüye katmasın
  for (let n = 0; n < 4000 && left; n++) {
    step(w, hand({ hold: 'vur' })); e.x = w.hero.x + ROLES[role].r + 40; e.y = w.hero.y; e.kx = e.ky = 0;
    if (seen(w, 'isabet')) swings++;
    if (seen(w, 'sersem')) { left--; if (left) { swings = 0; setState(e, 'roam'); } }
    w.events.length = 0;
  }
  return swings;
}
/* ATIL: gidilen yol, yolun adım adım payı ve yeniden dolma süresi (düğmenin kapalı kaldığı süre). */
export function measureDash(kit) {
  const w = bench({ kit, at: { x: 120, y: ARENA.h / 2 } }), h = w.hero, x = h.x, path = [0], input = hand({ tap: 'atil', x: 1 });
  let t = 0, dist = 0;
  do { step(w, input); t++; if (h.act === 'dash' || !dist) path.push(h.x - x); if (h.act !== 'dash' && !dist) dist = h.x - x; } while (h.dashRest > 0 && t < 900);
  return { dist, path, ready: t * TICK };
}
/* DÖN: n rakibi kestikten sonra kalan bekleme ve yetiştiği uzaklık. */
export function measureSpin(kit, foes = 0) {
  const w = bench({ kit }), h = w.hero;
  for (let i = 0; i < foes; i++) dummy(w, 'hamleci', Math.cos(i * 2.4) * 70, Math.sin(i * 2.4) * 70);
  let reach = 0; const input = hand({ tap: 'don' });
  const n = run(w, input, () => { reach = Math.max(reach, seen(w, 'don')?.reach || 0); return reach && h.act === 'free'; });
  return { reach, ready: h.spinRest + n * TICK };
}
/* Durağan hâlden tam hıza (sn) ve savururken yürüme hızı. */
export function measureWalk() {
  const w = bench(), h = w.hero, n = run(w, hand({ x: 1 }), () => h.vx >= HERO.speed * 0.999);
  return n * TICK;
}
/* foes: [{ d, a }] kahramana uzaklık (gövdesinden) ve baktığın yönden açı. Dönen: seçilenin sırası. */
export function measureTarget(foes, steer) {
  const w = bench(), list = foes.map(f => dummy(w, 'hamleci', Math.cos(f.a) * (f.d + ROLES.hamleci.r), Math.sin(f.a) * (f.d + ROLES.hamleci.r)));
  return list.indexOf(pickTarget(w, steer ? 1 : 0, 0));
}
/* Darbe, ATIL'a bastıktan ms sonra geldi. Dönen: 'perfect' | 'hit' | '' (dokunulmazdın). */
export function measureDodge(kit, ms) {
  const w = bench({ kit }), h = w.hero, input = hand({ tap: 'atil', x: 1 }), wide = () => ({ kind: 'disc', x: h.x, y: h.y, r: 400 });
  step(w, input); h.since = ms / 1000; h.safe = Math.max(0, kit.dash.safe - ms / 1000);
  const result = strikeHero(w, wide(), { x: h.x + 50, y: h.y, role: 'hamleci' }, 10);
  return { result, slow: w.slow, ready: h.dashRest === 0 };
}
/* Bir oda bitince dönen can. */
export function measureHeal(kit, life) {
  const w = createBattle({ kit, life, plan: actPlan(1) }), h = w.hero, before = h.hp;
  for (let n = 0; n < 900 && w.room === 0; n++) { for (const e of w.enemies) e.hp = Math.min(e.hp, 0.001), e.bleed = 1, e.bleedBy = 1; step(w); h.hp = Math.max(h.hp, w.room ? 0 : before); w.events.length = 0; }
  return h.hp - before;
}

/* ==================== RÜN, TILSIM, ULTİ, TUZAK ==================== */
/* İlk savuruş a izini bırakır, ikincisi b'yi değdirir. Dönen: tepkimenin adı, rakibe ettiği ve sonraki adımda zamanının hızı */
export function measureReaction(kit, a, b) {
  const w = bench({ kit: { ...kit, crit: 0, runes: [a, b, b] } }), e = dummy(w, 'hamleci', 64), input = hand({ hold: 'vur' }); let id = '', mark = '', dmg = 0, poise = 0, swings = 0;
  for (let n = 0; n < 200 && !id && swings < 3; n++) {
    e.x = w.hero.x + 64; e.y = w.hero.y; e.kx = e.ky = 0; const was = e.poise; step(w, input); mark ||= e.sign;
    for (const x of w.events) { if (x.type === 'savurus') swings++; if (x.type === 'tepkime') id = x.id; if (x.type === 'isabet' && x.kind === 'tepkime') { dmg += x.dmg; poise = was - e.poise; } }
    w.events.length = 0;
  }
  step(w); return { id, mark, dmg, poise, haste: e.haste };
}
/* Oda içinde dönen can: düşen rakipler (Kan Taşı), kusursuz kaçınmalar (Ak Tüy), Sığınak. Yolu savaştakinin aynısıdır. */
export function measureMend(kit, { kills = 0, perfects = 0, shelter = false }) {
  const w = bench({ kit: { ...kit, charms: ['kan', 'tuy'], ulti: { id: 'siginak', power: 1 } } }), h = w.hero; h.hp = 1; step(w);
  for (let i = 0; i < kills; i++) { kill(w, dummy(w, 'hamleci', 400), 'vur'); step(w); }
  for (let i = 0; i < perfects; i++) { h.since = 0; strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, { x: h.x + 50, y: h.y, role: 'hamleci' }, 1); step(w); }
  if (shelter) { dummy(w, 'hamleci', 400); h.ult = 1; step(w, hand({ tap: 'ulti' })); run(w, hand(), () => h.act === 'free'); run(w, hand(), () => !w.fields.length); }
  return w.healed;
}
/* Biriken kalkan: oda başı (Kale Muskası), DÖN'ün kestikleri (Demir Çark), Sığınak. */
export function measureGuard(kit, { ward = false, cut = 0, shelter = false }) {
  const w = bench({ kit: { ...kit, charms: [ward ? 'muska' : '', 'cark'], ulti: { id: 'siginak', power: 1 } } }), h = w.hero; step(w);
  if (cut) { for (let i = 0; i < cut; i++) dummy(w, 'hamleci', Math.cos(i * 1.05) * 72, Math.sin(i * 1.05) * 72); run(w, hand({ tap: 'don' }), () => h.act === 'free'); run(w, hand(), (_, n) => n > 4); }
  if (shelter) { dummy(w, 'hamleci', 300); h.ult = 1; step(w, hand({ tap: 'ulti' })); run(w, hand(), () => h.act === 'free'); }
  return h.shield;
}
/* Yerinde tutulan rakibe bir ultinin ettiği, okunan hazırlığı ve basıştan sonra kalan dolum. Kritiğin beklenen payı darbenin içindedir (ulti.js → edgeOf). */
export function measureUlti(kit, id, power = 1) {
  const w = bench({ kit: { ...kit, ulti: { id, power } } }), h = w.hero, e = dummy(w, 'hamleci', 70); let windup = 0;
  h.ult = 1; step(w, hand({ tap: 'ulti' })); const left = h.ult;
  run(w, hand(), (_, n) => { e.x = h.x + 70; e.y = h.y; e.kx = e.ky = 0; if (seen(w, 'ulti')) windup ||= n * TICK; return h.act === 'free'; });
  return { dmg: FAR - e.hp, poise: FAR - e.poise, windup, left, shield: h.shield };
}
/* Yasak Ocak: o bölüme gelmiş, altını ve Kırık'ı bol bir oyuncu özünü bitirene kadar en ucuz kademeyi kırar. */
export function measureEmber(bolum) {
  const s = Object.assign(freshSave(), { enBolum: bolum, altin: 1e9, kirik: 1e6 }), start = shardsLeft(s); let kademe = 0; crossGate(s);
  for (;;) { const p = EMBER_PARTS.filter(x => !emberBlocked(s, x)).sort((a, b) => s.kirilim.kademe[a] - s.kirilim.kademe[b])[0]; if (!p || !forgeEmber(s, p)) return { oz: start, kalan: shardsLeft(s), kademe }; kademe++; }
}
/* Kırılımın takıma kattığı: üçüncü savuruşun bir rakipten götürdüğü toplam can. tier 0: kırılımsız */
export function measureFracture(kit, tier) {
  const w = bench({ kit: { ...kit, crit: 0, runes: ['', '', ''], charms: ['', ''], embers: tier ? { [EMBERS.namlu[1].id]: tier } : {} } }), e = dummy(w, 'hamleci', 64, 0, { poise: FAR }); let dmg = 0;
  Object.assign(w.hero, { step: 1, chain: 1 }); run(w, hand({ tap: 'vur' }), () => { for (const n of w.events) if (n.type === 'isabet' && n.foe === e) dmg += n.dmg; return false; }, 40);
  return dmg;
}

/* Kostümün tek rakibe tek darbesi: her kostüm kendi beklediği hamleyle tetiklenir. */
export function measureGuise(kit, id, power = 1) {
  const w = bench({ kit: dressed({ ...kit, crit: 0, runes: ['', '', ''], charms: ['', ''] }, { id, power }) }), h = w.hero, e = dummy(w, 'hamleci', 64, 0, { poise: id === 'dag' ? 1 : FAR }), hurt = id === 'dag' ? dummy(w, 'hamleci', 64, 100) : e; let dmg = 0; // sarsıntı yandakinden ölçülür: sersemleyen zaten fazla yer
  if (id === 'kizil') Object.assign(h, { step: 1, chain: 1 });
  if (id === 'gece') { h.since = 0; strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, e, 1); }
  if (id === 'simya') { imbue(w, e, 'kor'); imbue(w, e, 'ayaz'); }
  if (id === 'sur') { h.shield = 9; strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, e, 1); }
  run(w, hand({ tap: { kizil: 'vur', gece: 'vur', dag: 'vur', kaftan: 'don' }[id] || '' }), () => { dmg = w.events.find(n => n.type === 'isabet' && n.kind === 'kostum' && n.foe === hurt)?.dmg || 0; return dmg; }, 120);
  return dmg;
}
/* Kusursuz sayılan aralık (sn) */
export const measureWindow = (kit, id) => dressed(kit, { id, power: 1 }).dash.perfect;
/* Bu kadar iş ultinin ne kadarını doldurur. */
export function measureCharge({ vur = 0, don = 0, kusursuz = 0, olum = 0 }) {
  const w = bench({ kit: { ...kitOf(), ulti: { id: 'yargi', power: 1 } } }), h = w.hero, e = dummy(w, 'hamleci', 300); step(w);
  for (const [kind, n] of [['vur', vur], ['don', don]]) for (let i = 0; i < n; i++) { hitEnemy(w, e, { dmg: 0, poise: 0, push: 0, x: h.x, y: h.y, kind }); step(w); }
  for (let i = 0; i < kusursuz; i++) { h.since = 0; h.slips = 0; strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 60 }, e, 1); step(w); }
  for (let i = 0; i < olum; i++) { kill(w, dummy(w, 'hamleci', 400), 'vur'); step(w); }
  return h.ult;
}
/* Tuzağın ortasında durana ilk değişi. who: 'sen' veya rakip • n: bölüm. Dönen: giden can ve uyarının süresi */
export function measureTrap(kind, who, n) {
  const w = bench({ pressure: pressureAt(n), growth: growthAt(n) }), h = w.hero, spot = { x: h.x, y: h.y - 300, a: 0 }, area = areaOf(kind, spot), mid = { x: area.kind === 'lane' ? (area.x + area.x2) / 2 : spot.x, y: spot.y };
  const e = who === 'sen' ? null : dummy(w, who, mid.x - h.x, mid.y - h.y, { state: 'recover' }), life = h.hp; if (!e) Object.assign(h, mid);
  w.traps = createTraps([{ kind, ...spot, area }]); let from = 0, warn = 0;
  run(w, hand(), (_, t) => { if (seen(w, 'tuzak_uyari')) from = t; if (seen(w, 'tuzak')) warn = (t - from) * TICK; return e ? e.hp < FAR : h.hp < life; });
  return { dmg: e ? FAR - e.hp : life - h.hp, warn };
}

/* ==================== AYNA ==================== */
/* Gerçek bir düello, Ayna ayağa kalkana kadar yürütülür. */
function facing(kit, i) { const w = createBattle({ kit, plan: duelPlan(i, kit), seed: 3 }); run(w, hand(), () => w.enemies[0]?.mind && w.enemies[0].state === 'roam'); w.events.length = 0; return w; }
export const measureMirror = (kit, i) => { const { hpMax, poiseMax } = facing(kit, i).enemies[0]; return { hp: hpMax, poise: poiseMax }; };
/* Uzaktaki rakibin sana yürüyüşü. awake: Öfkeli yaralı, Kindar'ın yoldaşı düşmüş • drum: yanında davulcu var */
export function measureStride(role, { trait = '', awake = false, drum: loud = false, n = 1 }) {
  const w = bench({ pressure: pressureAt(n), at: { x: 90, y: ARENA.h / 2 } }), e = dummy(w, role, 690); w.axes.speed = axesAt(pressureAt(n)).speed; wearTrait(e, trait); e.rest = 99;
  if (awake) { if (trait === 'ofkeli') e.mad = true; if (trait === 'kindar') e.grudge = 9; }
  if (loud && role !== 'davulcu') dummy(w, 'davulcu', 640, 190);
  run(w, hand(), (_, k) => { drum(w, TICK); return k > 50; }, 60); return Math.hypot(e.vx, e.vy);
}
/* Siperli rakibe art arda iki savuruş: işleyen hasarları */
export function measureWard() { const w = bench(), e = dummy(w, 'hamleci', 60), cut = () => { const was = e.hp; hitEnemy(w, e, { dmg: HERO.swing[0].dmg, poise: 0, push: 0, x: w.hero.x, y: w.hero.y, kind: 'vur' }); return was - e.hp; }; wearTrait(e, 'siperli'); return { once: cut(), sonra: cut() }; }
/* Hamleye başladığın andan Ayna'nın belleğinde belirdiği ana kadar (sn). what: 'don' | 'ulti' */
export function measureSight(i, what) {
  const w = facing({ ...kitOf(), ulti: { id: 'yargi', power: 1 } }, i), h = w.hero, { mind } = w.enemies[0], act = what === 'don' ? 'spin' : 'ulti'; let from = 0, seenAt = 0; h.ult = 1;
  run(w, hand({ tap: what }), (_, n) => { h.safe = 9; if (h.act === act) from ||= n; if (mind.log[mind.eye].act === act) seenAt = n; return seenAt; });
  return (seenAt - from) * TICK;
}
/* Dibindeki Gerçek Ayna'ya dönünce kalan atılış hakkı. */
export function measureEvade() {
  const w = facing(kitOf(), 5), e = w.enemies[0], once = e.mind.charges; Object.assign(e, { x: w.hero.x + 90, y: w.hero.y });
  run(w, hand({ tap: 'don' }), () => e.state === 'hop', 60); return { once, sonra: e.mind.charges };
}
/* İlk gün k kademeyi yenen, sonra her gün yeniden yenen kesedeki Kırık. */
export function measureShards(k, days, late = false) {
  const s = Object.assign(freshSave(), { enBolum: OPEN }); if (late) crossGate(s); for (let d = 0; d <= days; d++) for (let i = 0; i < k; i++) winDuel(s, i, 1 + d);
  return s.kirik;
}

/* ==================== GÜNLÜK GÖREVLER ==================== */
/* Perde n'deyken bir günde k görev bitirip toplayanın kazandığı altın */
export function measureDaily(act, k) {
  const s = Object.assign(freshSave(), { enBolum: (act - 1) * ACT }); rollDaily(s, 20000); s.gunluk.gorev.forEach((id, i) => { if (i < k) s.gunluk.sayac[i] = TASKS[id].hedef; });
  return collectDaily(s).gold;
}
/* Bu kadar DÖN isabeti görevin sayacını kaç yapar */
export function measureTask(n) {
  const s = freshSave(), w = bench(), e = dummy(w, 'hamleci', 64); s.gunluk.gorev = ['oda', 'kusursuz', 'don']; joinDaily(w, s);
  for (let i = 0; i < n; i++) { hitEnemy(w, e, { dmg: 0, poise: 0, push: 0, x: w.hero.x, y: w.hero.y, kind: 'don' }); step(w, hand()); } return s.gunluk.sayac[2];
}

/* ==================== VİTRİN ==================== */
/* Bu görünüşle atılan bitirici vuruşun hasarı: görünüş savaşa karışsaydı burada görünürdü. */
export const measureStyle = (kit, style) => measureHit({ ...kit, style }, { index: 2 }).dmg;
/* Parçayı alan kesenin eksileni; ikinci alışta bir şey gitmez. */
export function measurePiece(kind, id) { const s = Object.assign(freshSave(), { altin: 5000 }); buyPiece(s, kind, id); buyPiece(s, kind, id); return 5000 - s.altin; }
/* Vitrin'den kuşanılan izin savaşa giden adı */
export function measurePerk(id) { const s = freshSave(); s.vitrin.secili.iz = id; return measureHit(gearOf(s), { index: 0 }).dmg; }
export const measureTrace = id => { const s = freshSave(); s.vitrin.secili.iz = id; return bench({ kit: gearOf(s) }).hero.kit.style.iz; };

/* ==================== RAKİP ==================== */
/* Bir saldırının kalkanından ve canından götürdüğü. */
export function measureWound(kit, { dmg, pressure, growth, shield = 0 }) {
  const w = bench({ kit, pressure, growth }), h = w.hero; h.shield = shield;
  strikeHero(w, { kind: 'disc', x: h.x, y: h.y, r: 10 }, { x: h.x + 40, y: h.y, role: 'hamleci' }, dmg);
  return { life: h.hpMax - h.hp, shield: shield - h.shield };
}
/* Bir saldırının evreleri (sn): izleme, kilit, vuruş, açık kalma. */
export function measureAttack(role, move, pressure) {
  const w = bench({ pressure }), h = w.hero, e = dummy(w, role, 150), out = { track: 0, lock: 0, strike: 0, recover: 0 };
  e.move = move; setState(e, 'windup'); e.blow = ++w.blows;
  for (let n = 0; n < 900 && e.state !== 'roam'; n++) { h.safe = 9; const now = e.state === 'windup' ? (e.locked ? 'lock' : 'track') : e.state; stepEnemy(w, e, TICK); if (out[now] !== undefined) out[now] += TICK; }
  return out;
}
/* Yukarı koşan kahramana kurulan nişanın, durduğu yere göre açısı. */
export function measureLead(role, dist, pressure, lead) {
  const w = bench({ pressure }), h = w.hero, e = dummy(w, role, dist);
  h.vy = -HERO.speed; e.lead = lead; setState(e, 'windup'); stepEnemy(w, e, TICK);
  return Math.abs(Math.atan2(Math.sin(e.shape.a - Math.PI), Math.cos(e.shape.a - Math.PI)));
}
/* İtilen rakibin aldığı yol. */
export function measurePush(role, push) {
  const w = bench({ at: { x: 60, y: ARENA.h / 2 } }), e = dummy(w, role, 90, 0, { state: 'recover' }), x = e.x;
  hitEnemy(w, e, { dmg: 0, poise: 0, push, x: w.hero.x, y: w.hero.y, kind: 'deney' });
  for (let n = 0; n < 150; n++) stepEnemy(w, e, TICK);
  return e.x - x;
}
export function measureFriend(role, dmg) {
  const w = bench(), e = dummy(w, role, 60, 0, { state: 'recover' }), other = dummy(w, 'hamleci', 200);
  hitFriend(w, e, other, dmg);
  return { dmg: FAR - e.hp, poise: FAR - e.poise };
}
/* Bossun canı bu paya inene dek kaç kez yardım çağırdığı ve öfkelenip öfkelenmediği. */
export function measureBoss(act, share, kit = kitOf()) {
  const w = createBattle({ plan: actPlan(act, 0, act * 10), kit, seed: 3 }), h = w.hero; let calls = 0, boss = null;
  for (let n = 0; n < 420; n++) {
    h.hp = h.hpMax; step(w);
    boss ||= w.enemies.find(e => e.cfg.boss);
    if (boss && boss.state !== 'spawn' && n > 150) boss.hp = Math.max(boss.hpMax * share, boss.hp - boss.hpMax / 120);
    calls += w.events.filter(e => e.type === 'cagri').length; w.events.length = 0;
  }
  return { calls, rage: boss.rage };
}
