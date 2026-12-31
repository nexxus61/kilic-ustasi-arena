/* ============================================================================
 * store.js — v2'nin cihazdaki tek yazma noktası: localStorage (kayıt ve ayar) ile `kua2_db` (kayıt yedeği ve günlük).
 * Kaydın içini bilmez; onu { damga, veri } zarfında kapalı bir paket olarak taşır, en yeni damga kazanır.
 * localStorage kotası v1 ile ortaktır: burası taşarsa v1 kaydı yazılamaz. Bu yüzden toplam boy sınırlıdır ve
 * günlük yalnızca IndexedDB'ye gider.
 * ==========================================================================*/
import { LOCAL_PREFIX, SAVE_KEY, SETTINGS_KEY, BROKEN_KEY, VAULT_KEY, DB_NAME } from './config.js';
import { within } from './wait.js';

export const LOCAL_LIMIT = 96 * 1024; // v2'nin bütün localStorage payı (karakter)
export const LOG_ROWS = 500, LOG_CHARS = 300;
const LOG_BATCH = 40, LOG_DELAY_MS = 2000; // satırlar bu kadar birikince veya bu süre sonunda yazılır
const IDB_WAIT_MS = 1500;             // veritabanı kilitliyse açılış yedeği beklemez, localStorage kopyasıyla sürer
const LATE = Symbol('geç');
const SAVES = 'kayit', LOG = 'gunluk', MAIN = 'ana';

export function localKeys(storage) {
  const keys = [];
  for (let i = 0; i < storage.length; i++) { const k = storage.key(i); if (k?.startsWith(LOCAL_PREFIX)) keys.push(k); }
  return keys;
}
function parse(text) { try { return JSON.parse(text); } catch { return null; } }
const isEnvelope = e => !!e && Number.isFinite(e.damga) && e.damga > 0 && e.veri !== null && typeof e.veri === 'object';
const asPromise = req => new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });

/* onExternal: kayıt başka sekmede ilerledi; false dönerse o kopya açılamamıştır, bizimki kalır • onWiped: izler başka sekmede temizlendi, bu sayfa artık yazmaz */
export function createStore({ storage, idb, now = Date.now, onExternal = () => {}, onWiped = () => {} }) {
  let db = null, opening = null;
  let halted = false;            // temizlendi: hiçbir yere yazılmaz
  let left = false;              // sayfadan çıkıldı: veritabanına bir daha dokunulmaz
  const active = new Set();      // süren veritabanı işlemleri
  let current = null;            // en son yazılan veya okunan zarf
  let copies = [], boot = 0;     // açılışta okunan zarflar, yeniden eskiye • açılan kopyanın damgası
  let backedUp = 0;              // yedeği tamamlanmış son damga
  let backingUp = null;
  let rows = [], logTimer = 0;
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
  function openDb() {
    if (db || halted || left || !idb) return Promise.resolve(db);
    return opening ??= (async () => {
      try {
        const req = idb.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore(SAVES);
          req.result.createObjectStore(LOG, { autoIncrement: true });
        };
        const opened = await asPromise(req);
        if (halted || left) { opened.close(); return null; } // geç açılan bağlantı silmeyi engellemesin
        opened.onclose = () => { db = null; };              // iOS arka planda bağlantıyı kapatır, sıradaki yazma yeniden açar
        opened.onversionchange = e => { drop(); if (e.newVersion === null && !halted) { halted = true; onWiped(); } };
        return db = opened;
      } catch { diag.idb = false; return null; } finally { opening = null; }
    })();
  }
  function drop() { db?.close(); db = null; }
  function begin(base, name, mode) {
    const tx = base.transaction(name, mode), end = () => active.delete(tx);
    active.add(tx);
    tx.addEventListener('complete', end); tx.addEventListener('abort', end);
    return tx;
  }
  /* İşlem tamamlanınca true; bağlantı kopmuşsa bir kez yeniden açıp dener. work true dönerse başka istek gelmeyecektir: hemen işlenir. */
  async function transact(name, work, retry = true) {
    const base = await openDb();
    if (!base) return false;
    try {
      const tx = begin(base, name, 'readwrite');
      const done = new Promise((resolve, reject) => { tx.oncomplete = resolve; tx.onerror = tx.onabort = () => reject(tx.error); });
      if (work(tx.objectStore(name)) === true) tx.commit?.();
      await done;
      diag.idb = true;
      return true;
    } catch {
      if (left) return false;
      drop();
      if (retry && !halted) return transact(name, work, false);
      diag.idb = false;
      return false;
    }
  }

  /* ==================== KAYIT ==================== */
  /* Cihazdaki kopyalar, yeniden eskiye. Yalnızca okur: hangisinin geçerli olduğuna çekirdek karar verir, sonra keep() yazar. */
  async function load() {
    const local = readLocal(SAVE_KEY); boot = isEnvelope(local) ? local.damga : 0;
    const reading = readBackup();
    const stored = await within(reading, IDB_WAIT_MS, LATE);
    if (stored === LATE) { diag.idb = false; reading.then(takeLate); }
    else if (isEnvelope(stored)) backedUp = stored.damga;
    copies = [local, stored].filter(isEnvelope).sort((a, b) => b.damga - a.damga);
    return copies.map(e => e.veri);
  }
  /* i. kopya açıldı: asıl kayıt odur, silinen veya geride kalan kopya ona uydurulur. Eski kopya açıldıysa damgası yenilenir, yoksa
   * bozuk olan yine öne geçerdi. i < 0: hiçbiri açılmadı, dosyalara dokunulmaz. */
  function keep(i) {
    const kept = copies[i]; boot = kept?.damga || 0; if (!kept) return;
    current = i ? { damga: copies[0].damga + 1, veri: kept.veri } : kept;
    diag.local = writeLocal(SAVE_KEY, JSON.stringify(current)); backup();
  }
  /* Açılamayan kaydın ham hâli ayrı durur: üstüne yeni kayıt yazılsa da kurtarılabilir. Dönen: saklanacak bir şey var mıydı */
  function setAside() {
    let ham = null; try { ham = storage.getItem(SAVE_KEY); } catch { /* depolama kapalı */ }
    const yedek = copies.find(e => JSON.stringify(e) !== ham) || null; if (!ham && !yedek) return false;
    if (!writeLocal(BROKEN_KEY, JSON.stringify({ an: now(), ham, yedek }))) writeLocal(BROKEN_KEY, JSON.stringify({ an: now(), ham: ham || JSON.stringify(yedek) }));
    return true;
  }
  async function readBackup() {
    try {
      const base = await openDb();
      if (!base) return null;
      const found = await asPromise(begin(base, SAVES, 'readonly').objectStore(SAVES).get(MAIN));
      diag.idb = true;
      return found;
    } catch { diag.idb = false; return null; }
  }
  /* Yedek beklenenden geç okundu. Açılıştaki kopyadan yeniyse asıl ilerleme odur (localStorage silinmiş olabilir): geri alınır. */
  function takeLate(stored) {
    if (halted || left || !isEnvelope(stored) || stored.damga <= boot || onExternal(stored.veri) === false) return;
    save(stored.veri, true);
  }
  /* Aynı anda tek yazma sürer; bu sırada kayıt değişirse sonunda bir kez daha yazılır. Güncel yedek yeniden yazılmaz. */
  function backup() {
    if (!current || halted || left || current.damga === backedUp) return Promise.resolve(false);
    return backingUp ??= (async () => {
      let stamp = 0;
      const ok = await transact(SAVES, s => { stamp = current.damga; s.put(current, MAIN); return true; });
      if (ok) backedUp = stamp;
      backingUp = null;
      return ok && current.damga !== stamp ? backup() : ok;
    })();
  }
  /* force: oyuncunun isteğiyle sıfırlama; başka sekmenin kaydına bakmaz. */
  function save(data, force = false) {
    if (halted) return false;
    const other = readLocal(SAVE_KEY);
    if (!force && isEnvelope(other) && current && other.damga > current.damga && adopt(other)) return false; // eski kopya yenisini ezmesin
    const stamp = Math.max(now(), (current?.damga || 0) + 1, force && isEnvelope(other) ? other.damga + 1 : 0); // saat geri alınsa da sıra bozulmaz
    current = { damga: stamp, veri: JSON.parse(JSON.stringify(data)) };
    diag.local = writeLocal(SAVE_KEY, JSON.stringify(current));
    backup();
    return diag.local || db !== null;
  }
  /* Açılamayan yabancı kopya alınmaz; damgası geçilir ki sıradaki yazma onu düzeltsin. */
  function adopt(envelope) { const taken = onExternal(envelope.veri) !== false; current = taken ? envelope : { damga: envelope.damga, veri: current?.veri }; return taken; }
  /* Başka sekme yazdı. Dönen: devralındı mı. */
  function checkExternal() {
    const other = readLocal(SAVE_KEY);
    if (halted || !isEnvelope(other) || other.damga <= (current?.damga || 0)) return false;
    return adopt(other);
  }

  /* ==================== AYAR ==================== */
  const settings = {
    get: key => readLocal(SETTINGS_KEY)?.[key],
    set: (key, value) => writeLocal(SETTINGS_KEY, JSON.stringify({ ...readLocal(SETTINGS_KEY), [key]: value }))
  };

  /* ==================== YEDEK KASASI ==================== */
  /* Asıl kayıttan ayrı durur: kaydın yazılması, sıfırlanması ve bozulması ona değmez. write: yazılabildi mi */
  const vault = { read: () => readLocal(VAULT_KEY), write: data => writeLocal(VAULT_KEY, JSON.stringify(data)) };

  /* ==================== GÜNLÜK ==================== */
  const log = {
    write(tur, metin) {
      if (halted) return;
      rows.push({ an: now(), tur: String(tur).slice(0, 40), metin: String(metin).slice(0, LOG_CHARS) });
      if (rows.length >= LOG_BATCH) flushLog(); else logTimer ||= setTimeout(flushLog, LOG_DELAY_MS);
    },
    async read(count = 20) {
      const stored = (async () => {
        const base = await openDb();
        return base ? asPromise(begin(base, LOG, 'readonly').objectStore(LOG).getAll()) : [];
      })().catch(() => []);
      return [...await within(stored, IDB_WAIT_MS, []), ...rows].slice(-count);
    }
  };
  function flushLog() {
    clearTimeout(logTimer); logTimer = 0;
    if (!rows.length || halted || left) return Promise.resolve(false);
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
    load, keep, setAside, save, checkExternal, settings, vault, log, diag,
    /* Uygulama arka plana gidiyor: işletim sistemi onu habersiz kapatabilir. */
    flush: () => Promise.all([backup(), flushLog()]),
    /* Sayfadan çıkılıyor (ör. v1'e dönüş). Safari sayfayı geri tuşu için dondurup saklar; yarım kalan işlemi de onunla donar ve
     * veritabanını kilitli tutar: v2'ye yeniden giren sayfa yedeği sonsuza dek beklerdi. Kayıt localStorage'da olduğu için
     * süren işlem bırakılır, bağlantı kapatılır. */
    leave() {
      left = true;
      for (const tx of [...active]) { try { tx.abort(); } catch { /* zaten bitti */ } }
      drop();
    },
    /* Arka planda yarım kalan yedek dönüşte tamamlanır. */
    wake() { backup(); },
    stamp: () => current?.damga || 0,
    /* Temizlik başlıyor: bu andan sonra hiçbir şey yazılmaz, veritabanı silinmeyi engellemez. */
    halt() { halted = true; rows = []; drop(); }
  };
}
