/* ============================================================================
 * endless.js — Sonsuz Çember: 1000. bölümden sonraki sonu olmayan yol. Dalgaları kurar, özü ve mührü verir, Mühür Taşı'nı çakar ve ölümün
 * hesabını görür. Zorluk yalnızca dalganın numarasından gelir, oyuncunun gücüne hiç bakmaz. Yolun altınına, takımına ve ilerlemesine dokunmaz.
 * ==========================================================================*/
import { EVOLVED, ROLES, axesAt } from './tuning.js';
import { createRandom } from './geometry.js';
import { bounded, rise } from './big.js';
import { CHIEFS } from './bosses.js';
import { markWaves } from './traits.js';
import { layTraps } from './ground.js';
import { hazardOf } from './hazards.js';
import { getEndlessEndingProfile } from './endless-ending.js';
import { getVisibleProgressionCap } from './story.js';
import { POWER_IDS, costOf, effectOf, freshPower, voidKit } from './void.js';
import { cleanMoment } from './moment.js';
import { txt } from './i18n.js';

const own = o => Object.freeze(o);
/* esik: her kaçıncı dalga Eşik Odası'dır • cag: kaç dalgada bir arena değişir • iki: bu dalgadan sonra iki çağın tehlikesi sırayla gelir
 * hp, dmg, poise: [ilk dalga, dalga başına kat]; katlanır, tavanı yoktur • kalabalik: [ilk bütçe, dalga başına, tavan]: ekrandaki gövde sayısı 60 kare için sınırlıdır, can ve hasar değildir
 * boss: Eşik bossunun darbe payı; uzun düelloyu tek darbe değil biriken hata bitirir • baski: [ilk, dalga başına]; 1'de doyar ve kilit süresi orada durur: uyarı insanın tepkisinden kısa olmaz • ofke: doyduktan sonra bekleyişlerin ve izlemenin kısalması [dalga başına, en az] */
export const CIRCLE = own({
  esik: 10, cag: 5, iki: 50, heal: 0.35, hp: own([5, 1.105]), dmg: own([2, 1.08]), poise: own([3, 1.055]), boss: 0.75, kalabalik: own([7, 0.42, 30]), dalga: own([2, 12, 5]), govde: 7,
  baski: own([0.5, 0.0125]), ofke: own([0.006, 0.45]), hiz: 1.35, mutasyon: own([4, 0.16, 0.012, 0.85]), tehlike: own([0.012, 2.4, 0.004, 1.7]),
  oz: own([16, 1.075]), ozEsik: 4, tasima: own([2, 100])
});
/* Elit mutasyonlar: huyların Çember'deki adı. Aynı kural, aynı işaret (traits.js). */
export const MUTATIONS = own({ get zirhli() { return own(['demir', txt('endless.zirhli.1')]); }, get hizli() { return own(['cevik', txt('endless.hizli.1')]); }, get patlayici() { return own(['muhurlu', txt('endless.patlayici.1')]); }, get cifte() { return own(['ikili', txt('endless.cifte.1')]); }, get kalkanli() { return own(['siperli', txt('endless.kalkanli.1')]); } });
const LIST = Object.values(MUTATIONS).map(([id]) => id), BASIC = Object.keys(EVOLVED), GREATS = CHIEFS.filter(c => c.buyuk);

export const isThreshold = n => n > 0 && n % CIRCLE.esik === 0;
export const ageOfWave = n => Math.floor((n - 1) / CIRCLE.cag) % 10 + 1;
const secondAge = n => (ageOfWave(n) + 2 + Math.floor(n / CIRCLE.iki)) % 10 + 1;
const grown = ([from, by], n, k) => bounded(from * rise(by, n - 1) * k, 1e280);

