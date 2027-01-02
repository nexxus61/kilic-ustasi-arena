/* ============================================================================
 * story.js — Hikâyenin iskeleti: iki kahraman, on çağ, sahnelerin tetikleri, anılar, dört final ve bunların kayıttaki izi.
 * Metin tutmaz (data/story/), çizmez ve savaşa dokunmaz. Anlatının kuralları STORY.md'dedir.
 * ==========================================================================*/
import { cleanDna, freshDna } from './dna.js';
import { txt } from './i18n.js';

export const locked = o => { for (const v of Object.values(o)) if (v && typeof v === 'object') locked(v); return Object.freeze(o); };

export const BETRAYAL = 500, THRONE = 1000; // ihanet: Birinci Kitap'ın sonu • Taht: yolun sonu

/* Adların tek yeri. es: seçilmeyen kahraman, yani Sevgili • cinsiyet kayda yazılmaz, seçilen kahramandan okunur: ikisi ayrışamaz */
export const HEROES = locked({
  alaz: { get ad() { return txt('story.alaz.ad'); }, cinsiyet: 'erkek', es: 'sera', simge: { get ad() { return txt('story.alaz.simge.ad'); }, get renk() { return [txt('story.simge.renk.0'), txt('story.simge.renk.1')]; } } },
  sera: { get ad() { return txt('story.sera.ad'); }, cinsiyet: 'kadin', es: 'alaz', simge: { get ad() { return txt('story.sera.simge.ad'); }, get renk() { return [txt('story.simge.renk.0.2'), txt('story.simge.renk.1.2')]; } } }
});
export const SEAL = () => txt('story.SEAL'); // iki simge aynı merkezde, hiçbir çizgi eksilmeden
export const isHero = id => typeof id === 'string' && Object.hasOwn(HEROES, id);

/* Kitapla birlikte değişen her şey. İhanet yalnızca bu kimlikleri çevirir; altına, Demirci'ye, ultiye ve hiçbir yükseltmeye dokunmaz.
 * muhur: ultide yanan mühür • golge: hamleyi Sevgili'nin gölgesi tamamlar mı • ocak: Demirci'nin adı • ceken: yenilince seni kim geri çeker */
export const BOOKS = locked({
  1: { get ad() { return txt('story.1.ad'); }, get yemin() { return txt('story.1.yemin'); }, muhur: 'tam', golge: true, get ocak() { return txt('story.1.ocak'); }, ceken: 'sevgili', lobi: 'sicak' },
  2: { get ad() { return txt('story.2.ad'); }, get yemin() { return txt('story.2.yemin'); }, muhur: 'kirik', golge: false, get ocak() { return txt('story.2.ocak'); }, ceken: 'muhur', lobi: 'bos' }
});

/* ==================== YOL ==================== */
/* Çağ yüz bölümdür. boss: 50. ve 100. odasının sahibi. Adları sözlüktedir (story.cag<no>). */
export const EPOCHS = locked(Array.from({ length: 10 }, (_, i) => ({
  no: i + 1, ilk: i * 100 + 1, son: (i + 1) * 100, kitap: i < 5 ? 1 : 2,
  get ad() { return txt(`story.cag${i + 1}.ad`); }, get boss() { return [txt(`story.cag${i + 1}.orta`), txt(`story.cag${i + 1}.son`)]; }
})));
export const LOVER_AT = Object.freeze([750, THRONE]); // karşındaki, seçmediğin kahramandır ve kendi stiliyle dövüşür
export const epochOf = n => EPOCHS[Math.max(0, Math.min(EPOCHS.length, Math.ceil(n / 100)) - 1)];
/* Büyük boss değilse ''. */
export const bossAt = n => (n > 0 && n <= THRONE && n % 50 === 0 ? epochOf(n).boss[n % 100 ? 0 : 1] : '');
/* Sığınaktaki konuşmaların evresi: ilk bölümü. Dördüncüsü bölüm sayısıyla değil ihanetle başlar. */
export const PHASES = Object.freeze([1, 151, 351]);

