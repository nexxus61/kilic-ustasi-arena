/* ============================================================================
 * enemies.js — Rakiplerin aklı: yaklaşma, saldırı sırası, uyarı, vuruş, açık kalma. Her saldırı aynı yolu izler:
 * izle → kilitlen → vur → açık kal. Uyarısız darbe yoktur; uyarının çizildiği alan vurulan alanın kendisidir.
 * ==========================================================================*/
import { ARENA, FAIR, HERO, HUNT, ROLES, SPAWN, WALL_STUN } from './tuning.js';
import { ahead, clamp, lineDistance, touches, turnBy } from './geometry.js';
import { shun } from './traps.js';
import { alive, bleed, crash, hitEnemy, hitFriend, sendBack, setState, stagger, strikeHero, tell } from './combat.js';
import { RULES } from './mastery.js';
import { TRAITS, paceOf, restOf, wearTrait } from './traits.js';

/* gold: düşünce bırakacağı altın • cfg: kim olduğu; bossun hamleleri ve cüssesi bölümünden gelir (bosses.js) • trait: niteliği (traits.js) */
export function createEnemy(w, role, x, y, gold = 0, cfg = ROLES[role], trait = '') {
  const hp = cfg.hp * w.growth.hp, poise = cfg.poise * w.growth.poise, e = {
    id: ++w.ids, role, cfg, x, y, px: x, py: y, vx: 0, vy: 0, kx: 0, ky: 0, r: cfg.r, hp, hpMax: hp, poise, poiseMax: poise,
    state: 'spawn', t: 0, time: cfg.boss ? SPAWN.boss : SPAWN.time, face: Math.atan2(w.hero.y - y, w.hero.x - x), rest: 0.5 + w.random() * 0.8, side: w.random() < 0.5 ? -1 : 1, sideT: 1 + w.random() * 2,
    shape: null, lead: false, locked: false, done: false, mark: 0, blow: 0, struck: -1, iced: -99, calm: 0, flash: 0, shown: 0, broken: false, walked: 0, hopRest: 0, quick: 1,
    /* iced: son donduğu an (awaken.js) */
    tags: {}, sign: '', soft: 1, force: 1, frail: 1, haste: 1, // hâller (status.js): süreleri, son rün izi ve çarpanları
    trait: '', ward: false, mad: false, grudge: 0, tempo: 1, beatT: 0, // nitelik (traits.js) ve davul
    gold, bleed: 0, bleedBy: 0, gumus: 0, gumusBy: 0, flung: 0, floor: 0, iron: 0, faz: 1, sealT: 0, move: cfg.attack || Object.values(cfg.moves)[0], last: '', run: 0, rage: false, chain: false, fromX: x, fromY: y // last, run: son hamlesi ve kaç kez üst üste • move: yaptığı saldırı, hiç boş kalmaz: ilk hamlesinden önce sersemleyen boss da toparlanır • rage, chain: yalnızca boss • flung: Savurma ile havada
  };
  wearTrait(e, trait); return e;
}

const LINK = 0.12; // bağlı hamleden önceki nefes (sn)

/* ==================== AV ==================== */
/* Kılıcı değmeden koşup duranı sıkıştırır: w.run süreyi, w.hunt (0–1) baskıyı tutar. Dövüşen oyuncu bunu hiç görmez. */
export function stalk(w, dt) {
  const h = w.hero, landed = w.tally.landed, flees = Math.hypot(h.vx, h.vy) > HERO.speed * 0.4 && w.enemies.some(alive);
  if (landed !== w.landed) { w.run = Math.max(0, w.run - HUNT.land); w.landed = landed; }
  w.run = clamp(w.run + (flees ? dt : -dt), 0, HUNT.full);
  w.hunt = clamp((w.run - HUNT.calm) / (HUNT.full - HUNT.calm), 0, 1);
}
/* Baskının çarpanı: av yokken 1, doyunca HUNT'taki değer. */
export const urge = (w, key) => 1 + (HUNT[key] - 1) * w.hunt;
export const predictOf = w => w.axes.predict + (1 - w.axes.predict) * w.hunt;
/* Kahraman t saniye sonra nerede olur? Duvarın dışına çıkamaz. */
export function foresee(h, t) { const p = ahead(h.x, h.y, h.vx, h.vy, h.veer, t); return { x: clamp(p.x, h.r, ARENA.w - h.r), y: clamp(p.y, h.r, ARENA.h - h.r) }; }

