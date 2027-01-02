/* ============================================================================
 * wardrobe.js — Kostümler sayfası: iki raf, iki yuva. Güç kostümü hamleyi, kozmetik kostüm yalnızca görünüşü verir; ikisi aynı anda giyilir.
 * Kuralların sayılarını ekran metnine çevirir, seçimi kayda işler. Kostümlerin işi core/costumes.js'te, görünüm kuralı core/outfits.js'tedir.
 * ==========================================================================*/
import { COSTUMES, STEPS, costumeAct, costumeBlocked, costumePower, isCostume, raiseCostume, wearCostume } from './core/costumes.js';
import { OUTFITS, SHELF, garbOf, lookName, outfitLock, ownsLook, pinLook, visibleLook, wearOutfit } from './core/outfits.js';
import { awakeBlocked, awakeOpen, awaken } from './core/awaken.js';
import { FEATS, featView } from './core/feats.js';
import { SOON } from './core/goods.js';
import { ENDINGS } from './core/story.js';
import { rarityName } from './core/showcase.js';
import { wakeRow, wakeRules } from './arsenal.js';
import { plainOf } from './core/gear.js';
import { sealShelf, whisperOf } from './lines.js';
import { murmur } from './shell/ui.js';
import { showWardrobe } from './shell/wardrobe-screen.js';
import { likeness, runGuise } from './practice.js';
import { runTab } from './refuge.js';
import { txt } from './core/i18n.js';

const NOTE = () => txt('wardrobe.NOTE');

