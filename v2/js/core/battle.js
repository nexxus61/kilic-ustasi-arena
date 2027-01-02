/* ============================================================================
 * battle.js — Bir koşunun tamamı: dünya durumu, oda ve dalga akışı, tek adım. Tarayıcı bilmez, saate bakmaz:
 * aynı tohum, aynı takım ve aynı girdi her zaman aynı savaşı üretir.
 * ==========================================================================*/
import { ARENA, HERO, LEVELS, ROLES, ROOM, SPAWN, TICK, TRIALS, axesAt } from './tuning.js';
import { TAU, clamp, createRandom } from './geometry.js';
import { createHero, stepHero } from './hero.js';
import { createEnemy, drum, giveTurns, separate, stalk, stepArrows, stepEnemy } from './enemies.js';
import { stepMirror } from './mirror.js';
import { loverOf, readyLover, stepLover } from './lover.js';
import { stepSeals } from './seals.js';
import { createTraps, stepTraps } from './traps.js';
import { clearHazards, createHazards, stepHazards } from './hazards.js';
import { layTraps } from './ground.js';
import { breathe, kill, tell } from './combat.js';
import { kitOf } from './forge.js';
import { hear } from './hooks.js';
import { wear } from './status.js';
import { stepFields } from './fields.js';
import { joinRunes } from './runes.js';
import { joinCharms } from './charms.js';
import { joinUlti } from './ulti.js';
import { joinCostume } from './costumes.js';
import { joinEmbers } from './embers.js';
import { joinPassive } from './instinct.js';
import { joinAwake } from './awaken.js';
import { joinVoid, stepVoid } from './void.js';
import { freshTrace, readTrace, traceStep } from './dna.js';

/* Antrenman: takım ve altın yoktur, herkes aynı güçle oynar. */
export const pressureOf = (level, room, rooms) => LEVELS[level].base + ROOM.ramp * (rooms > 1 ? room / (rooms - 1) : 0);
export function trialPlan(trial, level) {
  const { rooms, traps = [] } = TRIALS[trial];
  return { act: 0, heal: ROOM.heal, rooms: rooms.map((waves, i) => ({ bolum: 0, waves, coins: null, pressure: pressureOf(level, i, rooms.length), growth: { hp: 1, dmg: 1, poise: 1 }, boss: false, traps: layTraps(traps[i] || [], 900 + i * 31), helpers: [] })) };
}

/* Dünya. Çizim yalnızca okur; değiştiren tek yer step()'tir.
 * plan: trialPlan() veya road.js → actPlan() • kit: forge.js → kitOf() • life: başlangıç canının payı
 * phase: 'intro' → 'fight' → 'clear' → … → 'won' | 'lost' */