/* ==================== SAHNELER ==================== */
/* Her sahne bir kez oynar. an: Sahne Yönetmeni'nin soracağı yer: 'secim' ilk savaştan önce • 'temiz' oda temizlenip kayıt yazılınca, sonuç kartından önce
 * 'lobi' ana menü açılınca • 'oda' odaya girerken • 'esik' savaş sürerken bossun canı eşiğine inince (lover.js) • bolum: hangi bölümde */
export const SCENES = locked({
  acilis: { an: 'secim', bolum: 0 },
  ...Object.fromEntries(EPOCHS.filter(e => e.no > 1 && e.ilk !== BETRAYAL + 1).map(e => [`cag${e.no}`, { an: 'temiz', bolum: e.ilk - 1 }])), // altıncı çağın kapısı ihanetin kendisidir
  ihanet500: { an: 'temiz', bolum: BETRAYAL },
  lobi501: { an: 'lobi', bolum: BETRAYAL + 1 },
  yuzlesme750: { an: 'oda', bolum: LOVER_AT[0] },
  kacis750: { an: 'esik', bolum: LOVER_AT[0] },
  giris1000: { an: 'oda', bolum: THRONE },
  faz1000: { an: 'esik', bolum: THRONE },
  final1000: { an: 'temiz', bolum: THRONE }
});
/* İki özel müzik; dosyaları assets/audio/. an: çalmaya başladığı yer • most: en büyük boy (bayt) */
export const MUSIC = locked({ stage500_betrayal: { an: 'temiz', bolum: BETRAYAL }, stage1000_throne: { an: 'oda', bolum: THRONE }, most: 2 * 1024 * 1024 });
/* Geri dönen anılar. bolum: temizlenince açılır */
export const MEMORIES = locked({ elYazisi: { bolum: 550 }, dongu1: { bolum: 650, dongu: 1 }, dongu14: { bolum: 700, dongu: 14 }, dongu32: { bolum: 850, dongu: 32 }, dongu41: { bolum: 900, dongu: 41 } });
/* Kayıp Döngüler penceresindeki on kırık: hangi döngü, hangi bölümden sonra. Yukarıda aynı döngünün anısı varsa eşiği odur, kırık sahnesinden önce açılmaz. Kayda yazılmaz, yoldan okunur. */
export const SHARDS = locked(Object.fromEntries([[1, 550], [5, 600], [12, 650], [14, 700], [21, 750], [27, 800], [32, 850], [38, 880], [41, 920], [46, 960]].map(([dongu, bolum]) => [dongu, MEMORIES[`dongu${dongu}`]?.bolum || bolum])));
/* Beş simge (assets/emblems/): kahramanın kendi simgesi ve yeminin üç hâli. */
export const EMBLEMS = locked({ alaz: 'kor-kirigi', sera: 'gumus-girdap', tam: 'tam-tutulma', kirik: 'kirik-yemin', onarilmis: 'onarilmis-yemin' });
/* Finaller ve ödülleri. Ödül yalnızca görünüştür, satılmaz; Son Mühür rafında durur. Görünüşleri son dilimde gelir. */
export const LAST_SEAL = () => txt('story.LAST_SEAL');
export const ENDINGS = locked({
  affet: { get ad() { return txt('story.affet.ad'); }, get son() { return txt('story.affet.son'); }, odul: { get unvan() { return ['merhametli', txt('story.odul.unvan.1')]; }, get giysi() { return ['altinCatlak', txt('story.odul.giysi.1')]; } } },
  infaz: { get ad() { return txt('story.infaz.ad'); }, get son() { return txt('story.infaz.son'); }, odul: { get unvan() { return ['yalnizHukumdar', txt('story.odul.unvan.1.2')]; }, get giysi() { return ['kizilInfaz', txt('story.odul.giysi.1.2')]; } } },
  muhurle: { get ad() { return txt('story.muhurle.ad'); }, get son() { return txt('story.muhurle.son'); }, odul: { get unvan() { return ['sogukAdalet', txt('story.odul.unvan.1.3')]; }, get giysi() { return ['obsidyenGardiyan', txt('story.odul.giysi.1.3')]; } } },
  reddet: { get ad() { return txt('story.reddet.ad'); }, get son() { return txt('story.reddet.son'); }, odul: { get unvan() { return ['muhurKiran', txt('story.odul.unvan.1.4')]; }, get giysi() { return ['kulHiclik', txt('story.odul.giysi.1.4')]; } } }
});

