/* ============================================================================
 * endless-room.js — Sonsuz Çember'in sayfası ve koşusu: dalga arasında gücü satar, Mühür Taşı'nı istenen dalgada diktirir, savaşın ânını saklar, ölümü kayda işler.
 * Kuralların hepsi core/endless.js ile core/void.js'tedir. Yoldan yalnızca takımı okur: altın, görev, DNA ve bölüm ilerlemesi buradan yazılmaz.
 * ==========================================================================*/
import { recordWave } from './core/record.js';
import { breakStone, buyPower, clearWave, endlessChief, endlessOpen, endlessSetup, fallRun, isThreshold, leaveRun, openRun, ageOfWave, sealBlock, sealPrice, sealStone } from './core/endless.js';
import { momentOf, takeMoment } from './core/moment.js';
import { POWERS, POWER_IDS, costOf, effectOf, freshPower, rearm } from './core/void.js';
import { getEndlessEndingProfile } from './core/endless-ending.js';
import { formatBig } from './core/big.js';
import { showBreak, showEndless } from './shell/endless-screen.js';
import { ask, toast } from './shell/ui.js';
import { runSeal } from './refuge.js';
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
export function createEndlessRoom({ getSave, geared, persist, quality, audio, visit, fight, onBack, log = () => {} }) {
  const purse = run => ({ oz: formatBig(run?.oz || 0), kul: formatBig(run?.kul || 0) });
  function powers(s, after) {
    const run = s.sonsuz.kosu, guc = run?.guc || freshPower(), now = effectOf(guc);
    return POWER_IDS.map(id => { const price = costOf(id, guc[id]); return { id, ico: POWERS[id].ico, ad: POWERS[id].ad, no: guc[id], ne: TELL[id](now, effectOf({ ...guc, [id]: guc[id] + 1 })), price: formatBig(price), off: !run || run.oz < price, run() { if (buyPower(getSave(), id)) { persist(); after(id); } } }; });
  }
  /* Yarıda kalan dalganın özeti: kalan can ve ayaktaki rakip */
  const paused = run => { if (!run?.an) return ''; const { can, rakip } = momentOf(run.an); return txt('endlessRoom.paused', { a: percent(Math.max(1, Math.round(can * 100))), b: rakip }); };
  const nextOf = s => ((s.sonsuz.kosu || s.sonsuz.tas)?.dalga || 0) + 1;
  /* Taşın düğmesi: dik veya buraya taşı; yapılacak bir şey yoksa null. Ekrandaki dalga, ölünce sürülecek dalgadır. */
  function planting(s, after) {
    const { tas } = s.sonsuz, stop = sealBlock(s), price = sealPrice(s), at = nextOf(s); if (stop === 'burada' || stop === 'bos') return null;
    return { k: 'tas', ico: 'muhurtasi', text: tas ? txt('endlessRoom.planting.text', { a: at, price }) : txt('endlessRoom.planting.text.2', { a: at }), off: !!stop, run() { if (!sealStone(getSave())) return; persist(); audio?.play('ustalik'); log(txt('endlessRoom.planting.run', { a: at })); toast(txt('endlessRoom.planting.run.2', { a: at })); after('tas'); } };
  }
  function stoneOf(s, after, page = false) {
    const { tas } = s.sonsuz, act = planting(s, after);
    return { state: tas ? 'var' : 'yok', text: tas ? txt('endlessRoom.stoneOf.text', { a: tas.dalga + 1 }) : txt('endlessRoom.stoneOf.text.2'), note: txt('endlessRoom.stoneOf.note', { a: tas ? tas.dalga + 1 : 1 }), acts: [act, page && tas && { k: 'kir', text: txt('endlessRoom.stoneOf.act.text'), risk: true, ico: 'yenile', run: smash }].filter(Boolean) };
  }
  const rules = () => [txt('endlessRoom.rules.0'), [txt('endlessRoom.rules.1.0'), txt('endlessRoom.rules.1.1')], [txt('endlessRoom.rules.2.0'), txt('endlessRoom.rules.2.1')], [txt('endlessRoom.rules.3.0'), txt('endlessRoom.rules.3.1')], [txt('endlessRoom.rules.4.0'), txt('endlessRoom.rules.4.1')]];

  /* ==================== SAYFA ==================== */
  function open() {
    if (!endlessOpen(getSave())) { onBack(); return; } // finali seçilmemiş kayıtta sayfa hiç açılmaz
    const screen = showEndless({ onBack, rules }), stop = runSeal(screen.canvas, quality, () => ({ dalga: nextOf(getSave()), tas: !!getSave().sonsuz.tas }));
    visit(show, stop); show();
    function show() {
      const s = getSave(); if (!endlessOpen(s)) { onBack(); return; }
      const { kosu, tas, ...best } = s.sonsuz, ending = getEndlessEndingProfile(s.hikaye.finalSecimi), at = nextOf(s);
      screen.show({
        wave: formatBig(at), badge: { ico: ending.rozet, ad: ending.ad, renk: ending.renk },
        go: { text: at > 1 || kosu?.an ? txt('endlessRoom.show.go.text') : txt('endlessRoom.show.go.text.2'), note: paused(kosu) || txt('endlessRoom.show.go.note', { a: at }), run: play }, purse: purse(kosu || tas), powers: powers(s, show), stone: stoneOf(s, show, true),
        records: [['usta', formatBig(best.sonsuzEnYuksekDalga), txt('endlessRoom.records.0.0')], ['kafa', formatBig(best.sonsuzBoss), txt('endlessRoom.records.1.0')], ['kilic', formatBig(best.muhurTasiCakmadanEnYuksekDalga), txt('endlessRoom.records.2.0')]],
        note: kosu ? '' : txt('endlessRoom.show.note')
      });
    }
  }
  async function smash() {
    const { dalga } = getSave().sonsuz.tas;
    if (!await ask(txt('endlessRoom.createEndlessRoom.smash'), txt('endlessRoom.createEndlessRoom.smash.2', { dalga: dalga + 1 }), txt('endlessRoom.createEndlessRoom.smash.3')) || !breakStone(getSave())) return;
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
      /* Savaşın ânı: duraklatınca, sayfa kapanırken ve savaş sürerken birkaç saniyede bir */
      keeps: true, onPause(w) { if (w.phase === 'intro' || w.phase === 'fight') { leaveRun(getSave(), Math.min(w.entry, w.hero.hp / w.hero.hpMax), takeMoment(w)); persist(); } },
      extra: (w, again) => (w.phase === 'intro' || w.phase === 'fight' ? planting(getSave(), again) : null),
      onLost() { fell = fallRun(getSave()); log(txt('endlessRoom.createEndlessRoom.play.onLost', { reached, b: fell.dalga })); persist(true); },
      interlude: (an, n) => (an === 'ara' ? (then, screen, w) => rest(then, screen, w, n, won, () => session.leave()) : null),
      onResult(w, { again, leave }) {
        return {
          heading: txt('endlessRoom.play.onResult.heading'), record: best ? txt('endlessRoom.play.onResult.record') : '', gains: [], rows: [[txt('endlessRoom.rows.0.0'), String(reached)], [txt('endlessRoom.rows.1.0'), formatBig(getSave().sonsuz.sonsuzEnYuksekDalga)]],
          note: fell.tas ? txt('endlessRoom.play.onResult.note', { a: fell.dalga + 1 }) : txt('endlessRoom.play.onResult.note.2'),
          actions: [[fell.tas ? txt('endlessRoom.actions.0.0', { a: fell.dalga + 1 }) : txt('endlessRoom.actions.0.0.2'), again, 'sonsuz'], [txt('endlessRoom.actions.1.0'), () => leave(open), 'muhurtasi']]
        };
      }
    });
  }
  /* İki dalga arası: savaş durur, alınan güç sıradaki dalgada hemen işler. */
  function rest(then, screen, w, n, won, leave) {
    const edge = isThreshold(n), next = n + 1; let show = null; const after = () => { rearm(w); show(); };
    const view = () => { const s = getSave(); return { edge, title: edge ? txt('endlessRoom.rest.view.title', { n }) : txt('endlessRoom.rest.view.title.2', { n }), note: txt('endlessRoom.rest.view.note', { a: formatBig(won.oz), b: won.kul ? txt('endlessRoom.rest.view.note.2', { a: won.kul }) : '' }), record: ageOfWave(next) !== ageOfWave(n) ? txt('endlessRoom.rest.view.record', { a: AGE_NAMES[ageOfWave(next) - 1] }) : isThreshold(next) ? txt('endlessRoom.rest.view.record.2', { a: endlessChief(next).ad }) : '', purse: purse(s.sonsuz.kosu), powers: powers(s, after), stone: stoneOf(s, after), next: isThreshold(next) ? txt('endlessRoom.rest.view.next', { next }) : txt('endlessRoom.rest.view.next.2', { next }) }; };
    show = showBreak(screen, view, { onNext() { screen.close(); then(); }, onLeave: leave });
  }
  /* Ana menünün büyük düğmesi ve yol levhası. steps: bu on dalganın kaçı geçildi */
  function home(s) {
    const { kosu, tas, sonsuzEnYuksekDalga: best } = s.sonsuz, at = nextOf(s), done = (at - 1) % 10;
    return { at, best, fresh: !best, steps: Array.from({ length: 10 }, (_, i) => (i < done ? 'done' : i === done ? 'now' : '')), title: txt('endlessRoom.home.title', { a: formatBig(at) }), range: paused(kosu) || (best ? txt('endlessRoom.home.range', { a: formatBig(best) }) : txt('endlessRoom.home.range.2')), note: [txt('endlessRoom.show.go.note', { a: formatBig(at) }), best && txt('endlessRoom.home.range', { a: formatBig(best) }), tas ? txt('endlessRoom.home.note', { a: formatBig(tas.dalga + 1) }) : txt('endlessRoom.home.note.2')].filter(Boolean).join(' • ') };
  }
  return { open, play, home };
}
