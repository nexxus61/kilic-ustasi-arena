/* ============================================================================
 * lover.js — Sevgili: 750 ve 1000'in bossu, senin seçmediğin kahramanın dövüş kitiyle dövüşür. Zinciri, DÖN'ü ve Yemin'i fighter-kits.js'ten
 * türer; her vuruşu öteki bosslar gibi önce uyarır. 750'de eşikte kaçar, 1000'de eşikte yüz değiştirir. Eşiğin altına hiçbir hasar geçmez.
 * ==========================================================================*/
import { ARENA, FAIR } from './tuning.js';
import { TAU, clamp } from './geometry.js';
import { alive, setState, tell } from './combat.js';
import { laySeal } from './ground.js';
import { clearHazards } from './hazards.js';
import { stepEnemy } from './enemies.js';
import { HEROES, THRONE } from './story.js';
import { eased } from './bosses.js';
import { FIGHTER_KITS } from './fighter-kits.js';
import { habitsOf } from './dna.js';

/* zincir: tam zincirin götürdüğü can, vuruşlara stildeki paylarıyla bölünür • agir: bitiricinin en çok payı; tek darbe orta zırhta canın %42'sini aşmaz • uyum: alışkanlığa uyarlanmanın tavanı (hamle ağırlığının payı) • ustuste: aynı hamle arka arkaya en çok kaç kez • tac: 1000'in tam ustalığı
 * tac.karsi: hamlesi çıkana kadar karşıladığı darbeden geçen pay (combat.js) • denge, stun: güç sersemler, çabuk kalkar • rest: hamleleri arasındaki uzun nefes • near, far: dinlenirken dolandığı uzaklık; burnunun dibinde beklese uzak hamlesi hiç gelmezdi */
export const LOVER = Object.freeze({
  zincir: 40, agir: 0.52, don: 21, atil: 20, yemin: 21, takip: 1.35,
  kacis: 0.3, faz: 0.5, uyum: 0.5, ustuste: 2, tac: Object.freeze({ arc: 1.15, r: 1.12, karsi: 0.1, denge: 2, stun: 1.4, dmg: 0.22, rest: 10, near: 70, far: 140 }),
  gecis: Object.freeze({ iron: 1.2, push: 420 }), ofke: Object.freeze({ at: 0.5, rest: 0.6, speed: 1.12, combo: 0 }),
  muhur: Object.freeze({ every: 8, first: 1.6, warn: 1.2, live: 0.12, r: 84, n: 4, away: 180, dmg: 21 })
});
const REACH = 24, NEVER = 999; // REACH: onun gövdesi seninkinden iridir • NEVER: yalnızca zincirin devamında gelen hamle

/* Stilin hamleleri. sonra: ardından gelen hamle; araya kaçış süresi kadar uyarı girer. */
function movesOf(kit, crowned) {
  const total = kit.swing.reduce((t, c) => t + c.dmg, 0), top = Math.min(LOVER.agir, kit.swing.at(-1).dmg / total), rest = total - kit.swing.at(-1).dmg, wide = crowned ? LOVER.tac.arc : 1, moves = {}, last = kit.swing.length - 1;
  kit.swing.forEach((c, i) => {
    const thrust = i === last && c.reach > kit.swing[0].reach * 1.1 && kit.swing.length > 2; // ileri delici saplama
    moves[`kesik${i + 1}`] = {
      min: 0, range: kit.swing[0].reach + REACH + 34, track: i ? 0.12 : 0.3, lock: (i === last ? 0.4 : 0.34) + c.windup * 0.5, strike: 0.12, recover: i === last ? 0.95 : 0.5, rest: 0.7, dmg: Math.round(LOVER.zincir * (i === last ? top : (1 - top) * c.dmg / rest)),
      ...(thrust ? { kind: 'hamle', len: 210, half: 24, strike: 0.2 } : { kind: 'darbe', reach: c.reach + REACH, half: c.arc / 2 * wide }), ...(i ? { from: NEVER } : {}), ...(i < last ? { sonra: `kesik${i + 2}` } : {})
    };
  });
  const { tur } = kit.spin, r = Math.round(kit.spin.reach * (crowned ? LOVER.tac.r : 1)) + 8, cark = { kind: 'cark', min: 0, range: r + 20, r, track: 0.26, strike: 0.14, rest: 0.8, dmg: Math.round(LOVER.don / tur) };
  if (tur > 1) { moves.don = { ...cark, lock: 0.42, recover: 0.4, sonra: 'don2' }; moves.don2 = { ...cark, from: NEVER, track: 0.02, lock: 0.34, recover: 1 }; } else moves.don = { ...cark, lock: 0.52, recover: 1.05 };
  moves.atil = { kind: 'hamle', min: 130, range: FAIR, track: 0.34, lock: 0.42, len: 250, half: 24, strike: 0.22, recover: 0.7, dmg: LOVER.atil, rest: 0.7 };
  /* Yemin yalnızca Taht'ta: Alaz tek yarık, Sera yelpaze. */
  if (crowned) moves.yemin = tur > 1 ? { kind: 'yarik', min: 110, range: FAIR, gap: 0.44, lanes: 5, len: 400, half: 17, track: 0.42, lock: 0.52, strike: 0.16, recover: 1.1, dmg: LOVER.yemin - 3, rest: 0.8 } : { kind: 'yargi', min: 110, range: FAIR, len: 370, half: 46, track: 0.42, lock: 0.54, strike: 0.16, recover: 1.15, dmg: LOVER.yemin, rest: 0.8 };
  return moves;
}
/* Hangi alışkanlığa hangi hamle ağır basar: [çok, az] */
const ANSWER = Object.freeze({ atilSikligi: ['kesik1', 'yemin'], donOrani: ['atil', 'kesik1'], mesafeTercihi: ['atil', 'don'], ultiZamanlamasi: ['kesik1', 'don'], komboDisiplini: ['atil', 'kesik1'], agresiflikBaskisi: ['don', 'atil'], pasifUstaligi: ['atil', 'kesik1'], tehlikeRefleksi: ['yemin', 'don'] });
/* { hamle: ağırlık } • Uyarlanma yalnızca sıklıktır: hiçbir hamle uyum payından çok ağırlaşmaz, uyarı ve hasar hiç değişmez. */
export function weightsOf(habits, moves, most) {
  const out = {};
  for (const { id, yon, guc } of habits) { const pick = ANSWER[id][yon > 0 ? 0 : 1], k = Object.hasOwn(moves, pick) ? pick : 'atil'; out[k] = Math.min(1 + most, (out[k] || 1) + most * guc); }
  return out;
}
/* Taht dövüşü yolun en uzunudur: hamleleri seyrek ve hafiftir, yoksa uzunluğu tek başına öldürürdü. */
const calmed = m => ({ ...m, dmg: Math.round(m.dmg * LOVER.tac.dmg * 10) / 10, rest: m.rest * LOVER.tac.rest });
/* chief: bölümün bossu (bosses.js) • hero: oyuncunun kahramanı; seçimsiz eski kayıtta boştur ve Alaz sayılır • dna: Savaş DNA'sı */
export function loverOf(chief, hero, dna = null) {
  const kahraman = HEROES[hero || 'alaz'].es, crowned = chief.no === THRONE, moves = Object.fromEntries(Object.entries(movesOf(FIGHTER_KITS[kahraman], crowned)).map(([k, m]) => [k, crowned ? calmed(eased(m, chief.no)) : eased(m, chief.no)])), habits = dna ? habitsOf(dna, crowned ? 2 : 1) : [];
  return { ...chief, kahraman, moves, rage: crowned ? LOVER.ofke : null, esik: crowned ? LOVER.faz : LOVER.kacis, tacli: crowned, aliskanlik: habits, tart: weightsOf(habits, moves, LOVER.uyum), ustuste: LOVER.ustuste, near: 40, far: 100, turn: 7, takip: LOVER.takip, ...(crowned ? { karsi: LOVER.tac.karsi, poise: chief.poise * LOVER.tac.denge, stun: LOVER.tac.stun, near: LOVER.tac.near, far: LOVER.tac.far } : {}) };
}

