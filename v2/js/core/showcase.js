/* ============================================================================
 * showcase.js — Vitrin: dört raf (kılıcın izi, parıltı, arenanın amblemi, unvan). Her parçanın bir nadirliği ve küçük bir bonusu vardır; takılı dört parçanın
 * bonusu toplanır ve PERK_TOP'ta kesilir. Bonus savaşa tek kapıdan, takım kurulurken girer (gear.js → perked); görünüş "style" adıyla taşınır ve onu yalnızca çizim okur.
 * Bir kısmı altınla alınır, bir kısmı yolun, Ayna'nın, görevlerin ve başarımların nişanıdır, premium olanlar Mağaza'nındır. Kurucu unvanı satılmaz.
 * ==========================================================================*/
import { passed } from './unlock.js';
import { ENDINGS } from './story.js';
import { FEATS, FEAT_TITLES, featShown, hasFeat } from './feats.js';
import { goldAt } from './road.js';
import { ownsGood } from './goods.js';
import { txt } from './i18n.js';

/* ==================== NADİRLİK VE BONUS ==================== */
export const RARITIES = Object.freeze(['siradan', 'nadir', 'destansi', 'efsanevi', 'premium']), PREMIUM = 4;
export const rarityName = n => txt(`showcase.nadir.${RARITIES[n]}`);
/* Dört parçanın toplamı en çok bu kadardır (yüzde). İyileşme, kalkan ve hız tavanları (tuning.js) bonusların dışındadır: hiçbir parça onlara dokunamaz, yeni bir bonus türü de eklenmez. */
export const PERK_TOP = Object.freeze({ hasar: 10, kritik: 6, can: 10, ulti: 12, altin: 15 }), PERKS = Object.freeze(Object.keys(PERK_TOP));
/* Parçanın veya toplamın sözü: "+%2 hasar", "+%1 kritik" */
export const perkWords = perk => PERKS.filter(k => perk[k]).map(k => txt(`showcase.bonus.${k}`, { a: perk[k] }));

