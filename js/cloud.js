/* ============================================================================
 * cloud.js — Supabase hesabı ve offline-first bulut kayıt. DOM'a dokunmaz ve
 * arayüzü import etmez; değişiklikleri bindCloud() ile verilen kancalara bildirir.
 *
 * Temel kural: oyun her zaman yerel kayıttan çalışır, buradaki hiçbir hata oyunu
 * durdurmaz. Buluttaki kopya, bu cihazın en son eşitlediği kopya değilse ve ilerleme
 * farklıysa üzerine yazılmaz; seçim oyuncuya bırakılır (conflict).
 * ==========================================================================*/
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';
import {
  SCHEMA_VERSION, save, normalizeSave, progressOf, hasProgress, adoptSave, isSandbox, setServerDay, clearServerDay
} from './state.js';

const SUPABASE_JS = './vendor/supabase-js-2.121.0.js'; // depodaki tam sürüm: çalışma anında dış siteden kod alınmaz
const META_KEY = 'kilic_ustasi_cloud_v1';  // bu cihazın son eşitlemesi; oyun kaydının parçası değildir
const AUTH_KEY = 'kilic_ustasi_auth_v1';   // Supabase oturumu (kütüphane yazar)
const OAUTH_KEY = 'kilic_ustasi_oauth';    // Google'a gidip dönerken hangi işlemin yapıldığı
const SAVES = 'player_saves';
const DEBOUNCE_MS = 1500;
const REQUEST_TIMEOUT_MS = 15000;
const RETRY_MIN_MS = 30000, RETRY_MAX_MS = 300000;
const ROLE_FRESH_MS = 30000;
const SERVER_DAY_TTL_MS = 300000;
const SERVER_DAY_DB = 2;                   // get_server_day() bu veritabanı sürümünden beri var (supabase/002_hardening.sql)
const SIGN_OUT_WAIT_MS = 5000;
const MAX_STAMP = Date.UTC(9999, 11, 31);  // bozuk bir kayıttaki uçuk damga tarih hatasına yol açmasın
const DEVICE_KEYS = ['gfx', 'shakeOn', 'hapticOn', 'musicOn', 'sfxOn']; // cihazın ayarları: buluttan gelen kayıt bunları değiştirmez
const DISPLAY_NAME_MIN = 2, DISPLAY_NAME_MAX = 20;
const FORBIDDEN_NAME_RE = /[\u0000-\u001F\u007F-\u009F\u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180E\u2000-\u200F\u2028-\u202F\u205F-\u206F\u2800\u3000\u3164\uFEFF\uFFA0\uFFF9-\uFFFB\u{E0000}-\u{E0FFF}]/u; // 002_hardening.sql → c_forbidden ile aynı
const ISO_DAY_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const OUTDATED_TEXT = 'Yeni sürüm mevcut, oyunu güncelle.';

const configured = /^https:\/\/.+/.test(SUPABASE_URL) && !!SUPABASE_PUBLISHABLE_KEY;
const redirectTo = window.location.origin + window.location.pathname;
/* Modül yüklenirken saklanır: sonradan değiştirilen window.fetch sahte bir rol yanıtı veremesin. */
const nativeFetch = window.fetch.bind(window);

/* ==================== DURUM ==================== */
let client = null;
let user = null;        // Supabase kullanıcısı (misafir dahil)
let role = null;        // yalnızca sunucudan gelen profil satırıyla dolar; hiçbir yere kaydedilmez
let roleAt = 0;         // rolün sunucudan en son okunduğu an
let displayName = '';
let conflict = null;    // { remote, stamp }: oyuncunun seçimini bekleyen bulut kopyası
let outdated = false;   // buluttaki kaydı oyunun daha yeni bir sürümü yazdı: güncellenene kadar buluta yazılmaz
let saveError = null;   // boyut (>64 KB) veya sunucu doğrulama hatası metni
let dbVersion = 0;      // profildeki db_version; 002_hardening.sql canlıda değilse 0
let serverDayAt = -Infinity; // sunucu gününün en son istendiği an
let connecting = false, working = 0, unreachable = false, leaving = false;
let syncedAt = null;    // buluttakiyle aynı olduğu bilinen yerel kaydın damgası
let pushTimer = null;
let notice = null;      // Google dönüşünün sonucu: { kind, text }

