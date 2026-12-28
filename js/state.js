/* ============================================================================
 * state.js — Kalıcı kayıt (localStorage + IndexedDB) ve anlık oyun durumu.
 * Yalnızca veri modüllerini ve fx.js'i import eder; DOM'a dokunmaz.
 * ==========================================================================*/
import {
  ARENA_W, ARENA_H, MAX_STAGE, SKINS, FORGE_ITEMS, RUNES, MASTERY_MILESTONES, MASTERY_POOL, ULTS, ULT_STAGE,
  TRUE_MIRROR, PLAYER_R, GUARD_ORB_SHIELD, IRON_WILL_SHIELD, IRON_WILL_CUT, CRIT_CAP, CRIT_CARD_STEP, RESOLVE, LIFESTEAL, WARP, DUEL,
  AD_LIMITS, GOLD_BONUS, RUN_CARDS, SPEND_HINT, WAVES_PER_STAGE,
  forgeCost, forgeCrit, forgeDmg, forgeGold, forgeHp, forgeSpd, mirrorKey, resolveCut
} from './data.js';
import { levelsOf, upgradeCost } from './costumes.js';
import { isIntroId, introsBehind, withPassedMidBosses } from './intros.js';
import { FxPool } from './fx.js';

/* ==================== KAYIT ANAHTARLARI ==================== */
const SAVE_KEY = 'kilic_ustasi_final_v1';
/* Daha önceki tek dosyalık sürümlerin anahtarları: yalnızca okunur, en güncel kayıt seçilir. */
const OTHER_KEYS = ['kilic_ustasi_arena_save_v2', 'kilic_ustasi_arena_v200'];
const BACKUP_KEY = 'kilic_ustasi_backup_v1'; // kayıt kodu yüklenmeden veya sıfırlanmadan önceki kayıt
const RUN_KEY = 'kilic_ustasi_run_v1';       // sürmekte olan koşu: bölüm ve kartlar (yalnızca bu cihazda)
const IDB_NAME = 'KilicUstasiArenaDB';

/* v1.3.0 ve öncesi window.name'e de yedek yazardı. O alanı oyunu açan yabancı bir site doldurabilir: okunmaz, silinir. */
try { if (window.name.startsWith('KUA_SAVE_V2:')) window.name = ''; } catch { /* yok say */ }

