/* ============================================================================
 * mirror.js — Ayna'nın aklı. Seni kademesine göre gecikmeyle görür, tuşlarını hiç okumaz; niyetlerini puanlar ve en ağır
 * basanı seçer: yaklaş, menzilin dışında bekle, yemle, boşa giden hamleni cezalandır, kaç.
 * Ayakları kılıcından ayrıdır: hazırlanırken de toparlanırken de yer değiştirir. Yalnızca sersemleyince durur.
 * ==========================================================================*/
import { ARENA, FAIR, HERO, ROLES, TICK } from './tuning.js';
import { clamp, lineDistance, turnBy, turnTo } from './geometry.js';
import { setState, tell } from './combat.js';
import { land, prepare, pulse, slide, startWindup, steer } from './enemies.js';
import { ULTIS, WINDUP, stormReach } from './ulti.js';
import { FIELDS } from './fields.js';
import { txt } from './i18n.js';

/* Kademenin aklı. see: seni kaç saniye geriden görür • think: iki karar arası • rest: iki saldırı arasında iştahının dolma süresi • noise: kararındaki dalgınlık
 * react: gördüğü hamleye atılma olasılığı • dodge, refill: atılış hakkı ve birinin dolma süresi • care: temkin • bait, punish: yemleme ve cezalandırma isteği • chase: zincirden atılıp kaçanın peşinden hamleyle gelme olasılığı • combo: ilk kesiğe en çok kaç kesik daha bağlar • least: zincirin kesin gelen kesiği • steady: kusursuz kaçışının yavaşlatmasına ne kadar direnir • moves: bildiği hamleler */
export const MINDS = Object.freeze([
  { see: 0.45, think: 0.26, rest: 1.15, noise: 0.5, react: 0.55, dodge: 1, refill: 3.8, care: 0.35, bait: 0.1, punish: 0.3, chase: 0, combo: 0, moves: ['savur', 'cark'] },
  { see: 0.4, think: 0.23, rest: 1.06, noise: 0.42, react: 0.62, dodge: 1, refill: 3.4, care: 0.45, bait: 0.2, punish: 0.4, chase: 0.1, combo: 1, moves: ['savur', 'cark'] },
  { see: 0.35, think: 0.2, rest: 0.98, noise: 0.34, react: 0.7, dodge: 1, refill: 3, care: 0.55, bait: 0.35, punish: 0.55, chase: 0.25, combo: 1, moves: ['savur', 'cark', 'hamle'] },
  { see: 0.3, think: 0.17, rest: 0.91, noise: 0.26, react: 0.78, dodge: 2, refill: 3, care: 0.65, bait: 0.5, punish: 0.7, chase: 0.4, combo: 2, moves: ['savur', 'cark', 'hamle'] },
  { see: 0.25, think: 0.14, rest: 0.84, noise: 0.18, react: 0.86, dodge: 2, refill: 2.6, care: 0.75, bait: 0.6, punish: 0.85, chase: 0.55, combo: 2, moves: ['savur', 'cark', 'hamle', 'yargi'] },
  { see: 0.2, think: 0.12, rest: 0.78, noise: 0.12, react: 0.94, dodge: 2, refill: 2.2, care: 0.85, bait: 0.7, punish: 1, chase: 0.7, combo: 2, moves: ['savur', 'cark', 'hamle', 'yargi'] }
].map(m => Object.freeze({ ...m, least: 0, steady: 0, moves: Object.freeze(m.moves) })));
/* Yansımalar: altıncı kademeden sonra her çağın sonunda gelen Ayna. Güçten çok huyla ayrılırlar ve üç huy sırayla döner.
 * from, to: ilk ve son yansımanın aklı, arası düz uzanır • longer: bu yansımadan sonra zincire bir kesik daha eklenir • firm: bu kadar yansımada bir, zincirin kesin gelen hamlesi artar • gözü bir insanın tepkisinden hızlı olmaz */
