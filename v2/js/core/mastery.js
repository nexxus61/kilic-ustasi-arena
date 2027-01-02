/* ============================================================================
 * mastery.js — Ustalık: perde bosslarından puan gelir, puan VUR, ATIL veya DÖN'e gider ve o hamleye yeni kural kazandırır.
 * Savaş puanları bilmez; yalnızca takımı (kit) okur: sayılar orada değişir, davranış değiştiren kurallar kit.has'ta durur.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { TAU } from './geometry.js';
import { STAMPS } from './forge.js';
import { ACT, PILOT } from './road.js';
import { locale, txt } from './i18n.js';

export const GATES = Object.freeze([1, 3, 5]);            // dalın kaçıncı puanında yeni kural seçilir
export const BRANCH_MAX = GATES[GATES.length - 1];
/* Kuralların bütün sayıları. Bir katın iki kuralı güçte denktir, oynayışı değiştirir. */
export const RULES = Object.freeze({
  arc: 6, arcReach: 1.12, thrust: Object.freeze({ arc: 0.75, reach: 1.5, dmg: 1.2, push: 1.25, step: 1.5 }), open: 1.4, rhythm: Object.freeze({ step: 0.03, max: 5, keep: 2.5 }), crush: 1.5,
  twin: 1.15, far: 1.3, farSafe: 0.09, riposte: 3, shadow: Object.freeze({ dmg: 1.8, poise: 18, push: 60, half: 24 }), cool: Object.freeze({ perfect: 0.24, slow: 1 }), guard: 0.04,
  ring: 1.32, quick: 0.35, pull: Object.freeze({ range: 230, force: 1700, push: 0.8 }), fling: Object.freeze({ push: 3.2, time: 0.45, dmg: 1.6, poise: 60 }), back: Object.freeze({ dmg: 2.2, speed: 1.35 }), wind: Object.freeze({ back: 1, most: 0.5 }) // most: bir DÖN'ün geri kazanabileceği en çok pay
});
const pct = n => Math.round(n * 100), sn = n => n.toLocaleString(locale());
/* per: puan başına küçük kazanç • kat: her kapıda sunulan iki kural */
export const MASTERY = Object.freeze({
  vur: { get ad() { return txt('mastery.vur.ad'); }, get olcu() { return txt('mastery.vur.olcu'); }, per: 0.02, etki: n => txt('mastery.vur.etki', { a: n * 2 }), kat: [
    [{ id: 'yay', get ad() { return txt('mastery.0.0.ad'); }, get ne() { return txt('mastery.0.0.ne'); }, get tam() { return txt('mastery.0.0.tam'); } }, { id: 'saplama', get ad() { return txt('mastery.0.1.ad'); }, get ne() { return txt('mastery.0.1.ne', { a: pct(RULES.thrust.dmg - 1) }); }, get tam() { return txt('mastery.0.1.tam', { a: pct(RULES.thrust.dmg - 1) }); } }],
    [{ id: 'acik', get ad() { return txt('mastery.1.0.ad'); }, get ne() { return txt('mastery.1.0.ne', { a: pct(RULES.open - 1) }); }, get tam() { return txt('mastery.1.0.tam', { a: pct(RULES.open - 1) }); } }, { id: 'ritim', get ad() { return txt('mastery.1.1.ad'); }, get ne() { return txt('mastery.1.1.ne', { a: pct(RULES.rhythm.step * RULES.rhythm.max) }); }, get tam() { return txt('mastery.1.1.tam', { a: pct(RULES.rhythm.step * RULES.rhythm.max) }); } }],
    [{ id: 'bicme', get ad() { return txt('mastery.2.0.ad'); }, get ne() { return txt('mastery.2.0.ne'); }, get tam() { return txt('mastery.2.0.tam'); } }, { id: 'belkir', get ad() { return txt('mastery.2.1.ad'); }, get ne() { return txt('mastery.2.1.ne', { a: pct(RULES.crush - 1) }); }, get tam() { return txt('mastery.2.1.tam', { a: pct(RULES.crush - 1) }); } }]
  ] },
  atil: { get ad() { return txt('mastery.atil.ad'); }, get olcu() { return txt('mastery.atil.olcu'); }, per: 0.03, etki: n => txt('mastery.atil.etki', { a: n * 3 }), kat: [
    [{ id: 'cift', get ad() { return txt('mastery.0.0.ad.2'); }, get ne() { return txt('mastery.0.0.ne.2', { a: pct(RULES.twin - 1) }); }, get tam() { return txt('mastery.0.0.tam.2'); } }, { id: 'uzunadim', get ad() { return txt('mastery.0.1.ad.2'); }, get ne() { return txt('mastery.0.1.ne.2', { a: pct(RULES.far - 1) }); }, get tam() { return txt('mastery.0.1.tam.2', { a: pct(RULES.far - 1) }); } }],
    [{ id: 'karsilik', get ad() { return txt('mastery.1.0.ad.2'); }, get ne() { return txt('mastery.1.0.ne.2'); }, get tam() { return txt('mastery.1.0.tam.2'); } }, { id: 'golge', get ad() { return txt('mastery.1.1.ad.2'); }, get ne() { return txt('mastery.1.1.ne.2'); }, get tam() { return txt('mastery.1.1.tam.2'); } }],
    [{ id: 'sogukkan', get ad() { return txt('mastery.2.0.ad.2'); }, get ne() { return txt('mastery.2.0.ne.2'); }, get tam() { return txt('mastery.2.0.tam.2'); } }, { id: 'kalkanadim', get ad() { return txt('mastery.2.1.ad.2'); }, get ne() { return txt('mastery.2.1.ne.2', { a: pct(RULES.guard) }); }, get tam() { return txt('mastery.2.1.tam.2', { a: pct(RULES.guard) }); } }]
  ] },
  don: { get ad() { return txt('mastery.don.ad'); }, get olcu() { return txt('mastery.don.olcu'); }, per: 0.04, etki: n => txt('mastery.don.etki', { a: n * 4 }), kat: [
    [{ id: 'cember', get ad() { return txt('mastery.0.0.ad.3'); }, get ne() { return txt('mastery.0.0.ne.3', { a: pct(RULES.ring - 1) }); }, get tam() { return txt('mastery.0.0.tam.3', { a: pct(RULES.ring - 1) }); } }, { id: 'cabuk', get ad() { return txt('mastery.0.1.ad.3'); }, get ne() { return txt('mastery.0.1.ne.3', { a: pct(1 - RULES.quick) }); }, get tam() { return txt('mastery.0.1.tam.3'); } }],
    [{ id: 'girdap', get ad() { return txt('mastery.1.0.ad.3'); }, get ne() { return txt('mastery.1.0.ne.3'); }, get tam() { return txt('mastery.1.0.tam.3'); } }, { id: 'savurma', get ad() { return txt('mastery.1.1.ad.3'); }, get ne() { return txt('mastery.1.1.ne.3'); }, get tam() { return txt('mastery.1.1.tam.3'); } }],
    [{ id: 'siper', get ad() { return txt('mastery.2.0.ad.3'); }, get ne() { return txt('mastery.2.0.ne.3'); }, get tam() { return txt('mastery.2.0.tam.3'); } }, { id: 'yel', get ad() { return txt('mastery.2.1.ad.3'); }, get ne() { return txt('mastery.2.1.ne.3', { a: sn(RULES.wind.back) }); }, get tam() { return txt('mastery.2.1.tam.3', { a: sn(RULES.wind.back) }); } }]
  ] }
});
export const BRANCHES = Object.freeze(Object.keys(MASTERY));

