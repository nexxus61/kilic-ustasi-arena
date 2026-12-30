/* ============================================================================
 * unlock.js — Rün, tılsım ve ulti aynı yoldan açılır: önce perdesi geçilir, sonra altınla alınır (bedavası hemen senindir).
 * Güç eğrisi burada değildir: üçü de vuruşunu takımın gücünden alır, güç tavanı büyüyünce kendiliğinden büyür.
 * ==========================================================================*/
import { ACT } from './road.js';

/* Altının tavanı ve tek kazanç yolu: yol ve görevler buradan öder. */
export const GOLD_CAP = 1e7;
export const earn = (save, gold) => { save.altin = Math.min(GOLD_CAP, save.altin + Math.max(0, Math.floor(gold) || 0)); };
export const passed = save => Math.floor(save.enBolum / ACT); // geçilen perde
/* item: { perde, altin } • Dönen: '' senin • 'yol' perdesi geçilmedi • 'altin' altın yetmiyor • 'al' alınabilir */
export function lockOf(save, item, id, owned) {
  if (passed(save) < item.perde) return 'yol';
  return !item.altin || owned.includes(id) ? '' : save.altin < item.altin ? 'altin' : 'al';
}
export function buy(save, item, id, owned) {
  if (lockOf(save, item, id, owned) !== 'al') return false;
  save.altin -= item.altin; owned.push(id); return true;
}
/* Kayıttan okunan liste: tanınmayan, bedava olan ve perdesi geçilmemiş ad alınmaz. */
export const cleanOwned = (save, table, list) => (Array.isArray(list) ? Object.keys(table).filter(id => table[id].altin && passed(save) >= table[id].perde && list.includes(id)) : []);
