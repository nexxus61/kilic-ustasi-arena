/* ============================================================================
 * road.js — Yol: bölüm numarasından oda, rakip, baskı ve altın türer; bölüm listesi tutulmaz. 10 oda bir perdedir ve her
 * perdenin sonunda boss vardır. Aynı bölüm herkese aynı odayı verir, ezberlenebilir.
 * ==========================================================================*/
import { EVOLVED, ROLES } from './tuning.js';
import { clamp, createRandom } from './geometry.js';
import { layTraps } from './ground.js';
import { chiefAt } from './bosses.js';
import { epochOf } from './story.js';
import { markWaves, traitsAt } from './traits.js';

export const ACT = 10, OPEN = 1000;                      // bir perdenin odası • yolun son bölümü
export const PILOT = 100;                                 // ilk çağ: rakibi, tuzağı ve hamleyi öğretir
export const ACTS = OPEN / ACT;
export const HEAL = 0.1;                                  // iki oda arasında dönen can payı: perde boyunca yıpranırsın
export const actOf = n => Math.ceil(n / ACT);
export const roomOf = n => (n - 1) % ACT + 1;            // 1–10
export const isBoss = n => n % ACT === 0;
export const lastAct = enBolum => actOf(Math.min(OPEN, enBolum + 1)); // girilebilen en ileri perde

/* ==================== EĞRİLER ==================== */
/* Yolun bütün eğri sayıları. Motor Odası aynı sabitlerden anlatır.
 * Her eğri 1'den 1000'e tek parçadır ve üç payın toplamıdır; yalnızca payları ayrıdır (climb):
 * root: yatık parabol, ilk adımlar en diktir ama hiç durmaz; soft onun ilk birkaç bölümdeki dikliğini kırar • bend: dik parabol (u²), yolun sonuna doğru hızlanır • wall: 500'deki ihanetin duvarı, 600'e kadar yumuşakça iner */
const curve = (base, root, bend, wall, soft = 0.004) => Object.freeze({ base, root, bend, wall, soft });
export const CURVES = Object.freeze({
  gate: 500, wall: 600,                                   // duvarın başı ve sonu
  pressure: Object.freeze({ ...curve(0.02, 0.72, 0.06, 0.12), act: 0.08 }), // act: perde içi tırmanış
  growth: Object.freeze({ hp: curve(1, 6.2, 2.5, 0.61), dmg: curve(1, 2.2, 0.6, 0.5), poise: curve(1, 1.8, 0.5, 0.8) }),
  gold: Object.freeze({ base: 240, act: 120, room: 0.07, boss: 0.37, again: 0.5 }),
  budget: Object.freeze({ ...curve(2.6, 7.4, 2.6, 1.8), act: 0.24 }),
  marks: curve(0, 0.5, 0.35, 0.15),                       // nitelikli rakip payının tırmanışı (traits.js → MARKS)
  trap: Object.freeze({ from: 5, base: 1.2, act: 0.1, spread: 0.7, most: 4, late: 601, more: 5, boss: 3 }) // ilk tuzaklı bölüm • sayısı: taban, perde payı, zar, tavan • late, more: bu bölümden sonraki tavan • tuzaklı ilk boss perdesi
});
const { pressure: P, growth: G, gold: A, trap: Z } = CURVES;
/* Eğrinin üç payı, n. bölümde. Motor Odası da buradan okur. */
export function sharesAt(c, n) {
  const u = clamp((n - 1) / (OPEN - 1), 0, 1), v = clamp((n - CURVES.gate) / (CURVES.wall - CURVES.gate), 0, 1);
  return { root: c.root * (Math.sqrt(u + c.soft) - Math.sqrt(c.soft)) / (Math.sqrt(1 + c.soft) - Math.sqrt(c.soft)), bend: c.bend * u * u, wall: c.wall * v * v * (3 - 2 * v) };
}
export const climb = (c, n) => { const s = sharesAt(c, n); return c.base + s.root + s.bend + s.wall; };
/* Perde içinde de hafifçe tırmanır ki yeni perde kısa bir nefes olsun. */
export const pressureAt = n => clamp(climb(P, n) + P.act * (roomOf(n) - 1) / (ACT - 1), 0, 1);
/* Rakibin canı, dengesi ve darbesi kazandığın güçten biraz daha hızlı büyür: yatırım yapan yetişir, yapmayan geride kalır; yol hiçbir yerde düzleşmez. */
export const growthAt = n => ({ hp: climb(G.hp, n), dmg: climb(G.dmg, n), poise: climb(G.poise, n) });

/* ==================== ALTIN ==================== */
export const actGold = act => A.base + A.act * act;
export const goldAt = (n, again = false) => Math.round(actGold(actOf(n)) * (isBoss(n) ? A.boss : A.room) * (again ? A.again : 1)); // geçilmiş bölüm yarısını verir

