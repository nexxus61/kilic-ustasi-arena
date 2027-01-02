/* ============================================================================
 * moment.js — Savaşın anlık kopyası: dalganın ortasında çıkan oyuncu aynı yerde, aynı canla, aynı rakiplerin karşısına döner. Dünya düz veriye iner:
 * tabloya giden bağlar (rakibin kim olduğu, hamlesi, okun sahibi) adıyla yazılır, açılırken yeniden bağlanır. Aynı andan süren iki savaş bir adım bile ayrılmaz.
 * Takım yazılmaz: kopya, o anki takımla kurulmuş taze bir savaşın üstüne açılır. Yalnızca Sonsuz Çember kullanır.
 * ==========================================================================*/
import { ROLES, TRAPS } from './tuning.js';
import { createRandom } from './geometry.js';
import { createEnemy } from './enemies.js';
import { refit } from './combat.js';
import { HAZARDS } from './hazards.js';
import { FIELDS } from './fields.js';
import { STATUS } from './status.js';
import { TRAITS } from './traits.js';
import { rearm } from './void.js';

const own = o => Object.freeze(o);
export const MOMENT = 1; // kopyanın biçimi; savaşın alanlarının anlamı değişince artar, eski kopya o zaman açılmaz ve dalga baştan başlar
/* Kopyanın taşıyabileceği en çok parça: bozuk veya elle yazılmış kayıt savaşı boğamaz. */
const MOST = own({ rakip: 90, ok: 240, alan: 8, muhur: 60, kure: 8 });
const WORLD = own(['wave', 'phase', 'phaseT', 'time', 'ids', 'blows', 'dice', 'gap', 'slow', 'slowAt', 'helped', 'loot', 'gold', 'healed', 'entry', 'run', 'hunt', 'landed']);
const STATES = own(['spawn', 'roam', 'windup', 'strike', 'recover', 'stagger', 'hop', 'dead']), ACTS = own(['free', 'swing', 'dash', 'spin', 'ulti', 'hurt']);
const copy = v => JSON.parse(JSON.stringify(v)), isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
/* Ekranın yazdığı geçici alanlar (dx_) ve tablolara giden bağlar dışındaki her şey */
const plain = (o, ...links) => Object.fromEntries(Object.entries(o).filter(([k, v]) => !k.endsWith('_') && !links.includes(k) && v !== undefined));
/* Aynı biçimli satırlar: alan adları bir kez yazılır. Otuz rakiplik dalga böyle birkaç kilobayta sığar. */
function pack(rows) { const ad = [...new Set(rows.flatMap(r => Object.keys(r)))]; return { ad, sira: rows.map(r => ad.map(k => r[k] ?? null)) }; }
const unpack = t => t.sira.map(row => Object.fromEntries(t.ad.map((k, i) => [k, row[i]])));
const moveOf = e => Object.keys(e.cfg.moves || {}).find(k => e.cfg.moves[k] === e.move) || '';
/* Takımın kimliği: dönene kadar kostüm, ulti veya rün değiştiyse yarım kalan savuruş ve sayaçlar o takıma uymaz. */
const kitMark = kit => [kit.costume?.id, kit.ulti?.id, kit.pasif?.is, kit.swing.length, ...(kit.runes || []), ...(kit.charms || []), ...Object.keys(kit.embers || {})].map(x => x ?? '').join();

