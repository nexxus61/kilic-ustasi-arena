/* ============================================================================
 * traces.js — v2'nin cihazda bıraktığı izler: service worker kaydı, önbellek, localStorage ve veritabanı.
 * Köken, v1 ve başka projelerle ortaktır. Silinen her şey ya v2 önekini taşır ya da kapsamı tam olarak v2 klasörüdür.
 * ==========================================================================*/
import { CACHE_PREFIX, DB_NAME } from './config.js';
import { localKeys } from './store.js';

const DB_DELETE_MS = 5000;

/* getRegistration() kullanılmaz: v2 kaydı yoksa üst klasörün, yani v1'in service worker'ını döndürür. */
async function ownWorkers(sw, scope) {
  const all = await sw?.getRegistrations?.() ?? [];
  return all.filter(reg => reg.scope === scope);
}
const ownCaches = async caches => (caches ? (await caches.keys()).filter(name => name.startsWith(CACHE_PREFIX)) : []);

export function installWorker(sw, scope) {
  return sw ? sw.register(new URL('sw.js', scope).href, { scope, updateViaCache: 'none' }).catch(() => null) : Promise.resolve(null);
}

function deleteDb(idb) {
  if (!idb) return Promise.resolve(true);
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(false), DB_DELETE_MS); // başka sekme bağlantıyı bırakmadı
    const end = ok => () => { clearTimeout(timer); resolve(ok); };
    try { const req = idb.deleteDatabase(DB_NAME); req.onsuccess = end(true); req.onerror = end(false); } catch { end(false)(); }
  });
}

export async function hasTraces({ storage, sw, caches, scope }) {
  try { if (localKeys(storage).length) return true; } catch { /* depolama kapalı */ }
  try { return (await ownWorkers(sw, scope)).length > 0 || (await ownCaches(caches)).length > 0; } catch { return false; }
}

/* store: açık depo; yoksa (kapı kilitliyken) boş geçilir. Dönen { sw, onbellek, yerel, veritabani }: true → iz kalmadı. */
export async function wipeTraces({ store = null, storage, sw, caches, idb, scope }) {
  store?.halt();
  const step = async work => { try { return await work(); } catch { return false; } };
  /* Önce kayıt kalkar. Çalışan worker sayfa kapanana dek yaşar ama silinmiş önbelleği yeniden kurmaz (bkz. sw.js). */
  const swOk = await step(async () => {
    for (const reg of await ownWorkers(sw, scope)) await reg.unregister();
    return (await ownWorkers(sw, scope)).length === 0;
  });
  const cachesOk = await step(async () => {
    for (const name of await ownCaches(caches)) await caches.delete(name);
    return (await ownCaches(caches)).length === 0;
  });
  const localOk = await step(async () => {
    for (const key of localKeys(storage)) storage.removeItem(key);
    return localKeys(storage).length === 0;
  });
  return { sw: swOk, onbellek: cachesOk, yerel: localOk, veritabani: await step(() => deleteDb(idb)) };
}
