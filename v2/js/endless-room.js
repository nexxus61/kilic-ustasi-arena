/* ============================================================================
 * endless-room.js — Sonsuz Çember'in sayfası ve koşusu: dalga arasında gücü satar, Eşik Odası'nda Mühür Taşı'nı çaktırır, ölümü kayda işler.
 * Kuralların hepsi core/endless.js ile core/void.js'tedir. Yoldan yalnızca takımı okur: altın, görev, DNA ve bölüm ilerlemesi buradan yazılmaz.
 * ==========================================================================*/
import { recordWave } from './core/record.js';
import { breakStone, buyPower, clearWave, endlessChief, endlessOpen, endlessSetup, fallRun, isThreshold, leaveRun, openRun, ageOfWave, sealBlock, sealPrice, sealStone } from './core/endless.js';
import { POWERS, POWER_IDS, costOf, effectOf, freshPower, rearm } from './core/void.js';
import { getEndlessEndingProfile } from './core/endless-ending.js';
import { formatBig } from './core/big.js';
import { showBreak, showEndless } from './shell/endless-screen.js';
import { ask, toast } from './shell/ui.js';
import { runTab } from './refuge.js';
import { AGE_NAMES } from './lore.js';
import { locale, percent, txt } from './core/i18n.js';

const times = n => `×${n < 100 ? n.toLocaleString(locale(), { maximumFractionDigits: 2 }) : formatBig(n)}`, pct = n => percent(n < 1000 ? Math.round(n) : formatBig(n));
/* Bir güç bugün ne veriyor, sıradaki seviyede ne verecek. a, b: void.js → effectOf */
const TELL = {
  celik: (a, b) => txt('endlessRoom.celik', { a: times(a.hasar), b: times(b.hasar) }),
  tempo: (a, b) => (b.yanki > 0 ? txt('endlessRoom.tempo', { a: pct(a.yanki * 100), b: pct(b.yanki * 100) }) : txt('endlessRoom.tempo.2', { a: times(a.hiz), b: times(b.hiz) })),
  zirh: (a, b) => txt('endlessRoom.zirh', { a: times(a.can), b: times(b.can), c: pct(b.kalkan * 100) }),
  yanki: (a, b) => txt('endlessRoom.yanki', { a: times(a.kritik), b: times(b.kritik), c: pct(b.sok * 100) }),
  akis: (a, b) => txt('endlessRoom.akis', { a: times(a.oz), b: times(b.oz), c: pct(b.sans * 100) })
};

