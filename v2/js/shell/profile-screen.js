/* ============================================================================
 * profile-screen.js — Oyuncu Profili: solda çerçeveli canlı kart, sağda üç sekme (Profil, Bilek Karnesi, Başarımlar). Yalnızca DOM kurar;
 * metinleri profile-room.js verir, oyuncunun adı textContent ile basılır.
 * ==========================================================================*/
import { button, el, keyed, line, page, pickable, swap } from './ui.js';
import { icon } from './icons.js';
import { emblem } from './emblem.js';
import { radar } from './radar.js';
import { locale, percent, txt } from '../core/i18n.js';

const bar = (now, of, label) => { const fill = el('i'); fill.style.transform = `scaleX(${of ? Math.min(1, now / of) : 0})`; return el('span', { className: 'fillbar', role: 'img', 'aria-label': label }, fill); };

export function showProfile({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('profileScreen.showProfile.canvas.arialabel') }), frame = el('div', { className: 'stage framed' }, canvas), who = el('div', { className: 'who-am' }), side = el('section', { className: 'card watch living id-card' }, frame, who), main = el('div', { className: 'branch' });
  const slot = page('mastery profile', txt('profileScreen.showProfile.slot'), onBack, el('div', { className: 'side' }, side), main);
  return {
    canvas,
    /* v: { score, frame, name, emblem, title: { ad, run, on }, frameName: { ad, run, on }, online: { ready, text }, final: { ico, ad, renk } | null, tabs: [{ id, ad, on, run }], body: { kind: 'kart' | 'karne' | 'basarim', … } } */
    show(v) {
      slot.replaceChildren(el('span', { className: 'soon' }, icon('usta'), v.score)); frame.dataset.frame = v.frame;
      swap(who, el('div', { className: 'name-row' }, emblem(v.emblem, 'seal'), el('h2', { textContent: v.name }), v.final && final(v.final)),
        el('div', { className: 'picks' }, keyed(pick(v.title, 'unvan', txt('profileScreen.showProfile.show')), 'unvan'), keyed(pick(v.frameName, 'vitrin', txt('profileScreen.showProfile.show.2')), 'cerceve')),
        el('p', { className: `ready${v.online.ready ? ' ok' : ''}` }, icon(v.online.ready ? 'cevrim' : 'kilit'), el('span', { textContent: v.online.text })));
      swap(main, v.list && picker(v.list), el('div', { className: 'segs tabs', role: 'group', 'aria-label': txt('profileScreen.showProfile.show.arialabel') }, ...v.tabs.map(t => pickable(button(t.ad, t.run, 'seg'), t.on, `sekme-${t.id}`))), ...BODY[v.body.kind](v.body));
    }
  };
}
const pick = (x, ico, label) => { const b = el('button', { type: 'button', className: `seg pick-one${x.on ? ' on' : ''}`, onclick: x.run, 'aria-expanded': x.on }, icon(ico), el('span', {}, el('small', { textContent: label }), el('b', { textContent: x.ad }))); return b; };
const final = f => { const x = el('span', { className: 'final-seal', title: f.ad }, icon(f.ico), el('span', { textContent: f.ad })); x.style.setProperty('--c', f.renk); return x; };
/* Unvan veya çerçeve listesi: senin olan seçilir, olmayan nedenini yazar. l: { title, items: [{ id, ad, need, on, off, run }] } */
const picker = l => el('section', { className: 'card' }, el('h2', { textContent: l.title }), el('div', { className: 'title-list', role: 'group', 'aria-label': l.title }, ...l.items.map(x => { const b = pickable(button('', x.run, `seg${x.off ? ' shut' : ''}`), x.on, `sec-${x.id}`); if (x.off) b.setAttribute('aria-disabled', 'true'); b.replaceChildren(...[x.off && icon('kilit', 'ico lock'), el('b', { textContent: x.ad }), el('small', { textContent: x.need })].filter(Boolean)); return b; })));
const BODY = {
  /* groups: [{ ad, rows: [[ad, değer, vurgu]] }] */
  kart: b => b.groups.map(g => el('section', { className: 'card' }, el('h2', { textContent: g.ad }), el('dl', { className: 'facts' }, ...g.rows.map(([k, x, hot]) => el('div', { className: hot ? 'hot' : '' }, el('dt', { textContent: k }), el('dd', { className: 'num', textContent: x })))))),
  /* wrist: wrist.js → readWrist */
  karne: ({ wrist: w }) => [
    el('section', { className: 'card wrist' }, el('h2', { textContent: w.hazir ? w.ad : txt('profileScreen.karne.0.textContent') }), line(w.soz, 'murmur'), !w.hazir && bar(w.oda, w.of, txt('profileScreen.karne.0', { a: w.oda, b: w.of })), radar(w.satirlar, w.baskin, !w.hazir)),
    w.hazir && el('section', { className: 'card' }, el('h2', { textContent: txt('profileScreen.karne.1.textContent') }), el('ul', { className: 'habits' }, ...w.satirlar.map(x => el('li', { className: w.baskin.includes(x.id) ? 'top' : '' }, el('b', { textContent: x.ad }), el('b', { className: 'num', textContent: percent(x.yuzde) }), bar(x.yuzde, 100, txt('profileScreen.karne.1', { a: x.ad, b: x.yuzde })), el('small', { textContent: x.az }), el('small', { textContent: x.cok })))), line(txt('profileScreen.karne.1.2', { a: w.ornek })))
  ],
  /* sum: metin • groups: [{ id, ad, ico, shut, count, items: feats.js → featView }] */
  basarim: b => [el('section', { className: 'card' }, el('h2', { textContent: b.sum.title }), bar(b.sum.now, b.sum.of, b.sum.text), line(b.sum.text)), ...b.groups.map(g => el('section', { className: 'card' }, el('div', { className: 'headline' }, icon(g.ico), el('h2', { textContent: g.ad }), el('span', { className: 'num', textContent: g.count })), g.shut ? line(txt('profileScreen.basarim.1')) : el('ul', { className: 'feats' }, ...g.items.map(feat))))]
};
const feat = x => el('li', { className: x.done ? 'done' : x.gizli ? 'veiled' : '' }, icon(x.done ? 'tamam' : x.gizli ? 'kilit' : 'hedef'), el('b', { textContent: x.ad }), x.puan > 0 && el('i', { className: 'num', textContent: String(x.puan) }), el('small', { textContent: x.ne }), x.unvan && el('small', { className: 'prize', textContent: txt('profileScreen.feat.textContent', { a: x.unvan }) }), !x.done && x.of > 1 && bar(x.now, x.of, `${x.now} / ${x.of}`), !x.done && x.of > 1 && el('small', { className: 'num count', textContent: `${x.now.toLocaleString(locale())} / ${x.of.toLocaleString(locale())}` }));