/* ==================== UTF-8 GÜVENLİ BASE64 ==================== */
function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}
function fromBase64Utf8(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/* ==================== KAYIT ŞEMASI ==================== */
export const SCHEMA_VERSION = 3;
export const GOLD_CAP = 999999999999;
export const RANKED_CARD_CAP = 10; // Faz 4 sıralamalı koşuda birikebilen en fazla koşu kartı
const DAY_MS = 86400000;
const EXTRA_BYTES = 4096;  // tanınmayan alanların toplamı bunu aşamaz
const EXTRA_IDS = 64;      // liste başına saklanan tanınmayan kimlik sayısı

/* Cihazda "hareketi azalt" açıksa oyuncu kendisi seçene kadar ekran sarsılmaz. */
const calmDevice = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/* Çevrimiçi oturumda get_server_day() sonucu önbelleğe alınır; yoksa yerel ileri-tarih koruması sürer. */
let serverDay = null;
export function localTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function todayStr() { return serverDay || localTodayStr(); }
export function setServerDay(day) {
  if (!isDate(day)) return false;
  const changed = serverDay !== day;
  serverDay = day;
  if (changed) resetDailyIfNeeded(save);
  return changed;
}
export function clearServerDay() { serverDay = null; }

function defaultSave() {
  return {
    v: SCHEMA_VERSION,
    updatedAt: 0,
    gold: 0,
    maxStage: 1,
    skinId: 0,
    ownedSkins: [0],
    costumeLevels: levelsOf(null), // kostüm kimliği → Sv. 1…5
    forge: { dmg: 0, hp: 0, spd: 0, crit: 0, regen: 0, gold: 0, cdr: 0 },
    runes: [],
    masteries: [],
    ultId: null,
    snapshots: {},
    mirrorCleared: {},
    bossFirstCleared: {}, // ilk kesim ödülü alınan boss bölümleri: { '20': true }
    dna: { attacks: 0, dashes: 0, spins: 0 },
    pvpUnlocked: false,
    ftueDone: false,
    seenIntros: [], // görülen rakip/boss/tuzak tanıtımları
    gfx: 'high', // v1.3.3 ve öncesinin grafik ayarı: silinmez, oyun okumaz (tercih cihazda, quality.js'te durur)
    shakeOn: !calmDevice(),
    hapticOn: true,
    musicOn: true,
    sfxOn: true,
    dailyStreak: 0, // toplam alınan günlük ödül; gün kaçırılınca sıfırlanmaz
    lastDailyDate: '',
    questDate: todayStr(),
    quests: { kills: 0, stages: 0, combo: 0 },
    questsClaimed: {},
    adUse: { date: '', double: 0, revive: 0 } // reklam önizlemesinin bugün kullanılan hakları
  };
}

/* Gün yalnızca ileri gider: cihaz saatini geri almak görevleri ve ödülü yenilemez (YYYY-AA-GG metin olarak sıralanır). */
function resetDailyIfNeeded(obj) {
  const t = todayStr();
  if (t > obj.questDate) {
    obj.questDate = t;
    obj.quests = { kills: 0, stages: 0, combo: 0 };
    obj.questsClaimed = {};
  }
  if (t > obj.adUse.date) obj.adUse = { date: t, double: 0, revive: 0 };
}
export function dailyClaimed(s = save) { return s.lastDailyDate >= todayStr(); }

/* Bozuk/elle değiştirilmiş alanlar oyuna NaN veya var olmayan içerik sokmasın. */
function toCount(v) { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0; }
const forgeMax = key => FORGE_ITEMS.find(it => it.key === key).max;
const asObject = v => (v && typeof v === 'object' ? v : {});
const isSkinId = id => Number.isInteger(id) && id >= 0 && id < SKINS.length;
const isDate = v => typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
/* Bu sürümün tanımadığı ama yeni bir sürümden gelmiş olabilecek kimlikler silinmez, yalnızca biçimi denetlenir. */
const isSkinLike = id => Number.isInteger(id) && id >= 0 && id < 1000;
const isIdLike = id => typeof id === 'string' && /^[\w-]{1,40}$/.test(id);
function uniqueIds(list, isKnown, isLike = isKnown) {
  let spare = EXTRA_IDS;
  return Array.isArray(list) ? [...new Set(list.filter(id => isKnown(id) || (isLike(id) && spare-- > 0)))] : [];
}
function countsOf(shape, raw) {
  const out = {};
  for (const key of Object.keys(shape)) out[key] = toCount(asObject(raw)[key]);
  return out;
}
/* { kimlik: true } biçimindeki alanlar. */
function flagsOf(raw, pattern) {
  return Object.fromEntries(Object.entries(asObject(raw)).filter(([k, on]) => on && pattern.test(k)).slice(0, 500).map(([k]) => [k, true]));
}
/* Kopyaları karşılaştırırken: uçuk damga en çok yarını gösterir, bozuk damga hiçbir kaydı yenemez. */
const stampOf = v => Math.min(toCount(v), Date.now() + DAY_MS);
/* Kayda yazılan damga. Damgasız kayıt çok eski sürümdendir (0); bozuk damga şimdiyle değişir. */
function ownStamp(v) { return v === undefined || (v !== null && Number(v) >= 0) ? stampOf(v) : Date.now(); }

/* Sonraki sürümlerin eklediği alanlar, toplam boyutu sınırlı olarak aynen taşınır. */
function keepExtras(merged, raw) {
  let room = EXTRA_BYTES;
  for (const key of Object.keys(raw)) {
    if (key in merged || raw[key] === undefined) continue; // `in`: __proto__ ve constructor da elenir
    const size = new TextEncoder().encode(JSON.stringify([key, raw[key]])).length;
    if (size > room) continue; // şişkin bir alan, küçükleri de yanında götürmesin
    room -= size;
    merged[key] = raw[key];
  }
}

export function normalizeSave(raw) {
  const def = defaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const merged = defaultSave();
  for (const key of Object.keys(def)) if (raw[key] !== undefined) merged[key] = raw[key];
  keepExtras(merged, raw);
  merged.v = def.v;
  merged.updatedAt = ownStamp(raw.updatedAt);
  merged.gold = Math.min(GOLD_CAP, toCount(raw.gold));
  merged.maxStage = Math.max(1, Math.min(MAX_STAGE, toCount(raw.maxStage)));
  merged.dailyStreak = toCount(raw.dailyStreak);
  merged.forge = countsOf(def.forge, raw.forge);
  for (const it of FORGE_ITEMS) merged.forge[it.key] = Math.min(it.max, merged.forge[it.key]);
  merged.dna = countsOf(def.dna, raw.dna);
  merged.quests = countsOf(def.quests, raw.quests);
  merged.questsClaimed = flagsOf(raw.questsClaimed, /^[\w-]{1,40}$/);
  merged.mirrorCleared = flagsOf(raw.mirrorCleared, /^\d{1,4}_\d{1,2}$/);
  merged.bossFirstCleared = flagsOf(raw.bossFirstCleared, /^\d{1,4}$/);
  merged.adUse = { date: isDate(raw.adUse?.date) ? raw.adUse.date : '', ...countsOf(AD_LIMITS, raw.adUse) };
  merged.snapshots = {};
  for (const [lv, snap] of Object.entries(asObject(raw.snapshots))) {
    if (!/^\d{1,4}$/.test(lv) || !snap || typeof snap !== 'object') continue;
    merged.snapshots[lv] = {
      dmgLv: Math.min(forgeMax('dmg'), toCount(snap.dmgLv)), hpLv: Math.min(forgeMax('hp'), toCount(snap.hpLv)),
      skinId: isSkinLike(snap.skinId) ? snap.skinId : 0
    };
  }
  merged.skinId = isSkinLike(raw.skinId) ? raw.skinId : 0;
  /* Liste eksikse sıfırlanmaz: geçerli kostümler, başlangıç kostümü ve kuşanılan korunur. */
  merged.ownedSkins = [...new Set([0, ...uniqueIds(raw.ownedSkins, isSkinId, isSkinLike), merged.skinId])];
  merged.costumeLevels = levelsOf(raw.costumeLevels);
  /* v1.0.x kaydında bu alan yoktur: oyuncu zaten geçtiği bölümlerin rakipleriyle bölünmesin. */
  merged.seenIntros = Array.isArray(raw.seenIntros)
    ? withPassedMidBosses(uniqueIds(raw.seenIntros, isIntroId, isIdLike), merged.maxStage) : introsBehind(merged.maxStage);
  merged.shakeOn = typeof raw.shakeOn === 'boolean' ? raw.shakeOn : def.shakeOn;
  for (const key of ['hapticOn', 'musicOn', 'sfxOn']) merged[key] = raw[key] !== false;
  merged.ftueDone = !!raw.ftueDone;
  merged.runes = uniqueIds(raw.runes, id => RUNES.some(r => r.id === id), isIdLike);
  merged.masteries = uniqueIds(raw.masteries, id => MASTERY_POOL.some(m => m.id === id), isIdLike);
  if (!isIdLike(merged.ultId)) merged.ultId = null;
  if (!['low', 'med', 'high'].includes(merged.gfx)) merged.gfx = def.gfx;
  /* PvP kilidinin tek kaynağı Gerçek Ayna zaferidir; alan yalnızca onun kopyasıdır. */
  merged.pvpUnlocked = !!merged.mirrorCleared[mirrorKey(TRUE_MIRROR.level, TRUE_MIRROR.tier)];
  if (!isDate(merged.lastDailyDate)) merged.lastDailyDate = '';
  if (!isDate(merged.questDate)) merged.questDate = ''; // günü bilinmeyen sayaç bugüne sayılmaz
  resetDailyIfNeeded(merged);
  return merged;
}

/* Kaydın "ilerleme" kısmı, karşılaştırılabilir metin olarak. İki kopya buna göre aynı ya da farklı sayılır;
 * ses/grafik ayarı, kuşanılan kostüm, görülen tanıtımlar ve günlük sayaçlar fark yaratmaz. Normalleştirilmiş kayıt bekler. */
export function progressOf(s) {
  const bosses = Object.keys(s.bossFirstCleared).sort();
  const levels = SKINS.map(sk => s.costumeLevels[sk.id]);
  const unknown = Object.entries(s.costumeLevels).filter(([id, lv]) => !SKINS[id] && lv > 1); // yeni sürümün kostümleri
  return JSON.stringify([
    s.gold, s.maxStage, FORGE_ITEMS.map(it => s.forge[it.key]),
    [...s.ownedSkins].sort((a, b) => a - b), [...s.runes].sort(), [...s.masteries].sort(), s.ultId,
    Object.keys(s.mirrorCleared).filter(k => s.mirrorCleared[k]).sort(),
    Object.entries(s.snapshots).map(([lv, x]) => [lv, x.dmgLv, x.hpLv, x.skinId]),
    !!s.pvpUnlocked, s.dailyStreak,
    /* Yükseltme yokken alan hiç eklenmez: v1.0.x'in cihazda sakladığı son eşitleme metni geçerli kalır. */
    ...(levels.some(lv => lv > 1) || unknown.length ? [levels] : []), ...(unknown.length ? [unknown] : []),
    ...(bosses.length ? [{ bosses }] : []) // ilk kesim yokken metin v1.3.1 ile aynı kalır
  ]);
}
const EMPTY_PROGRESS = progressOf(defaultSave());
export function hasProgress(s) { return progressOf(s) !== EMPTY_PROGRESS; }

/* ==================== KAYIT OKUMA ==================== */
/* idb: null → henüz açılmadı, true/false → sonuç belli */
export const storageDiag = { ls: false, idb: null };
let idbInstance = null; // eski kopya okunana kadar boş kalır: okunmadan üzerine yazılmasın

/* En son yazılan kayıt kazanır; zaman damgası eşitse (çok eski sürümler) ileri bölüm kazanır. */
function newerSave(a, b) {
  if (!a || typeof a !== 'object') return b;
  if (!b || typeof b !== 'object') return a;
  const ta = stampOf(a.updatedAt), tb = stampOf(b.updatedAt);
  if (ta !== tb) return ta > tb ? a : b;
  return (b.maxStage || 1) > (a.maxStage || 1) ? b : a;
}

function readLocalSync() {
  let best = null;
  try {
    const testKey = '__kua_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    storageDiag.ls = true;
  } catch { storageDiag.ls = false; }

  for (const key of [SAVE_KEY, ...OTHER_KEYS]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) best = newerSave(best, JSON.parse(raw));
    } catch { /* bozuk kayıt: diğer anahtarlara devam et */ }
  }
  return normalizeSave(best);
}

