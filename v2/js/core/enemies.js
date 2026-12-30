/* ============================================================================
 * enemies.js — Rakiplerin aklı: yaklaşma, saldırı sırası, uyarı, vuruş, açık kalma. Her saldırı aynı yolu izler:
 * izle → kilitlen → vur → açık kal. Uyarısız darbe yoktur; uyarının çizildiği alan vurulan alanın kendisidir.
 * ==========================================================================*/
import { ARENA, FAIR, ROLES, SPAWN, STAGGER, WALL_STUN } from './tuning.js';
import { clamp, lineDistance, touches, turnBy } from './geometry.js';
import { alive, hitFriend, setState, stagger, strikeHero, tell } from './combat.js';

export function createEnemy(w, role, x, y) {
  const cfg = ROLES[role];
  return {
    id: ++w.ids, role, x, y, px: x, py: y, vx: 0, vy: 0, kx: 0, ky: 0, r: cfg.r, hp: cfg.hp, hpMax: cfg.hp, poise: cfg.poise, poiseMax: cfg.poise,
    state: 'spawn', t: 0, time: SPAWN.time, face: Math.atan2(w.hero.y - y, w.hero.x - x), rest: 0.5 + w.random() * 0.8, side: w.random() < 0.5 ? -1 : 1, sideT: 1 + w.random() * 2,
    shape: null, lead: false, locked: false, done: false, mark: 0, calm: 0, flash: 0, shown: 0, broken: false, walked: 0
  };
}

/* ==================== SALDIRI ALANLARI ==================== */
const AIM = {
  hamleci(e, h, w) {
    const a = ROLES.hamleci.attack;
    aimLane(e, h, a.lock * w.axes.lock + a.strike * Math.hypot(h.x - e.x, h.y - e.y) / a.len, a.len, a.half);
  },
  okcu(e, h, w) {
    const a = ROLES.okcu.attack;
    aimLane(e, h, a.lock * w.axes.lock + Math.hypot(h.x - e.x, h.y - e.y) / a.speed, FAIR * 1.6, a.half);
  },
  kalkanli(e, h, w, dt) {
    const a = ROLES.kalkanli.attack;
    e.face = turnBy(e.face, Math.atan2(h.y - e.y, h.x - e.x), ROLES.kalkanli.turn * dt);
    const s = e.shape ||= { kind: 'cone', reach: a.reach, half: a.half };
    s.x = e.x; s.y = e.y; s.face = e.face;
  }
};
/* e.lead: bu saldırı koştuğun yere mi, varacağın yere mi? Hep aynı yöne koşanın önü kesilir, yön değiştiren kurtulur. */
function aimLane(e, h, after, len, half) {
  const k = e.lead ? after : 0, a = Math.atan2(h.y + h.vy * k - e.y, h.x + h.vx * k - e.x);
  e.face = a;
  const s = e.shape ||= { kind: 'lane' };
  s.x = e.x; s.y = e.y; s.x2 = e.x + Math.cos(a) * len; s.y2 = e.y + Math.sin(a) * len; s.half = half; s.a = a;
}

/* ==================== VURUŞ ==================== */
const STRIKE = {
  /* Çizginin üstünden koşar; gövdesi yolda kime değerse onu vurur. Duvara çarparsa sersemler. */
  hamleci(w, e, dt) {
    const a = ROLES.hamleci.attack, v = a.len / a.strike, ox = e.x, oy = e.y;
    e.x += Math.cos(e.face) * v * dt; e.y += Math.sin(e.face) * v * dt;
    const nx = clamp(e.x, e.r, ARENA.w - e.r), ny = clamp(e.y, e.r, ARENA.h - e.r), wall = nx !== e.x || ny !== e.y;
    e.x = nx; e.y = ny;
    const path = { kind: 'lane', x: ox, y: oy, x2: nx, y2: ny, half: a.half };
    if (!e.done && strikeHero(w, path, e, a.dmg)) e.done = true;
    for (const f of w.enemies) if (f !== e && alive(f) && f.mark !== -e.id && touches(path, f.x, f.y, f.r * 0.6)) { f.mark = -e.id; hitFriend(w, f, e, a.dmg); }
    if (wall) { tell(w, 'duvar', e.x, e.y); stagger(w, e, WALL_STUN); }
  },
  okcu(w, e) {
    const a = ROLES.okcu.attack, x = e.x + Math.cos(e.face) * (e.r + 8), y = e.y + Math.sin(e.face) * (e.r + 8);
    w.arrows.push({ x, y, px: x, py: y, vx: Math.cos(e.face) * a.speed, vy: Math.sin(e.face) * a.speed, a: e.face, owner: e, t: 0, gone: false });
    tell(w, 'ok_at', x, y, { a: e.face });
  },
  kalkanli(w, e) {
    if (e.done) return;
    e.done = true;
    const a = ROLES.kalkanli.attack;
    strikeHero(w, e.shape, e, a.dmg);
    for (const f of w.enemies) if (f !== e && alive(f) && touches(e.shape, f.x, f.y, f.r * 0.5)) hitFriend(w, f, e, a.dmg);
    tell(w, 'yere_vur', e.x, e.y, { a: e.face, reach: a.reach });
  }
};

