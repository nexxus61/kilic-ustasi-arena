/* ============================================================================
 * fighter-kits.js — İki kahramanın dövüş kontratı. Ortak tavanlar tuning.js → HERO'dan okunur, burada ikinci kez yazılmaz;
 * stil yalnızca aynı bütçenin vuruşlara nasıl bölündüğünü söyler. Savaşa gear.js → kitOf() üzerinden girer.
 * swing, spin ve dash satırları HERO'nunkilerle aynı biçimdedir: kitOf() taban olarak doğrudan alabilsin.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { ULTIS, WINDUP } from './ulti.js';
import { BOOKS, HEROES, locked } from './story.js';
import { txt } from './i18n.js';

const RAD = Math.PI / 180;
const lengthOf = chain => chain.reduce((t, c) => t + c.windup + c.active + c.recover, 0), sum = (chain, k) => chain.reduce((t, c) => t + c[k], 0);
const TIME = lengthOf(HERO.swing), lastShare = k => HERO.swing.at(-1)[k] / sum(HERO.swing, k);

/* İki stilin de aşamadığı bütçe. dps, denge, isabet: kesintisiz VUR'un saniyesi • birim: "ilk savuruşun katı" yazan her kuralın (ulti, rün, kostüm) ölçüsü;
 * kahramanın kendi ilk savuruşu değildir, yoksa ağır vuranın ultisi de iki kat olurdu */
export const SHARED = locked({
  can: HERO.hp, hiz: HERO.speed, iyilesme: HERO.heal, kalkan: HERO.shield, kritik: HERO.crit, hazirlik: WINDUP,
  dps: sum(HERO.swing, 'dmg') / TIME, denge: sum(HERO.swing, 'poise') / TIME, isabet: HERO.swing.length / TIME,
  birim: { dmg: HERO.swing[0].dmg, poise: HERO.swing[0].poise }
});

/* pay, sars: zincirin hasar ve denge bütçesinden bu vuruşa düşen; ikisi de 1'e tamamlanır. */
function chainOf(rows) {
  const time = lengthOf(rows);
  return rows.map(({ pay, sars, derece, ...c }) => ({ ...c, arc: derece * RAD, dmg: SHARED.dps * time * pay, poise: SHARED.denge * time * sars }));
}
/* tur: DÖN'ün kaç kez kestiği. Toplamı değişmez, turlara bölünür. */
const spinOf = (tur, push) => ({ ...HERO.spin, tur, dmg: HERO.spin.dmg / tur, poise: HERO.spin.poise / tur, push });
/* Sözler (get) değere çevrilmeden taşınır: dil değişince kontrat da yeni dili söyler. */
function fighter(id, kit) {
  const { swing, spin } = kit, says = Object.getOwnPropertyDescriptors, { swing: rows, spin: turns, ...rest } = says(kit);
  const chain = chainOf(swing), long = lengthOf(chain), last = swing.at(-1);
  /* Kuralların payı (forge.js → kitOf). isabet: isabet başına dolanlar (ulti, sayaçlar), seri vuran saniyede daha çok doldurmasın • bitis: bitirici başına işleyenler •
   * vurus, sarsma: bitiriciyi yüzdeyle büyütenler; bitiricisi bütçenin büyük payı olan aynı kuraldan daha çok kazanmasın */
  const pay = { isabet: SHARED.isabet * long / chain.length, bitis: long / TIME, vurus: lastShare('dmg') / last.pay, sarsma: lastShare('poise') / last.sars };
  return Object.defineProperties({ id }, { ...says(HEROES[id]), ...says({ swing: chain, spin: spinOf(...spin), dash: HERO.dash, pay }), ...rest });
}

/* yuva: savuruşların rün yuvası; DÖN iki stilde de üçüncü yuvayı taşır • pasif.dolar, siler: savaşın haberleri (combat.js → tell) • olcu: pasifin sayıları (instinct.js okur). dmg ortak ölçünün katıdır, uc menzilin dış payının başladığı yer
 * yemin: ultinin kitaba göre üst kimliği. Oyuncunun seçtiği ultiyi (ulti.js) değiştirmez, üstüne ad, renk ve görüntü giydirir; sayı taşımaz */