const hooks = { onChange() {}, onAdopted() {}, onOutdated() {}, onSaveError() {}, onServerDay() {} };
export function bindCloud(handlers) { Object.assign(hooks, handlers); }
function emit() { hooks.onChange(); }

const isGuest = () => !user || user.is_anonymous === true;
const online = () => navigator.onLine !== false;

/* Admin yetkisinin TEK kaynağı. */
export function isAdmin() { return user !== null && !isGuest() && role === 'admin'; }

/* 'conflict' | 'outdated' | 'error' | 'syncing' | 'offline' | 'guest' | 'synced' */
function status() {
  if (!configured) return 'guest';
  if (conflict) return 'conflict';
  if (outdated) return 'outdated';
  if (!online() || (unreachable && !working)) return 'offline';
  if (saveError) return 'error';
  if (working || connecting || pushTimer !== null) return 'syncing';
  return isGuest() ? 'guest' : 'synced';
}
export function cloudInfo() {
  const meta = readMeta();
  return {
    configured, status: status(), ready: client !== null, signedIn: user !== null, guest: isGuest(),
    email: user?.email || '', google: !!user?.identities?.some(i => i.provider === 'google'),
    name: displayName, lastSync: user && meta.userId === user.id ? meta.at || 0 : 0,
    conflict, saveError
  };
}
export function takeNotice() { const n = notice; notice = null; return n; }

/* ==================== CİHAZDAKİ EŞİTLEME BİLGİSİ ==================== */
/* { userId, stamp, progress, at }: son eşitlenen kopya • noGuest: kendiliğinden misafir hesabı açma */
function readMeta() {
  try { return JSON.parse(localStorage.getItem(META_KEY)) || {}; } catch { return {}; }
}
function writeMeta(meta) {
  try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch { /* yerel depolama kapalı */ }
}
function rememberSync(stamp, progress) {
  writeMeta({ ...readMeta(), userId: user.id, stamp, progress, at: Date.now() });
}
/* Çıkıştan sonra yerel kayıt bağımsız ilerler (sıfırlanabilir, başkası oynayabilir):
 * yeniden girişte "son eşitlediğimiz kopyanın devamı" sayılmasın. */
function forgetSync() {
  const { noGuest } = readMeta();
  writeMeta(noGuest ? { noGuest } : {});
}

/* ==================== HATALAR ==================== */
const ERROR_TEXT = {
  invalid_credentials: 'E-posta veya şifre hatalı.',
  weak_password: 'Şifre en az 6 karakter olmalı ve kolay tahmin edilmemeli.',
  email_address_invalid: 'Bu e-posta adresi geçerli değil.',
  validation_failed: 'E-posta adresini kontrol et.',
  email_not_confirmed: 'Önce e-postana gelen doğrulama bağlantısına tıkla.',
  over_request_rate_limit: 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.',
  over_email_send_rate_limit: 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.',
  signup_disabled: 'Yeni kayıt şu an kapalı.',
  manual_linking_disabled: 'Google bağlama şu an kapalı. E-posta ile bağlayabilirsin.',
  user_banned: 'Bu hesap kısıtlanmış.'
};
const TAKEN = new Set(['email_exists', 'user_already_exists', 'identity_already_exists']);

