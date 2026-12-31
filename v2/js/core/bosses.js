/* ============================================================================
 * bosses.js — Yolun yüz bossu: on çağın yirmi büyük bossu ve aralarındaki seksen perde bossu. Hepsi aynı gövdeyi ve aynı
 * hamle dağarcığını paylaşır; onları ayıran hamle takımı, cüssesi, hızı ve öfkesidir. Büyük bossların adı story.js'tedir.
 * ==========================================================================*/
import { FAIR, ROLES } from './tuning.js';
import { LOVER_AT, bossAt, epochOf } from './story.js';
import { txt } from './i18n.js';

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
export const MOVE_NAMES = Object.freeze({ get savur() { return txt('bosses.savur'); }, get atla() { return txt('bosses.atla'); }, get halka() { return txt('bosses.halka'); }, get yarik() { return txt('bosses.yarik'); }, get pence() { return txt('bosses.pence'); }, get cark() { return txt('bosses.cark'); }, get ucurum() { return txt('bosses.ucurum'); }, get yelpaze() { return txt('bosses.yelpaze'); }, get zincir() { return txt('bosses.zincir'); }, get hamle() { return txt('bosses.hamle'); }, get yaylim() { return txt('bosses.yaylim'); }, get kesik1() { return txt('bosses.kesik1'); }, get kesik2() { return txt('bosses.kesik2'); }, get kesik3() { return txt('bosses.kesik3'); }, get don() { return txt('bosses.don'); }, get don2() { return txt('bosses.don2'); }, get atil() { return txt('bosses.atil'); }, get yemin() { return txt('bosses.yemin'); } }); // kesik1 ve sonrası Sevgili'nindir (lover.js)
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

/* Çağ başına sekiz perde bossu: hamleleri ve silahı; adları sözlüktedir (bosses.<bölüm>). Hamlelerin sonuncusu imzasıdır, ipucu onu anlatır. */
const MID = [
  ['|balta', '|topuz', '|mizrak', '|balta', '|topuz', '|kilic', '|balta', '|mizrak'],
  ['sayc|kilic', 'chao-|kilic', 'spyz|mizrak', 'shoe|topuz', 'camp-|kilic', 'psah|balta', 'scoz-|mizrak', 'hsmu+|topuz'],
  ['shau+|topuz', 'pcyz|mizrak', 'psuh+|topuz', 'csoe-|kilic', 'shzm|balta', 'chyo|mizrak', 'psza+|topuz', 'chum-|kilic'],
  ['shmy|balta', 'csup|balta', 'hpzo|mizrak', 'psmu+|topuz', 'scyo-|mizrak', 'phaz|mizrak', 'hpzu|balta', 'scah-|kilic'],
  ['spmz|mizrak', 'hcau+|topuz', 'shyo|mizrak', 'cpze|balta', 'spya|balta', 'phzm+|topuz', 'scuo|mizrak', 'cshe|mizrak'],
  ['pcom-|kilic', 'hsep|balta', 'cazs-|kilic', 'phyu+|topuz', 'scme|mizrak', 'shaz|mizrak', 'cpem-|kilic', 'hpma+|topuz'],
  ['syep|balta', 'coem-|kilic', 'phoy|mizrak', 'spau+|balta', 'sczo|kilic', 'pcza|kilic', 'hcez|mizrak', 'shmo|balta'],
  ['cpye-|kilic', 'scea|balta', 'phuo+|topuz', 'cozp-|balta', 'shez|mizrak', 'psom|mizrak', 'csam-|kilic', 'hpye+|topuz'],
  ['cpuh+|topuz', 'sczy-|kilic', 'psem+|balta', 'hceo|mizrak', 'spoh|topuz', 'csue|balta', 'phao|mizrak', 'cmos-|kilic'],
  ['spyc|kilic', 'cpzm-|kilic', 'shuo|kilic', 'pcae|kilic', 'hsyu+|kilic', 'cpeo-|kilic', 'schz|kilic', 'pcue|kilic']
];
/* Büyük bosslar, 50'den 1000'e: hamleleri ve silahı. 750 ve 1000 Sevgili'dir: kahraman boyundadır, senin hamlelerinle dövüşür. */
const GREAT = [
  'sahyz|balta', 'sahym|topuz', 'cpozm-|kilic', 'chaoe|mizrak', 'shyzu+|topuz', 'sphmeu|topuz', 'chmeo-|mizrak', 'phyuz+|balta', 'sphazm|mizrak', 'sphmzeu+|topuz',
  'chaye|balta', 'pshuz|topuz', 'hcyou|topuz', 'spcazm|kilic', 'scmz-|kilic', 'pchmue|balta', 'chyzeo|mizrak', 'hpyoeu+|topuz', 'scaozm|kilic', 'spchezm-|kilic'
];
/* Sevgili'nin adı, ihanet sahnesi gelene kadar burada saklıdır. */
const VEILED = Object.freeze({ get [LOVER_AT[0]]() { return txt('bosses.VEILED'); }, get [LOVER_AT[1]]() { return txt('bosses.VEILED.2'); } });

function build(n) {
  const great = n % 50 === 0, i = n / 10 - 1, lover = LOVER_AT.includes(n), [code = '', arm] = (great ? GREAT[n / 50 - 1] : MID[i / 10 | 0][i % 10 - (i % 10 > 4)]).split('|');
  const size = BUILD[code.match(/[+-]/)?.[0] || ''], list = [...code].filter(c => CODE[c]).map(c => CODE[c]), pilot = i < PILOT, big = great && !pilot;
  const known = pilot && !great ? Object.keys(BASE.moves).filter(k => BASE.moves[k].from <= i + 1) : [...new Set(list)];
  return Object.freeze({
    ...BASE, no: n, get ad() { return VEILED[n] || bossAt(n) || txt(`bosses.${n}`); }, buyuk: great, sevgili: lover, imza: known.at(-1), hp: BASE.hp * size.hp * (big ? TOUGH.big : 1) * (lover ? TOUGH.sevgili[n] : 1) * toughAt(n), r: lover ? 24 : size.r, mass: lover ? 5 : BASE.mass, speed: lover ? 168 : size.speed,
    moves: Object.freeze(Object.fromEntries(known.map(k => [k, pilot ? MOVES[k] : eased(MOVES[k], n)]))), rage: big ? Object.freeze({ ...BASE.rage, combo: TOUGH.combo }) : BASE.rage, look: Object.freeze({ cag: epochOf(n).no, silah: arm, tac: great, golge: lover })
  });
}
export const CHIEFS = Object.freeze(Array.from({ length: 100 }, (_, i) => build((i + 1) * 10)));
/* n. bölümün bossu; boss odası değilse null. */
export const chiefAt = n => (n % 10 === 0 && CHIEFS[n / 10 - 1]) || null;
