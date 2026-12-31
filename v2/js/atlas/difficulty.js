/* ============================================================================
 * difficulty.js — Zorluk bölümü: baskının sekiz ekseni, aynı odanın iki ayarla yarışı ve "senin gücün" terazisi.
 * Hiçbir zorluk sayısı burada yazılı değildir; hepsi çekirdekten okunur veya motorda ölçülür.
 * ==========================================================================*/
import { ARENA, HERO, ROLES, TICK, axesAt } from '../core/tuning.js';
import { chiefAt } from '../core/bosses.js';
import { actOf, growthAt, oathlessAt, pressureAt } from '../core/road.js';
import { MAX_LEVEL, capOf, freshForge, kitOf } from '../core/forge.js';
import { BRANCHES, BRANCH_MAX, freshMastery, pointsOf, trained } from '../core/mastery.js';
import { FIGHTER_KITS } from '../core/fighter-kits.js';
import { gearOf } from '../core/gear.js';
import { loverOf } from '../core/lover.js';
import { createBattle, step } from '../core/battle.js';
import { createEnemy, giveTurns } from '../core/enemies.js';
import { setState } from '../core/combat.js';
import { journey } from './journey.js';
import { live, locale, percent, txt } from './words.js';

const tr = n => n.toLocaleString(locale(), { maximumFractionDigits: 2 }), kat = n => `×${tr(n)}`, pct = n => percent(Math.round(n * 100));
const H = 'hamleci', O = 'okcu', K = 'kalkanli';
/* oda: karşılaştırma sahnesinin rakipleri • taban: iki tarafta da aynı kalan ayar, fark görünsün diye • kos: kahraman hep aynı yöne koşar • olcu: yarışta sayılan şey */
export const AXES = live(() => Object.freeze([
  { k: 'attackers', ad: txt('motor.difficulty.0.ad'), ico: 'kafa', ne: txt('motor.difficulty.0.ne'), yaz: tr, oda: [H, H, H, H], taban: { rest: 0.4, gap: 0.2 }, olcu: txt('motor.difficulty.0.olcu'), say: r => r.together, birim: '' },
  { k: 'gap', ad: txt('motor.difficulty.1.ad'), ico: 'dur', ne: txt('motor.difficulty.1.ne'), yaz: n => txt('motor.difficulty.1.yaz', { a: tr(n) }), oda: [H, H, H, H], taban: { attackers: 4, rest: 0.1 }, olcu: txt('motor.difficulty.1.olcu'), say: r => r.warnings, birim: '' },
  { k: 'rest', ad: txt('motor.difficulty.2.ad'), ico: 'can', ne: txt('motor.difficulty.2.ne'), yaz: kat, oda: [H], olcu: txt('motor.difficulty.2.olcu'), say: r => r.rest, birim: ` ${txt('motor.birim.sn')}` },
  { k: 'track', ad: txt('motor.difficulty.3.ad'), ico: 'hedef', ne: txt('motor.difficulty.3.ne'), yaz: kat, oda: [K], olcu: txt('motor.difficulty.3.olcu'), say: r => r.track, birim: ` ${txt('motor.birim.sn')}` },
  { k: 'lock', ad: txt('motor.difficulty.4.ad'), ico: 'atil', ne: txt('motor.difficulty.4.ne'), yaz: kat, oda: [K], olcu: txt('motor.difficulty.4.olcu'), say: r => r.lock, birim: ` ${txt('motor.birim.sn')}` },
  { k: 'predict', ad: txt('motor.difficulty.5.ad'), ico: 'yon', ne: txt('motor.difficulty.5.ne'), yaz: pct, oda: [O, O], kos: true, olcu: txt('motor.difficulty.5.olcu'), say: r => r.led, birim: '' },
  { k: 'speed', ad: txt('motor.difficulty.6.ad'), ico: 'oyna', ne: txt('motor.difficulty.6.ne'), yaz: kat, oda: [K], uzak: 330, olcu: txt('motor.difficulty.6.olcu'), say: r => r.arrive, birim: ` ${txt('motor.birim.sn')}` },
  { k: 'dmg', ad: txt('motor.difficulty.7.ad'), ico: 'uyari', ne: txt('motor.difficulty.7.ne'), yaz: kat, oda: [H], olcu: txt('motor.difficulty.7.olcu'), say: r => (r.hits ? r.lost / r.hits : 0), birim: '' }
]));
/* Eksenin en kolay (0) ile en sert (1) ucu arasında nerede. */
export function axisAt(k, n) { const a = axesAt(0)[k], b = axesAt(1)[k], now = axesAt(pressureAt(n))[k]; return { now, first: axesAt(pressureAt(1))[k], hard: (now - a) / (b - a), start: (axesAt(pressureAt(1))[k] - a) / (b - a) }; }

