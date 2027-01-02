/* ============================================================================
 * feats.js — Başarımlar ve kazandırdıkları unvanlar. Her başarım kayıttan okunur: koşulu bir sayı ile hedefidir, savaşın veya bir sayfanın
 * ona haber vermesi gerekmez. Görünmemesi gereken (İkinci Kitap, Sonsuz Çember, gizli) adını ve koşulunu söylemez: '???'.
 * ==========================================================================*/
import { COSTUMES } from './costumes.js';
import { CORE, MAX_LEVEL } from './forge.js';
import { BADGES } from './record.js';
import { ENDINGS, SHARDS, getVisibleProgressionCap } from './story.js';
import { txt } from './i18n.js';

/* kitap: 2 ikinci kitabın, 3 Sonsuz Çember'in sırrıdır; o aşama açılana kadar maskeli kalır */
export const GROUPS = Object.freeze({
  yol: Object.freeze({ get ad() { return txt('feats.yol.ad'); }, ico: 'yol' }), savas: Object.freeze({ get ad() { return txt('feats.savas.ad'); }, ico: 'kilic' }), gelisim: Object.freeze({ get ad() { return txt('feats.gelisim.ad'); }, ico: 'ors' }),
  cember: Object.freeze({ get ad() { return txt('feats.cember.ad'); }, ico: 'sonsuz', kitap: 3 }), gizli: Object.freeze({ get ad() { return txt('feats.gizli.ad'); }, ico: 'kilit' })
});
const most = o => Math.max(0, ...Object.values(o)), least = o => Math.min(...Object.values(o)), count = list => list.filter(Boolean).length;
const road = n => s => [s.enBolum, n], tally = (k, n) => s => [s.sicil[k], n], wave = (k, n) => s => [s.sonsuz[k], n];
export const memoriesOf = save => Object.values(SHARDS).filter(n => save.enBolum >= n).length, MEMORIES = Object.keys(SHARDS).length;
/* Bilek Karnesi eşiği: alışkanlık yüzdesi, yeterince oda görülmüşse */
const WRIST = 25, habit = (id, n) => ({ hikaye: { dna } }) => [dna.ornek < WRIST ? 0 : Math.round(dna[id] * 100), n];