export function createWardrobe({ getSave, mark = () => {}, persist, audio, quality, visit, onward, onBack }) {
  const ready = s => Object.keys(COSTUMES).filter(id => !costumeBlocked(s, id) || !awakeBlocked(s, 'kostum', id)).length;
  function open() {
    const first = getSave(), arts = {}; let shelf = 'guc', looked = first.kostum.secili, tried = first.kostum.gorunum.giyili || SHELF[0]; const screen = showWardrobe({ onBack });
    /* slot: yuvanın kendi resmi; aynı öğe hem rafta hem yuvada duramaz */
    const face = (id, slot = '') => arts[slot + id] ||= likeness(isCostume(id) ? id : 'kizil', 46, getSave().hikaye.seciliKarakter || 'alaz', isCostume(id) ? {} : { giysi: id });
    /* Sahnedeki kahraman bakılanı giyer, senin olmasa da. Güç rafında kozmetik çıkarılır: yoksa altındaki görünmezdi. Seçilmeyen finalin zırhı yalnızca silüettir. */
    const tab = runTab(screen.canvas, quality, { getSave, more: s => ({ yer: 'kostum', ...(shelf === 'guc' ? { tarz: looked, giysi: '', uyanis: awakeOpen(s) ? s.kostum.uyanis[looked] : 0 } : { giysi: tried, uyanis: 0, kilitli: outfitLock(s, tried) === 'final' }) }), flip: screen.flip, demo });
    visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'kostum'));

    /* Kozmetik denenirken hamle güç kostümünündür: ikisi savaşta da birlikte görünür. */
    function demo() { return runGuise(screen.canvas, quality, () => { const s = getSave(), id = shelf === 'guc' ? looked : s.kostum.secili; return { id, tag: shelf === 'guc' ? '' : tried, kit: () => (shelf === 'guc' ? plainOf(s) : { ...plainOf(s), giysi: tried }), power: costumePower(s.kostum.seviye[id]) }; }); }
    function show() {
      const s = getSave(), { secili, gorunum } = s.kostum, seen = visibleLook(s), power = shelf === 'guc', shown = power ? looked : tried;
      screen.show({
        ...(power ? powers(s) : outfits(s)), shards: s.kirik, gold: s.altin, fight: onward(s), voice: () => whisperOf(getSave(), 'kostum'), rules,
        worn: [
          { k: 'yuva-guc', face: face(secili, 'g:'), ust: txt('wardrobe.show.worn.guc'), ad: COSTUMES[secili].ad, alt: COSTUMES[secili].tarz, on: power, run: () => turn('guc', secili) },
          { k: 'yuva-gorunum', face: face(seen, 'n:'), ust: txt('wardrobe.show.worn.gorunum'), ad: lookName(seen), alt: gorunum.sabit ? txt('wardrobe.show.worn.sabit') : garbOf(s) ? txt('wardrobe.show.worn.son') : txt('wardrobe.show.worn.kendi'), pin: !!gorunum.sabit, on: !power, run: () => turn(isCostume(seen) ? 'guc' : 'kozmetik', seen) }
        ],
        tabs: [['guc', txt('wardrobe.show.tabs.guc')], ['kozmetik', txt('wardrobe.show.tabs.kozmetik')]].map(([id, ad]) => ({ id, ad, on: id === shelf, run: () => turn(id) })),
        use: ownsLook(s, shown) ? { on: gorunum.sabit === shown, text: gorunum.sabit === shown ? txt('wardrobe.show.use.coz') : txt('wardrobe.show.use'), note: gorunum.sabit && gorunum.sabit !== shown ? txt('wardrobe.show.use.note', { a: lookName(gorunum.sabit) }) : '', run: () => pin(shown) } : null
      });
    }
    function powers(s) {
      const { secili, seviye } = s.kostum, c = COSTUMES[looked], n = seviye[looked], stop = costumeBlocked(s, looked), price = STEPS.price[n], now = c.guc(costumePower(n));
      return {
        wake: wakeRow(s, 'kostum', looked, () => { if (awaken(getSave(), 'kostum', looked)) { persist(); audio.play('dovme'); tab.act('savur'); } show(); }), watch: { ad: c.ad, ne: c.ne },
        items: Object.entries(COSTUMES).map(([id, x]) => ({ id, face: face(id), ad: x.ad, tarz: x.tarz, text: id === secili ? txt('wardrobe.show.items.text') : seviye[id] ? txt('wardrobe.show.items.text.2') : txt('wardrobe.show.items.text.3', { a: x.perde }), price: seviye[id] || costumeBlocked(s, id) === 'yol' ? 0 : STEPS.price[0], worn: id === secili, on: id === looked, run: () => look(id) })),
        pick: {
          ad: c.ad, ne: c.ne, steps: Array.from({ length: STEPS.max }, (_, i) => i < n), gain: now,
          why: stop === 'son' ? txt('wardrobe.show.pick.why') : stop === 'yol' ? txt('wardrobe.show.pick.why.2', { a: costumeAct(s, looked), b: n ? txt('wardrobe.show.pick.why.3') : txt('wardrobe.show.pick.why.4') }) : stop ? txt('wardrobe.show.pick.why.5', { a: price - s.kirik }) : n ? txt('wardrobe.show.pick.why.6', { a: c.guc(costumePower(n + 1)) }) : txt('wardrobe.show.pick.why.7'),
          text: stop === 'son' ? txt('wardrobe.show.pick.text') : n ? txt('wardrobe.show.pick.text.2') : txt('wardrobe.show.pick.text.3'), price: stop === 'son' ? 0 : price, shard: true, off: !!stop, done: stop === 'son', run: raise
        }
      };
    }
    function outfits(s) {
      const { giyili } = s.kostum.gorunum, x = OUTFITS[tried], stop = outfitLock(s, tried), on = giyili === tried, feat = x.basarim && featView(s, x.basarim), seal = sealShelf(s);
      return {
        wake: null, watch: { ad: x.ad, ne: x.ne || seal?.items.find(i => i.id === x.final)?.text || '' },
        items: SHELF.map(id => { const o = OUTFITS[id], lock = outfitLock(s, id); return { id, face: face(id), ad: o.ad, nadir: o.nadir, tarz: o.magaza ? rarityName(4) : txt('wardrobe.outfits.basarim', { a: FEATS[o.basarim].ad }), text: id === giyili ? txt('wardrobe.show.items.text') : lock ? '' : txt('wardrobe.show.items.text.2'), price: 0, shut: !!lock, worn: id === giyili, on: id === tried, run: () => look(id) }; }),
        pick: {
          ad: x.ad, ne: txt('wardrobe.outfits.pick.ne'), steps: null, gain: x.final ? txt('wardrobe.outfits.pick.final') : x.magaza ? txt('wardrobe.outfits.pick.premium') : feat.ad, off: !!stop, done: false, quiet: on, run: () => put(on ? '' : tried),
          why: !stop ? (on ? txt('wardrobe.outfits.pick.why') : txt('wardrobe.outfits.pick.why.2')) : stop === 'magaza' ? txt('showroom.leftOf.8') : stop === 'final' ? txt('wardrobe.outfits.pick.why.3') : `${feat.ne} (${feat.now} / ${feat.of})`,
          text: !stop ? (on ? txt('wardrobe.outfits.pick.text') : txt('wardrobe.outfits.pick.text.2')) : stop === 'magaza' ? SOON() : txt('wardrobe.outfits.pick.text.3')
        },
        seal: seal && { ...seal, items: seal.items.map(i => { const id = ENDINGS[i.id].odul.giysi[0]; return { ...i, seen: tried === id, face: face(id), run: () => look(id) }; }) }
      };
    }
    function rules() { return [[txt('wardrobe.rules.0'), txt('wardrobe.rules.1')], [txt('wardrobe.rules.2'), txt('wardrobe.rules.3')], NOTE(), ...Object.values(COSTUMES).map(x => [x.ad, x.tam]), [txt('workshop.forgeRules.guc'), txt('workshop.forgeRules.guc.2')], ...wakeRules(getSave(), 'kostum', looked)]; }
    function turn(id, at = '') { shelf = id; if (at) { if (id === 'guc') looked = at; else tried = at; } tab.renew(); tab.act('savur'); show(); }
    /* Senin olana dokunmak giydirir; son giyilen görünür, sabitlenmiş görünüş değişmez. */
    function look(id) {
      const s = getSave(); if (shelf === 'guc') looked = id; else tried = id; tab.renew(); tab.act('savur');
      if (shelf === 'guc' ? (id !== s.kostum.secili || s.kostum.gorunum.onde) && wearCostume(s, id) : (id !== s.kostum.gorunum.giyili || !s.kostum.gorunum.onde) && wearOutfit(s, id)) { mark('kostum'); persist(); audio.play('dokun'); } show();
    }
    function put(id) { if (wearOutfit(getSave(), id)) { mark('kostum'); persist(); audio.play(id ? 'kritik' : 'dokun'); tab.act('savur'); } show(); }
    function pin(id) { if (pinLook(getSave(), id)) { mark('kostum'); persist(); audio.play('dokun'); tab.act('savur'); } show(); }
    function raise() { const s = getSave(); if (raiseCostume(s, looked)) { wearCostume(s, looked); mark('kostum'); persist(); audio.play('dovme'); tab.act('savur'); } show(); }
  }
  return {
    open,
    note: s => (ready(s) ? txt('wardrobe.createWardrobe.note') : txt('wardrobe.createWardrobe.note.2', { a: garbOf(s) ? `${COSTUMES[s.kostum.secili].ad} • ${lookName(visibleLook(s))}` : COSTUMES[s.kostum.secili].ad })),
    mark: s => (ready(s) ? '!' : '')
  };
}