/* ==================== KARAR ==================== */
/* Ok yoldaşa saplanır: önü kapalıysa bekler ve yana kayar. */
function clearShot(w, e, h) {
  for (const f of w.enemies) if (f !== e && alive(f) && lineDistance(e.x, e.y, h.x, h.y, f.x, f.y) < f.r + 6) return false;
  return true;
}
function wantsAttack(w, e, dist) {
  const h = w.hero;
  if (e.rest > 0 || h.hp <= 0 || dist > Math.min(FAIR, ROLES[e.role].attack.range)) return false;
  return e.role !== 'okcu' || clearShot(w, e, h);
}
/* Saldırı sırası: aynı anda yalnızca izin verilen kadarı saldırır, iki uyarı arasında da boşluk olur. En çok bekleyen önce gelir. */
export function giveTurns(w, dt) {
  w.gap -= dt;
  if (w.gap > 0) return;
  let busy = 0, next = null;
  for (const e of w.enemies) {
    if (e.state === 'windup' || e.state === 'strike') busy++;
    else if (e.state === 'roam' && e.rest < (next ? next.rest : 0.0001) && wantsAttack(w, e, Math.hypot(w.hero.x - e.x, w.hero.y - e.y))) next = e;
  }
  if (!next || busy >= Math.floor(w.axes.attackers + w.dice)) return;
  w.gap = w.axes.gap * (0.7 + 0.6 * w.random()); w.dice = w.random();
  setState(next, 'windup'); next.locked = next.done = false; next.shape = null; next.lead = w.random() < w.axes.predict;
  tell(w, 'uyari', next.x, next.y, { role: next.role });
}

function roam(w, e, dist, dt) {
  const cfg = ROLES[e.role], h = w.hero, a = Math.atan2(h.y - e.y, h.x - e.x), speed = cfg.speed * w.axes.speed;
  e.face = turnBy(e.face, a, cfg.turn * dt);
  e.sideT -= dt;
  if (e.sideT <= 0) { e.side = -e.side; e.sideT = 1.2 + w.random() * 2.2; }
  /* Sırası yaklaşan sokulur, beklemede olan çevreni sarar. */
  const eager = e.rest < 0.5 || cfg.guard, near = eager ? cfg.near : cfg.near + 40, far = eager ? cfg.far : cfg.far + 40;
  let along = dist > far ? 1 : dist < near ? -0.85 : 0, across = along === 1 ? 0.25 : 0.55;
  if (cfg.guard) across = 0;
  let tx = Math.cos(a) * along - Math.sin(a) * e.side * across, ty = Math.sin(a) * along + Math.cos(a) * e.side * across;
  for (const f of w.enemies) { // birbirine yapışmazlar: kuşatma kendiliğinden oluşur
    if (f === e || !alive(f)) continue;
    const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy) || 1, room = e.r + f.r + 46;
    if (d < room) { const k = (1 - d / room) * 1.5; tx += dx / d * k; ty += dy / d * k; }
  }
  const len = Math.hypot(tx, ty), k = len > 1 ? 1 / len : 1;
  if (e.x < 60 && tx < 0 || e.x > ARENA.w - 60 && tx > 0) { e.side = -e.side; tx *= 0.2; }
  if (e.y < 60 && ty < 0 || e.y > ARENA.h - 60 && ty > 0) { e.side = -e.side; ty *= 0.2; }
  steer(e, tx * k * speed, ty * k * speed, dt);
}
function steer(e, tx, ty, dt) { const k = 1 - Math.exp(-9 * dt); e.vx += (tx - e.vx) * k; e.vy += (ty - e.vy) * k; }

