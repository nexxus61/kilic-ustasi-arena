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

const tr = n => n.toLocaleString('tr-TR');
const RISE = { firtina: 'Her dönüşün darbesi büyür.', yargi: 'Darbesi büyür.', siginak: 'Çember daha uzun durur.' }; // yükseltmenin işi
const slotName = (kit, i) => (i < 2 ? `${i + 1}. savuruş` : kit.yuva.includes(i) ? '3. ve DÖN' : 'DÖN'); // iki vuruşluk zincirde üçüncü yuva yalnızca DÖN'ündür
const CAPS = `Bir odada en çok canının %${HERO.heal * 100}'i kadar iyileşirsin, kalkanın da %${HERO.shield * 100}'yi geçmez.`;
const priced = lock => lock === 'al' || lock === 'altin', short = (s, price, para = 'altin') => `${tr(price - s[para])} ${para === 'altin' ? 'altın' : 'Kırık'} daha gerekiyor.`;

/* 501'den sonraki kademe satırı (awaken.js): üç sütunda da aynı görünür. Kapı geçilmeden yoktur. */
export function wakeRow(s, kol, id, run) {
  if (!awakeOpen(s)) return null;
  const w = WAKES[kol], n = w.of(s)[id], stop = awakeBlocked(s, kol, id), end = n >= RANKS, { ad } = w.liste[id], ne = k => w.liste[id].ne(k, s.hikaye.seciliKarakter);
  const why = end ? 'Son kademede.' : stop === 'kilit' ? 'Önce senin olmalı.' : stop === 'yol' ? `Sonraki kademe Bölüm ${RANK_AT[n] + 1}'de açılır.` : stop === 'altin' ? short(s, w.altin[n]) : stop === 'kirik' ? short(s, w.kirik[n], 'kirik') : n ? `Sonraki: ${ne(n)}` : 'Yeni bir özellik açar.';
  return { k: `uyanis-${kol}`, ad: `${w.ad} • ${ad}`, steps: Array.from({ length: RANKS }, (_, i) => i < n), ne: ne(Math.max(0, n - 1)), why, text: end ? 'Tamam' : n ? 'Derinleştir' : 'Uyandır', price: end ? 0 : w.kirik[n], gold: end ? 0 : w.altin[n], shard: true, off: !!stop, done: end, run };
}

