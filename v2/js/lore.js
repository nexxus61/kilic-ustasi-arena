/* ============================================================================
 * lore.js — Oyunun öğreten metinleri: rakiplerin saldırısı ve cevabı, hamleler, tuşlar ve ipuçları. Aynı metin tanıtım kartında,
 * Nasıl Oynanır'da ve savaşın içinde okunur; ikinci kez yazılmaz.
 * ==========================================================================*/
import { EPOCHS, THRONE } from './core/story.js';
import { live, txt } from './core/i18n.js';

export const FOES = Object.freeze({
  get hamleci() { return txt('lore.hamleci'); },
  get okcu() { return txt('lore.okcu'); },
  get kalkanli() { return txt('lore.kalkanli'); },
  get mizrakci() { return txt('lore.mizrakci'); },
  get davulcu() { return txt('lore.davulcu'); },
  get akinci() { return txt('lore.akinci'); },
  get kancaci() { return txt('lore.kancaci'); },
  get havanci() { return txt('lore.havanci'); },
  get hamleci_y() { return txt('lore.hamleci_y'); },
  get okcu_y() { return txt('lore.okcu_y'); },
  get mizrakci_y() { return txt('lore.mizrakci_y'); },
  get kalkanli_y() { return txt('lore.kalkanli_y'); },
  get akinci_y() { return txt('lore.akinci_y'); },
  get davulcu_y() { return txt('lore.davulcu_y'); },
  get kancaci_y() { return txt('lore.kancaci_y'); },
  get havanci_y() { return txt('lore.havanci_y'); },
  get bekci() { return txt('lore.bekci'); },
  get ayna() { return txt('lore.ayna'); },
  get diken() { return txt('lore.diken'); },
  get buz() { return txt('lore.buz'); },
  get yildirim() { return txt('lore.yildirim'); },
  get ates() { return txt('lore.ates'); }
});
/* Tuzaklar da aynı kartla tanıtılır. Savaşın içinde ve yenilgide: tek nefeste okunacak kadar kısa. */
export const TIPS = Object.freeze({
  get hamleci() { return txt('lore.hamleci.2'); },
  get okcu() { return txt('lore.okcu.2'); },
  get kalkanli() { return txt('lore.kalkanli.2'); },
  get mizrakci() { return txt('lore.mizrakci.2'); },
  get davulcu() { return txt('lore.davulcu.2'); },
  get akinci() { return txt('lore.akinci.2'); },
  get kancaci() { return txt('lore.kancaci.2'); },
  get havanci() { return txt('lore.havanci.2'); },
  get hamleci_y() { return txt('lore.hamleci_y.2'); },
  get okcu_y() { return txt('lore.okcu_y.2'); },
  get mizrakci_y() { return txt('lore.mizrakci_y.2'); },
  get kalkanli_y() { return txt('lore.kalkanli_y.2'); },
  get akinci_y() { return txt('lore.akinci_y.2'); },
  get davulcu_y() { return txt('lore.davulcu_y.2'); },
  get kancaci_y() { return txt('lore.kancaci_y.2'); },
  get havanci_y() { return txt('lore.havanci_y.2'); },
  get bekci() { return txt('lore.bekci.2'); },
  get ayna() { return txt('lore.ayna.2'); },
  get diken() { return txt('lore.diken.2'); },
  get buz() { return txt('lore.buz.2'); },
  get yildirim() { return txt('lore.yildirim.2'); },
  get ates() { return txt('lore.ates.2'); }
});
/* Boss ilk üç perdede yeni bir hamle öğrenir; sonrakilerin ipucu imza hamlesini anlatır. */
export const BOSS_TIPS = Object.freeze({ get 1() { return txt('lore.1'); }, get 2() { return txt('lore.2'); }, get 3() { return txt('lore.3'); } });
const SIGNS = Object.freeze({
  get savur() { return txt('lore.savur'); },
  get pence() { return txt('lore.pence'); },
  get cark() { return txt('lore.cark'); },
  get halka() { return txt('lore.halka'); },
  get atla() { return txt('lore.atla'); },
  get ucurum() { return txt('lore.ucurum'); },
  get yarik() { return txt('lore.yarik'); },
  get yelpaze() { return txt('lore.yelpaze'); },
  get zincir() { return txt('lore.zincir'); },
  get hamle() { return txt('lore.hamle'); },
  get yaylim() { return txt('lore.yaylim'); }
});
export const BOSS_LATER = () => txt('lore.BOSS_LATER');
const LOVER_TIP = () => txt('lore.LOVER_TIP'), THRONE_TIP = () => txt('lore.THRONE_TIP');
/* Sevgili'nin senden öğrendiği: oda başında tek cümle. [az, çok] */
const READ = Object.freeze({
  get atilSikligi() { return [txt('lore.atilSikligi.0'), txt('lore.atilSikligi.1')]; },
  get donOrani() { return [txt('lore.donOrani.0'), txt('lore.donOrani.1')]; },
  get mesafeTercihi() { return [txt('lore.mesafeTercihi.0'), txt('lore.mesafeTercihi.1')]; },
  get ultiZamanlamasi() { return [txt('lore.ultiZamanlamasi.0'), txt('lore.ultiZamanlamasi.1')]; },
  get komboDisiplini() { return [txt('lore.komboDisiplini.0'), txt('lore.komboDisiplini.1')]; },
  get agresiflikBaskisi() { return [txt('lore.agresiflikBaskisi.0'), txt('lore.agresiflikBaskisi.1')]; },
  get pasifUstaligi() { return [txt('lore.pasifUstaligi.0'), txt('lore.pasifUstaligi.1')]; },
  get tehlikeRefleksi() { return [txt('lore.tehlikeRefleksi.0'), txt('lore.tehlikeRefleksi.1')]; }
});
export const habitLine = habits => (habits?.length ? READ[habits[0].id][habits[0].yon > 0 ? 1 : 0] : '');
/* chief: bosses.js → chiefAt() */
export const bossTip = (act, chief) => (chief?.sevgili ? (chief.no === THRONE ? THRONE_TIP() : LOVER_TIP()) : BOSS_TIPS[act]) || (chief && (act > 10 || chief.buyuk) ? SIGNS[chief.imza] : BOSS_LATER());
/* Çağın adı ancak o çağa girince görünür. */
export const AGE_NAMES = live(() => EPOCHS.map(e => e.ad));
export const LESSONS = Object.freeze({
  get 2() { return txt('lore.2.2'); },
  get 3() { return txt('lore.3.2'); }
});
const PC = { get yuru() { return txt('lore.yuru'); }, get vur() { return txt('lore.vur'); }, get atil() { return txt('lore.atil'); }, don: 'E', ulti: 'Q' };
/* touch: dokunmatik cihaz mı • short: ilk savaşın kartı için tek satırlık hâli • ulti: takılı bir ulti var mı */
export const moveTexts = (touch, short = false, ulti = false) => [
  { k: 'yuru', ico: 'yon', ad: txt('lore.moveTexts.0.ad'), ne: touch ? txt('lore.moveTexts.0.ne') : short ? txt('lore.moveTexts.0.ne.2') : txt('lore.moveTexts.0.ne.3') },
  { k: 'vur', ico: 'kilic', ad: txt('lore.moveTexts.1.ad'), ne: short ? txt('lore.moveTexts.1.ne') : txt('lore.moveTexts.1.ne.2', { a: touch ? '' : txt('lore.moveTexts.1.ne.3') }) },
  { k: 'atil', ico: 'atil', ad: txt('lore.moveTexts.2.ad'), ne: short ? txt('lore.moveTexts.2.ne') : txt('lore.moveTexts.2.ne.2') },
  { k: 'don', ico: 'don', ad: txt('lore.moveTexts.3.ad'), ne: short ? txt('lore.moveTexts.3.ne') : txt('lore.moveTexts.3.ne.2') },
  ...(ulti ? [{ k: 'ulti', ico: 'ulti', ad: txt('lore.4.0.ad'), ne: txt('lore.4.0.ne') }] : [])
].map(m => (touch ? m : { ...m, key: PC[m.k] }));
export const RULES = Object.freeze([
  { ico: 'uyari', get ad() { return txt('lore.0.ad'); }, get ne() { return txt('lore.0.ne'); } },
  { ico: 'kafa', get ad() { return txt('lore.1.ad'); }, get ne() { return txt('lore.1.ne'); } },
  { ico: 'dag', get ad() { return txt('lore.2.ad'); }, get ne() { return txt('lore.2.ne'); } },
  { ico: 'yol', get ad() { return txt('lore.3.ad'); }, get ne() { return txt('lore.3.ne'); } },
  { ico: 'can', get ad() { return txt('lore.4.ad'); }, get ne() { return txt('lore.4.ne'); } }
]);
