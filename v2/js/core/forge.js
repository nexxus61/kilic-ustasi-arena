/* ============================================================================
 * forge.js — Demirci: kılıcın dört parçası ve zırh. Seviyeler, bedeller, damgalar, kılıcın ağırlığı ve hepsinden çıkan
 * savaş takımı (kit). Savaş yalnızca takımı okur, seviyeleri bilmez.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { ACT, PILOT, lastAct } from './road.js';
import { GOLD_CAP } from './unlock.js';

export const CORE = 20, DEEP = 60, MAX_LEVEL = 110, STAMP_AT = 5; // CORE: ilk çağın son seviyesi, sonrası perde başına bir seviyedir • DEEP: 500'ün seviyesi. Yasak Ocak'ta her seviye bir öncekinden az güç verir, son seviye 991'de açılır
export const FADE = 0.97; // Yasak Ocak'ta her seviyenin bir öncekine göre payı
const FIRST_ACTS = PILOT / ACT, tr = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
/* Yasak Ocak'ın n. seviyeye kadar verdiği, 'late' seviye cinsinden: elli seviye yaklaşık yirmi beşe bedeldir. */
const faded = n => (n > DEEP ? FADE * (1 - FADE ** (n - DEEP)) / (1 - FADE) : 0);
/* Parçanın n. seviyedeki payı: ilk çağda hızlı, 500'e kadar düz, sonra gittikçe daralan. */
export const gainOf = (part, n) => PARTS[part].per * Math.min(CORE, n) + PARTS[part].late * (Math.max(0, Math.min(DEEP, n) - CORE) + faded(n));
/* Can 500'e kadar tam sayıdır; Yasak Ocak'ta ondalıklı büyür, yoksa daralan seviyelerin bazısı hiçbir şey vermezdi. */
const lifeAt = n => { const x = HERO.hp * (1 + gainOf('zirh', n)); return n > DEEP ? Math.round(x * 10) / 10 : Math.round(x); };
/* per: ilk yirmi seviyenin her biri • late: sonrakilerin her biri • etki: ekranda gösterilen toplam • Damgalar güçte denktir, oynayışı değiştirir. */
export const PARTS = Object.freeze({
  namlu: { ad: 'Namlu', ne: 'Her darben daha çok can götürür.', per: 0.03, late: 0.01, etki: n => `+%${tr(gainOf('namlu', n) * 100)} hasar`,
    damga: [{ id: 'enli', ad: 'Enli Namlu', ne: 'Savuruşun yayı genişler, yanındakileri de keser.' }, { id: 'uzun', ad: 'Uzun Namlu', ne: 'Kılıcın uzar; ucuyla vurunca %20 daha sert keser.' }] },
  agiz: { ad: 'Ağız', ne: 'Kritik vuruş ihtimalin artar. Kritik, 1,8 kat hasardır.', per: 0.01, late: 0.004, etki: n => `%${tr((HERO.crit.chance + gainOf('agiz', n)) * 100)} kritik`,
    damga: [{ id: 'testere', ad: 'Testere Ağız', ne: 'Kritik vuruş rakibi 3 saniye kanatır.' }, { id: 'jilet', ad: 'Jilet Ağız', ne: 'Arkadan vuruş her zaman kritiktir.' }] },
  kabza: { ad: 'Kabza', ne: 'Kılıcı daha çabuk savurursun.', per: 0.01, late: 0.002, etki: n => `+%${tr((1 / (1 - gainOf('kabza', n)) - 1) * 100)} savuruş hızı`,
    damga: [{ id: 'deri', ad: 'Deri Kabza', ne: 'Darbe yiyince DÖN\'ün kalan bekleyişi yarıdan fazla kısalır.' }, { id: 'tel', ad: 'Tel Kabza', ne: 'Her isabetli savuruş DÖN\'ü biraz doldurur.' }] },
  balcak: { ad: 'Balçak', ne: 'Rakibin dengesini daha çabuk bozar, onu sersemletirsin.', per: 0.035, late: 0.012, etki: n => `+%${tr(gainOf('balcak', n) * 100)} denge kırma`,
    damga: [{ id: 'cengel', ad: 'Çengel Balçak', ne: 'Sersemleyen rakip daha geç toparlanır.' }, { id: 'kanat', ad: 'Kanat Balçak', ne: 'Rakip sersemleyince kalkan kazanırsın.' }] },
  zirh: { ad: 'Zırh', ne: 'Canın artar.', per: 0.03, late: 0.01, etki: n => `${tr(lifeAt(n))} can`,
    damga: [{ id: 'dovme', ad: 'Dövme Zırh', ne: 'Ağır darbelerin seni yakan kısmı yarıya iner.' }, { id: 'dokuma', ad: 'Dokuma Zırh', ne: 'ATIL daha çabuk dolar.' }] }
});
/* Bedava ayar: güç vermez, aynı kılıcı farklı kullandırır. Hasar ile süre birbirini götürür. */
export const WEIGHTS = Object.freeze({
  hafif: { ad: 'Hafif', ne: 'Çabuk savurur ama rakibi zor sersemletir.', time: 0.84, dmg: 0.85, poise: 0.78, push: 0.75 },
  denge: { ad: 'Dengeli', ne: 'Ne ağır ne hafif.', time: 1, dmg: 1, poise: 1, push: 1 },
  agir: { ad: 'Ağır', ne: 'Yavaş savurur, sert vurur ve çabuk sersemletir.', time: 1.2, dmg: 1.185, poise: 1.36, push: 1.35 }
});
const STAMP = Object.freeze({ arc: 0.5, reach: 1.16, tip: 1.2, tipFrom: 0.84, bleed: 0.6, bleedTime: 3, leather: 0.4, wire: 0.28, hook: 1.4, wing: 0.016, heavyFrom: 0.12, heavy: 0.5, woven: 0.66 });
export const STAMPS = STAMP;

