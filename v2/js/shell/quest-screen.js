/* ============================================================================
 * quest-screen.js — Günlük Görevler sayfası ve ana menüdeki şeridi. Yalnızca DOM kurar; metinleri quests.js verir.
 * ==========================================================================*/
import { button, coin, corner, el, keyed, line, off, page, stock, swap, vista } from './ui.js';
import { icon } from './icons.js';
import { adButton } from './ad-screen.js';
import { txt } from '../core/i18n.js';

const claim = (text, run, gold, className = 'btn primary') => { const b = button(text, run, className); if (gold) b.append(coin(gold)); return b; };
const marks = tasks => el('span', { className: 'marks', 'aria-hidden': 'true' }, ...tasks.map(t => el('i', { className: t.done ? 'on' : '' }, t.done && icon('tamam'))));
/* Şerit: soluna dokunmak sayfayı açar, bitmiş görev varsa sağındaki düğme ödülü toplar. s: { title, tasks, text, gold, open, collect } */
export function questStrip(s) {
  const face = keyed(el('button', { type: 'button', className: 'plate quest-strip', onclick: s.open, 'aria-label': `${s.title}: ${s.text}` }, icon('gorev'), el('b', { textContent: s.gold ? s.title.split(' ').at(-1) : s.title }), marks(s.tasks)), 'gorevler');
  return el('div', { className: `quest-row${s.gold ? ' ready' : ''}` }, face, s.gold ? keyed(claim(txt('questScreen.questStrip'), s.collect, s.gold, 'btn primary take'), 'topla') : null);
}

export function showQuests({ title, onBack }) {
  const { canvas, box } = vista(txt('questScreen.showQuests')), side = el('div', { className: 'side' }), main = el('div', { className: 'branch' }), purse = page('mastery duel', title, onBack, side, main);
  return {
    canvas,
    /* v: { gold, sum: { heading, text }, take: { text, gold, off, run }, tasks: [{ id, ico, ad, ne, now, goal, done, paid, gold, swap: görev yenileme düğmesi }], aid: Ocak Desteği, bonus: { text, gold, paid }, notes: [metin] } */
    show(v) {
      corner(purse, [stock('altin', coin(v.gold))]);
      swap(side, box, el('section', { className: 'card' }, el('h2', { textContent: v.sum.heading }), marks(v.tasks), line(v.sum.text)),
        el('div', { className: 'go' }, keyed(off(claim(v.take.text, v.take.run, v.take.gold), v.take.off), 'topla')));
      swap(main, el('section', { className: 'card' }, el('h2', { textContent: txt('questScreen.showQuests.show.textContent') }), el('ul', { className: 'quests' }, ...v.tasks.map(quest)),
        el('p', { className: `bonus${v.bonus.paid ? ' paid' : ''}` }, el('span', { textContent: v.bonus.text }), coin(v.bonus.gold))), el('section', { className: 'card' }, ...v.notes.map(n => line(n))), v.aid && el('section', { className: 'card' }, el('h2', { textContent: v.aid.ad }), line(v.aid.ne), adButton(v.aid.offer)));
    }
  };
}
function quest(t) {
  const fill = el('i'); fill.style.transform = `scaleX(${t.now / t.goal})`;
  return el('li', { className: `quest${t.done ? ' done' : ''}${t.paid ? ' paid' : ''}` }, icon(t.done ? 'tamam' : t.ico), el('b', { textContent: t.ad }), t.paid ? el('small', { className: 'state', textContent: txt('questScreen.quest.textContent') }) : coin(t.gold), el('small', { textContent: t.ne }),
    el('span', { className: 'fillbar', role: 'img', 'aria-label': `${t.now} / ${t.goal}` }, fill), el('small', { className: 'num count', textContent: `${t.now} / ${t.goal}` }), t.swap && adButton(t.swap));
}
