/* ============================================================================
 * goods.js — Mağaza'nın dört rafı, ürünlerin sahipliği, profil çerçeveleri ve Online kapısının kilidi. Satış ve sunucu yoktur: raf yalnızca gösterir.
 * Vitrin'in premium parçaları küçük bir bonus taşır; sayısı burada değil core/showcase.js'tedir ve tavanlıdır. Geri kalan her ürün yalnızca görünüş veya kolaylıktır.
 * ==========================================================================*/
import { txt } from './i18n.js';
export const STORE_OPEN = false; // ödeme kurulmadan true yapılmaz
export const SOON = () => txt('goods.SOON'), CLOSED = () => txt('goods.CLOSED');

/* dene: Canlı Önizle'nin sığınağa ve profile giydirdiği. giysi: garb.js • kilic: blades.js • tema: THEMES • cerceve: FRAMES • vurus: son vuruşun ışığı • iz, parilti, amblem, unvan: Vitrin'in parçası (showcase.js) • yuva: dizilim örneği */
const item = (id, ico, dene = null, { icinde = 0, ...more } = {}) => Object.freeze({
  id, ico, dene: dene && Object.freeze(dene), ...more, get ad() { return txt(`goods.${id}.ad`); }, get alt() { return txt(`goods.${id}.alt`); }, get ne() { return txt(`goods.${id}.ne`); },
  get icinde() { return Array.from({ length: icinde }, (_, i) => txt(`goods.${id}.icinde.${i}`, { unvan: TITLE_47() })); }
});
const TITLE_47 = () => txt('goods.TITLE_47');
/* Vitrin'in premium parçası: ürünün kimliği rafın ve parçanın adından kurulur, adını Vitrin de buradan okur. */
const piece = (kind, id, ico) => item(`${kind}-${id}`, ico, { [kind]: id });
export const SHOP = Object.freeze([
  Object.freeze({ id: 'konfor', get ad() { return txt('goods.0.ad'); }, get ne() { return txt('goods.0.ne'); }, liste: Object.freeze([
    item('reklamsiz', 'reklamsiz'),
    item('kurucu47', 'kurucu', { iz: 'tutulma', cerceve: 'tutulma', tema: 'kanliay', unvan: 'tanik47' }, { one: true, icinde: 5 }),
    item('dizilim', 'vitrin', { yuva: 3 })
  ]) }),
  Object.freeze({ id: 'izler', get ad() { return txt('goods.1.ad'); }, get ne() { return txt('goods.1.ne'); }, liste: Object.freeze([
    piece('iz', 'koryagmuru', 'agiz'), piece('iz', 'kintsugi', 'agiz'), piece('iz', 'hiclik', 'agiz'),
    piece('parilti', 'supernova', 'oz'), piece('parilti', 'ejder', 'oz'), piece('parilti', 'gokkirigi', 'oz'),
    piece('amblem', 'anka', 'vitrin'), piece('amblem', 'tac', 'vitrin'), piece('amblem', 'goz', 'vitrin'),
    piece('unvan', 'efsane', 'unvan'), piece('unvan', 'efendi', 'unvan'), piece('unvan', 'varis', 'unvan')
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

/* ==================== SAHİPLİK ==================== */
/* Alınan ürünlerin kimlikleri: kayıttaki "magaza" listesi. Satış kapalıyken boştur. Ödeme kurulunca yapılacak tek iş, doğrulanan satın almadan sonra giveGood çağırmaktır:
 * Vitrin, Kostümler, çerçeveler ve reklamlar sahipliği zaten buradan sorar. Paketin içindekiler ayrıca yazılmaz. */
const INSIDE = Object.freeze({ kurucu47: Object.freeze(['reklamsiz', 'iz-tutulma', 'unvan-tanik47', 'tema-kanliay']) });
export const freshGoods = () => [];
export const ownsGood = (save, id) => save.magaza.some(x => x === id || INSIDE[x]?.includes(id));
export const cleanGoods = list => (Array.isArray(list) ? GOODS.filter(x => list.includes(x.id)).map(x => x.id) : []);
export function giveGood(save, id) { if (!GOODS.some(x => x.id === id) || save.magaza.includes(id)) return false; save.magaza = cleanGoods([...save.magaza, id]); return true; }

/* Sığınak temaları: rengi ve havası refuge.js'ten geçer, yerleşim değişmez. */
export const THEMES = Object.freeze({
  yagmur: Object.freeze({ ad: 'yagmur', duvar: '#33405a', zemin: '#242d40', isik: '150,184,226', hava: 'yagmur' }),
  kanliay: Object.freeze({ ad: 'kanliay', duvar: '#4e2230', zemin: '#371822', isik: '214,96,118', hava: 'kul' }),
  safak: Object.freeze({ ad: 'safak', duvar: '#8a6a4c', zemin: '#6b503a', isik: '255,206,130', hava: 'gun' })
});

/* ==================== PROFİL ÇERÇEVESİ ==================== */
/* magaza: o ürünü alanın; kurucu: Kurucu hesabın. İkisi de değilse herkesindir. */
export const FRAMES = Object.freeze({
  sade: Object.freeze({ get ad() { return txt('goods.sade.ad'); } }), tutulma: Object.freeze({ get ad() { return txt('goods.tutulma.ad'); }, kurucu: true, magaza: 'kurucu47' }), kor: Object.freeze({ get ad() { return txt('goods.kor.ad'); }, magaza: 'cerceve-kor' }), buz: Object.freeze({ get ad() { return txt('goods.buz.ad'); }, magaza: 'cerceve-buz' }), kintsugi: Object.freeze({ get ad() { return txt('goods.kintsugi.ad'); }, magaza: 'cerceve-kintsugi' })
});
export const isFrame = id => typeof id === 'string' && Object.hasOwn(FRAMES, id);
export const frameOwned = (save, id) => { if (!isFrame(id)) return false; const { kurucu, magaza } = FRAMES[id]; return !kurucu && !magaza || !!kurucu && save.kurucu || !!magaza && ownsGood(save, magaza); };
export const frameOf = save => (frameOwned(save, save.sicil.cerceve) ? save.sicil.cerceve : 'sade');
export function setFrame(save, id) { if (!frameOwned(save, id)) return false; save.sicil.cerceve = id; return true; }

/* Online, 100. bölüm geçilince görünür biçimde açılır; arkasında henüz bir şey yoktur. */
export const ONLINE_AT = 100;
export const onlineOpen = save => save.enBolum >= ONLINE_AT;
