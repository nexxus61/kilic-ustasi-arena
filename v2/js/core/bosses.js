/* ============================================================================
 * bosses.js — Yolun yüz bossu: on çağın yirmi büyük bossu ve aralarındaki seksen perde bossu. Hepsi aynı gövdeyi ve aynı
 * hamle dağarcığını paylaşır; onları ayıran hamle takımı, cüssesi, hızı ve öfkesidir. Büyük bossların adı story.js'tedir.
 * ==========================================================================*/
import { FAIR, ROLES } from './tuning.js';
import { LOVER_AT, bossAt, epochOf } from './story.js';

const BASE = ROLES.bekci, { savur, atla, halka, yarik } = BASE.moves, PILOT = 10; // ilk çağda Bekçi'nin hamleleri perde perde açılır
const move = o => Object.freeze({ min: 0, range: FAIR, track: 0.5, lock: 0.46, recover: 0.95, rest: 0.75, ...o });
/* Dağarcık. Kısaltma bossların tablosunda yazılır. Her hamle uyarılır, hiçbirinin kilidi kısalmaz. min 0: yakında da yapabildiği */
export const MOVES = Object.freeze({
  savur, atla, halka, yarik,
  pence: move({ kind: 'darbe', range: 150, lock: 0.5, reach: 152, half: 1.5, strike: 0.14, recover: 1.05, dmg: 19 }),
  cark: move({ kind: 'cark', range: 130, r: 142, strike: 0.16, recover: 1, dmg: 18 }),
  ucurum: move({ kind: 'atla', min: 130, lock: 0.54, r: 122, strike: 0.36, recover: 1.3, dmg: 22, rest: 0.8 }),
  yelpaze: move({ kind: 'yarik', min: 150, gap: 0.46, lanes: 5, len: 430, half: 18, strike: 0.16, recover: 1.05, dmg: 17 }),
  zincir: move({ kind: 'yargi', min: 100, len: 390, half: 28, strike: 0.14, recover: 1, dmg: 20 }),
  hamle: move({ kind: 'hamle', min: 120, len: 330, half: 34, strike: 0.36, recover: 1.05, dmg: 20, rest: 0.8 }),
  yaylim: move({ kind: 'yaylim', min: 110, gap: 0.3, lanes: 3, speed: 520, len: FAIR * 1.6, half: 5, recover: 0.8, dmg: 12 })
});
export const MOVE_NAMES = Object.freeze({ savur: 'Savurma', atla: 'Atlama', halka: 'Halka', yarik: 'Yarık', pence: 'Pençe', cark: 'Çark', ucurum: 'Uçurum', yelpaze: 'Yelpaze', zincir: 'Zincir', hamle: 'Hamle', yaylim: 'Yaylım', kesik1: 'İlk kesik', kesik2: 'İkinci kesik', kesik3: 'Üçüncü kesik', don: 'Dönüş', don2: 'İkinci dönüş', atil: 'Atılış', yemin: 'Yemin' }); // kesik1 ve sonrası Sevgili'nindir (lover.js)
const CODE = { s: 'savur', p: 'pence', c: 'cark', h: 'halka', a: 'atla', u: 'ucurum', y: 'yarik', e: 'yelpaze', z: 'zincir', m: 'hamle', o: 'yaylim' };
/* Cüsse: iri olan ağır ve dayanıklı, çevik olan hızlı ve narindir. */
const BUILD = { '+': { r: 38, speed: 114, hp: 1.1 }, '-': { r: 28, speed: 148, hp: 0.9 }, '': { r: BASE.r, speed: BASE.speed, hp: 1 } };
/* big, combo: büyük boss biraz daha dayanıklıdır, öfkesinde daha çok bağlar • yol: yolun sonunda bütün bosslara eklenen can payı; düello sıradan rakipten uzun sürer
 * darbe: yolun sonunda tek hamlesinden düşen pay; uzun düelloyu tek darbe değil biriken hata bitirir
 * sevgili: iki yüzleşmenin can katı; teke tek ve yardımcısızdır, yolun en uzun dövüşleri olmalıdır */
