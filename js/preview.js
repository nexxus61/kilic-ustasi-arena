/* ============================================================================
 * preview.js — Savaş dışındaki küçük canlı sahneler: kostüm vitrini ve kartları, rakip/boss ve
 * tuzak tanıtımları. Savaştaki çizim ve efekt fonksiyonlarını kullanır, oyun durumuna dokunmaz.
 * Her sahne { step(dt), draw(), release() } sunar; döngüyü ui.js'in idle kancası yürütür.
 * ==========================================================================*/
import { ARENA_W, ARENA_H, ENEMIES, TRAPS, SKINS, AI_TUNING, bossKit, dashTuning, lungeLength, slamRadius, slamWindup } from './data.js';
import { KITS, kitValue } from './costumes.js';
import { gfxProfile } from './quality.js';
import { TAU, INK, ink, disc, oval, part, stamp } from './draw-kit.js';
import { drawHero, drawSlash, GHOST } from './draw-hero.js';
import { drawEnemy, drawTelegraph, STRIKE } from './draw-enemy.js';
import { drawHazard, drawProjectile, shotLook } from './draw-hazard.js';
import { spawnHazards, stepHazard } from './hazards.js';
import { FxPool, burst, ring, impact, dashTrail, dashStart, procFx, gatherFx, echoFx, burnFx, makeBolt, drawBolt, P } from './fx.js';

const ease = u => u * u * (3 - 2 * u);
const approach = (v, to, k) => v + (to - v) * Math.min(1, k);
function expire(list, dt) { let n = 0; for (const x of list) if ((x.life -= dt) > 0) list[n++] = x; list.length = n; }

/* ==================== SAHNE ZEMİNİ ==================== */
/* Kutunun boyu her karede sorulmaz (sayfayı yeniden dizdirirdi); değişince gözlemci bildirir. */
const boxes = new WeakMap(); // tuval → { w, h }
const measure = canvas => boxes.set(canvas, { w: canvas.clientWidth, h: canvas.clientHeight });
const watcher = new ResizeObserver(entries => { for (const e of entries) measure(e.target); });
function boxOf(canvas) {
  if (!boxes.has(canvas)) { measure(canvas); watcher.observe(canvas); }
  return boxes.get(canvas);
}
/* Tuval yalnızca kutusu veya çözünürlüğü değişince yenilenir. `span`: sahnenin sığdırdığı genişlik × yükseklik (oyun birimi).
 * Vitrin kostümü tanıtır: aura ve iz süsleri her seviyede çizilir, yalnızca ışımalar, yoğunluk ve çözünürlük ayara uyar. */
function createView(canvas, spanW, spanH, lift, tone, fx = null) {
  const c = canvas.getContext('2d');
  let w = 0, h = 0, dpr = 0, k = 1, backdrop = null;
  const view = { t: 0, px: 0, py: 0, frozen: false, halo: true, light: true, trim: true, body: 2, edge: 1, span: [0, ARENA_W], res: s => Math.max(2, Math.min(8, Math.ceil(s * k * dpr))) };
  return {
    c, view,
    /* Görünmeyen sahnenin piksel belleği bırakılır; yeniden çizilince geri kurulur. */
    release() { canvas.width = canvas.height = w = h = 0; },
    begin(cx, cy) {
      const box = boxOf(canvas), gp = gfxProfile(), ratio = Math.min(window.devicePixelRatio || 1, gp.dpr);
      if (box.w !== w || box.h !== h || ratio !== dpr) {
        w = box.w; h = box.h; dpr = ratio;
        canvas.width = Math.max(1, Math.round(w * dpr)); canvas.height = Math.max(1, Math.round(h * dpr));
        k = Math.min(w / spanW, h / spanH); view.edge = 1 / k;
        backdrop = c.createRadialGradient(w / 2, h * 0.52, 8, w / 2, h * 0.55, Math.max(w, h) * 0.72);
        backdrop.addColorStop(0, tone[0]); backdrop.addColorStop(1, tone[1]);
      }
      if (!w || !h) return false;
      view.halo = view.light = gp.light; fx?.tune(fx.items.length, gp.pMult);
      view.span[0] = cx - w / 2 / k; view.span[1] = cx + w / 2 / k;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
      c.fillStyle = backdrop; c.fillRect(0, 0, w, h);
      c.translate(w / 2, h * lift); c.scale(k, k); c.translate(-cx, -cy);
      return true;
    }
  };
}
/* Taş zemin çizgileri; `slide` yürüyüş hissi için kayar. */
function drawFloor(c, cx, cy, slide = 0) {
  c.strokeStyle = 'rgba(0,0,0,0.26)'; c.lineWidth = 2; c.beginPath();
  const s = ((slide % 110) + 110) % 110;
  for (let x = -550 - s; x <= 660; x += 110) { c.moveTo(cx + x, cy - 420); c.lineTo(cx + x, cy + 420); }
  for (let y = -385; y <= 440; y += 110) { c.moveTo(cx - 680, cy + y); c.lineTo(cx + 680, cy + y); }
  c.stroke();
}

