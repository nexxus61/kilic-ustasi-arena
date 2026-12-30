/* ============================================================================
 * charms.js — Tılsımlar: hayatta tutan iki yuva. Hepsi combat.js → heal ve guardUp'tan geçer; odanın iyileşme bütçesi ve kalkan
 * tavanı burada da serttir, iki tılsım üst üste gelse de aşılmaz. Savaşa yalnızca hooks.js üzerinden bağlanır.
 * ==========================================================================*/
import { guardUp, heal } from './combat.js';
import { listen } from './hooks.js';
import { lockOf, passed } from './unlock.js';

/* Paylar canının payıdır. */
export const CHARM = Object.freeze({ ward: 0.1, feather: 0.03, blood: 0.025, wheel: 0.025, last: Object.freeze({ at: 0.25, shield: 0.15, safe: 0.8 }) });
const pct = x => `%${(x * 100).toLocaleString('tr-TR')}`;
/* perde: geçilince açılır • altin: bedeli */
export const CHARMS = Object.freeze({
  muska: Object.freeze({ ad: 'Kale Muskası', ne: `Her odaya canının ${pct(CHARM.ward)}'u kadar kalkanla girersin.`, perde: 2, altin: 0 }),
  tuy: Object.freeze({ ad: 'Ak Tüy', ne: `Kusursuz kaçınma canının ${pct(CHARM.feather)}'ünü geri verir.`, perde: 3, altin: 90 }),
  kan: Object.freeze({ ad: 'Kan Taşı', ne: `Düşen her rakip canının ${pct(CHARM.blood)}'ini geri verir.`, perde: 4, altin: 120 }),
  cark: Object.freeze({ ad: 'Demir Çark', ne: `DÖN'ün kestiği her rakip ${pct(CHARM.wheel)} kalkan verir.`, perde: 6, altin: 150 }),
  nefes: Object.freeze({ ad: 'Son Nefes', ne: `Odada bir kez: canın ${pct(CHARM.last.at)}'in altına inince ${pct(CHARM.last.shield)} kalkan ve kısa bir dokunulmazlık.`, perde: 7, altin: 170 })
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
  nefes() {
    let left = true; const { at, shield, safe } = CHARM.last;
    return { oda() { left = true; }, yara(w) { const h = w.hero; if (left && h.hp > 0 && h.hp < h.hpMax * at) { left = false; guardUp(w, shield); h.safe = Math.max(h.safe, safe); } } };
  }
};
export function joinCharms(w) { for (const id of new Set(w.hero.kit.charms)) if (id) listen(w, HOOKS[id]()); }