/* Eşiğin bossu: yirmi büyük boss sırayla; her beşincisi ve ikinci turdan sonrası Taçlı yankıdır. Sevgili'nin iki yüzü burada sıradan bir yankıdır: hikâyenin sahnesi açılmaz. */
export function endlessChief(n) {
  const k = n / CIRCLE.esik, base = GREATS[(k - 1) % GREATS.length], crowned = k % 5 === 0 || k > GREATS.length;
  const calm = { ...base, sevgili: false, mass: Math.max(6, base.mass) };
  return Object.freeze(crowned ? { ...calm, ad: txt('endless.endlessChief.ad', { a: base.ad }), yanki: true, hp: base.hp * 1.4, speed: base.speed * 1.08, rage: Object.freeze({ ...base.rage, at: 0.65, combo: 0.75 }) } : calm);
}
function pick(R, list) { return list[R() * list.length | 0]; }
/* Karma dalga: her dalganın bir ağırlığı vardır, yanına ötekiler karışır. Dalga ilerledikçe Yeminsizler çoğalır. */
function crowd(n, R) {
  const { kalabalik: [from, by, top], dalga: [least, every, most], govde } = CIRCLE, count = Math.min(most, least + Math.floor(n / every)), budget = Math.min(top, from + by * n), evil = Math.min(0.9, 0.1 + n * 0.012), lead = pick(R, BASIC);
  return Array.from({ length: count }, (_, i) => {
    const list = []; let left = budget / count * (0.8 + 0.4 * i / Math.max(1, count - 1));
    while (left > 0.4 && list.length < govde) { const r = R() < 0.35 ? lead : pick(R, BASIC), role = R() < evil ? EVOLVED[r] : r; if (list.filter(x => ROLES[x].beat).length && ROLES[role].beat) continue; list.push(role); left -= ROLES[role].cost; }
    return list.length ? list : ['hamleci'];
  });
}
/* Bir dalganın odası: battle.js'in yol odasıyla aynı biçim. ending: endless-ending.js profili */
export function endlessRoom(n, ending = getEndlessEndingProfile()) {
  const R = createRandom(n * 104729 + 41), { baski, ofke, mutasyon, tehlike } = CIRCLE, { carpan } = ending, boss = isThreshold(n), cag = ageOfWave(n), pressure = Math.min(1, baski[0] + baski[1] * n), late = Math.max(0, n - (1 - baski[0]) / baski[1]);
  const waves = boss ? [['bekci']] : crowd(n, R), hard = Math.max(ofke[1], 1 / (1 + ofke[0] * late)), axes = axesAt(pressure), share = n < mutasyon[0] ? 0 : Math.min(mutasyon[3], mutasyon[1] + mutasyon[2] * n), kinds = ['diken', 'buz', 'yildirim', 'ates'], one = R() * LIST.length | 0;
  return {
    bolum: n, cag, sonsuz: true, dinlen: boss ? 1 : CIRCLE.heal, waves, coins: null, pressure, boss, chief: boss ? endlessChief(n) : null,
    axes: { ...axes, rest: axes.rest * hard, gap: axes.gap * hard, track: Math.max(0.7, axes.track * (0.5 + hard * 0.5)), attackers: axes.attackers + Math.min(2, late * 0.02), speed: Math.min(CIRCLE.hiz, axes.speed * (1 + late * 0.002)) }, // lock dokunulmaz: kaçış süren odur
    growth: { hp: grown(CIRCLE.hp, n, carpan.can), dmg: grown(CIRCLE.dmg, n, carpan.hasar * (boss ? CIRCLE.boss : 1)), poise: grown(CIRCLE.poise, n, carpan.denge) },
    marks: share && !boss ? markWaves(waves, { ids: n < 25 ? [LIST[one]] : [LIST[one], LIST[(one + 1 + (R() * 4 | 0)) % LIST.length], LIST[(one + 2) % LIST.length]], share }) : null,
    traps: layTraps(Array.from({ length: Math.min(boss ? 1 : 3, 1 + Math.floor(n / 30)) }, () => pick(R, kinds)), n * 15485863 + 11),
    helpers: boss ? [0.66, 0.33].map(at => ({ at, list: Array.from({ length: n < 30 ? 2 : 3 }, () => pick(R, n < 40 ? BASIC : Object.values(EVOLVED))) })) : [],
    hazards: { ids: n >= CIRCLE.iki ? [hazardOf(cag), hazardOf(secondAge(n))] : [hazardOf(cag)], pace: Math.min(tehlike[1], 1 + tehlike[0] * n) * carpan.tehlike, force: Math.min(tehlike[3], 1 + tehlike[2] * n) }
  };
}
/* Koşunun savaş planı. an: dalganın yarıda kalan anı (moment.js), yoksa dalga baştan başlar • kit: gear.js'in çıplak takımı • guc: canlı seviyeler (kaydın kendi nesnesi). Oda numarası dalganın numarasıdır, sonraki dalga sırası gelince kurulur. */
export function endlessSetup(save, kit) {
  const run = save.sonsuz.kosu, ending = getEndlessEndingProfile(save.hikaye.finalSecimi), at = run.dalga + 1, extra = ending.carpan.guc;
  return { an: run.an || null, plan: { act: 0, cag: ageOfWave(at), rooms: [endlessRoom(at, ending)], heal: CIRCLE.heal, dna: null, more: i => endlessRoom(at + i, ending), sonsuz: { kit, guc: run.guc, extra, ending } }, kit: voidKit(kit, run.guc, extra), life: run.can };
}