/* Listenin bir satırı: tılsım veya ulti */
const row = (table, id, lock, worn, on, run) => ({ id, ad: table[id].ad, ne: table[id].ne, lock, price: table[id].altin, worn, on, run, text: lock === 'yol' ? `Perde ${table[id].perde}` : worn ? 'Takılı' : 'Senin' });
/* Seçilenin düğmesi. open: takılacak yer açık mı • worn: şu an takılı mı */
function offer(s, x, lock, open, worn, run) {
  const shut = !open || lock === 'yol';
  return { ad: x.ad, ne: x.ne, price: priced(lock) ? x.altin : 0, off: shut || lock === 'altin', quiet: worn, text: shut ? 'Kilitli' : lock ? 'Al ve Tak' : worn ? 'Çıkar' : 'Tak', state: lock ? 'Alınca hemen takılır.' : worn ? 'Takılı, savaşta işler.' : 'Senin, takılı değil.', why: lock === 'yol' ? `Perde ${x.perde} bitince ${x.altin ? 'alınabilir' : 'açılır'}.` : lock === 'altin' ? short(s, x.altin) : '', run };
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
      const s = getSave(), { yuva } = s.runler, live = reachable(activeRunes(s)), kit = gearOf(s), lock = runeLock(s, looked), e = ELEMENTS[looked], open = slotOpen(s, slot), here = yuva[slot] === looked;
      const change = (ok, sound) => { if (ok) { persist(); audio.play(sound); if (sound !== 'dokun') tab.act('parla'); } show(); };
      screen.show({
        fight: onward(s), shards: s.kirik, wake: wakeRow(s, 'run', looked, () => change(awaken(getSave(), 'run', looked), 'dovme')), watch: { ad: REACTIONS[watched].ad, ne: REACTIONS[watched].ne, of: REACTIONS[watched].of }, gold: s.altin,
        slots: yuva.map((id, i) => ({ id: i, el: id, ad: slotName(kit, i), text: !slotOpen(s, i) ? `Perde ${SLOTS[i]} bitince` : id ? ELEMENTS[id].ad : 'Boş', open: slotOpen(s, i), on: i === slot, run() { slot = i; if (id) looked = id; tab.renew(); show(); } })),
        elements: Object.entries(ELEMENTS).map(([id, x]) => { const l = runeLock(s, id); return { id, ad: x.ad, on: id === looked, worn: yuva.includes(id), lock: l, price: x.altin, text: l === 'yol' ? `Perde ${x.perde} bitince` : l ? '' : yuva.includes(id) ? 'Takılı' : 'Senin', run: () => look(id, l) }; }),
        pick: {
          ad: e.ad, ne: e.ne, price: lock === 'al' || lock === 'altin' ? e.altin : 0, off: !open || lock === 'yol' || lock === 'altin',
          quiet: here, text: !open || lock === 'yol' ? 'Kilitli' : lock ? 'Al ve Tak' : here ? 'Çıkar' : 'Tak',
          why: !open ? `Bu yuva Perde ${SLOTS[slot]} bitince açılır.` : lock === 'yol' ? `${e.ad}, Perde ${e.perde} bitince alınabilir.` : lock === 'altin' ? `${tr(e.altin - s.altin)} altın daha gerekiyor.` : '',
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
        gold: s.altin, shards: isUlti ? s.kirik : null, fight: onward(s), watch: { ico: id, ad: x.ad, ne: x.ne },
        tabs: [['tilsim', 'Tılsımlar'], ['ulti', 'Ulti']].map(([t, ad]) => ({ id: t, ad, on: t === tab, run() { tab = t; scene.renew(); draw(); } })),
        oath: isUlti && s.hikaye.seciliKarakter ? oathText(s, ulti) : null, ...(isUlti ? ultiPage(s, x) : charmPage(s, x))
      }); murmur(whisperOf(s, isUlti ? 'ulti' : 'tilsim'));
    }
    function settle(ok, sound) { if (ok) { persist(); audio.play(sound); if (sound !== 'dokun') scene.act('parla'); } draw(); }

    function charmPage(s, x) {
      const { yuva } = s.tilsim, open = charmSlotOpen(s, hole), lock = charmLock(s, charm), here = yuva[hole] === charm;
      function put(id, sound) { const ok = setCharm(s, hole, id), next = id && ok ? freeHole(s) : -1; if (next >= 0) hole = next; settle(ok, sound || (id ? 'kritik' : 'dokun')); }
      function touch(id, locked) { charm = id; scene.renew(); if (locked || !open) draw(); else put(yuva[hole] === id ? '' : id); }
      return {
        title: 'Tılsımlar', note: CAPS, ranks: [],
        slots: yuva.map((id, i) => { const free = charmSlotOpen(s, i); return { id: i, el: id, ad: `${i + 1}. yuva`, text: !free ? `Perde ${CHARM_SLOTS[i]} bitince` : id ? CHARMS[id].ad : 'Boş', open: free, on: i === hole, run() { hole = i; if (id) charm = id; scene.renew(); draw(); } }; }),
        items: Object.keys(CHARMS).map(id => { const l = charmLock(s, id); return row(CHARMS, id, l, yuva.includes(id), id === charm, () => touch(id, l)); }),
        pick: { ...offer(s, x, lock, open, here, () => { if (lock === 'al' && !buy(s, x, charm, s.tilsim.acik)) return; put(here ? '' : charm, lock === 'al' ? 'dovme' : ''); }), ...(open ? {} : { why: `Bu yuva Perde ${CHARM_SLOTS[hole]} bitince açılır.` }) }
      };
    }
    function ultiPage(s, x) {
      const lock = ultiLock(s, ulti), worn = s.ulti.secili === ulti, { altin, kirik } = s.ulti, now = powerOf(altin[ulti], kirik[ulti]);
      const put = (id, sound) => settle(setUlti(s, id), sound || (id ? 'kritik' : 'dokun'));
      return {
        title: 'Ultiler', slots: null, note: 'Vurdukça ve en çok kusursuz kaçındıkça dolar. Perdeye boş başlar, oda değişince kaybolmaz.',
        items: Object.keys(ULTIS).map(id => { const l = ultiLock(s, id); return row(ULTIS, id, l, s.ulti.secili === id, id === ulti, () => { ulti = id; scene.renew(); if (l) draw(); else put(id); }); }),
        pick: offer(s, x, lock, true, worn, () => { if (lock === 'al' && !buy(s, x, ulti, s.ulti.acik)) return; put(worn ? '' : ulti, lock === 'al' ? 'dovme' : ''); }),
        ranks: lock ? [] : ['altin', 'kirik'].map(para => {
          const n = s.ulti[para][ulti], { max, per, price } = RANK[para], stop = rankBlocked(s, ulti, para), end = stop === 'son';
          return { k: para === 'altin' ? 'guc' : 'guc-kirik', ad: para === 'altin' ? 'Altınla' : 'Kırık ile', steps: Array.from({ length: max }, (_, i) => i < n), ne: `Güç %${Math.round(now * 100)}${end ? '' : ` → %${Math.round((now + per) * 100)}`}`, why: end ? 'Son basamakta.' : stop ? short(s, price[n], para) : RISE[ulti], done: end, text: end ? 'Tamam' : 'Güçlendir', price: end ? 0 : price[n], shard: para === 'kirik', off: !!stop, run: () => settle(raiseUlti(s, ulti, para), 'dovme') };
        }).concat(wakeRow(s, 'yemin', ulti, () => settle(awaken(getSave(), 'yemin', ulti), 'dovme')) || [])
      };
    }
  }
  return {
    openRunes, openBoons,
    /* Menüdeki kısa durumlar */
    runeNote: s => (!passed(s) ? 'İlk yuvayı Perde 1 bossu açar' : emptySlot(s) >= 0 ? 'Boş yuvan var' : onSale(s) ? `${onSale(s)} yeni element alabilirsin` : 'Rünlerini değiştir'),
    runeMark: s => (emptySlot(s) >= 0 || onSale(s) ? '!' : ''),
    boonNote: s => (passed(s) < CHARM_SLOTS[0] ? `İlk tılsımı Perde ${CHARM_SLOTS[0]} bossu açar` : freeHole(s) >= 0 ? 'Takabileceğin bir tılsım var' : noUlti(s) ? 'Bir ulti seç' : wares(s) ? `${wares(s)} yeni şey alabilirsin` : 'Tılsımlarını ve ultini değiştir'),
    boonMark: s => (freeHole(s) >= 0 || noUlti(s) || wares(s) ? '!' : ''),
    /* Bu perdenin bossu geçilince açılanlar; zafer ekranı bunu söyler. */
    opened: act => [...SLOTS.flatMap((p, i) => (p === act ? `${i + 1}. rün yuvası` : [])), ...CHARM_SLOTS.flatMap((p, i) => (p === act ? `${i + 1}. tılsım yuvası` : [])), ...[ELEMENTS, CHARMS, ULTIS].flatMap(t => Object.values(t).filter(x => x.perde === act).map(x => x.ad))]
  };
}
