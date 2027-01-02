/* ============================================================================
 * lines.js — Hikâye paketinin ve havuzların (data/story) tek okuyucusu; oyunun dili hangisiyse onu verir: hangi söz, kime, ne zaman. Adları yerine koyar, sırası gelen sözü seçer;
 * çizmez, ekran kurmaz ve metin uydurmaz. Bir sözün söylendiğini yalnızca `speak` yazar, saklamak çağırana kalır.
 * ==========================================================================*/
import * as PACK_TR from '../data/story/paket.js';
import * as PACK_EN from '../data/story/paket-en.js';
import { CAGLAR as AGES_TR } from '../data/story/caglar.js';
import { CAGLAR as AGES_EN } from '../data/story/en/caglar.js';
import { ANILAR as RECALL_TR } from '../data/story/anilar.js';
import { ANILAR as RECALL_EN } from '../data/story/en/anilar.js';
import { LOBI as CHATS_TR } from '../data/story/lobi.js';
import { LOBI as CHATS_EN } from '../data/story/en/lobi.js';
import { BOOKS, EMBLEMS, ENDINGS, HEROES, LOBBIES, SHARDS, atHome, hearLine, lobbyOf, namesOf, oathState, phaseOf } from './core/story.js';
import { oathOf } from './core/fighter-kits.js';
import { lang, live, txt } from './core/i18n.js';

/* Aynı biçimde iki dil: dil değişince her okuma ötekinden gelir, burada kopya saklanmaz. */
const both = (tr, en) => live(() => (lang() === 'tr' ? tr : en)), pack = key => both(PACK_TR[key], PACK_EN[key]);
const BANTER = pack('BANTER'), BOSS_LINES = pack('BOSS_LINES'), SCENARIOS = pack('SCENARIOS'), SHARD_TEXTS = pack('SHARD_TEXTS'), UI = pack('UI');
export const CAGLAR = both(AGES_TR, AGES_EN), ANILAR = both(RECALL_TR, RECALL_EN), LOBI = both(CHATS_TR, CHATS_EN);

/* {OYUNCU}, {ORTAK} ve onların eski yazılışı {sen}, {sevgili}. Kahraman seçilmeden iki ad da yoktur. */
export function fill(text, save) { const n = namesOf(save), sen = n.sen || txt('lines.fill.sen'), es = n.sevgili || txt('lines.fill.es'); return text.replace(/\{(OYUNCU|ORTAK|sen|sevgili)\}/g, (_, w) => (w === 'OYUNCU' || w === 'sen' ? sen : es)); }
const roomOf = save => save.enBolum + 1; // sıradaki bölüm: evreler ve fısıltılar buna bakar
const within = (n, { minStage = 1, maxStage = 1000, stageRange: [from, to] = [minStage, maxStage] }) => n >= Math.max(from, minStage) && n <= Math.min(to, maxStage);

/* ==================== AÇILIŞ ==================== */
const OPEN = live(() => UI.openingAndCharacterSelect);
export const PROLOGUE = live(() => OPEN.prologueLines), RESET = live(() => UI.resetCycleModal), LOOPS = live(() => UI.lostLoopsWindow);
export const CHOICE = live(() => ({ title: OPEN.promptTitle, note: OPEN.promptSubtitle, name: OPEN.nameInput }));
export const heroCards = () => Object.entries(OPEN.characters).map(([id, c]) => ({ id, emblem: EMBLEMS[id], ad: c.defaultName, stil: c.title, soz: c.flavorQuote }));
export const clashText = id => OPEN.nameInput.collisionError.replaceAll('{ORTAK}', HEROES[HEROES[id].es].ad);

