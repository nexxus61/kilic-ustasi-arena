/* ============================================================================
 * store-screen.js — Mağaza: üstte etkin olmadığını söyleyen rozet, altında dört özellik kartı. Kartın her yeri aynı bilgi penceresini açar.
 * Yalnızca DOM kurar; metinleri market.js verir.
 * ==========================================================================*/
import { button, el, keyed, line, page, swap } from './ui.js';
import { icon } from './icons.js';

export function showStore({ onBack }) {
  const body = el('div', { className: 'shelf' }), slot = page('store', 'Mağaza', onBack, body);
  return {
    /* v: { badge, note, soon, items: [{ id, ico, ad, alt, ne, icinde: [[ad, renk]], run }] } */
    show(v) { slot.replaceChildren(el('span', { className: 'soon' }, icon('kilit'), v.badge)); swap(body, line(v.note, 'note'), el('ul', { className: 'goods' }, ...v.items.map(x => ware(x, v.soon)))); }
  };
}
/* Düğme sönüktür ama basılır: neden kapalı olduğunu söyler. Tıklama karta da çıkar, işlev bu yüzden yalnızca karttadır. */
function ware({ id, ico, ad, alt, ne, icinde, run }, soon) {
  const buy = keyed(button(soon, null, 'btn small', 'kilit'), `urun-${id}`); buy.setAttribute('aria-disabled', 'true'); buy.setAttribute('aria-label', `${ad}: ${soon}`);
  return el('li', { className: 'card ware', onclick: run }, el('span', { className: 'gem' }, icon(ico)), el('div', { className: 'words' }, el('h2', { textContent: ad }), el('small', { textContent: alt }), line(ne, '')),
    icinde.length > 0 && el('ul', { className: 'samples' }, ...icinde.map(([name, color]) => { const dot = el('i', { 'aria-hidden': 'true' }); dot.style.setProperty('--c', color); return el('li', {}, dot, name); })), buy);
}
