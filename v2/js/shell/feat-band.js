/* ============================================================================
 * feat-band.js — Başarım bandı: ekranın üstünde 2,8 sn süzülür, hiçbir şeyi durdurmaz ve dokunuşu tutmaz. Sahne veya sessizlik varsa sırasını bekler.
 * ==========================================================================*/
import { el } from './ui.js';
import { icon } from './icons.js';
import { txt } from '../core/i18n.js';

export const BAND_MS = 2800;
const GAP = 350, MOST = 3; // iki bant arası • arka arkaya bundan çok başarım gelirse kalanı tek bantta toplanır
/* quiet(): şu an gösterilmesin mi • push([{ ad, unvan, puan }]) */
export function createBand({ quiet = () => false, onShow = () => {} } = {}) {
  const box = el('div', { id: 'band', role: 'status', 'aria-live': 'polite' }), queue = []; let timer = 0, open = false; document.body.append(box);
  const later = (run, ms) => { clearTimeout(timer); timer = setTimeout(run, ms); };
  function next() {
    if (open || !queue.length) return; if (quiet() || document.hidden) { later(next, 500); return; }
    const x = queue.length > MOST ? { ad: txt('featBand.next.x.ad', { a: queue.length }), puan: queue.splice(0).reduce((sum, f) => sum + f.puan, 0), unvan: '' } : queue.shift();
    box.replaceChildren(el('span', { className: 'gem' }, icon('usta')), el('span', { className: 'words' }, el('small', { textContent: x.unvan ? txt('featBand.createBand.next.textContent', { a: x.unvan }) : txt('featBand.createBand.next.textContent.2') }), el('b', { textContent: x.ad })), el('i', { className: 'num', textContent: `+${x.puan}` }));
    open = true; box.classList.add('show'); onShow(); later(() => { box.classList.remove('show'); open = false; later(next, GAP); }, BAND_MS);
  }
  return { push(list) { queue.push(...list); next(); }, stop() { clearTimeout(timer); queue.length = 0; box.remove(); } };
}
