/* ============================================================================
 * practice.js — Menüdeki canlı denemeler: Demirci'nin örsünde savrulan kılıç ve Ustalık kurallarının kısa gösterimi.
 * İkisi de savaşın kendi motorunu ve çizimini koşturur; ayrı bir önizleme çizimi yoktur.
 * ==========================================================================*/
import { HERO, ROLES, TICK, axesAt } from './core/tuning.js';
import { TAU } from './core/geometry.js';
import { createBattle, step } from './core/battle.js';
import { createEnemy } from './core/enemies.js';
import { setState } from './core/combat.js';
import { withRules } from './core/mastery.js';
import { drawHero, drawSlash } from './view/figures.js';
import { createScene } from './view/scene.js';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ==================== ÖRS ==================== */
/* Kahraman kuşandığı kılıcı savurur. Hız, boy ve renk savaştakinin aynısıdır. */
const SWING = { move: () => ({ x: 0, y: 0 }), held: () => true, consume: () => false };
export function runAnvil(canvas, kit) {
  const g = canvas.getContext('2d'), still = calm();
  let raf = 0, last = 0, debt = 0, seen = '', w = null;
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const now = JSON.stringify(kit());
    if (now !== seen || !w) { seen = now; w = createBattle({ kit: kit() }); w.phase = 'resim'; w.hero.face = 0; }
    const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1), W = Math.round(cw * ratio), H = Math.round(ch * ratio), h = w.hero;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    debt = still ? 0 : Math.min(0.1, debt + (last ? (t - last) / 1000 : 0)); last = t;
    while (debt >= TICK) { debt -= TICK; const { x, y } = h; step(w, SWING); h.x = x; h.y = y; h.vx = h.vy = 0; h.face = h.aim = 0; w.events.length = 0; }
    const z = ch / 210 * ratio;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#231d29'; g.fillRect(0, 0, W, H);
    g.setTransform(z, 0, 0, z, W / 2 - 34 * z, H / 2);
    g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 2; for (const r of [HERO.swing[0].reach, HERO.swing[0].reach * 1.35]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    drawHero(g, h, 0, 0, true); drawSlash(g, h, 0, 0);
  }
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}

/* ==================== KURAL GÖSTERİMİ ==================== */
/* put: [rol, dx, dy, ek] kahramana göre • ek.vur: gösterim başında saldırıya başlar • play: [sn, hamle, x, y] • hold: VUR'un basılı olduğu aralık
 * Süreler takıma göre değişebilir: işlev verilirse kit ile çağrılır. */
const H = 'hamleci', K = 'kalkanli', O = 'okcu', B = 'bekci';
const circle = (n, d, role = H) => Array.from({ length: n }, (_, i) => [role, Math.cos(i / n * TAU + 0.35) * d, Math.sin(i / n * TAU + 0.35) * d]);
const HIT = ROLES[K].attack.track * axesAt(0).track + ROLES[K].attack.lock * axesAt(0).lock; // kalkanlının darbesinin indiği an
const chain = (kit, extra = 0) => 0.2 + kit.swing.reduce((t, s) => t + s.windup + s.active + s.recover, 0) - kit.swing[2].recover + extra; // üçüncü savuruşun bittiği an
const three = kit => [0.2, chain(kit)], guard = [[K, 92, 0, { vur: true }]];
export const DEMOS = Object.freeze({
  yay: { len: k => chain(k, 0.9), hold: three, put: [[H, 78, 0], [H, -34, -76], [H, -34, 76], [H, -82, 0]] },
  saplama: { len: k => chain(k, 0.9), hold: three, put: [[H, 84, 0], [H, 152, 0], [H, 190, 0]] },
  acik: { len: k => chain(k, 0.9), hold: three, put: [[H, 80, 0, { sersem: true }]] },
  ritim: { len: () => 3.6, hold: () => [0.2, 3.4], put: [[B, 96, 0]] },
  bicme: { len: () => 1.7, hold: () => [0.2, 0.9], put: [[H, 74, -8, { hp: 1 }], [H, 104, 62]] },
  belkir: { len: k => chain(k, 1.3), hold: three, put: [[B, 96, 0, { denge: k => k.swing[0].poise + k.swing[1].poise + k.swing[2].poise * 1.25 }]] },
  cift: { len: () => 1.7, play: [[0.4, 'atil', 1, 0], [0.7, 'atil', 0, -1]], put: [[H, 60, 74], [H, 250, 60]] },
  uzunadim: { len: () => 1.5, play: [[0.4, 'atil', 1, 0]], put: [[H, 90, 62], [H, 180, 62], [H, 270, 62]] },
  karsilik: { len: () => HIT + 1.6, play: [[HIT - 0.06, 'atil', 1, 0.12]], hold: () => [HIT + 0.05, HIT + 0.6], put: guard },
  golge: { len: () => 1.6, play: [[0.4, 'atil', 1, 0]], put: [[H, 56, 10], [H, 104, -10], [H, 152, 10]] },
  sogukkan: { len: () => HIT + 1.4, play: [[HIT - 0.2, 'atil', -0.2, 1]], put: guard },
  kalkanadim: { len: () => HIT + 1.4, play: [[HIT - 0.06, 'atil', -0.2, 1]], put: guard },
  cember: { len: () => 1.7, play: [[0.4, 'don']], put: circle(5, 163) },
  cabuk: { len: () => HIT + 1.3, play: [[HIT - 0.12, 'don']], put: guard },
  girdap: { len: () => 1.8, play: [[0.4, 'don']], put: circle(5, 200) },
  savurma: { len: () => 1.9, at: [420, 150], play: [[0.4, 'don']], put: [[H, 0, -78], [H, 70, 44], [H, 128, 80], [H, -84, 26]] },
  siper: { len: () => 2.5, play: [[1.02, 'don']], put: [[O, 205, -30, { vur: true }]] },
  yel: { len: () => 3, play: [[0.4, 'don'], [1.7, 'don']], put: circle(5, 92) }
});

