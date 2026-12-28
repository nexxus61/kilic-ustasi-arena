/* ============================================================================
 * state.js — Kalıcı kayıt (localStorage + IndexedDB + window.name yedeği) ve
 * anlık oyun durumu. Yalnızca veri modüllerini ve fx.js'i import eder; DOM'a dokunmaz.
 * ==========================================================================*/
import {
  ARENA_W, ARENA_H, MAX_STAGE, SKINS, FORGE_ITEMS, RUNES, MASTERY_MILESTONES, MASTERY_POOL, ULTS, ULT_STAGE,
  TRUE_MIRROR, GUARD_ORB_SHIELD, IRON_WILL_SHIELD, IRON_WILL_CUT, CRIT_CAP, RESOLVE, LIFESTEAL, WARP, DUEL,
  forgeCrit, forgeDmg, forgeHp, forgeSpd, mirrorKey, resolveCut
} from './data.js';
import { levelsOf } from './costumes.js';
import { isIntroId, introsBehind, withPassedMidBosses } from './intros.js';
import { FxPool } from './fx.js';

/* ==================== KAYIT ANAHTARLARI ==================== */
const SAVE_KEY = 'kilic_ustasi_final_v1';
/* Daha önceki tek dosyalık sürümlerin anahtarları: yalnızca okunur, en güncel kayıt seçilir. */
const OTHER_KEYS = ['kilic_ustasi_arena_save_v2', 'kilic_ustasi_arena_v200'];
const WIN_PREFIX = 'KUA_SAVE_V2:';
const IDB_NAME = 'KilicUstasiArenaDB';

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
export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function defaultSave() {
  return {
    v: 3,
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
    dna: { attacks: 0, dashes: 0, spins: 0 },
    pvpUnlocked: false,
    ftueDone: false,
    seenIntros: [], // görülen rakip/boss/tuzak tanıtımları
    gfx: 'high',
    shakeOn: true,
    hapticOn: true,
    musicOn: true,
    sfxOn: true,
    dailyStreak: 0, // toplam alınan günlük ödül; gün kaçırılınca sıfırlanmaz
    lastDailyDate: '',
    questDate: todayStr(),
    quests: { kills: 0, stages: 0, combo: 0 },
    questsClaimed: {}
  };
}

function resetDailyIfNeeded(obj) {
  const t = todayStr();
  if (obj.questDate !== t) {
    obj.questDate = t;
    obj.quests = { kills: 0, stages: 0, combo: 0 };
    obj.questsClaimed = {};
  }
}

/* Bozuk/elle değiştirilmiş alanlar oyuna NaN veya var olmayan içerik sokmasın. */
function toCount(v) { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0; }
const asObject = v => (v && typeof v === 'object' ? v : {});
const isSkinId = id => Number.isInteger(id) && id >= 0 && id < SKINS.length;
function uniqueValid(list, isValid) { return Array.isArray(list) ? [...new Set(list.filter(isValid))] : []; }
function countsOf(shape, raw) {
  const out = {};
  for (const key of Object.keys(shape)) out[key] = toCount(asObject(raw)[key]);
  return out;
}