export const FIGHTER_KITS = locked({
  alaz: fighter('alaz', {
    get stil() { return txt('fighterKits.alaz.stil'); }, get ne() { return txt('fighterKits.alaz.ne'); }, yuva: [0, 1], spin: [1, 160],
    swing: [
      { windup: 0.13, active: 0.09, recover: 0.24, derece: 140, reach: 100, push: 150, step: 58, pay: 0.4, sars: 0.32 },
      { windup: 0.22, active: 0.09, recover: 0.39, derece: 140, reach: 115, push: 320, step: 70, pay: 0.6, sars: 0.68 }
    ],
    pasif: { get ad() { return txt('fighterKits.alaz.pasif.ad'); }, get ne() { return txt('fighterKits.alaz.pasif.ne'); }, yuk: 1, dolar: ['isabet', 'blok', 'olum'], kosul: ['uc', 'hazirlik'], siler: [], is: 'kalkanKir', olcu: { uc: 0.85, rest: 2.4, dmg: 0.9, poise: 14, push: 60 } },
    yemin: {
      1: { get ad() { return txt('fighterKits.yemin.1.ad'); }, get renk() { return [txt('fighterKits.1.renk.0'), txt('fighterKits.1.renk.1')]; }, get ne() { return txt('fighterKits.yemin.1.ne'); } },
      2: { get ad() { return txt('fighterKits.yemin.2.ad'); }, get renk() { return [txt('fighterKits.2.renk.0')]; }, get ne() { return txt('fighterKits.yemin.2.ne'); } }
    },
    kilic: { get 1() { return txt('fighterKits.alaz.kilic.1'); }, get 2() { return txt('fighterKits.alaz.kilic.2'); } }, get iz() { return txt('fighterKits.alaz.iz'); }, get ses() { return txt('fighterKits.alaz.ses'); }
  }),
  sera: fighter('sera', {
    get stil() { return txt('fighterKits.sera.stil'); }, get ne() { return txt('fighterKits.sera.ne'); }, yuva: [0, 1, 2], spin: [2, 0],
    swing: [
      { windup: 0.06, active: 0.06, recover: 0.11, derece: 95, reach: 107, push: 60, step: 62, pay: 0.28, sars: 0.24 },
      { windup: 0.06, active: 0.06, recover: 0.11, derece: 95, reach: 107, push: 60, step: 62, pay: 0.28, sars: 0.24 },
      { windup: 0.1, active: 0.07, recover: 0.22, derece: 95, reach: 124, push: 160, step: 80, pay: 0.44, sars: 0.52 }
    ],
    pasif: { get ad() { return txt('fighterKits.sera.pasif.ad'); }, get ne() { return txt('fighterKits.sera.pasif.ne'); }, yuk: 3, dolar: ['isabet', 'blok', 'olum', 'kusursuz'], kosul: ['bitirici', 'temiz'], siler: ['yara'], is: 'gumusKanama', olcu: { time: 3, dmg: 1.1 } },
    yemin: {
      1: { get ad() { return txt('fighterKits.yemin.1.ad.2'); }, get renk() { return [txt('fighterKits.1.renk.0.2'), txt('fighterKits.1.renk.1.2')]; }, get ne() { return txt('fighterKits.yemin.1.ne.2'); } },
      2: { get ad() { return txt('fighterKits.yemin.2.ad.2'); }, get renk() { return [txt('fighterKits.2.renk.0.2')]; }, get ne() { return txt('fighterKits.yemin.2.ne.2'); } }
    },
    kilic: { get 1() { return txt('fighterKits.sera.kilic.1'); }, get 2() { return txt('fighterKits.sera.kilic.2'); } }, get iz() { return txt('fighterKits.sera.iz'); }, get ses() { return txt('fighterKits.sera.ses'); }
  })
});

/* Affedilen yemin: gölge geri döner. Kitap değişmez, savaşın hiçbir kuralı buna bakmaz. */
const MENDED = Object.freeze({ get yemin() { return txt('fighterKits.yemin'); }, muhur: 'onarilmis', golge: true });
/* Ulti basılınca görünen kimlik. ulti: oyuncunun seçtiği • alt: onun kendi adı • golge: hamleyi tamamlayan kahraman, yoksa ''. Gölge görüntüdür: vurmaz, süreyi uzatmaz. */
export function oathOf(hero, kitap, ulti, durum = '') {
  const { yemin, muhur, golge } = durum === 'onarilmis' ? MENDED : BOOKS[kitap];
  return { ulti, alt: ULTIS[ulti].ad, yemin, muhur, golge: golge ? HEROES[hero].es : '', ...FIGHTER_KITS[hero].yemin[kitap] };
}
