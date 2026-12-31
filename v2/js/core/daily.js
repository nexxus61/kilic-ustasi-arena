/* ============================================================================
 * daily.js — Günlük Görevler: her gün üç görev, biri yoldan, biri hünerden, biri araçlarından. Gün cihazın takvimindendir
 * (day.js), sunucu yoktur; aynı gün herkese aynı sırayı verir. Sayaçlar savaşın haberlerinden beslenir (hooks.js), savaşın kendisi
 * görevleri bilmez. Ödül altındır ve ulaştığın perdeyle büyür; yol uzayınca kendiliğinden ölçeklenir.
 * ==========================================================================*/
import { actGold, lastAct } from './road.js';
import { turnDay } from './day.js';
import { earn, passed } from './unlock.js';
import { tierOpen } from './duel.js';
import { activeRunes } from './runes.js';
import { activeEmbers, emberOpen } from './embers.js';
import { wokenOf } from './awaken.js';
import { listen } from './hooks.js';
import { txt } from './i18n.js';

const road = n => n.bolum > 0, hit = kind => () => ({ isabet: (_, n) => n.kind === kind }), any = type => () => ({ [type]: () => true });
const clean = () => { let hurt = false; return { oda() { hurt = false; }, yara() { hurt = true; }, temiz: (_, n) => road(n) && !hurt }; };
const duelOver = () => ({ zafer: w => !!w.plan.duel, yenilgi: w => !!w.plan.duel });
/* Üstündeki kostüm, takılı rünler veya ulti uyanmış mı */
const worn = s => wokenOf(s) > 0;
const burning = s => emberOpen(s) && Object.keys(activeEmbers(s)).length > 0;
/* 501'den sonra aynı görevler aynı ödülle sürer, sözü değişir: Çember'de Sevgili'nin izini sürersin (STORY.md → On iki ipucu). iz: [ad, söz]
 * hedef: kaç kez • acik(kayıt): bugün yapılabilir mi • say(): haber → sayılır mı; her savaşta yeniden kurulur */