export function normalizeSave(raw) {
  const def = defaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const merged = Object.assign(defaultSave(), raw);
  merged.v = def.v;
  merged.updatedAt = toCount(raw.updatedAt);
  merged.gold = toCount(raw.gold);
  merged.maxStage = Math.max(1, Math.min(MAX_STAGE, toCount(raw.maxStage)));
  merged.dailyStreak = toCount(raw.dailyStreak);
  merged.forge = countsOf(def.forge, raw.forge);
  for (const it of FORGE_ITEMS) merged.forge[it.key] = Math.min(it.max, merged.forge[it.key]);
  merged.dna = countsOf(def.dna, raw.dna);
  merged.quests = countsOf(def.quests, raw.quests);
  merged.questsClaimed = { ...asObject(raw.questsClaimed) };
  merged.mirrorCleared = { ...asObject(raw.mirrorCleared) };
  merged.snapshots = {};
  for (const [lv, snap] of Object.entries(asObject(raw.snapshots))) {
    if (!snap || typeof snap !== 'object') continue;
    merged.snapshots[lv] = {
      dmgLv: toCount(snap.dmgLv), hpLv: toCount(snap.hpLv), skinId: isSkinId(snap.skinId) ? snap.skinId : 0
    };
  }
  merged.skinId = isSkinId(raw.skinId) ? raw.skinId : 0;
  /* Liste eksikse sıfırlanmaz: geçerli kostümler, başlangıç kostümü ve kuşanılan korunur. */
  merged.ownedSkins = [...new Set([0, ...uniqueValid(raw.ownedSkins, isSkinId), merged.skinId])];
  merged.costumeLevels = levelsOf(raw.costumeLevels);
  /* v1.0.x kaydında bu alan yoktur: oyuncu zaten geçtiği bölümlerin rakipleriyle bölünmesin. */
  merged.seenIntros = Array.isArray(raw.seenIntros)
    ? withPassedMidBosses(uniqueValid(raw.seenIntros, isIntroId), merged.maxStage) : introsBehind(merged.maxStage);
  merged.shakeOn = raw.shakeOn !== false;
  merged.hapticOn = raw.hapticOn !== false;
  merged.runes = uniqueValid(raw.runes, id => RUNES.some(r => r.id === id));
  merged.masteries = uniqueValid(raw.masteries, id => MASTERY_POOL.some(m => m.id === id));
  if (!ULTS.some(u => u.id === merged.ultId)) merged.ultId = null;
  if (!['low', 'med', 'high'].includes(merged.gfx)) merged.gfx = def.gfx;
  /* PvP kilidinin tek koşulu Gerçek Ayna zaferidir. */
  if (merged.mirrorCleared[mirrorKey(TRUE_MIRROR.level, TRUE_MIRROR.tier)]) merged.pvpUnlocked = true;
  resetDailyIfNeeded(merged);
  return merged;
}

/* Kaydın "ilerleme" kısmı, karşılaştırılabilir metin olarak. İki kopya buna göre aynı ya da farklı sayılır;
 * ses/grafik ayarı, kuşanılan kostüm, görülen tanıtımlar ve günlük sayaçlar fark yaratmaz. Normalleştirilmiş kayıt bekler. */
