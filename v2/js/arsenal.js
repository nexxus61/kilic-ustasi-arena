/* ============================================================================
 * arsenal.js — Rünler ile Tılsım ve Ulti sayfaları: hangi savuruşa hangi element, hangi tılsım, hangi ulti. Kuralların sayılarını
 * ekran metnine çevirir, seçimi kayda işler.
 * ==========================================================================*/
import { HERO, TRAPS } from './core/tuning.js';
import { gearOf, plainOf } from './core/gear.js';
import { buy, passed } from './core/unlock.js';
import { ELEMENTS, REACTIONS, SLOTS, TRAP_RUNE, activeRunes, reachable, reactionOf, runeLock, setRune, slotOpen } from './core/runes.js';
import { CHARMS, CHARM_SLOTS, charmLock, charmSlotOpen, setCharm } from './core/charms.js';
import { RANK, ULTIS, powerOf, raiseUlti, rankBlocked, setUlti, ultiLock } from './core/ulti.js';
import { oathText, whisperOf } from './lines.js';
import { murmur } from './shell/ui.js';
import { showRunes } from './shell/rune-screen.js';
import { showBoons } from './shell/boon-screen.js';
import { RANK_AT, RANKS, WAKES, awakeBlocked, awakeOpen, awaken } from './core/awaken.js';
import { portrait, runBoon, runRune } from './practice.js';
import { runTab, vowOf } from './refuge.js';
import { locale, txt } from './core/i18n.js';

const tr = n => n.toLocaleString(locale());
const RISE = { get firtina() { return txt('arsenal.firtina'); }, get yargi() { return txt('arsenal.yargi'); }, get siginak() { return txt('arsenal.siginak'); } }; // yükseltmenin işi
const slotName = (kit, i) => (i < 2 ? txt('arsenal.slotName', { a: i + 1 }) : kit.yuva.includes(i) ? txt('arsenal.slotName.2') : txt('arsenal.slotName.3')); // iki vuruşluk zincirde üçüncü yuva yalnızca DÖN'ündür
const CAPS = () => txt('arsenal.CAPS', { a: HERO.heal * 100, b: HERO.shield * 100 });
const priced = lock => lock === 'al' || lock === 'altin', short = (s, price, para = 'altin') => txt('arsenal.short', { a: tr(price - s[para]), b: para === 'altin' ? txt('arsenal.short.2') : txt('arsenal.short.3') });

/* 501'den sonraki kademe satırı (awaken.js): üç sütunda da aynı görünür. Kapı geçilmeden yoktur. */
export function wakeRow(s, kol, id, run) {
  if (!awakeOpen(s)) return null;
  const w = WAKES[kol], n = w.of(s)[id], stop = awakeBlocked(s, kol, id), end = n >= RANKS, { ad } = w.liste[id], ne = k => w.liste[id].ne(k, s.hikaye.seciliKarakter);
  const why = end ? txt('arsenal.wakeRow.why') : stop === 'kilit' ? txt('arsenal.wakeRow.why.2') : stop === 'yol' ? txt('arsenal.wakeRow.why.3', { a: RANK_AT[n] + 1 }) : stop === 'altin' ? short(s, w.altin[n]) : stop === 'kirik' ? short(s, w.kirik[n], 'kirik') : n ? txt('arsenal.wakeRow.why.4', { a: ne(n) }) : txt('arsenal.wakeRow.why.5');
  return { k: `uyanis-${kol}`, ad, steps: Array.from({ length: RANKS }, (_, i) => i < n), ne: ne(Math.max(0, n - 1)), why, text: end ? txt('arsenal.wakeRow.text') : n ? txt('arsenal.wakeRow.text.2') : txt('arsenal.wakeRow.text.3'), price: end ? 0 : w.kirik[n], gold: end ? 0 : w.altin[n], shard: true, off: !!stop, done: end, run };
}