/* ==================== KAYIT ==================== */
/* kopru: 500 geçildi ama ihanet sahnesi izlenmedi; sahne hâlâ borçtur • ihanetGecildi, ilkYuzlesmeGecildi: 500 ve 750 zaferinin izi, yolla birlikte yazılır •
 * lobiDonusumuGoruldu: sığınağın sönüşü izlendi • sohbet: sığınakta söylenmiş sözlerin kimlikleri ve ortağın kendiliğinden yeniden konuşmasına kalan oda • yalnizUlti: Kırık Yemin'in ilk ultisi basıldı (o ilki açıklanmaz) •
 * dna: savaşın her bölümde senden öğrendiği dört alışkanlık (dna.js); 750 ve 1000'de sana döner */
export const freshStory = () => ({
  seciliKarakter: null, oyuncuAdi: '', oyuncuAdiKilitli: false, kitap: 1, lobiDurumu: 'sicak', acilanAnilar: [], finalSecimi: null, kopru: false, ihanetGecildi: false, lobiDonusumuGoruldu: false, ilkYuzlesmeGecildi: false, sohbet: { duyulan: [], kalan: 0 }, yalnizUlti: false,
  sahne: Object.fromEntries(Object.keys(SCENES).map(id => [id, false])), dna: freshDna()
});
/* Oyuncunun yazdığı ad: görünmez ve yön değiştiren karakterler ile yer tutucunun ayraçları atılır. Uymayan ad '' olur, varsayılan kullanılır. */
export const NAME = Object.freeze({ min: 2, max: 20 });
export function cleanName(text) {
  if (typeof text !== 'string') return '';
  const plain = text.slice(0, 200).replace(/[{}]/g, '').replace(/\s+/gu, ' ').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\u034F\u115F\u1160\u17B4\u17B5\u2800\u3164\uFFA0]/gu, '').normalize('NFC').replace(/ +/g, ' ').trim();
  const name = [...plain].slice(0, NAME.max).join('').trim();
  return [...name].length < NAME.min ? '' : name;
}
/* Ad, ortağın adıyla aynı mı? Büyük küçük harfe, boşluğa, noktalama ve Türkçe işaretlere bakmaz: "  s e R a" ile "Şerâ" da Sera'dır. */
const nameKey = t => cleanName(t).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]/gu, '');
export const nameClash = (id, name) => isHero(id) && nameKey(name) === nameKey(HEROES[HEROES[id].es].ad);
/* Seçim ve ad birlikte, bir kez kilitlenir; adsız başlayan da sonradan ad yazamaz. */
export function chooseHero(save, id, name = '') {
  const s = save.hikaye; if (!isHero(id) || s.oyuncuAdiKilitli || nameClash(id, name)) return false;
  s.seciliKarakter = id; s.oyuncuAdi = cleanName(name); s.oyuncuAdiKilitli = true; return true;
}
/* Seçim yapılmadıysa ikisi de ''. */
export function namesOf(save) { const { seciliKarakter: id, oyuncuAdi } = save.hikaye; return id ? { sen: oyuncuAdi || HEROES[id].ad, sevgili: HEROES[HEROES[id].es].ad } : { sen: '', sevgili: '' }; }
export const phaseOf = save => (save.hikaye.kitap === 2 ? PHASES.length + 1 : PHASES.filter(from => save.enBolum + 1 >= from).length);

