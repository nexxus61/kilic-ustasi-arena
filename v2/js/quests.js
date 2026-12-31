/* ============================================================================
 * quests.js — Günlük Görevler'in aklı: günü çevirir, sayaçları savaşa bağlar, biteni haber verir ve ödülü toplar.
 * Görevlerin kuralı core/daily.js'tedir; saate duel-room.js bakar, günü dışarıdan alır.
 * ==========================================================================*/
import { GROUPS, PRIZE, TASKS, bonusGold, collectDaily, dailyName, joinDaily, readyGold, rollDaily, taskDone, taskGold, taskText } from './core/daily.js';
import { murmur, toast } from './shell/ui.js';
import { whisperOf } from './lines.js';
import { runTab } from './refuge.js';
import { questStrip, showQuests } from './shell/quest-screen.js';

const tr = n => n.toLocaleString('tr-TR');

/* today(): cihazın takvim günü • visit, persist, onBack: öteki sayfalardaki gibi */
export function createQuests({ getSave, persist, audio, quality, visit, onBack, today, ads = null, log = () => {} }) {
  /* Gün değiştiyse yeni görevler gelir; dünden kalan ödül eklenir. */
  function turn() {
    const { fresh, late } = rollDaily(getSave(), today()); if (!fresh) return;
    persist(); log(`görev: ${getSave().gunluk.gorev.join(', ')}`); if (late) toast(`Dünkü görevlerinden ${tr(late)} altın eklendi.`);
  }
  function tasks() {
    const s = getSave(), { gorev, sayac, alindi } = s.gunluk;
    return GROUPS.map((_, i) => { const t = TASKS[gorev[i]]; return { id: gorev[i], ico: t.ico, ...taskText(s, gorev[i]), now: sayac[i], goal: t.hedef, done: taskDone(s, i), paid: alindi[i], gold: taskGold(s) }; });
  }
  function collect(then) {
    const { gold, count, all } = collectDaily(getSave()); if (!count) return;
    persist(); audio.play('altin'); toast(all ? `Bugünün üç görevi de bitti: ${tr(gold)} altın` : `${tr(gold)} altın toplandı`); then();
  }
  function open() {
    const screen = showQuests({ title: dailyName(getSave()), onBack }), tab = runTab(screen.canvas, quality, { getSave, more: s => ({ yer: 'gorev', gorevler: GROUPS.map((_, i) => taskDone(s, i)) }) }); visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'gunluk_gorev'));
    function show() {
      turn(); const s = getSave(), list = tasks(), done = list.filter(t => t.done).length, gold = readyGold(s), paid = s.gunluk.alindi.every(Boolean);
      screen.show({
        gold: s.altin, tasks: list.map((t, i) => ({ ...t, swap: ads?.swap(i, show) })), aid: ads && { ad: 'Günlük Ocak Desteği', ne: 'İstersen ulaştığın perdenin ölçüsünde küçük bir altın. Almasan da yolun aynıdır.', offer: ads.aid(() => { tab.act('parla'); show(); }) }, sum: { heading: paid ? 'Bugünlük tamam' : `${done} / 3 bitti`, text: paid ? 'Yarın üç yeni görev gelir.' : 'Görevler savaşırken kendiliğinden ilerler; seçmen veya açman gerekmez.' },
        take: { text: gold ? 'Ödülü Topla' : paid ? 'Hepsi toplandı' : 'Toplanacak ödül yok', gold, off: !gold, run: () => collect(() => { tab.act('parla'); show(); }) }, bonus: { text: 'Üçü de bitince prim', gold: bonusGold(s), paid },
        notes: [`Ödüller ulaştığın perdeyle büyür: üç görev ve prim, bir perdenin altınının %${Math.round((PRIZE.each * 3 + PRIZE.all) * 100)} kadarıdır.`, 'Görevler gece yarısı, cihazının saatine göre yenilenir. Bitirip toplamadığın ödül kaybolmaz, ertesi gün altınına eklenir. Antrenman sayılmaz.']
      });
    }
  }
  return {
    open,
    /* Ana menünün şeridi. refresh(): ödül toplanınca menü yeniden çizilir */
    strip(refresh) { turn(); const list = tasks(); return questStrip({ tasks: list, title: dailyName(getSave()), text: `${list.filter(t => t.done).length} / 3 bitti`, gold: readyGold(getSave()), open, collect: () => collect(refresh) }); },
    /* Yeni başlayan savaşa bağlanır. */
    join(w) { turn(); joinDaily(w, getSave(), id => { persist(); audio.play('ulti_hazir'); toast(`${getSave().hikaye.kitap === 2 ? 'İz bulundu' : 'Görev tamam'}: ${taskText(getSave(), id).ad}`); }); }
  };
}
