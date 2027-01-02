/* ============================================================================
 * stage-screen.js — Sahne Yönetmeni'nin ekranı: savaşın veya sığınağın üstüne binen katman. Tuval, alt yazı, başlık kartı, dört mühür kartı ve "Atla".
 * Yalnızca DOM kurar; ne zaman ne görüneceğini director.js söyler. Oyuncunun adı yalnızca textContent ile yazılır.
 * ==========================================================================*/
import { app, button, el, keyed, line } from './ui.js';
import { txt } from '../core/i18n.js';

/* skippable: "Atla" kurulsun mu; ilk izleyişte düğme DOM'da hiç yoktur • onTap(): ekrana dokunuldu • onSkip(): "Atla", Esc veya geri */
export function showStage({ title, skippable, onTap, onSkip }) {
  const last = document.activeElement, was = app.inert; let open = true;
  const canvas = el('canvas', { className: 'set', 'aria-hidden': 'true' }), who = el('b', { className: 'voice' }), text = el('p', { className: 'words', 'aria-live': 'polite' }), caption = el('div', { className: 'caption' }, who, text), card = el('div', { className: 'plaque' }), dark = el('div', { className: 'veil', 'aria-hidden': 'true' }), nudge = el('p', { className: 'nudge', 'aria-hidden': 'true', textContent: txt('stageScreen.showStage.nudge') }); let shade = -1;
  const box = el('section', { className: 'scenario', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, tabIndex: -1 }, canvas, card, caption, dark, nudge, skippable && keyed(button(txt('stageScreen.showStage.box'), onSkip, 'btn quiet leap'), 'atla'));
  box.onclick = e => { if (!e.target.closest('button')) onTap(); };
  box.onkeydown = e => {
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); if (skippable) onSkip(); }
    else if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) { e.preventDefault(); if (!e.repeat) onTap(); } // basılı kalan VUR sözleri atlatmasın
  };
  box.dataset.tekrar = skippable; app.inert = true; document.body.append(box); box.focus({ preventScroll: true });
  return {
    canvas,
    /* b: { kim, ad, text, title, label } • başlık kartında söz, başlığın altındadır. */
    say(b) {
      box.dataset.kim = b.kim; who.textContent = b.title ? '' : b.ad; who.hidden = !who.textContent; text.textContent = b.title ? '' : b.text; caption.hidden = !text.textContent;
      card.className = b.title ? 'plaque title' : 'plaque'; card.replaceChildren(...(b.title ? [el('h2', { textContent: b.title }), line(b.text, 'words')] : b.label ? [el('b', { className: 'label', textContent: b.label })] : []));
    },
    /* k: kararma, 0–1; söz ve başlık da onunla söner • ready: dokunuş artık sayılır */
    veil(k, ready) { const v = Math.round(k * 50) / 50; if (v !== shade) { shade = v; dark.style.opacity = v; } nudge.classList.toggle('on', ready); },
    /* Dört kalıcı mühür. cards: [{ id, ad, yol, soz }] • warning: geri alınamaz uyarısı • later: seçmeden çıkan düğmenin metni */
    choose({ cards, warning, later, onPick, onLater }) {
      caption.hidden = true; box.dataset.kim = 'secim'; card.className = 'plaque verdicts';
      card.replaceChildren(line(warning, 'warning'), el('div', { className: 'fates', role: 'group', 'aria-label': title }, ...cards.map(c => keyed(el('button', { type: 'button', className: `plate fate ${c.id}`, onclick: () => onPick(c.id) }, el('b', { textContent: c.ad }), el('i', { textContent: c.yol }), el('small', { textContent: c.soz })), `son-${c.id}`))), keyed(button(later, onLater, 'btn quiet'), 'sonra'));
      card.querySelector('.fate').focus({ preventScroll: true });
    },
    close() { if (!open) return; open = false; const night = el('div', { className: 'nightfall', 'aria-hidden': 'true' }); box.replaceWith(night); setTimeout(() => night.remove(), 500); // alttaki ekran da karanlıktan açılır
      app.inert = was; if (last?.isConnected) last.focus({ preventScroll: true }); }
  };
}
