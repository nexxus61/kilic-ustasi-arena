/* ============================================================================
 * store.js — v2'nin cihazdaki tek yazma noktası: localStorage (kayıt ve ayar) ile `kua2_db` (kayıt yedeği ve günlük).
 * Kaydın içini bilmez; onu { damga, veri } zarfında kapalı bir paket olarak taşır, en yeni damga kazanır.
 * localStorage kotası v1 ile ortaktır: burası taşarsa v1 kaydı yazılamaz. Bu yüzden toplam boy sınırlıdır ve
 * günlük yalnızca IndexedDB'ye gider.
 * ==========================================================================*/
import { LOCAL_PREFIX, SAVE_KEY, SETTINGS_KEY, DB_NAME } from './config.js';

export const LOCAL_LIMIT = 96 * 1024; // v2'nin bütün localStorage payı (karakter)
export const LOG_ROWS = 500, LOG_CHARS = 300;
const LOG_BATCH = 40;                 // bellekte en çok bu kadar satır birikir, sonra yazılır
const IDB_WAIT_MS = 3000;             // iOS'ta veritabanı bazen hiç yanıt vermez: açılış onu beklemesin
const SAVES = 'kayit', LOG = 'gunluk', MAIN = 'ana';

export function localKeys(storage) {
  const keys = [];
  for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k?.startsWith(LOCAL_PREFIX)) keys.push(k); }
  return keys;
}
function parse(text) { try { return JSON.parse(text); } catch { return null; } }
const isEnvelope = e => !!e && Number.isFinite(e.damga) && e.damga > 0 && e.veri !== null && typeof e.veri === 'object';
const asPromise = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

