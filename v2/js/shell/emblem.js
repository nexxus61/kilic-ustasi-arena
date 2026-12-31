/* ============================================================================
 * emblem.js — Hikâyenin beş simgesi. Sayfada, tuvalde ve sahnede aynı dosya kullanılır; hangi hâlin gösterileceğini çağıran söyler (core/story.js → EMBLEMS).
 * ==========================================================================*/
import { el } from './ui.js';

const srcOf = id => `./assets/emblems/${id}.webp`, art = {};
export const emblem = (id, className = 'emblem') => el('img', { className, alt: '', width: 512, height: 512, draggable: false, decoding: 'async', src: srcOf(id) });
/* Tuval için: ilk istekte inmeye başlar, inene kadar null. İnternetsizken inemeyen simge, bağlantı gelince yeniden istenir. */
export function emblemArt(id) { if (!id) return null; if (!art[id]) { art[id] = new Image(); art[id].onerror = () => window.addEventListener('online', () => { delete art[id]; }, { once: true }); art[id].src = srcOf(id); } return art[id].complete && art[id].naturalWidth ? art[id] : null; }
