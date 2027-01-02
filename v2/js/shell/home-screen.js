/* ============================================================================
 * home-screen.js — Ana menü: sığınağın kendisi. Ortada ocak ve orada duranlar, altında yolun neresinde olduğun, büyük savaş
 * düğmesi ve kapılar. Yalnızca DOM kurar; metinleri lobby.js verir.
 * ==========================================================================*/
import { app, button, coin, el, keyed, shard, stock, swap, tool } from './ui.js';
import { icon } from './icons.js';
import { logo } from './screens.js';
import { founder } from './showcase-screen.js';
import { createTalk } from './speech.js';
import { txt } from '../core/i18n.js';

/* Perdenin on odası: geçilen, sıradaki, kalan; sonuncusu boss. */
export const steps = (rooms, className = 'steps') => el('span', { className, 'aria-hidden': 'true' }, ...rooms.map((state, i) => el('i', { className: `${state}${i === rooms.length - 1 ? ' boss' : ''}` }, i === rooms.length - 1 && icon('kafa'))));

/* Mağaza ve Online: etkin olmasalar da basılır, nedenini söylerler. */
const gate = (k, ico, { shut = false, text, note, run }) => keyed(el('button', { type: 'button', className: `plate wing${shut ? ' shut' : ''}`, onclick: run }, icon(ico), el('span', {}, el('b', { textContent: text }), el('span', { className: 'sr', textContent: ' — ' }), el('small', { className: shut ? '' : 'soon', textContent: note }))), k);

/* loops: Kayıp Döngüler'in adı • onProfile: Oyuncu Profili • onLoops, onGuide, onSound, onSettings: başlık düğmeleri • headOf(kim): konuşanın başının yeri */
export function showHome({ loops, onLoops, onGuide, onSound, onSettings, onProfile, headOf }) {
  const canvas = el('canvas', { className: 'hall', role: 'img', 'aria-label': txt('homeScreen.showHome.canvas.arialabel') });
  const purse = el('div', { className: 'purse' }), badge = keyed(el('button', { type: 'button', className: 'tool face-badge', onclick: onProfile, 'aria-label': txt('homeScreen.showHome.badge.arialabel'), title: txt('homeScreen.showHome.badge.title') }), 'profil'), sound = keyed(tool('ses', txt('homeScreen.showHome.sound'), onSound), 'ses'), rank = el('p', { className: 'rank' }), title = el('div', { className: 'crest' }, logo(), rank), camp = el('section', { className: 'camp' });
  const root = el('div', { className: 'home' }, canvas, el('div', { className: 'dusk' }),
    el('header', { className: 'tools' }, badge, purse, keyed(tool('dongu', loops, onLoops), 'donguler'), keyed(tool('kitap', txt('homeScreen.showHome.root'), onGuide), 'rehber'), sound, keyed(tool('ayar', txt('homeScreen.showHome.root.2'), onSettings), 'ayar')), title, camp);
  app.replaceChildren(root); window.scrollTo(0, 0); const talk = createTalk(root, headOf);
  return {
    canvas, talk,
    /* lobi: sığınağın hâli; başlığın ışığı ona uyar • label, text: ekran okuyucunun duyduğu */
    refuge({ id, label, atmosphere }) { root.dataset.lobi = id; canvas.setAttribute('aria-label', `${label}. ${atmosphere}`); },
    /* Sığınaktakiler, başlıkla menünün arasındaki boşlukta durur. */
    inset() {
      const all = root.getBoundingClientRect(), t = title.getBoundingClientRect(), c = camp.getBoundingClientRect(), side = c.left > t.right - 1;
      return side ? { top: t.bottom - all.top, left: 0, right: all.right - c.left, bottom: 0 } : { top: t.bottom - all.top, left: 0, right: 0, bottom: Math.max(0, all.bottom - c.top) };
    },
    sound(on) { sound.replaceChildren(icon(on ? 'ses' : 'sessiz')); sound.setAttribute('aria-pressed', on); sound.classList.toggle('mute', !on); },
    /* v: { face: karakterin resmi, frame: çerçevesi, gold, shards, title, founder, act, range, rooms, quests, notice, onRoad, main: { k, ico, text, note, run, ring: kenarında ışık dönsün mü }, second: küçük ikincil düğme { text, run } veya null, doors: [{ k, ico, ad, note, badge, run }], shop: { text, note, run }, online: { shut, text, note, run } } */
    show(v) {
      purse.replaceChildren(...[stock('altin', coin(v.gold)), v.shards > 0 && stock('kirik', shard(v.shards))].filter(Boolean)); // Kırık, ilk kazanılınca görünür
      badge.replaceChildren(v.face); badge.dataset.frame = v.frame;
      rank.replaceChildren(...[v.founder && founder(), !(v.founder && v.title === 'Kurucu') && el('span', { textContent: v.title })].filter(Boolean)); // rozet zaten Kurucu diyorsa ikinci kez yazılmaz
      swap(camp,
        v.notice && el('p', { className: 'notice', textContent: v.notice }),
        keyed(el('button', { type: 'button', className: 'plate where', onclick: v.onRoad }, el('b', { textContent: v.act }), el('span', { className: 'val', textContent: v.range }), steps(v.rooms)), 'yer'),
        v.quests,
        keyed(el('button', { type: 'button', className: `btn primary enter${v.main.ring ? ' ring' : ''}`, onclick: v.main.run }, icon(v.main.ico || 'kilic'), el('span', {}, el('b', { textContent: v.main.text }), el('small', { textContent: v.main.note }))), v.main.k || 'gir'),
        v.second && keyed(button(v.second.text, v.second.run, 'btn small second', 'yol'), 'yola-don'),
        el('div', { className: 'wings' }, gate('magaza', 'magaza', v.shop), gate('online', v.online.shut ? 'kilit' : 'cevrim', v.online)),
        el('nav', { className: `doors${v.doors.length > 9 ? ' many' : ''}`, 'aria-label': txt('homeScreen.showHome.show.arialabel') }, ...v.doors.map(d => keyed(el('button', { type: 'button', className: `plate door${d.badge ? ' hot' : ''}`, onclick: d.run }, icon(d.ico), el('b', { textContent: d.ad }), el('span', { className: 'sr', textContent: d.note })), d.k))));
      v.doors.forEach(d => { if (d.badge) camp.querySelector(`[data-k=${d.k}]`).append(el('i', { className: 'badge num', 'aria-hidden': 'true', textContent: d.badge })); });
    }
  };
}
