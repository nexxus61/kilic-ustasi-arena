/* ============================================================================
 * ads.js — İsteğe bağlı ödüllü reklamın kuralları: hangi ödül, günde kaç kez, nerede kapalı. Reklam hiçbir yerde kendiliğinden açılmaz;
 * yalnızca oyuncunun bastığı düğme watchAd'i çağırır. Reklam ağını tanımaz: gösteren işlevi (play) dışarıdan alır, ağ değişince yalnızca o değişir.
 * Yolun altını, Kırık'ı ve gücü buradan hiç etkilenmez: reklamsız oyuncunun oyunu aynıdır.
 * ==========================================================================*/
import { actGold, actOf, lastAct } from './road.js';
import { turnDay } from './day.js';
import { earn } from './unlock.js';
import { isGrand } from './record.js';
import { BETRAYAL } from './story.js';
import { ownsGood } from './goods.js';
import { txt } from './i18n.js';

/* gunde: günlük hak; zincirde adım sayısı, 0: güne bağlı değil • pay: altının payı • can: ayağa kalkınca canın payı • kirik: Kırık ödülü */
export const ADS = Object.freeze({
  zafer: Object.freeze({ get ad() { return txt('ads.zafer.ad'); }, gunde: 0, pay: 0.35, kirik: 1 }),          // Perdenin kazandırdığı altına eklenir • kirik: yalnızca ilk kez yenilen büyük boss
  sans: Object.freeze({ get ad() { return txt('ads.sans.ad'); }, gunde: 0, can: 0.5, sure: 1.8 }),            // perde denemesi başına bir kez • sure: kalkınca dokunulmaz geçen saniye
  gorev: Object.freeze({ get ad() { return txt('ads.gorev.ad'); }, gunde: 2 }),
  ocak: Object.freeze({ get ad() { return txt('ads.ocak.ad'); }, gunde: 2, pay: 0.12 }),              // ulaştığın perdenin altınından
  kivilcim: Object.freeze({ get ad() { return txt('ads.kivilcim.ad'); }, gunde: 1, kirik: Object.freeze([1, 2]) }), // ilk kitapta, ikincisinde
  /* Mağaza'nın zincirleri: günde bir kez, peş peşe. pay: on adımın toplamı, ulaştığın perdenin altınından • kat: her adım öncekinin katı • durak, sicra: sıçrayan adımlar ve katları • kirik: adım adım, ilk kitapta ve ikincisinde */
  altinZinciri: Object.freeze({ get ad() { return txt('ads.altinZinciri.ad'); }, gunde: 10, pay: 1, kat: 1.2, durak: Object.freeze([5, 10]), sicra: 2 }),
  kirikZinciri: Object.freeze({ get ad() { return txt('ads.kirikZinciri.ad'); }, gunde: 3, kirik: Object.freeze([Object.freeze([1, 1, 2]), Object.freeze([1, 2, 3])]), durak: Object.freeze([3]) })
});
export const DAILY = Object.keys(ADS).filter(id => ADS[id].gunde);

/* ==================== KAYIT ==================== */
/* gun, an: sayılan gün (day.js) • sayac: bugün kullanılan haklar • sans: ikinci şansını kullanan perde, 0: kullanılmadı • kaldir: Reklamları Kaldır alınmış mı */
export const freshAds = () => ({ gun: 0, an: 0, sayac: Object.fromEntries(DAILY.map(id => [id, 0])), sans: 0, kaldir: false });
/* Yeni gün başladıysa haklar yenilenir. Saat geri alınınca yenilenmez. */
export function rollAds(save, today) { const r = save.reklam, { day, an, fresh } = turnDay(r, today); r.gun = day; r.an = an; if (fresh) for (const id of DAILY) r.sayac[id] = 0; return fresh; }
export function resetAds(save) { for (const id of DAILY) save.reklam.sayac[id] = 0; save.reklam.sans = 0; }
export function cleanAds(save, raw) {
  const r = save.reklam = freshAds(), whole = (v, max) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0); if (!raw || typeof raw !== 'object') return;
  r.gun = whole(raw.gun, 1e6); r.an = whole(raw.an, Number.MAX_SAFE_INTEGER); r.sans = whole(raw.sans, actOf(1000)); r.kaldir = raw.kaldir === true; for (const id of DAILY) r.sayac[id] = whole(raw.sayac?.[id], ADS[id].gunde);
}

