/* ============================================================================
 * hero.js — Kahraman: yürüme, VUR zinciri, ATIL ve DÖN. Girdiyi yalnızca kullanabileceği anda tüketir; erken basış
 * kabukta saklı kalır ve sırası gelince işler.
 * ==========================================================================*/
import { ARENA, HERO } from './tuning.js';
import { TAU, clamp, turnBy, turnTo } from './geometry.js';
import { alive, hitEnemy, tell } from './combat.js';
import { STAMPS } from './forge.js';

/* kit: Demirci'den çıkan takım • life: canın payı (yarıda kalan perde) */
export function createHero(kit, life = 1) {
  const hp = kit.hp * clamp(life, 0.01, 1);
  return {
    kit, shield: 0, x: ARENA.w / 2, y: ARENA.h * 0.62, px: ARENA.w / 2, py: ARENA.h * 0.62, vx: 0, vy: 0, kx: 0, ky: 0, r: HERO.r, hp, hpMax: kit.hp,
    face: -Math.PI / 2, act: 'free', t: 0, step: 0, chain: 0, strike: 0, // strike: savuruş numarası; bir savuruş aynı rakibe bir kez değer
    aim: 0, lunge: 0, dx: 0, dy: 0, fromX: 0, fromY: 0, safe: 0, dashRest: 0, spinRest: 0, flash: 0, walked: 0, recoil: 0, landed: 0
  };
}
const begin = (h, act) => { h.act = act; h.t = 0; };
/* ATIL yolunun aşılan payı: hızlı çıkar, yumuşak durur; adım nereye denk gelirse gelsin toplam yol aynıdır. */
const dashed = t => { const u = clamp(t / HERO.dash.time, 0, 1); return u * (1.4 - 0.4 * u); };
const spinning = h => h.act === 'spin' && h.t >= h.kit.spin.windup && h.t < h.kit.spin.windup + h.kit.spin.active;

/* Yön çubuğu bir yere bakıyorsa oradaki, bakmıyorsa en yakın rakip. */
export function pickTarget(w, mx, my) {
  const h = w.hero, steer = Math.hypot(mx, my) > 0.3, want = steer ? Math.atan2(my, mx) : h.face, side = HERO.aim.side * (steer ? 1 : 0.35);
  let best = null, least = Infinity;
  for (const e of w.enemies) {
    if (!alive(e)) continue;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy) - e.r;
    if (d > HERO.aim.range) continue;
    const score = d + side * Math.abs(turnTo(want, Math.atan2(dy, dx)));
    if (score < least) { least = score; best = e; }
  }
  return best;
}

function startSwing(w, mx, my) {
  const h = w.hero, target = pickTarget(w, mx, my);
  h.step = h.chain > 0 ? (h.step + 1) % h.kit.swing.length : 0;
  const cut = h.kit.swing[h.step];
  h.lunge = 0;
  if (target) {
    const gap = Math.hypot(target.x - h.x, target.y - h.y);
    h.aim = Math.atan2(target.y - h.y, target.x - h.x);
    h.lunge = clamp(gap - target.r - cut.reach * 0.6, 0, cut.step);
  } else h.aim = Math.hypot(mx, my) > 0.3 ? Math.atan2(my, mx) : h.face;
  h.strike++; h.recoil = 0; h.landed = 0;
  begin(h, 'swing');
  w.tally.swings++;
  tell(w, 'savurus', h.x, h.y, { step: h.step, a: h.aim });
}
function startDash(w, mx, my) {
  const h = w.hero, still = Math.hypot(mx, my) < 0.2, a = still ? h.face + Math.PI : Math.atan2(my, mx); // yön yoksa geri sıçrar
  h.dx = Math.cos(a); h.dy = Math.sin(a); h.fromX = h.x; h.fromY = h.y;
  if (!still) h.face = a;
  h.safe = Math.max(h.safe, HERO.dash.safe); h.dashRest = h.kit.dash.time + h.kit.dash.rest;
  begin(h, 'dash');
  w.tally.dashes++;
  tell(w, 'atil', h.x, h.y, { a });
}
function startSpin(w) {
  const h = w.hero;
  h.strike++; h.spinRest = h.kit.spin.rest;
  begin(h, 'spin');
  w.tally.spins++;
  tell(w, 'don_hazir', h.x, h.y);
}

