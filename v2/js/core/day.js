/* ============================================================================
 * day.js — Günün sayısı. Sunucu yoktur: cihazın takvim günü kullanılır ve yalnızca ileri gider. Saati geri alan bugünü yeniden
 * yaşayamaz; saati ileri alıp düzelten de günlerce beklemez. Saate kendisi bakmaz, anı dışarıdan alır.
 * ==========================================================================*/
const DAY = 86400000;
export const LEAD = 2; // cihazın günü kayıttakinden en çok bu kadar gerideyse saat farkıdır, daha fazlası yanlış saatten kalmadır

export const SHORTEST = 18 * 3600000; // sayılan günün başından bu kadar gerçek zaman geçmeden yeni gün başlamaz: saat dilimi değiştirmek ödül yenilemez

/* ms: şimdiki an • offset: UTC'ye göre dakika farkı (tarayıcının verdiği işaretle) */
export const dayOf = (ms, offset = 0) => Math.max(0, Math.floor((ms - offset * 60000) / DAY));
/* Cihazın saatinden motorun okuduğu an: { gun, ms, bas } • bas: o günün gece yarısı */
export const clockOf = (ms, offset = 0) => { const gun = dayOf(ms, offset); return { gun, ms, bas: gun * DAY + offset * 60000 }; };
/* saved: kayıttaki { gun, an } • now: clockOf'un verdiği an; yalnızca gün sayısı verilirse o günün başıdır. an: sayılan günün gerçek başlangıcı
 * Dönen: { day, an, fresh } • fresh: yeni gün başladı mı. Kayıt çok ileride kalmışsa gün düzeltilir ama yenilenmez: ileri alıp geri dönmek hak kazandırmaz. */
export function turnDay({ gun, an = 0 }, now) {
  const at = typeof now === 'number' ? { gun: now, ms: now * DAY, bas: now * DAY } : now, stay = { day: gun, an, fresh: false }, past = at.ms - an;
  if (at.gun > gun) return past >= 0 && past < SHORTEST ? stay : { day: at.gun, an: at.bas, fresh: true };
  return gun - at.gun > LEAD ? { day: at.gun, an: at.bas, fresh: false } : stay;
}