/* ==================== PUAN ==================== */
/* İlk çağın her perdesi bir puandır; kalan beşi seyrelerek gelir. Son puan 550. bölümün bossundadır, üç dal orada tamamlanır. */
const EARLY = PILOT / ACT, LATE = 9;
export const POINTS = BRANCH_MAX * Object.keys(MASTERY).length;
export const pointsOf = enBolum => { const acts = Math.floor(enBolum / ACT); return acts <= EARLY ? acts : Math.min(POINTS, EARLY + Math.floor((acts - EARLY) / LATE)); };
/* k. puanı hangi perdenin bossu verir? */
export const pointAct = k => (k <= EARLY ? k : EARLY + (k - EARLY) * LATE);
export const spentPoints = m => BRANCHES.reduce((n, b) => n + m.puan[b], 0);
export const pointsLeft = save => pointsOf(save.enBolum) - spentPoints(save.ustalik);
export const freshMastery = () => ({ puan: Object.fromEntries(BRANCHES.map(b => [b, 0])), secim: Object.fromEntries(BRANCHES.map(b => [b, GATES.map(() => '')])) });
export const gateOpen = (m, branch, tier) => m.puan[branch] >= GATES[tier];
/* Kapısı açılmış ama kuralı seçilmemiş kat sayısı. */
export const unchosen = m => BRANCHES.reduce((n, b) => n + GATES.filter((_, i) => gateOpen(m, b, i) && !m.secim[b][i]).length, 0);
export function givePoint(save, branch) {
  if (!Object.hasOwn(MASTERY, branch) || pointsLeft(save) <= 0 || save.ustalik.puan[branch] >= BRANCH_MAX) return false;
  save.ustalik.puan[branch]++; return true;
}
export const isRule = (branch, tier, id) => !!MASTERY[branch]?.kat[tier]?.some(r => r.id === id);
export function setRule(save, branch, tier, id) {
  if (!isRule(branch, tier, id) || !gateOpen(save.ustalik, branch, tier)) return false;
  save.ustalik.secim[branch][tier] = id; return true;
}
/* Puanları geri almak bedavadır. Seçimler unutulmaz: puan geri verilince aynı kural döner. */
export function takeBack(save) { for (const b of BRANCHES) save.ustalik.puan[b] = 0; }
export const activeRules = m => BRANCHES.flatMap(b => m.secim[b].filter((id, i) => id && gateOpen(m, b, i)));