function isNetworkError(err) {
  return !online() || err?.name === 'AuthRetryableFetchError' || err?.name === 'TypeError'
    || err?.status === 0 || /failed to fetch|load failed|networkerror|timeouterror|aborterror/i.test(err?.message || '');
}
function errorText(err) {
  if (isNetworkError(err)) return 'Sunucuya ulaşılamadı. İnternetini kontrol edip tekrar dene.';
  return ERROR_TEXT[err?.code] || 'İşlem tamamlanamadı. Biraz sonra tekrar dene.';
}
/* Sunucudan dönen görünen ad kısıt/benzersizlik hatalarını anlaşılır Türkçe mesaja çevirir. */
export function displayNameErrorText(err) {
  if (isNetworkError(err)) return 'Sunucuya ulaşılamadı. İnternetini kontrol edip tekrar dene.';
  const code = err?.code, msg = err?.message || ''; // `details` oyuncunun yazdığı adı da taşır, eşleştirmeye girmez
  if (code === '23505' || /profiles_display_name_lower_uniq|duplicate key/i.test(msg)) {
    return 'Bu görünen ad zaten kullanılıyor. Başka bir ad seç.';
  }
  if (code === '42501') return 'Bu alanı güncelleme yetkin yok.';
  if (code === '23514' || code === '22023' || code === 'P0001' || /profiles_display_name_safe|display_name_/i.test(msg)) {
    if (/display_name_length|2-20|2–20|between 2 and 20|char_length|uzun/i.test(msg)) {
      return 'Görünen ad 2-20 karakter olmalı.';
    }
    if (/display_name_invalid_chars|bidi|görünmez|kontrol|satır|yasak/i.test(msg)) {
      return 'Görünen ad satır sonu, kontrol veya görünmez karakter içeremez.';
    }
    return 'Görünen ad 2-20 karakter olmalı ve geçersiz karakter içermemeli.';
  }
  return errorText(err);
}
/* Bulut kaydı yazarken boyut (>64 KB) veya doğrulama hatası gelirse kullanıcıya gösterilecek uyarı metni; ağ hatalarında null. */
export function saveErrorText(err) {
  if (!err || isNetworkError(err)) return null;
  const code = err?.code, msg = err?.message || '';
  if (err?.status === 413 || /player_saves_size_check|too large/i.test(msg)) {
    return 'Bulut kaydı 64 KB boyut sınırını aştı. Kaydın bu cihazda güvende; Ayarlar’dan kayıt kodu yedeği al.';
  }
  if (code === '42501') {
    return 'Bulut kaydına yazma izni reddedildi. Oturumunu yenileyip tekrar dene.';
  }
  if (code === '23514' || code === '22023' || code === '22P02' || code === 'P0001') {
    return 'Bulut kaydı sunucu doğrulamasından geçemedi. Kaydın bu cihazda güvende; gerekirse oyunu güncelle.';
  }
  return null;
}
/* Arayüze dönen sonuç: { ok, text, taken } */
const done = (text = '') => ({ ok: true, text });
const fail = err => ({ ok: false, taken: TAKEN.has(err?.code), text: errorText(err) });
const NOT_READY = { ok: false, text: 'Sunucuya bağlı değilsin. İnternet gelince tekrar dene.' };

/* ==================== SUNUCU GÜNÜ RPC ==================== */
/* 002_hardening.sql canlıda değilse RPC hiç çağrılmaz: tarayıcı, yakalanan bir 404'ü bile konsola hata yazar. Sütun var
 * ama fonksiyon yoksa (`unsupported`) bir daha denenmez. Sunucu günü yokken yerel ileri-tarih koruması sürer. */
export async function fetchServerDay(rpcCall) {
  try {
    const { data, error, status } = await rpcCall('get_server_day');
    if (error) return { ok: false, day: null, unsupported: error.code === 'PGRST202' || error.code === '42883' || status === 404 };
    if (typeof data === 'string' && ISO_DAY_RE.test(data)) return { ok: true, day: data, unsupported: false };
    return { ok: false, day: null, unsupported: false };
  } catch {
    return { ok: false, day: null, unsupported: false };
  }
}
export async function syncServerDay(rpcCall) {
  const res = await fetchServerDay(rpcCall);
  /* Eskimiş gün saklanmaz: gece yarısını kaçıran bir kopya ödülü kapalı tutardı. */
  if (!res.ok) clearServerDay(); else if (setServerDay(res.day)) hooks.onServerDay();
  return res;
}
/* Lobiye dönünce, Günlük ekranında ve sayfaya geri gelince çağrılır; savaş içinden çağrılmaz. */
export async function refreshServerDay(force = false) {
  if (!client || !user || !online() || dbVersion < SERVER_DAY_DB) return;
  if (!force && performance.now() - serverDayAt < SERVER_DAY_TTL_MS) return;
  serverDayAt = performance.now(); // yanıt beklenirken gelen ikinci çağrı istek açmasın
  const res = await syncServerDay(name => client.rpc(name));
  if (res.unsupported) dbVersion = 0;
}

/* ==================== BAĞLANTI ==================== */
function cloudFetch(input, init = {}) {
  const options = { ...init };
  if (leaving) options.keepalive = true; // sayfa kapanırken de tamamlansın
  if (!options.signal && AbortSignal.timeout) options.signal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  return nativeFetch(input, options);
}

