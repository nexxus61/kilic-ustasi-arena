/* ============================================================================
 * showroom.js — Vitrin'in aklı: rafları ekran diline çevirir, alınan ve takılan görünüşü kayda işler.
 * Neyin nasıl açıldığı ve bonuslar core/showcase.js'te, renkler view/styles.js'tedir. Premium parça burada da satılmaz: Mağaza açılana dek yalnızca gösterilir.
 * ==========================================================================*/
import { PERKS, PERK_TOP, PREMIUM, SHELVES, buyPiece, garbOf, onShelf, perkWords, perksOf, pieceLock, rarityName, styleOf, titleOf, wearGarb, wearPiece } from './core/showcase.js';
import { SOON } from './core/goods.js';
import { FEATS } from './core/feats.js';
import { gearOf } from './core/gear.js';
import { showShowcase } from './shell/showcase-screen.js';
import { ENDINGS } from './core/story.js';
import { likeness, runStyle, swatch } from './practice.js';
import { runTab } from './refuge.js';
import { murmur } from './shell/ui.js';
import { sealShelf, whisperOf } from './lines.js';
import { locale, txt } from './core/i18n.js';

const tr = n => n.toLocaleString(locale());
/* Koşulun kart ve düğme metni */
export const needOf = x => (x.altin ? txt('showroom.needOf') : x.perde ? txt('showroom.needOf.2', { a: x.perde }) : x.ayna ? txt('showroom.needOf.3', { a: x.ayna }) : x.gorev ? txt('showroom.needOf.4', { a: x.gorev }) : x.kurucu ? txt('showroom.needOf.5') : x.final ? txt('showroom.needOf.6') : x.basarim ? txt('showroom.needOf.7', { a: FEATS[x.basarim].ad }) : x.magaza ? txt('showroom.needOf.9') : txt('showroom.needOf.8'));
const leftOf = (s, x, stop) => (stop === 'altin' ? txt('showroom.leftOf', { a: tr(x.altin - s.altin) }) : stop === 'gorev' ? txt('showroom.leftOf.2', { a: s.gunluk.toplam }) : stop === 'kurucu' ? txt('showroom.leftOf.3') : stop === 'final' ? txt('showroom.leftOf.4') : stop === 'al' ? txt('showroom.leftOf.5') : stop === 'basarim' ? txt('showroom.leftOf.6', { a: FEATS[x.basarim].ne }) : stop === 'magaza' ? txt('showroom.leftOf.8') : txt('showroom.leftOf.7', { a: needOf(x) }));

/* Parçanın tek satırı: nadirliği ve bonusu */
export const gradeOf = x => [rarityName(x.nadir), ...perkWords(x.bonus)].join(' • ');

export function createShowroom({ getSave, persist, audio, quality, visit, onward, onBack }) {
  function open() {
    let kind = 'iz', looked = getSave().vitrin.secili.iz, seal = ''; const screen = showShowcase({ onBack }), faces = {}, garbs = {};
    const face = id => (kind === 'unvan' ? null : faces[kind + id] ||= swatch(kind, id, 46));
    const tab = runTab(screen.canvas, quality, { getSave, more: s => ({ yer: 'vitrin', [kind]: looked, ...(seal && { giysi: ENDINGS[seal].odul.giysi[0], kilitli: seal !== s.hikaye.finalSecimi }) }), flip: screen.flip, demo: () => runStyle(screen.canvas, quality, () => ({ id: kind, tag: looked, kit() { const s = getSave(), style = styleOf(s); style[kind] = looked; return { ...gearOf(s), style }; } })) });
    visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'altin_ekonomi'));

    function show() {
      const s = getSave(), { ad, ne, liste } = SHELVES[kind], x = liste[looked], { ham, etki } = perksOf(s), stop = pieceLock(s, kind, looked), worn = s.vitrin.secili[kind] === looked;
      screen.show({
        gold: s.altin, seal: finals(s), fight: onward(s), watch: { ad: x.ad, ne: gradeOf(x), nadir: x.nadir }, rules: rules(), bonus: PERKS.filter(k => etki[k]).map(k => ({ k, text: perkWords({ [k]: etki[k] })[0], full: ham[k] >= PERK_TOP[k] })), founder: s.kurucu && kind === 'unvan', title: ad, note: ne,
        tabs: Object.entries(SHELVES).map(([id, t]) => ({ id, ad: t.ad, on: id === kind, run() { kind = id; looked = getSave().vitrin.secili[id]; seal = ''; tab.renew(); show(); } })),
        items: onShelf(s, kind).map(([id, p]) => { const lock = pieceLock(s, kind, id), mine = !lock, on = s.vitrin.secili[kind] === id; return { id, face: face(id), ad: p.ad, nadir: p.nadir, grade: gradeOf(p), premium: p.nadir === PREMIUM, need: mine ? '' : needOf(p), text: on ? txt('showroom.show.items.text') : mine ? txt('showroom.show.items.text.2') : '', price: mine ? 0 : p.altin || 0, worn: on, shut: !mine && !p.altin, on: id === looked, run: () => look(id) }; }),
        pick: { ad: x.ad, nadir: x.nadir, grade: gradeOf(x), why: worn ? txt('showroom.show.pick.why') : leftOf(s, x, stop), text: worn ? txt('showroom.show.pick.text') : stop === 'magaza' ? SOON() : x.altin ? txt('showroom.show.pick.text.2') : txt('showroom.show.pick.text.3'), price: stop === 'al' || stop === 'altin' ? x.altin : 0, off: stop !== 'al', done: worn, run: buy }
      });
    }
    /* Bonusun kuralı ve tavanı, sayfanın ? düğmesinde */
    function rules() { return [txt('showroom.rules.0'), [txt('showroom.rules.1'), perkWords(PERK_TOP).join(', ')], [txt('showroom.rules.2'), txt('showroom.rules.3')], [txt('showroom.rules.4'), txt('showroom.rules.5')]]; }
    /* Son Mühür rafı: kendi yolunun zırhı giyilir; öteki üçü yalnızca karanlık bir silüet olarak görünür. */
    function finals(s) {
      const shelf = sealShelf(s); if (!shelf) return null; const on = !!garbOf(s);
      return { ...shelf, items: shelf.items.map(x => ({ ...x, seen: seal === x.id, face: garbs[x.id] ||= likeness('kizil', 46, s.hikaye.seciliKarakter || 'alaz', { giysi: ENDINGS[x.id].odul.giysi[0] }), run() { seal = x.id; tab.demo(false); tab.renew(); tab.act('savur'); audio.play('dokun'); show(); }, use: x.on ? { text: on ? txt('showroom.items.use.text') : txt('showroom.items.use.text.2'), run() { wearGarb(getSave(), !on); persist(); audio.play(on ? 'dokun' : 'kritik'); tab.act('savur'); show(); } } : null })) };
    }
    function look(id) { looked = id; seal = ''; tab.renew(); tab.act('savur'); const s = getSave(); if (s.vitrin.secili[kind] !== id && wearPiece(s, kind, id)) { persist(); audio.play('dokun'); } show(); }
    function buy() { const s = getSave(); if (buyPiece(s, kind, looked)) { wearPiece(s, kind, looked); persist(); audio.play('altin'); tab.act('savur'); } show(); }
  }
  return { open, note: s => txt('showroom.createShowroom.note', { a: titleOf(s) }) };
}
