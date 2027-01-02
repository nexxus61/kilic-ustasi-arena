/* ============================================================================
 * forge-screen.js — Demirci ve Yasak Ocak: örsün başındaki canlı sahne (telefonda üstte kalır, çekiç düğmeye bastıkça iner), beş parça, takımın sayıları ve ağırlık.
 * Parçanın her biri tek satırdır; damgası ve kırılımları dokununca açılır. Hepsi buradan dövülür, altın düğme yalnızca açık olanındır.
 * ==========================================================================*/
import { battle, button, coin, corner, el, ember, hint, keyed, line, off, page, pickable, shard, stock, swap } from './ui.js';
import { icon } from './icons.js';
import { adButton } from './ad-screen.js';
import { txt } from '../core/i18n.js';

export function showForge({ title, onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('forgeScreen.showForge.canvas.arialabel') }), stats = el('dl', { className: 'kit' }), weight = el('div', { className: 'weight' }), parts = el('div', { className: 'parts' }), go = el('div', { className: 'go' });
  const slot = page('forge brief deep', title, onBack, el('div', { className: 'side' }, el('section', { className: 'card watch' }, el('div', { className: 'stage' }, canvas)), go, el('section', { className: 'card kit-card' }, stats, weight)), parts);
  return {
    canvas,
    /* v: { gold, embers: Çatlak Özü (null: ocak yanmıyor), shards, stats: [[ad, değer]], fight: { text, run }, spark: Kırık Kıvılcımı, weights: [{ id, ad, ne, on, run }], refund: { text, run } | null, rules, voice: ? düğmesinin açtıkları,
     *      lead: altın düğme ('dov' | 'kir' | 'savas'), parts: [{ id, ico, ad, on: açık mı, wait: seçim bekliyor, look, olcu, level, max, from (şeridin başladığı seviye), cap, now, next, price, shards, blocked, why, run, stamps: { open, text, list: [{ id, ad, ne, on, run }] },
     *      ember: null | { tier, max, cost: { oz, altin, kirik } | null, blocked, why, next, run, list: [{ id, ad, ne, on, off, run }] } }] } */
    show(v) {
      corner(slot, [v.embers !== null && stock('catlak', ember(v.embers)), v.embers !== null && stock('kirik', shard(v.shards)), stock('altin', coin(v.gold))], hint(title, v.rules, v.voice));
      stats.replaceChildren(...v.stats.map(([k, x]) => el('div', {}, el('dt', { textContent: k }), el('dd', { className: 'num', textContent: x }))));
      swap(weight, el('h3', { textContent: txt('forgeScreen.showForge.show.textContent') }), el('div', { className: 'segs', role: 'group', 'aria-label': txt('forgeScreen.showForge.show.arialabel') }, ...v.weights.map(w => pickable(button(w.ad, w.run, 'seg'), w.on, `agirlik-${w.id}`))), line(v.weights.find(w => w.on).ne));
      swap(go, battle(v.fight, v.lead !== 'savas'));
      swap(parts, ...v.parts.map(p => part(p, p.on ? v.lead : '')), v.spark && el('section', { className: 'card' }, el('h2', { textContent: v.spark.ad }), line(v.spark.ne), adButton(v.spark.offer)), v.refund && keyed(button(v.refund.text, v.refund.run, 'btn small quiet', 'yenile'), 'sok'));
    }
  };
}
const pay = (k, run, stop, gold) => keyed(off(el('button', { type: 'button', className: `btn buy${gold ? ' primary' : ''}`, onclick: run }), !!stop), k);
function part(p, lead) {
  const buy = pay(p.id, p.run, p.blocked, lead === 'dov');
  if (p.price) buy.append(...[el('span', { textContent: txt('forgeScreen.part.0.textContent') }), coin(p.price), p.shards && shard(p.shards)].filter(Boolean)); else buy.append(icon(p.blocked === 'son' ? 'tamam' : 'kilit'), el('span', { textContent: p.why }));
  const head = pickable(el('button', { type: 'button', className: `part-head${p.wait ? ' wait-pick' : ''}`, onclick: p.look }, icon(p.ico, 'ico emblem'), el('b', {}, p.ad, el('span', { className: 'level num' }, String(p.level), el('small', { textContent: ` / ${p.max}` }), el('span', { className: 'sr', textContent: txt('forgeScreen.showForge.seviye') }))),
    el('span', { className: 'gain' }, el('small', { textContent: p.olcu }), el('b', { textContent: p.now }), p.next && el('i', { textContent: `→ ${p.next}` }))), p.on, `parca-${p.id}`);
  return el('section', { className: `card part${p.on ? ' open' : ''}` }, el('div', { className: 'part-row' }, head, buy), ...(p.on ? inside(p, lead) : []));
}
/* Açık parçanın içi: yolu, damgası, kırılımı */
function inside(p, lead) {
  const s = p.stamps, free = s.open && !s.list.some(x => x.on);
  return [p.price && p.why ? line(p.why) : null, el('div', { className: `track${p.from ? ' fine' : ''}`, 'aria-hidden': 'true' }, ...Array.from({ length: p.max - p.from }, (_, i) => el('i', { className: p.from + i < p.level ? 'done' : p.from + i < p.cap ? '' : 'shut' }))),
    el('div', { className: 'headline' }, el('h3', { textContent: txt('forgeScreen.part.stamps') }), free && line(txt('forgeScreen.part.2'), 'good')), s.open ? pair(txt('forgeScreen.part', { a: p.ad }), 'damga', s.list) : line(s.text),
    p.ember && fracture(p.id, p.ad, p.ember, lead === 'kir')];
}
function pair(name, key, list) {
  return el('div', { className: 'pair', role: 'group', 'aria-label': name }, ...list.map(s => { const b = off(pickable(button('', s.run, 'seg stamp'), s.on, `${key}-${s.id}`), !!s.off); b.replaceChildren(el('b', { textContent: s.ad }), el('small', { textContent: s.ne })); return b; }));
}
/* Kırılım: parçanın Yasak Ocak'taki işi. Bedel üç paradan oluşur, yalnızca gerekenler yazılır. */
function fracture(id, ad, e, gold) {
  const buy = pay(`kir-${id}`, e.run, e.blocked, gold), free = e.tier > 0 && !e.list.some(s => s.on);
  if (e.cost) buy.append(...[el('span', { textContent: txt('forgeScreen.fracture.0.textContent') }), ember(e.cost.oz), coin(e.cost.altin), e.cost.kirik && shard(e.cost.kirik)].filter(Boolean)); else buy.append(icon('tamam'), el('span', { textContent: txt('forgeScreen.fracture.textContent') }));
  return el('div', { className: 'fracture' },
    el('div', { className: 'headline' }, el('h3', { textContent: txt('forgeScreen.fracture.textContent.2') }), free && line(txt('forgeScreen.fracture.2'), 'good'), el('span', { className: 'cracks', role: 'img', 'aria-label': txt('forgeScreen.fracture.arialabel', { a: e.max, b: e.tier }) }, ...Array.from({ length: e.max }, (_, i) => el('i', { className: i < e.tier ? 'done' : '' })))),
    pair(txt('forgeScreen.fracture', { ad }), 'kirilim', e.list), e.why ? line(e.why) : e.next ? line(e.next) : null, buy);
}
