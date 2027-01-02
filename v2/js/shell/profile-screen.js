/* ============================================================================
 * profile-screen.js — Oyuncu Profili: solda kimlik kartı (çerçeveli canlı sahne, ad, unvan, dört rozet yuvası), sağda üç sekme ve kartı düzenleme masası.
 * Rakip gözüyle bakınca sayfada yalnızca kart kalır. Yalnızca DOM kurar; metinleri profile-room.js verir, oyuncunun adı textContent ile basılır.
 * ==========================================================================*/
import { button, el, keyed, line, page, pickable, swap } from './ui.js';
import { icon } from './icons.js';
import { emblem } from './emblem.js';
import { radar } from './radar.js';
import { locale, percent, txt } from '../core/i18n.js';

const bar = (now, of, label) => { const fill = el('i'); fill.style.transform = `scaleX(${of ? Math.min(1, now / of) : 0})`; return el('span', { className: 'fillbar', role: 'img', 'aria-label': label }, fill); };

export function showProfile({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('profileScreen.showProfile.canvas.arialabel') }), frame = el('div', { className: 'stage framed' }, canvas), who = el('div', { className: 'who-am' }), side = el('section', { className: 'card watch living id-card' }, frame, who), go = el('div', { className: 'go card-go' }), main = el('div', { className: 'branch' });
  const slot = page('mastery profile', txt('profileScreen.showProfile.slot'), onBack, el('div', { className: 'side' }, side, go), main), root = main.parentElement?.parentElement;
  return {
    canvas,
    /* Düzenleme masası dar ekranda kartın altındadır: açılınca görünür yere gelir. */
    reveal() { if (main.getBoundingClientRect?.().top > window.innerHeight * 0.6) main.scrollIntoView({ block: 'start' }); }, top() { window.scrollTo(0, 0); },
    /* v: { score, frame, name, emblem, final: { ico, ad, renk } | null, title: { ad, run, on }, badges: [{ k, ad, ico, maden, empty, on, run }], wears: [[yuva, resim, ad]], online: { ready, text }, edit, view: { on, run },
     *      rival: null | { style: { ico, ad }, facts } rakibin gördüğü kart, desk: null | { title, note, tabs, slots, fill, items, shut }, tabs: [{ id, ad, on, run }], body: { kind: 'kart' | 'karne' | 'basarim', … } } */
    show(v) {
      slot.replaceChildren(el('span', { className: 'soon' }, icon('usta'), v.score)); frame.dataset.frame = v.frame; root?.classList.toggle('rival', !!v.rival);
      swap(who, el('div', { className: 'name-row' }, emblem(v.emblem, 'seal'), el('h2', { textContent: v.name }), v.final && final(v.final)),
        v.rival ? el('div', { className: 'honor' }, el('b', { textContent: v.title.ad })) : keyed(el('button', { type: 'button', className: `honor${v.title.on ? ' on' : ''}`, onclick: v.title.run, 'aria-expanded': v.title.on, title: txt('profileScreen.showProfile.show') }, el('b', { textContent: v.title.ad }), icon('ayar')), 'unvan'),
        (!v.rival || v.badges.length > 0) && el('ul', { className: 'badges', 'aria-label': txt('profileScreen.showProfile.badges') }, ...v.badges.map(x => el('li', {}, v.rival ? el('span', { className: 'pin' }, medal(x), el('small', { textContent: soft(x.ad) })) : socket(x)))),
        el('ul', { className: 'wears' }, ...v.wears.map(([kind, art, ad]) => el('li', { title: `${kind}: ${ad}` }, art, el('span', {}, el('small', { textContent: kind }), el('b', { textContent: ad }))))),
        v.rival && v.rival.style && el('div', { className: 'temper' }, el('span', { className: 'gem' }, icon(v.rival.style.ico)), el('span', {}, el('small', { textContent: txt('profileScreen.showProfile.temper') }), el('b', { textContent: v.rival.style.ad }))), v.rival && el('div', { className: 'tiles' }, ...v.rival.facts.map(tile)),
        !v.rival && el('p', { className: `ready${v.online.ready ? ' ok' : ''}` }, icon(v.online.ready ? 'cevrim' : 'kilit'), el('span', { textContent: v.online.text })));
      swap(go, !v.rival && keyed(button(v.edit.on ? txt('profileScreen.showProfile.edit.2') : txt('profileScreen.showProfile.edit'), v.edit.run, 'btn', v.edit.on ? 'tamam' : 'unvan'), 'duzenle'), v.rival && line(txt('profileScreen.showProfile.rival')), keyed(button(v.rival ? txt('profileScreen.showProfile.view.2') : txt('profileScreen.showProfile.view'), v.view.run, 'btn', v.rival ? 'geri' : 'cevrim'), 'rakip'));
      swap(main, ...(v.rival ? [] : v.desk ? [desk(v.desk)] : [el('div', { className: 'segs tabs', role: 'group', 'aria-label': txt('profileScreen.showProfile.show.arialabel') }, ...v.tabs.map(t => pickable(button(t.ad, t.run, 'seg'), t.on, `sekme-${t.id}`))), ...BODY[v.body.kind](v.body)]));
    }
  };
}
/* Uzun sözcük dar yuvada hecesinden bölünür: ortaya en yakın ünsüz + ünlü çiftinin önüne görünmez tire konur. */
export const soft = text => text.replace(/\p{L}{10,}/gu, w => { const half = w.length >> 1; for (let d = 0; d < half - 2; d++) for (const i of [half + d, half - d]) if (/^[^aeıioöuüâîû][aeıioöuüâîû]/i.test(w.slice(i))) return `${w.slice(0, i)}\u00ad${w.slice(i)}`; return w; });
/* Madeni puanından gelen altıgen rozet (menu.css → .ore-N) */
const medal = x => el('span', { className: `medal${x.empty ? ' empty' : ` ore-${x.maden}`}` }, icon(x.ico));
const socket = x => { const b = pickable(button('', x.run, `pin${x.empty ? ' bare' : ''}`), x.on, x.k); b.replaceChildren(medal(x), el('small', { textContent: soft(x.ad) })); return b; };
const final = f => { const x = el('span', { className: 'final-seal', title: f.ad }, icon(f.ico), el('span', { textContent: f.ad })); x.style.setProperty('--c', f.renk); return x; };
/* Kartı düzenleme masası: senin olan seçilir, olmayan nedenini yazar. */
const desk = d => el('section', { className: 'card desk' }, el('div', { className: 'headline' }, el('h2', { textContent: d.title }), keyed(button(txt('profileScreen.desk.shut'), d.shut, 'btn small'), 'kapat')), el('div', { className: 'segs tabs four', role: 'group', 'aria-label': d.title }, ...d.tabs.map(t => pickable(button(t.ad, t.run, 'seg'), t.on, `duzen-${t.id}`))),
  d.note && line(d.note), d.slots && el('div', { className: 'badges', role: 'group', 'aria-label': txt('profileScreen.showProfile.badges') }, ...d.slots.map(socket)), d.fill && keyed(button(d.fill.text, d.fill.run, 'btn small', 'usta'), 'rozet-diz'),
  el('div', { className: 'title-list', role: 'group', 'aria-label': d.title }, ...d.items.map(choice)));