/* İkinci Kitap'ı 500 zaferi açar; sahnesi yazılana kadar borç kalır ve dönünce sorulur. Boş sığınak, ihanet izlenmeden anlatılmaz. */
export function sceneReady(save, id) {
  const { an, bolum } = SCENES[id];
  if (id === 'ihanet500') return save.enBolum >= BETRAYAL;
  if (save.hikaye.kopru && (id === 'lobi501' || an === 'oda' || an === 'esik')) return false;
  return (bolum <= BETRAYAL || save.hikaye.kitap === 2) && save.enBolum >= (an === 'temiz' ? bolum : bolum - 1);
}
const owed = (s, id) => !s.sahne[id] || id === 'ihanet500' && s.kopru; // köprüden geçen ihaneti henüz izlemedi
/* Sıradaki sahne, yoksa ''. bolum: oynanan bölüm; verilirse yalnızca onun sahnesi (geçilmiş bölümü yeniden oynayan başkasını görmez) */
const ORDER = Object.keys(SCENES).sort((a, b) => SCENES[a].bolum - SCENES[b].bolum); // borçlu ihanet, sonraki çağların kapısından önce oynar
export const dueScene = (save, an, bolum = 0) => ORDER.find(id => SCENES[id].an === an && owed(save.hikaye, id) && (!bolum || SCENES[id].bolum === bolum) && sceneReady(save, id)) || '';
/* Sahne bitince (veya atlanınca) çağrılır. Seçim isteyen sahne, seçim yapılmadan bitmiş sayılmaz. */
export function seeScene(save, id) {
  const s = save.hikaye; if (!Object.hasOwn(SCENES, id) || !sceneReady(save, id) || id === 'acilis' && !s.seciliKarakter || id === 'final1000' && !s.finalSecimi) return false;
  s.sahne[id] = true; if (id === 'ihanet500') { s.kitap = 2; s.lobiDurumu = BOOKS[2].lobi; s.ihanetGecildi = true; s.kopru = false; } if (id === 'lobi501') s.lobiDonusumuGoruldu = true;
  return true;
}
/* Büyük Kapı: 500 zaferi kitabı, sığınağı ve bayrağı tek seferde çevirir; hiçbir parayı veya yükseltmeyi almaz. Sahne gelince dueScene onu yine sorar. */
export const atGate = save => save.hikaye.kitap === 1 && save.enBolum >= BETRAYAL;
export function crossGate(save) { if (!atGate(save)) return false; seeScene(save, 'ihanet500'); return save.hikaye.kopru = true; }
/* Oda temizlenip yol ilerleyince (save.js → clearRoom): hikâyenin yola bağlı bayrakları aynı yazmada döner. */
export function advanceStory(save) {
  crossGate(save); const s = save.hikaye; s.ilkYuzlesmeGecildi = s.kitap === 2 && save.enBolum >= LOVER_AT[0];
  if (s.kitap === 2) for (const [id, { an, bolum }] of Object.entries(SCENES)) if ((an === 'oda' || an === 'esik') && save.enBolum >= bolum) s.sahne[id] = true; // geçilmiş oda bir daha sahne açmaz: yeniden oynayan yalnızca dövüşür
}
const memoryReady = (save, id) => save.hikaye.kitap === 2 && save.enBolum >= MEMORIES[id].bolum;
export const dueMemory = save => Object.keys(MEMORIES).find(id => memoryReady(save, id) && !save.hikaye.acilanAnilar.includes(id)) || '';
export function openMemory(save, id) { const list = save.hikaye.acilanAnilar; if (!Object.hasOwn(MEMORIES, id) || !memoryReady(save, id) || list.includes(id)) return false; list.push(id); return true; }
/* Taht'ta seçim bekliyor mu? Seçmeden çıkan oyuncuya yeniden sorulur. */
export const endingDue = save => save.hikaye.kitap === 2 && save.enBolum >= THRONE && !save.hikaye.finalSecimi;
/* Yolun GÖRÜNEN tavanı: bütün ekranların okuduğu tek kontrat. 500'ün sahnesi izlenene kadar oyun 500 bölümdür; ikinci yarı ve Sonsuz Çember kilitli düğme olarak bile söylenmez.
 * kademe: 1 | 2 | 3 • bolum, perde, cag: görünen son bölüm, perde ve çağ • sonsuz: Sonsuz Çember lobide var mı */