/* Gösterimin dünyası: rakipler yerinde durur ve düşmez, yalnızca betikteki saldırıyı yapar. */
export function rehearse(id, kit, on) {
  const demo = DEMOS[id], ruled = withRules(kit, on ? [id] : []), w = createBattle({ kit: { ...ruled, crit: 0 }, seed: 5 }), h = w.hero, [x, y] = demo.at || [420, 500];
  w.phase = 'resim'; w.axes = { ...axesAt(0), speed: 0 }; w.events.length = 0;
  Object.assign(h, { x, y, px: x, py: y, face: 0 });
  for (const [role, dx, dy, more = {}] of demo.put) {
    const e = createEnemy(w, role, x + dx, y + dy);
    Object.assign(e, { hp: more.hp || 4000, hpMax: 4000, poise: more.denge?.(kit) || 4000, poiseMax: more.denge?.(kit) || 4000, face: Math.atan2(-dy, -dx) });
    setState(e, more.sersem ? 'stagger' : more.vur ? 'windup' : 'roam', 99); if (more.vur) e.blow = ++w.blows;
    w.enemies.push(e);
  }
  const len = demo.len(kit), hold = demo.hold?.(kit), hand = { x: 0, y: 0, act: '' };
  let t = 0, next = 0, until = 0;
  const input = { move: () => ({ x: hand.x, y: hand.y }), held: a => a === 'vur' && !!hold && t >= hold[0] && t < hold[1], consume(a) { if (a === 'vur' || a !== hand.act) return false; hand.act = ''; return true; } };
  return {
    w, len, done: () => t >= len,
    tick() {
      const cue = demo.play?.[next];
      if (cue && t >= cue[0]) { hand.act = cue[1]; hand.x = cue[2] || 0; hand.y = cue[3] || 0; next++; until = t + 0.12; }
      step(w, input); t += TICK;
      if (t >= until) hand.act = ''; // geç kalan basış saklanmaz: kural yoksa hamle gelmez
      if (!hand.act) hand.x = hand.y = 0;
    }
  };
}
/* Önce kuralsız, sonra kurallı oynatır ve döner. pick(): { id, kit } • onPass(kurallı mı) */
export function runDemo(canvas, quality, pick, onPass) {
  const scene = createScene(canvas, { calm: true, view: 400 }), once = calm();
  let raf = 0, last = 0, debt = 0, run = null, seen = '', on = false, size = '', rest = 0, stopped = false;
  function start(next) { on = next; const { id, kit } = pick(); run = rehearse(id, kit, on); rest = 0; debt = 0; scene.snap(); onPass(on); }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1), now = `${cw} ${ch} ${ratio} ${quality.profile().id}`;
    if (now !== size) { size = now; scene.resize(cw, ch, { top: 0, left: 0, right: 0, bottom: 0 }, ratio, quality.profile()); }
    const { id, kit } = pick(), key = id + JSON.stringify(kit);
    if (key !== seen) { seen = key; stopped = false; start(false); }
    if (run.done()) { if (!stopped && (rest += dt) > 0.35) { if (once && on) stopped = true; else start(!on); } } else {
      debt += dt; while (debt >= TICK && !run.done()) { debt -= TICK; run.tick(); for (const e of run.w.events) scene.react(e); run.w.events.length = 0; }
    }
    scene.draw(run.w, 1, dt);
  }
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
