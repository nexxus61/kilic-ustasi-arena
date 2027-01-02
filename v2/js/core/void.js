/* ============================================================================
 * void.js — Hiçlik Gücü: Sonsuz Çember'in sınırsız beş yükseltmesi. Takımı büyüten tek yer voidKit'tir ve onu yalnızca Sonsuz Çember çağırır:
 * gear.js bu dosyayı bilmez, yol, Ayna ve antrenman bu gücü hiçbir yoldan göremez.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { bounded, rise } from './big.js';
import { alive, hitEnemy, refit, tell, voidShield } from './combat.js';
import { isComboFinisher } from './forge.js';
import { listen, recall } from './hooks.js';
import { txt } from './i18n.js';

const own = o => Object.freeze(o);
/* bedel: ilk seviyenin özü • kat: her seviyede bedelin büyümesi • gain: seviye başına kazanç; Çelik ve Zırh katlanır, ötekiler eklenir. Hiçbirinin üst seviyesi yoktur */
export const POWERS = own({
  celik: own({ get ad() { return txt('void.celik.ad'); }, ico: 'kilic', bedel: 10, kat: 1.155, gain: 1.13 }),
  tempo: own({ get ad() { return txt('void.tempo.ad'); }, ico: 'dongu', bedel: 16, kat: 1.19, gain: 0.05 }),
  zirh: own({ get ad() { return txt('void.zirh.ad'); }, ico: 'zirh', bedel: 10, kat: 1.155, gain: 1.12 }),
  yanki: own({ get ad() { return txt('void.yanki.ad'); }, ico: 'girdap', bedel: 16, kat: 1.18, gain: 0.1 }),
  akis: own({ get ad() { return txt('void.akis.ad'); }, ico: 'kul', bedel: 14, kat: 1.2, gain: 0.12 })
});
export const POWER_IDS = Object.freeze(Object.keys(POWERS));
export const freshPower = () => Object.fromEntries(POWER_IDS.map(id => [id, 0]));
/* fast: gözün ve kolun izleyebildiği hız tavanı; üstü yankı vuruşuna döner • shield: dalga başındaki kalkanın can payı ve seviye başına artışı
 * wave, waveR: bitiricinin şok dalgası • burst: pasifin patlaması • orb: düşen güç küresi */
export const VOID = own({
  fast: 1.55, shield: own([0.08, 0.02]), wave: 0.22, waveR: 124, burst: 0.12, poise: 0.55, most: 1e200,
  orb: own({ chance: 0.05, per: 0.012, top: 0.4, power: 1.35, by: 0.012, time: 8, life: 9, r: 30, most: 4 })
});
export const costOf = (id, level) => Math.ceil(bounded(POWERS[id].bedel * rise(POWERS[id].kat, level)));

/* Seviyelerin bugünkü karşılığı: savaş da ekran da buradan okur. */
export function effectOf(guc) {
  const pace = 1 + POWERS.tempo.gain * guc.tempo, fast = Math.min(VOID.fast, pace), { orb } = VOID, luck = orb.chance + orb.per * guc.akis;
  return {
    hasar: rise(POWERS.celik.gain, guc.celik, VOID.most), can: rise(POWERS.zirh.gain, guc.zirh, VOID.most), kalkan: VOID.shield[0] + VOID.shield[1] * guc.zirh,
    hiz: fast, yanki: pace / fast - 1, kritik: 1 + POWERS.yanki.gain * guc.yanki, sok: guc.yanki ? VOID.wave * (1 + POWERS.yanki.gain * guc.yanki) : 0, patlama: 1 + VOID.burst * guc.yanki,
    oz: 1 + POWERS.akis.gain * guc.akis, sans: Math.min(orb.top, luck), kure: orb.power + orb.by * guc.akis + Math.max(0, luck - orb.top) // şansın tavanını aşan pay kürenin gücüne geçer
  };
}
/* kit: gear.js'in takımı, değişmez • guc: seviyeler • extra: finalin veya kürenin çarpanı. Dönen yeni bir takımdır. */
export function voidKit(kit, guc, extra = 1) {
  const e = effectOf(guc), cut = bounded(e.hasar * extra), poise = cut ** VOID.poise, t = 1 / e.hiz, { spin, dash, base } = kit;
  return {
    ...kit, hp: bounded(kit.hp * e.can), tempo: kit.tempo * e.hiz, base: { dmg: base.dmg * cut, poise: base.poise * poise }, kritik: HERO.crit.mul * e.kritik, pasifGuc: (kit.pasifGuc || 1) * e.patlama,
    swing: kit.swing.map(s => ({ ...s, windup: s.windup * t, active: s.active * t, recover: s.recover * t, dmg: s.dmg * cut, poise: s.poise * poise })),
    spin: { ...spin, windup: spin.windup * t, recover: spin.recover * t, rest: spin.rest * t, dmg: spin.dmg * cut, poise: spin.poise * poise },
    dash: { ...dash, rest: dash.rest * t }, ulti: kit.ulti && { ...kit.ulti, tempo: (kit.ulti.tempo || 1) * e.hiz }, sonsuz: e
  };
}

