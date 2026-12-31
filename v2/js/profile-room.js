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

const tr = n => (n < 1e6 ? n.toLocaleString('tr-TR') : formatBig(n));
const span = sec => { const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60; return h ? `${tr(h)} sa ${m} dk` : `${m} dk`; };

/* Kayıt yazılmadan hemen önce sorulur: açılan başarımların bant metinleri. */
export const freshFeats = save => earnFeats(save).map(id => { const x = featView(save, id); return { ad: x.ad, puan: FEATS[id].puan, unvan: x.unvan }; });

export function createProfileRoom({ getSave, persist, audio, quality, visit, onBack }) {
  function open(at = 'kart') {
    let tab = at, list = ''; const screen = showProfile({ onBack }), scene = runTab(screen.canvas, quality, { getSave, more: () => ({ yer: 'kostum' }) }); visit(show, scene.stop); show();
    function show() {
      const s = getSave(), p = buildPlayerProfile(s), dene = worn(), flip = k => () => { list = list === k ? '' : k; show(); };
      screen.show({
        score: `${tr(p.basarim.puan)} puan`, frame: dene?.cerceve || p.cerceve.id, name: p.ad || 'İsimsiz', emblem: p.muhur, title: { ad: dene?.unvan || p.unvan.ad, on: list === 'unvan', run: flip('unvan') }, frameName: { ad: dene?.cerceve ? FRAMES[dene.cerceve].ad : p.cerceve.ad, on: list === 'cerceve', run: flip('cerceve') },
        online: { ready: p.online.hazir, text: p.online.hazir ? `Online'a hazır • ${SOON}` : `Online için Bölüm ${p.online.of}: ${p.online.bolum} / ${p.online.of}` }, final: p.final && { ico: p.final.rozet, ad: p.final.ad, renk: p.final.renk },
        list: list === 'unvan' ? titles(s) : list === 'cerceve' ? frames(s) : null, tabs: [['kart', 'Profil'], ['karne', 'Bilek Karnesi'], ['basarim', 'Başarımlar']].map(([id, ad]) => ({ id, ad, on: id === tab, run() { tab = id; list = ''; show(); } })), body: BODY[tab](s, p)
      });
    }
    const choose = ok => { if (!ok) return; persist(); audio.play('dokun'); list = ''; show(); };
    function titles(s) {
      return { title: 'Unvanını seç', items: onShelf(s, 'unvan').map(([id, x]) => { const lock = pieceLock(s, 'unvan', id); return { id, ad: x.ad, need: lock ? needOf(x) : s.vitrin.secili.unvan === id ? 'Takılı' : 'Senin', on: s.vitrin.secili.unvan === id, off: !!lock, run: () => (lock ? toast(`${x.ad}: ${needOf(x)}.`) : choose(wearPiece(getSave(), 'unvan', id))) }; }).sort((a, b) => a.off - b.off) };
    }
    function frames(s) {
      return { title: 'Çerçeveni seç', items: Object.entries(FRAMES).map(([id, x]) => { const mine = frameOwned(s, id), now = buildPlayerProfile(s).cerceve.id === id; return { id, ad: x.ad, need: now ? 'Takılı' : mine ? 'Senin' : x.kurucu ? 'Yalnızca Kurucuların' : `Mağaza • ${SOON}`, on: now, off: !mine, run: () => (mine ? choose(setFrame(getSave(), id)) : toast(`${x.ad} henüz alınamıyor.`)) }; }) };
    }
  }
  const BODY = {
    kart(s, p) {
      const { savas: w } = p;
      return { kind: 'kart', groups: [
        { ad: 'Yolculuk', rows: [['En ileri bölüm', `${p.bolum.en} / ${p.bolum.of}`], p.kitap === 2 && ['Aktif kitap', 'İkinci Kitap', true], p.ani && ['Anı Kırığı', `${p.ani.var} / ${p.ani.of}`], [`${p.ocak.ad} seviyesi`, `${p.ocak.en} (toplam ${p.ocak.seviye})`], ['Başarım puanı', `${tr(p.basarim.puan)}`], ['Oynama süresi', span(w.sure)]].filter(Boolean) },
        { ad: 'Savaş', rows: [['Zafer / Yenilgi', `${tr(w.zafer)} / ${tr(w.yenilgi)}`], ['Kazanma oranı', w.zafer + w.yenilgi ? `%${w.oran}` : '–'], ['Büyük boss', tr(w.buyukBoss)], ['Hasarsız zafer', tr(w.lekesiz)], ['En uzun seri', tr(w.enSeri)], ['Ayna zaferi', tr(w.ayna)], ['Oyun tarzı', p.bilek.ad || 'Okunuyor']] },
        ...(p.sonsuz ? [{ ad: GROUPS.cember.ad, rows: [['En yüksek dalga', formatBig(p.sonsuz.dalga), true], ['Yenilen Sonsuz Boss', formatBig(p.sonsuz.boss)]] }] : [])
      ] };
    },
    karne: s => ({ kind: 'karne', wrist: readWrist(s) }),
    basarim(s, p) {
      const { acik, of, puan } = p.basarim;
      return { kind: 'basarim', sum: { title: `${acik} / ${of} başarım`, now: acik, of, text: `${tr(puan)} başarım puanı topladın.` }, groups: Object.entries(GROUPS).map(([id, g]) => { const items = FEAT_IDS.filter(f => FEATS[f].grup === id).map(f => featView(s, f)), shut = !groupShown(s, id); return { id, ad: shut ? MASK : g.ad, ico: shut ? 'kilit' : g.ico, shut, count: shut ? '' : `${items.filter(x => x.done).length} / ${items.length}`, items }; }) };
    }
  };
  return { open };
}