/* ==================== KAYIT ==================== */
/* kosu: süren koşu { dalga: geçilen son dalga, guc, oz, kul, can, an: sıradaki dalganın yarıda kalan anı veya null } • tas: Mühür Taşı, koşunun çakıldığı andaki tam kopyası; en çok bir tanedir
 * oz: Hiçlik Özü • kul: Kül Mührü. Rekorlar ölümden ve sıfırlamadan etkilenmez. */
export const freshEndless = () => ({ kosu: null, tas: null, sonsuzEnYuksekDalga: 0, sonsuzBoss: 0, muhurTasiCakmadanEnYuksekDalga: 0 });
const freshRun = () => ({ dalga: 0, guc: freshPower(), oz: 0, kul: 0, can: 1, an: null });
export const endlessOpen = save => getVisibleProgressionCap(save).sonsuz;
const copyOf = r => ({ dalga: r.dalga, guc: { ...r.guc }, oz: r.oz, kul: r.kul });
/* Koşuyu açar: süren varsa o, yoksa taştaki an, o da yoksa sıfırdan. */
export function openRun(save) { const s = save.sonsuz; return s.kosu ||= s.tas ? { ...copyOf(s.tas), can: 1, an: null } : freshRun(); }
export const ozOf = (n, guc, ending = getEndlessEndingProfile()) => Math.floor(bounded(CIRCLE.oz[0] * rise(CIRCLE.oz[1], n - 1) * effectOf(guc).oz * (isThreshold(n) ? CIRCLE.ozEsik : 1) * ending.carpan.oz));
export const sealsOf = n => (isThreshold(n) ? (endlessChief(n).yanki ? 2 : 1) : 0);
/* Dalga geçildi. life: sıradakine girerken canın payı. Dönen: kazanılanlar */
export function clearWave(save, n, life = 1) {
  const s = save.sonsuz, run = openRun(save); if (n !== run.dalga + 1) return { oz: 0, kul: 0, rekor: false };
  const oz = ozOf(n, run.guc, getEndlessEndingProfile(save.hikaye.finalSecimi)), kul = sealsOf(n), rekor = n > s.sonsuzEnYuksekDalga;
  run.dalga = n; run.an = null; run.oz = bounded(run.oz + oz); run.kul += kul; run.can = isThreshold(n) ? 1 : Math.max(0.01, Math.min(1, life)); // Eşik dinlendirir
  if (rekor) s.sonsuzEnYuksekDalga = n; if (kul) s.sonsuzBoss++; if (!s.tas) s.muhurTasiCakmadanEnYuksekDalga = Math.max(s.muhurTasiCakmadanEnYuksekDalga, n);
  return { oz, kul, rekor };
}
/* Dalgadan çıkıldı. an: savaşın o anki kopyası; dönünce dalga oradan sürer. Kopya açılamazsa aynı dalgaya, en çok girdiği canla dönülür. */
export function leaveRun(save, life, an = null) { const run = save.sonsuz.kosu; if (run) { run.can = Math.max(0.01, Math.min(1, life)); run.an = an?.dalga === run.dalga + 1 ? an : null; } }
export function buyPower(save, id) {
  const run = save.sonsuz.kosu; if (!run || !POWER_IDS.includes(id)) return false; const price = costOf(id, run.guc[id]); if (run.oz < price) return false;
  run.oz -= price; run.guc[id]++; return true;
}