/* ==================== SAVAŞTA ==================== */
/* w.plan.sonsuz: { kit: çıplak takım, guc: seviyeler, extra } • Güç dalga arasında değişince ve küre alınınca takım yeniden kurulur; canın payı aynı kalır. */
export function rearm(w) { const s = w.plan.sonsuz; refit(w.hero, voidKit(s.kit, s.guc, bounded((s.extra ?? 1) * (w.hero.kure > 0 ? effectOf(s.guc).kure : 1)))); }

export function joinVoid(w) {
  const m = recall(w, 'sok', { waved: -1 }); w.hero.kure = 0;
  /* Yankı kendi haberini 'yanki' diye verir, yankının yankısı olmaz. */
  const echo = (w, n) => { const { yanki } = w.hero.kit.sonsuz; if (yanki > 0 && alive(n.foe)) hitEnemy(w, n.foe, { dmg: n.dmg * yanki, poise: 0, push: 0, x: w.hero.x, y: w.hero.y, kind: 'yanki', heavy: false, through: true }); };
  const wave = (w, n) => {
    const h = w.hero, { sok } = h.kit.sonsuz; if (!sok || n.kind !== 'vur' || m.waved === h.strike || !isComboFinisher(h.kit, n.step)) return;
    m.waved = h.strike; tell(w, 'sok', n.x, n.y, { r: VOID.waveR });
    for (const e of w.enemies) if (e !== n.foe && alive(e) && Math.hypot(e.x - n.x, e.y - n.y) < VOID.waveR + e.r) hitEnemy(w, e, { dmg: h.kit.base.dmg * sok, poise: 8, push: 60, x: n.x, y: n.y, kind: 'yanki', heavy: false, through: true });
  };
  listen(w, {
    oda: w => voidShield(w, w.hero.kit.sonsuz.kalkan),
    isabet(w, n) { if (n.kind === 'vur' || n.kind === 'don') echo(w, n); wave(w, n); },
    olum(w, n) { wave(w, n); if (!n.boss && w.orbs.length < VOID.orb.most && w.random() < w.hero.kit.sonsuz.sans) { w.orbs.push({ x: n.x, y: n.y, t: 0 }); tell(w, 'kure', n.x, n.y); } }
  });
}
/* Yerdeki küreler ve alınmış kürenin saati */
export function stepVoid(w, dt) {
  const h = w.hero, { orb } = VOID;
  if (h.kure > 0) { h.kure = Math.max(0, h.kure - dt); if (!h.kure) rearm(w); }
  if (!w.orbs.length) return;
  for (const o of w.orbs) { o.t += dt; if (h.hp > 0 && Math.hypot(o.x - h.x, o.y - h.y) < orb.r + h.r) { o.t = orb.life; h.kure = orb.time; rearm(w); tell(w, 'kure_al', h.x, h.y); } }
  w.orbs = w.orbs.filter(o => o.t < orb.life);
}
