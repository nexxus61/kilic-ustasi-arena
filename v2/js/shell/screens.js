/* ============================================================================
 * screens.js — Kapının ekranları: açılış, kilit ve temizlik sonucu. Yalnızca DOM kurar; ne yapılacağını main.js'in
 * verdiği işlevler belirler.
 * ==========================================================================*/
import { app, button, el, line } from './ui.js';
import { txt } from '../core/i18n.js';

const back = () => el('a', { href: '../', className: 'btn primary', textContent: txt('screens.back.textContent') });
const LOGIN = () => txt('screens.LOGIN');
const LOCKED = {
  get oturum_yok() { return [txt('screens.oturum_yok.0'), LOGIN()]; },
  get misafir() { return [txt('screens.misafir.0'), LOGIN()]; },
  get sure_doldu() { return [txt('screens.sure_doldu.0'), txt('screens.sure_doldu.1', { LOGIN: LOGIN() })]; },
  get yetkisiz() { return [txt('screens.yetkisiz.0'), txt('screens.yetkisiz.1')]; },
  get cevrimdisi() { return [txt('screens.cevrimdisi.0'), txt('screens.cevrimdisi.1')]; },
  get ulasilamadi() { return [txt('screens.ulasilamadi.0'), txt('screens.ulasilamadi.1')]; },
  get kayit_bozuk() { return [txt('screens.kayit_bozuk.0'), txt('screens.kayit_bozuk.1')]; },
  get acilamadi() { return [txt('screens.acilamadi.0'), txt('screens.acilamadi.1')]; }
};
export const logo = () => el('h1', { className: 'logo', textContent: txt('screens.logo.textContent') }, el('span', { textContent: txt('screens.logo.textContent.2') }));
const gate = (...children) => app.replaceChildren(el('section', { className: 'gate' }, logo(), ...children));

/* Açılış adımları sürelidir; yine de uzarsa oyuncu bu ekranda çaresiz kalmasın. */
const SLOW_MS = 6000;
export function showChecking(text, onRetry) {
  const slow = el('div', { className: 'slow', hidden: true }, line(txt('screens.showChecking.slow')), button(txt('screens.showChecking.slow.2'), onRetry), back());
  gate(line(text, 'note wait'), slow);
  setTimeout(() => { slow.hidden = false; }, SLOW_MS);
}
/* onRemove: cihazda v2 dosyası varsa kaldırma işlevi, yoksa null. */
export function showLocked(reason, { onRetry, onRemove }) {
  const [title, text] = LOCKED[reason] || LOCKED.ulasilamadi;
  gate(el('h2', { textContent: title }), line(text), back(), button(txt('screens.showLocked'), onRetry), onRemove && removeSection(onRemove));
}
/* Nadir kullanılır: kapıda da ayarlarda da en altta ve küçük durur. */
export const removeSection = onRemove => el('div', { className: 'remove' },
  button(txt('screens.removeSection'), onRemove, 'btn small quiet'), line(txt('screens.removeSection.2')));
const LEFTOVER = { get sw() { return txt('screens.sw'); }, get onbellek() { return txt('screens.onbellek'); }, get yerel() { return txt('screens.yerel'); }, get veritabani() { return txt('screens.veritabani'); } };
export function showRemoved(report, onRestart) {
  const clean = Object.values(report).every(Boolean);
  gate(
    el('h2', { textContent: clean ? txt('screens.showRemoved.textContent') : txt('screens.showRemoved.textContent.2') }),
    line(clean ? txt('screens.showRemoved') : txt('screens.showRemoved.2')),
    clean ? null : el('ul', { className: 'leftover' }, ...Object.keys(LEFTOVER).filter(key => !report[key]).map(key => el('li', { textContent: LEFTOVER[key] }))),
    back(), button(txt('screens.showRemoved.3'), onRestart)
  );
}
