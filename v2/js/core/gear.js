/* ============================================================================
 * gear.js — Savaşa götürülen takım: Demirci'nin kılıcı, Ustalık'ın kuralları, takılı rünler, tılsımlar ve ulti. Kayıt ile
 * savaş arasındaki tek köprü; savaş kaydı bilmez, yalnızca takımı okur.
 * ==========================================================================*/
import { kitOf } from './forge.js';
import { trained } from './mastery.js';
import { activeRunes } from './runes.js';
import { activeCharms } from './charms.js';
import { activeUlti } from './ulti.js';

export const gearOf = save => ({ ...trained(kitOf(save.demirci), save.ustalik), runes: activeRunes(save), charms: activeCharms(save), ulti: activeUlti(save) });
