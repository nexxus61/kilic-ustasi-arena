/* ============================================================================
 * profile-room.js — Oyuncu Profili'nin aklı: core/profile.js'in verdiğini ekran diline çevirir, unvan ve çerçeve seçimini kayda işler, yeni başarımı banda yollar.
 * Neyin görünmediğine (İkinci Kitap, final, Sonsuz Çember) çekirdek karar verir; burada ikinci bir kural yoktur.
 * ==========================================================================*/
import { buildPlayerProfile } from './core/profile.js';
import { readWrist } from './core/wrist.js';
import { FEATS, FEAT_IDS, GROUPS, MASK, earnFeats, featView, groupShown } from './core/feats.js';
import { FRAMES, SOON, frameOwned, setFrame } from './core/goods.js';
import { onShelf, pieceLock, wearPiece } from './core/showcase.js';
import { formatBig } from './core/big.js';
import { showProfile } from './shell/profile-screen.js';
import { toast } from './shell/ui.js';
import { runTab } from './refuge.js';
import { needOf } from './showroom.js';
import { worn } from './fitting.js';
import { locale, percent, txt } from './core/i18n.js';

const tr = n => (n < 1e6 ? n.toLocaleString(locale()) : formatBig(n));
const span = sec => { const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60; return h ? txt('profileRoom.span', { a: tr(h), m }) : txt('profileRoom.span.2', { m }); };

/* Kayıt yazılmadan hemen önce sorulur: açılan başarımların bant metinleri. */
export const freshFeats = save => earnFeats(save).map(id => { const x = featView(save, id); return { ad: x.ad, puan: FEATS[id].puan, unvan: x.unvan }; });

export function createProfileRoom({ getSave, persist, audio, quality, visit, onBack }) {
  function open(at = 'kart') {
    let tab = at, list = ''; const screen = showProfile({ onBack }), scene = runTab(screen.canvas, quality, { getSave, more: () => ({ yer: 'kostum' }) }); visit(show, scene.stop); show();
    function show() {
      const s = getSave(), p = buildPlayerProfile(s), dene = worn(), flip = k => () => { list = list === k ? '' : k; show(); };
      screen.show({
        score: txt('profileRoom.open.show.score', { a: tr(p.basarim.puan) }), frame: dene?.cerceve || p.cerceve.id, name: p.ad || txt('profileRoom.open.show.name'), emblem: p.muhur, title: { ad: dene?.unvan || p.unvan.ad, on: list === 'unvan', run: flip('unvan') }, frameName: { ad: dene?.cerceve ? FRAMES[dene.cerceve].ad : p.cerceve.ad, on: list === 'cerceve', run: flip('cerceve') },
        online: { ready: p.online.hazir, text: p.online.hazir ? txt('profileRoom.show.online.text', { SOON: SOON() }) : txt('profileRoom.show.online.text.2', { a: p.online.of, b: p.online.bolum, c: p.online.of }) }, final: p.final && { ico: p.final.rozet, ad: p.final.ad, renk: p.final.renk },
        list: list === 'unvan' ? titles(s) : list === 'cerceve' ? frames(s) : null, tabs: [['kart', txt('profileRoom.tabs.0.1')], ['karne', txt('profileRoom.tabs.1.1')], ['basarim', txt('profileRoom.tabs.2.1')]].map(([id, ad]) => ({ id, ad, on: id === tab, run() { tab = id; list = ''; show(); } })), body: BODY[tab](s, p)
      });
    }
    const choose = ok => { if (!ok) return; persist(); audio.play('dokun'); list = ''; show(); };
    function titles(s) {
      return { title: txt('profileRoom.open.titles.title'), items: onShelf(s, 'unvan').map(([id, x]) => { const lock = pieceLock(s, 'unvan', id); return { id, ad: x.ad, need: lock ? needOf(x) : s.vitrin.secili.unvan === id ? txt('profileRoom.titles.items.need') : txt('profileRoom.titles.items.need.2'), on: s.vitrin.secili.unvan === id, off: !!lock, run: () => (lock ? toast(`${x.ad}: ${needOf(x)}.`) : choose(wearPiece(getSave(), 'unvan', id))) }; }).sort((a, b) => a.off - b.off) };
    }
    function frames(s) {
      return { title: txt('profileRoom.open.frames.title'), items: Object.entries(FRAMES).map(([id, x]) => { const mine = frameOwned(s, id), now = buildPlayerProfile(s).cerceve.id === id; return { id, ad: x.ad, need: now ? txt('profileRoom.frames.items.need') : mine ? txt('profileRoom.frames.items.need.2') : x.kurucu ? txt('profileRoom.frames.items.need.3') : txt('profileRoom.frames.items.need.4', { SOON: SOON() }), on: now, off: !mine, run: () => (mine ? choose(setFrame(getSave(), id)) : toast(txt('profileRoom.frames.items.run', { a: x.ad }))) }; }) };
    }
  }
  const BODY = {
    kart(s, p) {
      const { savas: w } = p;
      return { kind: 'kart', groups: [
        { ad: txt('profileRoom.groups.0.ad'), rows: [[txt('profileRoom.rows.0.0'), `${p.bolum.en} / ${p.bolum.of}`], p.kitap === 2 && [txt('profileRoom.rows.1.0'), txt('profileRoom.rows.1.1'), true], p.ani && [txt('profileRoom.rows.2.0'), `${p.ani.var} / ${p.ani.of}`], [txt('profileRoom.rows.3.0', { a: p.ocak.ad }), txt('profileRoom.rows.3.1', { a: p.ocak.en, b: p.ocak.seviye })], [txt('profileRoom.rows.4.0'), `${tr(p.basarim.puan)}`], [txt('profileRoom.rows.5.0'), span(w.sure)]].filter(Boolean) },
        { ad: txt('profileRoom.groups.1.ad'), rows: [[txt('profileRoom.rows.0.0.2'), `${tr(w.zafer)} / ${tr(w.yenilgi)}`], [txt('profileRoom.rows.1.0.2'), w.zafer + w.yenilgi ? percent(w.oran) : '–'], [txt('profileRoom.rows.2.0.2'), tr(w.buyukBoss)], [txt('profileRoom.rows.3.0.2'), tr(w.lekesiz)], [txt('profileRoom.rows.4.0.2'), tr(w.enSeri)], [txt('profileRoom.rows.5.0.2'), tr(w.ayna)], [txt('profileRoom.rows.6.0'), p.bilek.ad || txt('profileRoom.rows.6.1')]] },
        ...(p.sonsuz ? [{ ad: GROUPS.cember.ad, rows: [[txt('profileRoom.rows.0.0.3'), formatBig(p.sonsuz.dalga), true], [txt('profileRoom.rows.1.0.3'), formatBig(p.sonsuz.boss)]] }] : [])
      ] };
    },
    karne: s => ({ kind: 'karne', wrist: readWrist(s) }),
    basarim(s, p) {
      const { acik, of, puan } = p.basarim;
      return { kind: 'basarim', sum: { title: txt('profileRoom.basarim.sum.title', { acik, of }), now: acik, of, text: txt('profileRoom.basarim.sum.text', { a: tr(puan) }) }, groups: Object.entries(GROUPS).map(([id, g]) => { const items = FEAT_IDS.filter(f => FEATS[f].grup === id).map(f => featView(s, f)), shut = !groupShown(s, id); return { id, ad: shut ? MASK : g.ad, ico: shut ? 'kilit' : g.ico, shut, count: shut ? '' : `${items.filter(x => x.done).length} / ${items.length}`, items }; }) };
    }
  };
  return { open };
}