/* Adı, koşulunun sözü ve unvanının adı sözlüktedir (feats.<kimlik>). grup • puan • olc(kayıt): [şimdi, hedef] • sayi: koşulun sözündeki sayı • unvan: kimliği, okuyan [kimlik, ad] görür • kitap: hangi kitabın sırrı • gizli: kazanılana kadar hiç söylenmez */
const feats = list => Object.freeze(Object.fromEntries(list.map(([id, grup, puan, olc, { unvan, sayi, ...more } = {}]) => [id, Object.freeze({
  grup, puan, olc, get ad() { return txt(`feats.${id}.ad`); }, get ne() { return txt(`feats.${id}.ne`, { sayi }); }, get unvan() { return unvan && [unvan, txt(`feats.${id}.unvan`)]; }, ...more
})])));
export const FEATS = feats([
  ['ilkKapi', 'yol', 5, road(10)],
  ['cukur', 'yol', 15, road(100), { unvan: 'cukurdan' }],
  ['yariYol', 'yol', 20, road(250)],
  ['kapi500', 'yol', 40, road(500), { kitap: 2, unvan: 'kirikYeminli' }],
  ['yuzlesme', 'yol', 45, road(750), { kitap: 2 }],
  ['taht', 'yol', 60, road(1000), { kitap: 2, unvan: 'tahtYargici' }],
  ['anilar', 'yol', 40, s => [memoriesOf(s), MEMORIES], { kitap: 2 }],
  ['muhur', 'yol', 50, s => [s.hikaye.finalSecimi ? 1 : 0, 1], { kitap: 2 }],

  ['lekesiz1', 'savas', 5, tally('lekesiz', 1)],
  ['lekesiz10', 'savas', 15, tally('lekesiz', 10)],
  ['lekesiz50', 'savas', 35, tally('lekesiz', 50)],
  ['devLekesiz', 'savas', 40, tally('buyukLekesiz', 1), { unvan: 'ciziksiz' }],
  ['pasif5', 'savas', 10, tally('pasif', 5)],
  ['tehlike25', 'savas', 25, tally('siyrilma', 25), { unvan: 'kulYuruyen' }],
  ['ayna1', 'savas', 10, tally('ayna', 1), { unvan: 'sircaKiran' }],
  ['ayna25', 'savas', 30, tally('ayna', 25)],
  ['seri25', 'savas', 20, tally('enSeri', 25)],
  ['dev10', 'savas', 30, tally('buyuk', 10)],

  ['demir10', 'gelisim', 5, s => [most(s.demirci.seviye), 10]],
  ['demirTam', 'gelisim', 20, s => [least(s.demirci.seviye), CORE], { sayi: CORE }],
  ['yuvalar', 'gelisim', 10, s => [count(s.runler.yuva), 3]],
  ['gardirop', 'gelisim', 25, s => [count(Object.values(s.kostum.seviye)), Object.keys(COSTUMES).length]],
  ['gunler', 'gelisim', 20, s => [s.gunluk.toplam, 30]],
  ['yasakOcak', 'gelisim', 25, s => [most(s.kirilim.kademe), 1], { kitap: 2, unvan: 'korDemirci' }],
  ['ocakDip', 'gelisim', 45, s => [most(s.demirci.seviye), MAX_LEVEL], { kitap: 2, sayi: MAX_LEVEL }],
  ['uyanis', 'gelisim', 25, s => [most(s.kostum.uyanis), 1], { kitap: 2 }],
  ['asim', 'gelisim', 25, s => [most(s.runler.asim), 1], { kitap: 2 }],
  ['yeminEvrimi', 'gelisim', 30, s => [most(s.ulti.yemin), 1], { kitap: 2 }],

  ['tas1', 'cember', 15, s => [s.sonsuz.tas ? 1 : 0, 1], { kitap: 3 }],
  ['dalga25', 'cember', 25, wave('sonsuzEnYuksekDalga', 25), { kitap: 3 }],
  ['dalga50', 'cember', 45, wave('sonsuzEnYuksekDalga', 50), { kitap: 3, unvan: 'sonsuzluk' }],
  ['dalga100', 'cember', 80, wave('sonsuzEnYuksekDalga', 100), { kitap: 3, unvan: 'hiclikKiran' }],
  ['tassiz30', 'cember', 60, wave('muhurTasiCakmadanEnYuksekDalga', 30), { kitap: 3 }],

  ['yalniz', 'gizli', 20, s => [s.hikaye.yalnizUlti ? 1 : 0, 1], { kitap: 2, gizli: true }],
  ['bitirici500', 'gizli', 20, tally('bitirici', 500), { gizli: true, unvan: 'sonSoz' }],
  ['kacis200', 'gizli', 25, tally('kacis', 200), { gizli: true }],
  ['bilekRuzgar', 'gizli', 20, habit('atilSikligi', 70), { gizli: true, unvan: 'gumusRuzgar' }],
  ['bilekSogukkan', 'gizli', 25, habit('tehlikeRefleksi', 80), { gizli: true, unvan: 'sogukKan' }],
  ['bilekZincir', 'gizli', 20, habit('komboDisiplini', 85), { gizli: true }],
  ['uzunGece', 'gizli', 25, tally('sure', 36000), { gizli: true }]
]);
export const FEAT_IDS = Object.freeze(Object.keys(FEATS));
export const MASK = '???';
/* Unvan rafının başarımdan gelen satırları: { kimlik: { ad, basarim } } */
export const FEAT_TITLES = Object.freeze(Object.fromEntries(FEAT_IDS.filter(id => FEATS[id].unvan).map(id => [FEATS[id].unvan[0], Object.freeze({ get ad() { return FEATS[id].unvan[1]; }, basarim: id })])));

