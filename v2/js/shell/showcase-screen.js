/* ============================================================================
 * showcase-screen.js — Vitrin: üstte seçilen görünüşün canlı hâli, altında dört raf ve seçilenin durumu.
 * Senin olana dokunmak takar, olmayana dokunmak yalnızca gösterir. Yalnızca DOM kurar; metinleri showroom.js verir.
 * ==========================================================================*/
import { button, coin, el, keyed, line, page, pickable, swap } from './ui.js';
import { icon } from './icons.js';
import { deal } from './rune-screen.js';

/* Kurucu rozeti: ana menüde ve Vitrin'de aynıdır. */
export const founder = () => el('span', { className: 'founder' }, icon('kurucu'), el('b', { textContent: 'Kurucu' }));

export function showShowcase({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': 'Seçtiğin görünüşün arenadaki hâli' }), tag = el('b', { className: 'pass on' }), about = line(''), go = el('div', { className: 'go' }), main = el('div', { className: 'branch' });
  const purse = page('mastery runes boons', 'Vitrin', onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, el('div', { className: 'stage' }, canvas, tag), about), go), main);
  return {
    canvas,
    /* v: { gold, fight: { text, run }, watch: { ad, ne }, founder, tabs: [{ id, ad, on, run }], title, note, items: [{ id, face, ad, need, text, price, worn, shut, on, run }], pick: { ad, why, text, price, off, done, run } } */
    show(v) {
      purse.replaceChildren(coin(v.gold)); tag.replaceChildren(icon('vitrin', 'ico charm'), el('span', { textContent: v.watch.ad })); about.textContent = v.watch.ne;
      swap(go, keyed(button(v.fight.text, v.fight.run, 'btn primary', 'kilic'), 'savas'));
      swap(main, el('div', { className: 'segs tabs four', role: 'group', 'aria-label': 'Raf' }, ...v.tabs.map(t => pickable(button(t.ad, t.run, 'seg'), t.on, `raf-${t.id}`))),
        el('section', { className: 'card' }, el('h2', { textContent: v.title }), v.founder && founder(), line(v.note), el('div', { className: 'melds', role: 'group', 'aria-label': v.title }, ...v.items.map(piece)),
          el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: v.pick.ad }), el('small', { textContent: v.pick.why })), deal(v.pick))));
    }
  };
}
function piece(x) {
  const b = pickable(button('', x.run, `seg meld boon robe live${x.worn ? ' worn' : ''}${x.shut ? ' shut' : ''}`), x.on, `parca-${x.id}`);
  b.replaceChildren(x.face || icon(x.id === 'kurucu' ? 'kurucu' : 'unvan', 'ico charm'), el('b', { textContent: x.ad }), el('small', { textContent: x.need }), el('span', { className: 'state' }, x.shut && icon('kilit', 'ico lock'), x.price ? coin(x.price) : x.text && el('i', { textContent: x.text }))); return b;
}
