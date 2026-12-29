/* ============================================================================
 * lifecycle.js — Mobil sağlamlık: sayfanın arka plana gitmesi, dönmesi ve sesin ilk dokunuşta açılması.
 * iOS sayfayı habersiz kapatır, ses bağlamını keser ve bazen ne blur ne keyup gönderir; hepsinin tek karşılığı burasıdır.
 * ==========================================================================*/
/* onHide: uygulama arka plana gitti (kayıt yedeği, sessizlik, tuşları bırakma) • onShow: geri geldi
 * onLeave: sayfadan çıkılıyor; donup saklanabilir, arkasında açık iş bırakmamalı • onTouch: iOS sesi yalnızca bunun içinden açar */
export function bindLifecycle({ onHide, onShow, onLeave, onTouch }) {
  let left = false;
  document.addEventListener('visibilitychange', () => {
    if (left) { if (!document.hidden) window.location.reload(); return; } // çıkılmış sayfa geri geldi: her şeyi baştan kurmak en sağlamı
    if (document.hidden) onHide(); else onShow();
  });
  window.addEventListener('pagehide', () => { left = true; onLeave(); });
  for (const type of ['touchend', 'click', 'keydown']) document.addEventListener(type, onTouch, { capture: true, passive: true });
}