/* ==================== SALDIRI ALANLARI ==================== */
/* Uyarının yeri, saldırının biçimine göre. Kilitlenene kadar her adımda çağrılır. */
const AIM = {
  hamle(e, h, w) { const a = e.move; aimLane(e, h, a.lock * w.axes.lock, a.strike / a.len, a.len, a.half); },
  ok(e, h, w) { const a = e.move; aimLane(e, h, a.lock * w.axes.lock, 1 / a.speed, FAIR * 1.6, a.half); },
  darbe(e, h, w, dt) {
    const a = e.move;
    e.face = turnBy(e.face, Math.atan2(h.y - e.y, h.x - e.x), e.cfg.turn * dt);
    const s = e.shape ||= { kind: 'cone', reach: a.reach, half: a.half };
    s.x = e.x; s.y = e.y; s.face = e.face;
  },
  atla(e, h, w) {
    const a = e.move, p = foresee(h, e.lead ? (a.lock * w.axes.lock + a.strike) * 0.8 : 0), s = e.shape ||= { kind: 'disc', r: a.r };
    s.x = clamp(p.x, e.r, ARENA.w - e.r); s.y = clamp(p.y, e.r, ARENA.h - e.r);
    e.face = Math.atan2(s.y - e.y, s.x - e.x);
  },
  halka(e, h, w, dt) {
    const a = e.move, s = e.shape ||= { kind: 'ring', rad: e.r, band: a.band, reach: a.reach };
    e.face = turnBy(e.face, Math.atan2(h.y - e.y, h.x - e.x), e.cfg.turn * dt); s.x = e.x; s.y = e.y;
  },
  yarik(e, h, w) {
    const a = e.move, face = Math.atan2(h.y - e.y, h.x - e.x), s = e.shape ||= { kind: 'fan', lanes: Array.from({ length: a.lanes || 3 }, () => ({ kind: 'lane', half: a.half })) };
    e.face = face; s.x = e.x; s.y = e.y;
    s.lanes.forEach((l, i) => { l.a = face + (i - (s.lanes.length - 1) / 2) * a.gap; layLane(l, e.x, e.y, a.len); });
  },
  cark(e, h, w, dt) { const s = e.shape ||= { kind: 'disc', r: e.move.r }; e.face = turnBy(e.face, Math.atan2(h.y - e.y, h.x - e.x), e.cfg.turn * dt); s.x = e.x; s.y = e.y; },
  yargi(e, h, w) { const a = e.move; aimLane(e, h, a.lock * w.axes.lock, 0, a.len, a.half); }
};
AIM.kanca = AIM.yargi; AIM.havan = AIM.atla;
AIM.yaylim = AIM.yarik; // aynı yelpaze; yer yarılmaz, her çizgiden bir ok çıkar
function layLane(l, x, y, len) { l.x = x; l.y = y; l.x2 = x + Math.cos(l.a) * len; l.y2 = y + Math.sin(l.a) * len; }
/* e.lead: bu saldırı koştuğun yere mi, varacağın yere mi? Hep aynı yöne koşanın ve daire çizenin önü kesilir, yön değiştiren kurtulur. */
/* wait: vuruşa kalan süre • slow: birim yolun süresi. Yol, varılacak yere göre ölçülür; ikinci bakış yeter. */
function aimLane(e, h, wait, slow, len, half) {
  let p = h;
  if (e.lead) for (let i = 0; i < 2; i++) p = foresee(h, wait + slow * Math.hypot(p.x - e.x, p.y - e.y));
  const a = Math.atan2(p.y - e.y, p.x - e.x);
  e.face = a;
  const s = e.shape ||= { kind: 'lane' };
  s.half = half; s.a = a; layLane(s, e.x, e.y, len);
}
/* Kilitli uyarı, itilen rakiple birlikte kayar. Atlamanın ve güllenin ineceği yer ise yerdedir, kaymaz. */
function dragShape(e) {
  const s = e.shape;
  if (e.move.kind === 'atla' || e.move.kind === 'havan') return;
  if (s.kind === 'lane') layLane(s, e.x, e.y, Math.hypot(s.x2 - s.x, s.y2 - s.y));
  else { s.x = e.x; s.y = e.y; if (s.kind === 'fan') for (const l of s.lanes) layLane(l, e.x, e.y, e.move.len); }
}

