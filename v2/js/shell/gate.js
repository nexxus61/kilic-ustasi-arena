/* ============================================================================
 * gate.js — Salt okunur admin kapısı. v1'in açtığı oturumu localStorage'dan yalnızca OKUR ve iki GET isteğiyle rolü sorar.
 * Oturum kütüphanesi yüklenmez, anahtar yenilenmez, hiçbir şey yazılmaz: yenileme anahtarı tek kullanımlıktır, burada
 * harcansaydı v1'in oturumu düşerdi. Süresi dolmuşsa çözüm v1'i açmaktır; o kendi oturumunu yeniler.
 * Bu kapı arayüzdür, güvenlik sınırı değildir: kod herkese açıktır. v2'nin sunucuda yazabildiği bir şey yoktur.
 * ==========================================================================*/
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';
import { within } from './wait.js';
import { txt } from '../core/i18n.js';

export const SESSION_KEY = 'kilic_ustasi_auth_v1'; // v1'in oturumu; v2'de v1'e ait tek ad budur
const EXPIRY_MARGIN_MS = 15000;                    // istek yoldayken süresi dolmasın
const TIMEOUT_MS = 10000;

/* null veya { token, userId, guest, expiresAt } */
export function readSession(storage) {
  try {
    const s = JSON.parse(storage.getItem(SESSION_KEY));
    if (!s || typeof s.access_token !== 'string' || !s.access_token || typeof s.user?.id !== 'string') return null;
    return { token: s.access_token, userId: s.user.id, guest: s.user.is_anonymous === true, expiresAt: (Number(s.expires_at) || 0) * 1000 };
  } catch { return null; }
}

/* 'admin' | 'oturum_yok' | 'sure_doldu' | 'misafir' | 'yetkisiz' | 'cevrimdisi' | 'ulasilamadi' */
export async function checkAdmin({ storage, fetch, now = Date.now, online = () => true, timeout = TIMEOUT_MS }) {
  const session = readSession(storage);
  if (!session) return { sonuc: 'oturum_yok' };
  if (session.guest) return { sonuc: 'misafir' };
  if (session.expiresAt - now() < EXPIRY_MARGIN_MS) return { sonuc: 'sure_doldu' };
  if (!online()) return { sonuc: 'cevrimdisi' };

  /* Süre yalnızca iptal sinyaline bırakılmaz: iptale yanıt vermeyen istek de kapıyı bekletmesin. */
  const get = async path => {
    const stop = new AbortController();
    const reply = (async () => {
      const res = await fetch(SUPABASE_URL + path, {
        method: 'GET', cache: 'no-store', credentials: 'omit', signal: stop.signal,
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${session.token}`, Accept: 'application/json' }
      });
      return { status: res.status, body: res.ok ? await res.json() : null };
    })();
    const result = await within(reply, timeout, null);
    if (!result) { stop.abort(); reply.catch(() => {}); throw new Error(txt('gate.checkAdmin.get')); }
    return result;
  };
  try {
    /* Depodaki kimlik elle değiştirilebilir: kimin oturumu olduğunu sunucu söyler. */
    const who = await get('/auth/v1/user');
    if (who.status === 401 || who.status === 403) return { sonuc: 'sure_doldu' };
    if (!who.body) return { sonuc: 'ulasilamadi' };
    if (who.body.id !== session.userId || who.body.is_anonymous === true) return { sonuc: 'yetkisiz' };
    const profile = await get(`/rest/v1/profiles?select=role&id=eq.${encodeURIComponent(who.body.id)}`);
    if (profile.status === 401) return { sonuc: 'sure_doldu' };
    if (!Array.isArray(profile.body)) return { sonuc: 'ulasilamadi' };
    return profile.body[0]?.role === 'admin' ? { sonuc: 'admin', userId: who.body.id } : { sonuc: 'yetkisiz' };
  } catch { return { sonuc: online() ? 'ulasilamadi' : 'cevrimdisi' }; }
}

/* v1'de çıkış yapıldı veya hesap değişti mi? Yalnızca yerel okuma: sekmeye her dönüşte bakılabilir. */
export function sameUser(storage, userId) { return readSession(storage)?.userId === userId; }
