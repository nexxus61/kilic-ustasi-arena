/* ============================================================================
 * loops-screen.js — Kayıp Döngüler'in sayfası: iki sekme. Kilitli kırık yalnızca eşiğini söyler. Yalnızca DOM kurar; metinleri loops.js verir.
 * ==========================================================================*/
import { button, el, keyed, line, page, pickable, swap, vista } from './ui.js';
import { icon } from './icons.js';
import { txt } from '../core/i18n.js';

export function showLoops({ title, note, onBack }) {
  const { canvas, box } = vista(txt('loopsScreen.showLoops')), main = el('div', { className: 'branch' }); page('loops', title, onBack, box, line(note, 'murmur'), main);
  return {
    canvas,
    /* v: { tabs: [{ id, ad, on, run }], empty, hint, shards: [{ id, open, ad, text }], scenes: [{ id, ad, text, run }] } */
    show({ tabs, empty, hint = '', shards = [], scenes = [] }) {
      swap(main, el('div', { className: 'segs tabs', role: 'group', 'aria-label': title }, ...tabs.map(t => pickable(button(t.ad, t.run, 'seg'), t.on, `sekme-${t.id}`))), empty && line(empty),
        shards.length > 0 && el('ul', { className: 'shards' }, ...shards.map(shard)), hint && line(hint),
        scenes.length > 0 && el('ul', { className: 'reels' }, ...scenes.map(x => el('li', { className: 'card' }, el('h2', { textContent: x.ad }), keyed(button(x.text, x.run, 'btn', 'oyna'), `izle-${x.id}`)))));
    }
  };
}
export const shard = x => el('li', { className: `card relic${x.open ? '' : ' shut'}` }, icon(x.open ? 'kirik' : 'kilit'), el('div', {}, el('h2', { textContent: x.ad }), x.text && line(x.text, 'words')));
