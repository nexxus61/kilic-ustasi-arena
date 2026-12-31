/* ============================================================================
 * endless-ending.js — Sonsuz Çember'in final kancası. Motor her koşuyu kurarken seçilmiş finali buraya sorar; ileride bir finale özel kural
 * yalnızca bu dosyaya yazılır. Bugün yalnızca rozeti ve rengi taşır: bütün çarpanlar 1'dir, dört final de aynı oyunu oynar.
 * ==========================================================================*/
import { ENDINGS } from './story.js';

/* can, hasar, denge: rakibinki • oz: kazandığın öz • guc: senin darben • tehlike: çağ tehlikesinin sıklığı */
export const NEUTRAL = Object.freeze({ can: 1, hasar: 1, denge: 1, oz: 1, guc: 1, tehlike: 1 });
const profile = (rozet, renk, carpan = {}) => Object.freeze({ rozet, renk, carpan: Object.freeze({ ...NEUTRAL, ...carpan }) });
/* rozet: ikon (shell/icons.js) • renk: ekranın vurgusu */
const PROFILES = Object.freeze({ affet: profile('siginak', '#e8b45a'), infaz: profile('kirik', '#c8485a'), muhurle: profile('muhurtasi', '#8fb0dc'), reddet: profile('kafa', '#9a86c8') });

/* Dönen: { id, ad, rozet, renk, carpan }. Final seçilmemişse nötr profil: Admin'in denemesi de aynı motorda koşar. */
export function getEndlessEndingProfile(finalSecimi = null) {
  const id = Object.hasOwn(PROFILES, finalSecimi ?? '') ? finalSecimi : '';
  return id ? { id, ad: ENDINGS[id].son || ENDINGS[id].ad, ...PROFILES[id] } : { id: '', ad: '', rozet: 'sonsuz', renk: '#b8a2ec', carpan: NEUTRAL };
}