/* ==================== SIĞINAK ==================== */
export const lobbyText = (save, state = lobbyOf(save)) => ({ id: state, ...UI.lobbyStates[state] });
export const LOBBY_LIST = live(() => LOBBIES.map(id => [id, UI.lobbyStates[id].label]));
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
/* uzak: 500'den sonra konuşan ortak sahnede değildir; sözü adıyla ama yankı balonunda gelir. */
export const voiced = (save, lines) => { const n = namesOf(save); return lines.map(({ speaker, text }) => { const kim = VOICES[speaker] || 'anlatici', uzak = kim === 'ortak' && !atHome(save); return { kim: uzak ? 'yanki' : kim, ad: kim === 'oyuncu' ? n.sen : kim === 'ortak' ? n.sevgili : '', text: fill(text, save) }; }); };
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
/* Finalden sonra iki fısıltı susar: lanet bitmiştir ve affedenin gölgesi geri dönmüştür; söz, ekrandakini yalanlamasın. */
export function whisperOf(save, system) { const w = UI.twelveSystemsDualWhispers.systems[system], s = save.hikaye; if (s.finalSecimi && (system === 'siginak_yenilgi' || system === 'ulti' && s.finalSecimi === 'affet')) return ''; return s.kitap === 2 && !s.kopru ? w.after501 : roomOf(save) >= 300 ? w.stage300_500 : w.before300; }
const BANNERS = live(() => Object.fromEntries(BOSS_LINES.bosses.filter(b => b.mode === 'banner').map(b => [b.stage, b])));
export const BANNER_AT = Object.keys(BANNERS).map(Number), BANNER_MS = BOSS_LINES.meta.displayRules.bannerBosses.durationMs;
/* an: 'entry' | 'defeat'. 500, 750 ve 1000 sahnelidir: null */
export const bossLine = (save, n, an) => (BANNERS[n] ? { ad: BANNERS[n].name, text: fill(BANNERS[n][an], save), ms: BANNER_MS } : null);
/* Paketteki üç giysi, etkisine göre bir ultiye oturur: tek ağır kesik, dönen kesikler, zamanı durduran alan. */
const SLOT = { yargi: 0, firtina: 1, siginak: 2 }, ROBE = { tam: 'ikiliYemin', kirik: 'kirikYemin', onarilmis: 'onarilmisYemin' };
export function oathText(save, ulti, state = oathState(save)) {
  const o = oathOf(save.hikaye.seciliKarakter, state === 'tam' ? 1 : 2, ulti, state), { name, flavor } = UI.oathUltiOverlays.slots[SLOT[ulti]][ROBE[state]];
  return { yemin: o.yemin, ad: name.slice(name.indexOf(':') + 1).trim(), alt: o.alt, soz: flavor, emblem: EMBLEMS[state], golge: o.golge };
}