/* ==================== TAKIMA İŞLEME ==================== */
/* kit: forge.js → kitOf() çıktısı. Yenisini döndürür. */
export function trained(kit, m = freshMastery()) {
  const at = b => m.puan[b] * MASTERY[b].per;
  return withRules({
    ...kit, base: { ...kit.base, dmg: kit.base.dmg * (1 + at('vur')) }, swing: kit.swing.map(s => ({ ...s, dmg: s.dmg * (1 + at('vur')) })),
    dash: { ...kit.dash, rest: kit.dash.rest * (1 - at('atil')) }, spin: { ...kit.spin, rest: kit.spin.rest * (1 - at('don')) }
  }, activeRules(m));
}
/* Kurallar zincirin sonuncusuna işler. Son savuruşun bütçedeki payı kahramana göre değişir: pay, aynı kuralın iki kahramana aynı gücü vermesini sağlar. */
export function withRules(kit, ids) {
  const has = { ...kit.has }, swing = kit.swing.map(s => ({ ...s })), dash = { ...kit.dash }, spin = { ...kit.spin }, last = swing.at(-1), wide = has.enli ? STAMPS.arc : 0, { pay } = kit;
  for (const id of ids) has[id] = true;
  if (has.yay) last.arc = Math.min(TAU - 0.1, last.arc + (RULES.arc - last.arc) * Math.min(1, pay.vurus) + wide); // ağır bitiricinin yayı biraz dar açılır: kalabalıkta iki stil de aynı payı alsın
  if (has.yay) last.reach *= RULES.arcReach;
  if (has.saplama) { const t = RULES.thrust; last.thrust = true; last.arc = t.arc + wide; last.reach *= t.reach; last.dmg *= 1 + (t.dmg - 1) * pay.vurus; last.push *= t.push; last.step *= t.step; }
  if (has.belkir) last.poise *= 1 + (RULES.crush - 1) * pay.sarsma;
  if (has.cift) dash.rest *= RULES.twin;
  if (has.uzunadim) { dash.dist *= RULES.far; dash.safe += RULES.farSafe; }
  if (has.sogukkan) { dash.perfect = RULES.cool.perfect; dash.safe = Math.max(dash.safe, RULES.cool.perfect); dash.slow = RULES.cool.slow; }
  if (has.cember) spin.reach *= RULES.ring;
  if (has.cabuk) { spin.windup *= RULES.quick; spin.recover *= RULES.quick; }
  if (has.girdap) spin.push *= RULES.pull.push;
  if (has.savurma) spin.push = HERO.spin.push * RULES.fling.push; // geri itmeyen DÖN de fırlatır
  return { ...kit, has, swing, dash, spin };
}
