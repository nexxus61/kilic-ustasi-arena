/* ============================================================================
 * rune-screen.js — Rünler: üstte tepkimenin canlı gösterimi, altında üç yuva, beş element ve on tepkimenin rehberi.
 * Önce yuva, sonra element seçilir. Senin olmayana dokunmak almaz, yalnızca gösterir.
 * ==========================================================================*/
import { button, coin, el, keyed, line, off, page, pickable, shard, stageBox, swap } from './ui.js';
import { icon } from './icons.js';

/* Elementin ikonu kendi renginde durur. */
export const rune = (id, className = '') => icon(id, `ico rune el-${id} ${className}`);

export function showRunes({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': 'Tepkimenin savaşta ne yaptığı' }), tag = el('b', { className: 'pass on' }), stage = stageBox(canvas, tag), about = line(''), go = el('div', { className: 'go' }), main = el('div', { className: 'branch' });
  const purse = page('mastery runes', 'Rünler', onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, stage, about), go), main);
  return {
    canvas, flip: stage.flip,
    /* v: { gold, fight: { text, run }, watch: { ad, ne, of }, slots: [{ id, el, ad, text, open, on, run }], elements: [{ id, ad, text, price, lock, worn, on, run }],
     *      pick: { ad, ne, text, price, off, quiet, why, run }, reactions: [{ id, ad, ne, of, live, on, run }], traps: [{ face, ad, el, elAd, live }], wake: null | basamak (stepRow) } */
    show(v) {
      purse.replaceChildren(...[v.wake && shard(v.shards), coin(v.gold)].filter(Boolean)); tag.replaceChildren(...v.watch.of.map(id => rune(id)), el('span', { textContent: v.watch.ad })); about.textContent = v.watch.ne;
      swap(go, keyed(button(v.fight.text, v.fight.run, 'btn primary', 'kilic'), 'savas'));
      swap(main, el('section', { className: 'card' }, el('h2', { textContent: 'Yuvalar' }), el('div', { className: 'segs slots', role: 'group', 'aria-label': 'Yuva' }, ...v.slots.map(s => socket(s))),
        el('div', { className: 'gems', role: 'group', 'aria-label': 'Element' }, ...v.elements.map(gem)),
        el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: v.pick.ad }), el('small', { textContent: v.pick.ne })), deal(v.pick)), v.pick.why && line(v.pick.why), ...(v.wake ? stepRow(v.wake) : [])),
      el('section', { className: 'card' }, el('h2', { textContent: 'Tepkimeler' }), line('Rakipteki ize başka bir element değince olur. Işıklı olanlar takılı rünlerinle çıkar; dokununca yukarıda oynar.'), el('div', { className: 'melds' }, ...v.reactions.map(meld))),
      el('section', { className: 'card' }, el('h2', { textContent: 'Tuzaklar da element taşır' }), line(v.traps[0].live ? 'İzli rakibini tuzağa çek: aynı tepkimeler orada da olur.' : 'Bir rün takınca uyanırlar: izli rakibini tuzağa çek.'),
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
export const bar = (steps, ad = '') => el('div', { className: 'ranks', role: 'img', 'aria-label': `${ad} ${steps.length} basamağın ${steps.filter(Boolean).length} tanesi`.trim() }, ...steps.map(on => el('i', { className: on ? 'on' : '' })));
/* Uyanış ve ulti basamağı: şerit, işi, bedeli. r: { k, ad, steps, ne, why, text, price, gold (Kırık'ın yanında altın da istiyorsa), shard, off, done, run } */
export const stepRow = r => [bar(r.steps, r.ad), el('div', { className: `deal${r.gold ? ' tall' : ''}` }, el('p', { className: 'gain' }, el('b', { textContent: r.ne }), el('small', { textContent: `${r.ad}: ${r.why}` })), deal(r, r.k))];
export const deal = (p, k = 'tak') => keyed(off(el('button', { type: 'button', className: `btn buy${p.off || p.quiet ? '' : ' primary'}`, onclick: p.run }, p.off && !p.price && icon(p.done ? 'tamam' : 'kilit'), el('span', { textContent: p.text }), p.gold ? coin(p.gold) : null, p.price ? (p.shard ? shard : coin)(p.price) : null), p.off), k);
function meld(r) {
  const b = pickable(button('', r.run, `seg meld${r.live ? ' live' : ''}`), r.on, `tepkime-${r.id}`);
  b.replaceChildren(el('span', { className: 'duo', 'aria-hidden': 'true' }, ...r.of.map(id => rune(id))), el('b', { textContent: r.ad }), el('small', { textContent: r.ne })); if (r.live) b.append(el('span', { className: 'sr', textContent: ' Takılı rünlerinle çıkar.' })); return b;
}
