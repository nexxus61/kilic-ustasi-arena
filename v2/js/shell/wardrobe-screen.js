/* ============================================================================
 * wardrobe-screen.js — Kostümler: üstte seçilen kostüm kendi hamlesini yapar, altında altı kostüm ve seçilenin basamakları.
 * Senin olana dokunmak giydirir, olmayana dokunmak yalnızca gösterir. Yalnızca DOM kurar; metinleri wardrobe.js verir.
 * ==========================================================================*/
import { button, coin, el, keyed, line, page, pickable, shard, stageBox, swap } from './ui.js';
import { icon } from './icons.js';
import { bar, deal, stepRow } from './rune-screen.js';
import { txt } from '../core/i18n.js';

export function showWardrobe({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('wardrobeScreen.showWardrobe.canvas.arialabel') }), tag = el('b', { className: 'pass on' }), stage = stageBox(canvas, tag), about = line(''), go = el('div', { className: 'go' }), main = el('div', { className: 'branch' });
  const purse = page('mastery runes boons', txt('wardrobeScreen.showWardrobe.purse'), onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, stage, about), go), main);
  return {
    canvas, flip: stage.flip,
    /* v: { shards, fight: { text, run }, watch: { ad, ne }, note, items: [{ id, face, ad, tarz, text, price, worn, on, run }],
     *      pick: { ad, ne, steps, gain, why, text, price, shard, off, done, run }, wake: null | basamak (rune-screen.js) } */
    show(v) {
      purse.replaceChildren(...[shard(v.shards), v.wake && coin(v.gold)].filter(Boolean)); tag.replaceChildren(icon('kostum', 'ico charm'), el('span', { textContent: v.watch.ad })); about.textContent = v.watch.ne;
      swap(go, keyed(button(v.fight.text, v.fight.run, 'btn primary', 'kilic'), 'savas'));
      swap(main, el('section', { className: 'card' }, el('h2', { textContent: txt('wardrobeScreen.showWardrobe.show.textContent') }), line(v.note), el('div', { className: 'melds', role: 'group', 'aria-label': txt('wardrobeScreen.showWardrobe.show.arialabel') }, ...v.items.map(robe))),
        el('section', { className: 'card' }, el('h2', { textContent: v.pick.ad }), line(v.pick.ne), bar(v.pick.steps),
          el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: v.pick.gain }), el('small', { textContent: v.pick.why })), deal(v.pick)), ...(v.wake ? stepRow(v.wake) : [])));
    }
  };
}
function robe(x) {
  const b = pickable(button('', x.run, `seg meld boon robe live${x.worn ? ' worn' : ''}`), x.on, `kostum-${x.id}`);
  b.replaceChildren(x.face, el('b', { textContent: x.ad }), el('small', { textContent: x.tarz }), el('span', { className: 'state' }, x.price ? shard(x.price) : el('i', { textContent: x.text }))); return b;
}
