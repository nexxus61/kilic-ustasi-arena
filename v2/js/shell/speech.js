/* ============================================================================
 * speech.js — Akıp giden sözler: sığınaktaki konuşma balonu ve savaşın durmadan geçtiği ince bant. Sözü lines.js seçer; adlar yalnızca textContent ile yazılır.
 * ==========================================================================*/
import { el } from './ui.js';
import { emblem } from './emblem.js';

const readTime = text => 2600 + text.length * 55; // ms; uzun söz daha uzun durur
/* root: balonun içinde yüzdüğü kutu • headOf(kim): konuşanın başının yeri { x, y } */
export function createTalk(root, headOf) {
  let timer = 0, rest = []; const who = el('b'), text = el('span'), box = el('button', { type: 'button', className: 'talk', hidden: true, 'aria-live': 'polite', onclick: next }, who, text); root.append(box);
  function next() {
    clearTimeout(timer); const x = rest.shift(); if (!x) { box.hidden = true; return; }
    box.dataset.kim = x.kim; who.textContent = x.ad; who.hidden = !x.ad; text.textContent = x.text; box.hidden = false; box.classList.remove('in'); place(x.kim); box.classList.add('in'); timer = setTimeout(next, readTime(x.text));
  }
  /* Balon konuşanın başının üstünde durur; yer yoksa başlığın altına kadar iner; yatay ekranda başlık yanda kaldığı için engel değildir, balon da yandaki menüye taşmaz. */
  function place(kim) {
    const at = headOf(kim) || { x: root.clientWidth / 2, y: root.clientHeight * 0.45 }, menu = root.querySelector('.camp'); // sahnede olmayan ortada konuşur
    const w = menu && menu.offsetTop < at.y && menu.offsetLeft > at.x ? menu.offsetLeft : root.clientWidth; box.style.maxWidth = `${Math.min(320, w - 16)}px`; const half = box.offsetWidth / 2;
    const x = Math.max(half + 8, Math.min(w - half - 8, at.x)), bar = root.querySelector('header'), over = bar && bar.offsetLeft < x + half, y = Math.max(over ? bar.offsetTop + bar.offsetHeight + 4 : 6, at.y - box.offsetHeight - 14); box.style.left = `${Math.round(x - half)}px`; box.style.top = `${Math.round(y)}px`; box.style.setProperty('--tail', `${Math.round(Math.max(18, Math.min(half * 2 - 18, at.x - x + half)))}px`);
  }
  return { say(lines) { rest = [...lines]; next(); }, stop() { clearTimeout(timer); rest = []; box.hidden = true; } };
}

/* Savaşı durdurmayan bant. Üstüne yeni söz gelirse eskisinin yerini alır; busy(): hâlâ görünüyor mu */
export function createBanner() {
  let timer = 0; const node = el('div', { className: 'banner', role: 'status', 'aria-live': 'polite' }); const hide = () => { clearTimeout(timer); timer = 0; node.classList.remove('on'); };
  return {
    node, hide, busy: () => !!timer,
    /* x: { ad, text, emblem } • ms: ne kadar durur */
    show(x, ms) { hide(); node.replaceChildren(...[x.emblem && emblem(x.emblem), el('b', { textContent: x.ad }), el('span', { textContent: x.text })].filter(Boolean)); node.classList.toggle('sworn', !!x.emblem); node.classList.add('on'); timer = setTimeout(hide, ms); }
  };
}