const CAPS = locked([500, 1000, 1000].map((bolum, i) => ({ kademe: i + 1, bolum, perde: bolum / 10, cag: bolum / 100, sonsuz: i === 2 })));
export const getVisibleProgressionCap = ({ hikaye: s }) => CAPS[!s.ihanetGecildi || s.kopru ? 0 : s.finalSecimi ? 2 : 1];
/* Final bir kez seçilir, geri alınmaz. Seçim, sığınağın hâli ve sahnenin izi birlikte yazılır. */
export function chooseEnding(save, id) { if (!Object.hasOwn(ENDINGS, id) || !endingDue(save)) return false; save.hikaye.finalSecimi = id; save.hikaye.lobiDurumu = `final_${id}`; save.hikaye.sahne.final1000 = true; return true; }

/* Sığınağın görünen hâli ve yeminin simgesi. İhanet izlenmeden ikisi de değişmez: ekran sahneden önce ele vermez. */
export const LOBBIES = Object.freeze(['sicak', 'bos', ...Object.keys(ENDINGS).map(id => `final_${id}`)]);
export const lobbyOf = ({ hikaye: s }) => (s.kopru ? 'sicak' : s.lobiDurumu);
/* Kuşanılan kılıç: ilk kitapta dövme çelik, ikincisinde Yasak Ocak'ın obsidyeni; affedince çatlakları altınla dikilir, mühürleyince eski kılıç geri gelir. Yalnızca görünüştür. */
export const bladeOf = ({ hikaye: s }) => (s.kitap === 1 || s.kopru ? 'celik' : { affet: 'altin', muhurle: 'muhur' }[s.finalSecimi] || 'obsidyen');
/* Ortak sığınakta ve ocakta yalnızca Birinci Kitap'ta görünür: 500'den sonra hiçbir yolda, sahnesi borç kalmış ya da affedilmiş olsa bile, orada değildir. */
export const atHome = ({ hikaye: s }) => s.kitap === 1;
/* Örsün başında kim var: 500'e kadar ortak, sonra oyuncunun kendisi. sargi: sağ kolu sarılı, tek elle döver • kilic: örsün üstündeki • kivilcim: 'sicak' | 'soguk' | 'altin' */
const SMITHS = locked({ sicak: { kim: 'ortak', sargi: true, kilic: 'celik', kivilcim: 'sicak' }, bos: { kim: 'oyuncu', sargi: false, kilic: 'obsidyen', kivilcim: 'soguk' }, final_affet: { kim: 'oyuncu', sargi: false, kilic: 'altin', kivilcim: 'altin' }, final_infaz: { kim: 'oyuncu', sargi: false, kilic: 'obsidyen', kivilcim: 'soguk' }, final_muhurle: { kim: 'oyuncu', sargi: false, kilic: 'muhur', kivilcim: 'sicak' }, final_reddet: { kim: 'oyuncu', sargi: false, kilic: 'obsidyen', kivilcim: 'soguk' } });
const ALONE = locked({ ...SMITHS.sicak, kim: 'oyuncu', sargi: false });
export const smithOf = (state, home = true) => (state === 'sicak' && !home ? ALONE : SMITHS[state] || SMITHS.sicak);
export const oathState = ({ hikaye: s }) => (s.kitap === 1 || s.kopru ? 'tam' : s.finalSecimi === 'affet' ? 'onarilmis' : 'kirik');

/* Kahramansız, ama ilerlemiş kayıt: hikâyeden önceki sürümden kalmıştır, yarım taşınmaz (main.js baştan başlatır). */
export const stranded = save => !save.hikaye.seciliKarakter && !!(save.enBolum || save.altin || save.kosu || save.tanidik.length || Object.keys(save.deneme).length);

/* Sığınakta bir söz söylendi: havuz bitmeden yinelenmez. all: havuzun bütün kimlikleri • gap: ortak kendiliğinden en erken kaç oda sonra konuşur */
export function hearLine(save, id, all, gap) { const s = save.hikaye.sohbet, heard = s.duyulan.filter(x => x !== id); s.duyulan = [...(all.every(x => x === id || heard.includes(x)) ? heard.filter(x => !all.includes(x)) : heard), id].slice(-TOLD); s.kalan = gap; }
const TOLD = 80, isLine = id => typeof id === 'string' && /^[a-z0-9_-]{1,32}$/i.test(id);