let loadAttempt = 0, lastLoadAt = -Infinity;
/* Bazı tarayıcılar başarısız import'u hatırlar: sonraki denemeler başka adres kullanır. */
function loadLibrary() {
  const url = loadAttempt === 0 ? SUPABASE_JS : `${SUPABASE_JS}?retry=${loadAttempt}`;
  loadAttempt++;
  return import(url);
}

async function connect(force = false) {
  if (!configured || client || connecting || !online()) return;
  if (!force && performance.now() - lastLoadAt < RETRY_MIN_MS) return;
  lastLoadAt = performance.now();
  connecting = true; emit();
  try {
    const { createClient } = await loadLibrary();
    const created = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { storageKey: AUTH_KEY, flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      global: { fetch: cloudFetch }
    });
    const { error } = await created.auth.initialize();
    const { data } = await created.auth.getSession();
    client = created;
    unreachable = false;
    finishRedirect(error, data.session);
    applySession(data.session);
    created.auth.onAuthStateChange((event, session) => {
      if (event !== 'INITIAL_SESSION') applySession(session);
    });
    if (!data.session) {
      forgetSync(); // oturum uygulama kapalıyken düştü
      await openGuestSession();
    }
  } catch (err) {
    unreachable = true;
    console.info('Bulut kayda bağlanılamadı, yerel kayıtla devam ediliyor:', err?.message || err);
  } finally {
    connecting = false; emit();
  }
}

/* Misafir hesabı yalnızca bu cihazda daha önce kalıcı hesap kullanılmadıysa ve hesap silinmediyse açılır. */
async function openGuestSession() {
  if (user || readMeta().noGuest) return;
  try {
    const { data, error } = await client.auth.signInAnonymously();
    if (error) throw error;
    applySession(data.session);
  } catch (err) {
    unreachable = isNetworkError(err);
    if (!unreachable) console.info('Misafir hesabı açılamadı:', err?.message || err);
  }
}

/* Oturumdaki her değişiklik buradan geçer. Kullanıcı değişince (çıkış dahil) yetki anında düşer. */
function applySession(session) {
  const next = session?.user ?? null;
  const switched = next?.id !== user?.id, upgraded = !switched && user?.is_anonymous && !next?.is_anonymous;
  const hadUser = user !== null;
  user = next;
  if (user && !user.is_anonymous) writeMeta({ ...readMeta(), noGuest: true });
  if (switched) {
    role = null; displayName = ''; conflict = null; outdated = false; saveError = null; syncedAt = null;
    dbVersion = 0; serverDayAt = -Infinity; clearServerDay();
    cancelPush();
    if (hadUser) forgetSync();
    if (user) queue(async () => { await loadProfile(); refreshServerDay(); await reconcile(); });
  } else if (upgraded) {
    role = null;
    queue(async () => { await loadProfile(); await push(); });
  }
  emit();
}

async function loadProfile() {
  const id = user?.id;
  if (!id) return;
  const { data, error } = await client.from('profiles').select('*').eq('id', id).maybeSingle(); // `*`: db_version eski şemada yoktur, adıyla istemek hata verirdi
  if (user?.id !== id) return; // bu sırada çıkış yapıldı
  if (error) throw error;      // doğrulanamayan rol null kalır
  let verified = data?.role ?? null;
  if (verified === 'admin') {
    /* Oturum cihazda saklanır ve elle değiştirilebilir: kimin oturumu olduğunu sunucu da onaylamalı. */
    const { data: owner, error: denied } = await client.auth.getUser();
    if (user?.id !== id) return;
    if (denied && isNetworkError(denied)) throw denied;
    if (owner?.user?.id !== id) verified = null;
  }
  role = verified; roleAt = performance.now();
  displayName = data?.display_name ?? '';
  dbVersion = data?.db_version ?? 0;
  emit();
}

/* ==================== EŞİTLEME ==================== */
/* İşler sırayla yürür; iki yazma birbirinin damgasını bozamaz. */
let tail = Promise.resolve();
function queue(job) {
  const result = tail.then(async () => {
    if (!client || !user) return false;
    working++; emit();
    try {
      await job();
      unreachable = false; saveError = null; retryDelay = RETRY_MIN_MS;
      return true;
    } catch (err) {
      const validationMsg = saveErrorText(err);
      if (validationMsg) {
        unreachable = false;
        const changed = saveError !== validationMsg;
        saveError = validationMsg;
        if (changed) hooks.onSaveError(validationMsg);
        console.info('Bulut kaydı sunucu tarafından reddedildi:', err?.message || err);
        return false;
      }
      unreachable = true;
      scheduleRetry();
      if (!isNetworkError(err)) console.info('Bulut eşitlemesi ertelendi:', err?.message || err);
      return false;
    } finally { working--; emit(); }
  });
  tail = result;
  return result;
}

