/* ============================================================================
 * gear.js — Savaşa götürülen takım: Demirci'nin kılıcı, Ustalık'ın kuralları, takılı rünler, tılsımlar, ulti ve kostüm. Kayıt ile
 * savaş arasındaki tek köprü; savaş kaydı bilmez, yalnızca takımı okur.
 * ==========================================================================*/
import { kitOf } from './forge.js';
import { trained } from './mastery.js';
import { activeRunes } from './runes.js';
import { activeCharms } from './charms.js';
import { activeUlti } from './ulti.js';
import { activeCostume, dressed } from './costumes.js';
import { styleOf } from './showcase.js';

/* style: Vitrin'in görünüşü. Savaş onu hiç okumaz, yalnızca çizime taşır. */
export const gearOf = save => dressed({ ...trained(kitOf(save.demirci), save.ustalik), runes: activeRunes(save), charms: activeCharms(save), ulti: activeUlti(save), style: styleOf(save) }, activeCostume(save));
