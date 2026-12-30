/* ============================================================================
 * lines.js — Hikâye paketinin (data/story/paket.js) tek okuyucusu: hangi söz, kime, ne zaman. Adları yerine koyar, sırası gelen sözü seçer;
 * çizmez, ekran kurmaz ve metin uydurmaz. Bir sözün söylendiğini yalnızca `speak` yazar, saklamak çağırana kalır.
 * ==========================================================================*/
import { BANTER, BOSS_LINES, SCENARIOS, SHARD_TEXTS, UI } from '../data/story/paket.js';
import { LOBI } from '../data/story/lobi.js';
import { EMBLEMS, ENDINGS, HEROES, LOBBIES, SHARDS, hearLine, lobbyOf, namesOf, oathState, phaseOf } from './core/story.js';
import { oathOf } from './core/fighter-kits.js';

/* {OYUNCU}, {ORTAK} ve onların eski yazılışı {sen}, {sevgili}. Kahraman seçilmeden iki ad da yoktur. */
export function fill(text, save) { const n = namesOf(save), sen = n.sen || 'Sen', es = n.sevgili || 'Ortağın'; return text.replace(/\{(OYUNCU|ORTAK|sen|sevgili)\}/g, (_, w) => (w === 'OYUNCU' || w === 'sen' ? sen : es)); }
const roomOf = save => save.enBolum + 1; // sıradaki bölüm: evreler ve fısıltılar buna bakar
const within = (n, { minStage = 1, maxStage = 1000, stageRange: [from, to] = [minStage, maxStage] }) => n >= Math.max(from, minStage) && n <= Math.min(to, maxStage);

/* ==================== AÇILIŞ ==================== */
const { openingAndCharacterSelect: OPEN, resetCycleModal, lostLoopsWindow, sonMuhurShelf } = UI;
export const PROLOGUE = OPEN.prologueLines, RESET = resetCycleModal, LOOPS = lostLoopsWindow;
export const CHOICE = Object.freeze({ title: OPEN.promptTitle, note: OPEN.promptSubtitle, name: OPEN.nameInput });
export const heroCards = () => Object.entries(OPEN.characters).map(([id, c]) => ({ id, emblem: EMBLEMS[id], ad: c.defaultName, stil: c.title, simge: c.emblemName, ne: c.styleSummary, soz: c.flavorQuote }));
export const clashText = id => OPEN.nameInput.collisionError.replaceAll('{ORTAK}', HEROES[HEROES[id].es].ad);

/* ==================== SIĞINAK ==================== */
export const lobbyText = (save, state = lobbyOf(save)) => ({ id: state, ...UI.lobbyStates[state] });
export const LOBBY_LIST = LOBBIES.map(id => [id, UI.lobbyStates[id].label]);
const PHASE = ['evre_1_sicak', 'evre_2_surcme', 'evre_3_veda'], VOICES = { oyuncu: 'oyuncu', ortak: 'ortak', yanki: 'yanki', sen: 'oyuncu', sevgili: 'ortak' };
/* an: 'demirci' | 'kostum' | 'yenilgi' | 'ayna' | '' (boşta). Dönen: sırası gelebilecek sözler; havuz yoksa [] */
export function banterPool(save, an = '') {
  const s = save.hikaye, n = Math.min(roomOf(save), 1000); if (!s.seciliKarakter || s.kopru) return [];
  if (s.finalSecimi) return an ? [] : BANTER.postEndingLobbyLines[s.lobiDurumu] || [];
  if (s.kitap === 2) return an ? [] : Object.values(BANTER.phases.evre_4_bos_siginak.subPhases).filter(p => within(n, p)).flatMap(p => p.entries).filter(x => within(n, x));
  const evre = phaseOf(save), { triggers } = BANTER.phases[PHASE[evre - 1]];
  if (an) return triggers[an] || LOBI.filter(x => x.evre === evre && x.an === an).map(x => ({ id: x.id, lines: x.satir.map(([speaker, text]) => ({ speaker, text })) })); // pakette bu anın sözü yoksa önceki dilimin sözü
  const last = (triggers.son_esik_450_499 || []).filter(x => within(n, x) && !s.sohbet.duyulan.includes(x.id)); // eşiğin sözleri bir kez ve ötekilerden önce
  return last.length ? last : [...triggers.bosta || [], ...BANTER.characterSpecific_1_499[s.seciliKarakter === 'alaz' ? 'player_alaz_partner_sera' : 'player_sera_partner_alaz']];
}
export const voiced = (save, lines) => { const n = namesOf(save); return lines.map(({ speaker, text }) => { const kim = VOICES[speaker] || 'anlatici'; return { kim, ad: kim === 'oyuncu' ? n.sen : kim === 'ortak' ? n.sevgili : '', text: fill(text, save) }; }); };
/* Söylenecek sözü seçer ve söylendi yazar; konuşma sırası değilse null. Tetikleyici beklemez, boşta söz için aradaki odalar geçmiş olmalıdır. */
export function speak(save, an = '', rnd = Math.random) {
  const { duyulan, kalan } = save.hikaye.sohbet; let pool = banterPool(save, an); if (!pool.length) { if (!an) return null; an = ''; pool = banterPool(save); }
  if (!an && kalan > 0 || !pool.length) return null;
  const fresh = pool.filter(x => !duyulan.includes(x.id)), from = fresh.length ? fresh : pool, x = from[Math.floor(rnd() * from.length)], [least, most] = BANTER.meta.rules.idleStageCooldown;
  hearLine(save, x.id, pool.map(p => p.id), least + Math.floor(rnd() * (most - least + 1))); return { id: x.id, lines: voiced(save, x.lines) };
}
/* Yenilgi kartının sözü. Birinci Kitap'ta teselliyi sığınakta ortak verir; finalden sonra laneti anan söz söylenmez. */
export const wakeText = (save, rnd = Math.random) => (save.hikaye.kitap === 2 && !save.hikaye.kopru && !save.hikaye.finalSecimi ? UI.defeatWakeup_501Plus[Math.floor(rnd() * UI.defeatWakeup_501Plus.length)] : '');

