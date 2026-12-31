/* ============================================================================
 * showcase.js — Vitrin: yalnızca görünüş. Dört raf: kılıcın izi, parıltı, arenanın amblemi ve unvan. Hiçbiri savaşa dokunmaz:
 * seçilen görünüş takımda "style" adıyla taşınır ve onu yalnızca çizim (view/) okur. Bir kısmı altınla alınır, bir kısmı yolun,
 * Ayna'nın ve görevlerin nişanıdır. Kurucu unvanı satılmaz, yalnızca kayıttaki bayrakla gelir.
 * ==========================================================================*/
import { passed } from './unlock.js';
import { ENDINGS } from './story.js';
import { FEAT_TITLES, featShown, hasFeat } from './feats.js';

/* altin: bedel • perde, ayna, gorev: geçilen perde, yenilen kademe, biten görev • kurucu: yalnızca Kurucu'nun • final: 1000'deki seçimin; öteki üçü o kayıtta hiç açılmaz • basarim: kazandıran başarım (feats.js) • hiçbiri yoksa baştan senindir */
const shelf = items => Object.freeze(Object.fromEntries(Object.entries(items).map(([id, x]) => [id, Object.freeze(x)])));
export const SHELVES = Object.freeze({
  iz: Object.freeze({ ad: 'Kılıç İzi', ne: 'Savuruşunun ve DÖN\'ünün ardında kalan ışık.', liste: shelf({
    gumus: { ad: 'Gümüş' }, kor: { ad: 'Kor', altin: 250 }, zumrut: { ad: 'Zümrüt', altin: 600 }, firtina: { ad: 'Fırtına', perde: 3 }, ayna: { ad: 'Ayna', ayna: 3 }, gunes: { ad: 'Gün Doğumu', gorev: 15 }
  }) }),
  parilti: Object.freeze({ ad: 'Parıltı', ne: 'Kritik vurunca ve kusursuz kaçınınca saçılan kıvılcım.', liste: shelf({
    sade: { ad: 'Sade' }, kiraz: { ad: 'Kiraz Yaprağı', altin: 300 }, yildiz: { ad: 'Yıldız Tozu', altin: 800 }, kiragi: { ad: 'Kırağı', perde: 5 }, golge: { ad: 'Gölge', ayna: 5 }, bayram: { ad: 'Bayram', gorev: 30 }
  }) }),
  amblem: Object.freeze({ ad: 'Amblem', ne: 'Arenanın ortasına oyulan işaret.', liste: shelf({
    kilic: { ad: 'Çapraz Kılıç' }, ay: { ad: 'Ay', altin: 500 }, gunes: { ad: 'Güneş', altin: 1200 }, zirve: { ad: 'Zirve', perde: 7 }, kirik: { ad: 'Kırık Ayna', ayna: 4 }, cark: { ad: 'Çark', gorev: 45 }
  }) }),
  unvan: Object.freeze({ ad: 'Unvan', ne: 'Ana menüde adının yerine geçen söz.', liste: shelf({
    cirak: { ad: 'Kılıç Çırağı' }, kese: { ad: 'Kesesi Dolu', altin: 1500 }, yolacan: { ad: 'Yol Açan', perde: 2 }, sampiyon: { ad: 'Arena Şampiyonu', perde: 10 }, kiran: { ad: 'Ayna Kıran', ayna: 6 }, gunler: { ad: 'Günlerin Ustası', gorev: 60 }, kurucu: { ad: 'Kurucu', kurucu: true }, ...FEAT_TITLES,
    ...Object.fromEntries(Object.entries(ENDINGS).map(([final, { odul: { unvan: [id, ad] } }]) => [id, { ad, final }]))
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
