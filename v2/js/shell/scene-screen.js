/* ============================================================================
 * scene-screen.js — Hikâyenin sözlü ekranları: çağ kapılarının ve anıların kartı ile kahraman seçimi. Büyük sahneler stage-screen.js'tedir. Yalnızca DOM kurar;
 * hangi sahnenin ne zaman oynadığını scenes.js bilir. Oyuncunun adı yalnızca textContent ile yazılır.
 * ==========================================================================*/
import { app, button, el, keyed, line, off, pickable } from './ui.js';
import { emblem } from './emblem.js';

/* tone: 'sicak' | 'soguk' • seal: üstte duran simge, yoksa '' • beats: [{ kim, ad, text }]
 * onEnd(atlandı mı): bir kez çağrılır. Dönen: { skip, close } */
export function showTale({ tone, title, seal = '', beats, onEnd, onStep = () => {} }) {
  let at = -1, done = false; const last = document.activeElement;
  const who = el('b', { className: 'voice' }), text = el('p', { className: 'words', 'aria-live': 'polite' }), next = button('Devam', step, 'btn primary'), foot = el('div', { className: 'foot' });
  const box = el('section', { className: `tale ${tone}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('div', { className: 'scroll' }, seal && emblem(seal), el('h2', { textContent: title }), el('div', { className: 'speech' }, who, text)), foot);
  box.onclick = e => { if (!e.target.closest('button')) step(); };
  box.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); skip(); } else if (e.repeat) e.preventDefault(); }; // savaştan basılı kalan VUR sözleri atlatmasın
  app.inert = true; document.body.append(box); step();
  function step() {
    if (done || at >= beats.length) return;
    if (++at < beats.length) {
      const b = beats[at]; box.dataset.kim = b.kim; who.textContent = b.ad; who.hidden = !b.ad; text.textContent = b.text; if (at) onStep();
      if (at === beats.length - 1) next.lastChild.textContent = 'Bitir';
      if (!at) foot.replaceChildren(button('Atla', skip, 'btn quiet'), next); next.focus({ preventScroll: true });
    } else end(false);
  }
  function close() { if (done) return false; done = true; box.remove(); app.inert = false; if (last?.isConnected) last.focus({ preventScroll: true }); return true; }
  function end(skipped) { if (close()) onEnd(skipped); }
  function skip() { end(true); }
  return { skip, close };
}

/* ==================== AÇILIŞ VE KAHRAMAN SEÇİMİ ==================== */
/* Zifiri siyahta önce kısa söz, sonra iki kart. prologue: [metin] • heroes: [{ id, emblem, face, ad, stil, simge, ne, soz }] • name: alanın metinleri • most: adın boyu
 * check(id, ad): engel varsa sözü, yoksa '' • onPick() • onStart(id, ad) */
/* Kartın yüzü: canlı görsel, ad, simgesi, stil adı ve tek söz. Ne yaptığı burada anlatılmaz; savaşta görülür. */
export const keeperOf = h => [el('span', { className: 'portrait' }, h.face.canvas), el('b', { textContent: h.ad }), el('i', {}, emblem(h.emblem), h.stil), el('q', { textContent: h.soz })];
export function showOpening({ prologue, title, note, heroes, name, most, check, onPick = () => {}, onStart }) {
  let now = ''; const root = el('div', { className: 'dawnless' }); app.replaceChildren(root); window.scrollTo(0, 0);
  const field = keyed(el('input', { type: 'text', id: 'ad', maxLength: most, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', placeholder: name.placeholder }), 'ad'), wrong = el('p', { className: 'wrong', role: 'alert' }), seal = keyed(off(button(name.confirmButton, start, 'btn primary', 'kilic'), true), 'yemin');
  const cards = heroes.map(h => pickable(el('button', { type: 'button', className: `plate oathkeeper ${h.id}`, onclick: () => pick(h.id) }, ...keeperOf(h)), false, `kahraman-${h.id}`));
  field.oninput = judge; field.onkeydown = e => { if (e.key === 'Enter' && !e.repeat && now) start(); };
  const go = button('Devam', choose, 'btn quiet'); root.append(el('section', { className: 'prologue', onclick: choose }, ...prologue.map((t, i) => el('p', { className: `n${i + 1}`, textContent: t })), go)); go.focus({ preventScroll: true });
  function choose() {
    const head = el('h1', { textContent: title, tabIndex: -1 });
    root.replaceChildren(el('section', { className: 'choice' }, head, line(note), el('div', { className: 'keepers', role: 'group', 'aria-label': title }, ...cards), el('label', { htmlFor: 'ad', textContent: name.label }), field, wrong, line(name.lockWarning, 'note ver'), seal)); heroes.forEach(h => h.face.run()); head.focus({ preventScroll: true });
  }
  function judge() { const stop = now ? check(now, field.value) : ''; wrong.textContent = stop; field.setAttribute('aria-invalid', !!stop); return off(seal, !now || !!stop); }
  function pick(id) { now = id; heroes.forEach((h, i) => pickable(cards[i], h.id === id, cards[i].dataset.k)); heroes.forEach(h => h.face.pick(h.id === id)); onPick(); judge(); }
  function start() { if (!judge().disabled) onStart(now, field.value); }
}
