/* ============================================================================
 * wardrobe-screen.js — Kostümler: üstte seçilen kostüm kendi hamlesini yapar, yanında iki yuva (güç ve görünüm), iki raf ve seçilenin işi.
 * Senin olana dokunmak giydirir, olmayana dokunmak yalnızca gösterir. Yalnızca DOM kurar; metinleri wardrobe.js verir.
 * ==========================================================================*/
import { battle, button, coin, corner, el, hint, keyed, line, page, pickable, shard, stageBox, stock, swap } from './ui.js';
import { icon } from './icons.js';
import { bar, deal, leadOf, stepRow } from './rune-screen.js';
import { txt } from '../core/i18n.js';

export function showWardrobe({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('wardrobeScreen.showWardrobe.canvas.arialabel') }), tag = el('b', { className: 'pass on' }), stage = stageBox(canvas, tag), about = line(''), go = el('div', { className: 'go' }), main = el('div', { className: 'branch' });
  const slot = page('mastery runes boons brief deep', txt('wardrobeScreen.showWardrobe.purse'), onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, stage, about), go), main);
  return {
    canvas, flip: stage.flip,
    /* v: { shards, rules, voice, fight: { text, run }, watch: { ad, ne }, worn: [{ k, face, ust, ad, alt, pin, on, run }], tabs: [{ id, ad, on, run }], items: [{ id, face, ad, nadir (kozmetikte), tarz, text, price, worn, shut, on, run }],
     *      pick: { ad, ne, steps (kozmetikte null), gain, why, text, price, shard, off, done, run }, use: null | { on, text, note, run } "Görünüm olarak kullan", wake: null | basamak (rune-screen.js), seal: null | Son Mühür rafı { title, items } } */
    show(v) {
      corner(slot, [stock('kirik', shard(v.shards)), v.wake && stock('altin', coin(v.gold))], hint(txt('wardrobeScreen.showWardrobe.purse'), v.rules, v.voice)); tag.replaceChildren(icon('kostum', 'ico charm'), el('span', { textContent: v.watch.ad })); about.textContent = v.watch.ne;
      const lead = leadOf([v.pick, v.wake]); swap(go, battle(v.fight, lead !== null));
      swap(main, el('div', { className: 'worn-pair', role: 'group', 'aria-label': txt('wardrobeScreen.showWardrobe.worn.arialabel') }, ...v.worn.map(nest)),
        el('div', { className: 'segs tabs two', role: 'group', 'aria-label': txt('wardrobeScreen.showWardrobe.show.arialabel.2') }, ...v.tabs.map(t => pickable(button(t.ad, t.run, 'seg'), t.on, `raf-${t.id}`))),
        el('section', { className: 'card' }, el('div', { className: 'melds', role: 'group', 'aria-label': txt('wardrobeScreen.showWardrobe.show.arialabel') }, ...v.items.map(robe))),
        el('section', { className: 'card' }, el('h2', { textContent: v.pick.ad }), line(v.pick.ne), v.pick.steps && bar(v.pick.steps),
          el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: v.pick.gain }), el('small', { textContent: v.pick.why })), deal(v.pick, 'tak', lead === v.pick)), v.use && look(v.use), ...(v.wake ? stepRow(v.wake, lead === v.wake) : [])),
        v.seal && el('section', { className: 'card' }, el('h2', { textContent: v.seal.title }), el('ul', { className: 'last-seal' }, ...v.seal.items.map(sealed))));
    }
  };
}
/* Yuva: şu an giyilen; dokununca rafına götürür. */
const nest = x => { const b = pickable(button('', x.run, 'seg nest'), x.on, x.k); b.replaceChildren(x.face, el('small', { textContent: x.ust }), el('b', { textContent: x.ad }), el('i', {}, x.pin && icon('kilit', 'ico lock'), x.alt)); return b; };
const look = u => el('div', { className: 'look-row' }, keyed(pickable(button(u.text, u.run, `btn look${u.on ? ' on' : ''}`, 'vitrin'), u.on, 'gorunum'), 'gorunum'), u.note && el('small', { textContent: u.note }));
function robe(x) {
  const b = pickable(button('', x.run, `seg meld boon robe live${x.nadir ? ` rar rar-${x.nadir}` : ''}${x.worn ? ' worn' : ''}${x.shut ? ' shut' : ''}`), x.on, `kostum-${x.id}`);
  b.replaceChildren(x.face, el('b', { textContent: x.ad }), el('small', { className: x.nadir ? 'grade' : '', textContent: x.tarz }), el('span', { className: 'state' }, x.shut && icon('kilit', 'ico lock'), x.price ? shard(x.price) : x.text && el('i', { textContent: x.text }))); return b;
}
/* Dokununca sahnede görünür. Seçilen yol açıktır, öteki üçü yalnızca siluettir. */
const sealed = x => { const b = pickable(button('', x.run, 'seg seal-pick'), x.seen, `muhur-${x.id}`); b.replaceChildren(el('span', { className: 'garb' }, x.face, !x.on && icon('kilit', 'ico lock')), el('span', { className: 'words' }, el('b', { textContent: x.ad }), el('i', { textContent: `${x.badge} • ${x.yol}` }), el('small', { textContent: x.text }))); return el('li', { className: x.on ? 'on' : '' }, b); };
