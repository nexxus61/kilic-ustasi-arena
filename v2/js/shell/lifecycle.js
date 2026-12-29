/* ============================================================================
 * lifecycle.js — Mobil sağlamlık: sayfanın arka plana gitmesi, dönmesi ve sesin ilk dokunuşta açılması.
 * iOS sayfayı habersiz kapatır, ses bağlamını keser ve bazen ne blur ne keyup gönderir; hepsinin tek karşılığı burasıdır.
 * ==========================================================================*/
/* onHide: arka plana gidiyor veya kapanıyor (kayıt yedeği, sessizlik, tuşları bırakma) • onShow: geri geldi
 * onTouch: kullanıcı dokunuşu; iOS sesi yalnızca bunun içinden açar */
export function bindLifecycle({ onHide, onShow, onTouch }) {
  document.addEventListener('visibilitychange', () => (document.hidden ? onHide() : onShow()));
  window.addEventListener('pagehide', onHide);
  /* Geri tuşuyla bellekten dönen sayfa yeniden yüklenmez, visibilitychange de gelmeyebilir. */
  window.addEventListener('pageshow', e => { if (e.persisted) onShow(); });
  for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, onTouch, { capture: true, passive: true });
}