/* Son Mühür rafı: seçimden önce yoktur ([]), finalleri ele vermez. Sonra seçilen yol 'muhurlendi', öteki üçü kalıcı olarak 'secilmeyen'. */
export function endingShelf(save) { const { finalSecimi: mine } = save.hikaye; return mine ? Object.entries(ENDINGS).map(([id, { son, odul }]) => ({ id, son, ...odul, durum: id === mine ? 'muhurlendi' : 'secilmeyen' })) : []; }

/* Onarım. save: yolu (enBolum) okunmuş kayıt. Yolun yetişmediği kitap, sahne, anı ve final alınmaz. */
export function cleanStory(save, raw) {
  const s = save.hikaye = freshStory(), seen = raw?.sahne, list = raw?.acilanAnilar;
  if (isHero(raw?.seciliKarakter)) { s.seciliKarakter = raw.seciliKarakter; s.oyuncuAdi = nameClash(raw.seciliKarakter, raw.oyuncuAdi) ? '' : cleanName(raw.oyuncuAdi); s.oyuncuAdiKilitli = raw.oyuncuAdiKilitli === true; }
  if (save.enBolum >= BETRAYAL) { seeScene(save, 'ihanet500'); s.kopru = raw?.kopru === true || seen?.ihanet500 !== true; } // kitap, sığınak ve bayrak hep birlikte
  advanceStory(save);
  if (typeof raw?.finalSecimi === 'string') chooseEnding(save, raw.finalSecimi);
  for (const id of Object.keys(SCENES)) if (seen?.[id] === true && id !== 'ihanet500') seeScene(save, id);
  if (Array.isArray(list)) for (const id of Object.keys(MEMORIES)) if (list.includes(id)) openMemory(save, id);
  const talk = raw?.sohbet; if (Array.isArray(talk?.duyulan)) s.sohbet.duyulan = [...new Set(talk.duyulan.filter(isLine))].slice(-TOLD); if (Number.isInteger(talk?.kalan)) s.sohbet.kalan = Math.max(0, Math.min(5, talk.kalan));
  s.yalnizUlti = s.kitap === 2 && raw?.yalnizUlti === true; s.dna = cleanDna(raw?.dna);
}

/* ==================== ADMİN ==================== */
/* Hikâyenin o andaki özeti: Hikâye Durumu ekranı ve sığınak konuşmaları buradan okur. */
export function storyOf(save) {
  const s = save.hikaye, bolum = Math.min(s.kitap === 1 ? BETRAYAL : THRONE, save.enBolum + 1); // ihanet görülmeden 501 başlamaz
  return { bolum, kitap: s.kitap, cag: epochOf(bolum), evre: phaseOf(save), lobi: lobbyOf(save), yemin: oathState(save), ocak: BOOKS[s.kitap].ocak, ceken: BOOKS[s.kitap].ceken, ...namesOf(save), sahneler: Object.keys(SCENES).filter(id => owed(s, id) && sceneReady(save, id)), ani: dueMemory(save), final: s.finalSecimi };
}
/* n bölüm geçilmiş gibi bir kopya: önceki sahneler ve anılar görülmüş, n'ninki bekliyor. Kaydın kendisine dokunmaz ve kopya kaydedilmez. */
export function previewStory(save, n, hero = save.hikaye.seciliKarakter || 'alaz') {
  const copy = JSON.parse(JSON.stringify(save)), before = table => Object.keys(table).filter(id => table[id].bolum < n); copy.kosu = null; copy.enBolum = Math.max(0, Math.min(THRONE, Math.floor(n) || 0));
  cleanStory(copy, { ...copy.hikaye, seciliKarakter: hero, kitap: 1, kopru: false, finalSecimi: null, sahne: Object.fromEntries(before(SCENES).map(id => [id, true])), acilanAnilar: before(MEMORIES) });
  return copy;
}
