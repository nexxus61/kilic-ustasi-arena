/* ============================================================================
 * back.js — Telefonun geri tuşu ve kaydırma hareketi: savaşta duraklatır, alt sayfada menüye döndürür. Menüdeyken sayfadan çıkar.
 * Menüden çıkınca geçmişe tek bir ara kayıt konur; geri tuşu onu tüketir. Menüye düğmeyle dönülürse kayıt geri alınır.
 * ==========================================================================*/
const MARK = 'kua2_geri';

/* onBack(): geri istendi. Dönen: hâlâ menünün dışında mıyız */
export function createBack(onBack, win = window) {
  const alone = (() => { try { return win.parent === win; } catch { return false; } })(); // çerçeve içindeyken geçmiş başkasınındır
  let deep = false, leaving = false;
  const marked = () => win.history.state?.[MARK] === true;
  function sync() {
    if (!alone || leaving) return;
    try {
      if (deep && !marked()) win.history.pushState({ [MARK]: true }, '');
      else if (!deep && marked()) { leaving = true; win.history.back(); }
    } catch { /* tarayıcı çok sık geçmiş yazımını reddeder; geri tuşu o zaman sayfadan çıkar */ }
  }
  if (alone) win.addEventListener('popstate', () => {
    if (leaving) leaving = false; else if (deep) deep = !!onBack();
    sync();
  });
  return { set(next) { deep = next; sync(); } };
}
