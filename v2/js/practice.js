/* ============================================================================
 * practice.js — Menüdeki canlı sahneler: ana menünün salonu, Demirci'nin örsü, Ustalık kurallarının ve rakiplerin gösterimi,
 * portreler. Hepsi savaşın kendi motorunu ve çizimini koşturur; ayrı bir önizleme çizimi yoktur.
 * ==========================================================================*/
import { ARENA, EVOLVED, HERO, ROLES, TICK, TRAPS, axesAt } from './core/tuning.js';
import { TAU } from './core/geometry.js';
import { createBattle, step } from './core/battle.js';
import { createEnemy } from './core/enemies.js';
import { setState } from './core/combat.js';
import { areaOf } from './core/ground.js';
import { createTraps } from './core/traps.js';
import { kitOf } from './core/forge.js';
import { withRules } from './core/mastery.js';
import { REACTIONS } from './core/runes.js';
import { isCharm } from './core/charms.js';
import { dressed } from './core/costumes.js';
import { drawEnemy, drawHero } from './view/figures.js';
import { drawTrap } from './view/snares.js';
import { createScene } from './view/scene.js';
import { drawPiece } from './view/styles.js';
import { sharpen } from './view/kit.js';
import { drawSeal } from './view/badges.js';

export const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NONE = Object.freeze({ top: 0, left: 0, right: 0, bottom: 0 });

/* ==================== KAYDIN HÂLİ ==================== */
/* Sahne takımı her karede kurup metne çevirmez: kayıt her yazılışında bir artan sayaca bakar, ancak o değişince yeniden okur. */
let count = 0;
export const renew = () => { count++; }, edition = () => count;
export function watchKit(kit) { let at = -1, text = ''; return () => { if (at !== count) { at = count; text = JSON.stringify(kit()); } return text; }; }

/* ==================== SAHNE ==================== */
/* Tuvali her karede çizer. advance(dt, scene): dünyayı ilerletir ve döndürür • inset(): ekranda örtülü pay • lazy: kahraman dururken seyrek çizilir
 * onFrame(ms): kare süresi • shaky: sarsıntı da oynar • time: { k: son iki adımın arası, rate: efektlerin hızı }, ağır çekimde sahne değiştirir
 * Dönen işlev sahneyi kapatır ve belleğini bırakır. */
export function runScene(canvas, quality, { view, focus, inset = () => NONE, lazy = false, onFrame, shaky = false, time = { k: 1, rate: 1 } }, advance) {
  const scene = createScene(canvas, { calm: !shaky, view, focus, floor: () => ({ amblem: w?.hero.kit.style?.amblem, cag: w?.plan.cag }) });
  let raf = 0, last = 0, size = '', w = null; const ground = () => `${w?.hero.kit.style?.amblem}${w?.plan.cag}`; // zemini değiştiren iki şey
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const p = quality.profile(), ms = last ? t - last : 0;
    if (lazy && last && ms < 1000 / (w?.hero.act === 'free' ? p.menuFps : p.body ? 60 : 30) - 4) return;
    last = t; onFrame?.(ms);
    const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return;
    const ratio = quality.pixelRatio(cw, ch, window.devicePixelRatio || 1), i = inset(), now = [cw, ch, ratio, p.id, i.top, i.left, i.right, i.bottom, ground()].join();
    if (now !== size) { size = now; scene.resize(cw, ch, i, ratio, p); }
    const dt = Math.min(0.1, ms / 1000);
    const old = ground(); w = advance(dt, scene); if (ground() !== old) return; // yeni zemin önce kurulur
    scene.draw(w, time.k, dt * time.rate);
  }
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); scene.release(); };
}
function stepAll(w, tick, debt, scene) { while (debt >= TICK) { debt -= TICK; tick(); for (const e of w.events) scene.react(e); w.events.length = 0; } return debt; }