export const TASKS = Object.freeze({
  oda: { grup: 'yol', get ad() { return txt('daily.oda.ad'); }, get ne() { return txt('daily.oda.ne'); }, get iz() { return [txt('daily.oda.iz.0'), txt('daily.oda.iz.1')]; }, ico: 'yol', hedef: 6, say: () => ({ temiz: (_, n) => road(n) }) },
  olum: { grup: 'yol', get ad() { return txt('daily.olum.ad'); }, get ne() { return txt('daily.olum.ne'); }, get iz() { return [txt('daily.olum.iz.0'), txt('daily.olum.iz.1')]; }, ico: 'kafa', hedef: 40, say: any('olum') },
  boss: { grup: 'yol', get ad() { return txt('daily.boss.ad'); }, get ne() { return txt('daily.boss.ne'); }, get iz() { return [txt('daily.boss.iz.0'), txt('daily.boss.iz.1')]; }, ico: 'usta', hedef: 1, acik: s => passed(s) >= 1, say: () => ({ temiz: (_, n) => road(n) && n.boss }) },
  kusursuz: { grup: 'huner', get ad() { return txt('daily.kusursuz.ad'); }, get ne() { return txt('daily.kusursuz.ne'); }, get iz() { return [txt('daily.kusursuz.iz.0'), txt('daily.kusursuz.iz.1')]; }, ico: 'atil', hedef: 6, say: any('kusursuz') },
  sersem: { grup: 'huner', get ad() { return txt('daily.sersem.ad'); }, get ne() { return txt('daily.sersem.ne'); }, get iz() { return [txt('daily.sersem.iz.0'), txt('daily.sersem.iz.1')]; }, ico: 'balcak', hedef: 12, say: any('sersem') },
  yarasiz: { grup: 'huner', get ad() { return txt('daily.yarasiz.ad'); }, get ne() { return txt('daily.yarasiz.ne'); }, get iz() { return [txt('daily.yarasiz.iz.0'), txt('daily.yarasiz.iz.1')]; }, ico: 'can', hedef: 2, say: clean },
  don: { grup: 'arac', get ad() { return txt('daily.don.ad'); }, get ne() { return txt('daily.don.ne'); }, get iz() { return [txt('daily.don.iz.0'), txt('daily.don.iz.1')]; }, ico: 'don', hedef: 25, say: hit('don') },
  tepkime: { grup: 'arac', get ad() { return txt('daily.tepkime.ad'); }, get ne() { return txt('daily.tepkime.ne'); }, get iz() { return [txt('daily.tepkime.iz.0'), txt('daily.tepkime.iz.1')]; }, ico: 'run', hedef: 10, acik: s => new Set(activeRunes(s).filter(Boolean)).size > 1, say: any('tepkime') },
  tuzak: { grup: 'arac', get ad() { return txt('daily.tuzak.ad'); }, get ne() { return txt('daily.tuzak.ne'); }, get iz() { return [txt('daily.tuzak.iz.0'), txt('daily.tuzak.iz.1')]; }, ico: 'dag', hedef: 8, acik: s => passed(s) >= 1, say: hit('tuzak') },
  ulti: { grup: 'arac', get ad() { return txt('daily.ulti.ad'); }, get ne() { return txt('daily.ulti.ne'); }, get iz() { return [txt('daily.ulti.iz.0'), txt('daily.ulti.iz.1')]; }, ico: 'ulti', hedef: 4, acik: s => !!s.ulti.secili, say: any('ulti') },
  ayna: { grup: 'arac', get ad() { return txt('daily.ayna.ad'); }, get ne() { return txt('daily.ayna.ne'); }, get iz() { return [txt('daily.ayna.iz.0'), txt('daily.ayna.iz.1')]; }, ico: 'ayna', hedef: 1, acik: s => tierOpen(s, 0), say: duelOver },
  kirilan: { grup: 'huner', get ad() { return txt('daily.kirilan.ad'); }, get ne() { return txt('daily.kirilan.ne'); }, ico: 'oz', hedef: 20, acik: burning, say: any('kirilim') },
  uyanan: { grup: 'arac', get ad() { return txt('daily.uyanan.ad'); }, get ne() { return txt('daily.uyanan.ne'); }, ico: 'kirik', hedef: 8, acik: worn, say: () => ({ temiz: (_, n) => road(n) }) }
});
export const GROUPS = Object.freeze(['yol', 'huner', 'arac']);
/* Görevin o kitaptaki adı ve sözü */
export const taskText = (save, id) => { const { ad, ne, iz } = TASKS[id]; return iz && save.hikaye.kitap === 2 ? { ad: iz[0], ne: iz[1] } : { ad, ne }; };
export const dailyName = save => (save.hikaye.kitap === 2 ? txt('daily.dailyName') : txt('daily.dailyName.2'));
/* Bir perdenin altınından pay: üç görev ve üçünün primi birlikte yarım perde eder. */
export const PRIZE = Object.freeze({ each: 0.1, all: 0.2 });
const DAYS = 1e6;

/* ==================== ÖDÜL ==================== */
const five = n => Math.round(n / 5) * 5;
export const taskGold = save => five(actGold(lastAct(save.enBolum)) * PRIZE.each);
export const bonusGold = save => five(actGold(lastAct(save.enBolum)) * PRIZE.all);