export const freshForge = () => ({ seviye: Object.fromEntries(Object.keys(PARTS).map(p => [p, 0])), damga: Object.fromEntries(Object.keys(PARTS).map(p => [p, ''])), agirlik: 'denge', odenen: Object.fromEntries(Object.keys(PARTS).map(p => [p, 0])) }); // odenen: parçaya gerçekten verilen altın

/* ==================== TAKIM ==================== */
/* fighter: seçilen kahramanın dövüş kontratı (fighter-kits.js); yoksa ortak kit.
 * base: ulti, rün, kostüm ve kırılımın ölçüsü. Kahramanın kendi ilk savuruşu değildir, iki kahramanda da aynıdır: ağır vuranın ultisi de ağırlaşmasın.
 * Kılıcın ağırlığı da ona girmez, yalnızca savuruşa işler. pay: isabet veya bitirici başına işleyen kuralların payı; seri vuran da ağır vuran da saniyede aynı karşılığı alır • tempo: Kabza'nın hız katı • yuva: savuruşların rün yuvası */
const EVEN = Object.freeze({ isabet: 1, bitis: 1, vurus: 1, sarsma: 1 });
export function kitOf(forge = freshForge(), fighter = null) {
  const at = p => gainOf(p, forge.seviye[p]), edge = Math.max(forge.seviye.namlu, forge.seviye.agiz), weight = WEIGHTS[forge.agirlik], time = weight.time * (1 - at('kabza')), has = {};
  for (const p of Object.keys(PARTS)) if (forge.damga[p] && forge.seviye[p] >= STAMP_AT) has[forge.damga[p]] = true;
  const dmg = 1 + at('namlu'), poise = 1 + at('balcak'), own = fighter?.pay || EVEN, pay = { ...own, isabet: own.isabet * weight.time, bitis: own.bitis * weight.time };
  const { swing, spin } = fighter || HERO;
  return {
    kahraman: fighter?.id || '', base: { dmg: HERO.swing[0].dmg * dmg, poise: HERO.swing[0].poise * poise }, pay, tempo: 1 / (1 - at('kabza')), yuva: fighter?.yuva || [0, 1, 2], pasif: fighter?.pasif || null,
    hp: lifeAt(forge.seviye.zirh), crit: HERO.crit.chance + at('agiz'), has, runes: ['', '', ''], charms: ['', ''], ulti: null, costume: null, // rün, tılsım, ulti, kostüm: gear.js
    swing: swing.map(s => ({ ...s, windup: s.windup * time, active: s.active * time, recover: s.recover * time, dmg: s.dmg * dmg * weight.dmg, poise: s.poise * poise * weight.poise, push: s.push * weight.push, arc: s.arc + (has.enli ? STAMP.arc : 0), reach: s.reach * (has.uzun ? STAMP.reach : 1) })),
    spin: { ...spin, dmg: spin.dmg * dmg, poise: spin.poise * poise },
    dash: { ...HERO.dash, slow: HERO.perfect.time, rest: HERO.dash.rest * (has.dokuma ? STAMP.woven : 1) },
    look: { tier: edge <= CORE ? Math.floor(edge / 5) : 4 + Math.floor((edge - CORE) / 15), long: !!has.uzun, wide: !!has.enli, armor: Math.min(2, Math.floor(forge.seviye.zirh / 7)) } // çelik 20'den sonra her on beş seviyede renk değiştirir, son rengi 65'tedir
  };
}