/* ==================== SALON ==================== */
/* Kahraman arenanın ortasında, kuşandığı kılıçla talim yapar. [sn, hamle, süre veya x, y] */
const FORM = { len: 12, cues: [[1, 'vur', 1.1], [3.4, 'don'], [5.6, 'atil', 1, -0.35], [6.1, 'vur', 0.5], [7.6, 'atil', -1, 0.35], [8.1, 'vur', 1.1], [10.2, 'don']] };
const HOME = Object.freeze({ x: ARENA.w / 2, y: ARENA.h / 2 });
/* kit(): güncel takım • inset(): başlığın ve menünün örttüğü pay */
export function runHall(canvas, quality, kit, { view = 330, inset, onFrame, lazy = true } = {}) {
  const still = calm(), worn = watchKit(kit); let w = null, seen = '', t = 0, debt = 0, next = 0, until = 0; const hand = { x: 0, y: 0, act: '', hold: 0 };
  const input = { move: () => hand, held: a => a === 'vur' && t < hand.hold, consume(a) { if (a !== hand.act) return false; hand.act = ''; return true; } };
  function tick() {
    if (t >= FORM.len) { t = next = until = hand.hold = 0; }
    const cue = FORM.cues[next], h = w.hero;
    if (cue && t >= cue[0]) { next++; if (cue[1] === 'vur') hand.hold = t + cue[2]; else { hand.act = cue[1]; hand.x = cue[2] || 0; hand.y = cue[3] || 0; until = t + 0.12; } }
    if (t >= until) { // hamleler arasında ağır adımla yerine döner
      const dx = HOME.x - h.x, dy = HOME.y - h.y, d = Math.hypot(dx, dy); hand.act = '';
      const k = d > 5 && h.act === 'free' && t > hand.hold ? 0.5 : 0; hand.x = k * dx / (d || 1); hand.y = k * dy / (d || 1);
    }
    step(w, input); t += TICK;
  }
  return runScene(canvas, quality, { view, focus: HOME, inset, lazy, onFrame }, (dt, scene) => {
    const now = worn();
    if (now !== seen) { seen = now; w = createBattle({ kit: kit() }); w.phase = 'resim'; w.events.length = 0; Object.assign(w.hero, { x: HOME.x, y: HOME.y, px: HOME.x, py: HOME.y, face: -0.5 }); t = next = until = hand.hold = debt = 0; }
    debt = still ? 0 : stepAll(w, tick, debt + dt, scene);
    return w;
  });
}

/* ==================== KURAL GÖSTERİMİ ==================== */
/* put: [rol, dx, dy, ek] kahramana göre • ek.vur: gösterim başında saldırıya başlar • ek.gec: bu saniyede başlar • ek.hp: canı • ek.kirik: kalkanı yoktur • can: kahramanın başlangıç canı (pay) • dolu: ulti hazırdır • kalkan: başlangıç kalkanı (pay) • play: [sn, hamle, x, y] • hold: VUR'un basılı olduğu aralık
 * Süreler takıma göre değişebilir: işlev verilirse kit ile çağrılır. */