/* ==================== YAZMA ==================== */
/* Yalnızca süren dalgada: temizlenmiş dalga zaten sayılmıştır, düşen kahramanın anı yoktur. Dönen: düz veri veya null */
export function takeMoment(w) {
  const h = w.hero, hz = w.hazard, room = w.plan.rooms[w.room]; if (w.phase !== 'intro' && w.phase !== 'fight' || h.hp <= 0) return null;
  return copy({
    v: MOMENT, dalga: room.bolum, zar: w.random.mark(), haber: w.news.length > 0, dunya: Object.fromEntries(WORLD.map(k => [k, w[k]])), iz: w.iz, sayac: w.tally, hafiza: w.memo, takim: kitMark(h.kit),
    kahraman: plain(h, 'kit'), rakip: pack(w.enemies.map(e => ({ ...plain(e, 'cfg', 'move'), hamle: moveOf(e) }))),
    ok: w.arrows.map(({ owner, ...a }) => ({ ...plain(a), sahip: owner.id, kim: w.enemies.includes(owner) ? null : { role: owner.role, x: owner.x, y: owner.y, force: owner.force } })), // atan düşmüş olabilir: darbesi yine onundur
    tuzak: w.traps.map(({ kind, state, t, wait, blast, struck }) => ({ kind, state, t, wait, blast, struck })), alan: w.fields, muhur: w.seals, kure: w.orbs,
    tehlike: hz && { zar: hz.R.mark(), k: hz.k, wait: hz.wait, trail: hz.trail, past: hz.past, trailT: hz.trailT, isabet: hz.isabet, siyrilma: hz.siyrilma, kusursuz: hz.kusursuz, z: hz.z && { ...plain(hz.z, 'c', 'struck'), struck: [...hz.z.struck] } }
  });
}

/* ==================== DENETİM ==================== */
/* Her sayı sonlu, her söz kısa olmalı; gizli alan adı geçmez. */
function sound(v, deep = 0) {
  if (v === null || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'string') return v.length <= 200;
  if (deep > 8 || typeof v !== 'object') return false;
  const keys = Object.keys(v); return keys.length <= 400 && !keys.includes('__proto__') && keys.every(k => sound(v[k], deep + 1));
}
const flat = (o, ...rest) => Object.entries(o).every(([k, v]) => rest.includes(k) || v === null || typeof v === 'number' || typeof v === 'boolean'); // metin olarak yazılmış bir sayı toplanınca savaşı bozar
const few = (list, most) => Array.isArray(list) && list.length <= most && list.every(isObject);
function fits(e) {
  const cfg = Object.hasOwn(ROLES, e.role ?? '') ? ROLES[e.role] : null; if (!cfg || cfg.duel || !STATES.includes(e.state) || !(e.hpMax > 0) || !(e.hp <= e.hpMax) || !flat(e, 'role', 'state', 'sign', 'trait', 'last', 'hamle', 'shape', 'tags') || e.trait && !Object.hasOwn(TRAITS, e.trait) || !isObject(e.tags) || Object.keys(e.tags).some(id => !Object.hasOwn(STATUS, id))) return false;
  return ['x', 'y', 'r', 't', 'time', 'hp', 'poise', 'id'].every(k => typeof e[k] === 'number') && (!(e.state === 'strike' || e.state === 'windup' && e.locked) || isObject(e.shape)); // kilitli hamlenin alanı olmalı
}
/* raw: kayıttan gelen • dalga: koşunun sıradaki dalgası. Dönen: temiz bir kopya veya null; yarım anlaşılan kopya hiç açılmaz. */
export function cleanMoment(raw, dalga) {
  if (!isObject(raw) || raw.v !== MOMENT || raw.dalga !== dalga || !sound(raw)) return null;
  const { dunya, kahraman: h, rakip, tuzak, tehlike, iz, sayac, hafiza } = raw, whole = isObject(rakip) && Array.isArray(rakip.ad) && rakip.ad.every(k => typeof k === 'string') && Array.isArray(rakip.sira) && rakip.sira.length <= MOST.rakip && rakip.sira.every(r => Array.isArray(r) && r.length === rakip.ad.length);
  if (!isObject(dunya) || !WORLD.every(k => k === 'phase' ? ['intro', 'fight'].includes(dunya[k]) : typeof dunya[k] === 'number') || !isObject(h) || !flat(h, 'act') || !ACTS.includes(h.act) || !(h.hp > 0 && h.hp <= h.hpMax) || typeof h.x !== 'number' || typeof h.y !== 'number') return null;
  if (!whole || !unpack(rakip).every(fits) || ![iz, sayac, hafiza].every(isObject) || !Number.isInteger(raw.zar) || typeof raw.takim !== 'string') return null;
  if (!few(raw.ok, MOST.ok) || !few(raw.alan, MOST.alan) || !few(raw.muhur, MOST.muhur) || !few(raw.kure, MOST.kure) || !few(tuzak, 12) || raw.alan.some(f => !Object.hasOwn(FIELDS, f.kind ?? '')) || raw.muhur.some(s => !isObject(s.shape)) || tuzak.some(t => !Object.hasOwn(TRAPS, t.kind ?? ''))) return null;
  if (tehlike !== null && (!isObject(tehlike) || !Number.isInteger(tehlike.zar) || tehlike.z && (!Object.hasOwn(HAZARDS, tehlike.z.id ?? '') || !few(tehlike.z.shapes, 12) || !tehlike.z.shapes.length || !Array.isArray(tehlike.z.struck)))) return null;
  return copy(raw);
}
/* Ekranın söyleyeceği: canın payı ve ayakta kalan rakipler */
export const momentOf = an => ({ can: an.kahraman.hp / an.kahraman.hpMax, rakip: unpack(an.rakip).filter(e => e.state !== 'dead').length });

