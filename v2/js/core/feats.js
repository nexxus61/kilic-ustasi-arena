/* ============================================================================
 * feats.js — Başarımlar ve kazandırdıkları unvanlar. Her başarım kayıttan okunur: koşulu bir sayı ile hedefidir, savaşın veya bir sayfanın
 * ona haber vermesi gerekmez. Görünmemesi gereken (İkinci Kitap, Sonsuz Çember, gizli) adını ve koşulunu söylemez: '???'.
 * ==========================================================================*/
import { COSTUMES } from './costumes.js';
import { CORE, MAX_LEVEL } from './forge.js';
import { ENDINGS, SHARDS, getVisibleProgressionCap } from './story.js';

/* kitap: 2 ikinci kitabın, 3 Sonsuz Çember'in sırrıdır; o aşama açılana kadar maskeli kalır */
export const GROUPS = Object.freeze({
  yol: Object.freeze({ ad: 'Hikâye ve Yolculuk', ico: 'yol' }), savas: Object.freeze({ ad: 'Savaş Ustalığı', ico: 'kilic' }), gelisim: Object.freeze({ ad: 'Gelişim ve Koleksiyon', ico: 'ors' }),
  cember: Object.freeze({ ad: 'Sonsuz Çember', ico: 'sonsuz', kitap: 3 }), gizli: Object.freeze({ ad: 'Gizli', ico: 'kilit' })
});
const most = o => Math.max(0, ...Object.values(o)), least = o => Math.min(...Object.values(o)), count = list => list.filter(Boolean).length;
const road = n => s => [s.enBolum, n], tally = (k, n) => s => [s.sicil[k], n], wave = (k, n) => s => [s.sonsuz[k], n];
export const memoriesOf = save => Object.values(SHARDS).filter(n => save.enBolum >= n).length, MEMORIES = Object.keys(SHARDS).length;
/* Bilek Karnesi eşiği: alışkanlık yüzdesi, yeterince oda görülmüşse */
const WRIST = 25, habit = (id, n) => ({ hikaye: { dna } }) => [dna.ornek < WRIST ? 0 : Math.round(dna[id] * 100), n];

