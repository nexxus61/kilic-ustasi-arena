/* ============================================================================
 * goods.js — Mağaza'nın dört rafı, profil çerçeveleri ve Online kapısının kilidi. Satış ve sunucu yoktur: hepsi yalnızca görünür, hiçbiri kayda yazmaz.
 * Raftaki hiçbir şey güç, hasar, can, altın veya seviye vermez; yeni ürün de vermeyecek (tests/v2.magaza.test.mjs).
 * ==========================================================================*/
export const STORE_OPEN = false; // ödeme kurulmadan true yapılmaz
export const SOON = 'Yakında', CLOSED = 'Şu An Etkin Değil';

/* dene: Canlı Önizle'nin sığınağa ve profile giydirdiği. iz, parilti: styles.js • giysi: garb.js • kilic: blades.js • tema: THEMES • cerceve: FRAMES • vurus: son vuruşun ışığı • unvan: yazı • yuva: dizilim örneği */
const item = (id, ico, ad, alt, ne, dene = null, more = {}) => Object.freeze({ id, ico, ad, alt, ne, dene: dene && Object.freeze(dene), icinde: Object.freeze([]), ...more });
export const TITLE_47 = 'Kırk Yedinci Tanık';
export const SHOP = Object.freeze([
  Object.freeze({ id: 'konfor', ad: 'Paketler ve Konfor', ne: 'Bir kez alınır, hep senin kalır. Savaşta hiçbir üstünlük vermez.', liste: Object.freeze([
    item('reklamsiz', 'reklamsiz', 'Reklamları Kaldır', 'Kalıcı', 'İsteğe bağlı ödüllü düğmelerin karşılığını reklam beklemeden verir. Günlük haklar herkesle aynı kalır.'),
    item('kurucu47', 'kurucu', '47. Döngü Kurucu Paketi', 'En Popüler', 'Reklamları Kaldır ile birlikte bu döngüye tanıklık edenlerin görünüşü.', { iz: 'tutulma', cerceve: 'tutulma', tema: 'kanliay', unvan: TITLE_47 }, { one: true, icinde: Object.freeze(['Reklamları Kaldır', 'Altın Tutulma Çerçevesi', `“${TITLE_47}” unvanı`, 'Ay Tutulması İzi', 'Kanlı Ay Ocağı']) }),
    item('dizilim', 'vitrin', 'Usta Dizilim Yuvaları', 'Kolaylık', 'Kostüm, rün, tılsım ve ulti seçimlerini üç yuvaya saklar, tek dokunuşla değiştirir. Yeni bir özellik eklemez.', { yuva: 3 })
  ]) }),
  Object.freeze({ id: 'izler', ad: 'İzler ve Vuruşlar', ne: 'Savuruşunun ardında kalan ışık. Menzili ve süresi değişmez.', liste: Object.freeze([
    item('iz-tutulma', 'agiz', 'Ay Tutulması İzi', 'Kılıç izi', 'Kenarı gümüş, içi gece: kılıcın ardında ince bir hilal kalır.', { iz: 'tutulma' }),
    item('iz-koryagmuru', 'agiz', 'Kor Yağmuru İzi', 'Kılıç izi', 'Her savuruş, sönmeye niyeti olmayan közler bırakır.', { iz: 'koryagmuru', parilti: 'kor' }),
    item('iz-kanliay', 'agiz', 'Kanlı Ay Kesimi', 'Kılıç izi', 'Koyu şarap renginde, ağır ve geniş bir yay.', { iz: 'kanliay' }),
    item('iz-kintsugi', 'agiz', 'Altın Kintsugi Parıltısı', 'İz ve kıvılcım', 'Kırılan havayı altın damarlarla yeniden diker.', { iz: 'kintsugi', parilti: 'kintsugi' }),
    item('iz-hiclik', 'agiz', 'Hiçlik Alevi', 'İz ve kıvılcım', 'Işık vermeyen bir alev; yalnızca kenarından belli olur.', { iz: 'hiclik', parilti: 'hiclik' })
  ]) }),
  Object.freeze({ id: 'zirhlar', ad: 'Zırh ve Silah', ne: 'Üstündeki kostümün hamlesi aynen kalır, yalnızca görünüşü değişir.', liste: Object.freeze([
    item('set-kul', 'kostum', 'Kül Göçebesi Seti', 'Görünüş', 'Rüzgârın yıprattığı örtüler, külle ağarmış kenarlar.', { giysi: 'kulGocebesi' }),
    item('set-muhafiz', 'kostum', 'Karanlık Saray Muhafızı Seti', 'Görünüş', 'Işıksız bir sarayın kapısında nöbet tutanların kara çeliği.', { giysi: 'sarayMuhafizi' }),
    item('set-ay', 'kostum', 'Ay Işığı Düellocusu Seti', 'Görünüş', 'Gece mavisi ipek, gümüş işleme, sessiz adımlar.', { giysi: 'ayDuellocusu' }),
    item('kilic-obsidyen', 'kilic', 'Obsidyen Mühür Kılıcı', 'Silah görünümü', 'Cam karası namlunun içinde mor bir mühür nefes alır.', { kilic: 'muhurlu' })
  ]) }),
  Object.freeze({ id: 'siginak', ad: 'Sığınak ve Profil', ne: 'Döndüğün yerin havası, profilinin kenarı ve son vuruşunun ışığı.', liste: Object.freeze([
    item('tema-yagmur', 'siginak', 'Yağmurlu Gece Sığınağı', 'Sığınak teması', 'Damda yağmur, içeride kısık bir ocak.', { tema: 'yagmur' }),
    item('tema-kanliay', 'siginak', 'Kanlı Ay Ocağı', 'Sığınak teması', 'Pencereden giren ışık koyu bir şarap gibi yayılır.', { tema: 'kanliay' }),
    item('tema-safak', 'siginak', 'Altın Şafak Harabeleri', 'Sığınak teması', 'Yıkık duvarların arasından sabahın ilk altını süzülür.', { tema: 'safak' }),
    item('cerceve-kor', 'vitrin', 'Kor Alevi Çerçevesi', 'Hareketli çerçeve', 'Profilinin kenarında ağır ağır yürüyen bir köz.', { cerceve: 'kor' }),
    item('cerceve-buz', 'vitrin', 'Buz Kristali Çerçevesi', 'Hareketli çerçeve', 'Köşelerden içeri uzanan buz iğneleri.', { cerceve: 'buz' }),
    item('cerceve-kintsugi', 'vitrin', 'Kintsugi Altını Çerçevesi', 'Hareketli çerçeve', 'Çatlaklarından altın sızan koyu bir kenar.', { cerceve: 'kintsugi' }),
    item('son-vurus', 'usta', 'Son Vuruş Efekt Paketi', 'Zafer görünüşü', 'Son rakip düşerken arenaya yayılan ışık: Altın Halka, Kırağı Patlaması ve Kül Çiçeği.', { vurus: true })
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
  sade: Object.freeze({ ad: 'Demir Çerçeve' }), tutulma: Object.freeze({ ad: 'Altın Tutulma', kurucu: true }), kor: Object.freeze({ ad: 'Kor Alevi', magaza: true }), buz: Object.freeze({ ad: 'Buz Kristali', magaza: true }), kintsugi: Object.freeze({ ad: 'Kintsugi Altını', magaza: true })
});
export const isFrame = id => typeof id === 'string' && Object.hasOwn(FRAMES, id);
export const frameOwned = (save, id) => isFrame(id) && !FRAMES[id].magaza && (!FRAMES[id].kurucu || save.kurucu);
export const frameOf = save => (frameOwned(save, save.sicil.cerceve) ? save.sicil.cerceve : 'sade');
export function setFrame(save, id) { if (!frameOwned(save, id)) return false; save.sicil.cerceve = id; return true; }

/* Online, 100. bölüm geçilince görünür biçimde açılır; arkasında henüz bir şey yoktur. */
export const ONLINE_AT = 100;
export const onlineOpen = save => save.enBolum >= ONLINE_AT;
