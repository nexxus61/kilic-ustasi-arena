/* ============================================================================
 * gear.js — Savaşa götürülen takım: Demirci'nin kılıcı, Ustalık'ın kuralları, takılı rünler, tılsımlar, ulti, kostüm, Yasak Ocak'ın kırılımları, Uyanış Katmanı ve
 * en son Vitrin'in tavanlı bonusu. Kayıt ile savaş arasındaki tek köprü; savaş kaydı bilmez, yalnızca takımı okur.
 * ==========================================================================*/
import { kitOf } from './forge.js';
import { trained } from './mastery.js';
import { activeRunes } from './runes.js';
import { activeCharms } from './charms.js';
import { activeUlti } from './ulti.js';
import { activeCostume, dressed } from './costumes.js';
import { activeEmbers } from './embers.js';
import { perked, perksOf, styleOf } from './showcase.js';
import { FIGHTER_KITS } from './fighter-kits.js';
import { awakened } from './awaken.js';

/* Seçilen kahramanın kontratı. Seçmemiş eski kayıt, yarıda kalan perdesini ortak kitle bitirir. */
export const fighterOf = save => FIGHTER_KITS[save.hikaye.seciliKarakter] || null;
/* Yalnızca kılıç ve kahraman: menü sahneleri bir kuralı tek başına gösterirken bunu kullanır. */
export const plainOf = save => kitOf(save.demirci, fighterOf(save));
/* style: Vitrin'in görünüşü; savaş onu hiç okumaz, yalnızca çizime taşır. Bonusu perked ile sayılara ayrıca işlenir. */
export const gearOf = save => perked(awakened(dressed({ ...trained(plainOf(save), save.ustalik), runes: activeRunes(save), charms: activeCharms(save), ulti: activeUlti(save), embers: activeEmbers(save), style: styleOf(save) }, activeCostume(save)), save), perksOf(save).etki);
