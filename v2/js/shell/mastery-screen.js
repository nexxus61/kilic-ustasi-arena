/* ============================================================================
 * mastery-screen.js — Ustalık: üstte kuralın canlı gösterimi, altında VUR, ATIL ve DÖN sekmeleri.
 * Kilitli kurala dokunmak seçmez, yalnızca gösterir: puanını vermeden önce ne alacağını görürsün.
 * ==========================================================================*/
import { battle, button, corner, el, hint, keyed, line, off, page, pickable, stageBox, stock, swap } from './ui.js';
import { icon } from './icons.js';
import { txt } from '../core/i18n.js';

export function showMastery({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('masteryScreen.showMastery.canvas.arialabel') }), tag = el('b', { className: 'pass' }), stage = stageBox(canvas, tag), name = el('h3'), about = line(''), go = el('div', { className: 'go' }), main = el('div', { className: 'branch' });
  const slot = page('mastery brief deep', txt('masteryScreen.showMastery.slot'), onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, stage, name, about), go), main);
  return {
    canvas, flip: stage.flip,
    pass(text, on) { tag.textContent = text; tag.classList.toggle('on', on); },
    /* v: { points, note, rules, voice, fight: { text, run }, refund: { text, run } | null, watch: { ad, ne }, tabs: [{ id, ico, ad, points, max, on, wait, run }],
     *      branch: { id, ad, points, max, gates, olcu, now, next, buy: { text, off, run }, tiers: [{ open, text, wait, list: [{ id, ad, ne, on, watched, run }] }] } } */
    show(v) {
      corner(slot, [stock('puan', el('b', { className: `points num${v.points ? ' hot' : ''}`, textContent: txt('masteryScreen.showMastery.show.textContent', { a: v.points }) }))], hint(txt('masteryScreen.showMastery.slot'), v.rules, v.voice));
      name.textContent = v.watch.ad; about.textContent = v.watch.ne;
      swap(go, battle(v.fight, !v.branch.buy.off));
      const b = v.branch, track = el('div', { className: 'track wide', 'aria-hidden': 'true' }, ...Array.from({ length: b.max }, (_, i) => el('i', { className: `${i < b.points ? 'done' : ''}${b.gates.includes(i + 1) ? ' knot' : ''}` })));
      swap(main,
        el('div', { className: 'segs tabs', role: 'group', 'aria-label': txt('masteryScreen.showMastery.show.arialabel') }, ...v.tabs.map(t => { const x = pickable(button(t.ad, t.run, `seg${t.wait ? ' wait-pick' : ''}`, t.ico), t.on, `dal-${t.id}`); x.append(el('small', { className: 'val', textContent: `${t.points} / ${t.max}` })); if (t.wait) x.append(el('span', { className: 'sr', textContent: txt('masteryScreen.showMastery.show.textContent.2') })); return x; })),
        el('section', { className: 'card part' }, track,
          el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('small', { textContent: b.olcu }), el('b', { textContent: b.now }), b.next && el('i', { textContent: `→ ${b.next}` })), keyed(off(button(b.buy.text, b.buy.run, `btn buy${b.buy.off ? '' : ' primary'}`), b.buy.off), `puan-${b.id}`)), v.note && line(v.note),
          ...b.tiers.map(t => el('div', { className: `tier${t.open ? '' : ' shut'}` }, el('p', { className: t.wait ? 'good' : '' }, !t.open && icon('kilit'), el('span', { textContent: t.text })),
            el('div', { className: 'pair', role: 'group', 'aria-label': `${b.ad}, ${t.text}` }, ...t.list.map(r => { const x = pickable(button('', r.run, `seg stamp${r.watched ? ' seen' : ''}`), r.on, `kural-${r.id}`); x.replaceChildren(el('b', { textContent: r.ad }), el('small', { textContent: r.ne })); if (!t.open) x.setAttribute('aria-label', txt('masteryScreen.showMastery.show', { a: r.ad, b: r.ne })); return x; }))))),
        v.refund && keyed(button(v.refund.text, v.refund.run, 'btn small quiet', 'yenile'), 'geri'));
    }
  };
}
