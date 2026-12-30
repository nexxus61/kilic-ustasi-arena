/* ============================================================================
 * atlas-scenes.js — Motor Odası'nın canlı sahneleri: kendi dövüşen kahraman, ağır çekim, eksen yarışı ve olay tahtası.
 * Hepsi savaşın gerçek motorunu ve çizimini koşturur; kayda dokunmaz.
 * ==========================================================================*/
import { ARENA, HERO, TICK } from './core/tuning.js';
import { touches } from './core/geometry.js';
import { createBattle, isOver, step } from './core/battle.js';
import { createEnemy } from './core/enemies.js';
import { setState } from './core/combat.js';
import { actOf, roomPlan } from './core/road.js';
import { race } from './atlas/difficulty.js';
import { eventOf } from './atlas/systems.js';
import { freezeOf } from './view/reactions.js';
import { calm, runScene } from './practice.js';

const HOME = Object.freeze({ x: ARENA.w / 2, y: ARENA.h / 2 });

/* Kendi dövüşen kahraman: en yakına yürür, vurur, kilitlenen uyarıdan atılır, sarılınca döner. */
function createActor() {
  let act = '', x = 0, y = 0, hold = false;
  return {
    input: { move: () => ({ x, y }), held: k => k === 'vur' && hold, consume(k) { if (k !== act) return false; act = ''; return true; } },
    think(w) {
      const h = w.hero; act = ''; hold = false; x = y = 0;
      let near = null, dist = 1e9, close = 0, threat = null;
      for (const e of w.enemies) {
        if (e.state === 'dead' || e.state === 'spawn') continue;
        const d = Math.hypot(e.x - h.x, e.y - h.y); if (d < dist) { dist = d; near = e; } if (d < HERO.spin.reach) close++;
        if (e.state === 'windup' && e.shape && touches(e.shape, h.x, h.y, h.r + 6)) threat = e;
      }
      if (threat) { // yandan çıkar; kilitlendiyse atılır
        const a = Math.atan2(h.y - threat.y, h.x - threat.x) + Math.PI / 2 * (threat.id % 2 ? 1 : -1); x = Math.cos(a); y = Math.sin(a);
        if (threat.locked && threat.time - threat.t < 0.13) act = 'atil';
      } else if (near) {
        const reach = near.r + 58; if (dist > reach) { x = (near.x - h.x) / dist; y = (near.y - h.y) / dist; }
        hold = dist < reach + 46; if (close >= 3) act = 'don';
      }
    }
  };
}

/* Dövüşen sahne. make(): dünya • key(): değişince baştan kurulur • hand: elle oynanıyorsa girdi • speed(): 1 gerçek hız, 0 durmuş
 * onStep(w, olaylar): her adımdan sonra • onNew(w): dünya yeniden kuruldu. Dönen nesnenin once() işlevi tam bir adım yürütür. */
