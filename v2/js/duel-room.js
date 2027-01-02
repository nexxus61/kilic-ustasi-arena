/* ============================================================================
 * duel-room.js — Ayna Düellosu sayfası: hangi kademenin açık olduğunu, ne ödediğini gösterir ve kazanılan Kırık'ı kayda işler.
 * Kademelerin kuralı core/duel.js'te, Ayna'nın aklı core/mirror.js'tedir.
 * ==========================================================================*/
import { recordDuel } from './core/record.js';
import { DUEL, dailyCap, dailyLeft, duelPlan, rollDuel, shardsFor, tierCount, tierOf, tierOpen, tierOpensAt, winDuel } from './core/duel.js';
import { clockOf } from './core/day.js';
import { SHARD_STEPS } from './core/forge.js';
import { awakeOpen } from './core/awaken.js';
import { plainOf } from './core/gear.js';
import { showDuel } from './shell/duel-screen.js';
import { getVisibleProgressionCap } from './core/story.js';
import { runMeeting } from './practice.js';
import { runTab } from './refuge.js';
import { murmur } from './shell/ui.js';
import { whisperOf } from './lines.js';
import { txt } from './core/i18n.js';

/* Cihazın takvim günü ve o anki saati. Saate yalnızca burası bakar. */
export const today = () => clockOf(Date.now(), new Date().getTimezoneOffset());

/* Kırık'ın gittiği yerler; İkinci Kitap'ınkiler kitap açılınca anlatılır. */
const USES = s => (awakeOpen(s) ? txt('duelRoom.USES', { a: Object.keys(SHARD_STEPS)[0] }) : txt('duelRoom.USES.2'));

/* fight(ayarlar): savaşı açar (lobby.js) • geared(): savaş takımı • mark(an): sığınağa dönünce ortak bundan söz eder • visit, persist, onBack: öteki sayfalardaki gibi */
export function createDuelRoom({ getSave, geared, mark = () => {}, persist, quality, visit, fight, onBack, log = () => {} }) {
  const next = s => (tierOpen(s, s.ayna.gecti) ? s.ayna.gecti : Math.max(0, s.ayna.gecti - 1)); // sıradaki açık kademe, yoksa son geçilen
  const shown = s => { const { perde } = getVisibleProgressionCap(s); let n = tierCount(); while (n > 1 && tierOpensAt(n - 1) > perde) n--; return n; }; // yolun görünmeyen yarısının kademeleri söylenmez
  const why = (s, i) => (s.enBolum < tierOpensAt(i) * 10 ? txt('duelRoom.createDuelRoom.why', { a: tierOpensAt(i) }) : txt('duelRoom.createDuelRoom.why.2', { a: tierOf(i - 1).ad }));

  /* Gün değiştiyse günlük Kırık payı yenilenir. */
  function turn() { if (rollDuel(getSave(), today())) persist(); }

  function open(at = -1) {
    let chosen = at >= 0 ? at : next(getSave()); const screen = showDuel({ onBack });
    turn();
    const tab = runTab(screen.canvas, quality, { getSave, more: () => ({ yer: 'ayna' }), flip: screen.flip, demo: () => runMeeting(screen.canvas, quality, () => 'ayna', () => plainOf(getSave())) });
    visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'ayna'));

    function show() {
      const s = getSave(), free = tierOpen(s, chosen), t = tierOf(chosen);
      screen.show({
        shards: s.kirik, about: txt('duelRoom.open.show.about'),
        go: { text: free ? txt('duelRoom.show.go.text', { a: t.ad }) : why(s, chosen), off: !free, run: () => play(chosen) },
        tiers: Array.from({ length: shown(s) }, (_, i) => {
          const x = tierOf(i), openNow = tierOpen(s, i), done = i < s.ayna.gecti, prize = shardsFor(s, i);
          return { id: i, no: String(i + 1), ad: x.ad, ne: x.ne, state: done ? 'gecti' : openNow ? 'acik' : 'kilit', text: done ? txt('duelRoom.show.tiers.text') : openNow ? txt('duelRoom.show.tiers.text.2') : why(s, i), prize, on: i === chosen, run() { chosen = i; tab.act('parla'); show(); } };
        }),
        notes: [txt('duelRoom.show.notes.0', { a: USES(s), b: DUEL.first }), txt('duelRoom.show.notes.1', { a: dailyCap(s), b: dailyLeft(s) }), txt('duelRoom.show.notes.2')]
      });
    }
  }
  function play(i) {
    log(txt('duelRoom.createDuelRoom.play', { a: tierOf(i).ad }));
    fight({
      title: () => txt('duelRoom.createDuelRoom.play.title', { a: tierOf(i).ad }),
      setup() { const kit = geared(); return { plan: duelPlan(i, kit), kit }; },
      onResult(w, { again, leave }) {
        const s = getSave(), won = w.phase === 'won', { won: shards, first } = won ? winDuel(s, i, today()) : { won: 0, first: false }, more = won && tierOpen(s, i + 1);
        s.ayna.kac++; recordDuel(s, w); mark('ayna'); persist(); log(txt('duelRoom.createDuelRoom.play.onResult', { a: tierOf(i).ad, b: won ? txt('duelRoom.createDuelRoom.play.onResult.2', { shards }) : 'kaybedildi', c: Math.round(w.time) }));
        const up = more ? [txt('duelRoom.onResult.up.0', { a: tierOf(i + 1).ad }), () => { i++; again(); }, 'kilic'] : null, once = [won ? txt('duelRoom.onResult.once.0') : txt('duelRoom.onResult.once.0.2'), again, 'yenile'], list = [txt('duelRoom.onResult.list.0'), () => leave(open), 'ayna'];
        return {
          whisper: shards ? whisperOf(s, 'kirik_kaynak') : '', heading: won ? txt('duelRoom.play.onResult.heading', { a: tierOf(i).ad }) : txt('duelRoom.play.onResult.heading.2'), record: first ? txt('duelRoom.play.onResult.record') : '', gains: shards ? [{ ico: 'kirik', value: shards, label: txt('duelRoom.gains.0.label') }] : [], rows: [],
          note: won && !shards ? txt('duelRoom.play.onResult.note') : '', actions: [up, once, list].filter(Boolean)
        };
      }
    });
  }
  return {
    open: () => open(), today, turn,
    note: s => (!tierOpen(s, 0) ? txt('duelRoom.createDuelRoom.note', { a: tierOpensAt(0) }) : tierOpen(s, s.ayna.gecti) ? txt('duelRoom.createDuelRoom.note.2', { a: tierOf(s.ayna.gecti).ad }) : txt('duelRoom.createDuelRoom.note.3', { a: s.kirik })),
    mark: s => (tierOpen(s, s.ayna.gecti) ? '!' : '')
  };
}