/* ==================== VURUŞ ==================== */
/* Yoldaşlar da vurulur. size: gövdenin sayılan payı */
function hurtFriends(w, e, shape, size) {
  for (const f of w.enemies) if (f !== e && alive(f) && f.struck !== e.blow && touches(shape, f.x, f.y, f.r * size)) { f.struck = e.blow; hitFriend(w, f, e, e.move.dmg); }
}
/* Ok atanın darbesini ve enini taşır: atan düşse de değişmez. */
function shoot(w, e, face) {
  const { speed, half, dmg } = e.move, x = e.x + Math.cos(face) * (e.r + 8), y = e.y + Math.sin(face) * (e.r + 8);
  w.arrows.push({ x, y, px: x, py: y, vx: Math.cos(face) * speed, vy: Math.sin(face) * speed, a: face, half, dmg, owner: e, t: 0, gone: false });
  tell(w, 'ok_at', x, y, { a: face });
}
const STRIKE = {
  /* Çizginin üstünden koşar; gövdesi yolda kime değerse onu vurur. Duvara çarparsa sersemler. */
  hamle(w, e, dt) {
    const a = e.move, v = a.len / a.strike, ox = e.x, oy = e.y;
    e.x += Math.cos(e.face) * v * dt; e.y += Math.sin(e.face) * v * dt;
    const nx = clamp(e.x, e.r, ARENA.w - e.r), ny = clamp(e.y, e.r, ARENA.h - e.r), wall = nx !== e.x || ny !== e.y;
    e.x = nx; e.y = ny;
    const path = { kind: 'lane', x: ox, y: oy, x2: nx, y2: ny, half: a.half };
    if (!e.done && strikeHero(w, path, e, a.dmg)) e.done = true;
    hurtFriends(w, e, path, 0.6);
    if (wall) { tell(w, 'duvar', e.x, e.y); stagger(w, e, WALL_STUN); }
  },
  ok(w, e) { shoot(w, e, e.face); },
  yaylim(w, e) { if (e.done) return; e.done = true; for (const l of e.shape.lanes) shoot(w, e, l.a); },
  darbe(w, e) {
    if (e.done) return;
    e.done = true;
    strikeHero(w, e.shape, e, e.move.dmg); hurtFriends(w, e, e.shape, 0.5);
    tell(w, 'yere_vur', e.x, e.y, { a: e.face, reach: e.move.reach });
  },
  /* Havadan iner: darbe yalnızca indiği anda ve çizilen dairenin içindedir. */
  atla(w, e) {
    const a = e.move, s = e.shape, k = Math.min(1, e.t / a.strike);
    e.x = e.fromX + (s.x - e.fromX) * k; e.y = e.fromY + (s.y - e.fromY) * k;
    if (k < 1 || e.done) return;
    e.done = true;
    strikeHero(w, s, e, a.dmg); hurtFriends(w, e, s, 0.5);
    tell(w, 'cakil', s.x, s.y, { r: a.r });
  },
  /* Gülle: atan yerinde kalır, darbe yalnızca düştüğü anda ve çizilen dairenin içindedir. */
  havan(w, e) {
    const a = e.move, s = e.shape; if (e.done || e.t < a.strike) return;
    e.done = true; strikeHero(w, s, { x: s.x, y: s.y, role: e.role, force: e.force }, a.dmg); hurtFriends(w, e, s, 0.5);
    tell(w, 'cakil', s.x, s.y, { r: a.r });
  },
  /* Zincir: değerse seni atanın önüne çeker. */
  kanca(w, e) {
    if (e.done) return; e.done = true; const h = w.hero, a = Math.atan2(e.y - h.y, e.x - h.x);
    if (strikeHero(w, e.shape, e, e.move.dmg) === 'hit' && h.hp > 0) { h.kx = Math.cos(a) * e.move.cek; h.ky = Math.sin(a) * e.move.cek; tell(w, 'cekti', h.x, h.y, { a }); }
    tell(w, 'yarik', e.x, e.y, { a: e.face, len: e.move.len });
  },
  /* Büyüyen halka: içinden ATIL ile geçilir. Yalnızca seni arar, yoldaşlara değmez. */
  halka(w, e) {
    const a = e.move, s = e.shape;
    if (!e.done && s.rad === e.r) tell(w, 'halka', e.x, e.y, { reach: a.reach, time: a.strike });
    s.rad = Math.min(a.reach, e.r + a.speed * e.t);
    if (!e.done && strikeHero(w, s, e, a.dmg)) e.done = true;
  },
  yarik(w, e) {
    if (e.done) return;
    e.done = true;
    strikeHero(w, e.shape, e, e.move.dmg); hurtFriends(w, e, e.shape, 0.5);
    for (const l of e.shape.lanes) tell(w, 'yarik', l.x, l.y, { a: l.a, len: e.move.len });
  },
  /* Ayna'nın DÖN'ü ve Yargı'sı: senin hamlelerinin gölgesi */
  cark(w, e) { if (e.done) return; e.done = true; strikeHero(w, e.shape, e, e.move.dmg); tell(w, 'yere_vur', e.x, e.y, { a: e.face, reach: 0 }); },
  yargi(w, e) { if (e.done) return; e.done = true; strikeHero(w, e.shape, e, e.move.dmg); tell(w, 'yarik', e.x, e.y, { a: e.face, len: e.move.len }); }
};
/* ==================== KARAR ==================== */
/* Ok yoldaşa saplanır: önü kapalıysa bekler ve yana kayar. */
function clearShot(w, e, h) {
  for (const f of w.enemies) if (f !== e && alive(f) && lineDistance(e.x, e.y, h.x, h.y, f.x, f.y) < f.r + 6) return false;
  return true;
}
function wantsAttack(w, e, dist) {
  const h = w.hero;
  if (e.rest > 0 || h.hp <= 0) return false;
  if (e.cfg.moves) return dist <= FAIR && movesFor(w, e, dist).length > 0 && (!e.cfg.hop || clearShot(w, e, h));
  return dist <= Math.min(FAIR, e.move.range) && dist >= (e.move.min || 0) && (e.move.kind !== 'ok' || clearShot(w, e, h));
}
/* Birkaç hamlesi olanın bu perdede bildiği ve bu uzaklıkta işe yarayanları; aynısını arka arkaya yapmaz (Sevgili en çok iki kez). */
export function movesFor(w, e, dist) {
  const { moves } = e.cfg, act = w.act || 99, fit = Object.keys(moves).filter(k => (moves[k].from || 1) <= act && dist >= moves[k].min && dist <= moves[k].range);
  const fresh = fit.filter(k => k !== e.last || e.run < (e.cfg.ustuste || 1));
  return fresh.length ? fresh : fit;
}
/* Saldırı sırası: aynı anda yalnızca izin verilen kadarı saldırır, iki uyarı arasında da boşluk olur. En çok bekleyen önce gelir. */
export function giveTurns(w, dt) {
  w.gap -= dt;
  if (w.gap > 0) return;
  let next = null;
  for (const e of w.enemies) if (e.state === 'roam' && e.rest < (next ? next.rest : 0.0001) && wantsAttack(w, e, Math.hypot(w.hero.x - e.x, w.hero.y - e.y))) next = e;
  if (!next || busyCount(w) >= Math.floor(w.axes.attackers + w.dice)) return;
  w.gap = w.axes.gap * urge(w, 'gap') * (0.7 + 0.6 * w.random()); w.dice = w.random();
  if (next.cfg.moves) { const list = movesFor(w, next, Math.hypot(w.hero.x - next.x, w.hero.y - next.y)); const k = pickMove(w, list, next.cfg.tart); next.run = k === next.last ? next.run + 1 : 1; next.last = k; next.move = next.cfg.moves[k]; }
  startWindup(w, next);
}
/* tart: Sevgili'nin alışkanlığına göre ağırlıkları (lover.js); ötekilerde hepsi eşittir. */
export function pickMove(w, list, tart) {
  if (!tart) return list[w.random() * list.length | 0];
  let at = w.random() * list.reduce((t, k) => t + (tart[k] || 1), 0);
  return list.find(k => (at -= tart[k] || 1) < 0) || list.at(-1);
}
const busyCount = w => { let n = 0; for (const e of w.enemies) if (e.state === 'windup' || e.state === 'strike') n++; return n; };
/* quick: izleme süresinin payı; kilit süresi hiç kısalmaz. */
export function startWindup(w, e, quick = 1) {
  setState(e, 'windup'); e.locked = e.done = false; e.shape = null; e.quick = quick; e.lead = w.random() < predictOf(w); e.blow = ++w.blows;
  tell(w, 'uyari', e.x, e.y, { role: e.role, kind: e.move.kind });
}

