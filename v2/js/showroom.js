/* ============================================================================
 * showroom.js — Vitrin'in aklı: rafları ekran diline çevirir, alınan ve takılan görünüşü kayda işler.
 * Neyin nasıl açıldığı core/showcase.js'te, renkler view/styles.js'tedir. Burada satılan hiçbir şey güç vermez.
 * ==========================================================================*/
import { SHELVES, buyPiece, garbOf, onShelf, pieceLock, styleOf, titleOf, wearGarb, wearPiece } from './core/showcase.js';
import { FEATS } from './core/feats.js';
import { gearOf } from './core/gear.js';
import { showShowcase } from './shell/showcase-screen.js';
import { ENDINGS } from './core/story.js';
import { likeness, runStyle, swatch } from './practice.js';
import { runTab } from './refuge.js';
import { murmur } from './shell/ui.js';
import { sealShelf, whisperOf } from './lines.js';

const tr = n => n.toLocaleString('tr-TR');
/* Koşulun kart ve düğme metni */
export const needOf = x => (x.altin ? 'Altınla' : x.perde ? `${x.perde}. perdeyi geç` : x.ayna ? `Ayna'nın ${x.ayna}. kademesini yen` : x.gorev ? `${x.gorev} günlük görev bitir` : x.kurucu ? 'Yalnızca Kurucuların' : x.final ? 'Son Mühür' : x.basarim ? `Başarım: ${FEATS[x.basarim].ad}` : 'Baştan senin');
const leftOf = (s, x, stop) => (stop === 'altin' ? `${tr(x.altin - s.altin)} altın daha gerekiyor.` : stop === 'gorev' ? `Şimdiye kadar ${s.gunluk.toplam} görev bitirdin.` : stop === 'kurucu' ? 'Bu unvan satılmaz.' : stop === 'final' ? 'Seçilmeyen Yol. Bu kayıtta açılmaz.' : stop === 'al' ? 'Alınca hemen takılır.' : stop === 'basarim' ? `${FEATS[x.basarim].ne}. Kazanınca kendiliğinden açılır.` : `${needOf(x)}, kendiliğinden açılır.`);

export function createShowroom({ getSave, persist, audio, quality, visit, onward, onBack }) {
  function open() {
    let kind = 'iz', looked = getSave().vitrin.secili.iz, seal = ''; const screen = showShowcase({ onBack }), faces = {}, garbs = {};
    const face = id => (kind === 'unvan' ? null : faces[kind + id] ||= swatch(kind, id, 46));
    const tab = runTab(screen.canvas, quality, { getSave, more: s => ({ yer: 'vitrin', ...(kind !== 'unvan' && { [kind]: looked }), ...(seal && { giysi: ENDINGS[seal].odul.giysi[0], kilitli: seal !== s.hikaye.finalSecimi }) }), flip: screen.flip, demo: () => runStyle(screen.canvas, quality, () => ({ id: kind, tag: looked, kit() { const s = getSave(), style = styleOf(s); if (kind !== 'unvan') style[kind] = looked; return { ...gearOf(s), style }; } })) });
    visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'altin_ekonomi'));

    function show() {
      const s = getSave(), { ad, ne, liste } = SHELVES[kind], x = liste[looked], stop = pieceLock(s, kind, looked), worn = s.vitrin.secili[kind] === looked;
      screen.show({
        gold: s.altin, seal: finals(s), fight: onward(s), watch: { ad: x.ad, ne: 'Vitrin yalnızca görünüştür: hasarına, canına ve hızına dokunmaz.' }, founder: s.kurucu && kind === 'unvan', title: ad, note: ne,
        tabs: Object.entries(SHELVES).map(([id, t]) => ({ id, ad: t.ad, on: id === kind, run() { kind = id; looked = getSave().vitrin.secili[id]; seal = ''; tab.renew(); show(); } })),
        items: onShelf(s, kind).map(([id, p]) => { const lock = pieceLock(s, kind, id), mine = !lock, on = s.vitrin.secili[kind] === id; return { id, face: face(id), ad: p.ad, need: needOf(p), text: on ? 'Takılı' : mine ? 'Senin' : '', price: mine ? 0 : p.altin || 0, worn: on, shut: !mine && !p.altin, on: id === looked, run: () => look(id) }; }),
        pick: { ad: x.ad, why: worn ? 'Takılı.' : leftOf(s, x, stop), text: worn ? 'Takılı' : x.altin ? 'Al ve Tak' : 'Kilitli', price: stop === 'al' || stop === 'altin' ? x.altin : 0, off: stop !== 'al', done: worn, run: buy }
      });
    }
    /* Son Mühür rafı: kendi yolunun zırhı giyilir; öteki üçü yalnızca karanlık bir silüet olarak görünür. */
    function finals(s) {
      const shelf = sealShelf(s); if (!shelf) return null; const on = !!garbOf(s);
      return { ...shelf, items: shelf.items.map(x => ({ ...x, seen: seal === x.id, face: garbs[x.id] ||= likeness('kizil', 46, s.hikaye.seciliKarakter || 'alaz', { giysi: ENDINGS[x.id].odul.giysi[0] }), run() { seal = x.id; tab.demo(false); tab.renew(); tab.act('savur'); audio.play('dokun'); show(); }, use: x.on ? { text: on ? 'Çıkar' : 'Giy', run() { wearGarb(getSave(), !on); persist(); audio.play(on ? 'dokun' : 'kritik'); tab.act('savur'); show(); } } : null })) };
    }
    function look(id) { looked = id; seal = ''; tab.renew(); tab.act('savur'); const s = getSave(); if (s.vitrin.secili[kind] !== id && wearPiece(s, kind, id)) { persist(); audio.play('dokun'); } show(); }
    function buy() { const s = getSave(); if (buyPiece(s, kind, looked)) { wearPiece(s, kind, looked); persist(); audio.play('altin'); tab.act('savur'); } show(); }
  }
  return { open, note: s => `Unvanın: ${titleOf(s)}` };
}
