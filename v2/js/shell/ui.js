/* ============================================================================
 * ui.js — Bütün ekranların ortak parçaları: öğe kurma, düğme, sayfa kalıbı, bildirim ve onay penceresi.
 * Metinler textContent ile yazılır.
 * ==========================================================================*/
import { icon } from './icons.js';
import { locale, txt } from '../core/i18n.js';

export const app = document.getElementById('app');
const toastEl = document.getElementById('toast');

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('aria-') || k === 'role') node.setAttribute(k, v); else node[k] = v;
  }
  node.append(...children.filter(c => c !== null && c !== undefined && c !== false));
  return node;
}
export const line = (text, className = 'note') => el('p', { textContent: text, className });
export const card = (title, ...children) => el('section', { className: 'card' }, title && el('h2', { textContent: title }), ...children);
export const button = (text, onclick, className = 'btn', ico = '') => el('button', { type: 'button', className, onclick }, ico && icon(ico), el('span', { textContent: text }));
export const tool = (ico, label, onclick) => el('button', { type: 'button', className: 'tool', onclick, 'aria-label': label, title: label }, icon(ico));
const chip = (n, className, unit) => el('span', { className }, el('i', { 'aria-hidden': 'true' }), el('b', { textContent: n.toLocaleString(locale()) }), el('span', { className: 'sr', textContent: ` ${unit}` }));
export const coin = n => chip(n, 'coin', txt('ui.coin'));
export const shard = n => chip(n, 'coin shard', txt('ui.shard')); // Ayna Düellosu'nun parası
export const ember = n => chip(n, 'coin ember', txt('ui.ember')); // Yasak Ocak'ın yakıtı

/* data-k: öğenin kalıcı adı. Ekran yenilenince klavye odağı aynı düğmede kalır. */
export const keyed = (node, k) => { node.dataset.k = k; return node; };
export const off = (node, disabled) => { node.disabled = disabled; return node; };
export const pickable = (node, on, k) => { node.classList.toggle('on', on); node.setAttribute('aria-pressed', on); return keyed(node, k); };
export function swap(root, ...children) {
  const k = root.contains(document.activeElement) ? document.activeElement.dataset.k : '';
  root.replaceChildren(...children.filter(Boolean));
  if (k) [...root.querySelectorAll('[data-k]')].find(n => n.dataset.k === k && !n.disabled)?.focus({ preventScroll: true });
}
/* Aç / kapat satırı. Dönen düğmenin set(açık mı) işlevi görünüşü eşitler. */
export function switcher(title, note, on, onchange) {
  const b = el('button', { type: 'button', className: 'switch', role: 'switch' }, el('b', { textContent: title }), note && el('small', { textContent: note }), el('i', { 'aria-hidden': 'true' }));
  b.set = v => b.setAttribute('aria-checked', v); b.set(on);
  b.onclick = () => { const next = b.getAttribute('aria-checked') !== 'true'; b.set(next); onchange(next); };
  return b;
}

/* Dil seçici. Her dil kendi adıyla yazılır: yanlış dilde açılan oyunda da bulunur. now: açık dil • short: dar köşe için EN | TR */
const TONGUES = [['en', 'English'], ['tr', 'Türkçe']];
export const tongues = (now, onPick, short = false) => el('div', { className: `segs tongues${short ? ' short' : ''}`, role: 'group', 'aria-label': txt('ui.tongues') }, ...TONGUES.map(([id, name]) => {
  const b = button(short ? id.toUpperCase() : name, () => { if (id !== now) onPick(id); }, 'seg'); b.lang = id; b.title = name; return pickable(b, id === now, `dil-${id}`);
}));

