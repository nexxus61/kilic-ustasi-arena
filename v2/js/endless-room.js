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

const times = n => `×${n < 100 ? n.toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : formatBig(n)}`, pct = n => `%${n < 1000 ? Math.round(n) : formatBig(n)}`;
/* Bir güç bugün ne veriyor, sıradaki seviyede ne verecek. a, b: void.js → effectOf */
const TELL = {
  celik: (a, b) => `Hasar ${times(a.hasar)} → ${times(b.hasar)}`,
  tempo: (a, b) => (b.yanki > 0 ? `Hız tavanda, yankı vuruşu ${pct(a.yanki * 100)} → ${pct(b.yanki * 100)}` : `Vuruş ve bekleme hızı ${times(a.hiz)} → ${times(b.hiz)}`),
  zirh: (a, b) => `Can ${times(a.can)} → ${times(b.can)} • kalkan ${pct(b.kalkan * 100)}`,
  yanki: (a, b) => `Kritik ${times(a.kritik)} → ${times(b.kritik)} • şok ${pct(b.sok * 100)}`,
  akis: (a, b) => `Öz ${times(a.oz)} → ${times(b.oz)} • küre şansı ${pct(b.sans * 100)}`
};

/* fight(ayarlar): savaşı açar (lobby.js) • geared(): savaş takımı • visit, persist, onBack: öteki sayfalardaki gibi */
export function createEndlessRoom({ getSave, geared, persist, quality, visit, fight, onBack, log = () => {} }) {
  const purse = run => ({ oz: formatBig(run?.oz || 0), kul: formatBig(run?.kul || 0) });
  function powers(s, after) {
    const run = s.sonsuz.kosu, guc = run?.guc || freshPower(), now = effectOf(guc);
    return POWER_IDS.map(id => { const price = costOf(id, guc[id]); return { id, ico: POWERS[id].ico, ad: POWERS[id].ad, no: guc[id], ne: TELL[id](now, effectOf({ ...guc, [id]: guc[id] + 1 })), price: formatBig(price), off: !run || run.oz < price, run() { if (buyPower(getSave(), id)) { persist(); after(id); } } }; });
  }
  const SEAL = { burada: 'Taşın bu eşikte çakılı.', kul: 'Taşı buraya taşımaya Kül Mührün yetmiyor.' };
  /* Eşik Odası'ndaki taş: çak, taşı veya bekle */
  function thresholdStone(s, after) {
    const { tas, kosu } = s.sonsuz, stop = sealBlock(s), price = sealPrice(s);
    return { state: tas ? 'var' : 'yok', text: tas ? `Mühür Taşı: ${tas.dalga}. dalga` : 'Mühür Taşı elinde', note: SEAL[stop] || (tas ? 'Buraya taşırsan ölünce bu ana dönersin.' : 'Çakarsan ölünce bu ana dönersin. Çakmazsan ölünce en baştan başlarsın. Tek taşın var.'),
      act: stop === 'burada' ? null : { text: tas ? `Buraya Taşı • ${price} Kül Mührü` : 'Mühür Taşını Çak', off: !!stop, run() { if (sealStone(getSave())) { persist(); log(`mühür taşı: ${kosu.dalga}`); after('tas'); } } } };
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
        badge: { ico: ending.rozet, ad: ending.ad, renk: ending.renk }, about: 'Bin bölümün ardında sonu olmayan bir çember var. Dalgalar senin gücüne bakmadan büyür. Buradaki güç yalnızca burada işler, yolda ve Ayna\'da yoktur.',
        go: { text: at ? `Çembere Dön • Dalga ${at + 1}` : 'Çembere Gir • Dalga 1', run: play }, purse: purse(kosu || tas), powers: powers(s, show),
        stone: { state: tas ? 'var' : 'yok', text: tas ? `Mühür Taşı: ${tas.dalga}. dalga` : 'Mühür Taşı çakılı değil', note: tas ? 'Ölünce o andaki dalgana, gücüne ve özüne dönersin.' : 'Taşı ancak her 10 dalgada bir gelen Eşik Odası\'nda çakabilirsin. Taşsız ölürsen 1. dalgaya düşersin.', act: tas ? { text: 'Taşı Kır', risk: true, ico: 'yenile', run: smash } : null },
        records: [['En yüksek dalga', formatBig(best.sonsuzEnYuksekDalga)], ['Yenilen Sonsuz Boss', formatBig(best.sonsuzBoss)], ['Taş çakmadan en yüksek dalga', formatBig(best.muhurTasiCakmadanEnYuksekDalga)]],
        notes: kosu ? [] : ['Güçler koşuda satın alınır: öz dalgalardan, Kül Mührü Eşik bosslarından gelir.']
      });
    }
  }
  async function smash() {
    const { dalga } = getSave().sonsuz.tas;
    if (!await ask('Mühür Taşı kırılsın mı?', `${dalga}. dalgadaki kaydın ve bütün Hiçlik Gücün gider, 1. dalgadan temiz başlarsın. Rekorların kalır.`, 'Evet, taşı kır') || !breakStone(getSave())) return;
    persist(); log('mühür taşı kırıldı'); toast('Taş kırıldı. Çember 1. dalgadan başlıyor.'); open();
  }

  /* ==================== KOŞU ==================== */
  function play() {
    let won = null, fell = null, from = 0, reached = 0, best = false, session = null; openRun(getSave()); persist();
    session = fight({
      title: () => 'Sonsuz Çember', wordsOf: () => null, bossOf: chief => chief?.ad || '',
      setup() { const s = getSave(), run = openRun(s); from = run.dalga; reached = from + 1; fell = null; best = false; return endlessSetup(s, geared()); },
      onEnter(n) { reached = n; },
      onRoom(w, n) { recordWave(getSave(), w); won = clearWave(getSave(), n, Math.min(1, w.hero.hp / w.hero.hpMax + w.plan.rooms[w.room].dinlen)); best ||= won.rekor; if (isThreshold(n)) log(`eşik ${n} geçildi`); persist(); },
      onPause(w) { if (w.phase === 'intro' || w.phase === 'fight') { leaveRun(getSave(), Math.min(w.entry, w.hero.hp / w.hero.hpMax)); persist(); } },
      onLost() { fell = fallRun(getSave()); log(`çember: ${reached}. dalgada düştü, dönüş ${fell.dalga}`); persist(true); },
      interlude: (an, n) => (an === 'ara' ? (then, screen, w) => rest(then, screen, w, n, won, () => session.leave()) : null),
      onResult(w, { again, leave }) {
        return {
          heading: 'Çember seni düşürdü', record: best ? 'Yeni en yüksek dalgan!' : '', gains: [], rows: [['Düştüğün dalga', String(reached)], ['En yüksek dalgan', formatBig(getSave().sonsuz.sonsuzEnYuksekDalga)]],
          note: fell.tas ? `Mühür Taşı seni ${fell.dalga}. dalgadaki ana döndürdü: gücün ve özün o andaki gibi.` : 'Çakılı taşın yoktu: Çember 1. dalgadan ve sıfır güçle başlıyor.',
          actions: [[fell.tas ? `Taştan Devam Et • Dalga ${fell.dalga + 1}` : 'Baştan Başla • Dalga 1', again, 'sonsuz'], ['Sonsuz Çember', () => leave(open), 'muhurtasi']]
        };
      }
    });
  }
  /* İki dalga arası: savaş durur, alınan güç sıradaki dalgada hemen işler. */
  function rest(then, screen, w, n, won, leave) {
    const edge = isThreshold(n), next = n + 1; let show = null; const after = () => { rearm(w); show(); };
    const view = () => { const s = getSave(); return { title: edge ? `Eşik Odası ${n} geçildi` : `Dalga ${n} geçildi`, note: `+${formatBig(won.oz)} Hiçlik Özü${won.kul ? ` • +${won.kul} Kül Mührü` : ''}`, record: ageOfWave(next) !== ageOfWave(n) ? `Sırada: ${AGE_NAMES[ageOfWave(next) - 1]}` : isThreshold(next) ? `Sırada: ${endlessChief(next).ad}` : '', purse: purse(s.sonsuz.kosu), powers: powers(s, after), stone: edge ? thresholdStone(s, after) : null, next: isThreshold(next) ? `Eşik Odasına Gir • ${next}` : `Sonraki Dalga • ${next}` }; };
    show = showBreak(screen, view, { onNext() { screen.close(); then(); }, onLeave: leave });
  }
  return { open, play, note: s => { const { kosu, tas, sonsuzEnYuksekDalga: n } = s.sonsuz, at = (kosu || tas)?.dalga; return at ? `Dalga ${at + 1} seni bekliyor` : n ? `En yüksek dalgan ${formatBig(n)}` : 'Yolun bittiği yerde başlar'; }, mark: s => (s.sonsuz.sonsuzEnYuksekDalga ? '' : '!') };
}