function choice(x) {
  const art = x.face || (x.ico && medal(x)) || (x.frame && framed(x.frame)), b = pickable(button('', x.run, `seg${x.off ? ' shut' : ''}${art ? ' art' : ''}${x.nadir ? ` rar rar-${x.nadir}` : ''}`), x.on, `sec-${x.id}`); if (x.off) b.setAttribute('aria-disabled', 'true');
  b.replaceChildren(...[art, x.off && icon('kilit', 'ico lock'), el('b', { textContent: x.ad }), el('small', { textContent: x.need })].filter(Boolean)); return b;
}
const framed = id => { const n = el('span', { className: 'stage swatch-frame' }); n.dataset.frame = id; return n; };
/* Sayı kutusu: simgesi, rengi (ton) ve varsa alt satırı • big: çubuğu olan büyük kutu */
const tile = x => el('div', { className: `tile ton-${x.ton}` }, icon(x.ico), el('small', { textContent: x.ad }), el('b', { className: 'num', textContent: x.sayi }), x.alt && el('i', { textContent: x.alt }));
const big = x => el('div', { className: `tile big ton-${x.ton}` }, icon(x.ico), el('small', { textContent: x.ad }), el('b', { className: 'num' }, x.sayi, x.of && el('span', { textContent: x.of })), x.bar && bar(...x.bar, `${x.ad}: ${x.sayi}`), x.alt && el('i', { textContent: x.alt }));
const BODY = {
  /* style: oyun tarzı rozeti • big, groups: [{ ad, rows }] → [{ ico, ton, ad, sayi, of, bar, alt }] */
  kart: b => [styleCard(b.style), el('div', { className: 'tiles lead' }, ...b.big.map(big)), ...b.groups.map(g => el('section', { className: 'card' }, el('h2', { textContent: g.ad }), el('div', { className: 'tiles' }, ...g.rows.map(tile))))],
  /* wrist: wrist.js → readWrist */
  karne: ({ wrist: w }) => [
    el('section', { className: 'card wrist' }, el('h2', { textContent: w.hazir ? w.ad : txt('profileScreen.karne.0.textContent') }), line(w.soz, 'murmur'), !w.hazir && bar(w.oda, w.of, txt('profileScreen.karne.0', { a: w.oda, b: w.of })), radar(w.satirlar, w.baskin, !w.hazir)),
    w.hazir && el('section', { className: 'card' }, el('h2', { textContent: txt('profileScreen.karne.1.textContent') }), el('ul', { className: 'habits' }, ...w.satirlar.map(x => el('li', { className: w.baskin.includes(x.id) ? 'top' : '' }, el('b', { textContent: x.ad }), el('b', { className: 'num', textContent: percent(x.yuzde) }), bar(x.yuzde, 100, txt('profileScreen.karne.1', { a: x.ad, b: x.yuzde })), el('small', { textContent: x.az }), el('small', { textContent: x.cok })))), line(txt('profileScreen.karne.1.2', { a: w.ornek })))
  ],
  /* sum: metin • groups: [{ id, ad, ico, shut, count, items: feats.js → featView, medal: kazanılmışsa rozeti }] */
  basarim: b => [el('section', { className: 'card' }, el('h2', { textContent: b.sum.title }), bar(b.sum.now, b.sum.of, b.sum.text), line(b.sum.text)), ...b.groups.map(g => el('section', { className: 'card' }, el('div', { className: 'headline' }, icon(g.ico), el('h2', { textContent: g.ad }), el('span', { className: 'num', textContent: g.count })), g.shut ? line(txt('profileScreen.basarim.1')) : el('ul', { className: 'feats' }, ...g.items.map(feat))))]
};
/* Oyun tarzı: sayfanın en belirgin rozeti. Dokununca Bilek Karnesi açılır. */
const styleCard = s => { const b = keyed(el('button', { type: 'button', className: `style-card${s.ready ? '' : ' raw'}`, onclick: s.run }), 'tarz'); b.append(el('span', { className: 'gem' }, icon(s.ico)), el('span', { className: 'words' }, el('small', { textContent: s.label }), el('b', { textContent: s.ad }), el('i', { textContent: s.soz }), !s.ready && bar(s.now, s.of, s.soz)), ...(s.tags.length ? [el('span', { className: 'tags' }, ...s.tags.map(t => el('span', { textContent: t })))] : [])); return b; };
const feat = x => el('li', { className: x.done ? 'done' : x.gizli ? 'veiled' : '' }, x.medal ? medal(x.medal) : icon(x.gizli ? 'kilit' : 'hedef'), el('b', { textContent: x.ad }), x.puan > 0 && el('i', { className: 'num', textContent: String(x.puan) }), el('small', { textContent: x.ne }), x.unvan && el('small', { className: 'prize', textContent: txt('profileScreen.feat.textContent', { a: x.unvan }) }), !x.done && x.of > 1 && bar(x.now, x.of, `${x.now} / ${x.of}`), !x.done && x.of > 1 && el('small', { className: 'num count', textContent: `${x.now.toLocaleString(locale())} / ${x.of.toLocaleString(locale())}` }));
