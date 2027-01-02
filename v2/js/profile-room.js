/* ============================================================================
 * profile-room.js — Oyuncu Profili'nin aklı: core/profile.js'in verdiğini ekran diline çevirir; rozet, unvan, çerçeve ve görünüm seçimini kayda işler,
 * yeni başarımı banda yollar. Neyin görünmediğine (İkinci Kitap, final, Sonsuz Çember) çekirdek karar verir; burada ikinci bir kural yoktur.
 * ==========================================================================*/
import { buildPlayerProfile, rivalCard } from './core/profile.js';
import { readWrist } from './core/wrist.js';
import { FEATS, FEAT_IDS, GROUPS, MASK, badgeRank, earnFeats, featView, fillBadges, groupShown, setBadge } from './core/feats.js';
import { FRAMES, SOON, frameOwned, setFrame } from './core/goods.js';
import { SHELVES, onShelf, pieceLock, wearPiece } from './core/showcase.js';
import { COSTUMES, isCostume } from './core/costumes.js';
import { OUTFITS, SHELF, lookName, outfitLock, ownsLook, pinLook, sealGarb } from './core/outfits.js';
import { formatBig } from './core/big.js';
import { likeness, swatch } from './practice.js';
import { showProfile } from './shell/profile-screen.js';
import { toast } from './shell/ui.js';
import { runTab } from './refuge.js';
import { gradeOf, needOf } from './showroom.js';
import { worn } from './fitting.js';
import { locale, percent, txt } from './core/i18n.js';

const tr = n => (n < 1e6 ? n.toLocaleString(locale()) : formatBig(n));
const span = sec => { const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60; return h ? txt('profileRoom.span', { a: tr(h), m }) : txt('profileRoom.span.2', { m }); };
/* Rozetin ve oyun tarzının simgesi (shell/icons.js); yeni başarım kendi simgesi yazılana kadar kategorisininkini taşır. */
const BADGE = Object.freeze({
  ilkKapi: 'yol', cukur: 'dag', yariYol: 'yon', kapi500: 'korkirigi', yuzlesme: 'kafa', taht: 'kurucu', anilar: 'kitap', muhur: 'muhurtasi', lekesiz1: 'tuy', lekesiz10: 'muska', lekesiz50: 'zirh', devLekesiz: 'hedef', pasif5: 'cark', tehlike25: 'atil', ayna1: 'ayna', ayna25: 'kirik', seri25: 'simsek', dev10: 'kafa',
  demir10: 'ors', demirTam: 'kilic', yuvalar: 'run', gardirop: 'kostum', gunler: 'gorev', yasakOcak: 'kor', ocakDip: 'oz', uyanis: 'ulti', asim: 'tilsim', yeminEvrimi: 'yargi', tas1: 'muhurtasi', dalga25: 'girdap', dalga50: 'sonsuz', dalga100: 'dongu', tassiz30: 'terazi', yalniz: 'kan', bitirici500: 'balcak', kacis200: 'nefes', bilekRuzgar: 'don', bilekSogukkan: 'ayaz', bilekZincir: 'bag', uzunGece: 'siginak'
});
const TEMPER = Object.freeze({ hayalet: 'atil', kasirga: 'don', ucMenzil: 'hedef', bitirici: 'kilic', yargic: 'yargi', firtina: 'firtina', ritim: 'cark', golge: 'kostum', stratejist: 'terazi', kaya: 'dag', vurkac: 'simsek', fitil: 'kor', dengeli: 'yon' });
const medal = (id, ad = FEATS[id].ad) => ({ id, ad, ico: BADGE[id] || GROUPS[FEATS[id].grup].ico, maden: badgeRank(id) });

/* Kayıt yazılmadan hemen önce sorulur: açılan başarımların bant metinleri. */
export const freshFeats = save => earnFeats(save).map(id => { const x = featView(save, id); return { ad: x.ad, puan: FEATS[id].puan, unvan: x.unvan }; });