export function progressOf(s) {
  const levels = SKINS.map(sk => s.costumeLevels[sk.id]);
  return JSON.stringify([
    s.gold, s.maxStage, FORGE_ITEMS.map(it => s.forge[it.key]),
    [...s.ownedSkins].sort((a, b) => a - b), [...s.runes].sort(), [...s.masteries].sort(), s.ultId,
    Object.keys(s.mirrorCleared).filter(k => s.mirrorCleared[k]).sort(),
    Object.entries(s.snapshots).map(([lv, x]) => [lv, x.dmgLv, x.hpLv, x.skinId]),
    !!s.pvpUnlocked, s.dailyStreak,
    /* Yükseltme yokken alan hiç eklenmez: v1.0.x'in cihazda sakladığı son eşitleme metni geçerli kalır. */
    ...(levels.some(lv => lv > 1) ? [levels] : [])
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
  const ta = a.updatedAt || 0, tb = b.updatedAt || 0;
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
  try {
    if (typeof window.name === 'string' && window.name.startsWith(WIN_PREFIX)) {
      best = newerSave(best, JSON.parse(window.name.slice(WIN_PREFIX.length)));
    }
  } catch { /* yok say */ }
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
    if (showNotice) notify('🧪 Sandbox: kalıcı kayıt kapalı');
    return;
  }
  if (!Number.isFinite(save.gold)) save.gold = 0;
  let json = JSON.stringify(save);
  if (json !== lastJson) { // değişmeyen kayıt "daha yeni" görünmesin
    /* Cihaz saati geri alınsa bile son yazılan kayıt her zaman en yeni damgayı taşır. */
    save.updatedAt = Math.max(Date.now(), save.updatedAt + 1);
    json = lastJson = JSON.stringify(save);
  }
  try { localStorage.setItem(SAVE_KEY, json); storageDiag.ls = true; } catch { storageDiag.ls = false; }
  try { window.name = WIN_PREFIX + json; } catch { /* yok say */ }
  if (idbInstance) {
    try { idbInstance.transaction('saves', 'readwrite').objectStore('saves').put(save, 'main'); }
    catch { storageDiag.idb = false; }
  }
  lastPersistTime = performance.now();
  if (showNotice) {
    notify(storageDiag.ls || idbInstance ? '💾 İlerleme kaydedildi' : '⚠️ Cihaz kaydı kapalı! Ayarlar’dan kayıt kodu al.');
    onSafePoint();
  }
}

export function persistThrottled() {
  if (performance.now() - lastPersistTime > 1800) persist(false);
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
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch { resolve(null); }
  });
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
    if (!other || toCount(other.updatedAt) <= save.updatedAt) return false;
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
/* Geçersiz kodda hata fırlatır; mevcut kayda dokunmaz. */
export function importSaveCode(code) {
  const parsed = JSON.parse(fromBase64Utf8(code));
  if (!parsed || !Number.isFinite(Number(parsed.gold)) || toCount(parsed.maxStage) < 1) throw new Error('Geçersiz kayıt');
  replaceSave(normalizeSave(parsed));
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
export function masteryChoices() {
  return MASTERY_POOL.filter(m => !save.masteries.includes(m.id)).slice(0, 3);
}
export function pickMastery(id) {
  if (pendingMasteries() < 1 || save.masteries.includes(id)) return;
  save.masteries.push(id);
  persist(true);
}
export function isUltPending() { return !save.ultId && save.maxStage > ULT_STAGE; }
export function pickUlt(id) {
  if (!isUltPending()) return;
  save.ultId = id;
  persist(true);
}

/* ==================== ANLIK OYUN DURUMU ==================== */
/* picks: kart kimliği → alınan kademe. restStage: 2. dalgasına tam canla girilecek bölüm (Şifa Molası). */
export function freshRunBuffs() {
  return { dmg: 1, spd: 1, wide: 1, crit: 0, bonusHp: 0, bonusShield: 0, picks: {}, restStage: 0 };
}

const FX_CAPACITY = 260; // havuz bir kez ayrılır; grafik ayarı bunun ne kadarının kullanılacağını belirler
export const game = {
  mode: 'lobby', // lobby | intro | playing | mirror | paused | upgrade | ended
  isMirror: false, mirrorLvl: 10, mirrorTierIdx: 0, mirrorBot: null,
  mirrorLook: null, // Sandbox'ta seçilen ayna kostümü ve ultisi: { skinId, ultId } veya null
  stage: save.maxStage, wave: 1,
  earnedGold: 0, lastClearBonus: 0,
  revivedThisStage: false, doubledThisClear: false, adRunning: false,
  losses: 0, // Kararlılık sayacı: yalnızca bellekte durur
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

export const player = {
  x: ARENA_W / 2, y: ARENA_H / 2, r: 18, vx: 0, vy: 0, angle: 0, walk: 0, move: 0,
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
export function skin() { return SKINS[save.skinId] || SKINS[0]; }
export function skinLevel(id = save.skinId) { return save.costumeLevels[id] || 1; }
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
  return 1 + save.forge.gold * 0.12
    + (save.runes.includes('midas_seal') ? 0.25 : 0)
    + (save.masteries.includes('double_gold') ? 0.25 : 0);
}
/* Kararlılık yalnızca gerçek bölümlerde işler: Ayna Düellosu ve Sandbox sayılmaz, hasarı da azalmaz. */
const resolveCounts = () => !game.isMirror && !isSandbox();
export function noteLoss() { if (resolveCounts()) game.losses++; }
export function undoLoss() { if (resolveCounts()) game.losses = Math.max(0, game.losses - 1); }
export function noteWin() { if (resolveCounts()) game.losses = Math.max(0, game.losses - RESOLVE.win); }
export function resetLosses() { game.losses = 0; }
export function resolveNow() { return resolveCounts() ? resolveCut(game.losses) : 0; }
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
const GFX_PROFILES = {
  /* maxParticles, FX_CAPACITY'yi aşamaz. */
  low:  { maxDpr: 1.0, pMult: 0.35, glow: false, embers: 10, maxParticles: 80 },
  med:  { maxDpr: 1.5, pMult: 0.65, glow: true,  embers: 22, maxParticles: 160 },
  high: { maxDpr: 2.0, pMult: 1.0,  glow: true,  embers: 36, maxParticles: 260 }
};
const GFX_ORDER = ['low', 'med', 'high'];
/* Kare hızı düşünce game.js'in geçici olarak indiği kademe sayısı. Oyuncunun ayarı değişmez, kayda girmez. */
let gfxDrop = 0;
export function gfxProfile() { return GFX_PROFILES[GFX_ORDER[Math.max(0, GFX_ORDER.indexOf(save.gfx) - gfxDrop)]]; }
export function dropGfx(steps) { gfxDrop = steps; }
