/* ============================================================================
 * boon-screen.js — Tılsım ve Ulti: üstte seçilenin canlı gösterimi, altında iki sekme. Senin olana dokunmak takar,
 * senin olmayana dokunmak yalnızca gösterir.
 * ==========================================================================*/
import { button, coin, el, keyed, line, page, pickable, swap } from './ui.js';
import { icon } from './icons.js';
import { deal, socket } from './rune-screen.js';

const charm = id => icon(id, 'ico charm');

export function showBoons({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': 'Seçtiğinin savaşta ne yaptığı' }), tag = el('b', { className: 'pass on' }), about = line(''), go = el('div', { className: 'go' }), main = el('div', { className: 'branch' });
  const purse = page('mastery runes boons', 'Tılsım ve Ulti', onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, el('div', { className: 'stage' }, canvas, tag), about), go), main);
  return {
    canvas,
    /* v: { gold, fight: { text, run }, watch: { ico, ad, ne }, tabs: [{ id, ad, on, run }], title, note, slots: [yuva] veya null,
     *      items: [{ id, ad, ne, text, price, lock, worn, on, run }], pick: { ad, ne, text, price, off, quiet, why, run }, rank: { steps, ne, text, price, off, why, run } veya null } */
    show(v) {
      purse.replaceChildren(coin(v.gold)); tag.replaceChildren(charm(v.watch.ico), el('span', { textContent: v.watch.ad })); about.textContent = v.watch.ne;
      swap(go, keyed(button(v.fight.text, v.fight.run, 'btn primary', 'kilic'), 'savas'));
      swap(main, el('div', { className: 'segs tabs', role: 'group', 'aria-label': 'Bölüm' }, ...v.tabs.map(t => pickable(button(t.ad, t.run, 'seg'), t.on, `sekme-${t.id}`))),
        el('section', { className: 'card' }, el('h2', { textContent: v.title }), v.slots && el('div', { className: 'segs slots two', role: 'group', 'aria-label': 'Yuva' }, ...v.slots.map(s => socket(s, charm))), line(v.note),
          el('div', { className: 'melds', role: 'group', 'aria-label': v.title }, ...v.items.map(boon)),
          el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: v.pick.ad }), el('small', { textContent: v.pick.why || v.pick.state })), deal(v.pick))),
        v.rank && el('section', { className: 'card' }, el('h2', { textContent: `${v.pick.ad} gücü` }), el('div', { className: 'ranks', role: 'img', 'aria-label': `${v.rank.steps.length} basamağın ${v.rank.steps.filter(Boolean).length} tanesi` }, ...v.rank.steps.map(on => el('i', { className: on ? 'on' : '' }))),
          el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: v.rank.ne }), el('small', { textContent: v.rank.why })), deal(v.rank, 'guc'))));
    }
  };
}
function boon(x) {
  const b = pickable(button('', x.run, `seg meld boon${x.worn ? ' live worn' : ''}${x.lock === 'yol' ? ' shut' : ''}`), x.on, `secim-${x.id}`);
  b.replaceChildren(charm(x.id), el('b', { textContent: x.ad }), el('small', { textContent: x.ne }), el('span', { className: 'state' }, x.lock === 'yol' && icon('kilit', 'ico lock'), x.lock && x.lock !== 'yol' ? coin(x.price) : el('i', { textContent: x.text }))); return b;
}
