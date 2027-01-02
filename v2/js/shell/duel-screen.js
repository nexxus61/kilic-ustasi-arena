/* ============================================================================
 * duel-screen.js — Ayna Düellosu: üstte Ayna'nın canlı gösterimi, altında kademeler ve ödülleri. Kademeye dokunmak seçer,
 * büyük düğme düelloyu başlatır. Yalnızca DOM kurar; metinleri duel-room.js verir.
 * ==========================================================================*/
import { button, corner, el, keyed, line, off, page, pickable, shard, stageBox, stock, swap } from './ui.js';
import { icon } from './icons.js';
import { txt } from '../core/i18n.js';

export function showDuel({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('duelScreen.showDuel.canvas.arialabel') }), stage = stageBox(canvas), about = line(''), go = el('div', { className: 'go' }), main = el('div', { className: 'branch' });
  const purse = page('mastery duel', txt('duelScreen.showDuel.purse'), onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, stage, about), go), main);
  return {
    canvas, flip: stage.flip,
    /* v: { shards, about, go: { text, off, run }, tiers: [{ id, no, ad, ne, state, text, prize, on, run }], notes: [metin] } • state: 'gecti' | 'acik' | 'kilit' */
    show(v) {
      corner(purse, [stock('kirik', shard(v.shards))]); about.textContent = v.about;
      swap(go, keyed(off(button(v.go.text, v.go.run, 'btn primary', v.go.off ? 'kilit' : 'kilic'), v.go.off), 'savas'));
      swap(main, el('section', { className: 'card' }, el('h2', { textContent: txt('duelScreen.showDuel.show.textContent') }), el('div', { className: 'tiers', role: 'group', 'aria-label': txt('duelScreen.showDuel.show.arialabel') }, ...v.tiers.map(tier))),
        el('section', { className: 'card' }, el('h2', { textContent: txt('duelScreen.showDuel.show.textContent.2') }), ...v.notes.map(n => line(n))));
    }
  };
}
function tier(t) {
  const b = pickable(button('', t.run, `seg foe-tier ${t.state}`), t.on, `kademe-${t.id}`);
  b.replaceChildren(el('span', { className: 'medal num' }, t.state === 'kilit' ? icon('kilit') : t.state === 'gecti' ? icon('tamam') : t.no), el('b', { textContent: t.ad }), t.prize ? shard(t.prize) : el('i', { className: 'paid', textContent: txt('duelScreen.tier.textContent') }), el('small', { textContent: t.ne }), el('small', { className: 'state', textContent: t.text })); return b;
}