/* fight(ayarlar): savaşı açar (lobby.js) • geared(): savaş takımı • visit, persist, onBack: öteki sayfalardaki gibi */
export function createEndlessRoom({ getSave, geared, persist, quality, visit, fight, onBack, log = () => {} }) {
  const purse = run => ({ oz: formatBig(run?.oz || 0), kul: formatBig(run?.kul || 0) });
  function powers(s, after) {
    const run = s.sonsuz.kosu, guc = run?.guc || freshPower(), now = effectOf(guc);
    return POWER_IDS.map(id => { const price = costOf(id, guc[id]); return { id, ico: POWERS[id].ico, ad: POWERS[id].ad, no: guc[id], ne: TELL[id](now, effectOf({ ...guc, [id]: guc[id] + 1 })), price: formatBig(price), off: !run || run.oz < price, run() { if (buyPower(getSave(), id)) { persist(); after(id); } } }; });
  }
  const SEAL = { burada: txt('endlessRoom.createEndlessRoom.SEAL.burada'), kul: txt('endlessRoom.createEndlessRoom.SEAL.kul') };
  /* Eşik Odası'ndaki taş: çak, taşı veya bekle */
  function thresholdStone(s, after) {
    const { tas, kosu } = s.sonsuz, stop = sealBlock(s), price = sealPrice(s);
    return { state: tas ? 'var' : 'yok', text: tas ? txt('endlessRoom.createEndlessRoom.thresholdStone.text', { a: tas.dalga }) : txt('endlessRoom.createEndlessRoom.thresholdStone.text.2'), note: SEAL[stop] || (tas ? txt('endlessRoom.createEndlessRoom.thresholdStone.note') : txt('endlessRoom.createEndlessRoom.thresholdStone.note.2')),
      act: stop === 'burada' ? null : { text: tas ? txt('endlessRoom.thresholdStone.act.text', { price }) : txt('endlessRoom.thresholdStone.act.text.2'), off: !!stop, run() { if (sealStone(getSave())) { persist(); log(txt('endlessRoom.thresholdStone.act.run', { a: kosu.dalga })); after('tas'); } } } };
  }

  /* ==================== SAYFA ==================== */
  function open() {
    const s0 = getSave(); if (!endlessOpen(s0)) { onBack(); return; } // finali seçilmemiş kayıtta sayfa hiç açılmaz
    const screen = showEndless({ onBack }), tab = runTab(screen.canvas, quality, { getSave, more: () => ({ yer: 'yol', cag: ageOfWave((getSave().sonsuz.kosu?.dalga || 0) + 1) }) });
    visit(show, tab.stop); show();
    function show() {
      const s = getSave(); if (!endlessOpen(s)) { onBack(); return; }
      const { kosu, tas, ...best } = s.sonsuz, ending = getEndlessEndingProfile(s.hikaye.finalSecimi), at = (kosu || tas)?.dalga || 0;
      screen.show({
        badge: { ico: ending.rozet, ad: ending.ad, renk: ending.renk }, about: txt('endlessRoom.open.show.about'),
        go: { text: at ? txt('endlessRoom.show.go.text', { a: at + 1 }) : txt('endlessRoom.show.go.text.2'), run: play }, purse: purse(kosu || tas), powers: powers(s, show),
        stone: { state: tas ? 'var' : 'yok', text: tas ? txt('endlessRoom.show.stone.text', { a: tas.dalga }) : txt('endlessRoom.show.stone.text.2'), note: tas ? txt('endlessRoom.show.stone.note') : txt('endlessRoom.show.stone.note.2'), act: tas ? { text: txt('endlessRoom.stone.act.text'), risk: true, ico: 'yenile', run: smash } : null },
        records: [[txt('endlessRoom.records.0.0'), formatBig(best.sonsuzEnYuksekDalga)], [txt('endlessRoom.records.1.0'), formatBig(best.sonsuzBoss)], [txt('endlessRoom.records.2.0'), formatBig(best.muhurTasiCakmadanEnYuksekDalga)]],
        notes: kosu ? [] : [txt('endlessRoom.show.notes.0')]
      });
    }
  }
  async function smash() {
    const { dalga } = getSave().sonsuz.tas;
    if (!await ask(txt('endlessRoom.createEndlessRoom.smash'), txt('endlessRoom.createEndlessRoom.smash.2', { dalga }), txt('endlessRoom.createEndlessRoom.smash.3')) || !breakStone(getSave())) return;
    persist(); log(txt('endlessRoom.createEndlessRoom.smash.4')); toast(txt('endlessRoom.createEndlessRoom.smash.5')); open();
  }

  /* ==================== KOŞU ==================== */
  function play() {
    let won = null, fell = null, from = 0, reached = 0, best = false, session = null; openRun(getSave()); persist();
    session = fight({
      title: () => txt('endlessRoom.createEndlessRoom.play.title'), wordsOf: () => null, bossOf: chief => chief?.ad || '',
      setup() { const s = getSave(), run = openRun(s); from = run.dalga; reached = from + 1; fell = null; best = false; return endlessSetup(s, geared()); },
      onEnter(n) { reached = n; },
      onRoom(w, n) { recordWave(getSave(), w); won = clearWave(getSave(), n, Math.min(1, w.hero.hp / w.hero.hpMax + w.plan.rooms[w.room].dinlen)); best ||= won.rekor; if (isThreshold(n)) log(txt('endlessRoom.createEndlessRoom.play.onRoom', { n })); persist(); },
      onPause(w) { if (w.phase === 'intro' || w.phase === 'fight') { leaveRun(getSave(), Math.min(w.entry, w.hero.hp / w.hero.hpMax)); persist(); } },
      onLost() { fell = fallRun(getSave()); log(txt('endlessRoom.createEndlessRoom.play.onLost', { reached, b: fell.dalga })); persist(true); },
      interlude: (an, n) => (an === 'ara' ? (then, screen, w) => rest(then, screen, w, n, won, () => session.leave()) : null),
      onResult(w, { again, leave }) {
        return {
          heading: txt('endlessRoom.play.onResult.heading'), record: best ? txt('endlessRoom.play.onResult.record') : '', gains: [], rows: [[txt('endlessRoom.rows.0.0'), String(reached)], [txt('endlessRoom.rows.1.0'), formatBig(getSave().sonsuz.sonsuzEnYuksekDalga)]],
          note: fell.tas ? txt('endlessRoom.play.onResult.note', { a: fell.dalga }) : txt('endlessRoom.play.onResult.note.2'),
          actions: [[fell.tas ? txt('endlessRoom.actions.0.0', { a: fell.dalga + 1 }) : txt('endlessRoom.actions.0.0.2'), again, 'sonsuz'], [txt('endlessRoom.actions.1.0'), () => leave(open), 'muhurtasi']]
        };
      }
    });
  }
  /* İki dalga arası: savaş durur, alınan güç sıradaki dalgada hemen işler. */
  function rest(then, screen, w, n, won, leave) {
    const edge = isThreshold(n), next = n + 1; let show = null; const after = () => { rearm(w); show(); };
    const view = () => { const s = getSave(); return { title: edge ? txt('endlessRoom.rest.view.title', { n }) : txt('endlessRoom.rest.view.title.2', { n }), note: txt('endlessRoom.rest.view.note', { a: formatBig(won.oz), b: won.kul ? txt('endlessRoom.rest.view.note.2', { a: won.kul }) : '' }), record: ageOfWave(next) !== ageOfWave(n) ? txt('endlessRoom.rest.view.record', { a: AGE_NAMES[ageOfWave(next) - 1] }) : isThreshold(next) ? txt('endlessRoom.rest.view.record.2', { a: endlessChief(next).ad }) : '', purse: purse(s.sonsuz.kosu), powers: powers(s, after), stone: edge ? thresholdStone(s, after) : null, next: isThreshold(next) ? txt('endlessRoom.rest.view.next', { next }) : txt('endlessRoom.rest.view.next.2', { next }) }; };
    show = showBreak(screen, view, { onNext() { screen.close(); then(); }, onLeave: leave });
  }
  return { open, play, note: s => { const { kosu, tas, sonsuzEnYuksekDalga: n } = s.sonsuz, at = (kosu || tas)?.dalga; return at ? txt('endlessRoom.createEndlessRoom.note', { a: at + 1 }) : n ? txt('endlessRoom.createEndlessRoom.note.2', { a: formatBig(n) }) : txt('endlessRoom.createEndlessRoom.note.3'); }, mark: s => (s.sonsuz.sonsuzEnYuksekDalga ? '' : '!') };
}
