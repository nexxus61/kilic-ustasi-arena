/* ============================================================================
 * goods.js — Mağaza'nın rafı ve Online kapısının kilidi. Satış ve sunucu yoktur: ikisi de yalnızca görünür, hiçbiri kayda yazmaz.
 * Raftaki hiçbir şey güç, hasar, can veya altın vermez; yeni ürün de vermeyecek (tests/v2.magaza.test.mjs).
 * ==========================================================================*/
export const STORE_OPEN = false; // ödeme kurulmadan true yapılmaz
export const SOON = 'Yakında', CLOSED = 'Şu An Etkin Değil';

/* ne: kartın tek cümlesi • icinde: [ad, rengi] örnekler */
export const GOODS = Object.freeze([
  { id: 'reklamsiz', ico: 'reklamsiz', ad: 'Reklamları Kaldır', alt: 'Kalıcı', ne: 'Oyun içi tüm reklamları kalıcı olarak kapatır.', icinde: [] },
  { id: 'destekci', ico: 'kurucu', ad: 'Kurucu / Destekçi Mührü', alt: 'Reklamsız ve kozmetik', ne: 'Reklamları kapatır; profiline ve sığınağına altın çerçeve ile destekçi rozeti ekler.', icinde: [['Altın Çerçeve', '#f2c14e'], ['Destekçi Rozeti', '#ffe3a1']] },
  { id: 'izler', ico: 'agiz', ad: 'Kılıç İzi Kozmetik Paketi', alt: 'Yalnızca görünüş', ne: 'Savuruşuna yeni izler verir. Oynanışa etki etmez.', icinde: [['Ay Tutulması', '#aebcff'], ['Kor Yağmuru', '#ff8a3c']] },
  { id: 'atmosfer', ico: 'siginak', ad: 'Sığınak Atmosfer Temaları', alt: 'Yalnızca görünüş', ne: 'Sığınağın ışığını ve havada uçuşan parçacıklarını değiştirir.', icinde: [['Kar Gecesi', '#a9d6e6'], ['Kül Fırtınası', '#c98d7a']] }
]);

/* Online, 100. bölüm geçilince görünür biçimde açılır; arkasında henüz bir şey yoktur. */
export const ONLINE_AT = 100;
export const onlineOpen = save => save.enBolum >= ONLINE_AT;
