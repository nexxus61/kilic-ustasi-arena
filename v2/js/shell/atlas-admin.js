/* ============================================================================
 * atlas-admin.js — ADMIN çekmecesinin görünüşü: her ekranın kenarında duran düğme, yandan açılan pencere ve içindeki kollar.
 * Yalnızca DOM kurar; ne yapacaklarını js/ kökündeki aynı adlı dosya söyler. Pencere sayfanın dışındadır: savaşta, sahnede ve menüde aynı yerdedir.
 * ==========================================================================*/
import { button, card, el, keyed, line, off, pickable, swap, tool } from './ui.js';
import { locale, percent, txt } from '../core/i18n.js';

const text = n => n.toLocaleString(locale());

/* tabs: [kimlik, ad] • onOpen(), onShut(): düğmeye, kapatmaya veya dışarıya basıldı • onTab(kimlik) */
export function createDrawer({ tabs, onOpen, onShut, onTab }) {
  const handle = el('button', { type: 'button', className: 'adm-tab', 'aria-label': txt('atlasAdmin.createDrawer.handle.arialabel'), 'aria-expanded': false, onclick: () => (box.hidden ? onOpen() : onShut()) }, el('span', { textContent: txt('atlasAdmin.createDrawer.handle.textContent') }));
  const head = el('h2', { textContent: txt('atlasAdmin.createDrawer.head.textContent'), tabIndex: -1 }), status = line('', 'note'), nav = el('nav', { className: 'adm-nav', 'aria-label': txt('atlasAdmin.createDrawer.nav.arialabel') }), body = el('div', { className: 'adm-body' });
  const box = el('div', { className: 'adm', hidden: true }, el('div', { className: 'adm-veil', onclick: onShut }), el('section', { className: 'adm-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': txt('atlasAdmin.createDrawer.box.arialabel') }, el('header', { className: 'adm-head' }, el('div', {}, head, status), keyed(tool('kapat', txt('atlasAdmin.createDrawer.box'), onShut), 'adm-kapat')), nav, body));
  /* Sayfanın ve savaşın tuşları çekmecenin altında kalır: kutuya yazılan harf hamle yapmaz. */
  box.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); onShut(); } }; box.onkeyup = e => e.stopPropagation();
  document.body.append(handle, box); let last = null, shown = '';
  return {
    open() { if (!box.hidden) return; last = document.activeElement; box.hidden = false; handle.setAttribute('aria-expanded', true); head.focus({ preventScroll: true }); },
    close() { if (box.hidden) return; box.hidden = true; handle.setAttribute('aria-expanded', false); if (last?.isConnected) last.focus({ preventScroll: true }); },
    isOpen: () => !box.hidden,
    hot(on) { handle.classList.toggle('hot', on); }, // açık unutulan hile düğmede yanar
    /* wide: okuma sayfası çekmeceyi genişletir */
    show(tab, state, nodes, { wide = false } = {}) {
      const top = tab === shown ? body.scrollTop : 0; shown = tab; status.textContent = state; box.classList.toggle('wide', wide);
      swap(nav, ...tabs.map(([id, ad]) => pickable(button(ad, () => onTab(id), 'seg'), id === tab, `adm-${id}`))); swap(body, ...nodes); body.scrollTop = top;
      if (!box.contains(document.activeElement) && !box.hidden) head.focus({ preventScroll: true });
    },
    /* Sayfadaki bir bölüme kaydırır; verilmezse başa döner. */
    reveal(id) { const part = id && body.querySelector(`#${id}`); if (part) { part.scrollIntoView(); part.focus({ preventScroll: true }); } else body.scrollTop = 0; },
    remove() { handle.remove(); box.remove(); }
  };
}

