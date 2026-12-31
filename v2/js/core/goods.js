/* ============================================================================
 * goods.js — Mağaza'nın dört rafı, profil çerçeveleri ve Online kapısının kilidi. Satış ve sunucu yoktur: hepsi yalnızca görünür, hiçbiri kayda yazmaz.
 * Raftaki hiçbir şey güç, hasar, can, altın veya seviye vermez; yeni ürün de vermeyecek (tests/v2.magaza.test.mjs).
 * ==========================================================================*/
import { txt } from './i18n.js';
export const STORE_OPEN = false; // ödeme kurulmadan true yapılmaz
export const SOON = () => txt('goods.SOON'), CLOSED = () => txt('goods.CLOSED');

/* dene: Canlı Önizle'nin sığınağa ve profile giydirdiği. iz, parilti: styles.js • giysi: garb.js • kilic: blades.js • tema: THEMES • cerceve: FRAMES • vurus: son vuruşun ışığı • unvan: yazı • yuva: dizilim örneği */
const item = (id, ico, dene = null, { icinde = 0, ...more } = {}) => Object.freeze({
  id, ico, dene: dene && Object.freeze(dene), ...more, get ad() { return txt(`goods.${id}.ad`); }, get alt() { return txt(`goods.${id}.alt`); }, get ne() { return txt(`goods.${id}.ne`); },
  get icinde() { return Array.from({ length: icinde }, (_, i) => txt(`goods.${id}.icinde.${i}`, { unvan: TITLE_47() })); }
});
export const TITLE_47 = () => txt('goods.TITLE_47');
export const SHOP = Object.freeze([
  Object.freeze({ id: 'konfor', get ad() { return txt('goods.0.ad'); }, get ne() { return txt('goods.0.ne'); }, liste: Object.freeze([
    item('reklamsiz', 'reklamsiz'),
    item('kurucu47', 'kurucu', { iz: 'tutulma', cerceve: 'tutulma', tema: 'kanliay', get unvan() { return TITLE_47(); } }, { one: true, icinde: 5 }),
    item('dizilim', 'vitrin', { yuva: 3 })
  ]) }),
  Object.freeze({ id: 'izler', get ad() { return txt('goods.1.ad'); }, get ne() { return txt('goods.1.ne'); }, liste: Object.freeze([
    item('iz-tutulma', 'agiz', { iz: 'tutulma' }),
    item('iz-koryagmuru', 'agiz', { iz: 'koryagmuru', parilti: 'kor' }),
    item('iz-kanliay', 'agiz', { iz: 'kanliay' }),
    item('iz-kintsugi', 'agiz', { iz: 'kintsugi', parilti: 'kintsugi' }),
    item('iz-hiclik', 'agiz', { iz: 'hiclik', parilti: 'hiclik' })
  ]) }),
  Object.freeze({ id: 'zirhlar', get ad() { return txt('goods.2.ad'); }, get ne() { return txt('goods.2.ne'); }, liste: Object.freeze([
    item('set-kul', 'kostum', { giysi: 'kulGocebesi' }),
    item('set-muhafiz', 'kostum', { giysi: 'sarayMuhafizi' }),
    item('set-ay', 'kostum', { giysi: 'ayDuellocusu' }),
    item('kilic-obsidyen', 'kilic', { kilic: 'muhurlu' })
  ]) }),
  Object.freeze({ id: 'siginak', get ad() { return txt('goods.3.ad'); }, get ne() { return txt('goods.3.ne'); }, liste: Object.freeze([
    item('tema-yagmur', 'siginak', { tema: 'yagmur' }),
    item('tema-kanliay', 'siginak', { tema: 'kanliay' }),
    item('tema-safak', 'siginak', { tema: 'safak' }),
    item('cerceve-kor', 'vitrin', { cerceve: 'kor' }),
    item('cerceve-buz', 'vitrin', { cerceve: 'buz' }),
    item('cerceve-kintsugi', 'vitrin', { cerceve: 'kintsugi' }),
    item('son-vurus', 'usta', { vurus: true })
  ]) })
]);
export const GOODS = Object.freeze(SHOP.flatMap(s => s.liste));

/* Sığınak temaları: rengi ve havası refuge.js'ten geçer, yerleşim değişmez. */
export const THEMES = Object.freeze({
  yagmur: Object.freeze({ ad: 'yagmur', duvar: '#33405a', zemin: '#242d40', isik: '150,184,226', hava: 'yagmur' }),
  kanliay: Object.freeze({ ad: 'kanliay', duvar: '#4e2230', zemin: '#371822', isik: '214,96,118', hava: 'kul' }),
  safak: Object.freeze({ ad: 'safak', duvar: '#8a6a4c', zemin: '#6b503a', isik: '255,206,130', hava: 'gun' })
});

/* ==================== PROFİL ÇERÇEVESİ ==================== */
/* magaza: Mağaza açılınca gelecek; kurucu: Kurucu hesabın. İkisi de değilse herkesindir. */
export const FRAMES = Object.freeze({
  sade: Object.freeze({ get ad() { return txt('goods.sade.ad'); } }), tutulma: Object.freeze({ get ad() { return txt('goods.tutulma.ad'); }, kurucu: true }), kor: Object.freeze({ get ad() { return txt('goods.kor.ad'); }, magaza: true }), buz: Object.freeze({ get ad() { return txt('goods.buz.ad'); }, magaza: true }), kintsugi: Object.freeze({ get ad() { return txt('goods.kintsugi.ad'); }, magaza: true })
});
export const isFrame = id => typeof id === 'string' && Object.hasOwn(FRAMES, id);
export const frameOwned = (save, id) => isFrame(id) && !FRAMES[id].magaza && (!FRAMES[id].kurucu || save.kurucu);
export const frameOf = save => (frameOwned(save, save.sicil.cerceve) ? save.sicil.cerceve : 'sade');
export function setFrame(save, id) { if (!frameOwned(save, id)) return false; save.sicil.cerceve = id; return true; }

/* Online, 100. bölüm geçilince görünür biçimde açılır; arkasında henüz bir şey yoktur. */
export const ONLINE_AT = 100;
export const onlineOpen = save => save.enBolum >= ONLINE_AT;
