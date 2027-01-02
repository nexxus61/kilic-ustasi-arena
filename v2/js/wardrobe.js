/* ============================================================================
 * wardrobe.js — Kostümler sayfası: hangi kostüm giyili, kaçıncı basamakta, sıradaki basamak kaç Kırık. Kuralların sayılarını ekran
 * metnine çevirir, seçimi kayda işler. Kostümlerin işi core/costumes.js'tedir.
 * ==========================================================================*/
import { COSTUMES, STEPS, costumeAct, costumeBlocked, costumePower, raiseCostume, wearCostume } from './core/costumes.js';
import { awakeBlocked, awakeOpen, awaken } from './core/awaken.js';
import { wakeRow, wakeRules } from './arsenal.js';
import { plainOf } from './core/gear.js';
import { garbOf } from './core/showcase.js';
import { whisperOf } from './lines.js';
import { murmur } from './shell/ui.js';
import { showWardrobe } from './shell/wardrobe-screen.js';
import { likeness, runGuise } from './practice.js';
import { runTab } from './refuge.js';
import { txt } from './core/i18n.js';

const NOTE = () => txt('wardrobe.NOTE');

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
        shards: s.kirik, gold: s.altin, wake: wakeRow(s, 'kostum', looked, () => { if (awaken(getSave(), 'kostum', looked)) { persist(); audio.play('dovme'); tab.act('savur'); } show(); }), fight: onward(s), watch: { ad: c.ad, ne: c.ne }, note: garbOf(s) ? txt('wardrobe.open.show.note') : '', voice: () => whisperOf(getSave(), 'kostum'),
        rules: () => [NOTE(), ...Object.values(COSTUMES).map(x => [x.ad, x.tam]), [txt('workshop.forgeRules.guc'), txt('workshop.forgeRules.guc.2')], ...wakeRules(getSave(), 'kostum', looked)],
        items: Object.entries(COSTUMES).map(([id, x]) => ({ id, face: faces[id], ad: x.ad, tarz: x.tarz, text: id === secili ? txt('wardrobe.show.items.text') : seviye[id] ? txt('wardrobe.show.items.text.2') : txt('wardrobe.show.items.text.3', { a: x.perde }), price: seviye[id] || costumeBlocked(s, id) === 'yol' ? 0 : STEPS.price[0], worn: id === secili, on: id === looked, run: () => look(id) })),
        pick: {
          ad: c.ad, ne: c.ne, steps: Array.from({ length: STEPS.max }, (_, i) => i < n), gain: now,
          why: stop === 'son' ? txt('wardrobe.show.pick.why') : stop === 'yol' ? txt('wardrobe.show.pick.why.2', { a: costumeAct(s, looked), b: n ? txt('wardrobe.show.pick.why.3') : txt('wardrobe.show.pick.why.4') }) : stop ? txt('wardrobe.show.pick.why.5', { a: price - s.kirik }) : n ? txt('wardrobe.show.pick.why.6', { a: c.guc(costumePower(n + 1)) }) : txt('wardrobe.show.pick.why.7'),
          text: stop === 'son' ? txt('wardrobe.show.pick.text') : n ? txt('wardrobe.show.pick.text.2') : txt('wardrobe.show.pick.text.3'), price: stop === 'son' ? 0 : price, shard: true, off: !!stop, done: stop === 'son', run: raise
        }
      });
    }
    function look(id) { looked = id; tab.renew(); tab.act('savur'); if (id !== getSave().kostum.secili && wearCostume(getSave(), id)) { mark('kostum'); persist(); audio.play('dokun'); } show(); }
    function raise() { const s = getSave(); if (raiseCostume(s, looked)) { wearCostume(s, looked); mark('kostum'); persist(); audio.play('dovme'); tab.act('savur'); } show(); }
  }
  return {
    open,
    note: s => (ready(s) ? txt('wardrobe.createWardrobe.note') : txt('wardrobe.createWardrobe.note.2', { a: COSTUMES[s.kostum.secili].ad })),
    mark: s => (ready(s) ? '!' : '')
  };
}
