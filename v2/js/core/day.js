/* ============================================================================
 * day.js — Günün sayısı. Sunucu yoktur: cihazın takvim günü kullanılır ve yalnızca ileri gider. Saati geri alan bugünü yeniden
 * yaşayamaz; saati ileri alıp düzelten de günlerce beklemez. Saate kendisi bakmaz, sayıyı dışarıdan alır.
 * ==========================================================================*/
const DAY = 86400000;
export const LEAD = 2; // cihazın günü kayıttakinden en çok bu kadar gerideyse saat farkıdır, daha fazlası yanlış saatten kalmadır

/* ms: şimdiki an • offset: UTC'ye göre dakika farkı (tarayıcının verdiği işaretle) */
export const dayOf = (ms, offset = 0) => Math.max(0, Math.floor((ms - offset * 60000) / DAY));
/* saved: kayıttaki gün • today: cihazın günü. Dönen: { day, fresh } • fresh: yeni gün başladı mı
 * Kayıt çok ileride kalmışsa gün düzeltilir ama yenilenmez: ileri alıp geri dönmek hak kazandırmaz. */
export function turnDay(saved, today) {
  if (today > saved) return { day: today, fresh: true };
  return { day: saved - today > LEAD ? today : saved, fresh: false };
}
