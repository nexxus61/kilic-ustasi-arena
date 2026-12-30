/* ============================================================================
 * scene-screen.js — Hikâyenin ekranları: her şeyin üstünde duran sözlü sahne ve kahraman seçimi. Yalnızca DOM kurar;
 * hangi sahnenin ne zaman oynadığını scenes.js bilir. Oyuncunun adı yalnızca textContent ile yazılır.
 * ==========================================================================*/
import { app, button, el, keyed, line, page, pickable, swap } from './ui.js';
import { icon } from './icons.js';

/* İki simge aynı merkezde. Kırık mühürde yarısı kayar; yalnız olanda Sevgili'nin yeri karanlıktır. */
const seal = () => el('div', { className: 'oath', 'aria-hidden': 'true' }, icon('korkirigi', 'ico kor'), icon('girdap', 'ico girdap'));

/* tone: 'sicak' | 'kirik' | 'soguk' • beats: [{ kim, ad, text }] • picks: [{ id, ad, run }] son sözden sonra sorulur, atlayan sormadan çıkar
 * onEnd(atlandı mı): bir kez çağrılır. Dönen: { skip, close } */
export function showTale({ tone, title, beats, picks = [], later = 'Atla', onEnd, onStep = () => {} }) {
  let at = -1, done = false; const last = document.activeElement;
  const who = el('b', { className: 'voice' }), text = el('p', { className: 'words', 'aria-live': 'polite' }), next = button('Devam', step, 'btn primary'), foot = el('div', { className: 'foot' });
  const box = el('section', { className: `tale ${tone}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('div', { className: 'scroll' }, seal(), el('h2', { textContent: title }), el('div', { className: 'speech' }, who, text)), foot);
  box.onclick = e => { if (!e.target.closest('button')) step(); };
  box.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); skip(); } else if (e.repeat) e.preventDefault(); }; // savaştan basılı kalan VUR sözleri atlatmasın
  app.inert = true; document.body.append(box); step();
  function step() {
    if (done || at >= beats.length) return;
    if (++at < beats.length) {
      const b = beats[at]; box.dataset.kim = b.kim; who.textContent = b.ad; who.hidden = !b.ad; text.textContent = b.text; if (at) onStep();
      if (at === beats.length - 1 && !picks.length) next.lastChild.textContent = 'Bitir';
      if (!at) foot.replaceChildren(button(later, skip, 'btn quiet'), next); next.focus({ preventScroll: true });
    } else if (picks.length) { foot.classList.add('picks'); foot.replaceChildren(...picks.map(p => keyed(button(p.ad, p.run), `son-${p.id}`)), button(later, skip, 'btn quiet')); foot.firstChild.focus({ preventScroll: true }); }
    else end(false);
  }
  function close() { if (done) return false; done = true; box.remove(); app.inert = false; if (last?.isConnected) last.focus({ preventScroll: true }); return true; }
  function end(skipped) { if (close()) onEnd(skipped); }
  function skip() { end(true); }
  return { skip, close };
}

/* ==================== KAHRAMAN SEÇİMİ ==================== */
/* heroes: [{ id, ico, ad, stil, ne, pasif }] • most: adın boyu • lines: açılış sözleri • note: eski kayda ek söz
 * onPick(id): canlı sahne değişir • onStart(id, ad) */
export function showHeroes({ heroes, picked, most, lines, note, onPick, onStart, onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': 'Seçtiğin kahramanın dövüşü' }), cards = el('div', { className: 'heroes', role: 'group', 'aria-label': 'Kahraman' }), about = el('p', {}), passive = line('');
  const name = keyed(el('input', { type: 'text', id: 'ad', maxLength: most, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' }), 'ad'); let now = picked;
  page('mastery chooser', 'Kahramanın Kim?', onBack,
    el('div', { className: 'side' }, el('section', { className: 'card watch' }, el('div', { className: 'stage' }, canvas), about, passive)),
    el('div', { className: 'branch' }, el('section', { className: 'card' }, ...lines.map(t => line(t)), cards, el('label', { className: 'named', htmlFor: 'ad' }, el('b', { textContent: 'Adın' }), name), line('Boş bırakırsan kahramanın kendi adı kullanılır. Kahraman ve ad bir kez seçilir.'), note && line(note, 'note ver')),
      el('div', { className: 'go' }, keyed(button('Yemini Et', () => onStart(now, name.value), 'btn primary', 'kilic'), 'yemin'))));
  function show() {
    const h = heroes.find(x => x.id === now); name.placeholder = h.ad; about.replaceChildren(el('b', { textContent: `${h.stil}. ` }), h.ne); passive.textContent = h.pasif;
    swap(cards, ...heroes.map(x => { const b = pickable(button('', () => { now = x.id; onPick(now); show(); }, `seg hero ${x.id}`), x.id === now, `kahraman-${x.id}`); b.replaceChildren(icon(x.ico), el('b', { textContent: x.ad }), el('small', { textContent: x.stil })); return b; }));
  }
  show();
  return { canvas };
}
