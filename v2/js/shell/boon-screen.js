/* ============================================================================
 * boon-screen.js — Tılsım ve Ulti: üstte seçilenin canlı gösterimi, altında iki sekme. Senin olana dokunmak takar,
 * senin olmayana dokunmak yalnızca gösterir.
 * ==========================================================================*/
import { battle, button, coin, corner, el, hint, page, pickable, shard, stageBox, stock, swap } from './ui.js';
import { icon } from './icons.js';
import { emblem } from './emblem.js';
import { deal, leadOf, socket, stepRow } from './rune-screen.js';
import { txt } from '../core/i18n.js';

const charm = id => icon(id, 'ico charm');

export function showBoons({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('boonScreen.showBoons.canvas.arialabel') }), tag = el('b', { className: 'pass on' }), stage = stageBox(canvas, tag), about = el('p', { className: 'note' }), go = el('div', { className: 'go' }), main = el('div', { className: 'branch' });
  const slot = page('mastery runes boons brief deep', txt('boonScreen.showBoons.purse'), onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, stage, about), go), main);
  return {
    canvas, flip: stage.flip,
    /* v: { gold, rules, voice, shards (yoksa null), fight: { text, run }, watch: { ico, ad, ne }, tabs: [{ id, ad, on, run }], title, slots: [yuva] veya null,
     *      items: [{ id, ad, ne, text, price, lock, worn, on, run }], pick: { ad, ne, text, price, off, quiet, why, run }, ranks: [{ k, ad, steps, ne, text, price, shard, off, why, run }], oath: { emblem, yemin, ad, soz } veya null } */
    show(v) {
      corner(slot, [v.shards !== null && stock('kirik', shard(v.shards)), stock('altin', coin(v.gold))], hint(v.title, v.rules, v.voice)); tag.replaceChildren(charm(v.watch.ico), el('span', { textContent: v.watch.ad })); about.textContent = v.watch.ne;
      const lead = leadOf([v.pick, ...v.ranks]); swap(go, battle(v.fight, lead !== null));
      swap(main, el('div', { className: 'segs tabs', role: 'group', 'aria-label': txt('boonScreen.showBoons.show.arialabel') }, ...v.tabs.map(t => pickable(button(t.ad, t.run, 'seg'), t.on, `sekme-${t.id}`))),
        el('section', { className: 'card' }, v.slots && el('div', { className: 'segs slots two', role: 'group', 'aria-label': txt('boonScreen.showBoons.show.arialabel.2') }, ...v.slots.map(s => socket(s, charm))), v.oath && el('div', { className: 'vow' }, emblem(v.oath.emblem), el('p', {}, el('b', { textContent: `${v.oath.yemin}: ${v.oath.ad}` }), el('span', { textContent: v.oath.soz }))),
          el('div', { className: 'melds', role: 'group', 'aria-label': v.title }, ...v.items.map(boon)),
          el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: v.pick.ad }), el('small', { textContent: v.pick.why || v.pick.state })), deal(v.pick, 'tak', lead === v.pick))),
        v.ranks.length > 0 && el('section', { className: 'card' }, el('h2', { textContent: txt('boonScreen.showBoons.show.textContent', { a: v.pick.ad }) }), ...v.ranks.flatMap(r => stepRow(r, lead === r))));
    }
  };
}
function boon(x) {
  const b = pickable(button('', x.run, `seg meld boon${x.worn ? ' live worn' : ''}${x.lock === 'yol' ? ' shut' : ''}`), x.on, `secim-${x.id}`);
  b.replaceChildren(charm(x.id), el('b', { textContent: x.ad }), el('small', { textContent: x.ne }), el('span', { className: 'state' }, x.lock === 'yol' && icon('kilit', 'ico lock'), x.lock && x.lock !== 'yol' ? coin(x.price) : el('i', { textContent: x.text }))); return b;
}
