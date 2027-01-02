/* ============================================================================
 * market.js — Mağaza sayfası ve ana menüdeki Online düğmesi. Satın alma ve Online şimdilik etkin değildir, yalnızca bilgi verir; günlük reklam zincirleri açıktır (ads-room.js verir).
 * Canlı Önizle çalışır: seçilen görünüş kahramanın üstünde, sığınakta veya savaşın içinde gösterilir. Ödeme ve ağ yoktur, sayfanın kendisi kayda yazmaz; prova bellektedir (fitting.js).
 * ==========================================================================*/
import { CLOSED, FRAMES, ONLINE_AT, SHOP, SOON, onlineOpen } from './core/goods.js';
import { COSTUMES } from './core/costumes.js';
import { adLeft } from './core/ads.js';
import { gearOf } from './core/gear.js';
import { bladeOf } from './core/story.js';
import { PREMIUM, SHELVES, perkWords, styleOf, titleOf } from './core/showcase.js';
import { showStore } from './shell/store-screen.js';
import { tell, toast } from './shell/ui.js';
import { kitLook, roomLook, wear } from './fitting.js';
import { runStyle } from './practice.js';
import { runTab } from './refuge.js';
import { live, txt } from './core/i18n.js';

/* Paketin içindeki seçenekler: son vuruşun üç ışığı, dizilimin üç yuvası */
const FINALES = live(() => [[txt('market.0.0'), { parilti: 'kintsugi' }], [txt('market.1.0'), { parilti: 'kiragiPatlama' }], [txt('market.2.0'), { parilti: 'kulCicegi' }]]);
const SLOTS = live(() => [[txt('market.0.0.2'), 'kizil', 'gumus'], [txt('market.1.0.2'), 'gece', 'firtina'], [txt('market.2.0.2'), 'sur', 'gunes']]);
const INFO = () => txt('market.INFO'), CHAINS = Object.freeze(['altinZinciri', 'kirikZinciri']);

/* Ürünün Vitrin parçaları ve hepsinin bonusu */
const piecesOf = dene => Object.keys(SHELVES).filter(k => dene?.[k] && SHELVES[k].liste[dene[k]]?.nadir === PREMIUM).map(k => SHELVES[k].liste[dene[k]]);
const perksIn = dene => perkWords(piecesOf(dene).reduce((all, { bonus }) => { for (const k in bonus) all[k] = (all[k] || 0) + bonus[k]; return all; }, {}));

