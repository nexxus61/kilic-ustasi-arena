/* ============================================================================
 * config.js — Oyunun sürümü ve Supabase bağlantı bilgileri.
 * Hiçbir modülü import etmez.
 * ==========================================================================*/

/* Oyuncunun gördüğü sürüm; arayüz yalnızca buradan okur. sw.js'teki VERSION ise önbellek sürümüdür. */
export const APP_VERSION = '1.3.0';

/* İkisi de herkese açık olacak şekilde tasarlanmıştır; veriyi koruyan, sunucudaki RLS politikalarıdır.
 * `service_role` / `sb_secret_…` anahtarı buraya ASLA yazılmaz.
 * Değerler boş bırakılırsa oyun tamamen yerel kayıtla çalışır. */
export const SUPABASE_URL = 'https://skuiralxzxmxgbvtopti.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_eefmhzf6t08wnyPWXZMY1g_MHsXdlhY';
