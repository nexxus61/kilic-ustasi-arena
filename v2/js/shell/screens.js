/* ============================================================================
 * screens.js — Kapının ekranları: açılış, kilit ve temizlik sonucu. Yalnızca DOM kurar; ne yapılacağını main.js'in
 * verdiği işlevler belirler.
 * ==========================================================================*/
import { app, button, el, line } from './ui.js';

const back = () => el('a', { href: '../', className: 'btn primary', textContent: 'v1.3.4\'e Dön' });
const LOGIN = 'Önce v1.3.4\'ü açıp admin hesabıyla giriş yap.';
const LOCKED = {
  oturum_yok: ['Oturum bulunamadı', LOGIN],
  misafir: ['Misafir hesabıyla girilemez', LOGIN],
  sure_doldu: ['Oturumun süresi dolmuş', `${LOGIN} Hesabın zaten açıksa v1.3.4 oturumu açılışta kendisi yeniler; Admin Paneli'nden yeniden girmen yeter.`],
  yetkisiz: ['Bu alan kilitli', 'v2 yalnızca admin testine açık. Bu hesabın admin yetkisi yok.'],
  cevrimdisi: ['İnternet bağlantısı yok', 'Admin yetkisi her girişte sunucudan doğrulanır. Bağlantı gelince tekrar dene.'],
  ulasilamadi: ['Sunucuya ulaşılamadı', 'Admin yetkisi doğrulanamadı. Biraz sonra tekrar dene.'],
  kayit_bozuk: ['Kaydın açılamadı', 'Bu cihazdaki kopyaların hiçbiri okunamadı. Hiçbiri silinmedi: ham hâlleri ayrıca saklandı. Sayfayı yenileyip yeniden deneyebilirsin.'],
  acilamadi: ['v2 açılamadı', 'Beklenmeyen bir hata oluştu. Tekrar dene; düzelmezse v2\'yi bu cihazdan kaldırıp yeniden gir.']
};
export const logo = () => el('h1', { className: 'logo', textContent: 'Kılıç Ustası ' }, el('span', { textContent: 'Arena' }));
const gate = (...children) => app.replaceChildren(el('section', { className: 'gate' }, logo(), ...children));

/* Açılış adımları sürelidir; yine de uzarsa oyuncu bu ekranda çaresiz kalmasın. */
const SLOW_MS = 6000;
export function showChecking(text, onRetry) {
  const slow = el('div', { className: 'slow', hidden: true }, line('Beklenenden uzun sürdü.'), button('Tekrar Dene', onRetry), back());
  gate(line(text, 'note wait'), slow);
  setTimeout(() => { slow.hidden = false; }, SLOW_MS);
}
/* onRemove: cihazda v2 dosyası varsa kaldırma işlevi, yoksa null. */
export function showLocked(reason, { onRetry, onRemove }) {
  const [title, text] = LOCKED[reason] || LOCKED.ulasilamadi;
  gate(el('h2', { textContent: title }), line(text), back(), button('Tekrar Dene', onRetry), onRemove && removeSection(onRemove));
}
/* Nadir kullanılır: kapıda da ayarlarda da en altta ve küçük durur. */
export const removeSection = onRemove => el('div', { className: 'remove' },
  button('v2\'yi Bu Cihazdan Kaldır', onRemove, 'btn small quiet'), line('v2\'nin bu cihazdaki bütün dosyaları silinir. İstersen sonra yeniden girebilirsin.'));
const LEFTOVER = { sw: 'v2\'nin çevrimdışı çalışma dosyası', onbellek: 'v2 sayfa dosyaları', yerel: 'v2 ilerlemesi ve ayarları', veritabani: 'v2 yedeği ve günlüğü' };
export function showRemoved(report, onRestart) {
  const clean = Object.values(report).every(Boolean);
  gate(
    el('h2', { textContent: clean ? 'v2 bu cihazdan kaldırıldı' : 'v2\'nin bir kısmı silinemedi' }),
    line(clean ? 'v1.3.4\'teki ilerlemen ve hesabın aynen duruyor.' : 'v2 başka bir sekmede açıksa onu kapat, v2\'yi yeniden açıp tekrar kaldır. Silinemeyenler:'),
    clean ? null : el('ul', { className: 'leftover' }, ...Object.keys(LEFTOVER).filter(key => !report[key]).map(key => el('li', { textContent: LEFTOVER[key] }))),
    back(), button('v2\'yi Yeniden Aç', onRestart)
  );
}
