/* ============================================================================
 * mastery.js — Ustalık: perde bosslarından puan gelir, puan VUR, ATIL veya DÖN'e gider ve o hamleye yeni kural kazandırır.
 * Savaş puanları bilmez; yalnızca takımı (kit) okur: sayılar orada değişir, davranış değiştiren kurallar kit.has'ta durur.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { TAU } from './geometry.js';
import { STAMPS } from './forge.js';
import { ACT, PILOT } from './road.js';

export const GATES = Object.freeze([1, 3, 5]);            // dalın kaçıncı puanında yeni kural seçilir
export const BRANCH_MAX = GATES[GATES.length - 1];
/* Kuralların bütün sayıları. Bir katın iki kuralı güçte denktir, oynayışı değiştirir. */
export const RULES = Object.freeze({
  arc: 6, arcReach: 1.12, thrust: Object.freeze({ arc: 0.75, reach: 1.5, dmg: 1.2, push: 1.25, step: 1.5 }), open: 1.4, rhythm: Object.freeze({ step: 0.03, max: 5, keep: 2.5 }), crush: 1.5,
  twin: 1.15, far: 1.3, farSafe: 0.09, riposte: 3, shadow: Object.freeze({ dmg: 1.8, poise: 18, push: 60, half: 24 }), cool: Object.freeze({ perfect: 0.24, slow: 1 }), guard: 0.04,
  ring: 1.32, quick: 0.35, pull: Object.freeze({ range: 230, force: 1700, push: 0.8 }), fling: Object.freeze({ push: 3.2, time: 0.45, dmg: 1.6, poise: 60 }), back: Object.freeze({ dmg: 2.2, speed: 1.35 }), wind: Object.freeze({ back: 1, most: 0.5 }) // most: bir DÖN'ün geri kazanabileceği en çok pay
});
const pct = n => Math.round(n * 100), sn = n => n.toLocaleString('tr-TR');
/* per: puan başına küçük kazanç • kat: her kapıda sunulan iki kural */
export const MASTERY = Object.freeze({
  vur: { ad: 'VUR', per: 0.02, etki: n => `+%${n * 2} hasar`, kat: [
    [{ id: 'yay', ad: 'Geniş Yay', ne: 'Zincirin son savuruşu neredeyse tam daire çizer, arkandakini de keser.' }, { id: 'saplama', ad: 'Saplama', ne: `Zincirin son savuruşu uzun bir saplama olur: önündeki sırayı deler, %${pct(RULES.thrust.dmg - 1)} daha sert vurur.` }],
    [{ id: 'acik', ad: 'Açık Yakala', ne: `Iskalayıp açık kalan veya sersemleyen rakibe %${pct(RULES.open - 1)} daha sert vurursun.` }, { id: 'ritim', ad: 'Ritim Tut', ne: `Üst üste isabet ettikçe %${pct(RULES.rhythm.step * RULES.rhythm.max)}'e kadar hızlanırsın. Darbe yiyince söner.` }],
    [{ id: 'bicme', ad: 'Biçme', ne: 'Rakip düşürünce sıradaki savuruşun hemen zincirin sonuncusu olur.' }, { id: 'belkir', ad: 'Bel Kır', ne: `Zincirin son savuruşu dengeyi %${pct(RULES.crush - 1)} daha çok bozar, rakip daha çabuk sersemler.` }]
  ] },
  atil: { ad: 'ATIL', per: 0.03, etki: n => `%${n * 3} daha çabuk dolar`, kat: [
    [{ id: 'cift', ad: 'Çift Adım', ne: 'Arka arkaya iki kez atılırsın. Dolması biraz uzar.' }, { id: 'uzunadim', ad: 'Uzun Adım', ne: `%${pct(RULES.far - 1)} daha uzağa atılırsın, darbe işlemeyen anın da biraz uzar.` }],
    [{ id: 'karsilik', ad: 'Karşılık', ne: 'Kusursuz kaçınmadan sonraki ilk vuruşun kesin kritiktir.' }, { id: 'golge', ad: 'Gölge İzi', ne: 'İçinden geçtiğin her rakibi kesersin.' }],
    [{ id: 'sogukkan', ad: 'Soğukkanlı', ne: 'Daha erken atılsan da kusursuz sayılır, rakipler daha uzun yavaşlar.' }, { id: 'kalkanadim', ad: 'Kalkan Adımı', ne: `Kusursuz kaçınma canının %${pct(RULES.guard)}'ü kadar kalkan verir. Birikmez, kırılınca yenilenir.` }]
  ] },
  don: { ad: 'DÖN', per: 0.04, etki: n => `%${n * 4} daha çabuk dolar`, kat: [
    [{ id: 'cember', ad: 'Geniş Çember', ne: `Dönüşün %${pct(RULES.ring - 1)} daha uzağa yetişir.` }, { id: 'cabuk', ad: 'Çabuk Dönüş', ne: 'Hazırlığı üçte birine iner: saldıran rakibi son anda durdurursun.' }],
    [{ id: 'girdap', ad: 'Girdap', ne: 'Dönmeden önce çevrendeki rakipleri dibine çeker.' }, { id: 'savurma', ad: 'Savurma', ne: 'Rakipleri uzağa fırlatır. Duvara veya birbirine çarpan ezilir ve sarsılır.' }],
    [{ id: 'siper', ad: 'Siper Dönüş', ne: 'Dönerken darbe işlemez, oklar sahibine geri döner.' }, { id: 'yel', ad: 'Çelik Yel', ne: `Kestiği her rakip DÖN'ü ${sn(RULES.wind.back)} saniye erken doldurur; bir dönüş en çok bekleyişin yarısını geri kazanır.` }]
  ] }
});
export const BRANCHES = Object.freeze(Object.keys(MASTERY));