/* Davul: menzilindeki yoldaşlarını hızlandırır. Sersemleyen veya düşen davul susar. */
export function drum(w, dt) {
  for (const e of w.enemies) e.tempo = 1;
  for (const d of w.enemies) {
    const { beat } = d.cfg; if (!beat || !alive(d) || d.state === 'stagger') continue;
    let heard = false; for (const e of w.enemies) if (!e.cfg.beat && alive(e) && Math.hypot(e.x - d.x, e.y - d.y) < beat.r) { e.tempo = beat.speed; heard = true; }
    if ((d.beatT -= dt) <= 0 && heard) { d.beatT = beat.every; tell(w, 'davul', d.x, d.y, { r: beat.r }); }
  }
}
function roam(w, e, dist, dt) {
  const cfg = e.cfg, h = w.hero, speed = cfg.speed * w.axes.speed * urge(w, 'speed') * paceOf(e) * (e.rage ? cfg.rage.speed : 1);
  const p = foresee(h, w.hunt * Math.min(HUNT.cut, dist / speed)), a = Math.atan2(p.y - e.y, p.x - e.x); // av: peşinden değil, önüne koşar
  e.face = turnBy(e.face, a, cfg.turn * dt);
  e.sideT -= dt;
  if (e.sideT <= 0) { e.side = -e.side; e.sideT = 1.2 + w.random() * 2.2; }
  /* Sırası yaklaşan sokulur, beklemede olan çevreni sarar. */
  const lone = cfg.alone && !w.enemies.some(f => f !== e && !f.cfg.alone && alive(f)), eager = lone || e.rest < 0.5 || cfg.guard || cfg.boss, near = lone ? 0 : eager ? cfg.near : cfg.near + 40, far = lone ? cfg.alone : eager ? cfg.far : cfg.far + 40;
  let along = dist > far ? 1 : dist < near ? -0.85 : 0, across = along === 1 ? 0.25 : 0.55;
  if (cfg.guard || cfg.boss) across = 0;
  let tx = Math.cos(a) * along - Math.sin(a) * e.side * across, ty = Math.sin(a) * along + Math.cos(a) * e.side * across;
  for (const f of w.enemies) { // birbirine yapışmazlar: kuşatma kendiliğinden oluşur
    if (f === e || !alive(f)) continue;
    const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy) || 1, room = e.r + f.r + 46;
    if (d < room) { const k = (1 - d / room) * 1.5; tx += dx / d * k; ty += dy / d * k; }
  }
  const len = Math.hypot(tx, ty), k = len > 1 ? 1 / len : 1;
  if (e.x < 60 && tx < 0 || e.x > ARENA.w - 60 && tx > 0) { e.side = -e.side; tx *= 0.2; }
  if (e.y < 60 && ty < 0 || e.y > ARENA.h - 60 && ty > 0) { e.side = -e.side; ty *= 0.2; }
  const out = shun(w, e); if (out) { tx = tx * 0.35 + out.x; ty = ty * 0.35 + out.y; } // uyaran tuzaktan çekilir
  steer(e, tx * k * speed, ty * k * speed, dt);
}
/* Okçu dibine girilince geri sıçrar: karşıya, köşedeyse yer olan yana. Atışından hemen sonra veya köşede yakalanır. */
function hopAway(w, e, hop) {
  const h = w.hero, away = Math.atan2(e.y - h.y, e.x - h.x); let best = away, far = 0;
  for (const turn of [0, 0.7, -0.7, 1.3, -1.3]) {
    const a = away + turn * e.side, x = clamp(e.x + Math.cos(a) * hop.dist, e.r, ARENA.w - e.r), y = clamp(e.y + Math.sin(a) * hop.dist, e.r, ARENA.h - e.r), d = Math.hypot(x - h.x, y - h.y);
    if (d > far + 12) { far = d; best = a; }
  }
  setState(e, 'hop', hop.time); e.hopRest = hop.rest; e.vx = Math.cos(best) * hop.dist / hop.time; e.vy = Math.sin(best) * hop.dist / hop.time;
  tell(w, 'sicra', e.x, e.y, { a: best });
}
export function steer(e, tx, ty, dt) { const k = 1 - Math.exp(-9 * dt); e.vx += (tx - e.vx) * k; e.vy += (ty - e.vy) * k; }