/* ==================== ADIM ==================== */
/* dt: rakibin zamanı; kusursuz kaçınmadan sonra yavaşlar. */
export function stepEnemy(w, e, dt) {
  const cfg = ROLES[e.role], h = w.hero, dist = Math.hypot(h.x - e.x, h.y - e.y);
  e.t += dt; e.flash = Math.max(0, e.flash - dt); e.rest -= e.state === 'roam' ? dt : 0;
  if (e.calm > 0) { e.calm -= dt; if (e.calm <= 0) e.poise = e.poiseMax; }
  if (e.state === 'spawn') { if (e.t >= e.time) setState(e, 'roam'); return; }
  if (e.state === 'dead') { slide(e, dt); return; }

  if (e.state === 'roam') roam(w, e, dist, dt);
  else steer(e, 0, 0, dt);
  if (e.state === 'windup') {
    const track = cfg.attack.track * w.axes.track, lock = cfg.attack.lock * w.axes.lock;
    e.time = track + lock;
    if (!e.locked) {
      AIM[e.role](e, h, w, dt);
      if (e.t >= track) { e.locked = true; tell(w, 'kilit', e.x, e.y, { role: e.role }); }
    } else if (e.shape.kind === 'lane') { const dx = e.x - e.shape.x, dy = e.y - e.shape.y; e.shape.x += dx; e.shape.y += dy; e.shape.x2 += dx; e.shape.y2 += dy; } // itilirse uyarı da onunla kayar
    else { e.shape.x = e.x; e.shape.y = e.y; }
    if (e.t >= e.time) { setState(e, 'strike', cfg.attack.strike || 0); tell(w, 'saldiri', e.x, e.y, { role: e.role }); }
  }
  if (e.state === 'strike') {
    STRIKE[e.role](w, e, dt);
    if (e.state === 'strike' && e.t >= e.time) setState(e, 'recover', cfg.attack.recover);
  } else if (e.state === 'recover' && e.t >= e.time) backToRoam(w, e, 1);
  else if (e.state === 'stagger' && e.t >= e.time) backToRoam(w, e, 0.35);
  slide(e, dt);
}
function backToRoam(w, e, share) { setState(e, 'roam'); e.rest = ROLES[e.role].attack.rest * w.axes.rest * share * (0.8 + 0.4 * w.random()); }
function slide(e, dt) {
  const fade = Math.exp(-7 * dt);
  e.x = clamp(e.x + (e.vx + e.kx) * dt, e.r, ARENA.w - e.r); e.y = clamp(e.y + (e.vy + e.ky) * dt, e.r, ARENA.h - e.r);
  e.kx *= fade; e.ky *= fade; e.walked += Math.hypot(e.vx, e.vy) * dt;
}

/* ==================== OKLAR ==================== */
export function stepArrows(w, dt) {
  const a = ROLES.okcu.attack;
  for (const m of w.arrows) {
    if (m.gone) continue;
    const ox = m.x, oy = m.y;
    m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt;
    const path = { kind: 'lane', x: ox, y: oy, x2: m.x, y2: m.y, half: a.half };
    if (strikeHero(w, path, m.owner, a.dmg)) { m.gone = true; continue; }
    for (const f of w.enemies) if (f !== m.owner && alive(f) && touches(path, f.x, f.y, f.r * 0.8)) { m.gone = true; hitFriend(w, f, { x: ox, y: oy }, a.dmg); break; }
    if (!m.gone && (m.x < 0 || m.y < 0 || m.x > ARENA.w || m.y > ARENA.h)) { m.gone = true; tell(w, 'ok_sap', clamp(m.x, 0, ARENA.w), clamp(m.y, 0, ARENA.h), { a: m.a }); }
  }
}
/* Gövdeler iç içe geçmez; ağır olan daha az kayar. ATIL sırasında kahraman aralarından geçer. */
export function separate(w) {
  const { enemies, hero: h } = w;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!alive(e) || e.state === 'strike') continue;
    for (let j = i + 1; j < enemies.length; j++) { const f = enemies[j]; if (alive(f) && f.state !== 'strike') part(e, f, ROLES[e.role].mass, ROLES[f.role].mass); }
    if (h.act !== 'dash') part(e, h, ROLES[e.role].mass, 1.6);
  }
}
function part(a, b, ma, mb) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, over = a.r + b.r - d;
  if (over <= 0) return;
  const ka = over * mb / (ma + mb) / d, kb = over * ma / (ma + mb) / d;
  a.x = clamp(a.x - dx * ka, a.r, ARENA.w - a.r); a.y = clamp(a.y - dy * ka, a.r, ARENA.h - a.r);
  b.x = clamp(b.x + dx * kb, b.r, ARENA.w - b.r); b.y = clamp(b.y + dy * kb, b.r, ARENA.h - b.r);
}
