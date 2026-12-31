/* ============================================================================
 * forge-screen.js — Demirci ve Yasak Ocak: örsün başındaki canlı sahne (telefonda üstte kalır, çekiç düğmeye bastıkça iner), takımın sayıları, ağırlık, beş parça ve kırılımları.
 * ==========================================================================*/
import { button, coin, el, ember, keyed, line, off, page, pickable, shard, swap } from './ui.js';
import { icon } from './icons.js';
import { adButton } from './ad-screen.js';
import { txt } from '../core/i18n.js';

export function showForge({ title, onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('forgeScreen.showForge.canvas.arialabel') }), stats = el('dl', { className: 'kit' }), weight = el('div', { className: 'weight' }), parts = el('div', { className: 'parts' }), go = el('div', { className: 'go' });
  const purse = page('forge', title, onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, el('div', { className: 'stage' }, canvas)), el('section', { className: 'card' }, stats, weight), go), parts);
  return {
    canvas,
    /* v: { gold, embers: Çatlak Özü (null: ocak yanmıyor), shards, stats: [[ad, değer]], fight: { text, run }, spark: Kırık Kıvılcımı, weights: [{ id, ad, ne, on, run }], refund: { text, run } | null,
     *      parts: [{ id, ico, ad, ne, level, max, from (şeridin başladığı seviye), cap, now, next, price, shards, blocked, why, run, stamps: { open, text, list: [{ id, ad, ne, on, run }] },
     *      ember: null | { tier, max, cost: { oz, altin, kirik } | null, blocked, why, run, list: [{ id, ad, ne, on, off, run }] } }] } */
    show(v) {
      purse.replaceChildren(...[v.embers !== null && ember(v.embers), v.embers !== null && shard(v.shards), coin(v.gold)].filter(Boolean));
      stats.replaceChildren(...v.stats.map(([k, x]) => el('div', {}, el('dt', { textContent: k }), el('dd', { className: 'num', textContent: x }))));
      swap(weight, el('h3', { textContent: txt('forgeScreen.showForge.show.textContent') }), el('div', { className: 'segs', role: 'group', 'aria-label': txt('forgeScreen.showForge.show.arialabel') }, ...v.weights.map(w => pickable(button(w.ad, w.run, 'seg'), w.on, `agirlik-${w.id}`))), line(txt('forgeScreen.showForge.show', { a: v.weights.find(w => w.on).ne })));
      swap(go, keyed(button(v.fight.text, v.fight.run, 'btn primary', 'kilic'), 'savas'));
      swap(parts, ...v.parts.map(part), v.spark && el('section', { className: 'card' }, el('h2', { textContent: v.spark.ad }), line(v.spark.ne), adButton(v.spark.offer)), v.refund && keyed(button(v.refund.text, v.refund.run, 'btn small quiet', 'yenile'), 'sok'));
    }
  };
}
function part(p) {
  const buy = keyed(off(el('button', { type: 'button', className: `btn buy${p.blocked ? '' : ' primary'}`, onclick: p.run }), !!p.blocked), p.id);
  if (p.price) buy.append(...[el('span', { textContent: txt('forgeScreen.part.0.textContent') }), coin(p.price), p.shards && shard(p.shards)].filter(Boolean)); else buy.append(icon(p.blocked === 'son' ? 'tamam' : 'kilit'), el('span', { textContent: p.why }));
  const track = el('div', { className: `track${p.from ? ' fine' : ''}`, 'aria-hidden': 'true' }, ...Array.from({ length: p.max - p.from }, (_, i) => el('i', { className: p.from + i < p.level ? 'done' : p.from + i < p.cap ? '' : 'shut' })));
  return el('section', { className: 'card part' },
    el('div', { className: 'part-head' }, icon(p.ico, 'ico emblem'), el('div', {}, el('h2', { textContent: p.ad }), line(p.ne)), el('b', { className: 'level num' }, String(p.level), el('small', { textContent: ` / ${p.max}` }), el('span', { className: 'sr', textContent: txt('forgeScreen.showForge.seviye') }))), track,
    el('div', { className: 'deal' }, el('p', { className: 'gain' }, el('b', { textContent: p.now }), p.next && el('span', { textContent: ` → ${p.next}` })), buy), p.price && p.why ? line(p.why) : null,
    p.stamps.open ? pair(txt('forgeScreen.part', { a: p.ad }), 'damga', p.stamps.list) : line(p.stamps.text),
    p.stamps.open && !p.stamps.list.some(s => s.on) ? line(txt('forgeScreen.part.2'), 'good') : null,
    p.ember && fracture(p.id, p.ad, p.ember));
}
function pair(name, key, list) {
  return el('div', { className: 'pair', role: 'group', 'aria-label': name }, ...list.map(s => { const b = off(pickable(button('', s.run, 'seg stamp'), s.on, `${key}-${s.id}`), !!s.off); b.replaceChildren(el('b', { textContent: s.ad }), el('small', { textContent: s.ne })); return b; }));
}
/* Kırılım: parçanın Yasak Ocak'taki işi. Bedel üç paradan oluşur, yalnızca gerekenler yazılır. */
function fracture(id, ad, e) {
  const buy = keyed(off(el('button', { type: 'button', className: `btn buy${e.blocked ? '' : ' primary'}`, onclick: e.run }), !!e.blocked), `kir-${id}`);
  if (e.cost) buy.append(...[el('span', { textContent: txt('forgeScreen.fracture.0.textContent') }), ember(e.cost.oz), coin(e.cost.altin), e.cost.kirik && shard(e.cost.kirik)].filter(Boolean)); else buy.append(icon('tamam'), el('span', { textContent: txt('forgeScreen.fracture.textContent') }));
  return el('div', { className: 'fracture' },
    el('div', { className: 'headline' }, el('h3', { textContent: txt('forgeScreen.fracture.textContent.2') }), el('span', { className: 'cracks', role: 'img', 'aria-label': txt('forgeScreen.fracture.arialabel', { a: e.max, b: e.tier }) }, ...Array.from({ length: e.max }, (_, i) => el('i', { className: i < e.tier ? 'done' : '' })))),
    pair(txt('forgeScreen.fracture', { ad }), 'kirilim', e.list), e.tier && !e.list.some(s => s.on) ? line(txt('forgeScreen.fracture.2'), 'good') : null, buy, e.why ? line(e.why) : null);
}