/* ==================== AÇMA ==================== */
/* w: aynı dalga için taze kurulmuş savaş (battle.js → createBattle). Dönen: açıldı mı; açılmadıysa dalga baştan oynanır. */
export function openMoment(w, raw) {
  const room = w.plan.rooms[w.room], an = cleanMoment(raw, room.bolum), h = w.hero; if (!an || an.tuzak.length !== w.traps.length || an.tuzak.some((t, i) => t.kind !== w.traps[i].kind) || !an.tehlike !== !w.hazard) return false;
  Object.assign(w, an.dunya); w.iz = an.iz; Object.assign(w.tally, an.sayac); if (!an.haber) w.news.length = 0; // dalganın başında verilen kalkan ikinci kez verilmesin
  const same = an.takim === kitMark(h.kit); Object.assign(h, an.kahraman);
  if (same) for (const [id, kept] of Object.entries(an.hafiza)) { if (w.memo[id]) Object.assign(w.memo[id], kept); } else Object.assign(h, { act: h.act === 'hurt' ? 'hurt' : 'free', t: 0, step: 0, chain: 0, guise: 0, yuk: 0, reap: false });
  if (w.plan.sonsuz) rearm(w); else refit(h, h.kit); // takım büyüdüyse can ve kalkan payıyla taşınır
  const { ids } = w; w.enemies = unpack(an.rakip).map(({ hamle, ...row }) => { const cfg = ROLES[row.role].boss && room.chief || ROLES[row.role], e = createEnemy(w, row.role, row.x, row.y, row.gold, cfg); Object.assign(e, row); if (Object.hasOwn(cfg.moves || {}, hamle)) e.move = cfg.moves[hamle]; return e; }); w.ids = ids;
  const by = Object.fromEntries(w.enemies.map(e => [e.id, e])); w.arrows = an.ok.map(({ sahip, kim, ...a }) => ({ ...a, owner: by[sahip] || { id: sahip, state: 'dead', role: '', x: a.x, y: a.y, force: 1, ...kim } }));
  an.tuzak.forEach((t, i) => Object.assign(w.traps[i], t)); w.fields = an.alan; w.seals = an.muhur; w.orbs = an.kure;
  if (an.tehlike) { const { zar, z, ...rest } = an.tehlike; Object.assign(w.hazard, rest, { R: createRandom(zar), z: z && { ...z, c: HAZARDS[z.id], struck: new Set(z.struck) } }); }
  w.random = createRandom(an.zar); return true;
}
