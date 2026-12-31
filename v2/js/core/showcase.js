/* ============================================================================
 * showcase.js — Vitrin: yalnızca görünüş. Dört raf: kılıcın izi, parıltı, arenanın amblemi ve unvan. Hiçbiri savaşa dokunmaz:
 * seçilen görünüş takımda "style" adıyla taşınır ve onu yalnızca çizim (view/) okur. Bir kısmı altınla alınır, bir kısmı yolun,
 * Ayna'nın ve görevlerin nişanıdır. Kurucu unvanı satılmaz, yalnızca kayıttaki bayrakla gelir.
 * ==========================================================================*/
import { passed } from './unlock.js';
import { ENDINGS } from './story.js';
import { FEAT_TITLES, featShown, hasFeat } from './feats.js';
import { txt } from './i18n.js';

/* altin: bedel • perde, ayna, gorev: geçilen perde, yenilen kademe, biten görev • kurucu: yalnızca Kurucu'nun • final: 1000'deki seçimin; öteki üçü o kayıtta hiç açılmaz • basarim: kazandıran başarım (feats.js) • hiçbiri yoksa baştan senindir */
const shelf = items => Object.freeze(Object.fromEntries(Object.entries(items).map(([id, x]) => [id, Object.freeze(x)])));
export const SHELVES = Object.freeze({
  iz: Object.freeze({ get ad() { return txt('showcase.iz.ad'); }, get ne() { return txt('showcase.iz.ne'); }, liste: shelf({
    gumus: { get ad() { return txt('showcase.liste.gumus.ad'); } }, kor: { get ad() { return txt('showcase.liste.kor.ad'); }, altin: 250 }, zumrut: { get ad() { return txt('showcase.liste.zumrut.ad'); }, altin: 600 }, firtina: { get ad() { return txt('showcase.liste.firtina.ad'); }, perde: 3 }, ayna: { get ad() { return txt('showcase.liste.ayna.ad'); }, ayna: 3 }, gunes: { get ad() { return txt('showcase.liste.gunes.ad'); }, gorev: 15 }
  }) }),
  parilti: Object.freeze({ get ad() { return txt('showcase.parilti.ad'); }, get ne() { return txt('showcase.parilti.ne'); }, liste: shelf({
    sade: { get ad() { return txt('showcase.liste.sade.ad'); } }, kiraz: { get ad() { return txt('showcase.liste.kiraz.ad'); }, altin: 300 }, yildiz: { get ad() { return txt('showcase.liste.yildiz.ad'); }, altin: 800 }, kiragi: { get ad() { return txt('showcase.liste.kiragi.ad'); }, perde: 5 }, golge: { get ad() { return txt('showcase.liste.golge.ad'); }, ayna: 5 }, bayram: { get ad() { return txt('showcase.liste.bayram.ad'); }, gorev: 30 }
  }) }),
  amblem: Object.freeze({ get ad() { return txt('showcase.amblem.ad'); }, get ne() { return txt('showcase.amblem.ne'); }, liste: shelf({
    kilic: { get ad() { return txt('showcase.liste.kilic.ad'); } }, ay: { get ad() { return txt('showcase.liste.ay.ad'); }, altin: 500 }, gunes: { get ad() { return txt('showcase.liste.gunes.ad.2'); }, altin: 1200 }, zirve: { get ad() { return txt('showcase.liste.zirve.ad'); }, perde: 7 }, kirik: { get ad() { return txt('showcase.liste.kirik.ad'); }, ayna: 4 }, cark: { get ad() { return txt('showcase.liste.cark.ad'); }, gorev: 45 }
  }) }),
  unvan: Object.freeze({ get ad() { return txt('showcase.unvan.ad'); }, get ne() { return txt('showcase.unvan.ne'); }, liste: shelf({
    cirak: { get ad() { return txt('showcase.liste.cirak.ad'); } }, kese: { get ad() { return txt('showcase.liste.kese.ad'); }, altin: 1500 }, yolacan: { get ad() { return txt('showcase.liste.yolacan.ad'); }, perde: 2 }, sampiyon: { get ad() { return txt('showcase.liste.sampiyon.ad'); }, perde: 10 }, kiran: { get ad() { return txt('showcase.liste.kiran.ad'); }, ayna: 6 }, gunler: { get ad() { return txt('showcase.liste.gunler.ad'); }, gorev: 60 }, kurucu: { get ad() { return txt('showcase.liste.kurucu.ad'); }, kurucu: true }, ...FEAT_TITLES,
    ...Object.fromEntries(Object.entries(ENDINGS).map(([final, { odul }]) => [odul.unvan[0], { get ad() { return odul.unvan[1]; }, final }]))
  }) })
});
const KINDS = Object.keys(SHELVES), first = kind => Object.keys(SHELVES[kind].liste)[0];

