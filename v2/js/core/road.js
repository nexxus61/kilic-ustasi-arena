/* ============================================================================
 * road.js — Yol: bölüm numarasından oda, rakip, baskı ve altın türer; bölüm listesi tutulmaz. 10 oda bir perdedir ve her
 * perdenin sonunda boss vardır. Aynı bölüm herkese aynı odayı verir, ezberlenebilir.
 * ==========================================================================*/
import { ROLES } from './tuning.js';
import { clamp, createRandom } from './geometry.js';
import { layTraps } from './ground.js';
import { chiefAt } from './bosses.js';
import { epochOf } from './story.js';
import { markWaves, traitsAt } from './traits.js';

export const ACT = 10, OPEN = 1000;                      // bir perdenin odası • yolun son bölümü
export const PILOT = 100;                                 // ilk çağ: eğrileri buraya bağlıdır, yol uzasa da değişmez
export const ACTS = OPEN / ACT;
export const HEAL = 0.1;                                  // iki oda arasında dönen can payı: perde boyunca yıpranırsın
export const actOf = n => Math.ceil(n / ACT);
export const roomOf = n => (n - 1) % ACT + 1;            // 1–10
export const isBoss = n => n % ACT === 0;
export const lastAct = enBolum => actOf(Math.min(OPEN, enBolum + 1)); // girilebilen en ileri perde

/* ==================== EĞRİLER ==================== */
/* Yolun bütün eğri sayıları. Motor Odası aynı sabitlerden anlatır. */
export const CURVES = Object.freeze({
  pressure: Object.freeze({ base: 0.02, rise: 0.57, bend: 0.78, act: 0.08, late: 0.33 }), // başlangıç • ilk çağdaki artış ve büküm • perde içi tırmanış • sonrasının payı
  growth: Object.freeze({ hp: 1.55, dmg: 0.75, poise: 0.88, late: Object.freeze({ hp: 5.2, dmg: 1.38, poise: 2.8 }) }), // ilk çağın sonunda eklenen pay • late: yolun sonunda bir daha eklenen
  /* İlk çağdan sonraki tırmanış (0–1), üç parabol: 500'e kadar gittikçe dikleşir, 500–600 duvardır, sonrası dikliğini yitirerek sona varır.
   * gate, wall: dönüm bölümleri • at: oradaki yükseklik • ease: ilk yokuşun düz payı */
  climb: Object.freeze({ gate: 500, wall: 600, at: Object.freeze([0.43, 0.8]), ease: 0.6 }),
  gold: Object.freeze({ base: 240, act: 120, room: 0.07, boss: 0.37, again: 0.5 }),
  budget: Object.freeze({ base: 2.6, room: 0.036, act: 0.24, late: 3.2 }),
  trap: Object.freeze({ from: 5, base: 1.2, act: 0.36, spread: 0.7, most: 4, boss: 3 })                 // ilk tuzaklı bölüm • sayısı: taban, perde payı, zar, tavan • tuzaklı ilk boss perdesi
});
const { pressure: P, growth: G, gold: A, trap: Z, climb: C } = CURVES;
export function climbAt(n) {
  const [a, b] = C.at; if (n <= PILOT) return 0;
  if (n <= C.gate) { const u = (n - PILOT) / (C.gate - PILOT); return a * (C.ease * u + (1 - C.ease) * u * u); }
  if (n <= C.wall) return a + (b - a) * (n - C.gate) / (C.wall - C.gate);
  return 1 - (1 - b) * (1 - (n - C.wall) / (OPEN - C.wall)) ** 2;
}
/* Baskı başta çabuk artar, sonra yavaşlar; perde içinde de hafifçe tırmanır ki yeni perde kısa bir nefes olsun. */
export const pressureAt = n => clamp(P.base + P.rise * Math.min(1, n / PILOT) ** P.bend + P.late * climbAt(n) + P.act * (roomOf(n) - 1) / (ACT - 1), 0, 1);
/* Rakibin canı, dengesi ve darbesi Demirci, Ustalık, rün, tılsım ve ultiden beklenen güç kadar büyür: yatırım yapan aynı sürede keser, yapmayan geride kalır. */
export const growthAt = n => { const u = Math.min(1, (n - 1) / (PILOT - 1)), c = climbAt(n), at = k => 1 + G[k] * u + G.late[k] * c; return { hp: at('hp'), dmg: at('dmg'), poise: at('poise') }; };