/* Kılıcın taradığı alan. Süpürme boyunca her adımda bakılır ki araya giren rakip de kesilsin. */
function sweep(w, reach, half, hit) {
  const h = w.hero;
  for (const e of w.enemies) {
    if (!alive(e) || e.mark === h.strike) continue;
    const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy);
    if (d > reach + e.r) continue;
    if (half < Math.PI && d > e.r && Math.abs(turnTo(h.aim, Math.atan2(dy, dx))) > half + Math.asin(Math.min(1, e.r / d))) continue;
    e.mark = h.strike;
    const { has, crit: chance } = h.kit, behind = has.jilet && Math.abs(turnTo(e.face, Math.atan2(-dy, -dx))) > 2, crit = behind || w.random() < chance; // jilet: sırtından vurdun
    let dmg = hit.dmg * (crit ? HERO.crit.mul : 1);
    if (has.uzun && hit.kind === 'vur' && d > reach * STAMPS.tipFrom) dmg *= STAMPS.tip;
    const result = hitEnemy(w, e, { ...hit, dmg, crit, x: h.x, y: h.y });
    h.landed++; w.tally.landed++; if (crit) w.tally.crits++;
    if (crit && has.testere && result === 'hit') { e.bleed = STAMPS.bleedTime; e.bleedBy = dmg * STAMPS.bleed / STAMPS.bleedTime; }
    if (has.tel && hit.kind === 'vur') h.spinRest = Math.max(0, h.spinRest - STAMPS.wire);
    if (result === 'block' && !h.recoil) {
      h.recoil = HERO.recoil.time;
      const a = Math.atan2(-dy, -dx); h.kx += Math.cos(a) * HERO.recoil.push; h.ky += Math.sin(a) * HERO.recoil.push;
    }
  }
}

export function stepHero(w, input, dt) {
  const h = w.hero, { x: mx, y: my } = input.move();
  h.t += dt;
  for (const k of ['safe', 'dashRest', 'spinRest', 'flash']) h[k] = Math.max(0, h[k] - dt);
  if (h.act === 'free') h.chain = Math.max(0, h.chain - dt);

  /* Geçişler. ATIL her hamleyi keser; yalnızca kılıç dönerken ve darbe anında beklenir. */
  if (h.act === 'hurt' && h.t >= HERO.hurt.stun) begin(h, 'free');
  if (h.dashRest <= 0 && h.act !== 'dash' && h.act !== 'hurt' && !spinning(h) && input.consume('atil')) startDash(w, mx, my);
  else if (h.spinRest <= 0 && (h.act === 'free' || h.act === 'swing') && input.consume('don')) startSpin(w);
  else if (h.act === 'free') { const tap = input.consume('vur', HERO.tapBuffer); if (tap || input.held('vur')) startSwing(w, mx, my); }

  let walk = 1, forceX = 0, forceY = 0;
  if (h.act === 'swing') {
    const cut = h.kit.swing[h.step], live = cut.windup + cut.active;
    walk = h.t < live ? HERO.swingWalk : HERO.recoverWalk;
    h.face = turnBy(h.face, h.aim, HERO.turn * 2 * dt);
    if (h.t < live) { forceX = Math.cos(h.aim) * h.lunge / live; forceY = Math.sin(h.aim) * h.lunge / live; }
    if (h.t >= cut.windup && h.t < live) sweep(w, cut.reach, cut.arc / 2, { dmg: cut.dmg, poise: cut.poise, push: cut.push, kind: 'vur', heavy: h.step === 2 });
    if (h.t >= live + cut.recover + h.recoil) { begin(h, 'free'); h.chain = HERO.chainKeep; if (!h.landed) w.tally.missed++; }
  } else if (h.act === 'spin') {
    const s = h.kit.spin;
    walk = s.walk;
    if (spinning(h)) {
      if (h.t - dt < s.windup) tell(w, 'don', h.x, h.y);
      sweep(w, s.reach, Math.PI, { dmg: s.dmg, poise: s.poise, push: s.push, kind: 'don', heavy: true });
      for (const a of w.arrows) if (!a.gone && Math.hypot(a.x - h.x, a.y - h.y) < s.reach) { a.gone = true; w.tally.cut++; tell(w, 'ok_kes', a.x, a.y); }
    }
    if (h.t >= s.windup + s.active + s.recover) begin(h, 'free');
  } else if (h.act === 'dash') {
    walk = 0;
    const v = HERO.dash.dist * (dashed(h.t + dt) - dashed(h.t)) / dt;
    forceX = h.dx * v; forceY = h.dy * v;
    if (h.t + dt >= HERO.dash.time) { begin(h, 'free'); h.vx = h.dx * HERO.speed * 0.6; h.vy = h.dy * HERO.speed * 0.6; }
  } else if (h.act === 'hurt') walk = 0.3;

  if (h.act === 'dash') h.vx = h.vy = 0;
  else {
    const tx = mx * HERO.speed * walk, ty = my * HERO.speed * walk, ex = tx - h.vx, ey = ty - h.vy, gap = Math.hypot(ex, ey);
    const most = (Math.hypot(mx, my) > 0.05 ? HERO.accel : HERO.brake) * dt;
    if (gap <= most) { h.vx = tx; h.vy = ty; } else { h.vx += ex / gap * most; h.vy += ey / gap * most; }
    if (h.act === 'free' && Math.hypot(mx, my) > 0.15) h.face = turnBy(h.face, Math.atan2(my, mx), HERO.turn * dt);
  }
  h.face = ((h.face % TAU) + TAU) % TAU;
  const fade = Math.exp(-9 * dt); h.kx *= fade; h.ky *= fade;
  h.x = clamp(h.x + (h.vx + forceX + h.kx) * dt, h.r, ARENA.w - h.r);
  h.y = clamp(h.y + (h.vy + forceY + h.ky) * dt, h.r, ARENA.h - h.r);
  h.walked += Math.hypot(h.vx, h.vy) * dt;
}