/* ==================== KOSTÜM SAHNESİ ==================== */
const DUMMY = part([-24, -46, 48, 68], c => {
  ink(c, 'M-3,4 L3,4 L3,17 L9,20 L-9,20 L-3,17 Z', '#6b4a2e'); ink(c, 'M-20,-8 L20,-8 L20,-3 L-20,-3 Z', '#7a5636');
  ink(c, 'M-11,-12 Q0,-17 11,-12 L12,6 Q0,12 -12,6 Z', '#c9a766'); ink(c, 'M-11,-4 Q0,1 11,-4 M-11,2 Q0,7 12,2', null, '#8a6a3a', 2);
  disc(c, 0, -24, 10, '#dcbc7c', INK); ink(c, 'M-10,-22 Q0,-17 10,-22', null, '#8a6a3a', 1.6); ink(c, 'M-5,-27 L-2,-24 M-2,-27 L-5,-24 M3,-27 L6,-24 M6,-27 L3,-24', null, INK, 1.7);
  disc(c, 0, -3, 5.4, '#c94f3c', INK, 1.3); disc(c, 0, -3, 2.2, '#f6e7c9');
});
const HERO_X = -52, FOE_X = 48, REST = 1.5;
/* Gösteri: üç vuruşluk kombo (üçüncüde özel yetenek), ardından atılma ve geri dönüş. */
const BEATS = [
  [0.15, s => s.swing(1, false)], [0.45, s => s.swing(-1, false)], [0.78, s => s.swing(1, true)],
  [1.95, s => s.dash(1)], [2.55, s => s.dash(-1)]
];
const SHOW_TIME = 3.2;