/* ==================== ODALAR ==================== */
const H = 'hamleci', O = 'okcu', K = 'kalkanli', B = 'bekci', M = 'mizrakci', D = 'davulcu', S = 'akinci', C = 'kancaci', V = 'havanci';
/* İlk perde elle kurulur: her rakip önce tek başına öğrenilir. */
const FIRST = [[[H]], [[H, H]], [[H], [H, H]], [[O], [H, O]], [[H, H], [H, O]], [[O, H], [O, O, H]], [[K]], [[K, H], [H, H]], [[K, O], [H, H, O]]];
/* Sonrası: odanın kurgusu ve bütçesi. from: ilk çıktığı bölüm. */
const MIXES = [
  { from: 11, mix: [H, H, O] }, { from: 11, mix: [H] }, { from: 12, mix: [K, H] }, { from: 13, mix: [O, O, H] }, { from: 15, mix: [K, O] },
  { from: 22, mix: [K, H, O] }, { from: 25, mix: [O, O, K] }, { from: 32, mix: [K, K, O] }, { from: 41, mix: [H, H, K] }, { from: 52, mix: [K, K, H, H] },
  { from: 101, mix: [H, H, H, O] }, { from: 101, mix: [O, H, K, H] }, { from: 101, mix: [O, O, O, K] },
  { from: 101, mix: [M, H, H] }, { from: 111, mix: [M, O, H] }, { from: 121, mix: [M, M, K] }, { from: 201, mix: [D, H, H, H] }, { from: 211, mix: [D, K, O] }, { from: 231, mix: [M, D, H, O] },
  { from: 301, mix: [S, H, O] }, { from: 311, mix: [S, S, M] }, { from: 331, mix: [K, S, D, H] },
  { from: 401, mix: [C, H, H, O] }, { from: 411, mix: [C, K, M] }, { from: 431, mix: [D, C, C, H] }, { from: 451, mix: [S, O, K] },
  { from: 501, mix: [H, M, S, D] }, { from: 551, mix: [O, C, O, K] }, { from: 601, mix: [V, H, H, K] }, { from: 611, mix: [V, V, S, M] }, { from: 631, mix: [C, V, O, H] },
  { from: 651, mix: [M, M, H, O] }, { from: 701, mix: [K, S, M, K] }, { from: 751, mix: [S, S, V, D] }, { from: 801, mix: [C, C, H, K, O] }, { from: 851, mix: [D, S, M, M, C] },
  { from: 901, mix: [C, V, K, S] }, { from: 951, mix: [V, D, C, M, H] }
];
const RECENT = 15; // destede en yeni kurgular kalır: yol ilerledikçe rakiplerin karışımı da değişir
export const budgetAt = n => climb(CURVES.budget, n) + CURVES.budget.act * (roomOf(n) - 1);
/* İlk çağdan sonra perdenin kurguları karılmış bir destedir: aynı perdede hiçbir kurgu iki kez gelmez, komşu perdeler ayrı sırayla oynar. */
function dealt(n) {
  const act = actOf(n), R = createRandom(act * 6007 + 41), deck = MIXES.filter(m => m.from <= n - roomOf(n) + 1).slice(-RECENT);
  for (let i = deck.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
  deck.sort((a, b) => (b.from === n - roomOf(n) + 1) - (a.from === n - roomOf(n) + 1)); // yeni açılan kurgu perdenin başında gelir
  return { mix: deck[roomOf(n) - 1].mix, from: R() * 4 + roomOf(n) | 0, split: (act + roomOf(n)) % 3 };
}
/* İkinci Kitap'ta tanıdığın rakiplerin yerini Yeminsiz hâlleri alır. share: çıktığı bölümdeki ve doyduğu andaki payı • over: kaç bölümde doyar */
export const OATHLESS = Object.freeze({ share: Object.freeze([0.34, 0.85]), over: 300 });
export const oathlessAt = (role, n) => { const id = EVOLVED[role], from = id && ROLES[id].from, [a, b] = OATHLESS.share; return !id || n < from ? 0 : a + (b - a) * Math.min(1, (n - from) / OATHLESS.over); };
/* Bütçe dolana kadar kurguyu sırayla dağıtır. Her rolün ilki, payı varsa Yeminsiz gelir. */
function fill(mix, from, budget, n) {
  const list = [], seen = {};
  for (let left = budget, i = from; left > 0.4; i++) {
    const old = mix[i % mix.length], share = oathlessAt(old, n), k = seen[old] = (seen[old] ?? -1) + 1, role = share && Math.ceil((k + 1) * share) > Math.ceil(k * share) ? EVOLVED[old] : old;
    list.push(role); left -= ROLES[role].cost;
  }
  return list;
}
const slice = (list, parts) => { const waves = Array.from({ length: parts }, () => []); list.forEach((role, i) => waves[Math.min(parts - 1, i * parts / list.length | 0)].push(role)); return waves; };
function wavesAt(n) {
  if (isBoss(n)) return [[B]];
  if (n < ACT) return FIRST[n - 1];
  if (n > PILOT) { const { mix, from, split } = dealt(n), list = fill(mix, from, budgetAt(n), n); return slice(list, Math.max(Math.ceil(list.length / 5), 2 + split)); } // iki kalabalık dalga, üç dengeli dalga veya dört küçük akın
  const R = createRandom(n * 7919 + 17), open = MIXES.filter(m => m.from <= n), last = createRandom((n - 1) * 7919 + 17)() * MIXES.filter(m => m.from <= n - 1).length | 0;
  let pick = R() * open.length | 0;
  if (pick === last) pick = (pick + 1) % open.length; // arka arkaya aynı kurgu gelmez
  const list = fill(open[pick].mix, 0, budgetAt(n), n); return slice(list, list.length < 4 ? 1 : list.length < 7 ? 2 : 3);
}
const HEAVY = 610; // Havancı yardıma ancak kendisi tanıtıldıktan sonra gelir
const HELPERS = 30; // bu perdeden sonra yeni rakipler de yardıma gelir
/* Bossun canı azalınca gelen yardımcılar. at: can payı */
export function helpersAt(act) {
  if (act === 1) return [{ at: 0.5, list: [H] }];
  if (act <= 3) return [{ at: 0.5, list: [H, H] }];
  if (act <= 6) return [{ at: 0.66, list: [H, O] }, { at: 0.33, list: [H, H] }];
  const old = [[[O, O], [K, H]], [[H, H, O], [K, O]], [[K, H], [O, O, H]], [[H, O], [K, K]]], fresh = [[[M, H], [O, O, M]], [[D, H, H], [K, O]], [[S, H], [M, M]], [[M, O], [S, S]]], broken = [[[C, H], [V, H]], [[S, H], [C, C]], [[V, O], [M, S]], [[K, H], [V, C]]]; // komşu bossların yardımı ayrıdır
  const book = act * ACT > CURVES.gate, late = act <= PILOT / ACT ? old[0] : act % 2 && act > HELPERS ? fresh[(act >> 1) % 4] : book ? broken[(act >> 1) % 4] : old[act % 4];
  return late.map((list, i) => ({ at: i ? 0.33 : 0.66, list: list.map(r => (r === V && act * ACT < HEAVY ? S : r)).map((r, k) => (k === 0 && oathlessAt(r, act * ACT) ? EVOLVED[r] : r)) }));
}
/* Her perdenin kendi tuzağı vardır ve odanın ilkidir; yanına o güne dek açılmış olanlar gelir. İlk dört perde birer yenisini öğretir. */
export const TRAP_ORDER = Object.freeze(['diken', 'buz', 'yildirim', 'ates']);
export function trapsAt(n) {
  const act = actOf(n), boss = isBoss(n);
  if (n < Z.from || boss && act < Z.boss) return [];
  const R = createRandom(n * 104729 + 7), open = TRAP_ORDER.slice(0, act), count = Math.min(boss ? 2 : n >= Z.late ? Z.more : Z.most, Math.floor(Z.base + Z.act * (act - 1) + Z.spread * R())), list = [TRAP_ORDER[(act - 1) % TRAP_ORDER.length]];
  while (list.length < count) { const fit = open.filter(k => list.filter(x => x === k).length < 2); list.push(fit[R() * fit.length | 0]); }
  return list;
}
/* Odanın altını rakiplere tam sayı olarak bölünür; toplamı şaşmaz. */
function share(gold, waves) {
  const all = waves.flat(), total = all.reduce((s, r) => s + ROLES[r].cost, 0); let seen = 0, paid = 0;
  return waves.map(list => list.map(r => { seen += ROLES[r].cost; const now = Math.round(gold * seen / total) - paid; paid += now; return now; }));
}
/* rich: takımın altın payı (yüzde). Yerde düşen, oda bitince ödenenle aynı olsun diye pay burada da işlenir */
export function roomPlan(n, enBolum = 0, rich = 0) {
  const waves = wavesAt(n), traits = traitsAt(n, climb(CURVES.marks, n));
  return { bolum: n, waves, coins: share(Math.round(goldAt(n, n <= enBolum) * (1 + rich / 100)), waves), pressure: pressureAt(n), growth: growthAt(n), marks: traits.ids.length ? markWaves(waves, traits) : null, boss: isBoss(n), chief: chiefAt(n), traps: layTraps(trapsAt(n), n * 15485863 + 3), helpers: isBoss(n) ? helpersAt(actOf(n)) : [] };
}
/* Bir perdenin odaları. first: başlanan bölüm; yarıda kalan perde oradan sürer. */
export function actPlan(act, enBolum = 0, first = (act - 1) * ACT + 1, rich = 0) {
  const rooms = [];
  for (let n = first; n <= act * ACT; n++) rooms.push(roomPlan(n, enBolum, rich));
  return { act, cag: epochOf(first).no, rooms, heal: HEAL };
}