/* ==================== KAYIT ==================== */
export const freshShowcase = () => ({ secili: Object.fromEntries(KINDS.map(k => [k, first(k)])), acik: Object.fromEntries(KINDS.map(k => [k, []])) }); // acik: altınla alınanlar
/* Final unvanları seçimden önce, başarım unvanları da başarımın sırrı açılmadan rafta görünmez. */
export const onShelf = (save, kind) => Object.entries(SHELVES[kind].liste).filter(([, x]) => (!x.final || save.hikaye.finalSecimi) && (!x.basarim || featShown(save, x.basarim)));
export const isPiece = (kind, id) => typeof id === 'string' && Object.hasOwn(SHELVES, kind) && Object.hasOwn(SHELVES[kind].liste, id);
/* Dönen: '' senin • 'al' alınabilir • 'altin' yetmiyor • 'perde' | 'ayna' | 'gorev' | 'kurucu' | 'final' | 'basarim' koşulu bekliyor */
export function pieceLock(save, kind, id) {
  const x = SHELVES[kind].liste[id];
  if (x.altin) return save.vitrin.acik[kind].includes(id) ? '' : save.altin < x.altin ? 'altin' : 'al';
  if (x.kurucu) return save.kurucu ? '' : 'kurucu';
  if (x.basarim) return hasFeat(save, x.basarim) ? '' : 'basarim';
  if (x.final) return save.hikaye.finalSecimi === x.final ? '' : 'final';
  return x.perde > passed(save) ? 'perde' : x.ayna > save.ayna.gecti ? 'ayna' : x.gorev > save.gunluk.toplam ? 'gorev' : '';
}
export function buyPiece(save, kind, id) { if (!isPiece(kind, id) || pieceLock(save, kind, id) !== 'al') return false; save.altin -= SHELVES[kind].liste[id].altin; save.vitrin.acik[kind].push(id); return true; }
export function wearPiece(save, kind, id) { if (!isPiece(kind, id) || pieceLock(save, kind, id)) return false; save.vitrin.secili[kind] = id; return true; }
/* Son Mühür zırhı: seçtiğin finalin giysisi. Yalnızca görünüştür; altındaki kostüm hamlesini yapmayı sürdürür. Seçilmeyen üç yolunki hiç giyilmez.
 * Giyildiyse kayda vitrin.giysi yazılır, giyilmediyse alan hiç yoktur: eski kayıt değişmeden açılır. */
export const sealGarb = ({ hikaye }) => (hikaye?.finalSecimi ? ENDINGS[hikaye.finalSecimi].odul.giysi[0] : '');
export const garbOf = save => (save.vitrin.giysi ? sealGarb(save) : '');
export function wearGarb(save, on) { if (!sealGarb(save)) return false; if (on) save.vitrin.giysi = true; else delete save.vitrin.giysi; return true; }
/* Takıma giden görünüş. Unvan savaşa hiç gitmez. */
export const styleOf = save => { const { iz, parilti, amblem } = save.vitrin.secili, giysi = garbOf(save); return { iz, parilti, amblem, ...(giysi && { giysi }) }; };
export const titleOf = save => SHELVES.unvan.liste[save.vitrin.secili.unvan].ad;

/* Onarım: tanınmayan ve senin olmayan parça ilkine döner. save: yolu, Ayna'sı, görevleri ve başarımları okunmuş kayıt */
export function cleanShowcase(save, raw) {
  const acik = raw?.acik, secili = raw?.secili; save.vitrin = freshShowcase(); if (raw?.giysi === true) wearGarb(save, true);
  for (const k of KINDS) { const list = acik?.[k]; if (Array.isArray(list)) save.vitrin.acik[k] = Object.keys(SHELVES[k].liste).filter(id => SHELVES[k].liste[id].altin && list.includes(id)); wearPiece(save, k, secili?.[k]); }
}