export const HABITS = Object.freeze({
  avci: Object.freeze({ get ne() { return txt('mirror.avci.ne'); }, punish: 1.4, rest: 0.82 }),
  sabirli: Object.freeze({ get ne() { return txt('mirror.sabirli.ne'); }, bait: 1.45, punish: 1.3, refill: 0.7, rest: 0.54 }),
  hircin: Object.freeze({ get ne() { return txt('mirror.hircin.ne'); }, combo: 1, rest: 0.8, care: 0.75 })
});
export const DEEP = Object.freeze({
  count: 9, longer: 4, firm: 4, from: Object.freeze({ see: 0.195, think: 0.115, rest: 0.75, noise: 0.11, react: 0.945, refill: 2.15, care: 0.86, bait: 0.7, punish: 1.02, chase: 0.75, steady: 0.15 }),
  to: Object.freeze({ see: 0.165, think: 0.09, rest: 0.38, noise: 0.04, react: 0.97, refill: 1.7, care: 0.95, bait: 0.85, punish: 1.2, chase: 1, steady: 1 })
});
export const habitOf = i => Object.keys(HABITS)[(i - MINDS.length) % 3];
const REFLECTIONS = Array.from({ length: DEEP.count }, (_, n) => {
  const base = MINDS.at(-1), h = HABITS[habitOf(n + MINDS.length)], k = n / (DEEP.count - 1), m = { ...base };
  for (const id of Object.keys(DEEP.from)) m[id] = (DEEP.from[id] + (DEEP.to[id] - DEEP.from[id]) * k) * (h[id] || 1);
  m.combo += (h.combo || 0) + (n >= DEEP.longer ? 1 : 0); m.least = Math.floor(n / DEEP.firm); m.react = Math.min(0.97, m.react); return Object.freeze(m);
});
/* i: kademenin aklı (duel.js); yol uzarsa son yansımada kalır */
export const mindAt = i => MINDS[i] || REFLECTIONS[Math.min(REFLECTIONS.length, i - MINDS.length + 1) - 1];
export const mindOf = w => mindAt(w.plan.duel?.akil ?? 0);

/* step: atılışın boyu (dokunulmazlık vermez: yalnızca yer değiştirir) • gap: senin menzilinin ne kadar dışında beklediği • sway: çevrende dolanma payı
 * prep, back, open: hazırlanırken, kilitlenince ve toparlanırken yürüyüşünün payı • wall: bu kadar yaklaşınca duvardan uzaklaşır • lead: üstüne gelenin kaç saniye sonraki uzaklığına göre başlar • spite: yediği her darbenin iştahına eklediği • busy: hamle yaparken iştahının dolma payı */
export const FOOT = Object.freeze({ step: 168, time: 0.18, gap: 26, sway: 0.62, prep: 0.82, back: 0.34, open: 0.68, wall: 96, lead: 0.3, spite: 0.16, busy: 0.25 });
const MEMORY = 128; // saklanan an; en ağır yavaşlamada bile gecikmeye yeter

/* Kılıcının tehlikeli olduğu uzaklık: hedefe sokulma payı dahil. */
export const dangerOf = kit => kit.swing[0].reach + kit.swing[0].step + HERO.r;

function wake(w) {
  const b = mindOf(w), blank = () => ({ at: -1, x: w.hero.x, y: w.hero.y, vx: 0, vy: 0, act: 'free', t: 0, step: 0, aim: 0, strike: 0 });
  return { clock: 0, log: Array.from({ length: MEMORY }, blank), head: 0, eye: 0, goal: 'bekle', left: 0, side: w.random() < 0.5 ? -1 : 1, sideT: 1, hunger: 0.4, charges: b.dodge, refill: 0, key: '', roll: false, combo: 0, hurt: 0, scored: 0, next: 0, hp: Infinity, want: 0, lure: 0, spun: 0, same: 0, beat: -1, idle: 0 };
}

