/* ============================================================================
 * purse.js — Kesedeki + düğmesinin ardı: paranın nereden kazanıldığını listeler, seçilen yerin ekranını açar ve orada basılacak düğmeyi gösterir.
 * Kaynakları core/sources.js sayar; ekranları lobby.js verir. Kayda yazmaz.
 * ==========================================================================*/
import { ADS } from './core/ads.js';
import { SOON } from './core/goods.js';
import { formatBig } from './core/big.js';
import { sourcesOf } from './core/sources.js';
import { dailyName } from './core/daily.js';
import { beckon, routes } from './shell/ui.js';
import { locale, txt } from './core/i18n.js';

/* ekran: lobby.js'in verdiği kapı • dugme: oraya varınca parlayan düğmenin data-k'si */
const WAYS = Object.freeze({
  perde: { ico: 'yol', ekran: 'yol', dugme: 'gir', ad: () => txt('lobby.doors.0.ad') }, gorev: { ico: 'gorev', ekran: 'gorev', dugme: 'topla', ad: dailyName }, ocak: { ico: 'ors', ekran: 'gorev', dugme: 'odul-ocak', ad: () => ADS.ocak.ad },
  altinZinciri: { ico: 'magaza', ekran: 'magaza', dugme: 'zincir-altin', ad: () => txt('purse.altinZinciri.ad') }, ayna: { ico: 'ayna', ekran: 'ayna', dugme: 'savas', ad: () => txt('lobby.doors.6.ad') }, kivilcim: { ico: 'ors', ekran: 'ocak', dugme: 'odul-kivilcim', ad: () => ADS.kivilcim.ad },
  kirikZinciri: { ico: 'magaza', ekran: 'magaza', dugme: 'zincir-kirik', ad: () => txt('purse.kirikZinciri.ad') }, catlakBoss: { ico: 'yol', ekran: 'yol', dugme: 'gir', ad: () => txt('lobby.doors.0.ad') }, puanBoss: { ico: 'yol', ekran: 'yol', dugme: 'gir', ad: () => txt('lobby.doors.0.ad') },
  dalga: { ico: 'sonsuz', ekran: 'cember', dugme: 'savas', ad: () => txt('lobby.8.0.ad') }, esik: { ico: 'sonsuz', ekran: 'cember', dugme: 'savas', ad: () => txt('lobby.8.0.ad') }
});
const num = n => (n < 1e6 ? n.toLocaleString(locale()) : formatBig(n));

/* turn(): günlük hakları bugüne çevirir • go: { yol, gorev, magaza, ayna, ocak, cember } ekranları açan işlevler */
export function createPurse({ getSave, turn = () => {}, go }) {
  /* Satırın tek cümlesi: biten ve açılmayan kaynak da yazılır, nedeni yanındadır. */
  function says(x) {
    const v = { a: num(x.yer || 0), b: num(x.kac || 0), c: x.hak, n: x.kac };
    if (x.bitti) return x.id.endsWith('Boss') ? txt('purse.hepsi') : txt('purse.yarin');
    if (x.hazir) return txt('purse.hazir', { a: txt(`purse.${x.id}.ne`, v) });
    return x.yeni ? `${txt(`purse.${x.id}.ne`, v)} • ${txt('purse.yeni', { a: x.yeni })}` : txt(`purse.${x.id}.ne`, v);
  }
  const rows = para => sourcesOf(getSave(), para).map(x => ({ k: x.id, ico: WAYS[x.id].ico, ad: WAYS[x.id].ad(getSave()), ne: says(x), tag: x.yakinda ? SOON() : x.bitti ? txt('purse.tamam') : '', dim: !!(x.bitti || x.yakinda) }));
  /* Bulunduğun sayfa seçilse de yeniden açılır: başa döner ve basılacak düğme parlar. */
  async function open(para) { turn(); const id = await routes(txt(`purse.baslik.${para}`), rows(para)), way = WAYS[id]; if (!way) return; go[way.ekran](); beckon(way.dugme); }
  return { open, rows };
}
