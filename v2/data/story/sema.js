/* ============================================================================
 * sema.js — Hikâye metinlerinin biçimi. Bu klasör yalnızca Türkçe metindir: kural, sayı ve kod taşımaz, hiçbir dosyayı import etmez.
 * Kimlikler js/core/story.js'tedir. Metni js/ kökündeki dosyalar import() ile alır; çekirdek ve kabuk bu klasörü tanımaz.
 * Biçimi ve kimlikleri tests/v2.hikaye.test.mjs denetler. Her havuzda belgeden alınmış örnek satırlar durur; gerisi kendi diliminde yazılır.
 *
 * Ortak kurallar
 *   {sen}, {sevgili}   oyuncunun ve Sevgili'nin adı. Ad oyuncunun yazdığı metindir: ekrana yalnızca textContent ile basılır.
 *   kim                'sen' | 'sevgili' | 'anlatici'
 *   icin               'alaz' | 'sera': yalnızca o kahramanı seçene görünür; ortak satırda yazılmaz.
 *   Satır en çok LINE karakterdir. Emoji yoktur. Cinsiyet belli eden söz ancak icin yazılıysa kullanılır.
 * ==========================================================================*/
export const LINE = 160;
export const SPEAKERS = ['sen', 'sevgili', 'anlatici'];
/* Sığınakta konuşmanın açıldığı an. */
export const MOMENTS = ['kostum', 'demirci', 'yenilgi', 'donus', 'ocak', 'ayna', 'ani'];

/* Alanın türü: 'kimlik' havuzda tek olan ad • 'sayi' • 'metin' • 'konusma' [[kim, metin], …] • 'metinler' [metin, …] • '?' ile biten alan yazılmayabilir */
export const POOLS = {
  lobi: { id: 'kimlik', evre: 'sayi', an: 'metin', icin: 'metin?', satir: 'konusma' },   // evre: story.js → phaseOf
  caglar: { cag: 'kimlik', satir: 'metinler' },                                           // cag: EPOCHS → no; en çok iki cümle
  anilar: { ani: 'kimlik', icin: 'metin?', satir: 'metinler' },                           // ani: MEMORIES; en çok iki satır
  sahneler: { id: 'kimlik', sahne: 'metin', icin: 'metin?', satir: 'konusma' },           // sahne: SCENES
  ipuclari: { id: 'kimlik', ad: 'metin', alan: 'metin', olcu: 'metin', esik: 'sayi', ipucu: 'metin', satir: 'metinler' }
};