/* ==================== GÖZ ==================== */
/* Ekranda görünen her şeyi yazar; gecikmesi kadar eskisini okur. Yavaşlayınca gözü de yavaşlar: saat onun saatidir. */
function look(w, m, b, dt) {
  const h = w.hero; m.clock += dt; m.head = (m.head + 1) % MEMORY;
  const now = m.log[m.head]; now.at = m.clock; now.x = h.x; now.y = h.y; now.vx = h.vx; now.vy = h.vy; now.act = h.act; now.t = h.t; now.step = h.step; now.aim = h.aim; now.strike = h.strike;
  if (m.eye === m.head) m.eye = (m.eye + 1) % MEMORY; // bellek döndü: en eski an
  for (let next = (m.eye + 1) % MEMORY; m.eye !== m.head && m.log[next].at <= m.clock - b.see; next = (m.eye + 1) % MEMORY) m.eye = next;
  return m.log[m.eye];
}
/* Gördüğünden bu ana kadar ne olmuştur? Hamlenin kalan süresini bilir, çünkü kılıcı seninkinin aynısıdır.
 * eta: darbenin inmesine kalan süre • open: hamleden sonra açık kalınan süre */
function read(w, s, late) {
  const { swing, spin } = w.hero.kit, t = s.t + late;
  if (s.act === 'swing') { const c = swing[s.step], live = c.windup + c.active; return { eta: c.windup - t, open: live + c.recover - t, end: live + c.recover - t }; }
  if (s.act === 'spin') return { eta: spin.windup - t, open: spin.windup + spin.active + spin.recover - t, end: spin.windup + spin.active - t };
  if (s.act === 'ulti') return { eta: WINDUP - t, open: 0, end: WINDUP + ULTIS[w.hero.kit.ulti.id].live - t };
  return { eta: 9, open: 0, end: 0 };
}

/* Aynı ritim: araya DÖN, ATIL veya bir boşluk koymadan art arda kesen okunur. n: kaç kesikte • want: cezalandırma isteğine eklenen • gap: ritmi bozan boşluk (sn) • Okuduğu anda bir atılış hakkı daha kazanır. */
export const RHYTHM = Object.freeze({ n: 6, want: 0.5, gap: 0.3 });
function follow(m, b, s, dt) {
  if (s.act === 'swing') { m.idle = 0; if (s.strike !== m.beat) { m.beat = s.strike; if (++m.same === RHYTHM.n) m.charges = Math.min(b.dodge + 1, m.charges + 1); } }
  else if (s.act !== 'free' || (m.idle += dt) > RHYTHM.gap) m.same = 0;
}

/* ==================== NİYET ==================== */
/* Her niyetin puanı; en yükseği seçilir. d: gördüğü uzaklık • seen: gördüğü an • r: o hamlenin kalanı */
export const INTENTS = Object.freeze({
  yaklas: ({ m, b, d, danger, busy }) => 0.12 + 0.98 * Math.min(1.5, m.hunger) + (m.spun > 0 ? 0.2 : 0) - (busy && d < danger + 30 ? 0.6 * b.care : 0),
  bekle: ({ m, d, danger }) => 0.66 - 0.35 * m.hunger + (d < danger ? 0.12 : 0),
  yemle: ({ m, b, d, danger }) => (m.lure > 0 || d < danger - 50 || d > danger + 130 ? 0 : 0.55 * b.bait + 0.62 * Math.min(1, m.hunger + 0.35)),
  ceza: ({ m, b, d, whiff }) => (d < 250 ? (whiff ? 0.55 + 0.75 * b.punish : 0) + (m.same >= RHYTHM.n ? RHYTHM.want : 0) : 0),
  kac: ({ e, m, b, surge }) => (surge ? 1.6 * b.care + 0.4 : 0) + (m.hurt > 0 ? 0.5 + 0.5 * b.care : 0) + (m.scored > 0 ? 0.45 * b.care : 0) + (e.poise < e.poiseMax * 0.35 ? 0.3 * b.care : 0)
});
const HOLD = { yaklas: 0.5, bekle: 0.4, yemle: 0.6, ceza: 0.55, kac: 0.45 }; // sn: niyetine en çok bu kadar bağlı kalır
function decide(w, e, m, b, view) {
  let best = 'bekle', top = -1;
  for (const id of Object.keys(INTENTS)) { const v = INTENTS[id](view) + (id === m.goal ? 0.06 : 0) + b.noise * w.random(); if (v > top) { top = v; best = id; } }
  if (best !== m.goal) { m.goal = best; m.left = HOLD[best]; if (best === 'yemle') m.lure = 1.8; }
  m.next = b.think * (0.8 + 0.4 * w.random());
}
/* Niyetin istediği uzaklık. Yemlerken önce menziline girer, sonra çıkar: savuruşun havayı keser. */
function rangeFor(m, danger) {
  if (m.goal === 'yaklas' || m.goal === 'ceza') return 74;
  if (m.goal === 'yemle') return m.left > HOLD.yemle * 0.5 ? danger - 26 : danger + 60;
  return danger + (m.goal === 'kac' ? 90 : FOOT.gap);
}

