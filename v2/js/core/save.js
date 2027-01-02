/* ============================================================================
 * save.js — v2 kaydının içi: yol, altın, Kırık, Demirci, Ustalık, rünler, tılsımlar, ulti, Ayna Düellosu, kostümler, günlük görevler, Vitrin, hikâye, sicil, reklam hakları ve antrenman sonuçları. Depolamayı bilmez, saate bakmaz.
 * Bozuk alan yalnızca kendisi onarılır; eski şemadan gelen ilerleme taşınır.
 * ==========================================================================*/
import { TRAITS } from './traits.js';
import { LEVELS, ROLES, TRAPS, TRIALS } from './tuning.js';
import { MAX_LEVEL, PARTS, STAMP_AT, WEIGHTS, freshForge, worthOf } from './forge.js';
import { BRANCHES, BRANCH_MAX, GATES, freshMastery, isRule, pointsOf, spentPoints, takeBack } from './mastery.js';
import { ELEMENTS, activeRunes, freshRunes, isElement } from './runes.js';
import { CHARMS, activeCharms, freshCharms, isCharm } from './charms.js';
import { RANK, ULTIS, freshUlti, isUlti, ultiLock } from './ulti.js';
import { GOLD_CAP, cleanOwned, passed } from './unlock.js';
import { freshDuel, tierCount, tierOpensAt } from './duel.js';
import { COSTUMES, FIRST, STEPS, freshCostumes, isCostume, wearCostume } from './costumes.js';
import { cleanDaily, freshDaily } from './daily.js';
import { cleanShowcase, freshShowcase } from './showcase.js';
import { cleanLook } from './outfits.js';
import { advanceStory, cleanStory, freshStory } from './story.js';
import { cleanAwake } from './awaken.js';
import { learn } from './dna.js';
import { cleanEmbers, freshEmbers } from './embers.js';
import { cleanEndless, freshEndless } from './endless.js';
import { cleanRecord, freshRecord } from './record.js';
import { cleanBadges, cleanFeats } from './feats.js';
import { cleanAds, freshAds } from './ads.js';
import { cleanGoods, freshGoods, setFrame } from './goods.js';
import { HAZARD_IDS } from './hazards.js';
import { OPEN, actOf, isBoss, lastAct } from './road.js';
import { isLang, txt } from './i18n.js';

export const SCHEMA = 14; // 1: boş iskelet • 2: yalnızca antrenman sonuçları • 3: yol, altın ve Demirci • 4: Ustalık • 5: rünler, tılsımlar, ulti ve Kırık • 6: Ayna Düellosu, Kostümler, Günlük Görevler, Vitrin • 7: hikâye • 8: 1000 bölümlük yol ve Yasak Ocak (şema 7'yi bilen sürüm 100'den ilerisini kırpardı) • 9: 110 seviyelik Demirci, Uyanış Katmanı ve Savaş DNA'sı • 10: parçaya verilen altın ve günün gerçek başlangıcı • 11: 750 ve 1000'in savaş içi sahneleri • 12: Sonsuz Çember • 13: sekiz alışkanlık, sicil, başarımlar ve ödüllü reklam hakları • 14: her rün tek yuvada, Mağaza'dan alınanlar ve kozmetik kostüm yuvası
const OLDER = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];  // ilerlemesi taşınan eski şemalar
/* Şema 9'un Demirci fiyatları: o kayıtlar parçaya ne verdiğini yazmıyordu. Bugünkü fiyatla doldurulsaydı sökmek altın basardı. */
const PAID9 = level => { let sum = 0; for (let l = 0; l < level; l++) sum += l < 20 ? 12 + 5 * l : l < 60 ? 160 + 21 * (l - 20) : 1000 + 30 * (l - 60); return sum; };
const DAYS = 1e6; // gün sayısının üst sınırı

const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const whole = (v, max) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
export const recordKey = (trial, level) => `${trial}_${level}`;
const KEYS = Object.keys(TRIALS).flatMap(t => Object.keys(LEVELS).map(l => [recordKey(t, l), TRIALS[t].rooms.length]));

