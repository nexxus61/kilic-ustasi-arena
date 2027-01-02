/* ============================================================================
 * outfits.js — Kozmetik kostümler ve görünümün güçten ayrılması. Oyuncunun iki yuvası vardır: güç kostümü (costumes.js) hamleyi, kozmetik kostüm
 * yalnızca görünüşü verir; ikisi aynı anda giyilir. Görünen, en son giyilendir; "Görünüm olarak kullan" bir görünüşü sabitler ve o kaldırılana dek
 * ne giyilirse giyilsin değişmez. Burada savaşın okuduğu hiçbir sayı yoktur. Her kimlik view/garb.js ve heroes.js'te bir çizimdir.
 * ==========================================================================*/
import { COSTUMES, freshCostumes, isCostume } from './costumes.js';
import { ENDINGS } from './story.js';
import { FEATS, hasFeat } from './feats.js';
import { GOODS, ownsGood } from './goods.js';
import { txt } from './i18n.js';

const bought = magaza => { const x = GOODS.find(g => g.id === magaza); return { magaza, nadir: 4, get ad() { return x.ad; }, get ne() { return x.ne; } }; };
const earned = (id, basarim) => ({ basarim, nadir: 3, get ad() { return txt(`outfits.${id}.ad`); }, get ne() { return txt(`outfits.${id}.ne`); } });
/* magaza: o ürünü alanın • basarim: kazandıran başarım • final: 1000'deki seçimin zırhı; öteki üçü o kayıtta hiç giyilmez • nadir: çerçevenin rengi, 0–4 */
export const OUTFITS = Object.freeze({
  kulGocebesi: Object.freeze(bought('set-kul')), sarayMuhafizi: Object.freeze(bought('set-muhafiz')), ayDuellocusu: Object.freeze(bought('set-ay')),
  akYemin: Object.freeze(earned('akYemin', 'lekesiz50')), sircaZirh: Object.freeze(earned('sircaZirh', 'ayna25')), devAvcisi: Object.freeze(earned('devAvcisi', 'dev10')),
  ...Object.fromEntries(Object.entries(ENDINGS).map(([final, { odul }]) => [odul.giysi[0], Object.freeze({ final, nadir: 3, get ad() { return odul.giysi[1]; }, get ne() { return ''; } })]))
});
export const isOutfit = id => typeof id === 'string' && Object.hasOwn(OUTFITS, id);
/* Dönen: '' senin • 'magaza' • 'basarim' • 'final' */
export function outfitLock(save, id) {
  const x = OUTFITS[id]; if (x.magaza) return ownsGood(save, x.magaza) ? '' : 'magaza';
  if (x.basarim) return hasFeat(save, x.basarim) ? '' : 'basarim'; return save.hikaye.finalSecimi === x.final ? '' : 'final';
}
/* Kozmetik rafı. Final zırhları burada sayılmaz: seçimden önce adları söylenmez, kendi rafları vardır (lines.js → sealShelf). */
export const SHELF = Object.freeze(Object.keys(OUTFITS).filter(id => !OUTFITS[id].final));
export const sealGarb = ({ hikaye }) => (hikaye?.finalSecimi ? ENDINGS[hikaye.finalSecimi].odul.giysi[0] : '');

/* ==================== GÖRÜNÜM ==================== */
/* Görünüm güç kostümü de olabilir: sahip olduğun her görünüş kullanılabilir. */
export const ownsLook = (save, id) => (isCostume(id) ? save.kostum.seviye[id] > 0 : isOutfit(id) && !outfitLock(save, id));
export const lookName = id => (COSTUMES[id] || OUTFITS[id]).ad;
/* Kahramanın üstünde görünen: sabitlenen → en son giyilen kozmetik → güç kostümünün kendisi. Sahiplik her okuyuşta sorulur: Test Modu'nda ve admin'de final değişebilir. */
export const visibleLook = save => { const { giyili, onde, sabit } = save.kostum.gorunum; return sabit && ownsLook(save, sabit) ? sabit : onde && giyili && ownsLook(save, giyili) ? giyili : save.kostum.secili; };
/* Çizimin okuduğu giysi; güç kostümü kendi görünüşündeyse boştur. */
export const garbOf = save => { const id = visibleLook(save); return id === save.kostum.secili ? '' : id; };
/* id '' kozmetiği çıkarır; sabitlenmişse sabitliği de kalkar. */
export function wearOutfit(save, id) {
  const g = save.kostum.gorunum; if (!id) { if (!g.giyili) return false; if (g.sabit === g.giyili) g.sabit = ''; g.giyili = ''; g.onde = false; return true; }
  if (!isOutfit(id) || outfitLock(save, id)) return false; g.giyili = id; g.onde = true; return true;
}
/* Tek dokunuşluk sabitleme: aynı görünüşe ikinci dokunuş çözer. Sabitlenen kozmetik yuvasına da girer. */
export function pinLook(save, id) { const g = save.kostum.gorunum; if (!ownsLook(save, id)) return false; if (g.sabit === id) { g.sabit = ''; return true; } g.sabit = id; if (isOutfit(id)) { g.giyili = id; g.onde = true; } return true; }
/* Onarım: senin olmayan görünüş düşer. Mağaza'sı, başarımları, kostümleri ve finali okunmuş kayıt ister. old: eski kayıtta Son Mühür zırhı giyilmişti; o zırh kostüm değişse de üstte kalırdı, sabit gelir. */
export function cleanLook(save, raw, old = false) {
  const g = save.kostum.gorunum = freshCostumes().gorunum; if (old) { pinLook(save, sealGarb(save)); return; }
  if (wearOutfit(save, raw?.giyili)) g.onde = raw.onde === true; if (ownsLook(save, raw?.sabit)) g.sabit = raw.sabit;
}
