/* ============================================================================
 * store-screen.js — Mağaza: solda canlı önizleme, sağda günlük reklam zincirleri ve dört raf. Satın alma düğmesi sönüktür ama basılır ve neden kapalı olduğunu söyler; Canlı Önizle
 * görünüşü soldaki sahneye giydirir. Yalnızca DOM kurar; metinleri market.js verir.
 * ==========================================================================*/
import { button, coin, corner, el, keyed, line, page, pickable, shard, stageBox, stock, swap } from './ui.js';
import { adButton } from './ad-screen.js';
import { icon } from './icons.js';
import { txt } from '../core/i18n.js';

export function showStore({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('storeScreen.showStore.canvas.arialabel') }), stage = stageBox(canvas), told = el('div', { className: 'told' }), watch = el('section', { className: 'card watch store-watch' }, stage, told), body = el('div', { className: 'branch shelf' });
  const slot = page('mastery store deep', txt('storeScreen.showStore.slot'), onBack, el('div', { className: 'side' }, watch), body);
  return {
    canvas, flip: stage.flip,
    /* Önizleme düğmesi alttaysa sahne görünür kalsın */
    reveal() { const top = watch.getBoundingClientRect?.().top ?? 0; if (top < 0) watch.scrollIntoView({ block: 'start' }); },
    /* v: { purse: { altin, kirik } veya yok, chains: [ads-room.js → chain], badge, note, soon, title, about, watch: { idle: önizlenen yok, ad, ne, frame, unvan, choices: [{ ad, on, run }] }, tabs: [{ id, ad, on, run }], items: [{ id, ico, face: tuval veya null, ad, alt, ne, icinde: [metin], premium, bonus: metin, on, run, look }] } */
    show(v) {
      const { watch: w } = v; if (v.purse) corner(slot, [stock('altin', coin(v.purse.altin)), stock('kirik', shard(v.purse.kirik))]); stage.dataset.frame = w.frame; watch.classList.toggle('idle', !!w.idle);
      swap(told, el('h3', { textContent: w.ad }), w.unvan && el('p', { className: 'worn-title', textContent: w.unvan }), line(w.ne), w.choices.length > 0 && el('div', { className: 'segs', role: 'group', 'aria-label': w.ad }, ...w.choices.map((c, i) => pickable(button(c.ad, c.run, 'seg'), c.on, `secenek-${i}`))));
      swap(body, el('div', { className: 'segs tabs four', role: 'group', 'aria-label': txt('storeScreen.showStore.show.arialabel') }, ...v.tabs.map(t => pickable(button(t.ad, t.run, 'seg'), t.on, `raf-${t.id}`))), v.chains.length > 0 && el('div', { className: 'chains' }, ...v.chains.map(chain), line(txt('storeScreen.chain.ne'))), el('p', { className: 'closed' }, el('span', { className: 'soon' }, icon('kilit'), v.badge), el('span', { textContent: v.note })), line(v.about, 'note'), el('ul', { className: 'goods' }, ...v.items.map(x => ware(x, v.soon))));
    }
  };
}
/* Zincir: adımlar sırayla dolar, son sütun sıçrayan adımdır. Düğme sıradaki reklamı açar. */
const chain = c => el('section', { className: `card chain ${c.para}` }, el('header', {}, icon(c.para), el('h2', { textContent: c.ad }), el('b', { className: 'num', textContent: `${c.at} / ${c.of}` })),
  el('ol', { className: 'links', 'aria-label': txt('storeScreen.chain.arialabel', { a: c.at, b: c.of }) }, ...c.steps.map(x => el('li', { className: `${x.is}${x.big ? ' big' : ''}` }, el('small', {}, x.is === 'al' ? icon('tamam') : String(x.no)), el('b', { className: 'num', textContent: x.kac })))), adButton(c));
function ware({ id, ico, face, ad, alt, ne, icinde, premium, bonus, on, one, run, look }, soon) {
  const buy = keyed(button(soon, run, 'btn small shut', 'kilit'), `urun-${id}`); buy.setAttribute('aria-disabled', 'true'); buy.setAttribute('aria-label', `${ad}: ${soon}`);
  const try_ = look && keyed(button(txt('storeScreen.ware.try_'), look, 'btn small look', 'oyna'), `bak-${id}`); if (try_) try_.setAttribute('aria-label', txt('storeScreen.ware', { ad }));
  /* Kartın kendisi de önizler; önizlemesi olmayan ürün bilgi verir. Düğmelerin tıklaması karta ikinci kez sayılmaz. */
  return el('li', { className: `card ware${on ? ' on' : ''}${one ? ' star' : ''}${premium ? ' rar rar-4' : ''}`, onclick(e) { if (!e?.target?.closest?.('button')) (look || run)(); } }, el('span', { className: face ? 'gem art' : 'gem' }, face || icon(ico)), el('div', { className: 'words' }, el('h2', { textContent: ad }), el('small', { textContent: alt }), line(ne, ''), bonus && el('small', { className: 'grade', textContent: bonus })),
    icinde.length > 0 && el('ul', { className: 'samples' }, ...icinde.map(name => el('li', {}, icon('tamam'), name))), el('div', { className: 'ware-go' }, try_, buy));
}
