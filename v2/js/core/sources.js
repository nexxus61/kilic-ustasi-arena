/* ============================================================================
 * sources.js — Kaynakların haritası: hangi para nereden, şu an ne kadar gelir. Yalnızca okur; sayıları sahibi olan kurallardan alır.
 * Pencereyi ve yönlendirmeyi purse.js kurar. Yeni bir kazanç yolu eklenince buraya da yazılır: + düğmesi onu göstermezse oyuncu bulamaz.
 * ==========================================================================*/
import { ACT, ACTS, actGold, lastAct } from './road.js';
import { perksOf } from './showcase.js';
import { ADS, adFree, adLeft, chainNext, forgeAid, sparkShards } from './ads.js';
import { bonusGold, taskGold } from './daily.js';
import { dailyLeft, shardsFor, tierOpen } from './duel.js';
import { shardsOf } from './embers.js';
import { pointsOf } from './mastery.js';
import { CIRCLE, ozOf, sealsOf } from './endless.js';

/* Her paranın yolları, en çok kazandıran önce. Ayrı bir para mağazası yoktur. */
export const SOURCES = Object.freeze({
  altin: Object.freeze(['perde', 'gorev', 'ocak', 'altinZinciri']), kirik: Object.freeze(['ayna', 'kivilcim', 'kirikZinciri']),
  catlak: Object.freeze(['catlakBoss']), puan: Object.freeze(['puanBoss']), oz: Object.freeze(['dalga']), kul: Object.freeze(['esik'])
});

/* Yolda bunu veren sıradaki perde bossu; hepsi alındıysa biten yol. total(bölüm): o bölüme kadar verilenin tamamı */
function nextBoss(save, total) {
  for (let a = Math.floor(save.enBolum / ACT) + 1; a <= ACTS; a++) { const n = total(a * ACT) - total((a - 1) * ACT); if (n > 0) return { yer: a, kac: n }; }
  return { bitti: true };
}
const nextWave = save => ((save.sonsuz.kosu || save.sonsuz.tas)?.dalga || 0) + 1;
/* Zincirde sıradaki adım ve kalan adım sayısı */
const chain = id => s => { const hak = adLeft(s, id); return { yer: ADS[id].gunde - hak + 1, kac: chainNext(s, id), hak, hazir: adFree(s), bitti: hak <= 0 }; };
/* yer: perde, dalga veya adım • kac: kazanılacak • hak: bugün kalan reklam hakkı • hazir: reklam beklenmez • yeni: ilk kez yenilecek kademenin ödülü • bitti: şimdilik verecek bir şeyi yok */
const READ = {
  perde(s) { const a = lastAct(s.enBolum), again = s.enBolum >= a * ACT; return { yer: a, kac: Math.round(actGold(a) / (again ? 2 : 1) * (1 + perksOf(s).etki.altin / 100)) }; },
  gorev(s) { const left = s.gunluk.alindi.filter(x => !x).length; return left ? { kac: left * taskGold(s) + bonusGold(s) } : { bitti: true }; },
  ocak: s => ({ kac: forgeAid(s), hak: adLeft(s, 'ocak'), hazir: adFree(s), bitti: adLeft(s, 'ocak') <= 0 }),
  altinZinciri: chain('altinZinciri'),
  ayna(s) { const kac = dailyLeft(s), yeni = tierOpen(s, s.ayna.gecti) ? shardsFor(s, s.ayna.gecti) : 0; return { kac, yeni, bitti: !kac && !yeni }; },
  kivilcim: s => ({ kac: sparkShards(s), hak: adLeft(s, 'kivilcim'), hazir: adFree(s), bitti: adLeft(s, 'kivilcim') <= 0 }),
  kirikZinciri: chain('kirikZinciri'),
  catlakBoss: s => nextBoss(s, shardsOf), puanBoss: s => nextBoss(s, pointsOf),
  dalga(s) { const n = nextWave(s); return { yer: n, kac: ozOf(n, s.sonsuz.kosu?.guc || s.sonsuz.tas?.guc || {}) }; },
  esik(s) { const n = Math.ceil(nextWave(s) / CIRCLE.esik) * CIRCLE.esik; return { yer: n, kac: sealsOf(n) }; }
};
/* Bir paranın bütün yolları: [{ id, ...READ }]. Gün önceden çevrilmiş olmalıdır. */
export const sourcesOf = (save, para) => (SOURCES[para] || []).map(id => ({ id, ...READ[id](save) }));
