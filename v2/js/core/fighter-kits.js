/* ============================================================================
 * fighter-kits.js — İki kahramanın dövüş kontratı. Ortak tavanlar tuning.js → HERO'dan okunur, burada ikinci kez yazılmaz;
 * stil yalnızca aynı bütçenin vuruşlara nasıl bölündüğünü söyler. Savaş bu dosyayı henüz okumaz (STORY.md → Dilimler).
 * swing, spin ve dash satırları HERO'nunkilerle aynı biçimdedir: kitOf() taban olarak doğrudan alabilsin.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { WINDUP } from './ulti.js';
import { HEROES, locked } from './story.js';

const RAD = Math.PI / 180;
const lengthOf = chain => chain.reduce((t, c) => t + c.windup + c.active + c.recover, 0), sum = (chain, k) => chain.reduce((t, c) => t + c[k], 0);
const TIME = lengthOf(HERO.swing);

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
function fighter(id, { swing, spin, ...rest }) {
  const chain = chainOf(swing);
  /* isabet: isabet başına dolan her şeyin (ulti, kostüm sayacı) payı; seri vuran saniyede daha çok doldurmasın */
  return { id, ...HEROES[id], swing: chain, spin: spinOf(...spin), dash: HERO.dash, isabet: SHARED.isabet * lengthOf(chain) / chain.length, ...rest };
}

/* yuva: savuruşların rün yuvası; DÖN iki stilde de üçüncü yuvayı taşır • pasif.dolar, siler: savaşın haberleri (combat.js → tell) • ulti: kitaba göre • muhur: iki simge birleşir mi */
export const FIGHTER_KITS = locked({
  alaz: fighter('alaz', {
    stil: 'Kor Kesimi', ne: 'Ağır, geniş, kırıcı.', yuva: [0, 1], spin: [1, HERO.spin.push],
    swing: [
      { windup: 0.13, active: 0.09, recover: 0.24, derece: 140, reach: 100, push: 150, step: 58, pay: 0.4, sars: 0.32 },
      { windup: 0.22, active: 0.09, recover: 0.39, derece: 140, reach: 106, push: 320, step: 70, pay: 0.6, sars: 0.68 }
    ],
    pasif: { ad: 'Kızgın Uç', ne: 'Kılıcın ucuyla veya saldırmaya hazırlanan rakibe vurunca kılıç ısınır; sıradaki vuruş kalkan kırar.', yuk: 1, dolar: ['isabet'], kosul: ['uc', 'hazirlik'], siler: [], is: 'kalkanKir' },
    ulti: {
      1: { yemin: 'İkili Yemin', ad: 'Tutulma Yarığı', muhur: true, ne: 'Alaz öne geniş bir kor yarığı çizer; Sera\'nın gümüş girdabı alanı sarıp mührü kilitler.' },
      2: { yemin: 'Kırık Yemin', ad: 'Yalnız Kor', muhur: false, ne: 'Kılıç yere çakılır; eksik halkanın yerinde kırık, karanlık kor çatlakları patlar.' }
    },
    kilic: { 1: 'Geniş, düz, tek ağızlı ağır uzun kılıç', 2: 'Çatlak Obsidyen Büyük Kırığı' }, iz: 'Kısa kor kıvılcımı', ses: 'Tok, ağır metal çınlaması ve alçak kor harlaması'
  }),
  sera: fighter('sera', {
    stil: 'Gümüş Akış', ne: 'Seri, uzun, akışkan.', yuva: [0, 1, 2], spin: [2, 0],
    swing: [
      { windup: 0.05, active: 0.06, recover: 0.11, derece: 95, reach: 114, push: 60, step: 62, pay: 0.28, sars: 0.24 },
      { windup: 0.05, active: 0.06, recover: 0.12, derece: 95, reach: 114, push: 60, step: 62, pay: 0.28, sars: 0.24 },
      { windup: 0.1, active: 0.07, recover: 0.22, derece: 95, reach: 132, push: 160, step: 80, pay: 0.44, sars: 0.52 }
    ],
    pasif: { ad: 'Akış', ne: 'Darbe yemeden isabet ettikçe ve kusursuz kaçındıkça yük birikir; üçüncü yükte sıradaki saplama veya DÖN derin gümüş kanama bırakır.', yuk: 3, dolar: ['isabet', 'kusursuz'], kosul: [], siler: ['yara'], is: 'gumusKanama' },
    ulti: {
      1: { yemin: 'İkili Yemin', ad: 'Gümüş Kafes', muhur: true, ne: 'Sera üç hızlı çizgiyle alanı kesip hedefi sarar; Alaz\'ın kor gölgesi merkeze kılıç indirip mührü kilitler.' },
      2: { yemin: 'Kırık Yemin', ad: 'Çatlak Hilal', muhur: false, ne: 'Merkezdeki kor darbesi yoktur; Sera boşluğu soğuk mavi-gümüş kesiklerle tek başına doldurup patlatır.' }
    },
    kilic: { 1: 'İnce, hafif kavisli uzun kılıç', 2: 'Jilet İnce Obsidyen Kırığı' }, iz: 'İnce gümüş rüzgâr izi', ses: 'İnce, keskin rüzgâr yırtılması ve kristal çelik tınısı'
  })
});