export function freshSave(now = 0, { kurucu = false } = {}) {
  return { v: SCHEMA, basladi: whole(now, Number.MAX_SAFE_INTEGER), kurucu: kurucu === true, altin: 0, enBolum: 0, kosu: null, demirci: freshForge(), ustalik: freshMastery(), runler: freshRunes(), tilsim: freshCharms(), ulti: freshUlti(), kirik: 0, ayna: freshDuel(), kostum: freshCostumes(), gunluk: freshDaily(), vitrin: freshShowcase(), hikaye: freshStory(), kirilim: freshEmbers(), sonsuz: freshEndless(), sicil: freshRecord(), reklam: freshAds(), magaza: freshGoods(), tanidik: [], deneme: {} };
}
/* Oyuncunun seçtiği dil (dilTercihi). Seçim yapılmadıkça alan hiç yoktur: eski kayıt da, cihazın diliyle oynayan da onarılmış sayılmaz. */
const keepLang = (save, raw) => { if (isLang(raw?.dilTercihi)) save.dilTercihi = raw.dilTercihi; return save; };
/* "Baştan başlat": yalnızca Kurucu bayrağı, Mağaza'dan alınanlar ve dil tercihi kalır. */
export function resetSave(old, now = 0) { const save = freshSave(now, { kurucu: old?.kurucu }); save.magaza = cleanGoods(old?.magaza); return keepLang(save, old); }

/* { durum, save, sorunlar } • durum: 'yeni' | 'tamam' | 'onarildi' | 'yukseldi' | 'ileri'
 * 'ileri': kaydı daha yeni bir sürüm yazmış. Yorumlanmaz; çağıran üstüne yazmamalıdır. */