/* ==================== GÖRÜNÜRLÜK ==================== */
const stageOf = save => { const { kademe, sonsuz } = getVisibleProgressionCap(save); return sonsuz ? 3 : Math.min(2, kademe); };
export const hasFeat = (save, id) => save.sicil.acik.includes(id);
/* Başarımın sırrı bu kayıtta açık mı: kazanılmış olsa bile aşaması gelmeden söylenmez */
export const featShown = (save, id) => { const { kitap = 1, gizli } = FEATS[id]; return stageOf(save) >= kitap && (!gizli || hasFeat(save, id)); };
export const groupShown = (save, g) => stageOf(save) >= (GROUPS[g].kitap || 1);
/* Ekranın okuduğu satır; maskeli olanda ad, koşul ve ilerleme hiç bulunmaz. */
export function featView(save, id) {
  const f = FEATS[id], done = hasFeat(save, id); if (!featShown(save, id)) return { id, ad: MASK, ne: f.gizli ? txt('feats.featView.ne') : txt('feats.featView.ne.2'), puan: 0, done: false, now: 0, of: 0, unvan: '', gizli: true };
  const [now, of] = f.olc(save), ending = id === 'muhur' && done && ENDINGS[save.hikaye.finalSecimi]; return { id, ad: ending ? `${f.ad}: ${ending.son}` : f.ad, ne: f.ne, puan: f.puan, done, now: Math.min(now, of), of, unvan: f.unvan?.[1] || '', gizli: false };
}
export const scoreOf = save => save.sicil.acik.reduce((sum, id) => sum + FEATS[id].puan, 0);

/* ==================== KAZANIM ==================== */
const reached = (save, id) => { const { kitap = 1, olc } = FEATS[id]; if (stageOf(save) < kitap) return false; const [now, of] = olc(save); return now >= of; };
/* Koşulu dolanları açar; bir kez kazanılan geri alınmaz. Dönen: şimdi açılanların kimlikleri */
export function earnFeats(save) { const fresh = FEAT_IDS.filter(id => !hasFeat(save, id) && reached(save, id)); if (fresh.length) save.sicil.acik = FEAT_IDS.filter(id => hasFeat(save, id) || fresh.includes(id)); return fresh; }
/* Admin'in aç-kapası. Koşulu dolmuş olan, kapatılsa da sıradaki kayıtta yeniden açılır. */
export function setFeat(save, id, on) { if (!Object.hasOwn(FEATS, id)) return false; save.sicil.acik = FEAT_IDS.filter(x => (x === id ? on : hasFeat(save, x))); cleanBadges(save, save.sicil.rozet); return true; }

/* ==================== ÖNE ÇIKAN ROZETLER ==================== */
/* Rozet, kazanılmış başarımdır; yalnızca kartta görünür, güç vermez. Dolu yuvaya konan rozet başka yuvadaysa ikisi yer değiştirir. id '': yuvayı boşaltır */
export function setBadge(save, slot, id) {
  const r = save.sicil.rozet; if (!(slot in r) || (id && !hasFeat(save, id))) return false; if (r[slot] === id) return false; const from = id ? r.indexOf(id) : -1; if (from >= 0) r[from] = r[slot]; r[slot] = id; return true;
}
/* En çok puan verenler, büyükten küçüğe */
export const bestBadges = save => [...save.sicil.acik].sort((a, b) => FEATS[b].puan - FEATS[a].puan).slice(0, BADGES);
export function fillBadges(save) { const best = bestBadges(save), r = save.sicil.rozet, next = r.map((_, i) => best[i] || ''); if (next.every((id, i) => id === r[i])) return false; save.sicil.rozet = next; return true; }
/* Rozetin madeni puanındandır: 0 tunç • 1 gümüş • 2 altın • 3 tutulma */
export const badgeRank = id => { const { puan } = FEATS[id]; return puan >= 45 ? 3 : puan >= 30 ? 2 : puan >= 20 ? 1 : 0; };
/* Onarım: kazanılmamış ve yinelenen rozet yuvasını boşaltır, yeri değişmez. */
export function cleanBadges(save, raw) { const seen = new Set(); save.sicil.rozet = Array.from({ length: BADGES }, (_, i) => { const id = Array.isArray(raw) ? raw[i] : ''; if (typeof id !== 'string' || !hasFeat(save, id) || seen.has(id)) return ''; seen.add(id); return id; }); }
/* Onarım: tanınmayan ve bu kayıtta aşaması gelmemiş başarım düşer. Sicili yeni kurulan kayda hak ettikleri sessizce verilir. */
export function cleanFeats(save, raw) { const list = raw?.acik; if (Array.isArray(list)) save.sicil.acik = FEAT_IDS.filter(id => list.includes(id) && stageOf(save) >= (FEATS[id].kitap || 1)); else if (!raw) earnFeats(save); }