/* onExternal: kayıt başka sekmede ilerledi • onWiped: izler başka sekmede temizlendi, bu sayfa artık yazmaz */
export function createStore({ storage, idb, now = Date.now, onExternal = () => {}, onWiped = () => {} }) {
  let db = null, halted = false, lost = false; // lost: bağlantı koptu, sıradaki yazmada yeniden açılır
  let current = null;                          // en son yazılan veya okunan zarf
  let rows = [];
  const diag = { local: null, idb: null, bytes: 0 }; // null: henüz denenmedi

  /* ==================== localStorage ==================== */
  function writeLocal(key, text) {
    if (halted || !key.startsWith(LOCAL_PREFIX)) return false;
    try {
      const others = localKeys(storage).filter(k => k !== key).reduce((n, k) => n + k.length + (storage.getItem(k)?.length || 0), 0);
      const total = others + key.length + text.length;
      if (total > LOCAL_LIMIT) return false;
      storage.setItem(key, text);
      diag.bytes = total;
      return true;
    } catch { return false; }
  }
  const readLocal = key => { try { return parse(storage.getItem(key)); } catch { return null; } };

  /* ==================== IndexedDB ==================== */
  async function openDb() {
    if (db || halted || !idb) return db;
    try {
      const req = idb.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore(SAVES);
        req.result.createObjectStore(LOG, { autoIncrement: true });
      };
      const opened = await Promise.race([asPromise(req), new Promise(r => setTimeout(r, IDB_WAIT_MS))]);
      if (!opened) { req.onsuccess = () => req.result.close(); diag.idb = false; return null; } // geç açılan bağlantı silmeyi engellemesin
      if (halted) { opened.close(); return null; }
      db = opened; diag.idb = true; lost = false;
      db.onclose = () => { db = null; lost = true; };              // iOS arka planda bağlantıyı kapatır
      db.onversionchange = e => { drop(); if (e.newVersion === null && !halted) { halted = true; onWiped(); } };
    } catch { diag.idb = false; }
    return db;
  }
  function drop() { db?.close(); db = null; }
  /* İşlem tamamlanınca true; bağlantı kopmuşsa bir kez yeniden açıp dener. */
  async function transact(name, work, retry = true) {
    const base = await openDb();
    if (!base) return false;
    try {
      const tx = base.transaction(name, 'readwrite');
      const done = new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = tx.onabort = () => reject(tx.error); });
      work(tx.objectStore(name));
      await done;
      diag.idb = true;
      return true;
    } catch {
      drop();
      if (retry && !halted) return transact(name, work, false);
      diag.idb = false;
      return false;
    }
  }

  /* ==================== KAYIT ==================== */
  /* Cihazdaki kopyalar, yeniden eskiye; hangisinin geçerli olduğuna çekirdek karar verir. */
  async function load() {
    const found = [readLocal(SAVE_KEY)];
    const base = await openDb();
    if (base) {
      try { found.push(await asPromise(base.transaction(SAVES, 'readonly').objectStore(SAVES).get(MAIN))); } catch { diag.idb = false; }
    }
    const list = found.filter(isEnvelope).sort((a, b) => b.damga - a.damga);
    current = list[0] || null;
    if (current) { diag.local = writeLocal(SAVE_KEY, JSON.stringify(current)); backup(); } // silinen veya geride kalan kopya tamamlanır
    return list.map(e => e.veri);
  }
  const backup = () => (current ? transact(SAVES, s => s.put(current, MAIN)) : Promise.resolve(false));
  /* force: oyuncunun isteğiyle sıfırlama; başka sekmenin kaydına bakmaz. */
  function save(data, force = false) {
    if (halted) return false;
    const other = readLocal(SAVE_KEY);
    if (!force && isEnvelope(other) && current && other.damga > current.damga) { adopt(other); return false; } // eski kopya yenisini ezmesin
    const stamp = Math.max(now(), (current?.damga || 0) + 1, force && isEnvelope(other) ? other.damga + 1 : 0); // saat geri alınsa da sıra bozulmaz
    current = { damga: stamp, veri: JSON.parse(JSON.stringify(data)) };
    diag.local = writeLocal(SAVE_KEY, JSON.stringify(current));
    backup();
    return diag.local || db !== null;
  }
  function adopt(envelope) { current = envelope; onExternal(envelope.veri); }
  /* Başka sekme yazdı. Dönen: devralındı mı. */
  function checkExternal() {
    const other = readLocal(SAVE_KEY);
    if (halted || !isEnvelope(other) || other.damga <= (current?.damga || 0)) return false;
    adopt(other);
    return true;
  }

  /* ==================== AYAR ==================== */
  const settings = {
    get: key => readLocal(SETTINGS_KEY)?.[key],
    set: (key, value) => writeLocal(SETTINGS_KEY, JSON.stringify({ ...readLocal(SETTINGS_KEY), [key]: value }))
  };

  /* ==================== GÜNLÜK ==================== */
  const log = {
    write(tur, metin) {
      if (halted) return;
      rows.push({ an: now(), tur: String(tur).slice(0, 40), metin: String(metin).slice(0, LOG_CHARS) });
      if (rows.length >= LOG_BATCH) flushLog();
    },
    async read(count = 20) {
      const base = await openDb();
      if (!base) return rows.slice(-count);
      const all = await asPromise(base.transaction(LOG, 'readonly').objectStore(LOG).getAll()).catch(() => []);
      return [...all, ...rows].slice(-count);
    }
  };
  function flushLog() {
    if (!rows.length || halted) return Promise.resolve(false);
    const batch = rows; rows = [];
    return transact(LOG, s => {
      for (const row of batch) s.add(row);
      const count = s.count();
      count.onsuccess = () => {
        let extra = count.result - LOG_ROWS;
        if (extra > 0) s.openCursor().onsuccess = e => { const c = e.target.result; if (c && extra-- > 0) { c.delete(); c.continue(); } };
      };
    });
  }

  return {
    load, save, checkExternal, settings, log, diag,
    /* Sayfa arka plana gidiyor: işletim sistemi onu habersiz kapatabilir. */
    flush: () => Promise.all([backup(), flushLog()]),
    /* Arka planda kopan bağlantı dönüşte yeniden kurulur ve yedek tazelenir. */
    wake() { if (lost) backup(); },
    stamp: () => current?.damga || 0,
    /* Temizlik başlıyor: bu andan sonra hiçbir şey yazılmaz, veritabanı silinmeyi engellemez. */
    halt() { halted = true; rows = []; drop(); }
  };
}