/* Uyanışın ? düğmesindeki karşılığı: bugünkü kademenin tam kuralı */
export const wakeRules = (s, kol, id) => { if (!awakeOpen(s)) return []; const w = WAKES[kol]; return [[w.ad], txt('arsenal.wakeRules'), [w.liste[id].ad, w.liste[id].tam(Math.max(0, w.of(s)[id] - 1), s.hikaye.seciliKarakter)]]; };
const told = table => Object.values(table).map(x => [x.ad, x.tam]), power = () => [txt('workshop.forgeRules.guc'), txt('workshop.forgeRules.guc.2')];

/* Listenin bir satırı: tılsım veya ulti */
const row = (table, id, lock, worn, on, run) => ({ id, ad: table[id].ad, ne: table[id].ne, lock, price: table[id].altin, worn, on, run, text: lock === 'yol' ? txt('arsenal.row.text', { a: table[id].perde }) : worn ? txt('arsenal.row.text.2') : txt('arsenal.row.text.3') });
/* Seçilenin düğmesi. open: takılacak yer açık mı • worn: şu an takılı mı */
function offer(s, x, lock, open, worn, run) {
  const shut = !open || lock === 'yol';
  return { ad: x.ad, ne: x.ne, price: priced(lock) ? x.altin : 0, off: shut || lock === 'altin', quiet: worn, text: shut ? txt('arsenal.offer.text') : lock ? txt('arsenal.offer.text.2') : worn ? txt('arsenal.offer.text.3') : txt('arsenal.offer.text.4'), state: lock ? txt('arsenal.offer.state') : worn ? txt('arsenal.offer.state.2') : txt('arsenal.offer.state.3'), why: lock === 'yol' ? txt('arsenal.offer.why', { a: x.perde, b: x.altin ? txt('arsenal.offer.why.2') : txt('arsenal.offer.why.3') }) : lock === 'altin' ? short(s, x.altin) : '', run };
}