const H = 'hamleci', K = 'kalkanli', O = 'okcu', B = 'bekci', A = 'ayna', M = 'mizrakci', D = 'davulcu', C = 'akinci', Z = 'kancaci', V = 'havanci', N = id => EVOLVED[id];
const circle = (n, d, role = H) => Array.from({ length: n }, (_, i) => [role, Math.cos(i / n * TAU + 0.35) * d, Math.sin(i / n * TAU + 0.35) * d]);
const HIT = ROLES[K].attack.track * axesAt(0).track + ROLES[K].attack.lock * axesAt(0).lock; // kalkanlının darbesinin indiği an
const chain = (kit, extra = 0) => 0.2 + kit.swing.reduce((t, s) => t + s.windup + s.active + s.recover, 0) - kit.swing.at(-1).recover + extra; // zincirin son savuruşunun bittiği an
const fell = kit => (kit.swing.length > 2 ? 0.2 : chain(kit)), three = kit => [0.2, chain(kit)], guard = [[K, 92, 0, { vur: true }]];
export const DEMOS = Object.freeze({
  yay: { len: k => chain(k, 0.9), hold: three, put: [[H, 78, 0], [H, -34, -76], [H, -34, 76], [H, -82, 0]] },
  saplama: { len: k => chain(k, 0.9), hold: three, put: [[H, 84, 0], [H, 152, 0], [H, 190, 0]] },
  acik: { len: k => chain(k, 0.9), hold: three, put: [[H, 80, 0, { sersem: true }]] },
  ritim: { len: () => 4.3, hold: () => [0.2, 4], put: [[B, 96, 0]] },
  bicme: { len: k => fell(k) + 1.5, hold: k => [0.2, fell(k) + 0.6], put: [[H, 74, -8, { hp: k => (k.swing.length > 2 ? 1 : k.base.dmg * 2) }], [H, 104, 62]] }, // iki vuruşlu zincirde ikinciyle düşer: ilkiyle düşseydi sıradaki zaten son vuruş olurdu
  belkir: { len: k => chain(k, 1.3), hold: three, put: [[B, 96, 0, { denge: k => k.swing.slice(0, -1).reduce((t, s) => t + s.poise, 0) + k.swing.at(-1).poise * 1.25 }]] },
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

/* ==================== RAKİP VE TUZAK TANITIMI ==================== */
/* Rakip saldırır, kahraman doğru cevabı verir. 'yuru': bu yöne kısa yürüyüş. */
const LOCK = ({ track, lock }) => track * axesAt(0).track + lock * axesAt(0).lock; // uyarının başından vuruşa
const first = (role, id) => LOCK(ROLES[role].moves[id || Object.keys(ROLES[role].moves)[0]]);
const slash = LOCK(ROLES[B].moves.savur), thrust = LOCK(ROLES[A].moves.hamle);
export const MEET = Object.freeze({
  hamleci: { len: () => 2.9, play: [[0.5, 'yuru', 0.1, 1, 0.3]], hold: () => [LOCK(ROLES[H].attack) + 0.25, 2.1], put: [[H, 186, 0, { vur: true, hp: 36 }]] },
  okcu: { len: () => 3.1, play: [[0.72, 'yuru', 0, 1, 0.28], [1.3, 'atil', 1, -0.36]], hold: () => [1.5, 2.4], put: [[O, 212, 0, { vur: true, hp: 36 }]] },
  kalkanli: { len: () => 3.1, play: [[HIT - 0.12, 'atil', 1, 0.1]], hold: () => [HIT + 0.12, 2.5], put: [[K, 92, 0, { vur: true, hp: 36 }]] },
  mizrakci: { len: () => 3, play: [[0.62, 'yuru', 0.1, 1, 0.3], [LOCK(ROLES[M].attack) + 0.12, 'atil', 1, -0.45]], hold: () => [LOCK(ROLES[M].attack) + 0.32, 2.4], put: [[M, 176, 0, { vur: true, hp: 36 }]] },
  davulcu: { len: () => 3.2, play: [[0.3, 'yuru', -1, 0, LOCK(ROLES[D].attack) - 0.3], [LOCK(ROLES[D].attack) + 0.2, 'atil', 1, 0]], hold: () => [LOCK(ROLES[D].attack) + 0.4, 2.7], put: [[D, 92, 0, { vur: true, hp: 36 }], [H, 172, -104], [H, 172, 104]] },
  akinci: { len: () => 3, play: [[0.7, 'yuru', -0.2, 1, LOCK(ROLES[C].attack) + ROLES[C].attack.strike - 0.72], [LOCK(ROLES[C].attack) + 0.5, 'atil', 0.1, -1]], hold: () => [LOCK(ROLES[C].attack) + 0.55, 2.5], put: [[C, 205, 0, { vur: true, hp: 36 }]] },
  kancaci: { len: () => 3, play: [[0.5, 'yuru', 0.1, 1, 0.34], [LOCK(ROLES[Z].attack) + 0.16, 'atil', 1, -0.4]], hold: () => [LOCK(ROLES[Z].attack) + 0.36, 2.5], put: [[Z, 190, 0, { vur: true, hp: 36 }]] },
  havanci: { len: () => 3.1, play: [[0.5, 'yuru', 0.55, 1, 0.55], [LOCK(ROLES[V].attack) + 0.3, 'atil', 0.9, -0.45]], hold: () => [LOCK(ROLES[V].attack) + 0.5, 2.6], put: [[V, 214, 0, { vur: true, hp: 36 }]] },
  hamleci_y: { len: () => 3.4, play: [[0.5, 'yuru', 0.1, 1, 0.3], [first(N(H)) + 1.3, 'atil', -0.7, -0.6]], hold: () => [first(N(H)) + 1.5, 3], put: [[N(H), 178, 0, { vur: true, hp: 50 }]] },
  okcu_y: { len: () => 3.1, play: [[0.7, 'yuru', 0.4, 1, 0.24], [1.35, 'atil', 1, -0.36]], hold: () => [1.55, 2.5], put: [[N(O), 212, 0, { vur: true, hp: 36 }]] },
  mizrakci_y: { len: () => 3, play: [[0.6, 'yuru', 0, 1, 0.19], [first(N(M)) + 0.14, 'atil', 1, -0.3]], hold: () => [first(N(M)) + 0.34, 2.5], put: [[N(M), 170, 0, { vur: true, hp: 36 }]] },
  kalkanli_y: { len: () => 3.2, play: [[0.6, 'yuru', 0.1, 1, 0.36], [first(N(K), 'kosu') + 0.42, 'atil', -0.7, -0.5]], hold: () => [first(N(K), 'kosu') + 0.62, 2.8], put: [[N(K), 184, 0, { vur: true, move: 'kosu', hp: 36 }]] },
  akinci_y: { len: () => 3.9, play: [[0.6, 'yuru', -0.2, 1, 0.8], [first(N(C)) + 0.95, 'atil', -0.3, 1], [first(N(C)) + 1.75, 'atil', 0.3, -1]], hold: () => [first(N(C)) + 1.9, 3.5], put: [[N(C), 205, 0, { vur: true, hp: 40 }]] },
  davulcu_y: { len: () => 3.2, play: [[first(N(D)) + 0.2, 'atil', 1, 0.1]], hold: () => [first(N(D)) + 0.55, 2.8], put: [[N(D), 178, 0, { vur: true, hp: 36 }], [H, 236, -110], [H, 236, 110]] },
  kancaci_y: { len: () => 3.4, play: [[0.5, 'yuru', 0.1, 1, 0.34], [first(N(Z)) + 1.2, 'atil', 1, -0.4]], hold: () => [first(N(Z)) + 1.4, 3], put: [[N(Z), 176, 0, { vur: true, hp: 40 }]] },
  havanci_y: { len: () => 3.8, play: [[0.5, 'yuru', 0.3, 1, 0.55], [first(N(V)) + 0.85, 'atil', 1, -0.5], [first(N(V)) + 1.5, 'atil', 0.8, -0.5]], hold: () => [first(N(V)) + 1.7, 3.4], put: [[N(V), 214, 0, { vur: true, hp: 36 }]] },
  bekci: { len: () => 3.2, play: [[0.4, 'yuru', -1, 0.12, slash - 0.4], [slash + 0.2, 'atil', 1, -0.08]], hold: () => [slash + 0.4, 2.7], put: [[B, 128, 0, { vur: true, move: 'savur' }]] },
  ayna: { len: () => 2, play: [[thrust - 0.34, 'yuru', 0.15, 1, 0.34]], hold: () => [thrust + 0.2, 1.6], put: [[A, 196, 0, { vur: true, move: 'hamle' }]] },
  diken: { len: () => 3, play: [[0.6, 'yuru', -1, 0, 0.4], [1.5, 'atil', 1, 0]], hold: () => [1.75, 2.5], put: [[H, 98, 0, { hp: 90 }]], traps: [['diken', 52, 0, 0, 0.35]] },
  buz: { len: () => 3.7, play: [[0.9, 'yuru', 0.1, 1, 0.3]], hold: () => [LOCK(ROLES[H].attack) / TRAPS.buz.slow + 0.45, 3], put: [[H, 178, 0, { vur: true, hp: 60 }]], traps: [['buz', 178, 0]] },
  yildirim: { len: () => 3, play: [[0.4, 'yuru', 1, 0, 0.95], [1.7, 'atil', -1, -0.1]], hold: () => [1.95, 2.6], put: [[H, 26, -66, { hp: 90 }], [H, 34, 70, { hp: 90 }]], traps: [['yildirim', 80, 0, 0, 0.1]] },
  ates: { len: () => 3, play: [[1.1, 'don']], put: [[H, 92, 0, { hp: 90 }]], traps: [['ates', 158, -190, Math.PI / 2, 0.35]] }
});

/* ==================== TEPKİME GÖSTERİMİ ==================== */
/* İlk savuruş birinci elementin izini bırakır, ikincisi tepkimeyi doğurur. */
const twice = (more = 1.5) => k => 0.3 + k.swing[0].windup + k.swing[0].active + k.swing[0].recover + k.swing[1].windup + k.swing[1].active + more, both = k => [0.3, twice(-0.02)(k)];
const lateFor = k => Math.max(0.32, both(k)[1] - 0.12); // duman, saldırı kilitlenmeden çıkmalı: ağır savuruşta rakip de geç başlar
const swarm = d => [[H, d, 66], [H, d, -66]];
export const SHOWS = Object.freeze({
  buhar: { len: twice(), hold: both, put: [[H, 78, 0], ...swarm(150)] },
  kivilcim: { len: twice(), hold: both, put: [[H, 78, 0], [H, 210, 96], [H, 226, -84]] },
  erime: { len: twice(1.9), hold: k => [0.3, twice(0.8)(k)], put: [[K, 88, 0]] },
  koz: { len: twice(2.4), hold: both, put: [[H, 84, 0], [H, 118, 48], [H, 122, -44]] },
  kirilma: { len: twice(), hold: both, put: [[B, 98, 0, { denge: k => k.swing[0].poise * 1.3 + k.swing[1].poise * 1.3 + 40 }]] },
  kiragi: { len: twice(2), hold: both, play: [[1.45, 'atil', -0.3, 1]], put: [[K, 92, 0, { kirik: true, vur: true }]] },
  sis: { len: twice(1.8), hold: both, put: [[H, 78, 0], [H, 150, 92, { gec: lateFor }], [H, 150, -92, { gec: lateFor }]] },
  miknatis: { len: twice(), hold: both, put: [[B, 100, 0], [H, 214, 128], [H, 214, -128], [H, 286, 10]] },
  cakim: { len: twice(1.6), hold: both, at: [330, 500], play: [[0.05, 'atil', 1, 0], [1.02, 'atil', -0.2, 1], [1.3, 'atil', -0.2, -1]], put: [[H, 262, 0], [H, 300, 60]] },
  curume: { len: twice(1.9), hold: both, put: [[H, 78, 0], ...swarm(120)] }
});

/* ==================== TILSIM VE ULTİ GÖSTERİMİ ==================== */
export const BOONS = Object.freeze({
  muska: { len: () => HIT + 1.3, hold: () => [HIT + 0.3, HIT + 0.9], put: guard },
  tuy: { can: 0.6, len: () => HIT + 1.5, play: [[HIT - 0.06, 'atil', 1, 0.12]], hold: () => [HIT + 0.05, HIT + 0.6], put: guard },
  kan: { can: 0.6, len: () => 2, hold: () => [0.3, 1.3], put: [[H, 76, -10, { hp: 1 }], [H, 104, 56, { hp: 1 }]] },
  cark: { len: () => 1.8, play: [[0.4, 'don']], put: circle(5, 92) },
  nefes: { can: 0.3, len: () => HIT + 1.7, hold: () => [HIT + 0.35, HIT + 1.2], put: guard },
  firtina: { dolu: true, len: () => 3.3, play: [[0.3, 'ulti'], [0.9, 'yuru', 1, 0, 1.4]], put: [...circle(5, 104), [H, 260, 40], [H, 300, -50]] },
  yargi: { dolu: true, at: [330, 500], len: () => 2.1, play: [[0.4, 'ulti']], put: [[K, 96, 0], [H, 176, 12], [H, 248, -10], [H, 318, 8]] },
  siginak: { dolu: true, can: 0.6, len: () => 4.9, play: [[0.3, 'ulti']], put: [[O, 220, -70, { vur: true }], [O, -190, 110, { gec: 0.7 }], [H, 112, 62, { gec: 1.2 }]] }
});

/* ==================== KOSTÜM GÖSTERİMİ ==================== */
/* Her kostüm kendi hamlesini yapar. */
const weak = n => k => k.swing.slice(0, n).reduce((t, s) => t + s.poise, 0) * 0.98;
export const GUISES = Object.freeze({
  kizil: { len: k => chain(k, 1.1), hold: three, put: [[H, 84, 0], [H, 176, 24], [H, 232, -14]], at: [350, 500] },
  gece: { len: () => HIT + 2, play: [[HIT - 0.06, 'atil', 1, 0.12]], hold: () => [HIT + 0.05, HIT + 1.3], put: guard },
  dag: { len: k => chain(k, 1.2), hold: three, put: [[H, 84, 0, { denge: weak(2) }], [H, 118, 78], [H, 118, -78]] },
  simya: { len: () => 4.8, hold: () => [0.2, 4], put: [[B, 98, 0], [H, 176, 84], [H, 176, -84]] },
  kaftan: { len: () => 3.6, play: [[0.4, 'don'], [2.6, 'don']], hold: () => [0.7, 2.5], put: circle(5, 92) },
  sur: { kalkan: 0.08, len: () => HIT + 1.5, hold: () => [HIT + 0.4, HIT + 1], put: [...guard, [H, -70, 60], [H, -64, -70]] }
});

/* Gösterimin dünyası: rakipler yerinde durur, yalnızca betikteki saldırıyı yapar. traps: [tür, dx, dy, yön, ilk bekleyiş] */
function perform(demo, kit, rules = []) {
  const w = createBattle({ kit: { ...withRules(kit, rules), crit: demo.kritik ? 1 : 0 }, seed: 5 }), h = w.hero, [x, y] = demo.at || [420, 500];
  w.phase = 'resim'; w.axes = { ...axesAt(0), speed: 0 }; w.events.length = 0;
  Object.assign(h, { x, y, px: x, py: y, face: 0, hp: h.hpMax * (demo.can || 1), ult: demo.dolu ? 1 : 0, shield: h.hpMax * (demo.kalkan || 0), yuk: demo.yuk ? kit.pasif?.yuk || 0 : 0 });
  const late = []; if (demo.cag) w.plan = { ...w.plan, cag: demo.cag };
  for (const [role, dx, dy, more = {}] of demo.put) {
    const e = createEnemy(w, role, x + dx, y + dy, 0, more.chief), poise = more.denge?.(kit) || 4000, hp = typeof more.hp === 'function' ? more.hp(kit) : more.hp;
    Object.assign(e, { hp: hp || 4000, hpMax: hp > 1 ? hp : 4000, poise, poiseMax: poise, face: Math.atan2(-dy, -dx) });
    if (more.move) e.move = e.cfg.moves[more.move]; if (more.faz === 2) { e.faz = 2; e.rage = true; e.sealT = 0.4; }
    if (more.kirik) e.broken = true; if (more.gec) late.push([typeof more.gec === 'function' ? more.gec(kit) : more.gec, e]);
    setState(e, more.sersem ? 'stagger' : more.vur ? 'windup' : 'roam', 99); if (more.vur) e.blow = ++w.blows;
    w.enemies.push(e);
  }
  w.traps = createTraps((demo.traps || []).map(([kind, dx, dy, a = 0]) => ({ kind, x: x + dx, y: y + dy, area: areaOf(kind, { x: x + dx, y: y + dy, a }) }))); w.traps.forEach((t, i) => { t.wait = demo.traps[i][4] || 0; });
  const len = demo.len(kit), hold = demo.hold?.(kit), hand = { x: 0, y: 0, act: '' };
  let t = 0, next = 0, until = 0;
  /* avla: bu andan sonra kahraman rakibin yanına yürür */
  const chase = () => { const e = w.enemies[0]; if (!e) return { x: 0, y: 0 }; const dx = e.x - h.x, dy = e.y - h.y, d = Math.hypot(dx, dy); return d > h.r + e.r + 26 && e.state !== 'dead' ? { x: dx / d, y: dy / d } : { x: 0, y: 0 }; };
  const input = { move: () => (demo.avla && t >= demo.avla && !hand.act ? chase() : { x: hand.x, y: hand.y }), held: a => a === 'vur' && !!hold && t >= hold[0] && t < hold[1], consume(a) { if (a === 'vur' || a !== hand.act) return false; hand.act = ''; return true; } };
  return {
    w, len, done: () => t >= len,
    tick() {
      const cue = demo.play?.[next];
      if (cue && t >= cue[0]) { hand.act = cue[1]; hand.x = cue[2] || 0; hand.y = cue[3] || 0; next++; until = t + (cue[4] || 0.12); }
      while (late.length && t >= late[0][0]) { const [, e] = late.shift(); setState(e, 'windup', 99); e.blow = ++w.blows; }
      step(w, input); t += TICK;
      if (t >= until) hand.act = ''; // geç kalan basış saklanmaz: kural yoksa hamle gelmez
      if (!hand.act) hand.x = hand.y = 0;
    }
  };
}
export const rehearse = (id, kit, on) => perform(DEMOS[id], kit, on ? [id] : []);
export const meeting = (role, kit = kitOf()) => perform(MEET[role], kit);

/* Gösterimleri art arda oynatır. pick(): { id, kit(), power, tag } neyin gösterildiği; değişince baştan başlar • make(pick(), tur): sıradaki gösterim • rounds: hareketi azalt tercihinde kaç tur sonra durur */
function runShow(canvas, quality, pick, make, rounds, view = 400) {
  const once = calm(), worn = watchKit(() => pick().kit()); let run = null, seen = null, round = 0, rest = 0, debt = 0;
  return runScene(canvas, quality, { view }, (dt, scene) => {
    const start = n => { round = n; run = make(pick(), n); rest = debt = 0; scene.snap(); scene.hail(!!run.hail); }, { id, power = 1, tag = '' } = pick(), now = `${id}|${power}|${tag}|${worn()}`;
    if (now !== seen) { seen = now; start(0); }
    if (!run.done()) debt = stepAll(run.w, run.tick, debt + dt, scene);
    else if (!(once && round + 1 >= rounds) && (rest += dt) > 0.35) start(round + 1);
    return run.w;
  });
}
/* Önce kuralsız, sonra kurallı. pick(): { id, kit() } • onPass(kurallı mı) */
export const runDemo = (canvas, quality, pick, onPass) => runShow(canvas, quality, pick, ({ id, kit }, n) => { const on = n % 2 === 1; onPass(on); return rehearse(id, kit(), on); }, 2);
/* pick(): { id, kit() } — tepkimenin iki elementi ilk iki yuvaya takılır. */
export const showing = (id, kit) => perform(SHOWS[id], { ...kit, runes: [...REACTIONS[id].of, ''] });
export const runRune = (canvas, quality, pick) => runShow(canvas, quality, pick, ({ id, kit }) => showing(id, kit()), 1);
/* Tılsım tek başına takılır; ulti kendi gücüyle gösterilir. */
export const boasting = (id, kit, power = 1) => perform(BOONS[id], { ...kit, ...(isCharm(id) ? { charms: [id, ''] } : { ulti: { id, power } }) });
export const runBoon = (canvas, quality, pick) => runShow(canvas, quality, pick, ({ id, kit, power }) => boasting(id, kit(), power), 1);
/* power: kostümün basamağından gelen güç */
export const posing = (id, kit, power = 1) => perform(GUISES[id], dressed(kit, { id, power }));
export const runGuise = (canvas, quality, pick) => runShow(canvas, quality, pick, ({ id, kit, power }) => posing(id, kit(), power), 1);
/* Vitrin: iz üç savuruş ve dönüşle, parıltı kaçış ve kritikle, amblem boş arenada, unvan girişteki kuşağıyla görünür. */
const LOOKS = Object.freeze({
  iz: { len: k => chain(k, 2.2), hold: three, play: [[2.6, 'don']], put: [[H, 92, 0]] },
  vurus: { len: () => 2.4, hold: () => [0.4, 1], put: [[H, 86, 0, { hp: 1 }]] },
  parilti: { kritik: true, len: () => HIT + 1.8, play: [[HIT - 0.06, 'atil', 1, 0.12]], hold: () => [HIT + 0.1, HIT + 1.1], put: guard },
  amblem: { at: [ARENA.w / 2 - 62, ARENA.h / 2 + 34], len: () => 4, play: [[1, 'yuru', 0, 1, 0.2], [2.6, 'yuru', 0, -1, 0.2]], put: [] },
  unvan: { len: () => 3.4, play: [[2.5, 'don']], put: [[H, 170, 30], [H, 176, -44]] }
});
export const modelling = (kind, kit) => ({ ...perform(LOOKS[kind] || LOOKS.amblem, kit), hail: kind === 'unvan' });
export const runStyle = (canvas, quality, pick) => runShow(canvas, quality, pick, ({ id, kit }) => modelling(id, kit()), 1, 290);
/* role(): gösterilecek rakibin rolü veya tuzağın türü */
export const runMeeting = (canvas, quality, role, kit = () => kitOf()) => runShow(canvas, quality, () => ({ id: role(), kit }), ({ id, kit }) => meeting(id, kit()), 1);

/* ==================== RESMİGEÇİT ==================== */
/* Admin'in görsel denetimi: rakip bildiği bütün hamleleri sırayla yapar, kahraman her birine karşılık verir, son turda rakip düşer.
 * pick(): { id, role, chief, cag, faz, kit() } */
export function parading({ role, chief, cag = 1, faz = 1, kit }, turn) {
  const cfg = chief || ROLES[role], list = cfg.moves ? Object.entries(cfg.moves).filter(([, m]) => !(m.from > ARENA.w)) : [['', cfg.attack]], [move, m] = list[turn % list.length], last = turn % list.length === list.length - 1;
  const { min = 0 } = m, far = Math.max(cfg.r + 62, Math.min(210, min + 30, (m.range || 300) - 20)), hit = LOCK(m) + (m.strike || 0.1);
  return perform({ at: [ARENA.w / 2 - far / 2, ARENA.h / 2 + 24], cag, len: () => hit + 2.6, avla: hit + 0.2, hold: () => [hit + 0.35, hit + 2.2], put: [[role, far, 0, { vur: true, move, chief, faz, hp: last ? k => k.base.dmg * 2 : 4000 }]] }, kit());
}
export const runParade = (canvas, quality, pick, view = 240) => runShow(canvas, quality, pick, parading, 3, view);
/* Kahramanın hamleleri: zincir, dönüş ve kaçış, pasifi yüklüyken • ulti kendi gösterimiyle oynar (BOONS) */
const DRILLS = Object.freeze({
  zincir: { len: k => chain(k, 1.2), hold: three, put: [[B, 96, 0]] }, don: { len: () => 2.4, play: [[0.4, 'don']], put: circle(6, 104) }, atil: { len: () => 2, play: [[0.4, 'atil', 1, 0.2], [1.1, 'atil', -1, -0.2]], put: [[H, 120, 30], [H, 176, 44]] },
  pasif: { yuk: true, len: k => chain(k, 2.2), hold: three, put: [[B, 96, 0]] }
});
export const drilling = (id, kit, cag = 1) => perform({ ...DRILLS[id], cag }, kit);
export const runDrill = (canvas, quality, pick) => runShow(canvas, quality, pick, ({ id, kit, cag }) => drilling(id, kit(), cag), 2, 260);

/* ==================== PORTRE ==================== */
/* Rakibin veya tuzağın durağan resmi. [gösterilen en, ortanın rakibe uzaklığı x, y] (arena birimi) */
const FRAME = { hamleci: [76, 4, -12], okcu: [84, 3, -18], kalkanli: [94, 2, -19], bekci: [172, 4, -43], mizrakci: [88, 2, -19], davulcu: [80, 1, -13], akinci: [74, 5, -11], kancaci: [84, 5, -20], havanci: [80, 6, -14], ayna: [72, 3, -12] };
const plaque = size => { const c = document.createElement('canvas'), r = Math.min(3, Math.max(2, window.devicePixelRatio || 1)); c.width = c.height = size * r; c.className = 'face'; c.setAttribute('aria-hidden', 'true'); return c; };
/* chief: bossun kimliği (bosses.js → chiefAt) • air: çevresindeki boşluk; sahnede silahı da sığsın diye 1'den büyüktür */
export function portrait(role, size = 56, chief = undefined, air = 1) {
  const c = plaque(size), g = c.getContext('2d'), [span, x, y] = chief?.sevgili ? [96, 2, -18] : chief && chief.no > 100 ? [188, 4, -48] : FRAME[ROLES[role]?.soy || role] || [2 * (TRAPS[role].plate || TRAPS[role].r || 60) + 14, role === 'ates' ? 40 : 0, 0], z = c.width / span / air;
  if (TRAPS[role]) { g.setTransform(z, 0, 0, z, c.width / 2 - x * z, c.height / 2 - y * z); drawTrap(g, role, areaOf(role, { x: 0, y: 0, a: 0 }), role === 'ates' ? 1 : 0.99, { trim: true }, 0); return c; }
  const e = createEnemy(createBattle(), role, 0, 0, 0, chief); setState(e, 'roam'); e.face = 0.42;
  sharpen(z); g.setTransform(z, 0, 0, z, c.width / 2 - x * z, c.height / 2 - y * z); drawEnemy(g, e, 0, 0, true, 0);
  return c;
}
/* Kahramanın o kostümle durağan resmi */
/* look: takıma eklenen görünüş { giysi, kilic, uyanis } */
export function likeness(costume, size = 46, who = 'alaz', look = {}) {
  const c = plaque(size), g = c.getContext('2d'), z = c.width / 56, kit = kitOf(undefined, null), { hero } = createBattle({ kit: { ...kit, kahraman: who, look: { ...kit.look, costume } } });
  hero.face = 0.42; Object.assign(hero.kit, look); sharpen(z); g.setTransform(z, 0, 0, z, c.width / 2 - 1.5 * z, c.height / 2 + 27 * z); drawHero(g, hero, 0, 0, true, 0.6, false); return c;
}
/* Niteliğin mührü */
export function sealOf(id, size = 40) { const c = plaque(size); drawSeal(c.getContext('2d'), id, c.width / 2, c.width / 2, c.width / 24); return c; }
/* Vitrin parçasının küçük resmi */
export function swatch(kind, id, size = 46) { const c = plaque(size); drawPiece(c.getContext('2d'), kind, id, c.width); return c; }