/* ==================== RAFLAR ==================== */
/* altin: bedel • perde, ayna, gorev: geçilen perde, yenilen kademe, biten görev • kurucu: yalnızca Kurucu'nun • final: 1000'deki seçimin; öteki üçü o kayıtta hiç açılmaz • basarim: kazandıran başarım (feats.js) • magaza: o ürünü alanın (goods.js) • hiçbiri yoksa baştan senindir */
const shelf = rows => Object.freeze(Object.fromEntries(rows.map(([id, x, perk]) => [id, Object.freeze(Object.defineProperty(x, 'bonus', { value: Object.freeze(perk), enumerable: true }))])));
const row = (id, nadir, perk = {}, need = {}, key = id) => [id, { get ad() { return txt(`showcase.liste.${key}.ad`); }, nadir, ...need }, perk];
/* Mağaza'nın parçası. Adı ürünün adıdır; paketle gelenin ürünü ayrıdır. */
const paid = (kind, id, perk, magaza = `${kind}-${id}`) => [id, { get ad() { return txt(`goods.${kind}-${id}.ad`); }, nadir: PREMIUM, magaza }, perk];
/* Başarım unvanlarının bonusu. Nadirliği başarımın puanından gelir. */
const EARNED = { cukurdan: { can: 2 }, kirikYeminli: { hasar: 3 }, tahtYargici: { hasar: 3 }, ciziksiz: { kritik: 2 }, kulYuruyen: { can: 3 }, sircaKiran: { kritik: 1 }, korDemirci: { hasar: 2 }, sonsuzluk: { ulti: 3 }, hiclikKiran: { ulti: 3 }, sonSoz: { hasar: 2 }, gumusRuzgar: { ulti: 2 }, sogukKan: { can: 2 } };
const byPoints = p => (p >= 40 ? 3 : p >= 25 ? 2 : 1);
export const SHELVES = Object.freeze({
  iz: Object.freeze({ get ad() { return txt('showcase.iz.ad'); }, get ne() { return txt('showcase.iz.ne'); }, liste: shelf([
    row('gumus', 0), row('kor', 1, { hasar: 2 }, { altin: 250 }), row('zumrut', 1, { can: 2 }, { altin: 600 }), row('firtina', 1, { ulti: 2 }, { perde: 3 }), row('ayna', 2, { kritik: 1 }, { ayna: 3 }), row('gunes', 2, { altin: 3 }, { gorev: 15 }), row('kanliay', 3, { hasar: 3 }, { perde: 40 }),
    paid('iz', 'koryagmuru', { hasar: 5, kritik: 2 }), paid('iz', 'kintsugi', { altin: 8, can: 4 }), paid('iz', 'hiclik', { ulti: 6, kritik: 3 }), paid('iz', 'tutulma', { can: 5, ulti: 5 }, 'kurucu47')
  ]) }),
  parilti: Object.freeze({ get ad() { return txt('showcase.parilti.ad'); }, get ne() { return txt('showcase.parilti.ne'); }, liste: shelf([
    row('sade', 0), row('kiraz', 1, { can: 2 }, { altin: 300 }), row('yildiz', 2, { altin: 3 }, { altin: 800 }), row('kiragi', 1, { ulti: 2 }, { perde: 5 }), row('golge', 2, { kritik: 2 }, { ayna: 5 }), row('bayram', 3, { altin: 4 }, { gorev: 30 }),
    paid('parilti', 'supernova', { kritik: 3, hasar: 4 }), paid('parilti', 'ejder', { hasar: 5, can: 4 }), paid('parilti', 'gokkirigi', { ulti: 6, altin: 6 })
  ]) }),
  amblem: Object.freeze({ get ad() { return txt('showcase.amblem.ad'); }, get ne() { return txt('showcase.amblem.ne'); }, liste: shelf([
    row('kilic', 0), row('ay', 1, { ulti: 2 }, { altin: 500 }), row('gunes', 2, { can: 3 }, { altin: 1200 }, 'gunesAmblemi'), row('zirve', 1, { hasar: 2 }, { perde: 7 }), row('kirik', 2, { kritik: 1 }, { ayna: 4 }), row('cark', 3, { altin: 4 }, { gorev: 45 }),
    paid('amblem', 'anka', { can: 6, hasar: 4 }), paid('amblem', 'tac', { altin: 8, hasar: 4 }), paid('amblem', 'goz', { kritik: 3, ulti: 5 })
  ]) }),
  /* Kurucu unvanının bonusu yoktur: bayrak hiçbir güce bağlanmaz. Dört final unvanı aynı bonusu verir: geri alınmayan karar güç kararı olmasın. */
  unvan: Object.freeze({ get ad() { return txt('showcase.unvan.ad'); }, get ne() { return txt('showcase.unvan.ne'); }, liste: shelf([
    row('cirak', 0), row('kese', 2, { altin: 4 }, { altin: 1500 }), row('yolacan', 1, { can: 2 }, { perde: 2 }), row('sampiyon', 2, { hasar: 3 }, { perde: 10 }), row('kiran', 3, { kritik: 2 }, { ayna: 6 }), row('gunler', 3, { altin: 4 }, { gorev: 60 }), row('kurucu', 3, {}, { kurucu: true }),
    ...Object.entries(FEAT_TITLES).map(([id, { basarim }]) => [id, { get ad() { return FEAT_TITLES[id].ad; }, nadir: byPoints(FEATS[basarim].puan), basarim }, EARNED[id]]),
    ...Object.entries(ENDINGS).map(([final, { odul }]) => [odul.unvan[0], { get ad() { return odul.unvan[1]; }, nadir: 3, final }, { can: 3 }]),
    paid('unvan', 'efsane', { altin: 8, kritik: 2 }), paid('unvan', 'efendi', { hasar: 5, kritik: 3 }), paid('unvan', 'varis', { can: 6, ulti: 5 }), ['tanik47', { get ad() { return txt('goods.TITLE_47'); }, nadir: PREMIUM, magaza: 'kurucu47' }, { altin: 6, can: 4 }]
  ]) })
});
const KINDS = Object.keys(SHELVES), first = kind => Object.keys(SHELVES[kind].liste)[0];