export function createBattle({ trial = 'karma', level = 'orta', plan = null, kit = kitOf(), life = 1, seed = 1 } = {}) {
  plan ||= trialPlan(trial, level);
  const w = {
    trial, level, plan, act: plan.act, rooms: plan.rooms.map(r => r.waves), room: 0, wave: 0, phase: 'intro', phaseT: 0, time: 0, // time: dövüş süresi
    random: createRandom(seed), ids: 0, blows: 0, dice: 0, gap: 0, slow: 0, slowAt: -99, axes: null, growth: null, helped: 0, loot: 0, gold: 0, // loot: yerde duran altın; oda temizlenince gold'a geçer
    iz: null, healed: 0, fell: null, entry: life, run: 0, hunt: 0, landed: 0, // iz: Savaş DNA'sının bu odadaki ölçümü (dna.js) • healed: bu odada dönen can • fell: düşülen anın evresi (revive) • entry: odaya girilen can payı • run, hunt, landed: av (enemies.js → stalk)
    hero: null, enemies: [], arrows: [], traps: [], fields: [], seals: [], hazard: null, orbs: [], events: [], news: [], hooks: {}, memo: {}, // seals: yerdeki mühürler (seals.js) • hazard: çağın tehlikesi (hazards.js) • orbs: güç küreleri, yalnızca Sonsuz Çember (void.js) • events: ekran için • news, hooks, memo: kurallar için (hooks.js)
    tally: { kills: 0, hits: 0, lost: 0, by: {}, perfect: 0, dashes: 0, swings: 0, landed: 0, missed: 0, spins: 0, cut: 0, friendly: 0, crits: 0, healed: 0, trapped: 0, reactions: 0, ultis: 0, chains: 0, finished: 0, sparks: 0 } // trapped: tuzağın vurduğu rakip • chains, finished: başlanan ve son vuruşuna varan zincir • sparks: pasifin işlediği vuruş
  };
  w.hero = createHero(kit, life);
  joinPassive(w); joinRunes(w); joinCharms(w); joinUlti(w); joinCostume(w); joinEmbers(w); joinAwake(w); if (plan.sonsuz) joinVoid(w);
  enterRoom(w, 0);
  return w;
}
function enterRoom(w, room) {
  const plan = w.plan.rooms[room];
  w.room = room; w.wave = 0; w.phase = 'intro'; w.phaseT = 0; w.helped = 0; w.healed = 0; w.run = 0; w.hunt = 0; w.entry = w.hero.hp / w.hero.hpMax;
  w.axes = plan.axes || axesAt(plan.pressure); w.growth = plan.growth; w.traps = createTraps(plan.traps); w.fields = []; w.seals = []; w.hazard = createHazards(plan.hazards, plan.bolum * 7919 + 17 + room); w.iz = freshTrace(w.tally, w.time);
  tell(w, 'oda', w.hero.x, w.hero.y, { room, bolum: plan.bolum, boss: plan.boss });
}
/* Rakip kahramanın dibinde doğmaz ve önce yerde işaretlenir. */
function place(w, role, a, gold, trait) {
  const h = w.hero, far = SPAWN.away + w.random() * 60, m = SPAWN.margin;
  let x = clamp(h.x + Math.cos(a) * far, m, ARENA.w - m), y = clamp(h.y + Math.sin(a) * far, m, ARENA.h - m);
  if (Math.hypot(x - h.x, y - h.y) < SPAWN.away * 0.75) { x = clamp(h.x - Math.cos(a) * far, m, ARENA.w - m); y = clamp(h.y - Math.sin(a) * far, m, ARENA.h - m); } // duvar dibi: karşı yana
  const chief = ROLES[role].boss && w.plan.rooms[w.room].chief || undefined, lover = !!chief?.sevgili;
  const e = createEnemy(w, role, x, y, gold, lover ? loverOf(chief, h.kit.kahraman, w.plan.dna) : chief, trait); w.enemies.push(e); if (lover) readyLover(e);
  tell(w, 'dogus', x, y, { boss: !!e.cfg.boss });
}
function send(w, list, coins, marks) { const start = w.random() * TAU; list.forEach((role, i) => place(w, role, start + i / list.length * TAU + (w.random() - 0.5) * 0.5, coins?.[i] || 0, marks?.[i])); }
function sendWave(w) { const { coins, marks } = w.plan.rooms[w.room], i = w.wave++; send(w, w.rooms[w.room][i], coins?.[i], marks?.[i]); }

