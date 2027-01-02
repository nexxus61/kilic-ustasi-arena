/* ============================================================================
 * quests.js — Günlük Görevler'in aklı: günü çevirir, sayaçları savaşa bağlar, biteni haber verir ve ödülü toplar.
 * Görevlerin kuralı core/daily.js'tedir; saate duel-room.js bakar, günü dışarıdan alır.
 * ==========================================================================*/
import { GROUPS, PRIZE, TASKS, bonusGold, collectDaily, dailyName, joinDaily, readyGold, rollDaily, taskDone, taskGold, taskText } from './core/daily.js';
import { murmur, toast } from './shell/ui.js';
import { whisperOf } from './lines.js';
import { runTab } from './refuge.js';
import { questStrip, showQuests } from './shell/quest-screen.js';
import { locale, txt } from './core/i18n.js';

const tr = n => n.toLocaleString(locale());

/* today(): cihazın takvim günü • visit, persist, onBack: öteki sayfalardaki gibi */
export function createQuests({ getSave, persist, audio, quality, visit, onBack, today, ads = null, log = () => {} }) {
  /* Gün değiştiyse yeni görevler gelir; dünden kalan ödül eklenir. */
  function turn() {
    const { fresh, late } = rollDaily(getSave(), today()); if (!fresh) return;
    persist(); log(txt('quests.createQuests.turn', { a: getSave().gunluk.gorev.join(', ') })); if (late) toast(txt('quests.createQuests.turn.2', { a: tr(late) }));
  }
  function tasks() {
    const s = getSave(), { gorev, sayac, alindi } = s.gunluk;
    return GROUPS.map((_, i) => { const t = TASKS[gorev[i]]; return { id: gorev[i], ico: t.ico, ...taskText(s, gorev[i]), now: sayac[i], goal: t.hedef, done: taskDone(s, i), paid: alindi[i], gold: taskGold(s) }; });
  }
  function collect(then) {
    const { gold, count, all } = collectDaily(getSave()); if (!count) return;
    persist(); audio.play('altin'); toast(all ? txt('quests.createQuests.collect', { a: tr(gold) }) : txt('quests.createQuests.collect.2', { a: tr(gold) })); then();
  }
  function open() {
    const screen = showQuests({ title: dailyName(getSave()), onBack }), tab = runTab(screen.canvas, quality, { getSave, more: s => ({ yer: 'gorev', gorevler: GROUPS.map((_, i) => taskDone(s, i)) }) }); visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'gunluk_gorev'));
    function show() {
      turn(); const s = getSave(), list = tasks(), done = list.filter(t => t.done).length, gold = readyGold(s), paid = s.gunluk.alindi.every(Boolean);
      screen.show({
        gold: s.altin, tasks: list.map((t, i) => ({ ...t, swap: ads?.swap(i, show) })), aid: ads && { ad: txt('quests.show.aid.ad'), ne: txt('quests.show.aid.ne'), offer: ads.aid(() => { tab.act('parla'); show(); }) }, sum: { heading: paid ? txt('quests.show.sum.heading') : txt('quests.show.sum.heading.2', { done }), text: paid ? txt('quests.show.sum.text') : txt('quests.show.sum.text.2') },
        take: { text: gold ? txt('quests.show.take.text') : paid ? txt('quests.show.take.text.2') : txt('quests.show.take.text.3'), gold, off: !gold, run: () => collect(() => { tab.act('parla'); show(); }) }, bonus: { text: txt('quests.show.bonus.text'), gold: bonusGold(s), paid },
        notes: [txt('quests.show.notes.0', { a: Math.round((PRIZE.each * 3 + PRIZE.all) * 100) }), txt('quests.show.notes.1')]
      });
    }
  }
  return {
    open, turn,
    /* Ana menünün şeridi. refresh(): ödül toplanınca menü yeniden çizilir */
    strip(refresh) { turn(); const list = tasks(); return questStrip({ tasks: list, title: dailyName(getSave()), text: txt('quests.createQuests.strip.text', { a: list.filter(t => t.done).length }), gold: readyGold(getSave()), open, collect: () => collect(refresh) }); },
    /* Yeni başlayan savaşa bağlanır. */
    join(w) { turn(); joinDaily(w, getSave(), id => { persist(); audio.play('ulti_hazir'); toast(`${getSave().hikaye.kitap === 2 ? txt('quests.createQuests.join') : txt('quests.createQuests.join.2')}: ${taskText(getSave(), id).ad}`); }); }
  };
}