/* ==================== KAYIT ==================== */
export const freshShowcase = () => ({ secili: Object.fromEntries(KINDS.map(k => [k, first(k)])), acik: Object.fromEntries(KINDS.map(k => [k, []])) }); // acik: altınla alınanlar
/* Final unvanları seçimden önce, başarım unvanları da başarımın sırrı açılmadan rafta görünmez. Paketle gelen yalnızca paketi alanın rafındadır. */
export const onShelf = (save, kind) => Object.entries(SHELVES[kind].liste).filter(([, x]) => (!x.final || save.hikaye.finalSecimi) && (!x.basarim || featShown(save, x.basarim)) && (x.magaza !== 'kurucu47' || ownsGood(save, x.magaza)));
export const isPiece = (kind, id) => typeof id === 'string' && Object.hasOwn(SHELVES, kind) && Object.hasOwn(SHELVES[kind].liste, id);
/* Dönen: '' senin • 'al' alınabilir • 'altin' yetmiyor • 'perde' | 'ayna' | 'gorev' | 'kurucu' | 'final' | 'basarim' | 'magaza' koşulu bekliyor */
export function pieceLock(save, kind, id) {
  const x = SHELVES[kind].liste[id];
  if (x.altin) return save.vitrin.acik[kind].includes(id) ? '' : save.altin < x.altin ? 'altin' : 'al';
  if (x.kurucu) return save.kurucu ? '' : 'kurucu';
  if (x.magaza) return ownsGood(save, x.magaza) ? '' : 'magaza';
  if (x.basarim) return hasFeat(save, x.basarim) ? '' : 'basarim';
  if (x.final) return save.hikaye.finalSecimi === x.final ? '' : 'final';
  return x.perde > passed(save) ? 'perde' : x.ayna > save.ayna.gecti ? 'ayna' : x.gorev > save.gunluk.toplam ? 'gorev' : '';
}
export function buyPiece(save, kind, id) { if (!isPiece(kind, id) || pieceLock(save, kind, id) !== 'al') return false; save.altin -= SHELVES[kind].liste[id].altin; save.vitrin.acik[kind].push(id); return true; }
export function wearPiece(save, kind, id) { if (!isPiece(kind, id) || pieceLock(save, kind, id)) return false; save.vitrin.secili[kind] = id; return true; }
/* Son Mühür zırhı: seçtiğin finalin giysisi. Yalnızca görünüştür; altındaki kostüm hamlesini yapmayı sürdürür. Seçilmeyen üç yolunki hiç giyilmez.
 * Giyildiyse kayda vitrin.giysi yazılır, giyilmediyse alan hiç yoktur: eski kayıt değişmeden açılır. */
export const sealGarb = ({ hikaye }) => (hikaye?.finalSecimi ? ENDINGS[hikaye.finalSecimi].odul.giysi[0] : '');
export const garbOf = save => (save.vitrin.giysi ? sealGarb(save) : '');
export function wearGarb(save, on) { if (!sealGarb(save)) return false; if (on) save.vitrin.giysi = true; else delete save.vitrin.giysi; return true; }
/* Takıma giden görünüş */
export const styleOf = save => { const { iz, parilti, amblem, unvan } = save.vitrin.secili, giysi = garbOf(save); return { iz, parilti, amblem, unvan, ...(giysi && { giysi }) }; };
export const titleOf = save => SHELVES.unvan.liste[save.vitrin.secili.unvan].ad;

/* ==================== BONUSUN SAVAŞA GİRİŞİ ==================== */
/* ham: takılı dört parçanın toplamı • etki: tavanda kesilmişi, işleyen budur (yüzde) */
export function perksOf(save) {
  const ham = Object.fromEntries(PERKS.map(k => [k, 0])); for (const kind of KINDS) { const { bonus } = SHELVES[kind].liste[save.vitrin.secili[kind]]; for (const k of PERKS) ham[k] += bonus[k] || 0; }
  return { ham, etki: Object.fromEntries(PERKS.map(k => [k, Math.min(PERK_TOP[k], ham[k])])) };
}
/* Takımın can, hasar, kritik ve ulti dolumu. Antrenman bu kapıdan geçmez: orada herkes eşittir. */
export function perked(kit, { hasar, kritik, can, ulti }) {
  if (!hasar && !kritik && !can && !ulti) return kit; const cut = 1 + hasar / 100, { base, spin } = kit;
  return { ...kit, hp: kit.hp * (1 + can / 100), crit: kit.crit + kritik / 100, base: { ...base, dmg: base.dmg * cut }, swing: kit.swing.map(s => ({ ...s, dmg: s.dmg * cut })), spin: { ...spin, dmg: spin.dmg * cut }, ulti: kit.ulti && { ...kit.ulti, tempo: (kit.ulti.tempo || 1) * (1 + ulti / 100) } };
}
/* Yolun altını. Görev, reklam ve İlk Kesim gibi sabit ödüller büyümez. */
export const roadGold = (save, n, again = n <= save.enBolum) => Math.round(goldAt(n, again) * (1 + perksOf(save).etki.altin / 100));

/* Onarım: tanınmayan ve senin olmayan parça ilkine döner. save: yolu, Ayna'sı, görevleri, başarımları ve Mağaza'sı okunmuş kayıt */
export function cleanShowcase(save, raw) {
  const acik = raw?.acik, secili = raw?.secili; save.vitrin = freshShowcase(); if (raw?.giysi === true) wearGarb(save, true);
  for (const k of KINDS) { const list = acik?.[k]; if (Array.isArray(list)) save.vitrin.acik[k] = Object.keys(SHELVES[k].liste).filter(id => SHELVES[k].liste[id].altin && list.includes(id)); wearPiece(save, k, secili?.[k]); }
}
