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

/* Cihazın takvim günü ve o anki saati. Saate yalnızca burası bakar. */
export const today = () => clockOf(Date.now(), new Date().getTimezoneOffset());

/* Kırık'ın gittiği yerler; İkinci Kitap'ınkiler kitap açılınca anlatılır. */
const USES = s => (awakeOpen(s) ? `Kostümler, ulti, Demirci'nin ${Object.keys(SHARD_STEPS)[0]}. seviyeden sonraki eşikleri, kırılımlar ve Uyanış onu ister.` : 'Kostümlerini açar ve güçlendirir, ultini yükseltir.');

/* fight(ayarlar): savaşı açar (lobby.js) • geared(): savaş takımı • mark(an): sığınağa dönünce ortak bundan söz eder • visit, persist, onBack: öteki sayfalardaki gibi */
export function createDuelRoom({ getSave, geared, mark = () => {}, persist, quality, visit, fight, onBack, log = () => {} }) {
  const next = s => (tierOpen(s, s.ayna.gecti) ? s.ayna.gecti : Math.max(0, s.ayna.gecti - 1)); // sıradaki açık kademe, yoksa son geçilen
  const shown = s => { const { perde } = getVisibleProgressionCap(s); let n = tierCount(); while (n > 1 && tierOpensAt(n - 1) > perde) n--; return n; }; // yolun görünmeyen yarısının kademeleri söylenmez
  const why = (s, i) => (s.enBolum < tierOpensAt(i) * 10 ? `Perde ${tierOpensAt(i)} bitince açılır` : `Önce ${tierOf(i - 1).ad} kademesini yen`);

  function open(at = -1) {
    let chosen = at >= 0 ? at : next(getSave()); const screen = showDuel({ onBack });
    if (rollDuel(getSave(), today())) persist();
    const tab = runTab(screen.canvas, quality, { getSave, more: () => ({ yer: 'ayna' }), flip: screen.flip, demo: () => runMeeting(screen.canvas, quality, () => 'ayna', () => plainOf(getSave())) });
    visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'ayna'));

    function show() {
      const s = getSave(), free = tierOpen(s, chosen), t = tierOf(chosen);
      screen.show({
        shards: s.kirik, about: 'Ayna senin kılıcınla ve senin gücünle gelir: sen güçlendikçe o da güçlenir. Onu yenen el hızı değil, okuyuştur.',
        go: { text: free ? `Düelloya Gir • ${t.ad}` : why(s, chosen), off: !free, run: () => play(chosen) },
        tiers: Array.from({ length: shown(s) }, (_, i) => {
          const x = tierOf(i), openNow = tierOpen(s, i), done = i < s.ayna.gecti, prize = shardsFor(s, i);
          return { id: i, no: String(i + 1), ad: x.ad, ne: x.ne, state: done ? 'gecti' : openNow ? 'acik' : 'kilit', text: done ? 'Yenildi' : openNow ? 'İlk zaferin iki kat öder' : why(s, i), prize, on: i === chosen, run() { chosen = i; tab.act('parla'); show(); } };
        }),
        notes: [`Kırık yalnızca burada kazanılır. ${USES(s)} Bir kademeyi ilk yenişin ${DUEL.first} kat öder ve günün payından düşmez.`, `Sonra her kademe günde bir kez, hepsi birlikte günde en çok ${dailyCap(s)} Kırık öder. Bugün ${dailyLeft(s)} Kırık daha kazanabilirsin.`, 'Ödülü alınan kademeyle yine dövüşebilirsin. Yenilince hiçbir şey kaybetmezsin.']
      });
    }
  }
  function play(i) {
    log(`düello: ${tierOf(i).ad}`);
    fight({
      title: () => `Ayna Düellosu • ${tierOf(i).ad}`,
      setup() { const kit = geared(); return { plan: duelPlan(i, kit), kit }; },
      onResult(w, { again, leave }) {
        const s = getSave(), won = w.phase === 'won', { won: shards, first } = won ? winDuel(s, i, today()) : { won: 0, first: false }, more = won && tierOpen(s, i + 1);
        s.ayna.kac++; recordDuel(s, w); mark('ayna'); persist(); log(`düello ${tierOf(i).ad} ${won ? `kazanıldı, ${shards} Kırık` : 'kaybedildi'} • ${Math.round(w.time)} sn`);
        const up = more ? [`Sonraki Kademe • ${tierOf(i + 1).ad}`, () => { i++; again(); }, 'kilic'] : null, once = [won ? 'Yeniden Dövüş' : 'Yeniden Dene', again, 'yenile'], list = ['Kademeler', () => leave(open), 'ayna'];
        return {
          whisper: shards ? whisperOf(s, 'kirik_kaynak') : '', heading: won ? `${tierOf(i).ad} yenildi` : 'Ayna kazandı', record: first ? 'İlk zafer: iki kat Kırık.' : '', gains: shards ? [{ ico: 'kirik', value: shards, label: 'Kırık' }] : [], rows: [],
          note: won && !shards ? 'Bu kademenin bugünkü ödülü bitti. Yarın yeniden öder.' : '', actions: [up, once, list].filter(Boolean)
        };
      }
    });
  }
  return {
    open: () => open(), today,
    note: s => (!tierOpen(s, 0) ? `Perde ${tierOpensAt(0)} bossu açar` : tierOpen(s, s.ayna.gecti) ? `${tierOf(s.ayna.gecti).ad} seni bekliyor` : `${s.kirik} Kırığın var`),
    mark: s => (tierOpen(s, s.ayna.gecti) ? '!' : '')
  };
}
