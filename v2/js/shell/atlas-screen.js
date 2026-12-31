/* ============================================================================
 * atlas-screen.js — Motor Odası'nın çerçevesi: başlık, altı bölümün düğmeleri ve alttan açılan işlev kartı.
 * ==========================================================================*/
import { app, el, keyed, tool } from './ui.js';
import { icon } from './icons.js';
import { txt } from '../core/i18n.js';

/* tabs: [{ id, ad, ico }] • onTab(id) • onBack: Ayarlar • onHome: oyun */
export function showRoomFrame({ tabs, onTab, onBack, onHome }) {
  const head = el('h1', { textContent: txt('atlasScreen.showRoomFrame.head.textContent'), tabIndex: -1 }), hint = el('p', { className: 'hint' });
  const view = el('main', { className: 'room-view' }), buttons = Object.fromEntries(tabs.map(t => [t.id, keyed(el('button', { type: 'button', className: 'room-tab', onclick: () => onTab(t.id) }, icon(t.ico), el('span', { textContent: t.ad })), `oda-${t.id}`)]));
  const play = keyed(el('button', { type: 'button', className: 'btn small', onclick: onHome }, icon('oyna'), el('span', { textContent: txt('atlasScreen.showRoomFrame.play.textContent') })), 'oyun');
  const root = el('div', { className: 'room' },
    el('header', { className: 'room-bar' }, keyed(tool('geri', txt('atlasScreen.showRoomFrame.root'), onBack), 'geri'), el('div', { className: 'room-name' }, head, hint), play),
    el('nav', { className: 'room-tabs', 'aria-label': txt('atlasScreen.showRoomFrame.root.arialabel') }, ...Object.values(buttons)), view);
  app.replaceChildren(root); window.scrollTo(0, 0); head.focus({ preventScroll: true });

  let sheet = null, from = null;
  function shut() { if (!sheet) return false; sheet.remove(); sheet = null; view.inert = false; if (from?.isConnected) from.focus({ preventScroll: true }); from = null; return true; }
  return {
    view,
    tab(id, text) { for (const [k, b] of Object.entries(buttons)) { b.classList.toggle('on', k === id); if (k === id) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); } hint.textContent = text; view.replaceChildren(); view.scrollTop = 0; view.className = `room-view v-${id}`; },
    /* Kart açıkken yenisi aynı pencereye gelir; kapanınca odak eski düğmeye döner. */
    card(title, ...body) {
      const box = el('section', { className: 'card fn-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabIndex: -1 }, ...body);
      if (sheet) sheet.replaceChildren(box);
      else { from = document.activeElement; sheet = el('div', { className: 'room-sheet', onclick(e) { if (e.target === sheet) shut(); } }, box); root.append(sheet); view.inert = true; }
      box.focus({ preventScroll: true });
    },
    shut, open: () => !!sheet
  };
}