/* mini: karttaki küçük tuval; kukla ve atılma yok, ara sıra tek savuruş. */
export function heroScene(canvas, id, level, mini = false) {
  const sk = SKINS[id], kit = KITS[id];
  const fx = new FxPool(mini ? 40 : 200), stage = createView(canvas, mini ? 132 : 268, mini ? 96 : 158, mini ? 0.64 : 0.62, ['#3b2d3c', '#120c18'], fx);
  const { c, view } = stage;
  const hero = { x: mini ? 0 : HERO_X, y: 0, angle: 0, swing: 0, swinging: false, walk: 0, move: 0, id, lv: level, alpha: 1, t: 0 };
  const ghost = { ...hero }, slashes = [], bolts = [], shots = [], ghosts = [], later = [];
  let t = Math.random() * 5, clock = mini ? -Math.random() * 4 : -0.5, beat = 0, swingT = 0, swingDir = 1, dashT = 0, dashDir = 1, kick = 0, flash = 0, burn = 0, ember = 0, label = 0;
  const wait = (sec, run) => later.push({ life: sec, run });

  const scene = {
    get level() { return hero.lv; },
    setLevel(lv) { hero.lv = lv; },
    release: stage.release,
    /* "Efekti Önizle": gösteriyi hemen baştan başlatır. */
    play() { clock = 0; beat = 0; dashT = 0; hero.x = mini ? 0 : HERO_X; hero.angle = 0; later.length = 0; },
    swing(dir, finisher) {
      swingT = 0.2; swingDir = dir;
      const reach = finisher ? 92 : 80;
      slashes.push({ x: hero.x, y: hero.y, angle: 0, arc: finisher ? 2.15 : 1.55, reach: mini ? 52 : reach, dir, life: 0.26, maxLife: 0.26, id, lv: hero.lv, col: sk.fx, col2: sk.fx2 });
      if (mini) { impact(fx, id, hero.lv, 38, 0, 0, false, 0.5); return; }
      wait(0.06, () => {
        impact(fx, id, hero.lv, FOE_X - 8, -4, 0, finisher); kick = finisher ? 13 : 7; flash = 0.1;
        if (id === 5) burn = 2.2;
        if (id === 9) wait(kit.delay, () => { echoFx(fx, id, FOE_X, -4, 0.6); flash = 0.08; kick = 5; });
        if (finisher) proc();
      });
    },
    dash(dir) { dashT = 0.2; dashDir = dir; hero.angle = dir > 0 ? 0 : Math.PI; dashStart(fx, id, hero.lv, hero.x, 0, hero.angle); },
    step(dt) {
      t += dt; clock += dt; view.t = hero.t = t;
      if (mini) { if (clock > 4.2) { clock = -Math.random() * 2; scene.swing(1, false); } }
      else {
        while (beat < BEATS.length && clock >= BEATS[beat][0]) BEATS[beat++][1](scene);
        if (clock > SHOW_TIME + REST) { clock = 0; beat = 0; }
      }
      if (swingT > 0) { swingT -= dt; hero.swinging = true; hero.swing = swingDir * (-0.95 + (1 - Math.max(0, swingT) / 0.2) * 1.9); } else hero.swinging = false;
      if (dashT > 0) {
        dashT -= dt; hero.x += dashDir * 150 / 0.2 * dt; hero.move = 1;
        dashTrail(fx, id, hero.lv, hero.x, 0, hero.angle, 0.6); ghosts.push({ x: hero.x, life: 0.3 });
        if (id === 6 && dashDir > 0 && Math.abs(hero.x - FOE_X) < 24 && flash <= 0) { impact(fx, 6, hero.lv, FOE_X, -4, 0, false); flash = 0.12; kick = 10; }
        if (dashT <= 0) { hero.x = dashDir > 0 ? HERO_X + 150 : HERO_X; if (dashDir < 0) hero.angle = 0; }
      } else hero.move = approach(hero.move, 0, dt * 10);
      hero.walk += hero.move * dt * 13;
      kick = approach(kick, 0, dt * 14); flash -= dt; label -= dt;
      if (burn > 0) { burn -= dt; ember -= dt; if (ember <= 0) { ember = 0.07; burnFx(fx, FOE_X, -8, 14); } }
      for (const s of shots) { const u = 1 - s.life / s.max; s.px = s.x; s.py = s.y; s.x = HERO_X + (FOE_X - HERO_X) * u; s.y = Math.sin(u * Math.PI) * s.arc - 4; s.vx = s.x - s.px; s.vy = s.y - s.py; if (s.life <= dt) { impact(fx, 3, hero.lv, FOE_X - 6, -4, 0, false, 0.8); kick = 6; } }
      for (const l of later) if ((l.life -= dt) <= 0) l.run();
      for (let i = later.length - 1; i >= 0; i--) if (later[i].life <= 0) later.splice(i, 1);
      expire(slashes, dt); expire(bolts, dt); expire(shots, dt); expire(ghosts, dt);
      fx.update(dt);
    },
    draw() {
      if (!stage.begin(0, 0)) return;
      const res = view.res(1.22);
      if (!mini) {
        drawFloor(c, 0, 0);
        const lean = kick * 0.012;
        oval(c, FOE_X, 22, 20, 7, 'rgba(0,0,0,0.4)');
        c.save(); c.translate(FOE_X + kick, 0); c.rotate(lean); c.scale(1.15, 1.15); stamp(c, DUMMY, view.res(1.15), flash > 0 ? 1 : 0); c.restore();
        for (const g of ghosts) { ghost.x = g.x; ghost.alpha = g.life / 0.3 * 0.5; ghost.angle = hero.angle; ghost.walk = hero.walk; ghost.move = hero.move; ghost.lv = hero.lv; ghost.t = t; drawHero(c, ghost, res, view, GHOST, true); }
      }
      drawHero(c, hero, res, view);
      for (const s of slashes) drawSlash(c, s, t, view);
      for (const b of bolts) drawBolt(c, b, view.light);
      for (const s of shots) drawProjectile(c, s, view);
      fx.draw(c, view);
      if (label > 0) {
        c.globalAlpha = Math.min(1, label * 2); c.font = '900 12px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3.5; c.strokeStyle = INK; c.lineJoin = 'round'; c.fillStyle = '#ffe89e';
        const y = -72 - (1.4 - label) * 5, txt = `${kit.icon} ${kit.passive}`; c.strokeText(txt, 0, y); c.fillText(txt, 0, y); c.globalAlpha = 1;
      }
    }
  };

  /* Özel yetenek. Alan vitrine sığsın diye gerçek yarıçapın yarısından az gösterilir. */
  function proc() {
    const lv = hero.lv, val = key => kitValue(id, key, lv);
    label = 1.4;
    switch (id) {
      case 0: procFx(fx, 0, lv, FOE_X, 0, 0, 0); kick = 20; break;
      case 1: procFx(fx, 1, lv, hero.x, 0, 0, 78); break;
      case 2: slashes.push({ x: hero.x, y: 0, angle: 0, arc: 1.9, reach: 122, dir: 1, life: 0.34, maxLife: 0.34, id, lv, col: sk.fx, col2: sk.fx2 }); procFx(fx, 2, lv, hero.x + 66, 0, 0, 0); break;
      case 3: procFx(fx, 3, lv, hero.x, 0, 0, 0); for (let i = 0, n = val('blades'); i < n; i++) shots.push({ x: hero.x, y: 0, vx: 1, vy: 0, r: 12, col: i % 2 ? sk.fx2 : sk.fx, look: 'leaf', fromPlayer: true, arc: (i - (n - 1) / 2) * 90, life: 0.42 + i * 0.07, max: 0.42 + i * 0.07 }); break;
      case 4: bolts.push(makeBolt({ x: FOE_X + 34, y: -170 }, { x: FOE_X, y: -6 }, sk.fx2, 1.3)); procFx(fx, 4, lv, FOE_X, -6, 0, 0); for (let i = 1; i < val('jumps'); i++) bolts.push(makeBolt({ x: FOE_X, y: -6 }, { x: FOE_X + 26 + i * 15, y: (i % 2 ? -1 : 1) * 42 }, sk.fx)); break;
      case 5: procFx(fx, 5, lv, FOE_X, -4, 0, 62); break;
      case 6: procFx(fx, 6, lv, FOE_X, -4, 0.5, 0); break;
      case 7: gatherFx(fx, 7, FOE_X, -4, 76); wait(kit.delay, () => { procFx(fx, 7, lv, FOE_X, -4, 0, 80); kick = 14; flash = 0.12; }); break;
      case 8: procFx(fx, 8, lv, hero.x + 20, 0, 0, 92); break;
      case 9: procFx(fx, 9, lv, hero.x + 24, 0, 0.4, 92); break;
    }
  }
  return scene;
}

