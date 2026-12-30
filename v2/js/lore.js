/* ============================================================================
 * lore.js — Oyunun öğreten metinleri: rakiplerin saldırısı ve cevabı, hamleler, tuşlar ve ipuçları. Aynı metin tanıtım kartında,
 * Nasıl Oynanır'da ve savaşın içinde okunur; ikinci kez yazılmaz.
 * ==========================================================================*/
import { EPOCHS } from './core/story.js';

export const FOES = Object.freeze({
  hamleci: 'Çizgi boyunca üstüne atılır. Uyarı kilitlenip beyaz kenar alınca yana çekil. Iskalayınca kısa süre açık kalır, o an vur.',
  okcu: 'Uzaktan ok atar. Çizgi kalınlaşınca yana kay. DÖN okları düşürür, araya giren rakip oku yer. Dibine girince geri sıçrar: ATIL ile yetiş veya duvara sıkıştır.',
  kalkanli: 'Önden vurmak işlemez. ATIL ile arkasına geç, DÖN ile kalkanını kır ya da o vurduktan sonra saldır.',
  mizrakci: 'Uzun mızrağıyla önündeki çizgiyi deler. Çizgiden yana kay ve dibine gir: oradayken mızrağını çeviremez, geri çekilmeye çalışır.',
  davulcu: 'Davulu çaldıkça yanındakiler hızlanır ve daha sık saldırır. Önce onu sustur. Yalnız kalınca üstüne yürür ve çevresini biçer.',
  akinci: 'Sıçrayıp üstüne iner. Daire kilitlenince dışına çık, yere inince bir süre açık kalır.',
  bekci: 'Baltasını savurur ve üstüne atlar. Kızıl alanın dışına çık, baltası yere inince vur.',
  ayna: 'Senin kılıcını, senin gücünü taşır. Mesafeni ölçer, seni yemler, boşa giden hamleni cezalandırır. Birkaç kez kaçar, sonra hakkı dolana kadar kaçamaz: o an yüklen.',
  diken: 'Kehribar daire dolunca dikenler fırlar. Sen çık, rakibini üstünde tut: onu da deler ve dengesini kırar.',
  buz: 'Üstünde yürüyüşün ağırlaşır, ATIL ağırlaşmaz. Buza giren rakip her hareketinde yavaşlar: onu buza çek.',
  yildirim: 'Halkası dolu plakaya basan yıldırımı çağırır. Üstünden koş, peşindeki rakip çarpılsın.',
  ates: 'Duvardaki ağızdan alev çıkar ve bir süre yanar. Rakibini alevin yoluna it, yanından dolaş.'
});
/* Tuzaklar da aynı kartla tanıtılır. Savaşın içinde ve yenilgide: tek nefeste okunacak kadar kısa. */
export const TIPS = Object.freeze({
  hamleci: 'Uyarı kilitlenip beyaz kenar alınca yana çekil. Iskalayınca kısa süre açık kalır.',
  okcu: 'Çizgi kalınlaşınca yana kay. Dibine girince geri sıçrar ve hemen ok kurar: ATIL ile yetiş, yeniden sıçrayamadan kes.',
  kalkanli: 'Önden vurma: arkasına ATIL, DÖN ile kalkanını kır ya da o vurduktan sonra saldır.',
  mizrakci: 'Çizgiden yana kay, dibine gir. Yakındayken mızrağını çeviremez.',
  davulcu: 'Yanındakileri hızlandırır. Önce onu sustur.',
  akinci: 'Üstüne iner. Daireden çık, yere inince vur.',
  bekci: 'Kızıl alanın dışına çık, baltası yere inince vur.',
  ayna: 'Uzaktan boşa savurma, onu bekler. Hamlesini ıskalat, açığında vur. Kaçış hakkı bitince ağır hamleni yap.',
  diken: 'Kehribar daire dolmadan çık, rakibini üstünde bırak.',
  buz: 'Buzdan ATIL ile çık. Rakibi buza çekersen ağırlaşır.',
  yildirim: 'Plakanın üstünden koşup geç, peşindeki çarpılsın.',
  ates: 'Alevin yolunu kesme, rakibini içine it.'
});
/* Boss ilk üç perdede yeni bir hamle öğrenir; sonrakilerin ipucu imza hamlesini anlatır. */
export const BOSS_TIPS = Object.freeze({ 1: 'Savurur ve üstüne atlar. Kızıl alandan çık, baltası yere inince vur.', 2: 'Yeni hamlesi: büyüyen halka. Sana değmeden ATIL ile içinden geç.', 3: 'Yeni hamlesi: üç yarık. Çizgilerin arasına gir.' });
const SIGNS = Object.freeze({
  savur: 'Silahını önüne savurur. Kızıl alandan çık, inince vur.',
  pence: 'Önünü ve iki yanını birden biçer. Geri çekil veya ATIL ile arkasına geç.',
  cark: 'Çevresini biçer. Dibinden uzaklaş, durunca dön ve vur.',
  halka: 'Yeri vurup halka büyütür. Sana değmeden ATIL ile içinden geç.',
  atla: 'Üstüne atlar. Daireden çık, inince açık kalır.',
  ucurum: 'Yükselip geniş bir alana iner. Erken yürü, kenarda ATIL.',
  yarik: 'Yerde üç yarık açar. Çizgilerin arasına gir.',
  yelpaze: 'Yerde beş yarık açar. Çizgilerin arasına gir, dibinde kalma.',
  zincir: 'Önündeki uzun çizgiyi vurur. Yana çekil.',
  hamle: 'Uzun bir hamleyle üstüne koşar. Yana çekil, duvara çarparsa sersemler.',
  yaylim: 'Üç ok birden atar. Aralarına gir veya DÖN ile düşür.'
});
export const BOSS_LATER = 'Bütün hamlelerini bilir. Öfkelenince ardı ardına bağlar, sonunda hep açık kalır.';
const LOVER_TIP = 'Öteki yolun stiliyle dövüşür ve alışkanlığını okur. Zincirinin son savuruşundan kaç, açık kalınca vur.';
/* chief: bosses.js → chiefAt() */
export const bossTip = (act, chief) => (chief?.sevgili ? LOVER_TIP : BOSS_TIPS[act]) || (chief && (act > 10 || chief.buyuk) ? SIGNS[chief.imza] : BOSS_LATER);
/* Çağın adı ancak o çağa girince görünür. */
export const AGE_NAMES = Object.freeze(EPOCHS.map(e => e.ad));
export const LESSONS = Object.freeze({
  2: 'ATIL: darbeden hemen önce atılırsan rakipler yavaşlar ve ATIL geri gelir.',
  3: 'DÖN: çevreni saran rakiplerin hepsini keser ve iter.'
});
const PC = { yuru: 'WASD', vur: 'Boşluk', atil: 'Shift', don: 'E', ulti: 'Q' };
/* touch: dokunmatik cihaz mı • short: ilk savaşın kartı için tek satırlık hâli • ulti: takılı bir ulti var mı */
export const moveTexts = (touch, short = false, ulti = false) => [
  { k: 'yuru', ico: 'yon', ad: 'Yürü', ne: touch ? 'Ekranın sol tarafına dokunup sürükle.' : short ? 'Ok tuşları da olur.' : 'Ok tuşları da olur. Kılıç en yakın rakibe kendisi döner.' },
  { k: 'vur', ico: 'kilic', ad: 'VUR', ne: short ? 'Basılı tut. Zincirin son savuruşu en sertidir.' : `Basılı tut${touch ? '' : ', sol tık da olur'}. Kılıç en yakın rakibe kendisi döner, zincirin son savuruşu en sertidir.` },
  { k: 'atil', ico: 'atil', ad: 'ATIL', ne: short ? 'Darbeden kaçırır.' : 'Darbeden kaçırır. Tam vaktinde atılırsan rakipler yavaşlar ve ATIL hemen geri gelir.' },
  { k: 'don', ico: 'don', ad: 'DÖN', ne: short ? 'Çevreni keser, okları düşürür.' : 'Çevreni keser ve iter, kalkanı kırar, okları düşürür.' },
  ...(ulti ? [{ k: 'ulti', ico: 'ulti', ad: 'ULTİ', ne: 'Vurdukça ve en çok tam vaktinde ATIL\'dıkça dolar. Dolunca bas: kısa bir hazırlıktan sonra patlar.' }] : [])
].map(m => (touch ? m : { ...m, key: PC[m.k] }));
export const RULES = Object.freeze([
  { ico: 'uyari', ad: 'Kızıl alan', ne: 'Darbenin ineceği yerdir. Beyaz kenar alınca artık seni izlemez: o an çık.' },
  { ico: 'kafa', ad: 'Rakipler birbirine de vurur', ne: 'Hamleyi ve oku başka bir rakibin üstüne çek.' },
  { ico: 'dag', ad: 'Kehribar alan tuzaktır', ne: 'Seni de rakibini de yakar. Üstüne çek, DÖN veya son savuruşla it.' },
  { ico: 'yol', ad: 'On bölüm bir perdedir', ne: 'Perdenin sonunda boss bekler. Yenilince perdenin başına dönersin, altının sende kalır.' },
  { ico: 'can', ad: 'Can perde boyunca taşınır', ne: 'Oda bitince canının onda biri döner. Yarıda bırakırsan aynı canla devam edersin.' }
]);
