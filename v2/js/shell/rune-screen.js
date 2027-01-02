/* ============================================================================
 * rune-screen.js — Rünler: üstte tepkimenin canlı gösterimi, altında üç yuva, beş element ve on tepkimenin rehberi.
 * Önce yuva, sonra element seçilir. Senin olmayana dokunmak almaz, yalnızca gösterir.
 * ==========================================================================*/
import { battle, button, coin, corner, el, hint, keyed, line, off, page, pickable, shard, stageBox, stock, swap } from './ui.js';
import { icon } from './icons.js';
import { txt } from '../core/i18n.js';

/* Elementin ikonu kendi renginde durur. */
export const rune = (id, className = '') => icon(id, `ico rune el-${id} ${className}`);

export function showRunes({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('runeScreen.showRunes.canvas.arialabel') }), tag = el('b', { className: 'pass on' }), stage = stageBox(canvas, tag), about = line(''), go = el('div', { className: 'go' }), main = el('div', { className: 'branch' }); let every = false; // bütün tepkimeler mi, yalnızca senin kurdukların mı
  const slot = page('mastery runes brief deep', txt('runeScreen.showRunes.purse'), onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, stage, about), go), main);
  return {
    canvas, flip: stage.flip,
    /* v: { gold, rules, voice, fight: { text, run }, watch: { ad, ne, of }, slots: [{ id, el, ad, text, open, on, run }], elements: [{ id, ad, text, price, lock, worn, on, run }],
     *      pick: { ad, ne, text, price, off, quiet, why, run }, reactions: [{ id, ad, ne, of, live, on, run }], traps: [{ face, ad, el, elAd, live }], wake: null | basamak (stepRow) } */
    show(v) {
      corner(slot, [v.wake && stock('kirik', shard(v.shards)), stock('altin', coin(v.gold))], hint(txt('runeScreen.showRunes.purse'), v.rules, v.voice)); tag.replaceChildren(...v.watch.of.map(id => rune(id)), el('span', { textContent: v.watch.ad })); about.textContent = v.watch.ne;
      const lead = leadOf([v.pick, v.wake]), mine = v.reactions.filter(r => r.live), list = every ? [...mine, ...v.reactions.filter(r => !r.live)] : mine;
      swap(go, battle(v.fight, lead !== null));
      swap(main, el('section', { className: 'card' }, el('h2', { textContent: txt('runeScreen.showRunes.show.textContent') }), el('div', { className: 'segs slots', role: 'group', 'aria-label': txt('runeScreen.showRunes.show.arialabel') }, ...v.slots.map(s => socket(s))),
        el('div', { className: 'gems', role: 'group', 'aria-label': txt('runeScreen.showRunes.show.arialabel.2') }, ...v.elements.map(gem)),
        el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: v.pick.ad }), el('small', { textContent: v.pick.ne })), deal(v.pick, 'tak', lead === v.pick)), v.pick.why && line(v.pick.why), ...(v.wake ? stepRow(v.wake, lead === v.wake) : [])),
      el('section', { className: 'card' }, el('h2', { textContent: txt('runeScreen.showRunes.show.textContent.2') }), !mine.length && line(txt('runeScreen.showRunes.none')), list.length > 0 && el('div', { className: 'melds' }, ...list.map(meld)), keyed(button(every ? txt('runeScreen.showRunes.fewer') : txt('runeScreen.showRunes.every', { n: v.reactions.length }), () => { every = !every; this.show(v); }, 'btn small quiet'), 'hepsi')),
      el('section', { className: 'card' }, el('h2', { textContent: txt('runeScreen.showRunes.show.textContent.3') }), !v.traps[0].live && line(txt('runeScreen.showRunes.show.3')),
        el('ul', { className: 'bonds' }, ...v.traps.map(t => el('li', {}, t.face, el('b', { textContent: t.ad }), rune(t.el), el('span', { textContent: t.elAd }))))));
    }
  };
}
/* sign(ad): takılı olanın ikonu. Aynı yuva, tılsım sayfasında da çizilir. */
export function socket(s, sign = rune) {
  const b = pickable(button('', s.run, `seg slot-pick${s.open ? '' : ' shut'}`), s.on, `yuva-${s.id}`);
  b.replaceChildren(s.el ? sign(s.el) : icon(s.open ? 'usta' : 'kilit', 'ico hole'), el('b', { textContent: s.text }), el('small', { textContent: s.ad })); return b;
}
function gem(e) {
  const b = pickable(button('', e.run, `seg gem${e.worn ? ' worn' : ''}${e.lock === 'yol' ? ' shut' : ''}`), e.on, `el-${e.id}`);
  b.replaceChildren(rune(e.id), el('b', { textContent: e.ad }), e.lock === 'yol' ? icon('kilit', 'ico lock') : e.lock ? coin(e.price) : el('small', { textContent: e.text }));
  if (e.lock === 'yol') b.append(el('span', { className: 'sr', textContent: e.text })); return b;
}
/* Basamaklar: dolu ve boş */
export const bar = (steps, ad = '') => el('div', { className: 'ranks', role: 'img', 'aria-label': txt('runeScreen.bar.arialabel', { ad, b: steps.length, c: steps.filter(Boolean).length }).trim() }, ...steps.map(on => el('i', { className: on ? 'on' : '' })));
/* Sayfanın altın düğmesi: sıradaki işlerden o an yapılabilen ilki; hiçbiri yapılamıyorsa savaş düğmesidir (null). */
export const leadOf = jobs => jobs.find(p => p && !p.off && !p.quiet && !p.done) || null;
/* Uyanış ve ulti basamağı: şerit, işi, bedeli. r: { k, ad, steps, ne, why, text, price, gold (Kırık'ın yanında altın da istiyorsa), shard, off, done, run } */
export const stepRow = (r, gold) => [bar(r.steps, r.ad), el('div', { className: `deal${r.gold ? ' tall' : ''}` }, el('p', { className: 'gain' }, el('b', { textContent: r.ne }), el('small', { textContent: `${r.ad} • ${r.why}` })), deal(r, r.k, gold))];
export const deal = (p, k, gold) => keyed(off(el('button', { type: 'button', className: `btn buy${gold ? ' primary' : ''}`, onclick: p.run }, p.off && !p.price && icon(p.done ? 'tamam' : 'kilit'), el('span', { textContent: p.text }), p.gold ? coin(p.gold) : null, p.price ? (p.shard ? shard : coin)(p.price) : null), p.off), k);
function meld(r) {
  const b = pickable(button('', r.run, `seg meld${r.live ? ' live' : ''}`), r.on, `tepkime-${r.id}`);
  b.replaceChildren(el('span', { className: 'duo', 'aria-hidden': 'true' }, ...r.of.map(id => rune(id))), el('b', { textContent: r.ad }), el('small', { textContent: r.ne })); if (r.live) b.append(el('span', { className: 'sr', textContent: txt('runeScreen.meld.textContent') })); return b;
}
