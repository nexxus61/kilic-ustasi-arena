/* ============================================================================
 * gear.js — Savaşa götürülen takım: Demirci'nin kılıcı, Ustalık'ın kuralları ve takılı rünler. Kayıt ile savaş arasındaki
 * tek köprü; savaş kaydı bilmez, yalnızca takımı okur.
 * ==========================================================================*/
import { kitOf } from './forge.js';
import { trained } from './mastery.js';
import { activeRunes } from './runes.js';

export const gearOf = save => ({ ...trained(kitOf(save.demirci), save.ustalik), runes: activeRunes(save) });
