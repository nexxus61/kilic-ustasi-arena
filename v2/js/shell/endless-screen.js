/* ============================================================================
 * endless-screen.js — Sonsuz Çember'in ekranları: lobideki sayfası ve iki dalga arasında açılan yükseltme penceresi. Yalnızca DOM kurar;
 * sayıları ve metinleri endless-room.js verir. Beş gücün listesi iki yerde de aynı parçadır.
 * ==========================================================================*/
import { button, card, el, keyed, line, off, page, swap, vista } from './ui.js';
import { icon } from './icons.js';
import { txt } from '../core/i18n.js';

/* Hiçlik Özü ve Kül Mührü: rozet biçiminde sayılar */
export const purseOf = v => el('p', { className: 'void-purse' }, chip('girdap', v.oz, txt('endlessScreen.purseOf')), chip('muhurtasi', v.kul, txt('endlessScreen.purseOf.2')));
const chip = (ico, n, label) => el('span', { className: 'void-chip', role: 'img', 'aria-label': `${n} ${label}`, title: label }, icon(ico), el('b', { className: 'num', textContent: n }), el('small', { textContent: label }));
/* p: { id, ico, ad, no, ne, price, off, run } */
const power = p => keyed(off(el('button', { type: 'button', className: 'seg void-power', onclick: p.run }, icon(p.ico), el('b', { textContent: p.ad }), el('i', { className: 'num', textContent: txt('endlessScreen.power.textContent', { a: p.no }) }), el('small', { textContent: p.ne }), el('span', { className: 'void-price num' }, icon('girdap'), p.price)), p.off), `guc-${p.id}`);
const powers = list => el('div', { className: 'void-list', role: 'group', 'aria-label': txt('endlessScreen.powers.arialabel') }, ...list.map(power));
/* Mühür Taşı: { state: 'yok' | 'var', text, note, act: { text, run, off } | null } */
const stone = s => el('section', { className: `void-stone ${s.state}` }, icon('muhurtasi', 'ico emblem'), el('div', {}, el('b', { textContent: s.text }), line(s.note)), s.act && keyed(off(button(s.act.text, s.act.run, `btn small${s.act.risk ? ' danger' : ''}`, s.act.ico || 'muhurtasi'), s.act.off), 'tas'));

/* Lobideki sayfa */
export function showEndless({ onBack }) {
  const { canvas, box } = vista(txt('endlessScreen.showEndless')), go = el('div', { className: 'go' }), side = el('div', { className: 'side' }, box, go), main = el('div', { className: 'branch' }), slot = page('mastery endless', txt('endlessScreen.showEndless.slot'), onBack, side, main);
  return {
    canvas,
    /* v: { badge: { ico, ad, renk }, about, go: { text, run }, purse, stone, powers, records: [[ad, değer]], notes: [metin] } */
    show(v) {
      const badge = el('span', { className: 'void-badge' }, icon(v.badge.ico), el('b', { textContent: v.badge.ad })); badge.style.color = v.badge.renk; slot.replaceChildren(purseOf(v.purse));
      swap(go, keyed(button(v.go.text, v.go.run, 'btn primary', 'sonsuz'), 'savas'));
      swap(main, el('section', { className: 'card' }, badge, line(v.about), stone(v.stone)), el('section', { className: 'card' }, el('h2', { textContent: txt('endlessScreen.showEndless.show.textContent') }), powers(v.powers), ...v.notes.map(n => line(n))),
        card(txt('endlessScreen.showEndless.show'), el('dl', { className: 'stats' }, ...v.records.flatMap(([k, n]) => [el('dt', { textContent: k }), el('dd', { className: 'val', textContent: n })]))));
    }
  };
}
/* İki dalga arası. screen: savaşın ekranı (fight-screen.js → pane) • view(): o anki sayılar; her satın alımdan sonra yeniden okunur, pencere kapanmaz
 * v: { title, note, record, purse, powers, stone (yalnızca Eşik Odası'nda), next: metin } */
export function showBreak(screen, view, { onNext, onLeave }) {
  const body = el('div', { className: 'void-break' }), first = view();
  const show = () => { const v = view(), at = body.querySelector('.void-list')?.scrollTop || 0; swap(body, v.stone && stone(v.stone), purseOf(v.purse), powers(v.powers)); const list = body.querySelector('.void-list'); if (list) list.scrollTop = at; };
  show();
  screen.pane(`void${first.stone ? ' esik' : ''}`, first.title, [el('div', { className: 'headline' }, el('h2', { textContent: first.title }), line(first.note, 'ver')), first.record && line(first.record, 'murmur'), body], [keyed(button(first.next, onNext, 'btn primary', 'kilic'), 'sonraki'), keyed(button(txt('endlessScreen.showBreak.1'), onLeave), 'ara')]);
  return show;
}
