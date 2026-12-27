/* ============================================================================
 * state.js — Kalıcı kayıt (localStorage + IndexedDB + window.name yedeği) ve
 * anlık oyun durumu. Yalnızca data.js'i import eder; DOM'a dokunmaz.
 * ==========================================================================*/
import {
  ARENA_W, ARENA_H, MAX_STAGE, SKINS, FORGE_ITEMS, TRUE_MIRROR,
  GUARD_ORB_SHIELD, IRON_WILL_SHIELD, mirrorKey
} from './data.js';

/* ==================== KAYIT ANAHTARLARI ==================== */
export const SAVE_KEY = 'kilic_ustasi_final_v1';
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
    lastPlayedStage: 1,
    skinId: 0,
    ownedSkins: [0],
    forge: { dmg: 0, hp: 0, spd: 0, crit: 0, regen: 0, gold: 0, cdr: 0 },
    runes: [],
    masteries: [],
    ultId: null,
    snapshots: {},
    mirrorCleared: {},
    dna: { attacks: 0, dashes: 0, spins: 0 },
    pvpUnlocked: false,
    ftueDone: false,
    gfx: 'high',
    musicOn: true,
    sfxOn: true,
    dailyStreak: 0,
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

function toLevel(v) { return Math.max(0, Math.floor(Number(v) || 0)); }

function normalizeSave(raw) {
  const def = defaultSave();
  if (!raw || typeof raw !== 'object') return def;
  const merged = Object.assign(defaultSave(), raw);
  merged.forge = Object.assign(def.forge, raw.forge || {});
  merged.dna = Object.assign(def.dna, raw.dna || {});
  merged.quests = Object.assign(def.quests, raw.quests || {});
  merged.questsClaimed = Object.assign({}, raw.questsClaimed || {});
  merged.snapshots = {};
  for (const [lv, snap] of Object.entries(raw.snapshots || {})) {
    if (!snap || typeof snap !== 'object') continue;
    merged.snapshots[lv] = {
      dmgLv: toLevel(snap.dmgLv), hpLv: toLevel(snap.hpLv), skinId: SKINS[snap.skinId] ? snap.skinId : 0
    };
  }
  for (const it of FORGE_ITEMS) merged.forge[it.key] = Math.min(it.max, toLevel(merged.forge[it.key]));
  merged.mirrorCleared = Object.assign({}, raw.mirrorCleared || {});
  if (!Array.isArray(merged.ownedSkins) || !merged.ownedSkins.includes(0)) merged.ownedSkins = [0];
  if (!Array.isArray(merged.runes)) merged.runes = [];
  if (!Array.isArray(merged.masteries)) merged.masteries = [];
  if (typeof merged.skinId !== 'number' || !SKINS[merged.skinId]) merged.skinId = 0;
  if (!['low', 'med', 'high'].includes(merged.gfx)) merged.gfx = 'high';
  merged.maxStage = Math.max(1, Math.min(MAX_STAGE, Math.floor(Number(merged.maxStage) || 1)));
  merged.gold = Math.max(0, Math.floor(Number(merged.gold) || 0));
  if (!Number.isFinite(merged.gold)) merged.gold = 0;
  /* PvP kilidinin tek koşulu Gerçek Ayna zaferidir. */
  if (merged.mirrorCleared[mirrorKey(TRUE_MIRROR.level, TRUE_MIRROR.tier)]) merged.pvpUnlocked = true;
  resetDailyIfNeeded(merged);
  return merged;
}

/* ==================== KAYIT OKUMA ==================== */
export const storageDiag = { ls: false, idb: false };
let idbInstance = null;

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
  } catch (e) { storageDiag.ls = false; }

  for (const key of [SAVE_KEY, ...OTHER_KEYS]) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) best = newerSave(best, JSON.parse(raw));
    } catch (e) { /* bozuk kayıt: diğer anahtarlara devam et */ }
  }
  try {
    if (typeof window.name === 'string' && window.name.startsWith(WIN_PREFIX)) {
      best = newerSave(best, JSON.parse(window.name.slice(WIN_PREFIX.length)));
    }
  } catch (e) { /* yok say */ }
  return normalizeSave(best);
}

/* Canlı bağ (live binding): diğer modüller her zaman güncel nesneyi görür. */
export let save = readLocalSync();
let saveReplaced = false;

export function ensureDailyReset() { resetDailyIfNeeded(save); }

/* ==================== KAYIT YAZMA ==================== */
let notify = () => {};
export function setSaveNotifier(fn) { notify = fn; }

let lastPersistTime = 0;
export function persist(showNotice = false) {
  if (!Number.isFinite(save.gold)) save.gold = 0;
  save.updatedAt = Date.now();
  const json = JSON.stringify(save);
  try { localStorage.setItem(SAVE_KEY, json); storageDiag.ls = true; } catch (e) { storageDiag.ls = false; }
  try { window.name = WIN_PREFIX + json; } catch (e) { /* yok say */ }
  if (idbInstance) {
    try { idbInstance.transaction('saves', 'readwrite').objectStore('saves').put(JSON.parse(json), 'main'); }
    catch (e) { /* yok say */ }
  }
  lastPersistTime = performance.now();
  if (showNotice) notify('💾 İlerleme kaydedildi');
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
      req.onsuccess = () => { storageDiag.idb = true; idbInstance = req.result; resolve(req.result); };
      req.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
}