/* Alt sayfaların kalıbı: üstte geri düğmesi, ad ve sağda bir gösterge; altında gövde. */
export function page(name, title, onBack, ...children) {
  const head = el('h1', { textContent: title, tabIndex: -1 }), slot = el('div', { className: 'slot' });
  app.replaceChildren(el('div', { className: `page ${name}` },
    el('header', { className: 'bar' }, keyed(tool('geri', txt('ui.page'), onBack), 'menu'), head, slot), el('div', { className: 'body' }, ...children)));
  window.scrollTo(0, 0); head.focus({ preventScroll: true }); // ekran okuyucu yeni sayfanın adını okusun
  return slot;
}

/* Kesedeki para: basılınca nereden kazanıldığını açar. Ne açılacağını lobby.js bir kez bildirir (purse.js). para: altin | kirik | catlak | puan | oz | kul • node: sayının kendisi */
let earning = null;
export const onEarn = fn => { earning = fn; };
export const stock = (para, node) => keyed(el('button', { type: 'button', className: 'stock', onclick: () => earning?.(para), title: txt('ui.stock') }, node, el('span', { className: 'more' }, icon('arti')), el('span', { className: 'sr', textContent: ` — ${txt('ui.stock')}` })), `kazan-${para}`);
/* Gidilen sayfada basılacak düğmeyi ekrana getirir ve kısa süre parlatır. Basılamayan düğmede sayfa başında kalır. */
export function beckon(k) { const b = [...app.querySelectorAll('[data-k]')].find(n => n.dataset.k === k); if (!b || b.disabled) return; b.scrollIntoView({ block: 'center' }); b.classList.add('beckon'); setTimeout(() => b.classList.remove('beckon'), 2200); }

/* Başlığın sağı: paralar ve yanındakiler (? düğmesi). 'deep' sınıflı sayfada paralar dar ekranda başlığın altına iner. */
export const corner = (slot, coins, ...rest) => slot.replaceChildren(el('div', { className: 'purse' }, ...coins.filter(Boolean)), ...rest);

/* Başlığın altındaki ince fısıltı. Yeni söz eskisinin yerini alır; '' kaldırır. */
export function murmur(text) { const bar = app.querySelector('.page > .bar'), old = app.querySelector('.page > .murmur'); if (old?.textContent === text) return; old?.remove(); if (bar && text) bar.after(line(text, 'murmur')); }