/* grup • ad • ne: koşulun sözü • puan • olc(kayıt): [şimdi, hedef] • unvan: [kimlik, ad] • kitap: hangi kitabın sırrı • gizli: kazanılana kadar hiç söylenmez */
const feats = list => Object.freeze(Object.fromEntries(list.map(([id, grup, ad, ne, puan, olc, more]) => [id, Object.freeze({ grup, ad, ne, puan, olc, ...more })])));
export const FEATS = feats([
  ['ilkKapi', 'yol', 'İlk Kapı', 'Birinci perdeyi bitir', 5, road(10)],
  ['cukur', 'yol', 'Online Eşiği', '100. bölümü geç', 15, road(100), { unvan: ['cukurdan', 'Çukurdan Çıkan'] }],
  ['yariYol', 'yol', 'Çeyrek Bin', '250. bölümü geç', 20, road(250)],
  ['kapi500', 'yol', '500. Kapı', 'Büyük Kapı\'nın ardını gör ve Kırık Yemin\'le yürü', 40, road(500), { kitap: 2, unvan: ['kirikYeminli', 'Kırık Yeminli'] }],
  ['yuzlesme', 'yol', 'Yüzleşme', '750. bölümde karşısına çık', 45, road(750), { kitap: 2 }],
  ['taht', 'yol', 'Taht Odası', '1000. bölümü geç', 60, road(1000), { kitap: 2, unvan: ['tahtYargici', 'Taht\'ın Yargıcı'] }],
  ['anilar', 'yol', 'Hatırlayan', 'On Anı Kırığı\'nın tamamını topla', 40, s => [memoriesOf(s), MEMORIES], { kitap: 2 }],
  ['muhur', 'yol', 'Son Mühür', 'Yolun sonunda kararını ver', 50, s => [s.hikaye.finalSecimi ? 1 : 0, 1], { kitap: 2 }],

  ['lekesiz1', 'savas', 'Tek Damla Yok', 'Bir bölümü hiç darbe yemeden geç', 5, tally('lekesiz', 1)],
  ['lekesiz10', 'savas', 'Temiz Bilek', '10 bölümü hiç darbe yemeden geç', 15, tally('lekesiz', 10)],
  ['lekesiz50', 'savas', 'Dokunulmayan', '50 bölümü hiç darbe yemeden geç', 35, tally('lekesiz', 50)],
  ['devLekesiz', 'savas', 'Dev Uykuda', 'Bir büyük bossu tek çizik almadan yen', 40, tally('buyukLekesiz', 1), { unvan: ['ciziksiz', 'Tek Çiziksiz'] }],
  ['pasif5', 'savas', 'Beş Kıvılcım', 'Pasifini tek savaşta 5 kez işlet', 10, tally('pasif', 5)],
  ['tehlike25', 'savas', 'Ateşin Kenarında', '25 arena tehlikesinden hasarsız sıyrıl', 25, tally('siyrilma', 25), { unvan: ['kulYuruyen', 'Kül Yürüyen'] }],
  ['ayna1', 'savas', 'Kendini Yenen', 'Ayna Düellosu\'nu kazan', 10, tally('ayna', 1), { unvan: ['sircaKiran', 'Sırça Kıran'] }],
  ['ayna25', 'savas', 'Kırık Yansıma', '25 düello kazan', 30, tally('ayna', 25)],
  ['seri25', 'savas', 'Durdurulamayan', 'Üst üste 25 bölüm kazan', 20, tally('enSeri', 25)],
  ['dev10', 'savas', 'Dev Avcısı', '10 büyük boss kes', 30, tally('buyuk', 10)],

  ['demir10', 'gelisim', 'Kızgın Örs', 'Bir parçayı 10. seviyeye çıkar', 5, s => [most(s.demirci.seviye), 10]],
  ['demirTam', 'gelisim', 'Tam Takım', `Bütün parçaları ${CORE}. seviyeye çıkar`, 20, s => [least(s.demirci.seviye), CORE]],
  ['yuvalar', 'gelisim', 'Üç Yazı', 'Üç rün yuvasını da doldur', 10, s => [count(s.runler.yuva), 3]],
  ['gardirop', 'gelisim', 'Dolu Gardırop', 'Bütün kostümleri aç', 25, s => [count(Object.values(s.kostum.seviye)), Object.keys(COSTUMES).length]],
  ['gunler', 'gelisim', 'Verilmiş Söz', '30 günlük görev bitir', 20, s => [s.gunluk.toplam, 30]],
  ['yasakOcak', 'gelisim', 'Yasak Ocak', 'İlk kırılımını döv', 25, s => [most(s.kirilim.kademe), 1], { kitap: 2, unvan: ['korDemirci', 'Kor Demircisi'] }],
  ['ocakDip', 'gelisim', 'Ocağın Dibi', `Bir parçayı ${MAX_LEVEL}. seviyeye çıkar`, 45, s => [most(s.demirci.seviye), MAX_LEVEL], { kitap: 2 }],
  ['uyanis', 'gelisim', 'Uyanan Kumaş', 'Bir kostümü uyandır', 25, s => [most(s.kostum.uyanis), 1], { kitap: 2 }],
  ['asim', 'gelisim', 'Yazının Ötesi', 'Bir rünü aş', 25, s => [most(s.runler.asim), 1], { kitap: 2 }],
  ['yeminEvrimi', 'gelisim', 'Yeminin Kırığı', 'Bir ultiyi Kırık Yemin\'le evrimleştir', 30, s => [most(s.ulti.yemin), 1], { kitap: 2 }],

  ['tas1', 'cember', 'Çakılan Taş', 'İlk Mühür Taşı\'nı çak', 15, s => [s.sonsuz.tas ? 1 : 0, 1], { kitap: 3 }],
  ['dalga25', 'cember', 'Yirmi Beşinci Halka', '25. dalgaya ulaş', 25, wave('sonsuzEnYuksekDalga', 25), { kitap: 3 }],
  ['dalga50', 'cember', 'Ellinci Halka', '50. dalgaya ulaş', 45, wave('sonsuzEnYuksekDalga', 50), { kitap: 3, unvan: ['sonsuzluk', 'Sonsuzluk Yürüyeni'] }],
  ['dalga100', 'cember', 'Yüzüncü Halka', '100. dalgaya ulaş', 80, wave('sonsuzEnYuksekDalga', 100), { kitap: 3, unvan: ['hiclikKiran', 'Hiçlik Kıran'] }],
  ['tassiz30', 'cember', 'Dönüşü Olmayan', 'Mühür Taşı çakmadan 30. dalgaya ulaş', 60, wave('muhurTasiCakmadanEnYuksekDalga', 30), { kitap: 3 }],

  ['yalniz', 'gizli', 'Gölgesiz', 'Yemini kırıldıktan sonra ilk ultini tek başına kullandın', 20, s => [s.hikaye.yalnizUlti ? 1 : 0, 1], { kitap: 2, gizli: true }],
  ['bitirici500', 'gizli', 'Son Söz', '500 kombonun son vuruşunu indirdin', 20, tally('bitirici', 500), { gizli: true, unvan: ['sonSoz', 'Son Sözün Sahibi'] }],
  ['kacis200', 'gizli', 'Bir Nefes Payı', '200 kez kusursuz kaçındın', 25, tally('kacis', 200), { gizli: true }],
  ['bilekRuzgar', 'gizli', 'Rüzgârın Bileği', 'Bilek Karnen seni yerinde durmaz biri olarak okudu', 20, habit('atilSikligi', 70), { gizli: true, unvan: ['gumusRuzgar', 'Gümüş Rüzgâr'] }],
  ['bilekSogukkan', 'gizli', 'Nabız Değişmedi', 'Bilek Karnen tehlikede bile sakin kaldığını okudu', 25, habit('tehlikeRefleksi', 80), { gizli: true, unvan: ['sogukKan', 'Soğuk Kan'] }],
  ['bilekZincir', 'gizli', 'Yarım Bırakmayan', 'Bilek Karnen zincirlerini hep bitirdiğini okudu', 20, habit('komboDisiplini', 85), { gizli: true }],
  ['uzunGece', 'gizli', 'Uzun Gece', 'Kılıcın elinde on saat geçirdin', 25, tally('sure', 36000), { gizli: true }]
]);
export const FEAT_IDS = Object.freeze(Object.keys(FEATS));
export const MASK = '???';
/* Unvan rafının başarımdan gelen satırları: { kimlik: { ad, basarim } } */
export const FEAT_TITLES = Object.freeze(Object.fromEntries(FEAT_IDS.filter(id => FEATS[id].unvan).map(id => [FEATS[id].unvan[0], Object.freeze({ ad: FEATS[id].unvan[1], basarim: id })])));

