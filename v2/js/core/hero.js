/* ============================================================================
 * hero.js — Kahraman: yürüme, VUR zinciri, ATIL, DÖN ve ultinin basışı. Girdiyi yalnızca kullanabileceği anda tüketir; erken basış
 * kabukta saklı kalır ve sırası gelince işler.
 * ==========================================================================*/
import { ARENA, HERO } from './tuning.js';
import { TAU, clamp, lineDistance, turnBy, turnTo } from './geometry.js';
import { alive, hitEnemy, sendBack, tell } from './combat.js';
import { STAMPS, isComboFinisher } from './forge.js';
import { RULES } from './mastery.js';
import { EMBER } from './embers.js';
import { canBreak, stepUlti } from './ulti.js';

/* kit: savaşa götürülen takım (gear.js) • life: canın payı (yarıda kalan perde) */
export function createHero(kit, life = 1) {
  const hp = kit.hp * clamp(life, 0.01, 1);
  return {
    kit, shield: 0, x: ARENA.w / 2, y: ARENA.h * 0.62, px: ARENA.w / 2, py: ARENA.h * 0.62, vx: 0, vy: 0, kx: 0, ky: 0, veer: 0, haste: 1, r: HERO.r, hp, hpMax: kit.hp, // veer: koşunun dönüş hızı • haste: yürüyüşün zemindeki payı
    face: -Math.PI / 2, act: 'free', t: 0, step: 0, chain: 0, strike: 0, // strike: savuruş numarası; bir savuruş aynı rakibe bir kez değer
    aim: 0, lunge: 0, dx: 0, dy: 0, fromX: 0, fromY: 0, safe: 0, dashRest: 0, spinRest: 0, flash: 0, walked: 0, recoil: 0, landed: 0, turn: 0, yuk: 0, // turn: DÖN'ün kaçıncı turu • yuk: pasifin yükü (instinct.js)
    since: 9, spare: 1, rhythm: 0, rhythmT: 0, reap: false, riposte: 0, sure: -1, ult: 0, guise: 0, surge: 0, spinBack: 0, slips: 0 // spinBack: bu DÖN'ün Çelik Yel'den geri aldığı süre • slips: bu atılışta geçilen darbe • surge: Kor Akışı'nın süresi (embers.js) • ult: ultinin dolumu (0–1) • guise: kostümün saati (costumes.js) • Ustalık: son ATIL'dan beri geçen süre • ikinci adım • ritim • Biçme • Karşılık ve işlediği savuruş
  };
}
const begin = (h, act) => { h.act = act; h.t = 0; };
/* ATIL yolunun aşılan payı: hızlı çıkar, yumuşak durur; adım nereye denk gelirse gelsin toplam yol aynıdır. */
const dashed = (t, time) => { const u = clamp(t / time, 0, 1); return u * (1.4 - 0.4 * u); };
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
  h.step = h.reap ? h.kit.swing.length - 1 : h.chain > 0 ? (h.step + 1) % h.kit.swing.length : 0; h.reap = false;
  const cut = h.kit.swing[h.step];
  h.lunge = 0;
  if (target) {
    const gap = Math.hypot(target.x - h.x, target.y - h.y);
    h.aim = Math.atan2(target.y - h.y, target.x - h.x);
    h.lunge = clamp(gap - target.r - cut.reach * 0.6, 0, cut.step);
  } else h.aim = Math.hypot(mx, my) > 0.3 ? Math.atan2(my, mx) : h.face;
  h.strike++; h.recoil = 0; h.landed = 0;
  begin(h, 'swing');
  w.tally.swings++; if (!h.step) w.tally.chains++; if (isComboFinisher(h.kit, h.step)) w.tally.finished++;
  tell(w, 'savurus', h.x, h.y, { step: h.step, a: h.aim, son: isComboFinisher(h.kit, h.step) });
}
function startDash(w, mx, my) {
  const h = w.hero, still = Math.hypot(mx, my) < 0.2, a = still ? h.face + Math.PI : Math.atan2(my, mx); // yön yoksa geri sıçrar
  h.dx = Math.cos(a); h.dy = Math.sin(a); h.fromX = h.x; h.fromY = h.y;
  if (!still) h.face = a;
  h.safe = Math.max(h.safe, h.kit.dash.safe); h.since = 0; h.slips = 0; h.strike++; // strike: Gölge İzi bir atılışta aynı rakibi bir kez keser
  if (h.dashRest > 0) h.spare = 0; else h.dashRest = h.kit.dash.time + h.kit.dash.rest;
  begin(h, 'dash');
  w.tally.dashes++;
  tell(w, 'atil', h.x, h.y, { a });
}
function startSpin(w) {
  const h = w.hero;
  h.strike++; h.spinRest = h.kit.spin.rest; h.spinBack = 0;
  begin(h, 'spin');
  w.tally.spins++;
  tell(w, 'don_hazir', h.x, h.y);
}