/* ==================== RAKİP SAHNESİ ==================== */
/* Rakip yürür, uyarısını gösterip saldırır; karşısındaki oyuncu uyarıyı görünce kaçar. */
export function enemyScene(canvas, id, skinId, skinLv) {
  const e = ENEMIES[id], boss = e.ai === 'boss', kit = bossKit(id), shooter = e.ai === 'ranged' || e.ai === 'mage';
  const fx = new FxPool(120), stage = createView(canvas, boss ? 470 : 360, boss ? 340 : 190, boss ? 0.56 : 0.64, ['#4a372f', '#17101a'], fx);
  const { c, view } = stage, shots = [];
  const homeX = boss ? -70 : -82, heroX = boss ? 150 : 92;
  const en = {
    id, ai: e.ai, r: e.r, spd: e.spd, x: homeX, y: 0, hp: 100, maxHp: 100, walk: 0, move: 1, flash: 0, kx: 0, ky: 0,
    phase: 'stalk', phaseT: 0, aim: 0, cd: 9, slamT: 0, atk: 0, slow: 0, seed: 1
  };
  const hero = { x: heroX, y: 0, angle: Math.PI, swing: 0, swinging: false, walk: 0, move: 0, id: skinId, lv: skinLv, alpha: 1, t: 0 };
  let t = 0, clock = 0, slide = 0, round = 0, dodge = 0, slash = null;
  const shoot = (a, r, col, speed) => shots.push({ x: en.x, y: en.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r, col, look: shotLook(id, e.ai), life: 1.6 });
  const D = dashTuning(e), B = AI_TUNING.boss, boom = kit?.chill ? '#5cc8ff' : '#ff8c42', pale = kit?.chill ? '#dff6ff' : '#ffe0a8';

  /* Bir tur: yaklaşma → uyarı → saldırı → toparlanma. Boss her turda sıradaki saldırısını gösterir. */
  const moves = boss ? [kit.slam && 'slam', kit.dashes > 0 && 'dash', 'shots'].filter(Boolean) : [e.ai === 'dasher' ? 'dash' : shooter ? 'shots' : 'melee'];
  const WARN = { slam: boss ? slamWindup(id) : 0, dash: D.windup + 0.35, shots: boss ? 0.95 : 0.62, melee: 0.62 };
  const again = boss && kit.dashes > 1 ? D.lunge + D.windup : 0; // ikinci hamle, ilkinden bu kadar sonra başlar
  const T = { walk: 1.3, warn: WARN[moves[0]], after: boss ? 1.5 + again : 1.2 };
  let move = moves[0], struck = false, flee = 0; // flee: ikinci hamle sahnenin soluna dönsün diye oyuncu geri koşar
  const lunge = () => { en.phase = 'lunge'; en.phaseT = en.atk = D.lunge; };
  function strike() {
    struck = true; en.atk = STRIKE;
    if (move === 'dash') { en.dashes = kit?.dashes || 1; lunge(); }
    else if (move === 'slam') { ring(fx, en.x, 0, en.r, slamRadius(en), 0.3, pale); burst(fx, P.GLOW, en.x, 0, boom, 14, 400, 0.4, 9); slash = { x: en.x, y: 0, angle: 0, arc: TAU, reach: slamRadius(en), dir: 1, life: 0.38, maxLife: 0.38, id: -1, lv: 5, col: boom, col2: pale }; }
    else if (kit?.fan) { const a = Math.atan2(hero.y - en.y, hero.x - en.x); for (let k = 0; k < kit.fan; k++) shoot(a + (k - (kit.fan - 1) / 2) * kit.spread, 8, e.col, 260); }
    else if (boss) for (let k = 0; k < B.ringShots; k++) shoot(k / B.ringShots * TAU + t, 8, e.mid ? e.col : '#ffae42', 260);
    else if (shooter) for (const off of e.ai === 'mage' ? [-0.25, 0, 0.25] : [0]) shoot(off, 7, e.col, 310);
    else burst(fx, P.SMOKE, en.x + en.r * 1.6, 12, '#8d7a68', 5, 90, 0.4, 12);
  }
  /* Vuruştan sonraki hamle adımları; ikinci hamle oyuncunun yeni yerine döner. */
  function dash(dt) {
    en.phaseT -= dt;
    if (en.phase === 'lunge') {
      const v = lungeLength(en) / D.lunge * dt;
      en.x += Math.cos(en.aim) * v; en.y = Math.max(-34, Math.min(34, en.y + Math.sin(en.aim) * v)); // sahneden taşmasın
      if (en.phaseT > 0) return;
      if (--en.dashes > 0) { en.phase = 'windup'; en.phaseT = D.windup; } else { en.phase = 'recover'; en.phaseT = D.recover; }
    } else if (en.phase === 'windup') {
      if (en.phaseT > D.lockAt) en.aim = Math.atan2(hero.y - en.y, hero.x - en.x);
      if (en.phaseT <= 0) lunge();
    } else if (en.phaseT <= 0) en.phase = 'stalk';
  }
  return {
    release: stage.release,
    step(dt) {
      t += dt; clock += dt; view.t = hero.t = t;
      const slam = move === 'slam', warnAt = T.walk, hitAt = T.walk + T.warn, warning = clock >= warnAt && clock < hitAt;
      const walking = clock < warnAt && !shooter;
      en.move = approach(en.move, walking ? 1 : 0, dt * 9); en.walk += en.move * dt * 8; slide += en.move * dt * 46;
      if (en.atk > 0) en.atk -= dt;
      if (move === 'dash') {
        if (warning) { en.phase = 'windup'; en.phaseT = Math.min(D.windup, hitAt - clock); en.aim = 0; }
        else if (en.phase !== 'stalk') dash(dt);
      } else if (slam) { en.slamT = warning ? hitAt - clock : 0; en.cd = 9; }
      else if (shooter || boss) { en.slamT = 0; en.cd = clock < hitAt ? hitAt - clock : 9; }
      if (clock >= hitAt && !struck) strike();
      if (en.phase === 'stalk') { en.x = approach(en.x, homeX, dt * 5); en.y = approach(en.y, 0, dt * 5); }
      if (clock > hitAt + T.after) { clock = 0; struck = false; move = moves[++round % moves.length]; T.warn = WARN[move]; }
      /* Kaçış: sarsıntıda uzağa, diğerlerinde yana. */
      const away = clock > hitAt - 0.3 && clock < hitAt + 0.75, second = again > 0 && move === 'dash' && clock > hitAt + again - 0.12 && clock < hitAt + again + 0.75;
      dodge = approach(dodge, second ? -1 : away ? 1 : 0, dt * 9);
      flee = approach(flee, again > 0 && move === 'dash' && clock > hitAt + 0.28 ? -105 : 0, dt * 6);
      const hx = heroX + flee + (slam ? dodge * 66 : 0), hy = slam || e.ai === 'melee' || e.ai === 'tank' ? 0 : -dodge * 56, back = e.ai === 'melee' || e.ai === 'tank' ? dodge * 34 : 0;
      hero.move = approach(hero.move, Math.hypot(hx + back - hero.x, hy - hero.y) > 0.6 ? 1 : 0, dt * 12); hero.x = hx + back; hero.y = hy; hero.walk += hero.move * dt * 13;
      hero.angle = Math.atan2(en.y - hero.y, en.x - hero.x);
      for (const s of shots) { s.x += s.vx * dt; s.y += s.vy * dt; }
      expire(shots, dt); fx.update(dt); if (slash && (slash.life -= dt) <= 0) slash = null;
    },
    draw() {
      if (!stage.begin(0, 0)) return;
      drawFloor(c, 0, 0, slide);
      const melee = e.ai === 'melee' || e.ai === 'tank'; // yakın dövüşçünün silahını kaldırması için oyuncu yakında sayılır
      view.px = melee && clock > T.walk ? en.x + en.r + 18 + 62 * (1 - ease(Math.min(1, (clock - T.walk) / T.warn))) * (struck ? 3 : 1) : hero.x; view.py = melee || e.ai === 'dasher' ? 0 : hero.y;
      drawTelegraph(c, en, view);
      drawHero(c, hero, view.res(1.22), view);
      drawEnemy(c, en, view);
      if (slash) drawSlash(c, slash, t, view);
      for (const s of shots) drawProjectile(c, s, view);
      fx.draw(c, view);
    }
  };
}