/* ==================== SAVAŞ ==================== */
export function readyLover(e) { e.floor = e.hpMax * e.cfg.esik; }
/* 750: canı eşiğe inince kaçar. Oyuncu tam zafer sayılır; altını bırakır, ölmez. */
function flee(w, e) {
  clearHazards(w); setState(e, 'dead', 0.9); w.tally.kills++; w.loot += e.gold;
  tell(w, 'kacis', e.x, e.y, { gold: e.gold, role: e.role });
}
/* 1000: eşikte can yenilenmez; kısa bir dokunulmazlıkla seni iter ve mühürler başlar. Eski yaralar ikinci yüze geçmez. */
function crown(w, e) {
  clearHazards(w); const h = w.hero, a = Math.atan2(h.y - e.y, h.x - e.x), { iron, push } = LOVER.gecis;
  e.floor = 0; e.iron = iron; e.faz = 2; e.rage = true; e.tags = {}; e.sign = ''; e.bleed = e.gumus = 0; e.poise = e.poiseMax; e.sealT = LOVER.muhur.first;
  h.kx += Math.cos(a) * push; h.ky += Math.sin(a) * push; setState(e, 'roam'); e.rest = iron;
  tell(w, 'faz', e.x, e.y, { n: 2 });
}
/* Bozuk Tutulma mühürleri: biri durduğun yere, ötekiler çevresine. Hepsi önce yerde çizilir (seals.js). */
function laySeals(w, e) {
  const h = w.hero, c = LOVER.muhur, turn = w.random() * TAU;
  for (let i = 0; i < c.n; i++) { const a = turn + i / (c.n - 1) * TAU, d = i ? c.away : 0; laySeal(w, clamp(h.x + Math.cos(a) * d, c.r * 0.5, ARENA.w - c.r * 0.5), clamp(h.y + Math.sin(a) * d, c.r * 0.5, ARENA.h - c.r * 0.5), { ...c, role: e.role }); }
  tell(w, 'muhur_uyari', h.x, h.y, { r: c.r });
}
/* Rakibin ortak adımı (enemies.js) üstüne: eşik ve mühürler. */
export function stepLover(w, e, dt) {
  const { cfg } = e;
  if (!alive(e)) { w.seals.length = 0; stepEnemy(w, e, dt); return; }
  e.iron = Math.max(0, e.iron - dt);
  if (e.floor > 0 && e.hp <= e.floor) { if (!cfg.tacli) { flee(w, e); return; } crown(w, e); }
  stepEnemy(w, e, dt);
  if (e.faz === 2 && (e.sealT -= dt) <= 0) { e.sealT = LOVER.muhur.every; laySeals(w, e); }
}
