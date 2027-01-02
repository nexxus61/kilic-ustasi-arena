/* ============================================================================
 * charms.js — Tılsımlar: hayatta tutan iki yuva. Hepsi combat.js → heal ve guardUp'tan geçer; odanın iyileşme bütçesi ve kalkan
 * tavanı burada da serttir, iki tılsım üst üste gelse de aşılmaz. Savaşa yalnızca hooks.js üzerinden bağlanır.
 * ==========================================================================*/
import { guardUp, heal } from './combat.js';
import { listen, recall } from './hooks.js';
import { lockOf, passed } from './unlock.js';
import { locale, percent, txt } from './i18n.js';

/* Paylar canının payıdır. */
export const CHARM = Object.freeze({ ward: 0.1, feather: 0.03, blood: 0.025, wheel: 0.025, last: Object.freeze({ at: 0.25, shield: 0.15, safe: 0.8 }) });
const pct = x => percent((x * 100).toLocaleString(locale()));
/* perde: geçilince açılır • altin: bedeli */
export const CHARMS = Object.freeze({
  muska: Object.freeze({ get ad() { return txt('charms.muska.ad'); }, get ne() { return txt('charms.muska.ne', { a: pct(CHARM.ward) }); }, get tam() { return txt('charms.muska.tam', { a: pct(CHARM.ward) }); }, perde: 2, altin: 0 }),
  tuy: Object.freeze({ get ad() { return txt('charms.tuy.ad'); }, get ne() { return txt('charms.tuy.ne', { a: pct(CHARM.feather) }); }, get tam() { return txt('charms.tuy.tam', { a: pct(CHARM.feather) }); }, perde: 3, altin: 90 }),
  kan: Object.freeze({ get ad() { return txt('charms.kan.ad'); }, get ne() { return txt('charms.kan.ne', { a: pct(CHARM.blood) }); }, get tam() { return txt('charms.kan.tam', { a: pct(CHARM.blood) }); }, perde: 4, altin: 120 }),
  cark: Object.freeze({ get ad() { return txt('charms.cark.ad'); }, get ne() { return txt('charms.cark.ne', { a: pct(CHARM.wheel) }); }, get tam() { return txt('charms.cark.tam', { a: pct(CHARM.wheel) }); }, perde: 6, altin: 150 }),
  nefes: Object.freeze({ get ad() { return txt('charms.nefes.ad'); }, get ne() { return txt('charms.nefes.ne', { a: pct(CHARM.last.at), b: pct(CHARM.last.shield) }); }, get tam() { return txt('charms.tamfes.ne', { a: pct(CHARM.last.at), b: pct(CHARM.last.shield) }); }, perde: 7, altin: 170 })
});
export const CHARM_SLOTS = Object.freeze([2, 5]); // yuvanın açıldığı perde

/* ==================== KAYIT ==================== */
export const freshCharms = () => ({ acik: [], yuva: CHARM_SLOTS.map(() => '') });
export const isCharm = id => typeof id === 'string' && Object.hasOwn(CHARMS, id);
export const charmLock = (save, id) => lockOf(save, CHARMS[id], id, save.tilsim.acik);
export const charmSlotOpen = (save, i) => passed(save) >= CHARM_SLOTS[i];
/* id: '' yuvayı boşaltır. Aynı tılsım iki yuvaya takılamaz: takılıysa yeni yuvaya taşınır. */
export function setCharm(save, i, id) {
  if (!(i in CHARM_SLOTS) || !charmSlotOpen(save, i) || id && (!isCharm(id) || charmLock(save, id))) return false;
  const { yuva } = save.tilsim; if (id) yuva.forEach((x, k) => { if (x === id) yuva[k] = ''; });
  yuva[i] = id; return true;
}
export const activeCharms = save => save.tilsim.yuva.map((id, i, all) => (id && charmSlotOpen(save, i) && !charmLock(save, id) && all.indexOf(id) === i ? id : ''));

/* ==================== SAVAŞ ==================== */
const HOOKS = {
  muska: () => ({ oda: w => guardUp(w, CHARM.ward, true) }),
  tuy: () => ({ kusursuz: w => heal(w, CHARM.feather) }),
  kan: () => ({ olum: w => heal(w, CHARM.blood) }),
  cark: () => ({ isabet: (w, n) => { if (n.kind === 'don') guardUp(w, CHARM.wheel * n.pay); } }),
  nefes(w) {
    const m = recall(w, 'nefes', { left: true }), { at, shield, safe } = CHARM.last;
    return { oda() { m.left = true; }, yara(w) { const h = w.hero; if (m.left && h.hp > 0 && h.hp < h.hpMax * at) { m.left = false; guardUp(w, shield); h.safe = Math.max(h.safe, safe); } } };
  }
};
export function joinCharms(w) { for (const id of new Set(w.hero.kit.charms)) if (id) listen(w, HOOKS[id](w)); }