/* ==================== ALTIN ==================== */
export const actGold = act => A.base + A.act * act;
export const goldAt = (n, again = false) => Math.round(actGold(actOf(n)) * (isBoss(n) ? A.boss : A.room) * (again ? A.again : 1)); // geçilmiş bölüm yarısını verir

/* ==================== ODALAR ==================== */
const H = 'hamleci', O = 'okcu', K = 'kalkanli', B = 'bekci', M = 'mizrakci', D = 'davulcu', S = 'akinci';
/* İlk perde elle kurulur: her rakip önce tek başına öğrenilir. */
const FIRST = [[[H]], [[H, H]], [[H], [H, H]], [[O], [H, O]], [[H, H], [H, O]], [[O, H], [O, O, H]], [[K]], [[K, H], [H, H]], [[K, O], [H, H, O]]];
/* Sonrası: odanın kurgusu ve bütçesi. from: ilk çıktığı bölüm. */
const MIXES = [
  { from: 11, mix: [H, H, O] }, { from: 11, mix: [H] }, { from: 12, mix: [K, H] }, { from: 13, mix: [O, O, H] }, { from: 15, mix: [K, O] },
  { from: 22, mix: [K, H, O] }, { from: 25, mix: [O, O, K] }, { from: 32, mix: [K, K, O] }, { from: 41, mix: [H, H, K] }, { from: 52, mix: [K, K, H, H] },
  { from: 101, mix: [H, H, H, O] }, { from: 101, mix: [O, H, K, H] }, { from: 101, mix: [O, O, O, K] },
  { from: 101, mix: [M, H, H] }, { from: 111, mix: [M, O, H] }, { from: 121, mix: [M, M, K] }, { from: 201, mix: [D, H, H, H] }, { from: 211, mix: [D, K, O] }, { from: 231, mix: [M, D, H, O] },
  { from: 301, mix: [S, H, O] }, { from: 311, mix: [S, S, M] }, { from: 331, mix: [K, S, D, H] },
  { from: 401, mix: [D, M, M, K] }, { from: 451, mix: [S, O, K] }, { from: 501, mix: [M, S, H, D] }, { from: 601, mix: [S, S, D, K] }, { from: 701, mix: [M, O, S, M] }
];
const RECENT = 15; // destede en yeni kurgular kalır: yol ilerledikçe rakiplerin karışımı da değişir
export const budgetAt = n => CURVES.budget.base + CURVES.budget.room * Math.min(PILOT, n) + CURVES.budget.act * (roomOf(n) - 1) + CURVES.budget.late * climbAt(n);
/* İlk çağdan sonra perdenin kurguları karılmış bir destedir: aynı perdede hiçbir kurgu iki kez gelmez, komşu perdeler ayrı sırayla oynar. */
function dealt(n) {
  const act = actOf(n), R = createRandom(act * 6007 + 41), deck = MIXES.filter(m => m.from <= n - roomOf(n) + 1).slice(-RECENT);
  for (let i = deck.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
  deck.sort((a, b) => (b.from === n - roomOf(n) + 1) - (a.from === n - roomOf(n) + 1)); // yeni açılan kurgu perdenin başında gelir
  return { mix: deck[roomOf(n) - 1].mix, from: R() * 4 + roomOf(n) | 0, split: (act + roomOf(n)) % 3 };
}
/* Bütçe dolana kadar kurguyu sırayla dağıtır. */
function fill(mix, from, budget) { const list = []; for (let left = budget, i = from; left > 0.4; i++) { const role = mix[i % mix.length]; list.push(role); left -= ROLES[role].cost; } return list; }
const slice = (list, parts) => { const waves = Array.from({ length: parts }, () => []); list.forEach((role, i) => waves[Math.min(parts - 1, i * parts / list.length | 0)].push(role)); return waves; };
function wavesAt(n) {
  if (isBoss(n)) return [[B]];
  if (n < ACT) return FIRST[n - 1];
  if (n > PILOT) { const { mix, from, split } = dealt(n), list = fill(mix, from, budgetAt(n)); return slice(list, Math.max(Math.ceil(list.length / 5), 2 + split)); } // iki kalabalık dalga, üç dengeli dalga veya dört küçük akın
  const R = createRandom(n * 7919 + 17), open = MIXES.filter(m => m.from <= n), last = createRandom((n - 1) * 7919 + 17)() * MIXES.filter(m => m.from <= n - 1).length | 0;
  let pick = R() * open.length | 0;
  if (pick === last) pick = (pick + 1) % open.length; // arka arkaya aynı kurgu gelmez
  const list = fill(open[pick].mix, 0, budgetAt(n)); return slice(list, list.length < 4 ? 1 : list.length < 7 ? 2 : 3);
}
const HELPERS = 30; // bu perdeden sonra yeni rakipler de yardıma gelir
/* Bossun canı azalınca gelen yardımcılar. at: can payı */
export function helpersAt(act) {
  if (act === 1) return [{ at: 0.5, list: [H] }];
  if (act <= 3) return [{ at: 0.5, list: [H, H] }];
  if (act <= 6) return [{ at: 0.66, list: [H, O] }, { at: 0.33, list: [H, H] }];
  const old = [[[O, O], [K, H]], [[H, H, O], [K, O]], [[K, H], [O, O, H]], [[H, O], [K, K]]], fresh = [[[M, H], [O, O, M]], [[D, H, H], [K, O]], [[S, H], [M, M]], [[M, O], [S, S]]]; // komşu bossların yardımı ayrıdır
  const late = act <= PILOT / ACT ? old[0] : act % 2 && act > HELPERS ? fresh[(act >> 1) % 4] : old[act % 4];
  return late.map((list, i) => ({ at: i ? 0.33 : 0.66, list }));
}
/* Her perdenin kendi tuzağı vardır ve odanın ilkidir; yanına o güne dek açılmış olanlar gelir. İlk dört perde birer yenisini öğretir. */
export const TRAP_ORDER = Object.freeze(['diken', 'buz', 'yildirim', 'ates']);
export function trapsAt(n) {
  const act = actOf(n), boss = isBoss(n);
  if (n < Z.from || boss && act < Z.boss) return [];
  const R = createRandom(n * 104729 + 7), open = TRAP_ORDER.slice(0, act), count = Math.min(boss ? 2 : Z.most, Math.floor(Z.base + Z.act * (act - 1) + Z.spread * R())), list = [TRAP_ORDER[(act - 1) % TRAP_ORDER.length]];
  while (list.length < count) { const fit = open.filter(k => list.filter(x => x === k).length < 2); list.push(fit[R() * fit.length | 0]); }
  return list;
}
/* Odanın altını rakiplere tam sayı olarak bölünür; toplamı şaşmaz. */
function share(gold, waves) {
  const all = waves.flat(), total = all.reduce((s, r) => s + ROLES[r].cost, 0); let seen = 0, paid = 0;
  return waves.map(list => list.map(r => { seen += ROLES[r].cost; const now = Math.round(gold * seen / total) - paid; paid += now; return now; }));
}
export function roomPlan(n, enBolum = 0) {
  const waves = wavesAt(n), traits = traitsAt(n, climbAt(n));
  return { bolum: n, waves, coins: share(goldAt(n, n <= enBolum), waves), pressure: pressureAt(n), growth: growthAt(n), marks: traits.ids.length ? markWaves(waves, traits) : null, boss: isBoss(n), chief: chiefAt(n), traps: layTraps(trapsAt(n), n * 15485863 + 3), helpers: isBoss(n) ? helpersAt(actOf(n)) : [] };
}
/* Bir perdenin odaları. first: başlanan bölüm; yarıda kalan perde oradan sürer. */
export function actPlan(act, enBolum = 0, first = (act - 1) * ACT + 1) {
  const rooms = [];
  for (let n = first; n <= act * ACT; n++) rooms.push(roomPlan(n, enBolum));
  return { act, cag: epochOf(first).no, rooms, heal: HEAL };
}