/* Hazırlık boyunca nişan değişmez: karşıdaki nereye geleceğini görür. */
function startUlti(w, mx, my) {
  const h = w.hero, target = pickTarget(w, mx, my);
  h.aim = target ? Math.atan2(target.y - h.y, target.x - h.x) : Math.hypot(mx, my) > 0.3 ? Math.atan2(my, mx) : h.face; h.ult = 0;
  begin(h, 'ulti');
  tell(w, 'ulti_basla', h.x, h.y, { id: h.kit.ulti.id, a: h.aim });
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
    const { has, crit: chance } = h.kit, behind = has.jilet && Math.abs(turnTo(e.face, Math.atan2(-dy, -dx))) > 2; // jilet: sırtından vurdun
    if (h.riposte > 0) { h.riposte = 0; h.sure = h.strike; } // Karşılık bütün savuruşa işler
    const crit = behind || h.sure === h.strike || w.random() < chance;
    let dmg = hit.dmg * (crit ? h.kit.kritik || HERO.crit.mul : 1);
    if (has.uzun && hit.kind === 'vur' && d > reach * STAMPS.tipFrom) dmg *= STAMPS.tip;
    if (has.acik && hit.kind === 'vur' && (e.state === 'stagger' || e.state === 'recover')) dmg *= RULES.open;
    const result = hitEnemy(w, e, { ...hit, dmg, crit, x: h.x, y: h.y, tip: d / reach });
    h.landed++; w.tally.landed++; if (crit) w.tally.crits++;
    if (crit && has.testere && result === 'hit') { e.bleed = STAMPS.bleedTime; e.bleedBy = dmg * STAMPS.bleed / STAMPS.bleedTime; }
    if (has.tel && hit.kind === 'vur') h.spinRest = Math.max(0, h.spinRest - STAMPS.wire * hit.pay);
    if (has.ritim && hit.kind === 'vur' && result !== 'block') { h.rhythm = Math.min(RULES.rhythm.max, h.rhythm + hit.pay); h.rhythmT = RULES.rhythm.keep; }
    if (has.bicme && result === 'kill') h.reap = true;
    if (hit.kind === 'don') {
      if (has.yel) { // geri kazanç bekleyişin payıyla sınırlıdır, yoksa kalabalıkta DÖN hiç bitmezdi
        const back = Math.min(RULES.wind.back * hit.pay, h.kit.spin.rest * RULES.wind.most - h.spinBack);
        if (back > 0) { h.spinBack += back; h.spinRest = Math.max(0, h.spinRest - back); tell(w, 'doldu', e.x, e.y); }
      }
      if (has.savurma && hit.push && result !== 'kill' && e.cfg.mass < 5) e.flung = RULES.fling.time;
    }
    if (result === 'block' && !h.recoil) {
      h.recoil = HERO.recoil.time;
      const a = Math.atan2(-dy, -dx); h.kx += Math.cos(a) * HERO.recoil.push; h.ky += Math.sin(a) * HERO.recoil.push;
    }
  }
}