export const TOUGH = Object.freeze({ big: 1.12, combo: 0.6, yol: 0.55, darbe: 0.2, sevgili: Object.freeze({ [LOVER_AT[0]]: 1.9, [LOVER_AT[1]]: 2.42 }) });
export const toughAt = n => 1 + TOUGH.yol * Math.sqrt(n / 1000);
/* Hamlenin bu bossa yakışan darbesi; Sevgili'nin hamleleri de buradan geçer (lover.js). */
export const eased = (m, n) => Object.freeze({ ...m, dmg: Math.round(m.dmg * (1 - TOUGH.darbe * n / 1000) * 10) / 10 });

/* Çağ başına sekiz perde bossu: [ad, hamleleri, silahı]. Hamlelerin sonuncusu imzasıdır, ipucu onu anlatır. */
const MID = [
  ['Zindan Bekçisi||balta', 'Paslı Zangoç||topuz', 'Kül Gardiyanı||mizrak', 'Halkalı Nöbetçi||balta', 'Çukur Demircisi||topuz', 'Kör Anahtarcı||kilic', 'Demir Sakal||balta', 'Küllü Bölükbaşı||mizrak'],
  ['Cam Dişli|sayc|kilic', 'Ayna Tozu|chao-|kilic', 'Sırça Ağası|spyz|mizrak', 'Kırık Vitray|shoe|topuz', 'Billur Pençe|camp-|kilic', 'Yansız Muhafız|psah|balta', 'İnce Çatlak|scoz-|mizrak', 'Galeri Bekçisi|hsmu+|topuz'],
  ['Örs Kıran|shau+|topuz', 'Kızgın Maşa|pcyz|mizrak', 'Cüruf Devi|psuh+|topuz', 'Alev Dilli|csoe-|kilic', 'Maden Kâhyası|shzm|balta', 'Kömür Gözlü|chyo|mizrak', 'Dökümcübaşı|psza+|topuz', 'Közün Oğlu|chum-|kilic'],
  ['Kar Körü|shmy|balta', 'Buz Baltası|csup|balta', 'Sarkıt|hpzo|mizrak', 'Çığ Çobanı|psmu+|topuz', 'Tipi Avcısı|scyo-|mizrak', 'Donuk Sancak|phaz|mizrak', 'Uçurum Nöbetçisi|hpzu|balta', 'Soğuk Nefes|scah-|kilic'],
  ['Sur Dibi Kıdemlisi|spmz|mizrak', 'Kapı Tokmağı|hcau+|topuz', 'Mazgal Gözcüsü|shyo|mizrak', 'Kızıl Tuğcu|cpze|balta', 'Hendek Bekçisi|spya|balta', 'Koçbaşı|phzm+|topuz', 'Burç Ağası|scuo|mizrak', 'Son Sancaktar|cshe|mizrak'],
  ['Yarım Miğfer|pcom-|kilic', 'Eşik Süpürücü|hsep|balta', 'Yeminsiz|cazs-|kilic', 'Çatlak Kalkan|phyu+|topuz', 'Küllenmiş Er|scme|mizrak', 'Kırık Mızrak|shaz|mizrak', 'Yankısız Adım|cpem-|kilic', 'Moloz Kral|hpma+|topuz'],
  ['Dünkü Nöbetçi|syep|balta', 'Tekerrür|coem-|kilic', 'Kum Sayan|phoy|mizrak', 'Geç Kalan|spau+|balta', 'Adsız Talim|sczo|kilic', 'Eski Usta|pcza|kilic', 'Yedinci Deneme|hcez|mizrak', 'Geri Gelen|shmo|balta'],
  ['Ay Yarası|cpye-|kilic', 'Kızıl Hilal|scea|balta', 'Med Muhafızı|phuo+|topuz', 'Gece Tırpanı|cozp-|balta', 'Çember Kolcusu|shez|mizrak', 'Ay Tutan|psom|mizrak', 'Gölgesi Uzun|csam-|kilic', 'Kan Çanağı|hpye+|topuz'],
  ['Sessiz Çan|cpuh+|topuz', 'Ağızsız|sczy-|kilic', 'Boş Zırh|psem+|balta', 'Dipsiz Göz|hceo|mizrak', 'Söz Yutan|spoh|topuz', 'Karanlık Terazi|csue|balta', 'Hiçliğin Eri|phao|mizrak', 'Son Fısıltı|cmos-|kilic'],
  ['Paslı Kılıç|spyc|kilic', 'Öfkeli Kılıç|cpzm-|kilic', 'Sabırlı Kılıç|shuo|kilic', 'İkiz Kılıç|pcae|kilic', 'Yorgun Kılıç|hsyu+|kilic', 'Acımasız Kılıç|cpeo-|kilic', 'Unutulan Kılıç|schz|kilic', 'Dokuz Yüz Doksanıncı Kılıç|pcue|kilic']
];
/* Büyük bosslar, 50'den 1000'e: hamleleri ve silahı. 750 ve 1000 Sevgili'dir: kahraman boyundadır, senin hamlelerinle dövüşür. */
const GREAT = [
  'sahyz|balta', 'sahym|topuz', 'cpozm-|kilic', 'chaoe|mizrak', 'shyzu+|topuz', 'sphmeu|topuz', 'chmeo-|mizrak', 'phyuz+|balta', 'sphazm|mizrak', 'sphmzeu+|topuz',
  'chaye|balta', 'pshuz|topuz', 'hcyou|topuz', 'spcazm|kilic', 'scmz-|kilic', 'pchmue|balta', 'chyzeo|mizrak', 'hpyoeu+|topuz', 'scaozm|kilic', 'spchezm-|kilic'
];
/* Sevgili'nin adı, ihanet sahnesi gelene kadar burada saklıdır. */
const VEILED = Object.freeze({ [LOVER_AT[0]]: 'Yüzü Örtülü Kılıç', [LOVER_AT[1]]: 'Taçlı Gölge' });

