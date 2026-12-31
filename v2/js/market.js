/* ============================================================================
 * market.js — Mağaza sayfası ve ana menüdeki Online düğmesi. İkisi de şimdilik etkin değildir: satın alma ve Online yalnızca bilgi verir.
 * Canlı Önizle çalışır: seçilen görünüş kahramanın üstünde, sığınakta veya savaşın içinde gösterilir. Ödeme, ağ ve kayıt yazımı yoktur; prova bellektedir (fitting.js).
 * ==========================================================================*/
import { CLOSED, FRAMES, ONLINE_AT, SHOP, SOON, onlineOpen } from './core/goods.js';
import { COSTUMES } from './core/costumes.js';
import { gearOf } from './core/gear.js';
import { bladeOf } from './core/story.js';
import { styleOf, titleOf } from './core/showcase.js';
import { showStore } from './shell/store-screen.js';
import { tell, toast } from './shell/ui.js';
import { kitLook, roomLook, wear } from './fitting.js';
import { runStyle } from './practice.js';
import { runTab } from './refuge.js';

/* Paketin içindeki seçenekler: son vuruşun üç ışığı, dizilimin üç yuvası */
const FINALES = [['Altın Halka', { parilti: 'kintsugi' }], ['Kırağı Patlaması', { parilti: 'kiragiPatlama' }], ['Kül Çiçeği', { parilti: 'kulCicegi' }]];
const SLOTS = [['Yuva 1', 'kizil', 'gumus'], ['Yuva 2', 'gece', 'firtina'], ['Yuva 3', 'sur', 'gunes']];
const INFO = 'Bu özellik henüz etkin değil. Açıldığında buradan alabileceksin; şimdi senden hiçbir ödeme alınmaz.';

export function createMarket({ visit, onBack, getSave = null, quality = null }) {
  function open() {
    let shelf = SHOP[0].id, seen = null, option = 0; const screen = showStore({ onBack }), live = getSave && quality;
    const slot = () => { const [, tarz, iz] = SLOTS[option]; return { tarz, iz }; }, dress = () => (!seen ? {} : seen.dene.yuva ? slot() : seen.dene.vurus ? { ...FINALES[option][1], vurus: 'hep' } : seen.dene);
    /* Silah ve zırh kahramanın üstünde, tema sığınağın kendisinde görünür. */
    const place = () => ({ yer: seen?.dene.tema ? 'ev' : 'kostum', ...roomLook(dress()), ...(seen?.dene.yuva && { tarz: slot().tarz, giysi: '' }) });
    const fighting = () => ({ id: seen?.dene.vurus ? 'vurus' : 'iz', tag: `${seen?.id}${option}`, kit() { const s = getSave(), kit = kitLook({ ...gearOf(s), kilic: bladeOf(s), style: styleOf(s) }, dress()); return seen?.dene.yuva ? { ...kit, look: { ...kit.look, costume: slot().tarz } } : kit; } });
    const choices = () => (!seen ? [] : seen.dene.vurus ? FINALES : seen.dene.yuva ? SLOTS : []).map(([ad], i) => ({ ad, on: i === option, run() { option = i; if (seen.dene.vurus) wear({ ...FINALES[i][1], vurus: true }); tab?.renew(); tab?.act('savur'); show(); } }));
    const tab = live ? runTab(screen.canvas, quality, { getSave, more: place, flip: screen.flip, demo: () => runStyle(screen.canvas, quality, fighting) }) : null; visit(show, tab?.stop); show();
    /* İz ve vuruş savaşta, gerisi sahnede açılır. */
    function preview(x) {
      seen = x; option = 0; wear(x.dene.vurus ? { ...FINALES[0][1], vurus: true } : x.dene.yuva ? null : x.dene); show();
      const { dene } = x; tab?.demo(!dene.tema && !!(dene.iz || dene.vurus)); tab?.renew(); tab?.act('savur'); screen.reveal();
    }
    function show() {
      const s = getSave?.(), now = SHOP.find(x => x.id === shelf), frame = seen?.dene.cerceve || '';
      screen.show({
        badge: CLOSED, note: 'Buradaki hiçbir şey güç, hasar veya altın satmaz.', soon: SOON, title: now.ad, about: now.ne,
        watch: { ad: seen ? seen.ad : 'Canlı Önizleme', ne: !seen ? 'Bir ürünün Canlı Önizle düğmesine dokun, üstünde gör.' : seen.dene.yuva ? `${COSTUMES[slot().tarz].ad} ile bir örnek. Kostüm, rün, tılsım ve ulti birlikte saklanır.` : frame ? `${FRAMES[frame].ad} çerçevesi${seen.dene.unvan ? ` ve “${seen.dene.unvan}” unvanı` : ''}. Yalnızca bakıyorsun, kaydın değişmez.` : 'Yalnızca bakıyorsun, kaydın değişmez.', frame, unvan: frame && s ? seen.dene.unvan || titleOf(s) : '', choices: choices() },
        tabs: SHOP.map(x => ({ id: x.id, ad: x.ad, on: x.id === shelf, run() { shelf = x.id; show(); } })),
        items: now.liste.map(x => ({ ...x, on: seen === x, run: () => tell(x.ad, INFO, { ico: x.ico, badge: SOON }), look: x.dene ? () => preview(x) : null }))
      });
    }
  }
  /* Ana menüdeki Online düğmesi; ilerleme değişince menüyle birlikte yeniden okunur. */
  function online(save) {
    return onlineOpen(save)
      ? { shut: false, text: 'Online', note: SOON, run: () => tell('Online', 'Sıralama ve çevrimiçi arena yakında burada açılacak. 100. bölümü geçtin, yerin hazır.', { ico: 'cevrim', badge: SOON }) }
      : { shut: true, text: 'Online', note: `${ONLINE_AT}. Bölümü Geçince Açılır`, run: () => toast(`Online, ${ONLINE_AT}. bölümü geçince açılır. Geçtiğin: ${save.enBolum} / ${ONLINE_AT}.`) };
  }
  return { open, online, door: () => ({ text: 'Mağaza', note: SOON, run: open }) };
}