export function createMarket({ visit, onBack, getSave = null, quality = null, ads = null, piece = null }) {
  function open() {
    let shelf = SHOP[0].id, seen = null, option = 0; const screen = showStore({ onBack }), live = getSave && quality;
    const slot = () => { const [, tarz, iz] = SLOTS[option]; return { tarz, iz }; }, dress = () => (!seen ? {} : seen.dene.yuva ? slot() : seen.dene.vurus ? { ...FINALES[option][1], vurus: 'hep' } : seen.dene);
    /* Silah ve zırh kahramanın üstünde, tema sığınağın kendisinde görünür. */
    const place = () => ({ yer: seen?.dene.tema ? 'ev' : 'kostum', ...roomLook(dress()), ...(seen?.dene.yuva && { tarz: slot().tarz, giysi: '' }) });
    /* Vitrin parçasının kendi resmi; ötekiler simgeyle durur */
  const arts = {}, art = dene => { const k = ['iz', 'parilti', 'amblem'].find(k => SHELVES[k].liste[dene?.[k]]?.nadir === PREMIUM); return k && piece && Object.keys(dene).length === 1 ? arts[k + dene[k]] ||= piece(k, dene[k], 54) : null; };
  const fighting = () => ({ id: seen?.dene.vurus ? 'vurus' : ['iz', 'parilti', 'amblem', 'unvan'].find(k => seen?.dene[k]) || 'iz', tag: `${seen?.id}${option}`, kit() { const s = getSave(), kit = kitLook({ ...gearOf(s), kilic: bladeOf(s), style: styleOf(s) }, dress()); return seen?.dene.yuva ? { ...kit, look: { ...kit.look, costume: slot().tarz } } : kit; } });
    const choices = () => (!seen ? [] : seen.dene.vurus ? FINALES : seen.dene.yuva ? SLOTS : []).map(([ad], i) => ({ ad, on: i === option, run() { option = i; if (seen.dene.vurus) wear({ ...FINALES[i][1], vurus: true }); tab?.renew(); tab?.act('savur'); show(); } }));
    const tab = live ? runTab(screen.canvas, quality, { getSave, more: place, flip: screen.flip, demo: () => runStyle(screen.canvas, quality, fighting) }) : null; visit(show, tab?.stop); show();
    /* Vitrin'in parçası ve vuruş savaşta, gerisi sahnede açılır. */
    function preview(x) {
      seen = x; option = 0; wear(x.dene.vurus ? { ...FINALES[0][1], vurus: true } : x.dene.yuva ? null : x.dene); show();
      const { dene } = x; tab?.demo(!dene.tema && !!(dene.iz || dene.parilti || dene.amblem || dene.unvan || dene.vurus)); tab?.renew(); tab?.act('savur'); screen.reveal();
    }
    function show() {
      const s = getSave?.(), now = SHOP.find(x => x.id === shelf), frame = seen?.dene.cerceve || '';
      screen.show({
        purse: s && { altin: s.altin, kirik: s.kirik }, chains: ads && shelf === SHOP[0].id ? CHAINS.map(id => ads.chain(id, show)) : [], badge: CLOSED(), note: txt('market.open.show.note'), soon: SOON(), title: now.ad, about: now.ne,
        watch: { idle: !seen, ad: seen ? seen.ad : txt('market.show.watch.ad'), ne: !seen ? txt('market.show.watch.ne') : seen.dene.yuva ? txt('market.show.watch.ne.2', { a: COSTUMES[slot().tarz].ad }) : frame ? txt('market.show.watch.ne.3', { a: FRAMES[frame].ad, b: seen.dene.unvan ? txt('market.show.watch.ne.4', { a: SHELVES.unvan.liste[seen.dene.unvan].ad }) : '' }) : txt('market.show.watch.ne.5'), frame, unvan: frame && s ? seen.dene.unvan ? SHELVES.unvan.liste[seen.dene.unvan].ad : titleOf(s) : '', choices: choices() },
        tabs: SHOP.map(x => ({ id: x.id, ad: x.ad, on: x.id === shelf, run() { shelf = x.id; show(); } })),
        items: now.liste.map(x => ({ id: x.id, ico: x.ico, face: art(x.dene), ad: x.ad, alt: x.alt, ne: x.ne, icinde: x.icinde, one: x.one, premium: piecesOf(x.dene).length > 0, bonus: perksIn(x.dene).join(' • '), on: seen === x, run: () => tell(x.ad, INFO(), { ico: x.ico, badge: SOON() }), look: x.dene ? () => preview(x) : null }))
      });
    }
  }
  /* Ana menüdeki Online düğmesi; ilerleme değişince menüyle birlikte yeniden okunur. */
  function online(save) {
    return onlineOpen(save)
      ? { shut: false, text: txt('market.createMarket.online.text'), note: SOON(), run: () => tell(txt('market.createMarket.online.run'), txt('market.createMarket.online.run.2'), { ico: 'cevrim', badge: SOON() }) }
      : { shut: true, text: txt('market.createMarket.online.text.2'), note: txt('market.createMarket.online.note', { ONLINE_AT }), run: () => toast(txt('market.createMarket.online.run.3', { ONLINE_AT, b: save.enBolum, ONLINE_AT2: ONLINE_AT })) };
  }
  /* Bugünün zinciri duruyorsa düğme onu söyler; bitince geriye yalnızca satış kalır, o da yakındadır. */
  const waiting = () => !!getSave && CHAINS.some(id => adLeft(getSave(), id) > 0);
  return { open, online, door: () => ({ text: txt('market.createMarket.door.text'), note: waiting() ? txt('market.createMarket.door.note') : SOON(), run: open }) };
}