export function runBout(canvas, quality, { make, key = () => '', hand = null, speed = () => 1, view = 420, inset, immortal = true, onStep = () => {}, onNew = () => {} }) {
  const actor = createActor(), time = { k: 1, rate: 1 }; let w = null, seen, debt = 0, over = 0, single = 0;
  function begin(scene) { w = make(); debt = over = 0; scene?.snap(); onNew(w); }
  function tick(scene) {
    if (!hand) actor.think(w);
    step(w, hand || actor.input); if (immortal) w.hero.hp = w.hero.hpMax;
    for (const e of w.events) scene.react(e);
    onStep(w, w.events); w.events.length = 0;
  }
  const stop = runScene(canvas, quality, { view, time, inset: inset && (() => inset) }, (dt, scene) => {
    const now = key(), s = speed(); if (!w || now !== seen) { seen = now; begin(scene); }
    if (single) { single--; tick(scene); time.k = 1; time.rate = 1; return w; }
    time.rate = s; if (!s) { time.k = 1; return w; }
    debt += dt * s; while (debt >= TICK) { debt -= TICK; tick(scene); }
    time.k = debt / TICK;
    if (isOver(w) && (over += dt * s) > 0.9) begin(scene);
    return w;
  });
  return { stop, once() { single++; }, world: () => w };
}
/* Yolun bir odası, tek başına. Kahraman düşmez: sahne zorluğu gösterir, sonucu değil. */
export const roomOf = (n, kit, seed = 9) => createBattle({ plan: { act: actOf(n), rooms: [roomPlan(n)], heal: 0 }, kit, seed });
/* Düğme denemesinin avlusu: iki rakip yerinde durur, saldırmaz. Takılı ulti yoksa Yargı denenir; dolumunu atlas-room.js tazeler. */
export function yard(kit) {
  const w = createBattle({ kit: { ...kit, ulti: kit.ulti || { id: 'yargi', power: 1 } }, seed: 5 }); w.phase = 'resim'; w.events.length = 0; w.axes = { ...w.axes, speed: 0 };
  Object.assign(w.hero, { x: HOME.x - 60, y: HOME.y, px: HOME.x - 60, py: HOME.y, face: 0 });
  for (const [dx, dy] of [[24, -20], [52, 62]]) { const e = createEnemy(w, 'hamleci', HOME.x + dx, HOME.y + dy); Object.assign(e, { hp: 4000, hpMax: 4000, poise: 4000, poiseMax: 4000, face: Math.PI }); setState(e, 'roam', 99); w.enemies.push(e); }
  return w;
}

/* ==================== YARIŞ ==================== */
/* İki tuval, aynı oda; yalnızca pick().axis değişir. onCount([solda, sağda], biten süre) */
export function runRace(left, right, quality, pick, onCount) {
  const still = calm(), counts = [0, 0];
  const lane = (canvas, hard) => {
    let run = null, seen = '', debt = 0, rest = 0;
    return runScene(canvas, quality, { view: 460, focus: HOME }, (dt, scene) => {
      const { axis, n } = pick(), now = `${axis.k}${n}`;
      if (now !== seen || (run.done() && (rest += dt) > 1.6 && !still)) { seen = now; run = race(axis, n, hard); debt = rest = 0; scene.snap(); }
      debt += dt; while (debt >= TICK) { debt -= TICK; if (!run.done()) { run.tick(); for (const e of run.w.events) scene.react(e); run.w.events.length = 0; } }
      counts[hard ? 1 : 0] = axis.say(run.run); onCount(counts);
      return run.w;
    });
  };
  const stops = [lane(left, false), lane(right, true)];
  return () => stops.forEach(s => s());
}

/* ==================== OLAY TAHTASI ==================== */
const BOSS_ONLY = new Set(['cakil', 'halka', 'yarik', 'ofke', 'cagri']); // bu olayları yalnızca boss çıkarır
/* Duran bir an: kahraman ve karşısında bir rakip. play(olay): olayın efekti, donması ve sarsıntısı savaştaki gibi oynar. */
export function runBoard(canvas, quality) {
  let w = null, freeze = 0; const queue = [], time = { k: 1, rate: 1 };
  function set(boss) {
    w = createBattle({ seed: 3 }); w.phase = 'resim'; w.events.length = 0;
    Object.assign(w.hero, { x: HOME.x - 52, y: HOME.y, px: HOME.x - 52, py: HOME.y, face: 0 });
    const e = createEnemy(w, boss ? 'bekci' : 'hamleci', HOME.x + 52, HOME.y); e.face = Math.PI; setState(e, 'roam', 99); w.enemies.push(e);
  }
  set(false);
  const stop = runScene(canvas, quality, { view: 300, focus: HOME, shaky: !calm(), time }, (dt, scene) => {
    while (queue.length) { const e = queue.shift(), at = e.sen ? w.hero : w.enemies[0], x = eventOf(e, at.x, at.y); set(!!x.boss || BOSS_ONLY.has(e.tip)); scene.react(x); freeze = freezeOf(x); }
    if (freeze > 0) { freeze -= dt * 1000; time.rate = 0; } else time.rate = 1;
    return w;
  });
  return { stop, play(e) { queue.push(e); } };
}