/* ==================== AYAK ==================== */
/* İstediği uzaklığa yürür, orada çevrende dolanır; köşeye sıkışmadan yanına kayar. share: o anki yürüyüşün payı */
function walk(w, e, m, s, dt, want, share) {
  const dx = s.x - e.x, dy = s.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, gap = d - want, speed = Math.min(HERO.speed, ROLES.ayna.speed * w.axes.speed) * share;
  m.sideT -= dt;
  if (m.sideT <= 0) { m.side = -m.side; m.sideT = 0.9 + w.random() * 1.8; }
  const along = clamp(gap / 26, -1, 1), across = (Math.abs(gap) < 40 ? 1 : 0.4) * FOOT.sway * m.side;
  let tx = ux * along - uy * across, ty = uy * along + ux * across;
  const { wall } = FOOT, push = (at, size) => (at < wall ? 1 - at / wall : at > size - wall ? (size - at) / wall - 1 : 0), px = push(e.x, ARENA.w), py = push(e.y, ARENA.h);
  if (px || py) { tx += px * 1.3; ty += py * 1.3; if (gap < 0 && (tx * ux + ty * uy) > 0.2) { const turn = uy * px - ux * py > 0 ? 1 : -1; tx = uy * turn; ty = -ux * turn; } } // duvar dibi: üstüne değil yanından
  const n = Math.hypot(tx, ty) || 1, k = Math.min(1, n) / n * speed;
  steer(e, tx * k, ty * k, dt);
}

/* ==================== TEPKİ ==================== */
/* Gördüğü hamle ona değecek mi? Hangi yöne atılacağını da söyler. Dönen: '' veya hamlenin adı. */
function threat(w, e, s, r) {
  const { swing, spin, ulti } = w.hero.kit, d = Math.hypot(s.x - e.x, s.y - e.y);
  if (s.act === 'swing') { // üçüncü savuruşu ikincisinden okur: zincir bellidir
    const last = swing.length - 1, c = swing[last], eta = s.step === last ? r.eta : s.step === last - 1 ? r.end + c.windup : 9;
    return eta < 0.17 && eta > -c.active && d < c.reach + c.step + e.r ? 'vur' : '';
  }
  if (s.act === 'spin') return r.end > 0 && d < spin.reach + e.r + 34 ? 'don' : '';
  if (s.act !== 'ulti' || r.end <= 0) return '';
  if (ulti.id === 'yargi') return r.eta < 0.24 && r.eta > -0.05 && lineDistance(s.x, s.y, s.x + Math.cos(s.aim) * ULTIS.yargi.len, s.y + Math.sin(s.aim) * ULTIS.yargi.len, e.x, e.y) < ULTIS.yargi.half + e.r + 12 ? 'ulti' : '';
  return d < (ulti.id === 'firtina' ? stormReach(w.hero.kit) : FIELDS.siginak.r) + e.r + 20 ? 'ulti' : '';
}
/* Atılış: kısa ve gerçek bir yer değiştirme. Dokunulmazlığı yoktur, hakkı sayılıdır: her hamlenden kaçamaz. */
function hop(w, e, m, s, kind) {
  const away = Math.atan2(e.y - s.y, e.x - s.x), lane = kind === 'ulti' && w.hero.kit.ulti.id === 'yargi'; let best = away, top = -Infinity;
  for (let i = 0; i < 10; i++) {
    const a = away + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.32 * (lane ? 1.15 : 1), x = clamp(e.x + Math.cos(a) * FOOT.step, e.r, ARENA.w - e.r), y = clamp(e.y + Math.sin(a) * FOOT.step, e.r, ARENA.h - e.r);
    const far = lane ? lineDistance(s.x, s.y, s.x + Math.cos(s.aim) * ULTIS.yargi.len, s.y + Math.sin(s.aim) * ULTIS.yargi.len, x, y) : Math.min(230, Math.hypot(x - s.x, y - s.y)) + (kind === 'vur' ? 34 * Math.abs(turnTo(away, a)) : 0);
    if (far > top) { top = far; best = a; }
  }
  m.charges--; m.combo = 0; setState(e, 'hop', FOOT.time); e.shape = null; e.locked = false;
  e.vx = Math.cos(best) * FOOT.step / FOOT.time; e.vy = Math.sin(best) * FOOT.step / FOOT.time;
  tell(w, 'sicra', e.x, e.y, { a: best });
}
function react(w, e, m, b, s, r) {
  const kind = threat(w, e, s, r); if (!kind) return false;
  const key = `${kind}${s.act === 'swing' && s.step < w.hero.kit.swing.length - 1 ? s.strike + 1 : s.strike}`; // aynı hamleye bir kez zar atar
  if (key !== m.key) { m.key = key; m.roll = w.random() < b.react; }
  if (!m.roll || m.charges < 1) return false;
  m.roll = false; hop(w, e, m, s, kind); return true;
}