export function openSave(raw, now = 0) {
  if (!isObject(raw)) return { durum: 'yeni', save: freshSave(now), sorunlar: [] };
  if (Number.isInteger(raw.v) && raw.v > SCHEMA) return { durum: 'ileri', save: freshSave(now), sorunlar: [] };
  if (raw.v !== SCHEMA && !OLDER.includes(raw.v)) return { durum: 'yeni', save: resetSave(raw, now), sorunlar: [] };
  const save = keepLang(freshSave(raw.basladi, { kurucu: raw.kurucu }), raw);
  save.magaza = cleanGoods(raw.magaza); // çerçeve, Vitrin ve kostüm sahipliği buna bakar: en başta
  for (const [key, rooms] of KEYS) {
    const r = isObject(raw.deneme) ? raw.deneme[key] : undefined;
    if (isObject(r)) save.deneme[key] = { oda: whole(r.oda, rooms), sure: whole(r.sure, 1e9), kac: whole(r.kac, 1e6) };
  }
  if (raw.v >= 3) {
    save.altin = whole(raw.altin, GOLD_CAP); save.enBolum = whole(raw.enBolum, OPEN);
    const d = isObject(raw.demirci) ? raw.demirci : {}, level = isObject(d.seviye) ? d.seviye : {}, gave = isObject(d.odenen) ? d.odenen : {}, stamp = isObject(d.damga) ? d.damga : {};
    for (const p of Object.keys(PARTS)) {
      save.demirci.seviye[p] = whole(level[p], MAX_LEVEL);
      if (save.demirci.seviye[p] >= STAMP_AT && PARTS[p].damga.some(s => s.id === stamp[p])) save.demirci.damga[p] = stamp[p];
      const n = save.demirci.seviye[p]; save.demirci.odenen[p] = raw.v < 10 ? PAID9(n) : !n ? 0 : typeof gave[p] === 'number' ? whole(gave[p], GOLD_CAP) : worthOf(n);
    }
    if (typeof d.agirlik === 'string' && Object.hasOwn(WEIGHTS, d.agirlik)) save.demirci.agirlik = d.agirlik;
    if (Array.isArray(raw.tanidik)) save.tanidik = [...Object.keys(ROLES), ...Object.keys(TRAPS), ...Object.keys(TRAITS), ...HAZARD_IDS].filter(r => raw.tanidik.includes(r));
    if (isObject(raw.kosu)) {
      const bolum = whole(raw.kosu.bolum, OPEN), can = typeof raw.kosu.can === 'number' && raw.kosu.can > 0 ? Math.min(1, raw.kosu.can) : 0;
      if (bolum && can && actOf(bolum) <= lastAct(save.enBolum) && bolum <= save.enBolum + 1) save.kosu = { bolum, can };
    }
  }
  if (raw.v >= 4 && isObject(raw.ustalik)) {
    const { puan, secim } = raw.ustalik;
    for (const b of BRANCHES) {
      save.ustalik.puan[b] = whole(isObject(puan) ? puan[b] : 0, BRANCH_MAX);
      const list = isObject(secim) && Array.isArray(secim[b]) ? secim[b] : [];
      save.ustalik.secim[b] = GATES.map((_, i) => (isRule(b, i, list[i]) ? list[i] : ''));
    }
    if (spentPoints(save.ustalik) > pointsOf(save.enBolum)) takeBack(save); // kazanılmamış puan: hepsi elde kalır, seçimler durur
  }
  if (raw.v >= 5) {
    const r = isObject(raw.runler) ? raw.runler : {}, slots = Array.isArray(r.yuva) ? r.yuva : [];
    save.runler.acik = cleanOwned(save, ELEMENTS, r.acik);
    save.runler.yuva = save.runler.yuva.map((_, i) => (isElement(slots[i]) ? slots[i] : ''));
    save.runler.yuva = activeRunes(save); // kapalı yuva, açılmamış element ve ikinci kopya boşalır
    const c = isObject(raw.tilsim) ? raw.tilsim : {}, holes = Array.isArray(c.yuva) ? c.yuva : [];
    save.tilsim.acik = cleanOwned(save, CHARMS, c.acik);
    save.tilsim.yuva = save.tilsim.yuva.map((_, i) => (isCharm(holes[i]) ? holes[i] : ''));
    save.tilsim.yuva = activeCharms(save);
    const u = isObject(raw.ulti) ? raw.ulti : {}; save.kirik = whole(raw.kirik, GOLD_CAP);
    save.ulti.acik = cleanOwned(save, ULTIS, u.acik);
    if (isUlti(u.secili) && !ultiLock(save, u.secili)) save.ulti.secili = u.secili;
    for (const id of Object.keys(ULTIS)) if (!ultiLock(save, id)) for (const k of ['altin', 'kirik']) save.ulti[k][id] = whole(isObject(u[k]) ? u[k][id] : 0, RANK[k].max); // senin olmayan ulti basamaksızdır
  }
  if (raw.v >= 6) {
    const a = isObject(raw.ayna) ? raw.ayna : {}; let open = 0; while (open < tierCount() && passed(save) >= tierOpensAt(open)) open++;
    save.ayna = { gecti: whole(a.gecti, open), gun: whole(a.gun, DAYS), an: whole(a.an, Number.MAX_SAFE_INTEGER), bugun: [], kac: whole(a.kac, 1e6) }; // açılmamış kademe geçilmiş sayılmaz
    if (Array.isArray(a.bugun)) for (let i = 0; i < save.ayna.gecti; i++) if (a.bugun.includes(i)) save.ayna.bugun.push(i);
    const k = isObject(raw.kostum) ? raw.kostum : {}, steps = isObject(k.seviye) ? k.seviye : {};
    for (const id of Object.keys(COSTUMES)) save.kostum.seviye[id] = Math.max(id === FIRST ? 1 : 0, whole(steps[id], STEPS.max));
    if (isCostume(k.secili)) wearCostume(save, k.secili); // senin olmayan giyilmez, ilki kalır
    save.gunluk = cleanDaily(isObject(raw.gunluk) ? raw.gunluk : {});
  }
  if (raw.v >= 7) cleanStory(save, raw.hikaye);
  if (raw.v >= 8) cleanEmbers(save, raw.kirilim);
  if (raw.v >= 9) cleanAwake(save, raw); // kitaba, kostüme, rüne ve ultiye bakar: en son
  if (raw.v >= 12) cleanEndless(save, raw.sonsuz); // final seçimine bakar
  const sicil = raw.v >= 13 && isObject(raw.sicil) ? raw.sicil : null; if (raw.v >= 3) { cleanRecord(save, sicil); cleanFeats(save, sicil); cleanBadges(save, sicil?.rozet); setFrame(save, sicil?.cerceve); } // başarımlar yukarıdakilerin hepsinden okunur
  if (raw.v >= 13) cleanAds(save, raw.reklam);
  if (raw.v >= 6) cleanLook(save, isObject(raw.kostum) ? raw.kostum.gorunum : null, raw.v < 14 && raw.vitrin?.giysi === true);
  if (raw.v >= 6) cleanShowcase(save, isObject(raw.vitrin) ? raw.vitrin : {}); // yola, Ayna'ya, görevlere, başarımlara ve final seçimine bakar
  if (raw.v !== SCHEMA) return { durum: 'yukseldi', save, sorunlar: [] };
  const sorunlar = sameData(save, raw) ? [] : [txt('save.openSave.sorunlar.0')];
  return { durum: sorunlar.length ? 'onarildi' : 'tamam', save, sorunlar };
}
/* Cihazdaki kopyalar yeniden eskiye denenir: en yenisi bozuksa sağlam eski kopya açılır. sira: açılan kopya, −1: hiçbiri açılmadı */
export function openBest(copies, now = 0) {
  for (let sira = 0; sira < copies.length; sira++) { const opened = openSave(copies[sira], now); if (opened.durum !== 'yeni') return { ...opened, sira }; }
  return { ...openSave(null, now), sira: -1 };
}
/* Alanların sırası önemsizdir. */
function sameData(a, b) {
  if (!isObject(a) && !Array.isArray(a)) return Object.is(a, b);
  if (!b || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = Object.keys(a), y = Object.keys(b);
  return x.length === y.length && x.every(k => Object.hasOwn(b, k) && sameData(a[k], b[k]));
}

/* ==================== YOL ==================== */
/* Oda temizlendi: ilerleme işlenir, perde sürüyorsa kaldığın yer sonraki odadır. life: sonraki odaya girerkenki can payı
 * iz: odanın Savaş DNA'sı (dna.js). 500 ve 750'nin hikâye bayrakları da burada döner: hepsi tek kayıtta yazılır, yarısı yazılmış bir geçiş olmaz. */
export function clearRoom(save, bolum, life, iz = null) {
  save.enBolum = Math.max(save.enBolum, Math.min(OPEN, bolum));
  advanceStory(save); learn(save.hikaye.dna, iz); const talk = save.hikaye.sohbet; talk.kalan = Math.max(0, talk.kalan - 1);
  save.kosu = isBoss(bolum) ? null : { bolum: bolum + 1, can: life };
}
/* Odadan çıkıldı: aynı odaya, en çok çıktığı canla dönülür. Çıkıp girmek can yenilemez. */
export function leaveRoom(save, bolum, life) { save.kosu = { bolum, can: Math.max(0.01, Math.min(1, life)) }; }

/* ==================== ANTRENMAN ==================== */
/* Sonucu işler. oda: temizlenen oda • sure: en kısa zafer (ms), 0: henüz bitmedi. Rekor kırıldıysa true. */
export function recordResult(save, w) {
  const key = recordKey(w.trial, w.level), rooms = w.rooms.length, won = w.phase === 'won', cleared = won ? rooms : w.room;
  const old = save.deneme[key] || { oda: 0, sure: 0, kac: 0 }, ms = Math.round(w.time * 1000);
  const better = cleared > old.oda || (won && (!old.sure || ms < old.sure));
  save.deneme[key] = { oda: Math.max(old.oda, cleared), sure: won ? Math.min(old.sure || Infinity, ms) : old.sure, kac: old.kac + 1 };
  return better;
}