/* ==================== FISILTI, BOSS, YEMİN ==================== */
export const WHISPERS = Object.keys(UI.twelveSystemsDualWhispers.systems);
export function whisperOf(save, system) { const w = UI.twelveSystemsDualWhispers.systems[system], s = save.hikaye; return s.kitap === 2 && !s.kopru ? w.after501 : roomOf(save) >= 300 ? w.stage300_500 : w.before300; }
const BANNERS = Object.freeze(Object.fromEntries(BOSS_LINES.bosses.filter(b => b.mode === 'banner').map(b => [b.stage, b])));
export const BANNER_AT = Object.keys(BANNERS).map(Number), BANNER_MS = BOSS_LINES.meta.displayRules.bannerBosses.durationMs;
/* an: 'entry' | 'defeat'. 500, 750 ve 1000 sahnelidir: null */
export const bossLine = (save, n, an) => (BANNERS[n] ? { ad: BANNERS[n].name, text: fill(BANNERS[n][an], save), ms: BANNER_MS } : null);
/* Paketteki üç giysi, etkisine göre bir ultiye oturur: tek ağır kesik, dönen kesikler, zamanı durduran alan. */
const SLOT = { yargi: 0, firtina: 1, siginak: 2 }, ROBE = { tam: 'ikiliYemin', kirik: 'kirikYemin', onarilmis: 'onarilmisYemin' };
export function oathText(save, ulti, state = oathState(save)) {
  const o = oathOf(save.hikaye.seciliKarakter, state === 'tam' ? 1 : 2, ulti, state), { name, flavor } = UI.oathUltiOverlays.slots[SLOT[ulti]][ROBE[state]];
  return { yemin: o.yemin, ad: name.slice(name.indexOf(':') + 1).trim(), alt: o.alt, soz: flavor, emblem: EMBLEMS[state], golge: o.golge };
}

/* ==================== KAYIP DÖNGÜLER, SON MÜHÜR ==================== */
/* Kilitli kırığın yalnızca eşiği görünür; döngüsü ve sözü ekrana hiç verilmez. */
export const shardsOf = save => SHARD_TEXTS.shards.map(x => { const bolum = SHARDS[x.loopNumber], open = save.hikaye.kitap === 2 && !save.hikaye.kopru && save.enBolum >= bolum; return open ? { id: x.id, open, bolum, ad: x.title, text: fill(x.excerpt, save) } : { id: x.id, open, bolum, ad: LOOPS.tabs.memories.lockedLabel.replace('{STAGE}', bolum), text: '' }; }).sort((a, b) => a.bolum - b.bolum);
const REPLAYS = { ihanet500: 'scene_500_betrayal', lobi501: 'scene_501_sanctuary_shift', yuzlesme750: 'scene_750_intro', final1000: 'scene_1000_intro' };
/* Yeniden izlenebilen sahneler: yalnızca bir kez izlenmiş olanlar. */
export const replaysOf = save => Object.entries(REPLAYS).filter(([id]) => save.hikaye.sahne[id] && !(id === 'ihanet500' && save.hikaye.kopru)).map(([id, key]) => ({ id, ad: SCENARIOS.scenes[key].title.replace(' (Giriş)', '') }));
export function sealShelf(save) {
  const mine = save.hikaye.finalSecimi; if (!mine) return null;
  const ends = SCENARIOS.scenes.scene_1000_choice.endings;
  return { title: sonMuhurShelf.title, items: Object.keys(ENDINGS).map(id => ({ id, on: id === mine, ad: ends[id].shelfReward.name, yol: ends[id].subtitle, badge: id === mine ? sonMuhurShelf.unlockedBadge : sonMuhurShelf.lockedBadge, text: id === mine ? ends[id].shelfReward.lore : sonMuhurShelf.lockedDescription })) };
}