/* Zincirin son savuruşu mu? Kahramanın zinciri iki veya üç vuruştur: "üçüncü savuruş" diye bir sabit yoktur. */
export const isComboFinisher = (kit, step) => step === kit.swing.length - 1;

/* ==================== DÖVME ==================== */
/* Bedel yolun altınıyla birlikte büyür: her çağda ilk geçişin altını o çağın işlerinin üçte ikisine yeter, gerisi görevlerden ve yeniden geçişten gelir (tests/v2.ekonomi.test.mjs). */
export const PRICE = Object.freeze({ base: 16, step: 6, late: Object.freeze({ base: 420, step: 36 }), deep: Object.freeze({ base: 1850, step: 6 }) });
export const priceOf = level => (level < CORE ? PRICE.base + PRICE.step * level : level < DEEP ? PRICE.late.base + PRICE.late.step * (level - CORE) : PRICE.deep.base + PRICE.deep.step * (level - DEEP));
/* Yasak Ocak'ın eşikleri: bu seviyeye çıkarken altının yanında Kırık da ister. İlk eşik 65'in üstündedir: eski tavana Kırık ödemeden çıkmış kayda ödemediği geri verilmesin. */
export const SHARD_STEPS = Object.freeze({ 70: 2, 80: 3, 90: 4, 100: 5, 110: 6 });
export const shardPrice = level => SHARD_STEPS[level + 1] || 0;
/* Seviye sınırı yolla açılır: altın biriktirip öne geçilmez. İlk çağda perde başına iki, sonra bir seviye. */
export function capOf(enBolum) { const act = lastAct(enBolum); return act <= FIRST_ACTS ? Math.min(CORE, act * 2 + 1) : Math.min(MAX_LEVEL, CORE + act - FIRST_ACTS); }
/* Sınırdaki seviyenin açılacağı ilk bölüm. */
export const opensAt = level => (level <= CORE ? Math.ceil((level - 1) / 2) - 1 : level - CORE + FIRST_ACTS - 1) * ACT + 1;
/* '' olur • 'son' en üst seviye • 'kilit' yol henüz açmadı • 'altin' | 'kirik' yetmiyor */
export function blocked(save, part) {
  const level = save.demirci.seviye[part];
  return level >= MAX_LEVEL ? 'son' : level >= capOf(save.enBolum) ? 'kilit' : save.altin < priceOf(level) ? 'altin' : save.kirik < shardPrice(level) ? 'kirik' : '';
}
export function upgrade(save, part) {
  if (!Object.hasOwn(PARTS, part) || blocked(save, part)) return false;
  const level = save.demirci.seviye[part]++; save.altin -= priceOf(level); save.demirci.odenen[part] += priceOf(level); save.kirik -= shardPrice(level);
  return true;
}
export function setStamp(save, part, id) {
  if (!Object.hasOwn(PARTS, part) || save.demirci.seviye[part] < STAMP_AT || !PARTS[part].damga.some(d => d.id === id)) return false;
  save.demirci.damga[part] = id; return true;
}
export function setWeight(save, id) { if (!Object.hasOwn(WEIGHTS, id)) return false; save.demirci.agirlik = id; return true; }
/* Bu seviyeye bugünkü fiyatla kaç altın gider? */
export const worthOf = level => { let sum = 0; for (let l = 0; l < level; l++) sum += priceOf(l); return sum; };
/* Parçaları sökmek bedavadır; verdiğin altının ve Kırık'ın tamamı döner: denemek cezalandırılmaz. Fiyat sonradan değişse de ödediğin döner. */
export const spentOn = forge => Object.keys(PARTS).reduce((sum, p) => sum + forge.odenen[p], 0);
export function shardsIn(forge) { let sum = 0; for (const p of Object.keys(PARTS)) for (let l = 0; l < forge.seviye[p]; l++) sum += shardPrice(l); return sum; }
export function takeApart(save) { const back = spentOn(save.demirci); save.altin = Math.min(GOLD_CAP, save.altin + back); save.kirik += shardsIn(save.demirci); save.demirci = { ...freshForge(), agirlik: save.demirci.agirlik }; return back; }
