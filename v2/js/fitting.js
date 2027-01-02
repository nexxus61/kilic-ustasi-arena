/* ============================================================================
 * fitting.js — Mağaza'nın provası: denenen görünüşü sığınağa, savaşa ve profile giydirir. Yalnızca bellektedir; kayda, takıma ve sayılara dokunmaz.
 * Olağan oyunda prova Mağaza sayfasında biter. Admin'in anahtarı açıkken sayfadan çıkınca da sürer; oyun yenilenince söner.
 * ==========================================================================*/
import { THEMES } from './core/goods.js';
import { renew } from './practice.js';

let kept = null, keep = false; // sayfadan çıkınca da giyilen • Admin'in anahtarı
export const keeping = () => keep, worn = () => kept;
export function setKeeping(on) { keep = on; if (!on) kept = null; renew(); }
/* Mağaza'da denenen her görünüş öncekinin üstüne eklenir: iz ile zırh birlikte görülebilsin. */
export function wear(dene) { if (!keep || !dene) return; kept = { ...kept, ...dene }; renew(); }

const pick = (from, keys) => Object.fromEntries(keys.filter(k => from[k]).map(k => [k, from[k]]));
/* Sığınağın görünüşüne eklenen (refuge.js → refugeOf) */
export const roomLook = (x = kept) => (x ? { ...pick(x, ['iz', 'parilti', 'amblem', 'giysi', 'kilic']), ...(x.tema && { fark: THEMES[x.tema] }) } : null);
/* Savaşın takımına giden: yalnızca çizimin okuduğu alanlar */
export const kitLook = (kit, x = kept) => (x ? { ...kit, ...pick(x, ['kilic']), style: { ...kit.style, ...pick(x, ['iz', 'parilti', 'amblem', 'unvan', 'giysi', 'vurus']) } } : kit);