/* Canlı bağ (live binding): diğer modüller her zaman güncel nesneyi görür. */
export let save = readLocalSync();
let saveReplaced = false;
let hydrated = false; // IndexedDB kopyası okundu (veya IndexedDB yok): `save` artık kesin

export function ensureDailyReset() { resetDailyIfNeeded(save); }

/* ==================== KAYIT YAZMA ==================== */
let notify = () => {};
export function setSaveNotifier(fn) { notify = fn; }
/* persist(true) oyuncunun tamamlanmış bir işlemidir (bölüm sonu, demirci, ödül…): bulut eşitlemesi buradan tetiklenir. */
let onSafePoint = () => {};
export function setSafePointListener(fn) { onSafePoint = fn; }

let lastPersistTime = 0;
let lastJson = save.updatedAt > 0 ? JSON.stringify(save) : '';
export function persist(showNotice = false) {
  if (sandboxBackup !== null) { // Sandbox: hiçbir kalıcı kopyaya yazılmaz
    if (showNotice) notify('⚗️ Sandbox: kalıcı kayıt kapalı');
    return;
  }
  save.gold = Number.isFinite(save.gold) ? Math.min(GOLD_CAP, save.gold) : 0;
  let json = JSON.stringify(save);
  if (json !== lastJson) { // değişmeyen kayıt "daha yeni" görünmesin
    /* Cihaz saati geri alınsa bile son yazılan kayıt her zaman en yeni damgayı taşır. */
    save.updatedAt = Math.max(Date.now(), save.updatedAt + 1);
    json = lastJson = JSON.stringify(save);
  }
  try { localStorage.setItem(SAVE_KEY, json); storageDiag.ls = true; } catch { storageDiag.ls = false; }
  if (idbInstance) {
    try { idbInstance.transaction('saves', 'readwrite').objectStore('saves').put(save, 'main'); }
    catch { reopenIDB(); }
  }
  lastPersistTime = performance.now();
  if (showNotice) {
    notify(storageDiag.ls || idbInstance ? '💾 İlerleme kaydedildi' : '⚠️ Cihaz kaydı kapalı! Ayarlar’dan kayıt kodu al.');
    onSafePoint();
  }
}