/* visit(yenile, durdur): sayfayı lobiye tanıtır • onward(kayıt): savaşa dönüş düğmesi { text, run } • onBack(): menü */
export function createArsenal({ getSave, persist, audio, quality, visit, onward, onBack }) {
  /* ==================== RÜNLER ==================== */
  const emptySlot = s => s.runler.yuva.findIndex((id, i) => !id && slotOpen(s, i)), onSale = s => Object.keys(ELEMENTS).filter(id => runeLock(s, id) === 'al').length;
  function openRunes() {
    const s0 = getSave(), faces = Object.keys(TRAP_RUNE).map(kind => ({ face: portrait(kind, 40), ad: TRAPS[kind].ad, el: TRAP_RUNE[kind], elAd: ELEMENTS[TRAP_RUNE[kind]].ad }));
    let slot = Math.max(0, emptySlot(s0)), looked = s0.runler.yuva[slot] || Object.keys(ELEMENTS).find(id => runeLock(s0, id) === 'al') || 'kor', watched = reachable(activeRunes(s0))[0] || 'buhar';
    const screen = showRunes({ onBack });
    const tab = runTab(screen.canvas, quality, { getSave, more: s => ({ yer: 'run', sec: looked, runler: activeRunes(s) }), flip: screen.flip, demo: () => runRune(screen.canvas, quality, () => ({ id: watched, kit: () => plainOf(getSave()) })) });
    visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'run'));

    function show() {
      const s = getSave(), { yuva } = s.runler, live = reachable(activeRunes(s)), kit = gearOf(s), lock = runeLock(s, looked), e = ELEMENTS[looked], open = slotOpen(s, slot), here = yuva[slot] === looked, at = yuva.indexOf(looked), moves = at >= 0 && !here;
      const change = (ok, sound) => { if (ok) { persist(); audio.play(sound); if (sound !== 'dokun') tab.act('parla'); } show(); };
      screen.show({
        voice: () => whisperOf(getSave(), 'run'), rules: () => [txt('arsenal.runeRules'), ...told(ELEMENTS), [txt('runeScreen.showRunes.show.textContent.2')], txt('runeScreen.showRunes.show'), ...told(REACTIONS), [txt('runeScreen.showRunes.show.textContent.3')], txt('runeScreen.showRunes.show.2'), ...wakeRules(getSave(), 'run', looked), awakeOpen(getSave()) && power()],
        fight: onward(s), shards: s.kirik, wake: wakeRow(s, 'run', looked, () => change(awaken(getSave(), 'run', looked), 'dovme')), watch: { ad: REACTIONS[watched].ad, ne: REACTIONS[watched].ne, of: REACTIONS[watched].of }, gold: s.altin,
        slots: yuva.map((id, i) => ({ id: i, el: id, ad: slotName(kit, i), text: !slotOpen(s, i) ? txt('arsenal.show.slots.text', { a: SLOTS[i] }) : id ? ELEMENTS[id].ad : txt('arsenal.show.slots.text.2'), open: slotOpen(s, i), on: i === slot, run() { slot = i; if (id) looked = id; tab.renew(); show(); } })),
        elements: Object.entries(ELEMENTS).map(([id, x]) => { const l = runeLock(s, id); return { id, ad: x.ad, on: id === looked, worn: yuva.includes(id), lock: l, price: x.altin, text: l === 'yol' ? txt('arsenal.show.elements.text', { a: x.perde }) : l ? '' : yuva.includes(id) ? slotName(kit, yuva.indexOf(id)) : txt('arsenal.show.elements.text.3'), run: () => look(id, l) }; }),
        pick: {
          ad: e.ad, ne: e.ne, price: lock === 'al' || lock === 'altin' ? e.altin : 0, off: !open || lock === 'yol' || lock === 'altin',
          quiet: here, text: !open || lock === 'yol' ? txt('arsenal.show.pick.text') : lock ? txt('arsenal.show.pick.text.2') : here ? txt('arsenal.show.pick.text.3') : moves ? txt('arsenal.show.pick.text.5') : txt('arsenal.show.pick.text.4'),
          why: !open ? txt('arsenal.show.pick.why', { a: SLOTS[slot] }) : lock === 'yol' ? txt('arsenal.show.pick.why.2', { a: e.ad, b: e.perde }) : lock === 'altin' ? txt('arsenal.show.pick.why.3', { a: tr(e.altin - s.altin) }) : moves ? txt('arsenal.show.pick.why.4', { a: slotName(kit, at) }) : '',
          run: take
        },
        reactions: Object.entries(REACTIONS).map(([id, r]) => ({ id, ad: r.ad, ne: r.ne, of: r.of, live: live.includes(id), on: id === watched, run() { watched = id; tab.demo(true); show(); } })),
        traps: faces.map(f => ({ ...f, live: activeRunes(s).some(Boolean) }))
      });
      /* Senin olan element hemen takılır, takılı olan çıkar; olmayana yalnızca bakılır. */
      function look(id, locked) { looked = id; tab.renew(); if (locked || !open) show(); else put(yuva[slot] === id ? '' : id); }
      function take() { if (lock === 'al' && !buy(s, e, looked, s.runler.acik)) return; put(here ? '' : looked, lock === 'al' ? 'dovme' : ''); }
      /* Takılan rün boş yuvaya geçer ve kurduğu tepkime sahnede oynar. */
      function put(id, sound) {
        const ok = setRune(s, slot, id); if (!ok) return change(false);
        const pair = id && yuva.map((x, i) => (i === slot || !x ? '' : reactionOf(id, x))).find(Boolean); if (pair) watched = pair;
        const next = id ? emptySlot(s) : -1; if (next >= 0) slot = next;
        change(true, sound || (id ? 'kritik' : 'dokun'));
      }
    }
  }
  /* ==================== TILSIM VE ULTİ ==================== */
  const freeHole = s => s.tilsim.yuva.findIndex((id, i) => !id && charmSlotOpen(s, i) && Object.keys(CHARMS).some(c => !charmLock(s, c) && !s.tilsim.yuva.includes(c)));
  const wares = s => Object.keys(CHARMS).filter(id => charmLock(s, id) === 'al').length + Object.keys(ULTIS).filter(id => ultiLock(s, id) === 'al').length, noUlti = s => !s.ulti.secili && Object.keys(ULTIS).some(id => !ultiLock(s, id));
  const firstOf = (table, lock, s) => Object.keys(table).find(id => lock(s, id) === 'al') || Object.keys(table)[0];
  function openBoons() {
    const s0 = getSave(); let tab = noUlti(s0) && freeHole(s0) < 0 ? 'ulti' : 'tilsim', hole = Math.max(0, freeHole(s0)), charm = s0.tilsim.yuva[hole] || firstOf(CHARMS, charmLock, s0), ulti = s0.ulti.secili || firstOf(ULTIS, ultiLock, s0);
    const screen = showBoons({ onBack });
    const scene = runTab(screen.canvas, quality, { getSave, more: s => (tab === 'ulti' ? { yer: 'yemin', ...vowOf(s, ulti) } : { yer: 'tilsim', sec: charm, tilsimlar: s.tilsim.yuva.filter(Boolean) }), flip: screen.flip, demo: () => runBoon(screen.canvas, quality, () => { const s = getSave(), id = tab === 'ulti' ? ulti : charm; return { id, kit: () => plainOf(s), power: powerOf(s.ulti.altin[ulti], s.ulti.kirik[ulti]) }; }) });
    visit(draw, scene.stop); draw();

    function draw() {
      const s = getSave(), isUlti = tab === 'ulti', id = isUlti ? ulti : charm, x = (isUlti ? ULTIS : CHARMS)[id];
      screen.show({
        voice: () => whisperOf(getSave(), isUlti ? 'ulti' : 'tilsim'), rules: () => (isUlti ? [txt('arsenal.openBoons.ultiPage.note'), ...told(ULTIS), ...wakeRules(getSave(), 'yemin', ulti)] : [CAPS(), ...told(CHARMS)]),
        gold: s.altin, shards: isUlti ? s.kirik : null, fight: onward(s), watch: { ico: id, ad: x.ad, ne: x.ne },
        tabs: [['tilsim', txt('arsenal.tabs.0.1')], ['ulti', txt('arsenal.tabs.1.1')]].map(([t, ad]) => ({ id: t, ad, on: t === tab, run() { tab = t; scene.renew(); draw(); } })),
        oath: isUlti && s.hikaye.seciliKarakter ? oathText(s, ulti) : null, ...(isUlti ? ultiPage(s, x) : charmPage(s, x))
      }); murmur(whisperOf(s, isUlti ? 'ulti' : 'tilsim'));
    }
    function settle(ok, sound) { if (ok) { persist(); audio.play(sound); if (sound !== 'dokun') scene.act('parla'); } draw(); }

    function charmPage(s, x) {
      const { yuva } = s.tilsim, open = charmSlotOpen(s, hole), lock = charmLock(s, charm), here = yuva[hole] === charm;
      function put(id, sound) { const ok = setCharm(s, hole, id), next = id && ok ? freeHole(s) : -1; if (next >= 0) hole = next; settle(ok, sound || (id ? 'kritik' : 'dokun')); }
      function touch(id, locked) { charm = id; scene.renew(); if (locked || !open) draw(); else put(yuva[hole] === id ? '' : id); }
      return {
        title: txt('arsenal.openBoons.charmPage.title'), ranks: [],
        slots: yuva.map((id, i) => { const free = charmSlotOpen(s, i); return { id: i, el: id, ad: txt('arsenal.charmPage.slots.ad', { a: i + 1 }), text: !free ? txt('arsenal.charmPage.slots.text', { a: CHARM_SLOTS[i] }) : id ? CHARMS[id].ad : txt('arsenal.charmPage.slots.text.2'), open: free, on: i === hole, run() { hole = i; if (id) charm = id; scene.renew(); draw(); } }; }),
        items: Object.keys(CHARMS).map(id => { const l = charmLock(s, id); return row(CHARMS, id, l, yuva.includes(id), id === charm, () => touch(id, l)); }),
        pick: { ...offer(s, x, lock, open, here, () => { if (lock === 'al' && !buy(s, x, charm, s.tilsim.acik)) return; put(here ? '' : charm, lock === 'al' ? 'dovme' : ''); }), ...(open ? {} : { why: txt('arsenal.charmPage.pick.why', { a: CHARM_SLOTS[hole] }) }) }
      };
    }
    function ultiPage(s, x) {
      const lock = ultiLock(s, ulti), worn = s.ulti.secili === ulti, { altin, kirik } = s.ulti, now = powerOf(altin[ulti], kirik[ulti]);
      const put = (id, sound) => settle(setUlti(s, id), sound || (id ? 'kritik' : 'dokun'));
      return {
        title: txt('arsenal.openBoons.ultiPage.title'), slots: null,
        items: Object.keys(ULTIS).map(id => { const l = ultiLock(s, id); return row(ULTIS, id, l, s.ulti.secili === id, id === ulti, () => { ulti = id; scene.renew(); if (l) draw(); else put(id); }); }),
        pick: offer(s, x, lock, true, worn, () => { if (lock === 'al' && !buy(s, x, ulti, s.ulti.acik)) return; put(worn ? '' : ulti, lock === 'al' ? 'dovme' : ''); }),
        ranks: lock ? [] : ['altin', 'kirik'].map(para => {
          const n = s.ulti[para][ulti], { max, per, price } = RANK[para], stop = rankBlocked(s, ulti, para), end = stop === 'son';
          return { k: para === 'altin' ? 'guc' : 'guc-kirik', ad: para === 'altin' ? txt('arsenal.ultiPage.ranks.ad') : txt('arsenal.ultiPage.ranks.ad.2'), steps: Array.from({ length: max }, (_, i) => i < n), ne: txt('arsenal.ultiPage.ranks.ne', { a: Math.round(now * 100), b: end ? '' : txt('arsenal.ultiPage.ranks.ne.2', { a: Math.round((now + per) * 100) }) }), why: end ? txt('arsenal.ultiPage.ranks.why') : stop ? short(s, price[n], para) : RISE[ulti], done: end, text: end ? txt('arsenal.ultiPage.ranks.text') : txt('arsenal.ultiPage.ranks.text.2'), price: end ? 0 : price[n], shard: para === 'kirik', off: !!stop, run: () => settle(raiseUlti(s, ulti, para), 'dovme') };
        }).concat(wakeRow(s, 'yemin', ulti, () => settle(awaken(getSave(), 'yemin', ulti), 'dovme')) || [])
      };
    }
  }
  return {
    openRunes, openBoons,
    /* Menüdeki kısa durumlar */
    runeNote: s => (!passed(s) ? txt('arsenal.createArsenal.runeNote') : emptySlot(s) >= 0 ? txt('arsenal.createArsenal.runeNote.2') : onSale(s) ? txt('arsenal.createArsenal.runeNote.3', { a: onSale(s) }) : txt('arsenal.createArsenal.runeNote.4')),
    runeMark: s => (emptySlot(s) >= 0 || onSale(s) ? '!' : ''),
    boonNote: s => (passed(s) < CHARM_SLOTS[0] ? txt('arsenal.createArsenal.boonNote', { a: CHARM_SLOTS[0] }) : freeHole(s) >= 0 ? txt('arsenal.createArsenal.boonNote.2') : noUlti(s) ? txt('arsenal.createArsenal.boonNote.3') : wares(s) ? txt('arsenal.createArsenal.boonNote.4', { a: wares(s) }) : txt('arsenal.createArsenal.boonNote.5')),
    boonMark: s => (freeHole(s) >= 0 || noUlti(s) || wares(s) ? '!' : ''),
    /* Bu perdenin bossu geçilince açılanlar; zafer ekranı bunu söyler. */
    opened: act => [...SLOTS.flatMap((p, i) => (p === act ? txt('arsenal.createArsenal.opened.0', { a: i + 1 }) : [])), ...CHARM_SLOTS.flatMap((p, i) => (p === act ? txt('arsenal.createArsenal.opened.1', { a: i + 1 }) : [])), ...[ELEMENTS, CHARMS, ULTIS].flatMap(t => Object.values(t).filter(x => x.perde === act).map(x => x.ad))]
  };
}