/* ==================== TUZAK SAHNESİ ==================== */
/* Tuzak oyundaki kurucusu ve hareketiyle çalışır; oyuncu uyarıyı görünce güvenli yere geçer. */
export function trapScene(canvas, id, skinId, skinLv) {
  const tr = TRAPS[id], cx = ARENA_W / 2, cy = ARENA_H / 2, wide = tr.kind === 'storm' || tr.kind === 'solar', band = tr.kind === 'flame' || tr.kind === 'laser';
  const stage = createView(canvas, wide ? 470 : band ? 400 : 500, wide ? 330 : band ? 210 : 290, 0.52, ['#4a372f', '#17101a']);
  const { c, view } = stage, bounds = { left: cx - 170, right: cx + 170, top: cy - 78, bottom: cy + 78 };
  const hero = { x: cx, y: cy, angle: 0, swing: 0, swinging: false, walk: 0, move: 0, id: skinId, lv: skinLv, alpha: 1, t: 0 };
  let list = [], t = 0, rest = 0.5;
  function spring() {
    list = []; spawnHazards(tr, cx, cy, 0, list);
    /* Rastgele kayma tanıtımda kapatılır: tuzak sahnenin ortasında, oyuncunun üstünde kurulur. */
    list.forEach((h, i) => { if (h.x === undefined) return; h.x = cx + (wide ? (i - 1) * 118 : 0); h.y = cy + (wide ? (i % 2 ? 34 : -34) : 0); });
    if (tr.kind === 'saw') { list[0].x = cx - 90; list[0].vx = 240; list[0].vy = 160; }
  }
  /* Güvenli yer: hattan dikey, sarsıntı ve daralan kapanda uzağa, dairelerde kenara. */
  const safeX = band ? 0 : tr.kind === 'saw' ? 130 : wide ? 0 : tr.kind === 'quake' || tr.kind === 'soul' ? 182 : 152, safeY = band ? 72 : wide ? 128 : tr.kind === 'saw' ? 66 : 0;
  return {
    release: stage.release,
    step(dt) {
      t += dt; view.t = hero.t = t;
      if (!list.length) { rest -= dt; if (rest <= 0) { spring(); rest = 0.9; } }
      let danger = false;
      for (const h of list) { stepHazard(h, dt, bounds); if (h.warn < h.warnMax * 0.55) danger = true; }
      let n = 0; for (const h of list) if (h.warn > 0 || h.active > 0) list[n++] = h; list.length = n;
      const tx = cx + (danger ? safeX : 0), ty = cy + (danger ? safeY : 0), dx = tx - hero.x, dy = ty - hero.y, d = Math.hypot(dx, dy), v = Math.min(d, 290 * dt);
      if (d > 1) { hero.x += dx / d * v; hero.y += dy / d * v; hero.angle = Math.atan2(dy, dx); }
      hero.move = approach(hero.move, d > 2 ? 1 : 0, dt * 12); hero.walk += hero.move * dt * 13;
    },
    draw() {
      if (!stage.begin(cx, cy)) return;
      drawFloor(c, cx, cy);
      for (const h of list) drawHazard(c, h, view);
      drawHero(c, hero, view.res(1.22), view);
    }
  };
}