/* IndexedDB'deki kopya daha ileriyse onu yükler; kayıt değiştiyse onReplaced çağrılır. */
export async function hydrateFromIDB(onReplaced) {
  const db = await openIDB();
  if (!db) return;
  try {
    const req = db.transaction('saves', 'readonly').objectStore('saves').get('main');
    req.onsuccess = () => {
      if (saveReplaced || game.mode !== 'lobby') return;
      const other = req.result;
      if (other && ((other.updatedAt || 0) > (save.updatedAt || 0) || (other.maxStage || 1) > (save.maxStage || 1))) {
        save = normalizeSave(other);
        persist(false);
        onReplaced();
      } else if (save.updatedAt > 0) {
        persist(false);
      }
    };
  } catch (e) { /* yok say */ }
}

export function resetSave() {
  saveReplaced = true;
  save = defaultSave();
  persist(true);
}
export function exportSaveCode() { return toBase64Utf8(JSON.stringify(save)); }
/* Geçersiz kodda hata fırlatır; mevcut kayda dokunmaz. */
export function importSaveCode(code) {
  const parsed = JSON.parse(fromBase64Utf8(code));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Geçersiz kayıt');
  saveReplaced = true;
  save = normalizeSave(parsed);
  persist(true);
}

/* ==================== ANLIK OYUN DURUMU ==================== */
export function freshRunBuffs() {
  return { dmg: 1, spd: 1, wide: 1, crit: 0, spinDmg: 1, bonusHp: 0, bonusShield: 0 };
}

export const game = {
  mode: 'lobby', // lobby | playing | mirror | paused | upgrade | ended
  isMirror: false, mirrorLvl: 10, mirrorTierIdx: 0, mirrorBot: null,
  stage: save.maxStage, wave: 1,
  earnedGold: 0, lastClearBonus: 0,
  revivedThisStage: false, doubledThisClear: false, adRunning: false,
  ambient: 0, freezeTimer: 0, shakeT: 0, shakeMag: 0,
  combo: 0, comboT: 0, hitCount: 0, ftueHits: 0,
  enemies: [], projectiles: [], slashes: [], particles: [], floats: [],
  hazards: [], spawnQueue: [], clones: [], bolts: [],
  activeTraps: [], trapTimers: [],
  runBuffs: freshRunBuffs()
};

export const player = {
  x: ARENA_W / 2, y: ARENA_H / 2, r: 18, vx: 0, vy: 0, angle: 0, walk: 0,
  hp: 120, maxHp: 120, shield: 0, slowT: 0, combo: 0, comboReset: 0,
  atkTimer: 0, swingDur: 0, swingStart: 0, swingEnd: 0,
  dashCd: 0, dashT: 0, dashVx: 0, dashVy: 0, spinCd: 0, spinT: 0, ultCd: 0, invuln: 0,
  kbT: 0, kbVx: 0, kbVy: 0
};

export const camera = { x: ARENA_W / 2, y: ARENA_H / 2 };

export const embers = Array.from({ length: 36 }, () => ({
  x: Math.random() * ARENA_W, y: Math.random() * ARENA_H,
  r: 1.5 + Math.random() * 2.5, s: 18 + Math.random() * 28
}));

export function isActive() { return game.mode === 'playing' || game.mode === 'mirror'; }

/* ==================== TÜRETİLMİŞ DEĞERLER ==================== */
export function skin() { return SKINS[save.skinId] || SKINS[0]; }
export function cdr() { return Math.max(0.45, 1 - save.forge.cdr * 0.03); }
export function maxHp() { return Math.round(115 + save.forge.hp * 24 + game.runBuffs.bonusHp); }
export function dmg() {
  return Math.round((22 + save.forge.dmg * 4.2) * (1 + save.forge.dmg * 0.04) * game.runBuffs.dmg);
}
export function spd() {
  return (250 + save.forge.spd * 9.5) * game.runBuffs.spd * (player.slowT > 0 ? 0.62 : 1);
}
export function critChance() {
  return Math.min(0.85, 0.08 + save.forge.crit * 0.03 + game.runBuffs.crit);
}
export function goldMult() {
  return 1 + save.forge.gold * 0.12
    + (save.runes.includes('midas_seal') ? 0.25 : 0)
    + (save.masteries.includes('double_gold') ? 0.25 : 0);
}
/* Her dalga başında yenilenen kalkan (Kalkan Küresi + Demir İrade). */
export function waveShield() {
  return (save.runes.includes('guard_orb') ? GUARD_ORB_SHIELD : 0)
    + (save.masteries.includes('iron_will') ? IRON_WILL_SHIELD : 0);
}
export function gfxProfile() {
  if (save.gfx === 'low') return { maxDpr: 1.0, pMult: 0.35, glow: false, embers: 10, maxParticles: 60 };
  if (save.gfx === 'med') return { maxDpr: 1.5, pMult: 0.65, glow: true, embers: 22, maxParticles: 100 };
  return { maxDpr: 2.0, pMult: 1.0, glow: true, embers: 36, maxParticles: 150 };
}