/* ==================== KURAL ==================== */
/* Reklamları Kaldır'ı veya Kurucu Paketi'ni alan, Kurucu olan hesap ödülü beklemeden alır; günlük haklar aynı kalır. */
export const adFree = save => save.reklam.kaldir || save.kurucu || ownsGood(save, 'reklamsiz');
export const adLeft = (save, id) => (ADS[id].gunde ? ADS[id].gunde - save.reklam.sayac[id] : 1);
/* play(): reklamı gösterir; sonuna kadar izlendiyse true döner. Erken kapanan, açılamayan veya hata veren reklam ödül vermez. */
export async function watchAd(save, play) { if (adFree(save)) return true; try { return await play() === true; } catch { return false; } }

const five = n => Math.max(5, Math.round(n / 5) * 5);
export const boostGold = paid => Math.round(Math.max(0, paid) * ADS.zafer.pay);
export const boostShard = (n, first) => (first && isGrand(n) ? ADS.zafer.kirik : 0); // tekrar yenilen boss vermez: Kırık biriktirme yolu olmasın
export const forgeAid = save => five(actGold(lastAct(save.enBolum)) * ADS.ocak.pay);
export const sparkShards = save => ADS.kivilcim.kirik[save.hikaye.kitap === 2 ? 1 : 0];
/* Zincirin adımları: bugün her birinin vereceği, ilk adımdan sonuncuya. Oyuncu gün içinde perde geçerse kalan adımlar da büyür. */
const WEIGHTS = (({ gunde, kat, durak, sicra }) => { let w = 1; return Object.freeze(Array.from({ length: gunde }, (_, i) => (i ? w *= durak.includes(i + 1) ? sicra : kat : w))); })(ADS.altinZinciri), WHOLE = WEIGHTS.reduce((a, b) => a + b, 0);
const neat = n => (n < 100 ? Math.round(n) : five(n)); // ilk perdede beşe yuvarlamak iki adımı eşitlerdi
export const chainPrizes = (save, id) => (id === 'kirikZinciri' ? ADS[id].kirik[save.hikaye.kitap === 2 ? 1 : 0] : WEIGHTS.map(w => neat(actGold(lastAct(save.enBolum)) * ADS[id].pay * w / WHOLE)));
/* Sıradaki ödül: bir reklamın karşılığı bir adımdır, beklemeden alan kalanın hepsini birden toplar. */
export function chainNext(save, id) { const at = save.reklam.sayac[id], rest = chainPrizes(save, id).slice(at); return (adFree(save) ? rest : rest.slice(0, 1)).reduce((a, b) => a + b, 0); }
/* İkinci şans yalnızca yolun sıradan bölümündedir: düelloda, Sonsuz Çember'de ve 500'de hiç yoktur. n: düşülen bölüm */
export const chanceOpen = (save, plan, n) => !!n && !plan.duel && !plan.sonsuz && !plan.trial && n !== BETRAYAL && save.reklam.sans !== actOf(n);

/* ==================== ÖDÜL ==================== */
function spend(save, id) { if (adLeft(save, id) <= 0) return false; if (ADS[id].gunde) save.reklam.sayac[id]++; return true; }
/* Zaferin ödülü bir kez alınır; bunu düğmenin sahibi sağlar. Dönen: { altin, kirik } */
export function claimBoost(save, paid, n, first) { const altin = boostGold(paid), kirik = boostShard(n, first); earn(save, altin); save.kirik += kirik; return { altin, kirik }; }
/* Düştüğün odada, kaldığın yerden yarım canla kalkarsın (battle.js → revive); perdede bir kez. Kayda da yazılır: sayfa kapanırsa oda aynı canla bekler. */
export function claimChance(save, plan, n) { if (!chanceOpen(save, plan, n)) return false; save.reklam.sans = actOf(n); save.kosu = { bolum: n, can: ADS.sans.can }; return true; }
/* Perdeye baştan giren yeniden hak kazanır. */
export const freshChance = save => { save.reklam.sans = 0; };
export function claimAid(save) { if (!spend(save, 'ocak')) return 0; const gold = forgeAid(save); earn(save, gold); return gold; }
export function claimSpark(save) { if (!spend(save, 'kivilcim')) return 0; const n = sparkShards(save); save.kirik += n; return n; }
/* Dönen: kazanılan altın veya Kırık; zincir bugün bittiyse 0 */
export function claimChain(save, id) { const won = chainNext(save, id), steps = adFree(save) ? adLeft(save, id) : 1; if (!won) return 0; for (let i = 0; i < steps; i++) spend(save, id); if (id === 'kirikZinciri') save.kirik += won; else earn(save, won); return won; }
/* swap(): görevi değiştirir (daily.js → swapTask); değişmediyse hak harcanmaz. */
export function claimSwap(save, swap) { if (adLeft(save, 'gorev') <= 0 || !swap()) return false; return spend(save, 'gorev'); }
