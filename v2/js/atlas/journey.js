/* ============================================================================
 * journey.js — Yolcu: yalnızca kazandığını harcayarak n. bölüme gelen bir oyuncunun kaydı. Fiyatları, kilitleri ve kazancı
 * çekirdeğin kendi işlevleri uygular; burada yalnızca neyin önce alındığı yazılıdır. Terazi ve denge testleri "altının yettiği takım"ı buradan okur.
 * ==========================================================================*/
import { ACT, OPEN, actGold, actOf, goldAt, isBoss } from '../core/road.js';
import { freshSave } from '../core/save.js';
import { PARTS, STAMP_AT, blocked, priceOf, setStamp, upgrade } from '../core/forge.js';
import { BRANCHES, GATES, MASTERY, givePoint, setRule } from '../core/mastery.js';
import { ELEMENTS, SLOTS, setRune } from '../core/runes.js';
import { CHARMS, CHARM_SLOTS, setCharm } from '../core/charms.js';
import { RANK, ULTIS, raiseUlti, rankBlocked, setUlti } from '../core/ulti.js';
import { raiseCostume, wearCostume } from '../core/costumes.js';
import { COST, EMBERS, EMBER_PARTS, emberBlocked, forgeEmber, setEmber } from '../core/embers.js';
import { WAKES, awakeBlocked, awaken } from '../core/awaken.js';
import { dailyLeft, shardsFor, tierCount, tierOpen, winDuel } from '../core/duel.js';
import { PRIZE } from '../core/daily.js';
import { buy, earn } from '../core/unlock.js';
import { advanceStory, chooseHero } from '../core/story.js';

/* Kuşandığı: savaşta sınanan sıradan bir seçim; güçlü olsun diye aranmadı. */
export const TASTE = Object.freeze({
  damga: { namlu: 'uzun', agiz: 'testere', kabza: 'tel', balcak: 'cengel', zirh: 'dovme' }, kural: { vur: ['yay', 'ritim', 'bicme'], atil: ['uzunadim', 'karsilik', 'sogukkan'], don: ['cabuk', 'savurma', 'siper'] },
  run: ['kor', 'simsek', 'pas'], tilsim: ['kan', 'muska'], ulti: 'firtina', kostum: 'kizil', kirilim: { namlu: 'yanki', agiz: 'sicrama', kabza: 'soluk', balcak: 'ezici', zirh: 'sonkoz' }
});
/* gunluk: her gün üç görevi bitirir mi • perde: günde geçtiği perde • duello: Ayna'nın günlük payından aldığı oran • kese: ilk geçiş altınının katı • al: Demirci seviyelerinin bu oranını alır */
export const PACE = Object.freeze({ gunluk: 0, perde: 2, duello: 1, kese: 1, secim: TASTE, kahraman: 'alaz' });

/* n. bölüme gelen kayıt. Dönen: { save, kazanc, gun } */
export function journey(n, more = {}) {
  const p = { ...PACE, ...more, secim: { ...TASTE, ...more.secim } }, save = freshSave(1); let kazanc = 0, gun = 0;
  const gain = x => { const was = save.altin; earn(save, x); kazanc += save.altin - was; };
  if (p.kahraman) chooseHero(save, p.kahraman);
  for (let i = 1; i < Math.min(OPEN + 1, n); i++) {
    save.enBolum = i; gain(goldAt(i) * p.kese); if (!isBoss(i)) continue;
    advanceStory(save); gun = i / ACT / p.perde;
    if (p.gunluk) gain(actGold(actOf(i)) * (PRIZE.each * 3 + PRIZE.all) / p.perde * p.gunluk);
    duels(save, i / ACT, p); spend(save, p.secim);
  }
  return { save, kazanc, gun };
}
/* Yeni açılan kademeyi hemen dener, sonra günün payını toplar. */
function duels(save, act, p) {
  if (!p.duello) return;
  for (let i = save.ayna.gecti; i < tierCount() && tierOpen(save, i); i++) winDuel(save, i, 1);
  if (act % p.perde) return; // gün ancak bu kadar perdede bir döner
  const day = 1 + act / p.perde, had = save.kirik; let most = Infinity;
  for (let i = save.ayna.gecti - 1; i >= 0 && save.kirik - had < most; i--) { if (i === save.ayna.gecti - 1) { winDuel(save, i, day); most = (save.kirik - had + dailyLeft(save)) * p.duello; } else if (shardsFor(save, i)) winDuel(save, i, day); }
}
const RULE = 0.15; // yeni bir kural, aynı paraya alınan düz güçten önce gelir
/* En ucuz işi önce yapar; parası yetmezse onun için biriktirir. */
function spend(save, t) {
  const m = save.ustalik; for (const b of BRANCHES) { while (givePoint(save, b)); GATES.forEach((_, i) => { if (m.puan[b] >= GATES[i]) setRule(save, b, i, t.kural[b]?.[i] || MASTERY[b].kat[i][0].id); }); }
  for (const [table, list, want] of [[ELEMENTS, save.runler.acik, new Set(t.run)], [CHARMS, save.tilsim.acik, new Set(t.tilsim)], [ULTIS, save.ulti.acik, new Set([t.ulti])]]) for (const id of want) if (id) buy(save, table[id], id, list);
  SLOTS.forEach((_, i) => setRune(save, i, t.run[i])); CHARM_SLOTS.forEach((_, i) => setCharm(save, i, t.tilsim[i])); if (!setUlti(save, t.ulti)) setUlti(save, 'firtina');
  if (!save.kostum.seviye[t.kostum]) raiseCostume(save, t.kostum); wearCostume(save, t.kostum);
  for (let done = false; !done;) {
    const s = save.kostum.secili, u = save.ulti.secili, works = [], add = (stop, price, weight, run) => { if (!stop || stop === 'altin') works.push({ stop, at: price * weight, run }); };
    for (const part of Object.keys(PARTS)) add(blocked(save, part), priceOf(save.demirci.seviye[part]), 1, () => { upgrade(save, part); if (save.demirci.seviye[part] >= STAMP_AT) setStamp(save, part, t.damga[part]); });
    if (u) add(rankBlocked(save, u), RANK.altin.price[save.ulti.altin[u]], 1, () => raiseUlti(save, u));
    if (save.hikaye.kitap === 2) {
      for (const part of EMBER_PARTS) add(emberBlocked(save, part), COST.altin[save.kirilim.kademe[part]], RULE, () => { forgeEmber(save, part); setEmber(save, part, t.kirilim[part] || EMBERS[part][0].id); });
      for (const [kol, ids] of [['kostum', [s]], ['run', new Set(save.runler.yuva)], ['yemin', [u]]]) for (const id of ids) if (id) add(awakeBlocked(save, kol, id), WAKES[kol].altin[WAKES[kol].of(save)[id]], RULE, () => awaken(save, kol, id));
    }
    works.sort((a, b) => a.at - b.at); done = !works.length || !!works[0].stop; if (!done) works[0].run(); // sıradaki iş için para biriktirir
  }
  const s = save.kostum.secili, u = save.ulti.secili; while (raiseCostume(save, s)); while (u && raiseUlti(save, u, 'kirik')); // Kırık'ın kalanı: giydiği ve kullandığı
}
