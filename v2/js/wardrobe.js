/* ============================================================================
 * wardrobe.js — Kostümler sayfası: hangi kostüm giyili, kaçıncı basamakta, sıradaki basamak kaç Kırık. Kuralların sayılarını ekran
 * metnine çevirir, seçimi kayda işler. Kostümlerin işi core/costumes.js'tedir.
 * ==========================================================================*/
import { COSTUMES, STEPS, costumeAct, costumeBlocked, costumePower, raiseCostume, wearCostume } from './core/costumes.js';
import { awakeBlocked, awakeOpen, awaken } from './core/awaken.js';
import { wakeRow } from './arsenal.js';
import { plainOf } from './core/gear.js';
import { garbOf } from './core/showcase.js';
import { whisperOf } from './lines.js';
import { murmur } from './shell/ui.js';
import { showWardrobe } from './shell/wardrobe-screen.js';
import { likeness, runGuise } from './practice.js';
import { runTab } from './refuge.js';

const NOTE = 'Altısı da eşit güçtedir, yalnızca oynayışı değiştirir. Hangi hamleyi seviyorsan onu ödüllendireni giy; değiştirmek bedavadır.';

export function createWardrobe({ getSave, mark = () => {}, persist, audio, quality, visit, onward, onBack }) {
  const ready = s => Object.keys(COSTUMES).filter(id => !costumeBlocked(s, id) || !awakeBlocked(s, 'kostum', id)).length;
  function open() {
    let looked = getSave().kostum.secili; const screen = showWardrobe({ onBack }), faces = Object.fromEntries(Object.keys(COSTUMES).map(id => [id, likeness(id, 46, getSave().hikaye.seciliKarakter || 'alaz')]));
    /* Sahnedeki kahraman bakılan kostümü giyer, senin olmasa da. Son Mühür zırhı burada çıkarılır: yoksa altındaki görünmezdi. */
    const tab = runTab(screen.canvas, quality, { getSave, more: s => ({ yer: 'kostum', tarz: looked, giysi: '', uyanis: awakeOpen(s) ? s.kostum.uyanis[looked] : 0 }), flip: screen.flip, demo: () => runGuise(screen.canvas, quality, () => { const s = getSave(); return { id: looked, kit: () => plainOf(s), power: costumePower(s.kostum.seviye[looked]) }; }) });
    visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'kostum'));

    function show() {
      const s = getSave(), { secili, seviye } = s.kostum, c = COSTUMES[looked], n = seviye[looked], stop = costumeBlocked(s, looked), price = STEPS.price[n], now = c.guc(costumePower(n));
      screen.show({
        shards: s.kirik, gold: s.altin, wake: wakeRow(s, 'kostum', looked, () => { if (awaken(getSave(), 'kostum', looked)) { persist(); audio.play('dovme'); tab.act('savur'); } show(); }), fight: onward(s), watch: { ad: c.ad, ne: c.ne }, note: garbOf(s) ? `${NOTE} Üstünde Son Mühür zırhın var: kostümünün hamlesi işler, görünüş zırhınındır. Vitrin'de çıkarabilirsin.` : NOTE,
        items: Object.entries(COSTUMES).map(([id, x]) => ({ id, face: faces[id], ad: x.ad, tarz: x.tarz, text: id === secili ? 'Üstünde' : seviye[id] ? 'Senin' : `Perde ${x.perde}`, price: seviye[id] || costumeBlocked(s, id) === 'yol' ? 0 : STEPS.price[0], worn: id === secili, on: id === looked, run: () => look(id) })),
        pick: {
          ad: c.ad, ne: c.ne, steps: Array.from({ length: STEPS.max }, (_, i) => i < n), gain: now,
          why: stop === 'son' ? 'Son basamakta.' : stop === 'yol' ? `${costumeAct(s, looked)}. perdenin bossunu yenince ${n ? 'güçlenmeye devam eder' : 'açılır'}. Kırığını şimdiden biriktirebilirsin.` : stop ? `${price - s.kirik} Kırık daha gerekiyor. Kırık, Ayna Düellosu'ndan gelir.` : n ? `Sonraki basamak: ${c.guc(costumePower(n + 1))}` : 'Açınca hemen giyersin.',
          text: stop === 'son' ? 'Tamam' : n ? 'Güçlendir' : 'Aç ve Giy', price: stop === 'son' ? 0 : price, shard: true, off: !!stop, done: stop === 'son', run: raise
        }
      });
    }
    function look(id) { looked = id; tab.renew(); tab.act('savur'); if (id !== getSave().kostum.secili && wearCostume(getSave(), id)) { mark('kostum'); persist(); audio.play('dokun'); } show(); }
    function raise() { const s = getSave(); if (raiseCostume(s, looked)) { wearCostume(s, looked); mark('kostum'); persist(); audio.play('dovme'); tab.act('savur'); } show(); }
  }
  return {
    open,
    note: s => (ready(s) ? 'Kırığın bir kostüme yetiyor' : `Üstünde: ${COSTUMES[s.kostum.secili].ad}`),
    mark: s => (ready(s) ? '!' : '')
  };
}
