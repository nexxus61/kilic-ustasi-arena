/* ============================================================================
 * forge-screen.js — Demirci: örste savrulan kılıç, takımın sayıları, ağırlık ve beş parça.
 * ==========================================================================*/
import { button, coin, el, keyed, line, off, page, pickable, swap } from './ui.js';
import { icon } from './icons.js';

export function showForge({ onBack }) {
  const canvas = el('canvas', { className: 'anvil', role: 'img', 'aria-label': 'Kılıcının şu anki hâli' }), stats = el('dl', { className: 'kit' }), weight = el('div', { className: 'weight' }), parts = el('div', { className: 'parts' }), go = el('div', { className: 'go' });
  const purse = page('forge', 'Demirci', onBack, el('div', { className: 'side' }, el('section', { className: 'card' }, canvas, stats, weight), go), parts);
  return {
    canvas,
    /* v: { gold, stats: [[ad, değer]], fight: { text, run }, weights: [{ id, ad, ne, on, run }], refund: { text, run } | null,
     *      parts: [{ id, ico, ad, ne, level, max, from (şeridin başladığı seviye), cap, now, next, price, blocked, why, run, stamps: { open, text, list: [{ id, ad, ne, on, run }] } }] } */
    show(v) {
      purse.replaceChildren(coin(v.gold));
      stats.replaceChildren(...v.stats.map(([k, x]) => el('div', {}, el('dt', { textContent: k }), el('dd', { className: 'num', textContent: x }))));
      swap(weight, el('h3', { textContent: 'Kılıcın ağırlığı' }), el('div', { className: 'segs', role: 'group', 'aria-label': 'Kılıcın ağırlığı' }, ...v.weights.map(w => pickable(button(w.ad, w.run, 'seg'), w.on, `agirlik-${w.id}`))), line(`${v.weights.find(w => w.on).ne} Bedava, istediğin an değişir.`));
      swap(go, keyed(button(v.fight.text, v.fight.run, 'btn primary', 'kilic'), 'savas'));
      swap(parts, ...v.parts.map(part), v.refund && keyed(button(v.refund.text, v.refund.run, 'btn small quiet', 'yenile'), 'sok'));
    }
  };
}
function part(p) {
  const buy = keyed(off(el('button', { type: 'button', className: `btn buy${p.blocked ? '' : ' primary'}`, onclick: p.run }), !!p.blocked), p.id);
  if (p.price) buy.append(el('span', { textContent: 'Döv' }), coin(p.price)); else buy.append(icon(p.blocked === 'son' ? 'tamam' : 'kilit'), el('span', { textContent: p.why }));
  const track = el('div', { className: `track${p.from ? ' fine' : ''}`, 'aria-hidden': 'true' }, ...Array.from({ length: p.max - p.from }, (_, i) => el('i', { className: p.from + i < p.level ? 'done' : p.from + i < p.cap ? '' : 'shut' })));
  return el('section', { className: 'card part' },
    el('div', { className: 'part-head' }, icon(p.ico, 'ico emblem'), el('div', {}, el('h2', { textContent: p.ad }), line(p.ne)), el('b', { className: 'level num' }, String(p.level), el('small', { textContent: ` / ${p.max}` }), el('span', { className: 'sr', textContent: ' seviye' }))), track,
    el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: p.now }), p.next && el('span', { textContent: ` → ${p.next}` })), buy), p.price && p.why ? line(p.why) : null,
    p.stamps.open ? el('div', { className: 'pair', role: 'group', 'aria-label': `${p.ad} damgası` }, ...p.stamps.list.map(s => { const b = pickable(button('', s.run, 'seg stamp'), s.on, `damga-${s.id}`); b.replaceChildren(el('b', { textContent: s.ad }), el('small', { textContent: s.ne })); return b; })) : line(p.stamps.text),
    p.stamps.open && !p.stamps.list.some(s => s.on) ? line('Bir damga seç. Bedavadır, istediğin an değiştirirsin.', 'good') : null);
}