function build(n) {
  const great = n % 50 === 0, i = n / 10 - 1, lover = LOVER_AT.includes(n), [name, code = '', arm] = great ? ['', ...GREAT[n / 50 - 1].split('|')] : MID[i / 10 | 0][i % 10 - (i % 10 > 4)].split('|');
  const size = BUILD[code.match(/[+-]/)?.[0] || ''], list = [...code].filter(c => CODE[c]).map(c => CODE[c]), pilot = i < PILOT, big = great && !pilot;
  const known = pilot && !great ? Object.keys(BASE.moves).filter(k => BASE.moves[k].from <= i + 1) : [...new Set(list)];
  return Object.freeze({
    ...BASE, no: n, ad: VEILED[n] || bossAt(n) || name, buyuk: great, sevgili: lover, imza: known.at(-1), hp: BASE.hp * size.hp * (big ? TOUGH.big : 1) * (lover ? TOUGH.sevgili[n] : 1) * toughAt(n), r: lover ? 24 : size.r, mass: lover ? 5 : BASE.mass, speed: lover ? 168 : size.speed,
    moves: Object.freeze(Object.fromEntries(known.map(k => [k, pilot ? MOVES[k] : eased(MOVES[k], n)]))), rage: big ? Object.freeze({ ...BASE.rage, combo: TOUGH.combo }) : BASE.rage, look: Object.freeze({ cag: epochOf(n).no, silah: arm, tac: great, golge: lover })
  });
}
export const CHIEFS = Object.freeze(Array.from({ length: 100 }, (_, i) => build((i + 1) * 10)));
/* n. bölümün bossu; boss odası değilse null. */
export const chiefAt = n => (n % 10 === 0 && CHIEFS[n / 10 - 1]) || null;