/* ==================== ADIM ==================== */
/* Her rakibin ortak saati: denge, doğuş, ölüm, kanama. Dönen: bu adımda davranabilir mi */
export function pulse(w, e, dt) {
  e.t += dt; e.flash = Math.max(0, e.flash - dt); e.rest -= e.state === 'roam' ? (e.tempo > 1 ? dt * ROLES.davulcu.beat.rest : dt) : 0; e.hopRest -= dt; e.grudge -= dt;
  if (e.calm > 0) { e.calm -= dt; if (e.calm <= 0) e.poise = e.poiseMax; }
  if (e.state === 'spawn') { if (e.t >= e.time) setState(e, 'roam'); return false; }
  if (e.state === 'dead') { slide(e, dt); return false; }
  bleed(w, e, dt);
  return e.state !== 'dead';
}
/* Hazırlık: izle, kilitlen, vuruşa geç. Ayna da aynı yoldan geçer; uyarısız darbe böyle imkânsız kalır. */
export function prepare(w, e, dt) {
  const track = e.move.track * w.axes.track * e.quick, lock = e.move.lock * w.axes.lock;
  e.time = track + lock;
  if (!e.locked) {
    AIM[e.move.kind](e, w.hero, w, dt);
    if (e.t >= track) { e.locked = true; tell(w, 'kilit', e.x, e.y, { role: e.role, kind: e.move.kind }); }
  } else dragShape(e);
  if (e.t >= e.time) { setState(e, 'strike', e.move.strike || 0); e.fromX = e.x; e.fromY = e.y; tell(w, 'saldiri', e.x, e.y, { role: e.role, kind: e.move.kind }); }
}
export const land = (w, e, dt) => STRIKE[e.move.kind](w, e, dt);
/* dt: rakibin zamanı; kusursuz kaçınmadan sonra yavaşlar. */
export function stepEnemy(w, e, dt) {
  const cfg = e.cfg, h = w.hero, dist = Math.hypot(h.x - e.x, h.y - e.y);
  if (!pulse(w, e, dt)) return;
  if (cfg.rage && !e.rage && e.hp <= e.hpMax * cfg.rage.at) { e.rage = true; tell(w, 'ofke', e.x, e.y); }
  if (e.trait === 'ofkeli' && !e.mad && e.hp <= e.hpMax * TRAITS.ofkeli.at) { e.mad = true; tell(w, 'kizdi', e.x, e.y); }

  if (cfg.hop && dist < cfg.hop.near && e.hopRest <= 0 && (e.state === 'roam' || e.state === 'windup' && !e.locked)) hopAway(w, e, cfg.hop);
  if (e.state === 'roam') roam(w, e, dist, dt);
  else if (e.state !== 'hop') steer(e, 0, 0, dt);
  if (e.state === 'recover' && e.move.sonra && e.t >= LINK && h.hp > 0 && dist < e.move.range * (cfg.takip || 1)) { e.move = cfg.moves[e.move.sonra]; startWindup(w, e); } // bağlı hamle: yine uyarıyla gelir
  if (e.state === 'windup') prepare(w, e, dt);
  if (e.state === 'strike') {
    land(w, e, dt);
    if (e.state === 'strike' && e.t >= e.time) {
      if (!e.move.sonra) bindNext(w, e);
      setState(e, 'recover', e.move.recover * (e.chain && !e.move.sonra ? 0.35 : 1));
    }
  } else if (e.state === 'recover' && e.t >= e.time) { if (e.move.sonra) bindNext(w, e); backToRoam(w, e, 1); } // devamı gelmeyen bağlı hamle de tek hamle sayılır
  else if (e.state === 'stagger' && e.t >= e.time) backToRoam(w, e, 0.35);
  else if (e.state === 'hop' && e.t >= e.time) { e.vx = e.vy = 0; if (w.phase === 'fight' && dist <= FAIR && busyCount(w) <= Math.floor(w.axes.attackers) && clearShot(w, e, h)) startWindup(w, e, cfg.hop.quick); else { setState(e, 'roam'); e.rest = Math.min(e.rest, 0.1); } }
  slide(e, dt);
  if (e.flung > 0) { e.flung -= dt; if (e.flung > 0 && (e.x <= e.r || e.y <= e.r || e.x >= ARENA.w - e.r || e.y >= ARENA.h - e.r)) crash(w, e); }
}
/* Öfkeliyken bazen, İki Vuruşlu'da hep ikinci hamle hemen gelir; ikincisinden sonra hep açık kalır. */
function bindNext(w, e) { e.chain = e.rage && !e.chain && w.random() < e.cfg.rage.combo || e.trait === 'ikili' && !e.chain; }
function backToRoam(w, e, share) { setState(e, 'roam'); e.rest = e.chain ? 0 : e.move.rest * w.axes.rest * urge(w, 'rest') * share * restOf(e) * (e.rage ? e.cfg.rage.rest : 1) * (0.8 + 0.4 * w.random()); }
export function slide(e, dt) {
  if (e.state === 'strike' && e.move.kind === 'atla') return; // havadayken itilmez
  const fade = Math.exp(-7 * dt);
  e.x = clamp(e.x + (e.vx + e.kx) * dt, e.r, ARENA.w - e.r); e.y = clamp(e.y + (e.vy + e.ky) * dt, e.r, ARENA.h - e.r);
  e.kx *= fade; e.ky *= fade; e.walked += Math.hypot(e.vx, e.vy) * dt;
}