let retryTimer = null, retryDelay = RETRY_MIN_MS;
function scheduleRetry() {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => { if (online() && !document.hidden) resync(); }, retryDelay);
  retryDelay = Math.min(RETRY_MAX_MS, retryDelay * 2);
}

/* Anlık kopya: istek yola çıkana kadar savaş kaydı değiştirebilir. */
function rowOf(s) {
  return {
    save_data: JSON.parse(JSON.stringify(s)), schema_version: s.v, max_stage: s.maxStage,
    gold: Math.min(Number.MAX_SAFE_INTEGER, s.gold),
    client_updated_at: new Date(Math.min(MAX_STAMP, s.updatedAt)).toISOString()
  };
}

/* Buluttaki satır beklenen damgayı taşıyorsa ve daha yeni bir sürüm yazmadıysa yazar. Araya başka cihaz girdiyse
 * yazmaz, yeniden karşılaştırır. expected === null: satır henüz yok. */
async function write(expected, retry = true) {
  const id = user.id, at = save.updatedAt, progress = progressOf(save), row = rowOf(save);
  const table = client.from(SAVES);
  const { data, error, status: http } = await (expected === null
    ? table.insert({ user_id: id, ...row })
    : table.update(row).eq('user_id', id).eq('client_updated_at', expected).lte('schema_version', SCHEMA_VERSION)
  ).select('client_updated_at');
  if (error && error.code !== '23505') throw Object.assign(error, { status: http }); // 413'ün gövdesi kod taşımaz
  if (user?.id !== id) return;
  if (error || data.length === 0) {
    if (!retry) throw new Error('Bulut kaydı sürekli değişiyor');
    await reconcile(false);
    return;
  }
  rememberSync(data[0].client_updated_at, progress);
  syncedAt = at;
}

/* Yerel kayıt ile buluttakini karşılaştırır. */
async function reconcile(retry = true) {
  if (isSandbox()) return;
  const id = user.id;
  const { data: row, error } = await client.from(SAVES)
    .select('save_data,schema_version,client_updated_at').eq('user_id', id).maybeSingle();
  if (error) throw error;
  if (user?.id !== id || isSandbox()) return;

  /* Yeni sürümün kaydı ne yorumlanır ne ezilir: oyuncu güncelleyene kadar cihazdaki kayıtla oynar. */
  if (row && row.schema_version > SCHEMA_VERSION) {
    conflict = null;
    if (!outdated) { outdated = true; hooks.onOutdated(); }
    return;
  }
  outdated = false;

  if (!row) { conflict = null; if (hasProgress(save)) await write(null, retry); else syncedAt = save.updatedAt; return; }

  const remote = normalizeSave(row.save_data), stamp = row.client_updated_at;
  const remoteProgress = progressOf(remote), meta = readMeta();
  if (remoteProgress === progressOf(save)) {
    conflict = null;
    rememberSync(stamp, remoteProgress);
    if (save.updatedAt > remote.updatedAt) await write(stamp, retry); else syncedAt = save.updatedAt;
    return;
  }
  /* Bulut hâlâ bu cihazın son eşitlediği kopya: yerel kayıt onun devamıdır, kaybolan bir şey olmaz. */
  const continues = meta.userId === id && (meta.stamp === stamp || meta.progress === remoteProgress);
  if (continues || !hasProgress(remote)) { conflict = null; await write(stamp, retry); return; }
  /* Bulut başka cihazda ilerledi, bu cihaz ise son eşitlemeden beri hiç ilerlemedi: seçilecek bir şey yok. */
  if (meta.userId === id && meta.progress === progressOf(save)) { conflict = null; takeRemote(remote, stamp); return; }
  /* Yeni cihaz: yerelde kaybedilecek ilerleme yok. */
  if (!hasProgress(save)) { conflict = null; takeRemote(remote, stamp); return; }
  conflict = { remote, stamp };
}

