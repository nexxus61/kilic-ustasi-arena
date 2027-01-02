/* ============================================================================
 * endless-screen.js — Sonsuz Çember'in ekranları: lobideki sayfası ve iki dalga arasında açılan yükseltme penceresi. Yalnızca DOM kurar;
 * sayıları ve metinleri endless-room.js verir. Beş gücün listesi iki yerde de aynı parçadır.
 * ==========================================================================*/
import { button, corner, el, hint, keyed, line, off, page, stock, swap, vista } from './ui.js';
import { icon } from './icons.js';
import { txt } from '../core/i18n.js';

/* Hiçlik Özü ve Kül Mührü: rozet biçiminde sayılar */
const pair = v => [chip('girdap', v.oz, txt('endlessScreen.purseOf')), chip('muhurtasi', v.kul, txt('endlessScreen.purseOf.2'))];
export const purseOf = v => el('p', { className: 'void-purse' }, ...pair(v)); // dalga arasında: savaştan başka ekrana çıkılmaz, + yoktur
const chip = (ico, n, label) => el('span', { className: 'void-chip', role: 'img', 'aria-label': `${n} ${label}`, title: label }, icon(ico), el('b', { className: 'num', textContent: n }), el('small', { textContent: label }));
/* p: { id, ico, ad, no, ne, price, off, run } */
const power = p => keyed(off(el('button', { type: 'button', className: 'seg void-power', onclick: p.run }, icon(p.ico), el('b', { textContent: p.ad }), el('i', { className: 'num', textContent: txt('endlessScreen.power.textContent', { a: p.no }) }), el('small', { textContent: p.ne }), el('span', { className: 'void-price num' }, icon('girdap'), p.price)), p.off), `guc-${p.id}`);
const powers = list => el('div', { className: 'void-list', role: 'group', 'aria-label': txt('endlessScreen.powers.arialabel') }, ...list.map(power));
/* Mühür Taşı: { state: 'yok' | 'var', text, note, acts: [{ k, text, run, off, risk, ico }] } */
const stone = s => el('section', { className: `void-stone ${s.state}` }, icon('muhurtasi', 'ico emblem'), el('div', {}, el('b', { textContent: s.text }), line(s.note)), s.acts.length > 0 && el('div', { className: 'void-acts' }, ...s.acts.map(a => keyed(off(button(a.text, a.run, `btn small${a.risk ? ' danger' : ''}`, a.ico || 'muhurtasi'), a.off), a.k))));
/* Rekorlar: en yükseği büyük yazılır. list: [[simge, değer, ad]] */
const medals = list => el('ul', { className: 'void-medals', 'aria-label': txt('endlessScreen.showEndless.show') }, ...list.map(([ico, n, name], i) => el('li', { className: i ? '' : 'top' }, icon(ico), el('b', { className: 'num', textContent: n }), el('small', { textContent: name }))));

/* Lobideki sayfa. Sahne dönen mühürdür (view/circle.js); üstündeki büyük sayı sıradaki dalgadır. rules(): ? düğmesinin açtığı kurallar */
export function showEndless({ onBack, rules }) {
  const { canvas, box } = vista(txt('endlessScreen.showEndless')), now = el('div', { className: 'void-now' }), crest = el('div', {}), go = el('div', { className: 'go' }), side = el('div', { className: 'side' }, box, go), main = el('div', { className: 'branch' }), slot = page('mastery endless deep', txt('endlessScreen.showEndless.slot'), onBack, side, main);
  box.classList.add('seal'); box.append(now, crest);
  return {
    canvas,
    /* v: { wave, badge: { ico, ad, renk }, go: { text, note, run }, purse, stone, powers, records, note } */
    show(v) {
      const badge = el('span', { className: 'void-badge' }, icon(v.badge.ico), el('b', { textContent: v.badge.ad })); badge.style.color = v.badge.renk; const [oz, kul] = pair(v.purse); corner(slot, [stock('oz', oz), stock('kul', kul)], hint(txt('endlessScreen.showEndless.slot'), rules));
      now.replaceChildren(el('small', { textContent: txt('endlessScreen.showEndless.wave') }), el('b', { className: 'num', textContent: v.wave })); crest.replaceChildren(badge);
      swap(go, keyed(el('button', { type: 'button', className: 'btn primary enter', onclick: v.go.run }, icon('sonsuz'), el('span', {}, el('b', { textContent: v.go.text }), el('small', { textContent: v.go.note }))), 'savas'));
      swap(main, medals(v.records), stone(v.stone), el('section', { className: 'card' }, el('h2', { textContent: txt('endlessScreen.showEndless.show.textContent') }), v.note && line(v.note), powers(v.powers)));
    }
  };
}
/* İki dalga arası. screen: savaşın ekranı (fight-screen.js → pane) • view(): o anki sayılar; her satın alımdan sonra yeniden okunur, pencere kapanmaz
 * v: { edge: Eşik geçildi mi, title, note, record, purse, powers, stone, next: metin } */
export function showBreak(screen, view, { onNext, onLeave }) {
  const body = el('div', { className: 'void-break' }), first = view();
  const show = () => { const v = view(), at = body.querySelector('.void-list')?.scrollTop || 0; swap(body, purseOf(v.purse), powers(v.powers), stone(v.stone)); const list = body.querySelector('.void-list'); if (list) list.scrollTop = at; };
  show();
  screen.pane(`void${first.edge ? ' esik' : ''}`, first.title, [el('div', { className: 'headline' }, el('h2', { textContent: first.title }), line(first.note, 'ver')), first.record && line(first.record, 'murmur'), body], [keyed(button(first.next, onNext, 'btn primary', 'kilic'), 'sonraki'), keyed(button(txt('endlessScreen.showBreak.1'), onLeave), 'ara')]);
  return show;
}