/* ==================== OKLAR ==================== */
export function stepArrows(w, dt) {
  const h = w.hero;
  for (const m of w.arrows) {
    if (m.gone) continue;
    const ox = m.x, oy = m.y;
    m.t += dt; m.x += m.vx * dt; m.y += m.vy * dt;
    const path = { kind: 'lane', x: ox, y: oy, x2: m.x, y2: m.y, half: m.half };
    if (m.back) { // Siper Dönüş ile geri giden ok artık senindir
      for (const f of w.enemies) if (alive(f) && touches(path, f.x, f.y, f.r)) { m.gone = true; hitEnemy(w, f, { dmg: h.kit.base.dmg * RULES.back.dmg, poise: 20, push: 160, x: ox, y: oy, kind: 'ok' }); break; }
    } else {
      const hit = strikeHero(w, path, m.owner, m.dmg);
      if (hit === 'siper') { sendBack(w, m); continue; }
      if (hit) { m.gone = true; continue; }
    }
    if (!m.back) for (const f of w.enemies) if (f !== m.owner && alive(f) && touches(path, f.x, f.y, f.r * 0.8)) { m.gone = true; hitFriend(w, f, { x: ox, y: oy }, m.dmg); break; }
    if (!m.gone && (m.x < 0 || m.y < 0 || m.x > ARENA.w || m.y > ARENA.h)) { m.gone = true; tell(w, 'ok_sap', clamp(m.x, 0, ARENA.w), clamp(m.y, 0, ARENA.h), { a: m.a }); }
  }
}
/* Gövdeler iç içe geçmez; ağır olan daha az kayar. ATIL sırasında kahraman aralarından geçer. */
export function separate(w) {
  const { enemies, hero: h } = w;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!alive(e) || e.state === 'strike') continue;
    for (let j = i + 1; j < enemies.length; j++) { const f = enemies[j]; if (alive(f) && f.state !== 'strike' && part(e, f, e.cfg.mass, f.cfg.mass)) { if (e.flung > 0) crash(w, e, f); else if (f.flung > 0) crash(w, f, e); if (!alive(e)) break; } }
    if (h.act !== 'dash' && h.hp > 0 && alive(e)) part(e, h, e.cfg.mass, 1.6);
  }
}
function part(a, b, ma, mb) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.01, over = a.r + b.r - d;
  if (over <= 0) return false;
  const ka = over * mb / (ma + mb) / d, kb = over * ma / (ma + mb) / d;
  a.x = clamp(a.x - dx * ka, a.r, ARENA.w - a.r); a.y = clamp(a.y - dy * ka, a.r, ARENA.h - a.r);
  b.x = clamp(b.x + dx * kb, b.r, ARENA.w - b.r); b.y = clamp(b.y + dy * kb, b.r, ARENA.h - b.r);
  return true;
}