function takeRemote(remote, stamp) {
  adoptSave({ ...remote, ...Object.fromEntries(DEVICE_KEYS.map(k => [k, save[k]])) });
  rememberSync(stamp, progressOf(save));
  syncedAt = save.updatedAt;
  hooks.onAdopted();
}

/* Son eşitlemeden beri olan ilerlemeyi yazar; ek okuma yapmaz. */
async function push() {
  if (isSandbox() || conflict || outdated || syncedAt === save.updatedAt) return;
  const meta = readMeta();
  if (meta.userId === user.id && meta.stamp) await write(meta.stamp);
  else await reconcile();
}

function cancelPush() { clearTimeout(pushTimer); pushTimer = null; }
/* Güvenli anlarda çağrılır (bölüm sonu, demirci, ödül, lobiye dönüş…). Savaşı bekletmez. */
export function requestCloudSave() {
  if (!configured || isSandbox()) return;
  if (!client) { connect(); return; } // bağlanınca zaten karşılaştırılır
  if (!user || conflict || outdated || syncedAt === save.updatedAt) return;
  cancelPush();
  pushTimer = setTimeout(() => { pushTimer = null; if (online()) queue(push); else emit(); }, DEBOUNCE_MS);
  emit();
}
/* Oyundan çıkarken beklemeden yazar. */
export function flushCloudSave() {
  leaving = true;
  if (!client || !user || conflict || outdated || isSandbox() || syncedAt === save.updatedAt || !online()) return;
  cancelPush();
  queue(push);
}
export function cloudResumed() {
  leaving = false;
  if (online()) { resync(); refreshServerDay(true); } else clearServerDay(); // uykuda geçen süre sayaca yansımayabilir
}

/* checkRole: "player" görünen rol de yeniden okunur (yetki oyun açıkken verilmiş olabilir). */
function resync(checkRole = false) {
  if (!client) { connect(); return Promise.resolve(false); }
  if (!user) return openGuestSession().then(() => user !== null);
  return queue(async () => {
    if (checkRole || role !== 'player') await loadProfile(); // admin yetkisi her seferinde yeniden doğrulanır
    await reconcile();
  });
}

/* Ayarlar ve Hesap açılırken: rol eskidiyse sessizce yeniden okunur. Eşitleme sırasına girer ama durum etiketini
 * oynatmaz; sunucuya ulaşılamazsa bilinen rol kalır. Misafir admin olamayacağı için ona istek gitmez. */
export function refreshRole() {
  if (!client) { connect(); return; } // bağlanınca profil zaten okunur
  if (isGuest() || !online() || (role !== null && performance.now() - roleAt < ROLE_FRESH_MS)) return;
  tail = tail.then(loadProfile).catch(() => {});
}

/* "Şimdi Eşitle" düğmesi ve admin kaydı: sonucu bekler. */
export async function syncNow() {
  if (!configured) return { ok: false, text: 'Bulut kayıt bu sürümde kapalı.' };
  if (!online()) return { ok: false, text: 'Çevrimdışısın. İlerlemen cihazında güvende, internet gelince eşitlenir.' };
  if (!client) await connect(true);
  if (!client) return NOT_READY;
  if (!user) await openGuestSession();
  if (!user) return { ok: false, text: 'Bulut kayıt için hesap oluştur veya giriş yap.' };
  cancelPush();
  refreshServerDay(true);
  const ok = await resync(true);
  if (conflict) return { ok: false, conflict: true, text: 'Bulutta farklı bir kayıt var. Hangisini kullanacağını seç.' };
  if (outdated) return { ok: false, text: OUTDATED_TEXT };
  if (saveError && !unreachable) return { ok: false, text: saveError };
  return ok ? done('Kaydın bulutla eşitlendi.') : { ok: false, text: 'Sunucuya ulaşılamadı. İlerlemen cihazında güvende.' };
}