/* ==================== KAYIP DÖNGÜLER ==================== */
/* Kilitli kırığın yalnızca eşiği görünür; döngüsü ve sözü ekrana hiç verilmez. forced: Admin'in geçici kararı { kimlik: açık mı }, kayda girmez */
export const shardsOf = (save, forced = {}) => SHARD_TEXTS.shards.map(x => { const bolum = SHARDS[x.loopNumber], open = forced[x.id] ?? (save.hikaye.kitap === 2 && !save.hikaye.kopru && save.enBolum >= bolum); return open ? { id: x.id, open, bolum, ad: x.title, text: fill(x.excerpt, save) } : { id: x.id, open, bolum, ad: LOOPS.tabs.memories.lockedLabel.replace('{STAGE}', bolum), text: '' }; }).sort((a, b) => a.bolum - b.bolum);
/* ==================== SAHNELER ==================== */
/* story.js → SCENES'in kimliği, paketteki sahne. Finalin kapanışı 'son-<yol>' adıyla sorulur. */
const SCRIPTS = Object.freeze({ ihanet500: 'scene_500_betrayal', lobi501: 'scene_501_sanctuary_shift', yuzlesme750: 'scene_750_intro', kacis750: 'scene_750_escape', giris1000: 'scene_1000_intro', faz1000: 'scene_1000_phase2', final1000: 'scene_1000_choice' });
const CHOICE_KEY = SCRIPTS.final1000, ENDS = live(() => SCENARIOS.scenes[CHOICE_KEY].endings), WHO = { oyuncu: 'oyuncu', ortak: 'ortak', baslik: 'baslik' };
export const isStaged = id => Object.hasOwn(SCRIPTS, id) || id.startsWith('son-') && Object.hasOwn(ENDS, id.slice(4));
/* { id, title, hook, beats: [{ duration, visual, sfx, kim, ad, text, title, label }] } • sevgili: ihaneti izlemeden Taht'a varan, karşısındakini tanımaz; o zaman bossun adı gelir */
export function scriptOf(save, id, sevgili = namesOf(save).sevgili || txt('lines.scriptOf')) {
  const end = id.startsWith('son-') ? ENDS[id.slice(4)] : null, scene = end || SCENARIOS.scenes[SCRIPTS[id]], put = t => fill(t.replaceAll('{ORTAK}', sevgili), save), sen = namesOf(save).sen || txt('lines.scriptOf.sen');
  const beats = scene.beats.map(({ duration, visual, sfx, speaker, text, title = '' }) => {
    const kim = WHO[speaker] || (speaker?.includes('{ORTAK}') ? 'ortak' : speaker ? 'boss' : ''), ad = { oyuncu: sen, ortak: sevgili, baslik: '' }[speaker] ?? put(speaker || '');
    return { duration, visual, sfx, kim, ad, text: put(text), title, label: visual.endsWith('yasak_ocak_label') ? BOOKS[2].ocak : '' };
  });
  return { id, title: end ? end.subtitle : scene.title.replace(txt('lines.scriptOf.title'), ''), hook: scene.musicHook || '', beats };
}
/* Taht'ın dört kartı ve geri alınamaz uyarısı */
export const sealCards = () => ({ warning: SCENARIOS.scenes[CHOICE_KEY].warningText, cards: Object.values(ENDS).map(e => ({ id: e.id, ad: e.label, yol: e.subtitle, soz: e.cardPrompt })) });
/* Müzik dosyaları: klasör, denenecek türler ve kancanın hangi parçayı hangi yükseklikte çaldığı. Dosya sonradan eklenince kod değişmez. */
const { audio: SOUND_RULES } = SCENARIOS.meta.engineRules;
export const SCORE = Object.freeze({ dir: SOUND_RULES.musicDir.replace(/^v2/, '.'), types: SOUND_RULES.supportedExtensions, betrayal: SOUND_RULES.stage500Track, throne: SOUND_RULES.stage1000Track });
export const trackOf = hook => (!hook ? null : { id: hook.startsWith(SCORE.throne) ? SCORE.throne : hook, level: hook.endsWith('_quiet') ? 0.2 : hook.endsWith('_phase2') ? 0.6 : 0.48 });
/* Yeniden izlenebilen sahneler: yalnızca görülmüş olanlar. roll: art arda oynayan parçalar */
const REELS = { ihanet500: ['ihanet500'], lobi501: ['lobi501'], yuzlesme750: ['yuzlesme750', 'kacis750'], final1000: ['giris1000', 'faz1000', 'final1000'] };
export function replaysOf(save) {
  const { sahne, kopru, finalSecimi } = save.hikaye; if (kopru) return [];
  const list = Object.entries(REELS).filter(([id]) => sahne[id]).map(([id, roll]) => ({ id, ad: scriptOf(save, roll[0]).title, roll })); if (finalSecimi) list.push({ id: `son-${finalSecimi}`, ad: ENDS[finalSecimi].subtitle, roll: [`son-${finalSecimi}`] });
  return list;
}

/* ==================== SON MÜHÜR ==================== */
export function sealShelf(save) {
  const mine = save.hikaye.finalSecimi, { sonMuhurShelf } = UI; if (!mine) return null;
  return { title: sonMuhurShelf.title, items: Object.keys(ENDINGS).map(id => ({ id, on: id === mine, ad: ENDS[id].shelfReward.name, yol: ENDS[id].subtitle, badge: id === mine ? sonMuhurShelf.unlockedBadge : sonMuhurShelf.lockedBadge, text: id === mine ? ENDS[id].shelfReward.lore : sonMuhurShelf.lockedDescription })) };
}
