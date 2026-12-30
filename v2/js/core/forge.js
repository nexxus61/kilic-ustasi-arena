/* ============================================================================
 * forge.js — Demirci: kılıcın dört parçası ve zırh. Seviyeler, bedeller, damgalar, kılıcın ağırlığı ve hepsinden çıkan
 * savaş takımı (kit). Savaş yalnızca takımı okur, seviyeleri bilmez.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { ACT, PILOT, lastAct } from './road.js';

export const CORE = 20, MAX_LEVEL = 65, STAMP_AT = 5; // CORE: ilk çağın son seviyesi. Sonrası perde başına bir seviyedir ve 550'de biter
const FIRST_ACTS = PILOT / ACT, tr = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
/* Parçanın n. seviyedeki payı. Ocak ilk çağdan sonra da güç verir ama gittikçe daha azını: son köz 550'dedir. */
export const gainOf = (part, n) => PARTS[part].per * Math.min(CORE, n) + PARTS[part].late * Math.max(0, n - CORE);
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
  zirh: { ad: 'Zırh', ne: 'Canın artar.', per: 0.03, late: 0.01, etki: n => `${Math.round(HERO.hp * (1 + gainOf('zirh', n)))} can`,
    damga: [{ id: 'dovme', ad: 'Dövme Zırh', ne: 'Ağır darbelerin seni yakan kısmı yarıya iner.' }, { id: 'dokuma', ad: 'Dokuma Zırh', ne: 'ATIL daha çabuk dolar.' }] }
});
/* Bedava ayar: güç vermez, aynı kılıcı farklı kullandırır. Hasar ile süre birbirini götürür. */
export const WEIGHTS = Object.freeze({
  hafif: { ad: 'Hafif', ne: 'Çabuk savurur ama rakibi zor sersemletir.', time: 0.84, dmg: 0.93, poise: 0.82, push: 0.75 },
  denge: { ad: 'Dengeli', ne: 'Ne ağır ne hafif.', time: 1, dmg: 1, poise: 1, push: 1 },
  agir: { ad: 'Ağır', ne: 'Yavaş savurur, sert vurur ve çabuk sersemletir.', time: 1.2, dmg: 1.16, poise: 1.38, push: 1.35 }
});
const STAMP = Object.freeze({ arc: 0.5, reach: 1.16, tip: 1.2, tipFrom: 0.84, bleed: 0.6, bleedTime: 3, leather: 0.4, wire: 0.28, hook: 1.4, wing: 0.016, heavyFrom: 0.12, heavy: 0.5, woven: 0.66 });
export const STAMPS = STAMP;

export const freshForge = () => ({ seviye: Object.fromEntries(Object.keys(PARTS).map(p => [p, 0])), damga: Object.fromEntries(Object.keys(PARTS).map(p => [p, ''])), agirlik: 'denge' });

/* ==================== TAKIM ==================== */
export function kitOf(forge = freshForge()) {
  const at = p => gainOf(p, forge.seviye[p]), edge = Math.max(forge.seviye.namlu, forge.seviye.agiz), weight = WEIGHTS[forge.agirlik], time = weight.time * (1 - at('kabza')), has = {};
  for (const p of Object.keys(PARTS)) if (forge.damga[p] && forge.seviye[p] >= STAMP_AT) has[forge.damga[p]] = true;
  const dmg = (1 + at('namlu')) * weight.dmg, poise = (1 + at('balcak')) * weight.poise;
  return {
    hp: Math.round(HERO.hp * (1 + at('zirh'))), crit: HERO.crit.chance + at('agiz'), has, runes: ['', '', ''], charms: ['', ''], ulti: null, costume: null, // rün, tılsım, ulti, kostüm: gear.js
    swing: HERO.swing.map(s => ({ ...s, windup: s.windup * time, active: s.active * time, recover: s.recover * time, dmg: s.dmg * dmg, poise: s.poise * poise, push: s.push * weight.push, arc: s.arc + (has.enli ? STAMP.arc : 0), reach: s.reach * (has.uzun ? STAMP.reach : 1) })),
    spin: { ...HERO.spin, dmg: HERO.spin.dmg * (1 + at('namlu')), poise: HERO.spin.poise * (1 + at('balcak')) },
    dash: { ...HERO.dash, slow: HERO.perfect.time, rest: HERO.dash.rest * (has.dokuma ? STAMP.woven : 1) },
    look: { tier: edge <= CORE ? Math.floor(edge / 5) : 4 + Math.floor((edge - CORE) / 15), long: !!has.uzun, wide: !!has.enli, armor: Math.min(2, Math.floor(forge.seviye.zirh / 7)) } // çelik 35, 50 ve 65'te de renk değiştirir
  };
}

/* ==================== DÖVME ==================== */
export const PRICE = Object.freeze({ base: 12, step: 5, late: Object.freeze({ base: 160, step: 21 }) });
export const priceOf = level => (level < CORE ? PRICE.base + PRICE.step * level : PRICE.late.base + PRICE.late.step * (level - CORE));
/* Seviye sınırı yolla açılır: altın biriktirip öne geçilmez. İlk çağda perde başına iki, sonra bir seviye. */
export function capOf(enBolum) { const act = lastAct(enBolum); return act <= FIRST_ACTS ? Math.min(CORE, act * 2 + 1) : Math.min(MAX_LEVEL, CORE + act - FIRST_ACTS); }
/* Sınırdaki seviyenin açılacağı ilk bölüm. */
export const opensAt = level => (level <= CORE ? Math.ceil((level - 1) / 2) - 1 : level - CORE + FIRST_ACTS - 1) * ACT + 1;
/* '' olur • 'son' en üst seviye • 'kilit' yol henüz açmadı • 'altin' yetmiyor */
export function blocked(save, part) {
  const level = save.demirci.seviye[part];
  return level >= MAX_LEVEL ? 'son' : level >= capOf(save.enBolum) ? 'kilit' : save.altin < priceOf(level) ? 'altin' : '';
}
export function upgrade(save, part) {
  if (!Object.hasOwn(PARTS, part) || blocked(save, part)) return false;
  save.altin -= priceOf(save.demirci.seviye[part]); save.demirci.seviye[part]++;
  return true;
}
export function setStamp(save, part, id) {
  if (!Object.hasOwn(PARTS, part) || save.demirci.seviye[part] < STAMP_AT || !PARTS[part].damga.some(d => d.id === id)) return false;
  save.demirci.damga[part] = id; return true;
}
export function setWeight(save, id) { if (!Object.hasOwn(WEIGHTS, id)) return false; save.demirci.agirlik = id; return true; }
/* Parçaları sökmek bedavadır ve altının tamamını verir: denemek cezalandırılmaz. */
export function spentOn(forge) { let sum = 0; for (const p of Object.keys(PARTS)) for (let l = 0; l < forge.seviye[p]; l++) sum += priceOf(l); return sum; }
export function takeApart(save) { const back = spentOn(save.demirci); save.altin += back; save.demirci = { ...freshForge(), agirlik: save.demirci.agirlik }; return back; }