/* ==================== MÜHÜR TAŞI ==================== */
/* İlk çakış bedavadır; taşı ileri almak Kül Mührü ister. */
export const sealPrice = save => (save.sonsuz.tas ? CIRCLE.tasima[0] + Math.floor(save.sonsuz.kosu.dalga / CIRCLE.tasima[1]) : 0);
/* Taş her dalgada çakılır; son geçilen dalganın sonunu saklar. '' çakılır • 'bos' daha hiç dalga geçilmedi • 'burada' taş zaten bu dalgada • 'kul' mühür yetmiyor */
export function sealBlock(save) { const { kosu, tas } = save.sonsuz; return !kosu?.dalga ? 'bos' : tas && tas.dalga >= kosu.dalga ? 'burada' : kosu.kul < sealPrice(save) ? 'kul' : ''; }
/* Bedel önce düşer: taş, ödenmiş hâli saklar, geri dönünce mühür geri kazanılmaz. */
export function sealStone(save) { if (sealBlock(save)) return false; const s = save.sonsuz; s.kosu.kul -= sealPrice(save); s.tas = copyOf(s.kosu); return true; }
/* Ölüm. Taş varsa o anın birebir kopyasına döner, yoksa koşu biter: sıradaki 1. dalgadan ve sıfır güçle başlar. Dönen: { tas, dalga } */
export function fallRun(save) { const s = save.sonsuz; s.kosu = s.tas ? { ...copyOf(s.tas), can: 1, an: null } : null; return { tas: !!s.tas, dalga: s.tas?.dalga || 0 }; }
/* Oyuncunun isteğiyle: taş kırılır, koşu temizlenir. Rekorlar kalır. */
export function breakStone(save) { const s = save.sonsuz; if (!s.tas && !s.kosu) return false; s.tas = s.kosu = null; return true; }

/* Onarım: bozuk parça yalnızca kendisi düzelir; final seçilmemiş kayıtta Çember yoktur. */
const whole = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0), WAVE = 1e6, isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
function cleanRun(raw) { return isObject(raw) ? { dalga: whole(raw.dalga, WAVE), guc: Object.fromEntries(POWER_IDS.map(id => [id, whole(raw.guc?.[id], WAVE)])), oz: whole(raw.oz, 1e300), kul: whole(raw.kul, WAVE) } : null; }
export function cleanEndless(save, raw) {
  const s = save.sonsuz = freshEndless(); if (!isObject(raw) || !endlessOpen(save)) return;
  for (const k of ['sonsuzEnYuksekDalga', 'sonsuzBoss', 'muhurTasiCakmadanEnYuksekDalga']) s[k] = whole(raw[k], WAVE);
  const tas = cleanRun(raw.tas), kosu = cleanRun(raw.kosu); if (tas?.dalga) s.tas = tas;
  if (kosu && kosu.dalga >= (s.tas?.dalga || 0)) s.kosu = { ...kosu, can: raw.kosu.can > 0 ? Math.min(1, raw.kosu.can) : 1, an: cleanMoment(raw.kosu.an ?? null, kosu.dalga + 1) };
}