/* choice: 'local' | 'cloud'. Seçilen kopya hem cihaza hem buluta yazılır. */
export async function resolveConflict(choice) {
  if (!conflict || !user || isSandbox()) return NOT_READY;
  const { remote, stamp } = conflict;
  conflict = null;
  if (choice === 'cloud') takeRemote(remote, stamp);
  else rememberSync(stamp, progressOf(remote)); // oyuncu bu bulut kopyasından vazgeçti
  syncedAt = null;
  emit();
  const ok = await queue(push);
  if (conflict) return { ok: false, conflict: true, text: 'Buluttaki kayıt bu sırada yeniden değişti. Tekrar seç.' };
  if (outdated) return { ok: false, text: OUTDATED_TEXT };
  if (saveError && !unreachable) return { ok: false, text: saveError };
  return ok ? done('Seçtiğin kayıt cihaza ve buluta yazıldı.')
    : { ok: true, text: 'Seçtiğin kayıt cihaza yazıldı; internet gelince buluta da yazılacak.' };
}

/* ==================== HESAP İŞLEMLERİ ==================== */
async function attempt(action) {
  if (!client) { await connect(true); if (!client) return NOT_READY; }
  try { return await action(); } catch (err) { return fail(err); }
}

/* Misafirse aynı kimliği kalıcı hesaba çevirir (kayıt sıfırlanmaz), oturum yoksa yeni hesap açar. */
export function registerEmail(email, password) {
  return attempt(async () => {
    if (user && !isGuest()) return { ok: false, text: 'Zaten bir hesaba giriş yaptın.' };
    const waitMail = done('Neredeyse tamam! E-postana gelen doğrulama bağlantısına tıkla.');
    if (user) {
      const { data, error } = await client.auth.updateUser({ email, password }, { emailRedirectTo: redirectTo });
      if (error) return fail(error);
      if (data.user.is_anonymous) return waitMail;
      await client.auth.refreshSession().catch(() => {}); // erişim anahtarındaki "misafir" işareti de güncellensin
      return done('🛡️ Hesabın korunuyor. İlerlemen aynen devam ediyor.');
    }
    const { data, error } = await client.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } });
    if (error) return fail(error);
    if (data.session) return done('🛡️ Hesabın oluşturuldu.');
    /* E-posta doğrulaması açıkken var olan adres hata vermez, kimliksiz kullanıcı döner. */
    return data.user?.identities?.length === 0 ? fail({ code: 'user_already_exists' }) : waitMail;
  });
}

export function signInEmail(email, password) {
  return attempt(async () => {
    const { error } = await client.auth.signInWithPassword({ email, password });
    return error ? fail(error) : done('👋 Giriş yapıldı.');
  });
}

/* link: misafir hesabına Google bağlar; değilse Google hesabıyla giriş yapar. Başarılıysa sayfa Google'a gider. */
export function continueWithGoogle(link) {
  return attempt(async () => {
    const linking = link && user !== null && isGuest();
    const request = { provider: 'google', options: { redirectTo, queryParams: { prompt: 'select_account' } } };
    try { sessionStorage.setItem(OAUTH_KEY, linking ? 'link' : 'signin'); } catch { /* yalnızca mesaj için */ }
    const { error } = linking ? await client.auth.linkIdentity(request) : await client.auth.signInWithOAuth(request);
    return error ? fail(error) : done('Google açılıyor…');
  });
}

/* İstemci ön denetimi (NFC + yasak karakter + 2-20 uzunluk). Asıl kural sunucudadır. */
export function validateDisplayName(raw) {
  if (typeof raw !== 'string') return { ok: false, text: 'Görünen ad 2-20 karakter olmalı.' };
  /* NFC: macOS/iOS birleşik Türkçe harfleri tek karakter sayılsın, sunucudaki char_length ile uyuşsun. */
  const nfc = raw.normalize('NFC');
  if (FORBIDDEN_NAME_RE.test(nfc)) return { ok: false, text: 'Görünen ad satır sonu, kontrol veya görünmez karakter içeremez.' };
  const name = nfc.trim().replace(/ {2,}/g, ' ');
  const len = [...name].length;
  if (len < DISPLAY_NAME_MIN || len > DISPLAY_NAME_MAX) return { ok: false, text: 'Görünen ad 2-20 karakter olmalı.' };
  return { ok: true, name };
}

export function setDisplayName(raw) {
  return attempt(async () => {
    const check = validateDisplayName(raw);
    if (!check.ok) return check;
    if (!user) return { ok: false, text: 'Önce hesap oluştur veya giriş yap.' };
    /* Yalnızca display_name gönderilir: 002_hardening.sql diğer sütunların güncellemesini kapatır. */
    const { data, error } = await client.from('profiles')
      .update({ display_name: check.name }).eq('id', user.id).select('display_name');
    if (error) return { ok: false, text: displayNameErrorText(error) };
    if (!data.length) return fail(null);
    displayName = data[0].display_name; emit();
    return done('✏️ Görünen adın güncellendi.');
  });
}