export function createProfileRoom({ getSave, persist, audio, quality, visit, onBack }) {
  function open(at = 'kart') {
    /* edit: açık düzenleme sayfası • slot: rozetin konacağı yuva • rival: kart rakibin gözüyle duruyor */
    let tab = at, edit = '', slot = 0, rival = false; const arts = {}, back = () => { if (rival) view(false); else onBack(); }, screen = showProfile({ onBack: back });
    const scene = runTab(screen.canvas, quality, { getSave, more: s => ({ yer: 'vitrin', yalniz: true, ...(rival && stageOf(rivalCard(s))) }) });
    /* Aynı resim kartta ve masada birlikte durur; tek tuval iki yere konamadığından yeri de anahtardadır. */
    const face = (kind, id, at = 'kart') => arts[at + kind + id] ||= kind === 'giysi' ? likeness(isCostume(id) ? id : 'kizil', 46, getSave().hikaye.seciliKarakter || 'alaz', isCostume(id) ? {} : { giysi: id }) : swatch(kind, id, 40);
    function view(on) { rival = on; edit = ''; scene.act('savur'); show(); screen.top(); }
    function turn(id, n = slot) { slot = n; edit = id; show(); screen.reveal(); }
    function show() {
      const s = getSave(), p = buildPlayerProfile(s), dene = worn(), card = rival ? rivalCard(s) : null, parts = card || { ...p.parca, gorunum: p.gorunum.id };
      screen.show({
        score: txt('profileRoom.open.show.score', { a: tr(p.basarim.puan) }), frame: dene?.cerceve || p.cerceve.id, name: p.ad || txt('profileRoom.open.show.name'), emblem: p.muhur, final: p.final && { ico: p.final.rozet, ad: p.final.ad, renk: p.final.renk },
        title: { ad: dene?.unvan || p.unvan.ad, on: edit === 'unvan', run: () => turn('unvan') },
        badges: card ? card.rozet.map(x => medal(x.id, x.ad)) : s.sicil.rozet.map((id, i) => ({ k: `rozet-${i}`, ...(p.rozet[i] ? medal(id) : { ad: txt('profileRoom.show.badges.bos'), ico: 'arti', empty: true }), on: edit === 'rozet' && slot === i, run: () => turn('rozet', i) })),
        wears: [[txt('profileRoom.show.wears.0'), face('giysi', parts.gorunum), lookName(parts.gorunum)], ...[['iz', txt('profileRoom.show.wears.1')], ['parilti', txt('profileRoom.show.wears.2')], ['amblem', txt('profileRoom.show.wears.3')]].map(([kind, ad]) => [ad, face(kind, parts[kind]), SHELVES[kind].liste[parts[kind]].ad])],
        online: { ready: p.online.hazir, text: p.online.hazir ? txt('profileRoom.show.online.text', { SOON: SOON() }) : txt('profileRoom.show.online.text.2', { a: p.online.of, b: p.online.bolum, c: p.online.of }) },
        edit: { on: !!edit, run: () => (edit ? shut() : turn('rozet', Math.max(0, s.sicil.rozet.indexOf('')))) }, view: { run: () => view(!rival) }, rival: card && duelCard(card),
        desk: edit ? { title: txt('profileRoom.show.desk.title'), tabs: [['rozet', txt('profileRoom.show.desk.0')], ['unvan', txt('profileRoom.show.desk.1')], ['cerceve', txt('profileRoom.show.desk.2')], ['gorunum', txt('profileRoom.show.desk.3')]].map(([id, ad]) => ({ id, ad, on: id === edit, run: () => turn(id) })), ...DESK[edit](s), shut } : null,
        tabs: [['kart', txt('profileRoom.tabs.0.1')], ['karne', txt('profileRoom.tabs.1.1')], ['basarim', txt('profileRoom.tabs.2.1')]].map(([id, ad]) => ({ id, ad, on: id === tab, run() { tab = id; show(); } })), body: BODY[tab](s, p, id => { tab = id; show(); })
      });
    }
    function shut() { edit = ''; show(); }
    const choose = ok => { if (!ok) return; persist(); audio.play('dokun'); scene.act('savur'); show(); };
    const DESK = {
      rozet(s) {
        const { rozet, acik } = s.sicil, put = id => { const r = getSave().sicil.rozet, here = r[slot] === id; if (!setBadge(getSave(), slot, here ? '' : id)) return; if (!here && r.includes('')) slot = r.indexOf(''); choose(true); };
        return {
          note: acik.length ? txt('profileRoom.rozet.note') : txt('profileRoom.rozet.note.2'), slots: rozet.map((id, i) => ({ k: `yuva-${i}`, ...(id ? medal(id) : { ad: txt('profileRoom.rozet.slots', { n: i + 1 }), ico: 'arti', empty: true }), on: i === slot, run() { slot = i; show(); } })), fill: acik.length ? { text: txt('profileRoom.rozet.fill'), run: () => choose(fillBadges(getSave())) } : null,
          items: [...acik].sort((a, b) => FEATS[b].puan - FEATS[a].puan).map(id => { const at = rozet.indexOf(id); return { ...medal(id), need: at >= 0 ? txt('profileRoom.rozet.items.need', { n: at + 1 }) : txt('profileRoom.open.show.score', { a: FEATS[id].puan }), on: at >= 0, run: () => put(id) }; })
        };
      },
      unvan: s => ({ note: txt('profileRoom.unvan.note'), items: onShelf(s, 'unvan').map(([id, x]) => { const lock = pieceLock(s, 'unvan', id); return { id, ad: x.ad, nadir: x.nadir, need: lock ? needOf(x) : gradeOf(x), on: s.vitrin.secili.unvan === id, off: !!lock, run: () => (lock ? toast(`${x.ad}: ${needOf(x)}.`) : choose(wearPiece(getSave(), 'unvan', id))) }; }).sort((a, b) => a.off - b.off) }),
      cerceve: s => ({ items: Object.entries(FRAMES).map(([id, x]) => { const mine = frameOwned(s, id), now = buildPlayerProfile(s).cerceve.id === id; return { id, ad: x.ad, frame: id, need: now ? txt('profileRoom.frames.items.need') : mine ? txt('profileRoom.frames.items.need.2') : x.kurucu ? txt('profileRoom.frames.items.need.3') : txt('profileRoom.frames.items.need.4', { SOON: SOON() }), on: now, off: !mine, run: () => (mine ? choose(setFrame(getSave(), id)) : toast(txt('profileRoom.frames.items.run', { a: x.ad }))) }; }) }),
      /* "En son giydiğin" sabitlemeyi çözer. Seçilmemiş finallerin zırhı hiç yazılmaz. */
      gorunum(s) {
        const { sabit } = s.kostum.gorunum, mine = id => ownsLook(s, id), seal = sealGarb(s), need = id => (mine(id) ? (isCostume(id) ? txt('profileRoom.gorunum.guc') : txt('profileRoom.gorunum.kozmetik')) : outfitLock(s, id) === 'magaza' ? txt('profileRoom.frames.items.need.4', { SOON: SOON() }) : featView(s, OUTFITS[id].basarim).ne);
        return { note: txt('profileRoom.gorunum.note'), items: [{ id: 'son', ad: txt('profileRoom.gorunum.son'), need: txt('profileRoom.gorunum.son.ne'), on: !sabit, run: () => choose(!!sabit && pinLook(getSave(), sabit)) }, ...[...Object.keys(COSTUMES).filter(mine), ...(seal ? [seal] : []), ...SHELF].map(id => ({ id, ad: lookName(id), face: face('giysi', id, 'masa'), need: need(id), on: sabit === id, off: !mine(id), run: () => (mine(id) ? choose(sabit !== id && pinLook(getSave(), id)) : toast(`${lookName(id)}: ${need(id)}.`)) })).sort((a, b) => a.off - b.off)] };
      }
    };
    visit(show, scene.stop, true, back); show();
  }
  /* Sahnedeki kahraman da paketten giyinir: rakibin göreceği ne eksik ne fazladır. */
  const stageOf = c => ({ who: c.kahraman, tarz: c.kostum, giysi: c.gorunum === c.kostum ? '' : c.gorunum, iz: c.iz, parilti: c.parilti, amblem: c.amblem });
  const rate = w => (w.zafer + w.yenilgi ? percent(w.oran) : '–');
  const duelCard = c => ({ style: c.tarz ? { ico: TEMPER[c.tarz.id] || 'yon', ad: c.tarz.ad } : null, facts: [
    { ico: 'yol', ton: 'altin', ad: txt('profileRoom.rows.0.0'), sayi: String(c.bolum) }, { ico: 'kilic', ton: 'yesil', ad: txt('profileRoom.rows.1.0.2'), sayi: rate(c) }, c.dalga ? { ico: 'sonsuz', ton: 'mor', ad: txt('profileRoom.rows.0.0.3'), sayi: formatBig(c.dalga) } : { ico: 'simsek', ton: 'kor', ad: txt('profileRoom.rows.4.0.2'), sayi: tr(c.seri) }, { ico: 'ayna', ton: 'buz', ad: txt('profileRoom.rows.5.0.2'), sayi: tr(c.ayna) }
  ] });
  const BODY = {
    kart(s, p, go) {
      const { savas: w, sonsuz: e, bilek: b } = p, fights = w.zafer + w.yenilgi, wrist = readWrist(s);
      return { kind: 'kart',
        style: { ico: b.hazir ? TEMPER[b.tarz] || 'yon' : 'hedef', label: txt('profileRoom.rows.6.0'), ad: b.ad || txt('profileRoom.rows.6.1'), soz: b.soz, ready: b.hazir, now: wrist.oda, of: wrist.of, tags: wrist.baskin.map(id => wrist.satirlar.find(x => x.id === id)).map(x => `${x.ad} ${percent(x.yuzde)}`), run: () => go('karne') },
        big: [
          { ico: 'yol', ton: 'altin', ad: txt('profileRoom.rows.0.0'), sayi: String(p.bolum.en), of: ` / ${p.bolum.of}`, bar: [p.bolum.en, p.bolum.of], alt: p.kitap === 2 ? txt('profileRoom.rows.1.1') : '' },
          { ico: 'kilic', ton: 'yesil', ad: txt('profileRoom.rows.1.0.2'), sayi: fights ? percent(w.oran) : '–', bar: [w.zafer, Math.max(1, fights)], alt: txt('profileRoom.big.oran', { a: tr(w.zafer), b: tr(w.yenilgi) }) },
          e && { ico: 'sonsuz', ton: 'mor', ad: txt('profileRoom.rows.0.0.3'), sayi: formatBig(e.dalga), alt: txt('profileRoom.big.dalga', { a: formatBig(e.boss) }) }
        ].filter(Boolean),
        groups: [
          { ad: txt('profileRoom.groups.1.ad'), rows: [{ ico: 'kafa', ton: 'kizil', ad: txt('profileRoom.rows.2.0.2'), sayi: tr(w.buyukBoss) }, { ico: 'muska', ton: 'buz', ad: txt('profileRoom.rows.3.0.2'), sayi: tr(w.lekesiz) }, { ico: 'simsek', ton: 'kor', ad: txt('profileRoom.rows.4.0.2'), sayi: tr(w.enSeri) }, { ico: 'ayna', ton: 'mor', ad: txt('profileRoom.rows.5.0.2'), sayi: tr(w.ayna) }] },
          { ad: txt('profileRoom.groups.0.ad'), rows: [{ ico: 'usta', ton: 'altin', ad: txt('profileRoom.rows.4.0'), sayi: tr(p.basarim.puan) }, p.ani && { ico: 'kitap', ton: 'mor', ad: txt('profileRoom.rows.2.0'), sayi: `${p.ani.var} / ${p.ani.of}` }, { ico: 'ors', ton: 'kor', ad: txt('profileRoom.rows.3.0', { a: p.ocak.ad }), sayi: String(p.ocak.en), alt: txt('profileRoom.rows.3.1', { b: p.ocak.seviye }) }, { ico: 'dongu', ton: 'buz', ad: txt('profileRoom.rows.5.0'), sayi: span(w.sure) }].filter(Boolean) }
        ] };
    },
    karne: s => ({ kind: 'karne', wrist: readWrist(s) }),
    basarim(s, p) {
      const { acik, of, puan } = p.basarim;
      return { kind: 'basarim', sum: { title: txt('profileRoom.basarim.sum.title', { acik, of }), now: acik, of, text: txt('profileRoom.basarim.sum.text', { a: tr(puan) }) }, groups: Object.entries(GROUPS).map(([id, g]) => { const items = FEAT_IDS.filter(f => FEATS[f].grup === id).map(f => featView(s, f)), shut = !groupShown(s, id); return { id, ad: shut ? MASK : g.ad, ico: shut ? 'kilit' : g.ico, shut, count: shut ? '' : `${items.filter(x => x.done).length} / ${items.length}`, items: items.map(x => ({ ...x, medal: x.done ? medal(x.id, x.ad) : null })) }; }) };
    }
  };
  return { open };
}