/* Savaşın ortasında yazmak kare düşürür. Dalga başı, duraklatma, yenilgi ve sayfadan çıkış zaten kaydeder; bu, yalnızca
 * tarayıcının oyunu habersiz kapattığı durum içindir. */
const BATTLE_SAVE_MS = 12000;
export function persistThrottled() {
  if (performance.now() - lastPersistTime > BATTLE_SAVE_MS) persist(false);
}

function openIDB() {
  return new Promise(resolve => {
    try {
      if (!window.indexedDB) { resolve(null); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves');
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onclose = () => { if (idbInstance === db) reopenIDB(); };
        db.onversionchange = () => db.close(); // başka sekme veritabanını siliyor veya yükseltiyor: onu bekletme
        resolve(db);
      };
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
}

/* iOS, arka planda kalan sayfanın veritabanı bağlantısını kapatır: yeniden açılmazsa ikinci kopya o oturumda bir daha yazılmazdı. */
let reopenedAt = -Infinity;
async function reopenIDB() {
  idbInstance = null; storageDiag.idb = false;
  if (performance.now() - reopenedAt < 5000) return; // açılıp hemen kapanan bağlantı döngüye girmesin
  reopenedAt = performance.now();
  const db = await openIDB();
  if (!db) return;
  idbInstance = db; storageDiag.idb = true;
  persist(false);
}

/* IndexedDB'deki kopya açılışta okunan kayıttan yeniyse onu yükler ve onReplaced çağırır.
 * Karşılaştırma açılıştaki damgayla yapılır: IndexedDB geç açılıp oyuncu bu arada savaşa
 * başlamış olsa bile (yerel kayıt silinmişse) asıl ilerleme geri gelir. */
export async function hydrateFromIDB(onReplaced) {
  const boot = { updatedAt: save.updatedAt, maxStage: save.maxStage };
  try {
    const db = await openIDB();
    storageDiag.idb = !!db;
    if (!db) return;
    const other = await new Promise((resolve, reject) => {
      const req = db.transaction('saves', 'readonly').objectStore('saves').get('main');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    idbInstance = db;
    if (!saveReplaced && other && newerSave(boot, other) === other) {
      save = normalizeSave(other);
      persist(false);
      onReplaced();
    } else if (save.updatedAt > 0) {
      persist(false);
    }
  } catch { storageDiag.idb = false; } finally { hydrated = true; }
}

/* Aynı oyun başka sekmede/pencerede ilerlediyse yeni kaydı devralır; yoksa bu sekmenin eski
 * kaydı onu ezerdi. Kayıt değiştiyse true döner. */
export function adoptNewerLocalSave() {
  if (sandboxBackup !== null) return false; // sandbox'tan çıkarken yeniden bakılır
  try {
    const other = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!other || stampOf(other.updatedAt) <= save.updatedAt) return false;
    save = normalizeSave(other);
    lastJson = JSON.stringify(save); // aynı kopya: yeniden damgalanmasın
    return true;
  } catch { return false; }
}

/* Oyuncunun isteğiyle değişen kayıt, diğer tüm kopyalardan yeni sayılır. */
function replaceSave(next, showNotice = true) {
  saveReplaced = true;
  next.updatedAt = Math.max(next.updatedAt, save.updatedAt);
  save = next;
  game.losses = 0;
  persist(showNotice);
}
/* Seçilen bulut kopyası veya admin düzenlemesi: cihazdaki tüm kopyalara yazılır. */
export function adoptSave(raw) { replaceSave(normalizeSave(raw), false); }
export function resetSave() { replaceSave(defaultSave()); }
export function exportSaveCode() { return toBase64Utf8(JSON.stringify(save)); }
/* Koddaki kaydı okur, mevcut kayda dokunmaz. Geçersiz kodda hata fırlatır. */
export function readSaveCode(code) {
  const parsed = JSON.parse(fromBase64Utf8(code));
  if (!parsed || !Number.isFinite(Number(parsed.gold)) || toCount(parsed.maxStage) < 1) throw new Error('Geçersiz kayıt');
  return normalizeSave(parsed);
}
export function loadSave(next) { replaceSave(next); }

/* ==================== GERİ ALMA YEDEĞİ ==================== */
/* Yalnızca bu cihazda, tek kopya durur. Yazılamadıysa false döner. */
export function backupSave() {
  if (sandboxBackup !== null) return false;
  try { localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: Date.now(), save })); return true; } catch { return false; }
}
/* { at, save } veya null */
export function readBackup() {
  try {
    const b = JSON.parse(localStorage.getItem(BACKUP_KEY));
    return b && b.save && typeof b.save === 'object' ? { at: toCount(b.at), save: normalizeSave(b.save) } : null;
  } catch { return null; }
}

/* ==================== KOŞU KAYDI ==================== */
/* Kart toplayan oyuncunun koşusu, sekme kapansa da sürer: { stage, picks, restStage, … }. Oyun kaydına ve buluta girmez.
 * `power`: koşu yazılırkenki satın alımlar. Kayıtla uyuşmazsa (başka sekme, bulut, kod yükleme) koşu geçersizdir; molada
 * olmadan alışveriş yapıp aynı kartlarla dönmek böylece hiçbir yoldan mümkün olmaz. */
const powerOf = s => JSON.stringify([s.forge, [...s.runes].sort(), [...s.ownedSkins].sort((a, b) => a - b), Object.entries(s.costumeLevels)]);
/* run: { stage, buffs, wave, hp, shield, … } (alanlar: game.js → checkpoint). Yazılamadıysa false döner. */
export function saveRun(run) {
  if (sandboxBackup !== null) return false;
  const { buffs, ...rest } = run;
  try {
    localStorage.setItem(RUN_KEY, JSON.stringify({ v: 1, ...rest, picks: buffs.picks, restStage: buffs.restStage, power: powerOf(save) }));
    return true;
  } catch { return false; }
}
export function clearRun() {
  if (sandboxBackup !== null) return;
  try { localStorage.removeItem(RUN_KEY); } catch { /* depolama kapalı: kayıt da yoktur */ }
}
/* Demirci molasında yapılan alışveriş koşuyu bozmaz: yeni güç damgalanır. */
export function restampRun() {
  if (sandboxBackup !== null || game.rankedMode) return; // sıralamalı koşunun molası, kenarda duran normal koşuya güç katmaz
  try {
    const run = JSON.parse(localStorage.getItem(RUN_KEY));
    if (run) localStorage.setItem(RUN_KEY, JSON.stringify({ ...run, power: powerOf(save) }));
  } catch { /* bozuk veya kapalı: koşu yok sayılır */ }
}
/* Sürdürülebilir koşu veya null. Kart çarpanları dosyadan okunmaz, kademelerden yeniden hesaplanır. */
export function readRun() {
  if (sandboxBackup !== null) return null;
  try {
    const raw = JSON.parse(localStorage.getItem(RUN_KEY));
    if (!raw || raw.v !== 1 || raw.power !== powerOf(save)) return null;
    const stage = toCount(raw.stage), buffs = freshRunBuffs();
    if (stage < 1 || stage > save.maxStage) return null;
    let cards = 0;
    for (const card of RUN_CARDS) {
      const level = Math.min(card.max, toCount(asObject(raw.picks)[card.id]));
      if (level) buffs.picks[card.id] = level;
      for (let i = 0; i < level; i++, cards++) card.apply(buffs);
    }
    buffs.restStage = toCount(raw.restStage);
    /* open: bölüm sonu ekranı açıkken çıkıldı. Sunulan kartlar saklanır: çıkıp dönerek yeni kart çekilemez. */
    const open = toCount(raw.open), offer = Array.isArray(raw.offer) ? raw.offer.filter(id => RUN_CARDS.some(c => c.id === id)).slice(0, 3) : null;
    if (!cards && !open) return null;
    const hp = Number(raw.hp), shield = Number(raw.shield);
    return {
      stage, buffs, cards, open, offer, wave: Math.max(1, Math.min(WAVES_PER_STAGE, toCount(raw.wave))),
      hp: hp > 0 && hp < 1 ? hp : 1, shield: raw.shield !== null && shield >= 0 && shield < 1000 ? shield : null, revived: !!raw.revived, breath: !!raw.breath,
      bonus: Math.min(1e6, toCount(raw.bonus)), earned: Math.min(1e7, toCount(raw.earned)), first: Math.min(1e6, toCount(raw.first)), doubled: !!raw.doubled
    };
  } catch { return null; }
}

/* ==================== SANDBOX (ADMIN TEST MODU) ==================== */
/* Açıkken gerçek kayıt JSON metni olarak burada bekler; `save` üzerindeki her şey geçicidir.
 * Bu değişken dolu olduğu sürece persist(), sekmeler arası devralma ve bulut yazması kapalıdır. */
let sandboxBackup = null;
const cheats = { god: false, oneHit: false, noCd: false };

export function isSandbox() { return sandboxBackup !== null; }
/* Hileler yalnızca sandbox içinde işler; gerçek kayda hiçbir yoldan taşınamaz. */
export function cheat(name) { return sandboxBackup !== null && cheats[name]; }
export function toggleCheat(name) { if (sandboxBackup !== null) cheats[name] = !cheats[name]; }

/* Açılamadıysa false döner: asıl kayıt hâlâ IndexedDB'den gelebilir. */
export function enterSandbox() {
  if (sandboxBackup !== null) return true;
  if (!hydrated) return false;
  persist(false); // savaşta birikip henüz yazılmamış altın da gerçek kayda geçsin
  sandboxBackup = JSON.stringify(save);
  return true;
}
export function exitSandbox() {
  if (sandboxBackup === null) return;
  save = JSON.parse(sandboxBackup);
  sandboxBackup = null;
  for (const k in cheats) cheats[k] = false;
  adoptNewerLocalSave(); // bu sırada başka sekmede ilerlendiyse
}

/* ==================== KALICI SEÇİMLER ==================== */
/* Bölüm sonu ekranı ve Ustalık ekranı aynı hakları kullanır: seçmeden çıkan oyuncu hakkını kaybetmez. */
export function pendingMasteries() {
  const earned = MASTERY_MILESTONES.filter(m => m < save.maxStage).length;
  return Math.max(0, earned - save.masteries.length);
}
/* Havuz haklardan büyüktür: seçilmemişlerin hepsi sunulur, yoksa sondakiler hiç görünmezdi. */
export function masteryChoices() { return MASTERY_POOL.filter(m => !save.masteries.includes(m.id)); }
export function pickMastery(id) {
  if (pendingMasteries() < 1 || save.masteries.includes(id)) return;
  save.masteries.push(id);
  persist(true);
}
/* Haklar geri gelir; kazanılmış ulti ve bölümler durur. */
export function resetMasteries() {
  if (!save.masteries.length) return;
  save.masteries = [];
  persist(true);
}
export function isUltPending() { return !save.ultId && save.maxStage > ULT_STAGE; }
export function pickUlt(id) {
  if (!isUltPending()) return;
  save.ultId = id;
  persist(true);
}

/* ==================== REKLAM ÖNİZLEMESİ HAKLARI ==================== */
/* kind: 'double' (bölüm bonusu 2×) | 'revive'. Gün, görevlerle aynı ileri-tarih kuralıyla yenilenir; sıralamalı modda kapalıdır. */
export function adsLeft(kind) { ensureDailyReset(); return game.rankedMode ? 0 : Math.max(0, AD_LIMITS[kind] - save.adUse[kind]); }
export function useAd(kind) {
  if (game.rankedMode || adsLeft(kind) < 1) return false;
  save.adUse[kind]++;
  return true;
}

/* ==================== HARCAMA DENGESİ ==================== */
/* Demirci ile kostümden biri neredeyse hiç alınmamışsa true: ikisi birlikte yükselince güç en hızlı artar. */
export function isSpendingSkewed() {
  let forge = 0, costume = 0;
  for (const it of FORGE_ITEMS) for (let lv = 0; lv < save.forge[it.key]; lv++) forge += forgeCost(it, lv);
  for (const { id, price } of SKINS) {
    if (save.ownedSkins.includes(id)) costume += price;
    for (let lv = 1; lv < save.costumeLevels[id]; lv++) costume += upgradeCost(id, lv);
  }
  const share = costume / (forge + costume);
  return forge + costume >= SPEND_HINT.min && (share < SPEND_HINT.low || share > SPEND_HINT.high);
}

/* ==================== ANLIK OYUN DURUMU ==================== */
/* picks: kart kimliği → alınan kademe. restStage: 2. dalgasına tam canla girilecek bölüm (Şifa Molası). */
export function freshRunBuffs() {
  return { dmg: 1, spd: 1, wide: 1, crit: 0, bonusHp: 0, bonusShield: 0, picks: {}, restStage: 0 };
}

const FX_CAPACITY = 260; // havuz bir kez ayrılır; ne kadarının kullanılacağını grafik seviyesi belirler (quality.js)
export const game = {
  mode: 'lobby', // lobby | intro | playing | mirror | paused | upgrade | ended
  isMirror: false, rankedMode: false, // rankedMode: Faz 4 sıralamalı koşu kancası (yalnızca bellekte)
  mirrorLvl: 10, mirrorTierIdx: 0, mirrorBot: null,
  mirrorLook: null, // Sandbox'ta seçilen ayna kostümü ve ultisi: { skinId, ultId } veya null
  stage: save.maxStage, wave: 1,
  earnedGold: 0, lastClearBonus: 0, firstClearGold: 0, // firstClearGold: bu zaferin ilk kesim ödülü
  offer: [], // bölüm sonunda sunulan koşu kartlarının kimlikleri
  revivedThisStage: false, doubledThisClear: false, adRunning: false, breathUsed: false, // breathUsed: Son Nefes bu bölümde harcandı
  losses: 0, // Kararlılık sayacı: yalnızca bellekte durur
  victoryT: 0, victoryDone: null, // zafer nefesi: son vuruştan sonra sonuç ekranına kalan süre ve o ekranı açan işlev
  ambient: 0, freezeTimer: 0, shakeT: 0, shakeDur: 1, shakeMag: 0, hitStop: 0, timeDebt: 0,
  combo: 0, comboT: 0, hitCount: 0, ftueHits: 0,
  enemies: [], projectiles: [], slashes: [], floats: [],
  fx: new FxPool(FX_CAPACITY),
  hazards: [], spawnQueue: [], clones: [], bolts: [],
  /* Atılmanın gölge kopyaları: sabit yuvalar sırayla yeniden kullanılır. */
  ghosts: Array.from({ length: 7 }, () => ({ x: 0, y: 0, angle: 0, walk: 0, life: 0 })),
  activeTraps: [], trapTimers: [],
  runBuffs: freshRunBuffs()
};

export function runCardCount(buffs = game.runBuffs) {
  return Object.values(buffs.picks).reduce((sum, level) => sum + level, 0);
}
/* Bu koşuda üst sınırına ulaşmamış kartlar: `level`, kart seçilince gelinecek kademedir.
 * Sıralamalı modda (rankedMode) koşu boyunca en fazla RANKED_CARD_CAP kart birikebilir. */
export function openRunCards() {
  if (game.rankedMode && runCardCount() >= RANKED_CARD_CAP) return [];
  const { picks } = game.runBuffs;
  return RUN_CARDS.map(card => {
    const c = { ...card, level: (picks[card.id] || 0) + 1 };
    if (c.id === 'crit') {
      const room = CRIT_CAP - critChance();
      c.max = Math.min(c.max, c.level - 1 + Math.ceil(room / CRIT_CARD_STEP));
      c.desc = `Bu koşuda kritik şansın +%${Math.round(Math.min(room, CRIT_CARD_STEP) * 100)} artar.`;
    }
    return c;
  }).filter(c => c.level <= c.max);
}
export function applyRunCard(card) {
  if (!card || (game.rankedMode && runCardCount() >= RANKED_CARD_CAP)) return false;
  card.apply(game.runBuffs);
  game.runBuffs.picks[card.id] = card.level;
  return true;
}

export const player = {
  x: ARENA_W / 2, y: ARENA_H / 2, r: PLAYER_R, vx: 0, vy: 0, angle: 0, walk: 0, move: 0,
  hp: 120, maxHp: 120, shield: 0, slowT: 0, combo: 0, comboReset: 0,
  atkTimer: 0, swingDur: 0, swingStart: 0, swingEnd: 0,
  charge: 0,  // özel yeteneği dolduran isabetli savuruş sayısı
  leech: LIFESTEAL.pool, // Kan Kılıcı'nın kalan can çalma hakkı (maksimum canın oranı)
  shadowT: 0, // Gölge Adımı: garantili kritik için kalan süre
  dashCd: 0, dashT: 0, dashVx: 0, dashVy: 0, spinCd: 0, spinT: 0, ultCd: 0, invuln: 0,
  kbT: 0, kbVx: 0, kbVy: 0,
  /* Yalnızca Ayna Düellosu: Zaman Çarpıtma ve yanma süreleri, önceki savuruştan beri geçen süre, son saldırı girişi parmakla mıydı. */
  warpT: 0, burnT: 0, burnDps: 0, sinceSwing: 9, touch: false
};

export const camera = { x: ARENA_W / 2, y: ARENA_H / 2 };

export const embers = Array.from({ length: 36 }, () => ({
  x: Math.random() * ARENA_W, y: Math.random() * ARENA_H,
  r: 1.5 + Math.random() * 2.5, s: 18 + Math.random() * 28
}));

export function isActive() { return game.mode === 'playing' || game.mode === 'mirror'; }

/* ==================== TÜRETİLMİŞ DEĞERLER ==================== */
/* Savaşta ve vitrinde kullanılan kostüm: kayıttaki kimliği bu sürüm tanımıyorsa (yeni sürümden gelmiş) temel kostüm. */
export function skin() { return SKINS[save.skinId] || SKINS[0]; }
export function skinLevel(id = skin().id) { return save.costumeLevels[id] || 1; }
export function ult() { return ULTS.find(u => u.id === save.ultId) || null; }
export function cdr() { return Math.max(0.45, 1 - save.forge.cdr * 0.03); }
export function maxHp() { return Math.round(forgeHp(save.forge.hp) + game.runBuffs.bonusHp); }
export function dmg() {
  return Math.round(forgeDmg(save.forge.dmg) * game.runBuffs.dmg);
}
export function spd() {
  return forgeSpd(save.forge.spd) * game.runBuffs.spd * (player.slowT > 0 ? 0.62 : 1) * (player.warpT > 0 ? WARP.move : 1);
}
export function critChance() {
  return Math.min(CRIT_CAP, forgeCrit(save.forge.crit) + game.runBuffs.crit);
}
export function goldMult() {
  return (1 + forgeGold(save.forge.gold))
    * (save.runes.includes('midas_seal') ? GOLD_BONUS : 1)
    * (save.masteries.includes('double_gold') ? GOLD_BONUS : 1);
}
/* Kararlılık yalnızca gerçek bölümlerde işler: Ayna Düellosu, Sandbox ve sıralamalı modda sayılmaz, hasarı da azalmaz. */
const resolveCounts = () => !game.isMirror && !isSandbox() && !game.rankedMode;
export function noteLoss() { if (resolveCounts()) game.losses++; }
export function undoLoss() { if (resolveCounts()) game.losses = Math.max(0, game.losses - 1); }
export function noteWin() { if (resolveCounts()) game.losses = Math.max(0, game.losses - RESOLVE.win); }
export function resetLosses() { game.losses = 0; }
export function resolveNow() { return resolveCounts() ? resolveCut(game.losses, game.stage) : 0; }
/* Ekrandaki gösterge: "🔥 Kararlılık -%14" veya boş metin. */
export function resolveText() { return resolveCounts() && game.losses >= RESOLVE.shownAt ? `🔥 Kararlılık -%${Math.round(resolveNow() * 100)}` : ''; }
/* Oyuncunun aldığı hasarın çarpanı: Kararlılık ve Demir İrade. */
export function hurtMult() {
  const cut = !save.masteries.includes('iron_will') ? 0 : game.isMirror ? DUEL.ironWillCut : IRON_WILL_CUT;
  return (1 - resolveNow()) * (1 - cut);
}
/* Her dalga ve Ayna Düellosu başında yenilenen kalkan (Kalkan Küresi + Demir İrade). */
export function waveShield() {
  return (save.runes.includes('guard_orb') ? GUARD_ORB_SHIELD : 0)
    + (save.masteries.includes('iron_will') ? IRON_WILL_SHIELD : 0);
}