/* Canlı sahnenin kutusu: tuval, gösterimin etiketi ve ikisi arasında geçiren düğme. flip({ on, run }) • on: şu an kuralın savaştaki gösterimi oynuyor */
export function stageBox(canvas, ...rest) {
  const turn = keyed(el('button', { type: 'button', className: 'flip' }), 'gosterim'), box = el('div', { className: 'stage' }, canvas, ...rest, turn);
  box.flip = ({ on, run }) => { box.parentElement?.classList.toggle('living', !on); turn.replaceChildren(icon(on ? 'geri' : 'kilic'), el('span', { textContent: on ? txt('ui.stageBox.textContent') : txt('ui.stageBox.textContent.2') })); turn.onclick = run; }; return box;
}
/* Sayfanın üstündeki canlı sahne: yalnızca izlenir. */
export const vista = label => { const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': label }); return { canvas, box: el('div', { className: 'stage vista' }, canvas) }; };

/* Yalnızca açılınca gereken sayfanın biçimi. Yüklenemezse bir daha istenebilsin diye bağlantı geri alınır. */
const styles = {};
export const loadStyle = href => (styles[href] ||= new Promise((done, fail) => { const link = el('link', { rel: 'stylesheet', href, onload: done, onerror() { link.remove(); delete styles[href]; fail(new Error(txt('ui.loadStyle.link.onerror', { href }))); } }); document.head.append(link); }));

let toastTimer = 0;
export function toast(text) {
  toastEl.textContent = text; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}
/* Pencere: Esc ve dışına dokunmak vazgeçmektir. buttons: [metin, cevap, sınıf] • Dönen: seçilen cevap, vazgeçilince '' */
const popup = (title, body, buttons) => new Promise(resolve => {
  const box = el('dialog', { className: 'ask', 'aria-label': title });
  box.append(el('div', { className: 'card' }, ...body, el('div', { className: 'row' }, ...buttons.map(([text, answer, look]) => button(text, () => box.close(answer), look)))));
  box.onclick = e => { if (e.target === box) box.close(''); };
  box.onclose = () => { box.remove(); resolve(box.returnValue); };
  document.body.append(box); box.showModal();
});
const windowed = () => typeof HTMLDialogElement !== 'undefined'; // iOS 15.3 ve öncesinde yoktur
/* Onaylandıysa true. look: silmeyen, ilerleten soruda 'primary' */
export async function ask(title, text, yes, look = 'danger') {
  if (!windowed()) return window.confirm(`${title}\n\n${text}`);
  return await popup(title, [el('h2', { textContent: title }), line(text)], [[txt('ui.ask.0.0'), '', 'btn'], [yes, 'yes', `btn ${look}`]]) === 'yes';
}
/* Yalnızca bilgi veren pencere. ico: üstteki simge • badge: adın altındaki rozet */
export async function tell(title, text, { ico, badge }) {
  if (!windowed()) { window.alert(`${title} (${badge})\n\n${text}`); return; }
  await popup(title, [el('div', { className: 'tell' }, el('span', { className: 'gem' }, icon(ico)), el('h2', { textContent: title }), el('span', { className: 'soon' }, badge)), line(text)], [[txt('ui.tell.0.0'), '', 'btn primary']]);
}
/* Ekranda kısa etki yazar; kuralın tamamı isteyene, başlığın yanındaki küçük ? düğmesinin ardındadır. lines: [metin | [ad, metin] | [ara başlık]] • voice: sayfanın fısıltısı; dar ekranda yalnızca burada durur */
export async function explain(title, lines, voice = '') {
  const list = lines.filter(Boolean);
  if (!windowed()) { window.alert([title, ...list.map(l => (Array.isArray(l) ? l.join(': ') : l))].join('\n\n')); return; }
  await popup(title, [el('h2', { textContent: title }), el('div', { className: 'rules', tabIndex: 0 }, voice && line(voice, 'murmur'), ...list.map(l => (!Array.isArray(l) ? line(l) : l.length < 2 ? el('h3', { textContent: l[0] }) : el('p', { className: 'note' }, el('b', { textContent: `${l[0]}: ` }), l[1]))))], [[txt('ui.tell.0.0'), '', 'btn primary']]);
}
/* Bir paranın kaynakları. rows: [{ k, ico, ad, ne, tag, dim }] • Satıra basılınca pencere kapanır; dönen: seçilenin k'si, vazgeçilince '' */
export async function routes(title, rows) {
  if (!windowed()) { window.alert([title, ...rows.map(r => `${r.ad}: ${r.ne}`)].join('\n\n')); return ''; }
  return popup(title, [el('h2', { textContent: title }), el('div', { className: 'routes' }, ...rows.map(r => keyed(el('button', { type: 'button', className: `plate route${r.dim ? ' dim' : ''}`, onclick: e => e.currentTarget.closest('dialog').close(r.k) }, icon(r.ico), el('b', { textContent: r.ad }), el('small', { textContent: r.ne }), r.tag ? el('span', { className: 'soon', textContent: r.tag }) : icon('geri', 'ico onward')), `yol-${r.k}`)))], [[txt('ui.routes.0.0'), '', 'btn']]);
}
/* lines, voice: metin veya o an okunacak işlev */
export const hint = (title, lines, voice = '') => { const now = x => (typeof x === 'function' ? x() : x), b = keyed(tool('soru', txt('ui.hint', { a: title }), () => explain(title, now(lines), now(voice))), 'bilgi'); b.classList.add('hint'); return b; };
/* Sayfanın savaş düğmesi. calm: o an öne çıkan başka bir iş var; altın düğme ekranda hep bir tanedir */
export const battle = (f, calm = false) => keyed(button(f.text, f.run, `btn${calm ? '' : ' primary'}`, 'kilic'), 'savas');
export const asking = () => !!document.querySelector('.ask[open]');
