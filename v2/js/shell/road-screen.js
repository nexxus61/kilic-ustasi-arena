/* ============================================================================
 * road-screen.js — Bölümler: on perdenin yolu. Dokunulan perdenin ayrıntısı altında (geniş ekranda yanında) açılır.
 * ==========================================================================*/
import { button, coin, el, keyed, off, page, swap } from './ui.js';
import { icon } from './icons.js';
import { steps } from './home-screen.js';

export function showRoad({ onBack }) {
  const list = el('div', { className: 'road-list' }), purse = page('road', 'Bölümler', onBack, list);
  let first = true;
  return {
    /* v: { gold, picked, acts: [{ n, state: 'gecti' | 'acik' | 'kilit', range, text, rooms, run }],
     *      detail: { title, gold, goldNote, lines: [{ face, title, text }], main: { text, run }, extra: { text, run } | null } } */
    show(v) {
      purse.replaceChildren(coin(v.gold));
      const rows = v.acts.map(a => {
        const on = a.n === v.picked, b = keyed(off(el('button', { type: 'button', className: `plate act-row ${a.state}${on ? ' on' : ''}`, onclick: a.run, 'aria-expanded': on },
          el('b', { className: 'medal num', textContent: a.n }), el('span', { className: 'act-name' }, el('b', { textContent: `Perde ${a.n}` }), el('small', { className: 'val', textContent: a.range })),
          el('span', { className: 'act-state' }, a.state !== 'acik' && icon(a.state === 'gecti' ? 'tamam' : 'kilit'), el('small', { textContent: a.text })), steps(a.rooms)), a.state === 'kilit'), `perde${a.n}`);
        return on ? [b, detail(v.detail)] : [b];
      });
      swap(list, ...rows.flat());
      if (first) { first = false; const at = list.querySelector('.act-row.on'); if (at && v.picked > 2) at.scrollIntoView({ block: 'center' }); }
    }
  };
}
const detail = d => el('section', { className: 'card act-detail', 'aria-label': d.title },
  el('div', { className: 'headline' }, el('h2', { textContent: d.title }), el('span', { className: 'gain' }, coin(d.gold), el('small', { textContent: d.goldNote }))),
  ...d.lines.map(x => el('div', { className: 'foe' }, x.face || icon('usta', 'ico emblem'), el('p', {}, el('b', { textContent: x.title }), el('span', { textContent: x.text })))),
  keyed(button(d.main.text, d.main.run, 'btn primary', 'kilic'), 'gir'), d.extra && keyed(button(d.extra.text, d.extra.run), 'bastan'));