/* ==================== KOLLAR ==================== */
export const block = (title, note, ...children) => card(title, note && line(note), ...children);
/* list: [[metin, işlev, görünüş, kullanılamaz mı]] */
export const acts = (k, ...list) => el('div', { className: 'adm-acts' }, ...list.filter(Boolean).map(([ad, run, look = '', no = false], i) => off(keyed(button(ad, run, `btn small ${look}`), `${k}-${i}`), no)));
/* Biri seçili düğmeler. now: seçilinin kimliği */
export const picks = (k, label, list, now, run) => el('div', { className: 'adm-picks', role: 'group', 'aria-label': label }, el('small', { textContent: label }), el('div', { className: 'adm-chips' }, ...list.map(([id, ad]) => pickable(button(ad, () => run(id), 'seg'), id === now, `${k}-${id ?? 'yok'}`))));
/* Bağımsız düğmeler: basınca iş yapar, seçili kalmaz. on(kimlik) verilirse açık olanlar yanar. */
export const keys = (k, label, list, run, on = null) => el('div', { className: 'adm-picks', role: 'group', 'aria-label': label }, label && el('small', { textContent: label }), el('div', { className: 'adm-chips' }, ...list.map(([id, ad]) => { const b = button(ad, () => run(id), 'seg'); return on ? pickable(b, on(id), `${k}-${id}`) : keyed(b, `${k}-${id}`); })));
/* Kademe: eksi, değer, artı ve tavan. low, top: yolun izin verdiği aralık • last: oyunun son kademesi */
export function stepper(k, ad, n, [low, top, last], run) {
  const go = (sign, label, to, no) => off(keyed(el('button', { type: 'button', className: 'seg', 'aria-label': `${ad}: ${label}`, onclick: () => run(to) }, el('span', { textContent: sign })), `${k}${sign}`), no);
  const big = last > 20, value = big ? el('input', { type: 'number', min: 0, max: last, value: n, inputMode: 'numeric', 'aria-label': ad, onchange: e => run(+e.target.value) }) : el('b', { className: 'num', textContent: String(n) });
  return el('div', { className: 'adm-step' }, el('span', {}, ad, top < last && el('small', { textContent: top ? txt('atlasAdmin.izin', { top }) : txt('atlasAdmin.stepper.textContent') })), go('−', txt('atlasAdmin.azalt'), n - 1, n <= low), big ? keyed(value, `${k}-n`) : value, go('+', txt('atlasAdmin.stepper'), n + 1, n >= top), go(txt('atlasAdmin.stepper.2'), txt('atlasAdmin.stepper.3'), top, n >= top));
}
/* 0–100 kaydırıcısı. Sürüklerken yalnızca sayı değişir, bırakınca işlenir. */
export function slider(k, ad, [low, high], value, run) {
  const out = el('b', { className: 'num', textContent: percent(value) }), bar = keyed(el('input', { type: 'range', min: 0, max: 100, value, 'aria-label': ad, oninput() { out.textContent = percent(bar.value); }, onchange: () => run(+bar.value) }), k);
  return el('label', { className: 'adm-slide' }, el('span', { textContent: ad }), out, bar, el('small', { textContent: low }), el('small', { textContent: high }));
}
/* Yazılan değeri veren kutu. Enter da düğmeye basar. type: 'number' | 'text' */
export function entry(k, label, { type = 'text', value = '', most = null, yes }, run) {
  const box = keyed(el('input', { type, value, ...(type === 'number' ? { min: 0, max: most, inputMode: 'numeric' } : { maxLength: most, autocomplete: 'off', spellcheck: false }) }), k), send = () => run(type === 'number' ? Math.max(0, Math.min(most, Math.floor(+box.value) || 0)) : box.value);
  box.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
  return el('div', { className: 'adm-entry' }, el('label', {}, el('small', { textContent: label }), box), keyed(button(yes, send, 'btn small'), `${k}-tamam`));
}
export const purse = (k, ad, n, list) => el('div', { className: 'adm-purse' }, el('span', {}, ad, ' ', el('b', { className: 'num', textContent: text(n) })), acts(k, ...list));
/* Açılıp kapanan küme; açıkken body() çizilir. */
export function fold(k, title, open, onToggle, body) { const d = el('details', { className: 'adm-fold', open }, keyed(el('summary', { textContent: title }), k), ...(open ? body() : [])); d.ontoggle = () => { if (d.open !== open) onToggle(d.open); }; return d; }
export const rows = list => el('ul', { className: 'adm-rows' }, ...list.map(([ad, state, good]) => el('li', { className: good ? 'good' : '' }, el('span', { textContent: ad }), el('b', { textContent: state }))));

/* ==================== HİKÂYE VE SAHNE ==================== */
/* Kanon özeti. chapters: atlas-admin.js'in verdiği KANON; metindeki dizi alıntı, nesne madde listesidir */
const told = x => (typeof x === 'string' ? el('p', { textContent: x }) : Array.isArray(x) ? el('blockquote', {}, el('b', { textContent: x[0] }), el('p', { textContent: `“${x[1]}”` })) : el('dl', {}, ...Object.entries(x).map(([ad, t]) => el('div', {}, el('dt', { textContent: ad }), el('dd', { textContent: t })))));
export const tale = chapters => el('article', { className: 'adm-tale' }, ...chapters.map(c => el('section', { id: `kanon-${c.id}`, tabIndex: -1 }, el('header', {}, el('small', { textContent: c.alt }), el('h2', { textContent: c.ad })), ...c.parca.flatMap(p => [el('h3', { textContent: p.ad }), ...p.metin.map(told)]))));
/* Canlı sahne: tuval ve altında neyin göründüğü. Tuval çekmecenin başında durur, düğmeler altından kayar. */
export function createStage(label) { const canvas = el('canvas', { role: 'img', 'aria-label': label }), caption = line('', 'note'); return { canvas, node: el('div', { className: 'adm-stage' }, canvas, caption), tell(t) { caption.textContent = t; } }; }

/* ==================== KAYIT METNİ ==================== */
/* Dışa ve içe aktarmanın ortak kutusu. onFile(metin): dosyadan okundu */
export function codeBox(value, onFile) {
  const box = keyed(el('textarea', { value, rows: 6, spellcheck: false, autocapitalize: 'off', 'aria-label': txt('atlasAdmin.codeBox.box.arialabel'), placeholder: txt('atlasAdmin.codeBox.box.placeholder') }), 'adm-json');
  const file = keyed(el('input', { type: 'file', accept: '.json,application/json,text/plain', 'aria-label': txt('atlasAdmin.codeBox.file.arialabel'), async onchange() { const [f] = file.files; if (f) onFile(f.size < 1e6 ? await f.text() : ''); file.value = ''; } }), 'adm-dosya');
  return { node: el('div', { className: 'adm-code' }, box, el('label', {}, el('small', { textContent: txt('atlasAdmin.codeBox.node.textContent') }), file)), text: () => box.value, put(t) { box.value = t; box.focus({ preventScroll: true }); box.select(); } };
}
/* Pano kapalıysa false: kutudaki metin seçili kalır, elle kopyalanır. */
export async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } }
export function saveFile(name, t) { const url = URL.createObjectURL(new Blob([t], { type: 'application/json' })), a = el('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); }
/* Hangi ekran açık olursa olsun bandı en üstte gösteren katman */
export function createAir(node) { const air = el('div', { className: 'adm-air' }, node); document.body.append(air); return { remove() { air.remove(); } }; }