/* Boss: canı azaldıkça yardım çağırır; düşünce yardımcıları da düşer. */
function watchBoss(w) {
  const boss = w.enemies.find(e => e.cfg.boss), { helpers } = w.plan.rooms[w.room];
  if (!boss || boss.cfg.sevgili && boss.state !== 'dead') return; // Sevgili düelloda yardım çağırmaz
  if (boss.state === 'dead') { for (const e of w.enemies) if (e.state !== 'dead') kill(w, e, 'boss'); return; }
  const next = helpers[w.helped];
  if (next && boss.hp <= boss.hpMax * next.at) { w.helped++; send(w, next.list); tell(w, 'cagri', boss.x, boss.y); }
}
function direct(w) {
  w.phaseT += TICK;
  if (w.hero.hp <= 0) { if (w.phase !== 'lost') { w.fell = { phase: w.phase, phaseT: w.phaseT }; w.phase = 'lost'; w.phaseT = 0; } return; }
  if (w.phase === 'intro') { if (w.phaseT >= ROOM.intro) { w.phase = 'fight'; w.phaseT = 0; sendWave(w); } return; }
  if (w.phase === 'fight') {
    if (w.plan.rooms[w.room].boss) watchBoss(w);
    let left = 0;
    for (const e of w.enemies) if (e.state !== 'dead') left++;
    const more = w.wave < w.rooms[w.room].length;
    if (more && left <= ROOM.next && !(left === 1 && w.rooms[w.room][w.wave - 1].length === 1)) sendWave(w);
    else if (!more && !left) { w.phase = 'clear'; w.phaseT = 0; for (const a of w.arrows) a.gone = true; w.seals = []; const { loot } = w; w.gold += loot; w.loot = 0; tell(w, 'temiz', w.hero.x, w.hero.y, { room: w.room, bolum: w.plan.rooms[w.room].bolum, boss: w.plan.rooms[w.room].boss, gold: loot, iz: readTrace(w) }); }
  } else if (w.phase === 'clear' && w.phaseT >= ROOM.clear) {
    if (w.plan.more && w.room + 1 >= w.rooms.length) { const r = w.plan.more(w.room + 1); w.plan.rooms.push(r); w.rooms.push(r.waves); } // sonu olmayan yol: sıradaki oda ancak sırası gelince kurulur
    if (w.room + 1 >= w.rooms.length) { w.phase = 'won'; w.phaseT = 0; tell(w, 'zafer', w.hero.x, w.hero.y); return; }
    breathe(w, w.plan.rooms[w.room].dinlen ?? w.plan.heal); // Eşik Odası dinlendirir
    enterRoom(w, w.room + 1);
  }
}
/* İkinci Şans: düşen kahraman aynı odada, aynı anda kalkar. Rakiplerin canına, boss'un yüzüne ve dalgaya dokunulmaz; yalnızca süren tehlike kalkar.
 * share: dönen canın payı • safe: dokunulmaz geçen saniye. Dönen: kalktı mı */
export function revive(w, share, safe) {
  const h = w.hero; if (w.phase !== 'lost') return false;
  w.phase = w.fell.phase; w.phaseT = w.fell.phaseT; w.fell = null; w.slow = 0; clearHazards(w);
  Object.assign(h, { hp: h.hpMax * share, safe, act: 'free', t: 0, vx: 0, vy: 0, kx: 0, ky: 0, flash: 0, chain: 0, recoil: 0, dashRest: 0, spare: 1 });
  tell(w, 'kalkis', h.x, h.y); return true;
}
export const isOver = w => w.phase === 'won' || w.phase === 'lost';

/* Tek adım (1/60 sn). input: { move(), held(hamle), consume(hamle, ms) } — kabuğun girdisi, test betiği veya bot. */
const IDLE = Object.freeze({ move: () => ({ x: 0, y: 0 }), held: () => false, consume: () => false });
export function step(w, input = IDLE) {
  const h = w.hero;
  h.px = h.x; h.py = h.y;
  for (const e of w.enemies) { e.px = e.x; e.py = e.y; }
  for (const a of w.arrows) { a.px = a.x; a.py = a.y; }
  if (w.phase === 'fight') w.time += TICK;
  w.slow = Math.max(0, w.slow - TICK);
  const pace = TICK * (w.slow > 0 ? HERO.perfect.slow : 1);

  stepTraps(w, pace); stepHazards(w, pace); wear(w, TICK); stepFields(w, TICK);
  stepHero(w, h.hp > 0 ? input : IDLE, TICK);
  if (w.phase === 'fight') { stalk(w, TICK); drum(w, pace); giveTurns(w, pace); }
  for (const e of w.enemies) if (e.cfg.duel) stepMirror(w, e, pace * e.haste); else if (e.cfg.sevgili) stepLover(w, e, pace * e.haste); else stepEnemy(w, e, pace * e.haste);
  stepSeals(w, pace); if (w.plan.sonsuz) stepVoid(w, TICK);
  stepArrows(w, pace);
  separate(w);
  hear(w);
  if (w.phase === 'fight') traceStep(w);
  direct(w);
  w.enemies = w.enemies.filter(e => e.state !== 'dead' || e.t < e.time);
  w.arrows = w.arrows.filter(a => !a.gone);
}