/* Bu cihazdan çıkar. Yerel kayıt cihazda kalır; bekleyen ilerleme önce buluta yazılır. */
export function signOut() {
  return attempt(async () => {
    cancelPush();
    if (online()) await Promise.race([queue(push), new Promise(r => setTimeout(r, SIGN_OUT_WAIT_MS))]);
    const { error } = await client.auth.signOut({ scope: 'local' });
    applySession(null);
    if (error && !isNetworkError(error)) console.info('Oturum sunucuda kapatılamadı:', error.message);
    return done('Çıkış yapıldı. İlerlemen bu cihazda duruyor.');
  });
}

export function deleteAccount() {
  return attempt(async () => {
    if (!user) return { ok: false, text: 'Silinecek bir hesap yok.' };
    cancelPush();
    await tail; // yarım kalan yazma, silinen hesaba satır eklemeye çalışmasın
    const { error } = await client.rpc('delete_own_account');
    if (error) return fail(error);
    writeMeta({ noGuest: true }); // silinen veri yeni bir misafir hesabıyla geri yüklenmesin
    try { localStorage.removeItem(AUTH_KEY); } catch { /* yerel depolama kapalı */ } // sunucuda kapatılacak oturum kalmadı
    await client.auth.signOut({ scope: 'local' }).catch(() => {});
    applySession(null);
    return done('Hesabın ve buluttaki kaydın kalıcı olarak silindi.');
  });
}

/* ==================== GOOGLE DÖNÜŞÜ ==================== */
const AUTH_PARAMS = [
  'code', 'state', 'error', 'error_code', 'error_description', 'access_token', 'refresh_token', 'expires_in',
  'expires_at', 'token_type', 'type', 'provider_token', 'provider_refresh_token', 'sb'
];
function cleanUrl() {
  const url = new URL(window.location.href);
  const inHash = new URLSearchParams(url.hash.slice(1));
  if (!AUTH_PARAMS.some(k => url.searchParams.has(k) || inHash.has(k))) return;
  for (const k of AUTH_PARAMS) url.searchParams.delete(k);
  window.history.replaceState(window.history.state, '', url.pathname + url.search);
}
function takeOauthStep() {
  try { const v = sessionStorage.getItem(OAUTH_KEY); sessionStorage.removeItem(OAUTH_KEY); return v; } catch { return null; }
}

/* Hata ile dönüldüyse açılışta, ağdan bağımsız okunur: misafir oturumu ve kayıt olduğu gibi kalır. */
function readRedirectError() {
  const url = new URL(window.location.href), inHash = new URLSearchParams(url.hash.slice(1));
  const get = k => url.searchParams.get(k) || inHash.get(k);
  if (!get('error') && !get('error_code')) return;
  const code = get('error_code');
  takeOauthStep(); cleanUrl();
  notice = TAKEN.has(code)
    ? { kind: 'google-taken', text: 'Bu Google hesabı zaten başka bir oyun hesabına bağlı.' }
    : { kind: 'error', text: get('error') === 'access_denied' ? 'Google girişi iptal edildi.' : 'Google girişi tamamlanamadı. Tekrar dene.' };
}
function finishRedirect(error, session) {
  const step = takeOauthStep();
  const returned = new URL(window.location.href).searchParams.has('code');
  cleanUrl();
  if (!step) return;
  if (error || returned) notice = { kind: 'error', text: 'Google girişi tamamlanamadı. Tekrar dene.' };
  else if (session && !session.user.is_anonymous) {
    notice = { kind: 'ok', text: step === 'link' ? '🛡️ Google hesabın bağlandı. İlerlemen aynen devam ediyor.' : '👋 Google ile giriş yapıldı.' };
  }
}

/* ==================== BAŞLANGIÇ ==================== */
export function startCloud() {
  if (!configured) return;
  readRedirectError();
  window.addEventListener('online', () => { unreachable = false; emit(); if (client) { resync(); refreshServerDay(true); } else connect(true); });
  window.addEventListener('offline', () => { clearServerDay(); emit(); });
  connect();
}