/* ==================== PUAN ==================== */
/* İlk çağın her perdesi bir puandır; kalan beşi seyrelerek gelir. Son puan 550. bölümün bossundadır, üç dal orada tamamlanır. */
const EARLY = PILOT / ACT, LATE = 9;
export const POINTS = BRANCH_MAX * Object.keys(MASTERY).length;
export const pointsOf = enBolum => { const acts = Math.floor(enBolum / ACT); return acts <= EARLY ? acts : Math.min(POINTS, EARLY + Math.floor((acts - EARLY) / LATE)); };
/* k. puanı hangi perdenin bossu verir? */
export const pointAct = k => (k <= EARLY ? k : EARLY + (k - EARLY) * LATE);
export const spentPoints = m => BRANCHES.reduce((n, b) => n + m.puan[b], 0);
export const pointsLeft = save => pointsOf(save.enBolum) - spentPoints(save.ustalik);
export const freshMastery = () => ({ puan: Object.fromEntries(BRANCHES.map(b => [b, 0])), secim: Object.fromEntries(BRANCHES.map(b => [b, GATES.map(() => '')])) });
export const gateOpen = (m, branch, tier) => m.puan[branch] >= GATES[tier];
/* Kapısı açılmış ama kuralı seçilmemiş kat sayısı. */
export const unchosen = m => BRANCHES.reduce((n, b) => n + GATES.filter((_, i) => gateOpen(m, b, i) && !m.secim[b][i]).length, 0);
export function givePoint(save, branch) {
  if (!Object.hasOwn(MASTERY, branch) || pointsLeft(save) <= 0 || save.ustalik.puan[branch] >= BRANCH_MAX) return false;
  save.ustalik.puan[branch]++; return true;
}
export const isRule = (branch, tier, id) => !!MASTERY[branch]?.kat[tier]?.some(r => r.id === id);
export function setRule(save, branch, tier, id) {
  if (!isRule(branch, tier, id) || !gateOpen(save.ustalik, branch, tier)) return false;
  save.ustalik.secim[branch][tier] = id; return true;
}
/* Puanları geri almak bedavadır. Seçimler unutulmaz: puan geri verilince aynı kural döner. */
export function takeBack(save) { for (const b of BRANCHES) save.ustalik.puan[b] = 0; }
export const activeRules = m => BRANCHES.flatMap(b => m.secim[b].filter((id, i) => id && gateOpen(m, b, i)));

/* ==================== TAKIMA İŞLEME ==================== */
/* kit: forge.js → kitOf() çıktısı. Yenisini döndürür. */
export function trained(kit, m = freshMastery()) {
  const at = b => m.puan[b] * MASTERY[b].per;
  return withRules({
    ...kit, base: { ...kit.base, dmg: kit.base.dmg * (1 + at('vur')) }, swing: kit.swing.map(s => ({ ...s, dmg: s.dmg * (1 + at('vur')) })),
    dash: { ...kit.dash, rest: kit.dash.rest * (1 - at('atil')) }, spin: { ...kit.spin, rest: kit.spin.rest * (1 - at('don')) }
  }, activeRules(m));
}
/* Kurallar zincirin sonuncusuna işler. Son savuruşun bütçedeki payı kahramana göre değişir: pay, aynı kuralın iki kahramana aynı gücü vermesini sağlar. */
export function withRules(kit, ids) {
  const has = { ...kit.has }, swing = kit.swing.map(s => ({ ...s })), dash = { ...kit.dash }, spin = { ...kit.spin }, last = swing.at(-1), wide = has.enli ? STAMPS.arc : 0, { pay } = kit;
  for (const id of ids) has[id] = true;
  if (has.yay) last.arc = Math.min(TAU - 0.1, last.arc + (RULES.arc - last.arc) * Math.min(1, pay.vurus) + wide); // ağır bitiricinin yayı biraz dar açılır: kalabalıkta iki stil de aynı payı alsın
  if (has.yay) last.reach *= RULES.arcReach;
  if (has.saplama) { const t = RULES.thrust; last.thrust = true; last.arc = t.arc + wide; last.reach *= t.reach; last.dmg *= 1 + (t.dmg - 1) * pay.vurus; last.push *= t.push; last.step *= t.step; }
  if (has.belkir) last.poise *= 1 + (RULES.crush - 1) * pay.sarsma;
  if (has.cift) dash.rest *= RULES.twin;
  if (has.uzunadim) { dash.dist *= RULES.far; dash.safe += RULES.farSafe; }
  if (has.sogukkan) { dash.perfect = RULES.cool.perfect; dash.safe = Math.max(dash.safe, RULES.cool.perfect); dash.slow = RULES.cool.slow; }
  if (has.cember) spin.reach *= RULES.ring;
  if (has.cabuk) { spin.windup *= RULES.quick; spin.recover *= RULES.quick; }
  if (has.girdap) spin.push *= RULES.pull.push;
  if (has.savurma) spin.push = HERO.spin.push * RULES.fling.push; // geri itmeyen DÖN de fırlatır
  return { ...kit, has, swing, dash, spin };
}
