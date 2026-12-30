/* ============================================================================
 * config.js — v2 kabuğunun sabitleri: sürüm, depolama adları ve salt okunur rol denetiminin adresi.
 * Hiçbir modülü import etmez.
 * ==========================================================================*/
export const V2_VERSION = '2.3.0-alpha';
export const V2_PHASE = 'Motor: dövüş, 100 bölümlük yol, ilk boss, altın, Demirci ve Ustalık';

/* Bu kökende başka oyunların da verisi var: v2'nin yazdığı ve sildiği her ad bu öneklerle başlar. */
export const LOCAL_PREFIX = 'kua2_';
export const CACHE_PREFIX = 'kua2-cache-'; // sw.js aynı öneki kullanır (birim testi denetler)
export const SAVE_KEY = 'kua2_save';
export const SETTINGS_KEY = 'kua2_ayar';
export const DB_NAME = 'kua2_db';

/* Herkese açık (publishable) anahtar; veriyi sunucudaki RLS korur. v2 buradan yalnızca kendi rolünü okur. */
export const SUPABASE_URL = 'https://skuiralxzxmxgbvtopti.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_eefmhzf6t08wnyPWXZMY1g_MHsXdlhY';