/* ==================== GÖRÜNÜRLÜK ==================== */
const stageOf = save => { const { kademe, sonsuz } = getVisibleProgressionCap(save); return sonsuz ? 3 : Math.min(2, kademe); };
export const hasFeat = (save, id) => save.sicil.acik.includes(id);
/* Başarımın sırrı bu kayıtta açık mı: kazanılmış olsa bile aşaması gelmeden söylenmez */
export const featShown = (save, id) => { const { kitap = 1, gizli } = FEATS[id]; return stageOf(save) >= kitap && (!gizli || hasFeat(save, id)); };
export const groupShown = (save, g) => stageOf(save) >= (GROUPS[g].kitap || 1);
/* Ekranın okuduğu satır; maskeli olanda ad, koşul ve ilerleme hiç bulunmaz. */
export function featView(save, id) {
  const f = FEATS[id], done = hasFeat(save, id); if (!featShown(save, id)) return { id, ad: MASK, ne: f.gizli ? 'Savaşırken kendiliğinden açılır.' : 'Yolun ilerisinde açılır.', puan: 0, done: false, now: 0, of: 0, unvan: '', gizli: true };
  const [now, of] = f.olc(save), ending = id === 'muhur' && done && ENDINGS[save.hikaye.finalSecimi]; return { id, ad: ending ? `${f.ad}: ${ending.son}` : f.ad, ne: f.ne, puan: f.puan, done, now: Math.min(now, of), of, unvan: f.unvan?.[1] || '', gizli: false };
}
export const scoreOf = save => save.sicil.acik.reduce((sum, id) => sum + FEATS[id].puan, 0);

/* ==================== KAZANIM ==================== */
const reached = (save, id) => { const { kitap = 1, olc } = FEATS[id]; if (stageOf(save) < kitap) return false; const [now, of] = olc(save); return now >= of; };
/* Koşulu dolanları açar; bir kez kazanılan geri alınmaz. Dönen: şimdi açılanların kimlikleri */
export function earnFeats(save) { const fresh = FEAT_IDS.filter(id => !hasFeat(save, id) && reached(save, id)); if (fresh.length) save.sicil.acik = FEAT_IDS.filter(id => hasFeat(save, id) || fresh.includes(id)); return fresh; }
/* Admin'in aç-kapası. Koşulu dolmuş olan, kapatılsa da sıradaki kayıtta yeniden açılır. */
export function setFeat(save, id, on) { if (!Object.hasOwn(FEATS, id)) return false; save.sicil.acik = FEAT_IDS.filter(x => (x === id ? on : hasFeat(save, x))); return true; }
/* Onarım: tanınmayan ve bu kayıtta aşaması gelmemiş başarım düşer. Sicili yeni kurulan kayda hak ettikleri sessizce verilir. */
export function cleanFeats(save, raw) { const list = raw?.acik; if (Array.isArray(list)) save.sicil.acik = FEAT_IDS.filter(id => list.includes(id) && stageOf(save) >= (FEATS[id].kitap || 1)); else if (!raw) earnFeats(save); }