/* ==================== SALDIRI ==================== */
const WEIGHT = { savur: 1, cark: 0.4, hamle: 0.7, yargi: 0.3 };
/* Bu uzaklıkta işe yarayan hamlelerinden biri; hiçbiri olmazsa ''. Üstüne gelene kesiği erken başlatır: vuruş, sen menziline girerken iner. */
function pick(w, m, b, near, close) {
  const { moves } = ROLES.ayna, weigh = k => { const d = near - (moves[k].min ? 0 : close * FOOT.lead); return d >= moves[k].min && d <= moves[k].range ? WEIGHT[k] * (k === 'cark' && m.hurt > 0 ? 2.5 : 1) : 0; };
  let left = 0; for (const k of b.moves) left += weigh(k);
  left *= w.random(); for (const k of b.moves) { const v = weigh(k); if (v && (left -= v) <= 0) return k; }
  return '';
}
/* Zincirin devamı: dibindeysen bir kesik daha; atılıp kaçtıysan, ATIL'ın dolmadan, peşinden hamle. Hamlenin çizgisinden yürüyerek çıkılır. */
function chain(w, b, d) { const { min, range } = ROLES.ayna.moves.hamle; return d < 165 ? 'savur' : b.moves.includes('hamle') && d >= min && d <= range && w.random() < b.chase ? 'hamle' : ''; }
function attack(w, e, m, id, quick = 1) { e.move = ROLES.ayna.moves[id]; e.last = id; m.hunger = 0; startWindup(w, e, quick); }