/* ==================== YARIŞ ==================== */
/* Aynı oda, aynı tohum; yalnızca seçilen eksen değişir. n: bölüm • hard: o bölümün ayarı mı, 1. bölümün ayarı mı */
const RACE = 9;
export function race(axis, n, hard) {
  const w = createBattle({ kit: { ...kitOf(), hp: 1e6, crit: 0 }, seed: 11 }), h = w.hero, base = axesAt(pressureAt(1)), run = { together: 0, warnings: 0, track: 0, lock: 0, led: 0, arrive: 0, rest: 0, hits: 0, lost: 0 };
  w.phase = 'resim'; w.events.length = 0; w.axes = { ...base, ...axis.taban, [axis.k]: axesAt(pressureAt(hard ? n : 1))[axis.k] };
  Object.assign(h, { x: ARENA.w / 2, y: ARENA.h / 2, px: ARENA.w / 2, py: ARENA.h / 2 });
  axis.oda.forEach((role, i) => { const a = i / axis.oda.length * Math.PI * 2 + 0.4, d = axis.uzak || 200, e = createEnemy(w, role, h.x + Math.cos(a) * d, h.y + Math.sin(a) * d); setState(e, 'roam'); e.rest = axis.uzak ? 99 : 0.4 + i * 0.1; e.hp = e.hpMax = 1e5; w.enemies.push(e); });
  let t = 0, dir = 1; const from = new Map(), hand = { move: () => (axis.kos ? { x: dir, y: 0 } : { x: 0, y: 0 }), held: () => false, consume: () => false };
  return {
    w, run, done: () => t >= RACE,
    tick() {
      w.phase = 'resim'; giveTurns(w, TICK); // resim: dalga ve oda akışı işlemez
      for (const e of w.events) if (e.type === 'uyari') run.warnings++;
      if (h.x > ARENA.w - 130) dir = -1; else if (h.x < 130) dir = 1;
      step(w, hand); t += TICK;
      let busy = 0;
      for (const e of w.enemies) {
        if (e.state === 'windup' || e.state === 'strike') busy++;
        const now = `${e.state}${e.state === 'windup' && e.locked ? 'k' : ''}`, was = from.get(e) || { now: '', at: 0 };
        if (now !== was.now) { if (was.now === 'windup' && now === 'windupk') { run.track = t - was.at; if (e.lead) run.led++; } if (was.now === 'windupk' && now === 'strike') run.lock = t - was.at; if (was.now === 'roam' && was.at) run.rest = t - was.at; from.set(e, { now, at: t }); }
        if (axis.uzak && !run.arrive && Math.hypot(e.x - h.x, e.y - h.y) < e.r + h.r + 40) run.arrive = t;
      }
      run.together = Math.max(run.together, busy); run.hits = w.tally.hits; run.lost = w.tally.lost;
      h.hp = h.hpMax; h.x = Math.max(h.r, Math.min(ARENA.w - h.r, h.x));
      if (!axis.kos) { h.kx *= 0.5; h.ky *= 0.5; }
    }
  };
}
/* Yarışın bittiği andaki sayaç; ekranda beklemeden de gösterilir. */
export function raceResult(axis, n, hard) { const r = race(axis, n, hard); while (!r.done()) { r.tick(); r.w.events.length = 0; } return axis.say(r.run); }

/* ==================== TERAZİ ==================== */
/* Bölümün boss tablosu; 750 ve 1000'de seçmediğin kahramanın kendisi (lover.js). Kaçanın canı eşikte biter. */
export function foeAt(n, hero = '') { const chief = chiefAt(n); if (!chief) return { ...ROLES[oathlessAt(H, n) ? 'hamleci_y' : H], pay: 1 }; const cfg = chief.sevgili ? loverOf(chief, hero) : chief; return { ...cfg, pay: cfg.sevgili && !cfg.tacli ? 1 - cfg.esik : 1 }; }
/* O bölümde o takımla: sıradan rakip kaç savuruşta düşer, sen kaç darbede düşersin. */
export function balance(kit, n) {
  const g = growthAt(n), cfg = foeAt(n, kit.kahraman), attack = cfg.attack || Object.values(cfg.moves)[0], cuts = kit.swing.map(s => s.dmg * (1 + kit.crit * (HERO.crit.mul - 1)));
  let left = cfg.hp * g.hp * cfg.pay, hits = 0; while (left > 0 && hits < 9999) left -= cuts[hits++ % cuts.length];
  return { rakip: cfg.ad, vurus: hits, darbe: Math.ceil(kit.hp / (attack.dmg * axesAt(pressureAt(n)).dmg * g.dmg)) };
}
/* Yolun izin verdiği en yüksek takım: bütün parçalar sınırda, bütün puanlar dağıtılmış. Altına bakmaz. */
export function bestKit(n, hero = '') {
  const forge = freshForge(), m = freshMastery(), cap = Math.min(MAX_LEVEL, capOf(n - 1)); let left = pointsOf(n - 1);
  for (const p of Object.keys(forge.seviye)) forge.seviye[p] = cap;
  for (const b of BRANCHES) { m.puan[b] = Math.min(BRANCH_MAX, left); left -= m.puan[b]; }
  return trained(kitOf(forge, FIGHTER_KITS[hero]), m);
}
/* Altının yettiği takım: yalnızca ilk geçişte kazandığını harcayarak o bölüme gelen oyuncunun kuşandığı (journey.js). Perde içinde değişmez. */
const walked = {};
export const affordKit = (n, hero = '') => (walked[`${hero}${actOf(n)}`] ||= gearOf(journey(n, { kahraman: hero }).save));
