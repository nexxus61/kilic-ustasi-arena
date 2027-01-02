/* ============================================================================
 * showcase-screen.js — Vitrin: üstte seçilen görünüşün canlı hâli, altında dört raf ve seçilenin durumu.
 * Senin olana dokunmak takar, olmayana dokunmak yalnızca gösterir. Yalnızca DOM kurar; metinleri showroom.js verir.
 * ==========================================================================*/
import { battle, button, coin, corner, el, line, page, pickable, stageBox, stock, swap } from './ui.js';
import { icon } from './icons.js';
import { deal, leadOf } from './rune-screen.js';
import { txt } from '../core/i18n.js';

/* Kurucu rozeti: ana menüde ve Vitrin'de aynıdır. */
export const founder = () => el('span', { className: 'founder' }, icon('kurucu'), el('b', { textContent: txt('showcaseScreen.founder.textContent') }));

export function showShowcase({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('showcaseScreen.showShowcase.canvas.arialabel') }), tag = el('b', { className: 'pass on' }), stage = stageBox(canvas, tag), about = line(''), go = el('div', { className: 'go' }), main = el('div', { className: 'branch' });
  const purse = page('mastery runes boons', txt('showcaseScreen.showShowcase.purse'), onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, stage, about), go), main);
  return {
    canvas, flip: stage.flip,
    /* v: { gold, fight: { text, run }, watch: { ad, ne }, founder, tabs: [{ id, ad, on, run }], title, note, items: [{ id, face, ad, need, text, price, worn, shut, on, run }], pick: { ad, why, text, price, off, done, run }, seal: Son Mühür rafı { title, items: [{ id, on, seen, ad, yol, badge, text, run, use }] }, seçimden önce null } */
    show(v) {
      corner(purse, [stock('altin', coin(v.gold))]); tag.replaceChildren(icon('vitrin', 'ico charm'), el('span', { textContent: v.watch.ad })); about.textContent = v.watch.ne;
      const lead = leadOf([v.pick]); swap(go, battle(v.fight, lead !== null));
      swap(main, el('div', { className: 'segs tabs four', role: 'group', 'aria-label': txt('showcaseScreen.showShowcase.show.arialabel') }, ...v.tabs.map(t => pickable(button(t.ad, t.run, 'seg'), t.on, `raf-${t.id}`))),
        el('section', { className: 'card' }, el('h2', { textContent: v.title }), v.founder && founder(), line(v.note), el('div', { className: 'melds', role: 'group', 'aria-label': v.title }, ...v.items.map(piece)),
          el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: v.pick.ad }), el('small', { textContent: v.pick.why })), deal(v.pick, 'tak', lead === v.pick))), v.seal && el('section', { className: 'card' }, el('h2', { textContent: v.seal.title }), el('ul', { className: 'last-seal' }, ...v.seal.items.map(sealed))));
    }
  };
}
function piece(x) {
  const b = pickable(button('', x.run, `seg meld boon robe live${x.worn ? ' worn' : ''}${x.shut ? ' shut' : ''}`), x.on, `parca-${x.id}`);
  b.replaceChildren(x.face || icon(x.id === 'kurucu' ? 'kurucu' : 'unvan', 'ico charm'), el('b', { textContent: x.ad }), el('small', { textContent: x.need }), el('span', { className: 'state' }, x.shut && icon('kilit', 'ico lock'), x.price ? coin(x.price) : x.text && el('i', { textContent: x.text }))); return b;
}
/* Dokununca sahnede görünür. Seçilen yol açıktır ve giyilir, öteki üçü yalnızca siluettir. */
const sealed = x => { const b = pickable(button('', x.run, 'seg seal-pick'), x.seen, `muhur-${x.id}`); b.replaceChildren(el('span', { className: 'garb' }, x.face, !x.on && icon('kilit', 'ico lock')), el('span', { className: 'words' }, el('b', { textContent: x.ad }), el('i', { textContent: `${x.badge} • ${x.yol}` }), el('small', { textContent: x.text }))); return el('li', { className: x.on ? 'on' : '' }, b, x.use && x.seen && keyed(button(x.use.text, x.use.run, 'btn small', 'kostum'), 'muhur-giy')); };
