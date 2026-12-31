/* ============================================================================
 * market.js — Mağaza sayfası ve ana menüdeki Online düğmesi. İkisi de şimdilik etkin değildir: dokununca yalnızca bilgi verir.
 * Ödeme, ağ ve kayıt yazımı yoktur. Rafın içeriği ve kilit kuralı core/goods.js'tedir.
 * ==========================================================================*/
import { CLOSED, GOODS, ONLINE_AT, SOON, onlineOpen } from './core/goods.js';
import { showStore } from './shell/store-screen.js';
import { tell, toast } from './shell/ui.js';

export function createMarket({ visit, onBack }) {
  function open() {
    const screen = showStore({ onBack }); visit(show); show();
    function show() { screen.show({ badge: CLOSED, note: 'Buradaki hiçbir şey güç, hasar veya altın satmaz.', soon: SOON, items: GOODS.map(x => ({ ...x, run: () => tell(x.ad, 'Bu özellik henüz etkin değil. Açıldığında buradan alabileceksin; şimdi senden hiçbir ödeme alınmaz.', { ico: x.ico, badge: SOON }) })) }); }
  }
  /* Ana menüdeki Online düğmesi; ilerleme değişince menüyle birlikte yeniden okunur. */
  function online(save) {
    return onlineOpen(save)
      ? { shut: false, text: 'Online', note: SOON, run: () => tell('Online', 'Sıralama ve çevrimiçi arena yakında burada açılacak. 100. bölümü geçtin, yerin hazır.', { ico: 'cevrim', badge: SOON }) }
      : { shut: true, text: 'Online', note: `${ONLINE_AT}. Bölümü Geçince Açılır`, run: () => toast(`Online, ${ONLINE_AT}. bölümü geçince açılır. Geçtiğin: ${save.enBolum} / ${ONLINE_AT}.`) };
  }
  return { open, online, door: () => ({ text: 'Mağaza', note: SOON, run: open }) };
}