/* ==================== GÜN ==================== */
/* gun: son sayılan gün • an: o günün gerçek başlangıcı (day.js) • gorev: üç görevin adı • sayac: ilerleme • alindi: ödülü alınanlar • toplam: bugüne kadar bitirilen görev */
export const freshDaily = () => ({ gun: 0, an: 0, gorev: ['', '', ''], sayac: [0, 0, 0], alindi: [false, false, false], toplam: 0 });
/* Ardışık iki gün aynı görev gelmez; üç sıra birbirinden kayarak döner. */
export function tasksOf(save, day) {
  return GROUPS.map((g, i) => { const list = Object.keys(TASKS).filter(id => TASKS[id].grup === g && (!TASKS[id].acik || TASKS[id].acik(save))); return list[(day + (i ? Math.floor(day / (i * list.length)) : 0)) % list.length]; });
}
/* Yeni gün başladıysa görevler değişir. Bitirilip toplanmamış ödül yanmaz, altına eklenir. Dönen: { fresh, late } • late: eklenen altın */
export function rollDaily(save, today) {
  const d = save.gunluk, { day, an, fresh } = turnDay(d, today); let late = 0; d.gun = day; d.an = an;
  if (fresh) { late = collectDaily(save).gold; d.gorev = tasksOf(save, day); d.sayac = [0, 0, 0]; d.alindi = [false, false, false]; }
  return { fresh, late };
}
/* Beğenilmeyen görev aynı gruptan başkasıyla değişir ve sayacı sıfırdan başlar; biten görev değişmez. Dönen: yeni görev, yoksa '' */
export function swapTask(save, i) {
  const d = save.gunluk, now = d.gorev[i]; if (!now || taskDone(save, i)) return '';
  const list = Object.keys(TASKS).filter(id => TASKS[id].grup === GROUPS[i] && (!TASKS[id].acik || TASKS[id].acik(save))), next = list[(list.indexOf(now) + 1) % list.length]; if (!next || next === now) return '';
  d.gorev[i] = next; d.sayac[i] = 0; return next;
}
export const taskDone = (save, i) => { const { gorev, sayac } = save.gunluk; return !!gorev[i] && sayac[i] >= TASKS[gorev[i]].hedef; };
export const taskReady = (save, i) => taskDone(save, i) && !save.gunluk.alindi[i];
/* Toplanabilecek altın; üçüncüsü de bitince prim eklenir. */
export function readyGold(save) {
  const d = save.gunluk, n = GROUPS.filter((_, i) => taskReady(save, i)).length;
  return n ? n * taskGold(save) + (d.gorev.every((_, i) => taskDone(save, i)) ? bonusGold(save) : 0) : 0;
}
/* Bitenlerin hepsi tek dokunuşla toplanır. Dönen: { gold, count, all } */
export function collectDaily(save) {
  const d = save.gunluk, gold = readyGold(save); let count = 0;
  d.gorev.forEach((_, i) => { if (taskReady(save, i)) { d.alindi[i] = true; count++; } });
  earn(save, gold); d.toplam += count; return { gold, count, all: count > 0 && d.alindi.every(Boolean) };
}

/* ==================== SAVAŞ ==================== */
/* Bugünün görevlerini savaşın haberlerine bağlar. done(görevin adı): hedefe tam şimdi varıldı */
export function joinDaily(w, save, done = () => {}) {
  save.gunluk.gorev.forEach((id, i) => {
    const t = TASKS[id]; if (!t || taskDone(save, i)) return;
    listen(w, Object.fromEntries(Object.entries(t.say()).map(([type, counts]) => [type, (world, n) => {
      const d = save.gunluk; if (counts(world, n) !== true || d.gorev[i] !== id || taskDone(save, i)) return;
      if (++d.sayac[i] >= t.hedef) done(id);
    }])));
  });
}

/* ==================== ONARIM ==================== */
const whole = (v, max) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
/* Bozuk görev listesi güne sayılmaz: gün sıfırlanır, sıradaki açılışta yenisi gelir. Toplam kalır. */
export function cleanDaily(raw) {
  const d = freshDaily(), list = f => (Array.isArray(raw[f]) ? raw[f] : []); d.toplam = whole(raw.toplam, DAYS);
  const names = list('gorev'); if (!GROUPS.every((g, i) => typeof names[i] === 'string' && Object.hasOwn(TASKS, names[i]) && TASKS[names[i]].grup === g)) return d;
  d.gun = whole(raw.gun, DAYS); d.an = whole(raw.an, Number.MAX_SAFE_INTEGER); d.gorev = GROUPS.map((_, i) => names[i]);
  d.sayac = d.gorev.map((id, i) => whole(list('sayac')[i], TASKS[id].hedef)); d.alindi = d.gorev.map((id, i) => list('alindi')[i] === true && d.sayac[i] >= TASKS[id].hedef);
  return d;
}
