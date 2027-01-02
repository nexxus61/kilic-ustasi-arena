/* ============================================================================
 * road-screen.js — Bölümler: bir çağın on perdesi. Yandaki çağa oklarla geçilir. Dokunulan perdenin ayrıntısı altında (geniş ekranda yanında) açılır.
 * ==========================================================================*/
import { button, coin, corner, el, keyed, off, page, stock, swap, vista } from './ui.js';
import { icon } from './icons.js';
import { steps } from './home-screen.js';
import { txt } from '../core/i18n.js';

export function showRoad({ onBack }) {
  const { canvas, box } = vista(txt('roadScreen.showRoad')), bar = el('nav', { className: 'age-bar', 'aria-label': txt('roadScreen.showRoad.bar.arialabel') }), far = el('div', { className: 'far' }), list = el('div', { className: 'road-list' }), purse = page('road', txt('roadScreen.showRoad.purse'), onBack, box, bar, far, list);
  let age = null;
  return {
    canvas,
    /* v: { gold, picked, total: { at, of, text } (yolun görünen tavanı), age: { no, ad, range, back, next } (geçilecek çağ yoksa null), acts: [{ n, state: 'gecti' | 'acik' | 'kilit', range, text, rooms, run }],
     *      detail: { title, gold, goldNote, lines: [{ face, title, text }], main: { text, run }, extra: { text, run } | null } } */
    show(v) {
      corner(purse, [stock('altin', coin(v.gold))]);
      const turn = (k, label, run) => keyed(off(el('button', { type: 'button', className: `tool turn ${k}`, 'aria-label': label, onclick: run }, icon('geri')), !run), k);
      swap(bar, turn('once', txt('roadScreen.showRoad.show'), v.age.back), el('p', {}, el('b', { textContent: v.age.ad }), el('small', { className: 'val', textContent: txt('roadScreen.showRoad.show.textContent', { a: v.age.no, b: v.age.range }) })), turn('sonra', txt('roadScreen.showRoad.show.2'), v.age.next));
      const fill = el('i'); fill.style.width = `${v.total.at / v.total.of * 100}%`; swap(far, el('div', { className: 'fillbar' }, fill), el('b', { className: 'num', textContent: v.total.text })); far.setAttribute('role', 'img'); far.setAttribute('aria-label', txt('roadScreen.showRoad.show.3', { a: v.total.of, b: v.total.at }));
      const rows = v.acts.map(a => {
        const on = a.n === v.picked, b = keyed(off(el('button', { type: 'button', className: `plate act-row ${a.state}${on ? ' on' : ''}`, onclick: a.run, 'aria-expanded': on },
          el('b', { className: 'medal num', textContent: a.n }), el('span', { className: 'act-name' }, el('b', { textContent: txt('roadScreen.rows.b.textContent', { a: a.n }) }), el('small', { className: 'val', textContent: a.range })),
          el('span', { className: 'act-state' }, a.state !== 'acik' && icon(a.state === 'gecti' ? 'tamam' : 'kilit'), el('small', { textContent: a.text })), steps(a.rooms)), a.state === 'kilit'), `perde${a.n}`);
        return on ? [b, detail(v.detail)] : [b];
      });
      swap(list, ...rows.flat());
      if (age !== v.age.no) { age = v.age.no; const at = list.querySelector('.act-row.on'); if (at && (v.picked - 1) % 10 > 1) at.scrollIntoView({ block: 'center' }); else window.scrollTo(0, 0); }
    }
  };
}
const detail = d => el('section', { className: 'card act-detail', 'aria-label': d.title },
  el('div', { className: 'headline' }, el('h2', { textContent: d.title }), el('span', { className: 'gain' }, coin(d.gold), el('small', { textContent: d.goldNote }))),
  ...d.lines.map(x => el('div', { className: 'foe' }, x.face || icon('usta', 'ico emblem'), el('p', {}, el('b', { textContent: x.title }), el('span', { textContent: x.text })))),
  keyed(button(d.main.text, d.main.run, 'btn primary', 'kilic'), 'gir'), d.extra && keyed(button(d.extra.text, d.extra.run), 'bastan'));