/* ==================== ADIM ==================== */
export function stepMirror(w, e, dt) {
  const h = w.hero, b = mindOf(w); if (w.slow > 0) dt += (TICK - dt) * b.steady; const m = e.mind ||= wake(w), s = look(w, m, b, dt); e.rest = Infinity; // saldırı sırasını kendisi verir (enemies.js → giveTurns karışmaz)
  if (!pulse(w, e, dt)) return;
  const late = m.clock - s.at, r = read(w, s, late), px = s.x + s.vx * late, py = s.y + s.vy * late, d = Math.hypot(px - e.x, py - e.y), danger = dangerOf(h.kit);
  if (e.hp < m.hp - 1 && e.flash > 0.06) { m.hurt = 0.7; m.hunger += FOOT.spite; } m.hp = e.hp; // vuruldukça karşılık isteği artar
  follow(m, b, s, dt);
  m.hurt -= dt; m.lure -= dt; m.left -= dt; m.next -= dt; m.scored -= dt; m.spun -= dt; if (s.act === 'spin') m.spun = h.kit.spin.rest - 0.6;
  m.hunger = Math.min(1.6, m.hunger + dt / (b.rest * w.axes.rest) * (e.state === 'roam' ? 1 : FOOT.busy)); // iştah asıl yürürken dolar: iki saldırının arası mesafe oyunudur
  if (m.charges < b.dodge && (m.refill += dt) >= b.refill) { m.refill = 0; m.charges++; }
  const over = h.hp <= 0 || w.phase === 'clear', { state } = e;
  if (!over && (state === 'roam' || state === 'windup' && !e.locked || state === 'recover' && e.t > e.time * 0.5) && react(w, e, m, b, s, r)) { slide(e, dt); return; }

  if (state === 'roam' || state === 'recover') {
    const busy = s.act === 'swing' || s.act === 'spin', view = { e, m, b, d, danger, busy, whiff: busy && r.end > -0.2 && r.eta < 0 && m.hurt <= 0, surge: s.act === 'ulti' && r.end > 0 };
    if (m.next <= 0 || m.left <= 0) decide(w, e, m, b, view);
    m.want = rangeFor(m, danger); walk(w, e, m, { x: px, y: py }, dt, m.want, state === 'roam' ? 1 : FOOT.open);
    e.face = turnBy(e.face, Math.atan2(py - e.y, px - e.x), ROLES.ayna.turn * dt);
    if (state === 'recover') { if (e.t >= e.time) { const next = m.combo > 0 && !over ? chain(w, b, d) : ''; if (next) { m.combo--; attack(w, e, m, next, next === 'hamle' ? 0.3 : 0.55); } else setState(e, 'roam'); } }
    else if (!over && w.phase !== 'intro' && d <= FAIR && (m.goal === 'ceza' || m.goal === 'yaklas' && m.hunger >= 1)) { const id = pick(w, m, b, d, clamp(-(s.vx * (px - e.x) + s.vy * (py - e.y)) / (d || 1), 0, HERO.speed)); if (id) { m.combo = id === 'cark' ? 0 : b.least + Math.floor(w.random() * (b.combo - b.least + 1)); attack(w, e, m, id); } }
  } else if (state === 'windup') {
    /* Kilitlenene kadar sokulur; kilitlenince yalnızca geri çekilir: çizilen alan sana doğru kaymaz. */
    walk(w, e, m, { x: px, y: py }, dt, e.locked ? 400 : e.move.kind === 'darbe' ? 98 : e.move.kind === 'cark' ? 84 : 190, e.locked ? FOOT.back : FOOT.prep);
    prepare(w, e, dt);
    if (e.locked) { const a = Math.atan2(h.y - e.y, h.x - e.x), v = Math.max(0, e.vx * Math.cos(a) + e.vy * Math.sin(a)); e.vx -= Math.cos(a) * v; e.vy -= Math.sin(a) * v; }
  } else if (state === 'strike') {
    const hits = w.tally.hits; steer(e, 0, 0, dt); land(w, e, dt); if (w.tally.hits > hits) m.scored = 0.9; // vurdu: geri çekilip yeniden kurar
    if (e.state === 'strike' && e.t >= e.time) setState(e, 'recover', m.combo > 0 ? 0.12 : e.move.recover);
  } else if (state === 'stagger') { steer(e, 0, 0, dt); m.combo = 0; if (e.t >= e.time) { setState(e, 'roam'); m.hurt = 0.7; if (m.charges > 0 && d < danger && !over) hop(w, e, m, { x: px, y: py, aim: 0 }, 'kalk'); } }
  else if (state === 'hop' && e.t >= e.time) { e.vx *= 0.25; e.vy *= 0.25; setState(e, 'roam'); m.next = 0; m.hunger = Math.max(m.hunger, 0.7 * b.punish); }
  slide(e, dt);
}