/* Girdap: hazırlık boyunca çevredekiler dibine kayar. Ağır olan az kayar, saldırısı başlamış olan yolundan sapmaz. */
function pullIn(w, dt) {
  const h = w.hero, { range, force } = RULES.pull;
  for (const e of w.enemies) {
    const dx = h.x - e.x, dy = h.y - e.y, d = Math.hypot(dx, dy);
    if (!alive(e) || e.state === 'strike' || d > range || d < h.r + e.r + 14) continue;
    const k = force * dt / e.cfg.mass / d; e.kx += dx * k; e.ky += dy * k;
  }
}
/* Gölge İzi: atılışın geçtiği yolda duran kesilir. */
function shadowCut(w, x, y) {
  const h = w.hero, { dmg, poise, push, half } = RULES.shadow;
  for (const e of w.enemies) {
    if (!alive(e) || e.mark === h.strike || lineDistance(x, y, h.x, h.y, e.x, e.y) > e.r + half) continue;
    e.mark = h.strike;
    if (hitEnemy(w, e, { dmg: h.kit.base.dmg * dmg, poise, push, x, y, kind: 'golge', heavy: false }) === 'kill' && h.kit.has.bicme) h.reap = true;
  }
}

export function stepHero(w, input, dt) {
  const h = w.hero, { x: mx, y: my } = input.move();
  const { has } = h.kit, pace = h.act === 'swing' ? 1 + h.rhythm * RULES.rhythm.step + (h.surge > 0 ? EMBER.akis.pace : 0) : 1, { x: ox, y: oy, vx, vy } = h;
  h.t += dt * pace; h.since += dt;
  for (const k of ['safe', 'dashRest', 'spinRest', 'flash', 'riposte', 'rhythmT', 'guise', 'surge']) h[k] = Math.max(0, h[k] - dt);
  if (h.act === 'free') h.chain = Math.max(0, h.chain - dt);
  if (h.dashRest <= 0) h.spare = 1;
  if (h.rhythmT <= 0) h.rhythm = 0;

  /* Geçişler. ATIL her hamleyi keser; yalnızca kılıç dönerken, ulti hazırlanırken ve darbe anında beklenir. */
  if (h.act === 'hurt' && h.t >= HERO.hurt.stun) begin(h, 'free');
  if ((h.dashRest <= 0 || has.cift && h.spare) && h.act !== 'dash' && h.act !== 'hurt' && !(h.act === 'ulti' && !canBreak(h)) && !spinning(h) && input.consume('atil', HERO.dashBuffer)) startDash(w, mx, my);
  else if (h.ult >= 1 && h.kit.ulti && (h.act === 'free' || h.act === 'swing') && w.enemies.some(alive) && input.consume('ulti')) startUlti(w, mx, my);
  else if (h.spinRest <= 0 && (h.act === 'free' || h.act === 'swing') && input.consume('don')) startSpin(w);
  else if (h.act === 'free') { const tap = input.consume('vur', HERO.tapBuffer); if (tap || input.held('vur')) startSwing(w, mx, my); }

  let walk = 1, forceX = 0, forceY = 0;
  if (h.act === 'swing') {
    const cut = h.kit.swing[h.step], live = cut.windup + cut.active;
    walk = h.t < live ? HERO.swingWalk : HERO.recoverWalk;
    h.face = turnBy(h.face, h.aim, HERO.turn * 2 * dt);
    if (h.t < live) { forceX = Math.cos(h.aim) * h.lunge / live * pace; forceY = Math.sin(h.aim) * h.lunge / live * pace; }
    if (h.t >= cut.windup && h.t < live) sweep(w, cut.reach, cut.arc / 2, { dmg: cut.dmg, poise: cut.poise, push: cut.push, kind: 'vur', step: h.step, heavy: isComboFinisher(h.kit, h.step), pay: h.kit.pay.isabet });
    if (h.t >= live + cut.recover + h.recoil) { begin(h, 'free'); h.chain = HERO.chainKeep; if (!h.landed) w.tally.missed++; }
  } else if (h.act === 'spin') {
    const s = h.kit.spin;
    walk = s.walk;
    if (has.girdap && h.t < s.windup + s.active) pullIn(w, dt);
    if (spinning(h)) {
      /* tur: DÖN'ün kaç kez kestiği. Her tur ayrı bir kesiktir; savuran yalnızca sonuncusudur, yoksa ilki rakibi ikincinin önünden kaçırırdı. */
      const tur = s.tur || 1, now = Math.min(tur - 1, Math.floor((h.t - s.windup) / s.active * tur)), first = h.t - dt < s.windup;
      if (!first && now !== h.turn) { const sure = h.sure === h.strike; h.strike++; if (sure) h.sure = h.strike; }
      if (first || now !== h.turn) { h.turn = now; tell(w, 'don', h.x, h.y, { reach: s.reach }); }
      sweep(w, s.reach, Math.PI, { dmg: s.dmg, poise: s.poise, push: now === tur - 1 ? s.push : 0, kind: 'don', heavy: true, pay: 1 / tur });
      for (const a of w.arrows) if (!a.gone && !a.back && Math.hypot(a.x - h.x, a.y - h.y) < s.reach) { w.tally.cut++; if (has.siper) sendBack(w, a); else { a.gone = true; tell(w, 'ok_kes', a.x, a.y); } }
    }
    if (h.t >= s.windup + s.active + s.recover) begin(h, 'free');
  } else if (h.act === 'dash') {
    walk = 0;
    const { dist, time } = h.kit.dash, v = dist * (dashed(h.t + dt, time) - dashed(h.t, time)) / dt;
    forceX = h.dx * v; forceY = h.dy * v;
    if (h.t + dt >= time) { begin(h, 'free'); h.vx = h.dx * HERO.speed * 0.6; h.vy = h.dy * HERO.speed * 0.6; }
  } else if (h.act === 'ulti') { h.face = turnBy(h.face, h.aim, HERO.turn * 2 * dt); walk = stepUlti(w, dt); }
  else if (h.act === 'hurt') walk = 0.3;

  if (h.act === 'dash') h.vx = h.vy = 0;
  else {
    const top = HERO.speed * walk * h.haste, tx = mx * top, ty = my * top, ex = tx - h.vx, ey = ty - h.vy, gap = Math.hypot(ex, ey);
    const most = (Math.hypot(mx, my) > 0.05 ? HERO.accel : HERO.brake) * dt;
    if (gap <= most) { h.vx = tx; h.vy = ty; } else { h.vx += ex / gap * most; h.vy += ey / gap * most; }
    if (h.act === 'free' && Math.hypot(mx, my) > 0.15) h.face = turnBy(h.face, Math.atan2(my, mx), HERO.turn * dt);
  }
  h.face = ((h.face % TAU) + TAU) % TAU;
  /* Rakibin öngörüsü bunu okur: hep aynı yana kıvrılanın yayı bellidir, yön değiştiren sıfırlanır. */
  const was = Math.hypot(vx, vy), now = Math.hypot(h.vx, h.vy), turn = was > 40 && now > 40 ? turnTo(Math.atan2(vy, vx), Math.atan2(h.vy, h.vx)) / dt : 0;
  h.veer += (clamp(turn, -5, 5) - h.veer) * (1 - Math.exp(-7 * dt));
  const fade = Math.exp(-9 * dt); h.kx *= fade; h.ky *= fade;
  h.x = clamp(h.x + (h.vx + forceX + h.kx) * dt, h.r, ARENA.w - h.r);
  h.y = clamp(h.y + (h.vy + forceY + h.ky) * dt, h.r, ARENA.h - h.r);
  if (has.golge && (h.act === 'dash' || h.since < h.kit.dash.time + dt)) shadowCut(w, ox, oy);
  h.walked += Math.hypot(h.vx, h.vy) * dt;
}
