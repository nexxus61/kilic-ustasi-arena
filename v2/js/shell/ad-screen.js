/* ============================================================================
 * ad-screen.js — Ödüllü reklamın Test Modu'ndaki önizlemesi: gerçek reklam ağı bağlanana kadar onun yerinde duran geri sayım. Yalnızca oyuncunun
 * bastığı düğme açar; ağ, izleme kodu ve dış içerik yoktur. Gerçek ağ gelince main.js'te createAds'e verilen işlev değişir, başka hiçbir yer değişmez.
 * ==========================================================================*/
import { button, el, line, toast } from './ui.js';
import { icon } from './icons.js';
import { txt } from '../core/i18n.js';

export const PREVIEW_SEC = 4;
/* Dönen: sonuna kadar beklendiyse true. Kapat, Esc ve geri tuşu ödülsüz kapatır; sayfa arkadayken süre işlemez. odul: ne kazanılacağı */
export const previewAd = (odul, sec = PREVIEW_SEC) => new Promise(resolve => {
  if (typeof HTMLDialogElement === 'undefined') { toast(txt('adScreen.previewAd')); resolve(false); return; }
  let left = sec * 10, done = false; const num = el('b', { className: 'num', textContent: String(sec) }), bar = el('i'), box = el('dialog', { className: 'ask ad', 'aria-label': txt('adScreen.previewAd.box.arialabel') });
  const timer = setInterval(() => { if (document.hidden) return; left--; num.textContent = String(Math.max(1, Math.ceil(left / 10))); bar.style.transform = `scaleX(${1 - left / (sec * 10)})`; if (left <= 0) { done = true; box.close(); } }, 100);
  box.append(el('div', { className: 'card' }, el('div', { className: 'tell' }, el('span', { className: 'gem' }, icon('oyna')), el('h2', { textContent: txt('adScreen.previewAd.textContent') }), el('span', { className: 'soon', textContent: txt('adScreen.previewAd.textContent.2') })),
    el('p', { className: 'tick', role: 'timer' }, num, el('span', { textContent: txt('adScreen.previewAd.saniye') })), el('span', { className: 'fillbar', 'aria-hidden': 'true' }, bar), line(txt('adScreen.previewAd.2', { odul }), 'good'), line(txt('adScreen.previewAd.3')), button(txt('adScreen.previewAd.4'), () => box.close(), 'btn')));
  box.onclose = () => { clearInterval(timer); box.remove(); resolve(done); };
  document.body.append(box); box.showModal();
});
/* Ödüllü düğme: karşılığı üstünde yazar, bir kez basılınca sonuç gelene kadar bekler. o: { k, text, note, left (kalan hak yazısı), off, run } */
export function adButton(o) {
  const b = el('button', { type: 'button', className: 'btn ad-btn', disabled: !!o.off, async onclick() { b.disabled = true; try { if (!await o.run() && b.isConnected) b.disabled = false; } catch { b.disabled = false; } } }, icon(o.off ? 'tamam' : 'oyna'), el('span', {}, el('b', { textContent: o.text }), o.note && el('small', { textContent: o.note })), o.left && el('i', { className: 'num', textContent: o.left }));
  b.dataset.k = `odul-${o.k}`; return b;
}
