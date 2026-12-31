/* ============================================================================
 * foes.js — Sekiz rakip. Her biri ilk bakışta silueti ve duruşuyla tanınır: kambur yaban domuzu, sorguçlu uzun turna, tombul davulcu, çömelmiş
 * kuzgun, dal boynuzlu avcı, yürüyen kale, zincirini çeviren cellat, bodur havancı. Çağ onları yeniden giydirir (ages.js).
 * Saldırıları ve süreleri kurallar belirler; buradaki hareket kuralın evresinden okunur (motion.js).
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { EDGE, both, dark, disc, duskOf, ease, fine, form, ink, mix, oval, pale, seam, stamp, vein } from './kit.js';
import { CHEST, CREST, SHOULDER, chain, wearOf } from './ages.js';
import { LEG, SLEEVE, paintFoot } from './garb.js';
import { ARM, arrow } from './arms.js';
import { figure } from './rig.js';
import { M, over, phase, pose, reset, strain } from './motion.js';

export { arrow };

/* ==================== RENKLER ==================== */
/* Rolün kendi rengi değişmez, oyuncu onu her çağda tanır; madeni, ışığı ve kumaşının tonu çağdan gelir. */
const OWN = {
  hamleci: { body: '#a4512c', cape: '#4a2320', cloth: '#5a2c20', leather: '#6b3421', boot: '#3a1d18', glove: '#6b3421', wood: '#8a5a33', arm: 'kurk', leg: 'kurk', mane: '#3a1c18' },
  mizrakci: { body: '#2f7f92', cape: '#dfeeee', cloth: '#1e4a58', leather: '#7a5a38', boot: '#1c3c48', glove: '#235564', wood: '#c7b184', arm: 'plaka', leg: 'zirh', mane: '#e8f4f2' },
  davulcu: { body: '#8a5a9c', cape: '#553263', cloth: '#553263', leather: '#5e3b2a', boot: '#3b2444', glove: '#a878b8', wood: '#7a4f2e', arm: 'kolluk', leg: 'salvar', mane: '#38203f' },
  akinci: { body: '#4a4d60', cape: '#23232f', cloth: '#2f303e', leather: '#54433a', boot: '#24242f', glove: '#33343f', wood: '#54433a', arm: 'sargi', leg: 'sargi', mane: '#23232f' },
  okcu: { body: '#3f7d4c', cape: '#2f5c3a', cloth: '#2c4a34', leather: '#6a4a30', boot: '#2d3d28', glove: '#5c4630', wood: '#a9743f', arm: 'bez', leg: 'bez', mane: '#1f4730' },
  kalkanli: { body: '#3a4d78', cape: '#2b385a', cloth: '#2b385a', leather: '#4a3a30', boot: '#525f7c', glove: '#5b6a8a', wood: '#6b4a30', arm: 'plaka', leg: 'zirh', mane: '#243357' },
  kancaci: { body: '#7a6a3c', cape: '#3a2f1e', cloth: '#4a3d26', leather: '#5a4030', boot: '#352b1c', glove: '#5a4a2c', wood: '#5a4030', arm: 'sargi', leg: 'bez', mane: '#3a2f1e' },
  havanci: { body: '#96566c', cape: '#4a2a3a', cloth: '#5b3546', leather: '#6b4a30', boot: '#3a2a34', glove: '#4a4250', wood: '#6b4a30', arm: 'bez', leg: 'bez', mane: '#c87a4a' }
};
const hex = v => Math.round(v).toString(16).padStart(2, '0'), blend = (a, b, k) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return `#${hex(mix(x >> 16, y >> 16, k))}${hex(mix((x >> 8) & 255, (y >> 8) & 255, k))}${hex(mix(x & 255, y & 255, k))}`; };
const pals = new Map();
/* Aynı rol ve çağ aynı nesneyi döndürür: hazır parça buna bağlıdır. */
export function foeLook(kin, cag = 1, soy = false) {
  const key = `${kin}${cag}${soy ? 'y' : ''}`; let p = pals.get(key);
  if (!p) {
    const own = OWN[kin], w = wearOf(cag), base = { ...own }; for (const k of ['body', 'cape', 'cloth', 'boot', 'leather', 'glove']) base[k] = blend(own[k], w.tint, k === 'body' ? 0.24 : 0.38);
    p = { ...base, metal: w.metal, trim: w.trim, glow: w.glow, core: w.core, horn: w.horn, rim: w.rim, steel: pale(w.metal, 0.5), lining: dark(base.cape, 0.3), sleeve: dark(base.body, 0.12) }; if (soy) p = { ...duskOf(p), glow: '#7ee2d0', core: '#eafffb', rim: '#a6f0dc' };
    pals.set(key, p = Object.freeze({ ...p, deep: dark(p.cape, 0.45), gleam: pale(p.cape, 0.22), kin, cag, soy, plated: kin === 'kalkanli' || kin === 'mizrakci' }));
  }
  return p;
}
/* Çağın süsünü yerine ve boyuna oturtur. */
const place = (c, p, list, x, y, k, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(k, k); list[p.cag - 1](c, p); c.restore(); };
const eye = (c, p, x, y, r = 2, tall = 1) => { oval(c, x, y, r + 1.7, (r + 1.2) * tall, '#0d0710'); oval(c, x, y, r, r * tall, p.glow); disc(c, x + 0.3, y - 0.3, r * 0.45, p.core, null); };
const slit = (c, p, d) => { ink(c, d, '#0d0710', EDGE, 1.2); };

/* ==================== BEDENLER ==================== */
/* Yollar yarım birimdir: kalça (0, 0), omuzların ve boynun yüksekliği B'dedir. torso, head(c, p, sırt) • pad(c, p): (0, 0) omuz eklemi */
const B = {
  hamleci: { hip: -4.2, sh: 11.2, top: -14.6, neck: -15.4, jut: 4, arm: 9.6, fore: 9.8, thigh: 9.6, shin: 9.2, ankle: 2.2, hips: 4.4, stance: 8.6, stride: 7.4, thick: 1.18, pad: 1 },
  mizrakci: { hip: -7.4, sh: 7.4, top: -18.2, neck: -21.6, jut: 0.6, arm: 10.4, fore: 10.4, thigh: 12.4, shin: 11.8, ankle: 2.2, hips: 2.8, stance: 6, stride: 8, thick: 0.8, pad: 0.86 },
  davulcu: { hip: -4, sh: 10.4, top: -14.8, neck: -17.6, jut: 0.5, arm: 8.6, fore: 8.8, thigh: 9, shin: 8.6, ankle: 2.2, hips: 5, stance: 7.4, stride: 5, thick: 1.08, pad: 0.8 },
  akinci: { hip: -4.4, sh: 7, top: -13.6, neck: -16, jut: 2.6, arm: 9.2, fore: 9.4, thigh: 10.4, shin: 10, ankle: 2.2, hips: 3, stance: 7, stride: 8.6, thick: 0.72, pad: 0.72 },
  okcu: { hip: -6.4, sh: 7.2, top: -16.4, neck: -19.4, jut: 0.8, arm: 10, fore: 9.8, thigh: 11.4, shin: 11, ankle: 2.2, hips: 2.8, stance: 5.8, stride: 7.6, thick: 0.78, pad: 0.76 },
  kalkanli: { hip: -5.4, sh: 13, top: -17.4, neck: -17.8, jut: 1, arm: 10.4, fore: 10.2, thigh: 10.4, shin: 10, ankle: 2.2, hips: 5.4, stance: 8.8, stride: 5.6, thick: 1.42, pad: 1.24 },
  kancaci: { hip: -6, sh: 9.8, top: -16.8, neck: -18.6, jut: 1.8, arm: 11.6, fore: 11.6, thigh: 11, shin: 10.6, ankle: 2.2, hips: 3.8, stance: 7, stride: 7, thick: 0.98, pad: 0.96 },
  havanci: { hip: -3, sh: 11, top: -13, neck: -14.6, jut: 1.4, arm: 8.8, fore: 8.8, thigh: 8.4, shin: 8, ankle: 2.2, hips: 5, stance: 8, stride: 5, thick: 1.2, pad: 0.9 }
};
const SHAPE = {
  /* Yaban domuzu miğferli hücumcu: fıçı göğüs, kürk yaka, yukarı kıvrık dişler. */
  hamleci: {
    torso(c, p, rear) {
      form(c, 'M-17,-4 L-22,18 L-14,14 L-10,22 L-2,13 L6,21 L11,13 L20,17 L17,-4 Z', p.cloth, 'bez'); form(c, 'M-22,-28 Q-20,-38 -4,-37 L12,-35 Q24,-33 23,-22 L19,-6 Q17,4 0,5 Q-16,4 -18,-6 Z', p.body, 'deri');
      if (rear) { form(c, 'M-20,-34 L-12,-10 L-8,-18 L-4,2 L1,-12 L6,3 L9,-16 L14,-8 L20,-34 Z', p.mane, 'bez'); seam(c, 'M-8,-30 L-6,-10 M2,-32 L2,-6 M11,-30 L10,-12', dark(p.mane, 0.5), 1.6); return; }
      seam(c, 'M-14,-8 Q-6,-3 0,-7 Q8,-3 16,-8 M-15,-15 Q-10,-12 -8,-15', dark(p.body, 0.5), 1.6); form(c, 'M-12,-31 Q4,-36 19,-28 L17,-12 Q4,-5 -10,-12 Z', p.metal, 'celik', EDGE, 2); seam(c, 'M-10,-27 Q4,-31 17,-25', pale(p.metal, 0.5), 1.4); place(c, p, CHEST, 4, -20, 0.74);
      form(c, 'M-19,-5 Q0,3 19,-5 L19,3 Q0,11 -19,3 Z', p.leather, 'deri', EDGE, 2); form(c, 'M-5,-1 L7,-1.4 L8,8 L-4,8.6 Z', p.trim, 'celik', EDGE, 1.7); for (const x of [-14, 13]) form(c, `M${x - 3},4 L${x + 3},4 L${x},14 Z`, p.horn, 'celik', EDGE, 1.4);
    },
    head(c, p, rear) {
      if (rear) { form(c, 'M-17,2 Q-22,-24 0,-32 Q21,-26 17,2 Q0,10 -17,2 Z', p.body, 'deri'); form(c, 'M-9,6 L-11,-6 L-7,-10 L-13,-22 L-6,-24 L-8,-38 L0,-31 L8,-38 L6,-24 L13,-22 L7,-10 L11,-6 L8,6 L0,-2 Z', p.mane, 'bez'); place(c, p, CREST, 0, -30, 0.92); return; }
      form(c, 'M-10,2 L-24,4 L-17,-4 L-28,-9 L-18,-14 L-27,-24 L-16,-25 L-20,-38 L-8,-33 L-4,-44 L3,-33 Z', p.mane, 'bez'); form(c, 'M-13,-1 Q-17,-24 0,-29 Q13,-31 18,-20 L32,-13 Q36,-6 32,1 L18,6 Q0,12 -13,-1 Z', p.body, 'deri');
      form(c, 'M-12,-18 Q-6,-31 6,-30 Q16,-28 19,-19 L30,-14 L29,-10 L14,-12 L6,-8 Q-6,-8 -12,-18 Z', p.metal, 'celik', EDGE, 2); seam(c, 'M-7,-20 Q0,-27 10,-25', pale(p.metal, 0.5), 1.5); oval(c, 32, -6, 4.4, 5.8, '#d98a6a', EDGE, 1.9); disc(c, 31.6, -8.4, 1.2, EDGE, null); disc(c, 32, -4, 1.2, EDGE, null);
      form(c, 'M15,4 Q30,8 34,-18 Q26,-4 14,-3 Z', p.horn, 'celik', EDGE, 1.8); form(c, 'M6,5 Q17,9 20,-9 Q13,-1 6,-1 Z', p.horn, 'celik', EDGE, 1.6); slit(c, p, 'M4,-19 L18,-14 L16,-8 L5,-11 Z'); ink(c, 'M7,-15.6 L15,-12.6 L8,-10.8 Z', p.glow, null); ink(c, 'M9,-14 L13,-12.6 L9.6,-11.8 Z', p.core, null); place(c, p, CREST, -2, -29, 0.92, -0.2);
    },
    pad(c, p) { form(c, 'M-12,-8 Q-2,-19 13,-12 Q22,-4 19,13 L9,9 L4,14 L-3,9 L-11,11 Z', p.metal, 'celik'); form(c, 'M-14,-6 L-9,-13 L-5,-8 L0,-16 L4,-10 L10,-15 L13,-8 L19,-8 L15,-1 L8,-4 L3,1 L-2,-4 L-8,0 Z', p.mane, 'bez', EDGE, 1.8); place(c, p, SHOULDER, 2, -3, 0.82); },
    cloth: [[{ at: [-6, -13], len: 24, w: [8, 9.5, 9, 7], hem: [0, 4, 1, 5, 0, 4, 1], folds: [[0.3, 'deep', 1.4, 1], [0.66, 'deep', 1.4, 2]], fill: 'cape', edge: null, trim: null, lay: 0, back: 1.4, weight: 1.2 }], []]
  },
  /* Turna: uzun boyun, gaga siper, göğe kalkan sorguç. */
  mizrakci: {
    torso(c, p, rear) {
      form(c, 'M-11,-4 L-17,30 L-8,26 L-3,34 L4,26 L10,33 L16,27 L11,-4 Z', p.cloth, 'bez'); seam(c, 'M-15,25 L-8,22 M5,22 L15,24', p.trim, 1.6); form(c, 'M-15,-38 Q0,-46 15,-38 L13,-22 L9,-8 L11,4 L-11,4 L-9,-8 L-13,-22 Z', p.body, 'bez'); for (const y of [-32, -25, -18, -11]) for (let x = -10; x <= 10; x += 5) ink(c, `M${x - 2.6},${y} L${x + 2.6},${y} L${x},${y + 5} Z`, x < 2 ? p.metal : dark(p.metal, 0.3), EDGE, 0.9);
      if (rear) { seam(c, 'M0,-42 L0,-4', p.trim, 2); } else { form(c, 'M-10,-42 L0,-32 L11,-42 L9,-46 L-8,-46 Z', p.trim, 'celik', EDGE, 1.7); place(c, p, CHEST, 0, -22, 0.72); }
      form(c, 'M-11,-7 Q0,-3 11,-7 L12,1 Q0,6 -12,1 Z', p.leather, 'deri', EDGE, 1.9); disc(c, 1, -1, 3.6, p.trim, EDGE, 1.5); if (!rear) { form(c, 'M-4,3 L6,3 L7,28 L1,33 L-5,28 Z', p.body, 'bez', EDGE, 1.8); seam(c, 'M1,7 L1,26', p.trim, 1.5); }
    },
    head(c, p, rear) {
      form(c, 'M-5,-4 L-6,7 Q0,10 6,7 L5,-4 Z', p.body, 'bez', EDGE, 1.8); place(c, p, CREST, -1, -31, 0.7, rear ? 0 : -0.12);
      if (rear) { form(c, 'M-12,-2 Q-15,-31 0,-33 Q15,-31 13,-2 Q0,7 -12,-2 Z', p.metal, 'celik'); seam(c, 'M0,-32 L0,2', p.trim, 2.6); return; }
      form(c, 'M-11,-2 Q-15,-31 1,-33 Q13,-32 14,-20 L38,-8 L14,-2 Q6,8 -4,5 Z', p.metal, 'celik'); form(c, 'M13,-20 L38,-8 L14,-5 Q9,-12 13,-20 Z', p.trim, 'celik', EDGE, 1.8); seam(c, 'M16,-11 L32,-8.4', dark(p.trim, 0.55), 1.4); slit(c, p, 'M-2,-20 Q6,-24 13,-18 L12,-13 Q4,-13 -1,-16 Z'); eye(c, p, 6, -17, 2.2, 0.8); seam(c, 'M-9,-24 Q-4,-31 4,-30', pale(p.metal, 0.6), 1.5); for (const [x, y] of [[-7, -9], [-4, -3], [3, 0]]) disc(c, x, y, 1.2, p.trim, null);
    },
    pad(c, p) { form(c, 'M-9,-8 Q2,-15 14,-7 Q18,2 14,12 L2,10 L-8,8 Z', p.metal, 'celik'); seam(c, 'M-6,5 L13,7', p.trim, 1.8); place(c, p, SHOULDER, 2, -3, 0.72); },
    cloth: [[{ at: [-3, -17], len: 32, w: [4, 6, 8, 8, 6], hem: [0, 6, 1, 7, 0], folds: [[0.35, 'deep', 1.2, 1], [0.7, 'deep', 1.2, 2]], fill: 'cape', edge: 'rim', trim: null, lay: 0, fly: 1.3 }, { at: [-3, -36], len: 24, w: [2, 4, 4.6, 3.6, 1], hem: [0, 3, 0], folds: [[0.5, 'glow', 1, 1]], fill: 'cape', edge: null, trim: null, lay: 2, back: 2, weight: 0.5, fly: 2 }], [{ at: [0, -17], len: 32, w: [6, 7, 8, 9], hem: [0, 5, 1, 6, 0], folds: [[0.33, 'deep', 1.3, 1], [0.66, 'deep', 1.3, 1]], fill: 'cape', edge: null, trim: 'trim', lay: 1 }]]
  },
  /* Davulcu: koca karın, sarkık kulaklar, üç tüylü başlık. */
  davulcu: {
    torso(c, p, rear) {
      form(c, 'M-24,-12 Q-22,-36 0,-36 Q22,-36 24,-12 Q25,12 10,17 Q0,20 -10,17 Q-25,12 -24,-12 Z', p.body, 'bez'); seam(c, 'M-20,-4 Q0,4 20,-4', dark(p.body, 0.45), 1.6);
      if (rear) { form(c, 'M-15,-34 L-19,16 L-7,11 L0,20 L7,11 L19,16 L15,-34 Z', p.cape, 'bez'); seam(c, 'M-9,-30 L-11,10 M0,-32 L0,12 M9,-30 L11,10', p.trim, 1.5); place(c, p, CHEST, 0, -14, 0.8); return; }
      seam(c, 'M-17,-30 L16,4 M17,-30 L-14,4', EDGE, 7); seam(c, 'M-17,-30 L16,4 M17,-30 L-14,4', p.leather, 4.4); seam(c, 'M-17,-30 L16,4 M17,-30 L-14,4', p.trim, 1); form(c, 'M-10,-37 Q0,-30 11,-37 L8,-28 Q0,-23 -8,-28 Z', p.trim, 'bez', EDGE, 1.7);
    },
    head(c, p, rear) {
      both(c, k => { form(k, 'M10,-20 Q32,-40 42,-28 Q36,-6 12,-6 Z', p.body, 'ten', EDGE, 2); ink(k, 'M15,-18 Q30,-31 37,-26 Q31,-10 16,-10 Z', dark(p.body, 0.5), null); disc(k, 34, -14, 3, null, p.trim, 2); });
      form(c, 'M-17,-12 Q-17,-33 1,-34 Q19,-33 18,-12 Q16,2 1,4 Q-15,2 -17,-12 Z', p.body, 'ten'); form(c, 'M-18,-20 Q0,-31 19,-20 L18,-30 Q0,-42 -17,-30 Z', p.metal, 'celik', EDGE, 2); for (const [x, h] of [[-9, -52], [0, -60], [9, -52]]) { form(c, `M${x * 0.6 - 3},-35 Q${x - 8},${h + 12} ${x},${h} Q${x + 8},${h + 12} ${x * 0.6 + 3},-35 Z`, x ? p.trim : p.glow, 'bez', EDGE, 1.7); seam(c, `M${x * 0.6},-37 L${x},${h + 7}`, dark(p.trim, 0.5), 1); }
      place(c, p, CREST, 0, -30, 0.7); if (rear) return; oval(c, 4, -8, 7, 5, pale(p.body, 0.28), EDGE, 1.7); disc(c, 2, -8.6, 1.2, EDGE, null); disc(c, 7, -8.6, 1.2, EDGE, null); eye(c, p, -4, -17, 3); eye(c, p, 12, -17, 2.8); form(c, 'M-5,-1 Q5,5 15,-2 L12,4 Q5,7 -2,3 Z', '#2a1024', 'ten', EDGE, 1.4); ink(c, 'M0,1 L1.6,5 L4,2 Z M8,2 L10,5.4 L12,0 Z', p.horn, null); seam(c, 'M-9,-23 L-1,-21 M8,-21 L16,-23', dark(p.body, 0.6), 2.4);
    },
    pad(c, p) { form(c, 'M-10,-6 Q2,-16 15,-8 Q19,3 14,12 Q3,7 -9,10 Z', p.cape, 'bez'); seam(c, 'M-8,7 Q3,4 14,9', p.trim, 2); place(c, p, SHOULDER, 2, -4, 0.66); },
    front: ARM.drum,
    cloth: [[{ at: [-4, -12], len: 22, w: [8, 10, 11], hem: [0, 3, 0, 3, 0], folds: [[0.4, 'deep', 1.4, 1]], fill: 'cape', edge: null, trim: 'trim', lay: 0 }], []]
  },
  /* Kuzgun akıncı: gaga maske, tüy yaka, açılan tüy kanatlar. */
  akinci: {
    torso(c, p, rear) {
      form(c, 'M-10,-4 L-14,16 L-6,12 L0,21 L6,12 L14,16 L10,-4 Z', p.cloth, 'bez'); form(c, 'M-14,-30 Q0,-36 14,-30 L10,-12 L11,3 L-11,3 L-10,-12 Z', p.body, 'deri'); if (!rear) { seam(c, 'M-11,-26 L9,-2 M11,-26 L-9,-2', EDGE, 6); seam(c, 'M-11,-26 L9,-2 M11,-26 L-9,-2', p.leather, 3.6); place(c, p, CHEST, 0, -14, 0.56); }
      form(c, 'M-22,-28 L-24,-12 L-17,-18 L-15,-7 L-9,-16 L-5,-5 L0,-15 L5,-5 L9,-16 L15,-7 L17,-18 L24,-12 L22,-28 Q0,-42 -22,-28 Z', p.mane, 'bez'); seam(c, 'M-17,-26 L-18,-18 M-9,-28 L-9,-16 M0,-29 L0,-17 M9,-28 L9,-16 M17,-26 L18,-18', p.gleam, 1.4); form(c, 'M-11,-4 Q0,0 11,-4 L12,3 Q0,8 -12,3 Z', p.leather, 'deri', EDGE, 1.8);
    },
    head(c, p, rear) {
      form(c, 'M-7,1 L-23,3 L-16,-7 L-30,-12 L-17,-18 L-27,-30 L-12,-28 L-13,-44 L1,-32 Z', p.mane, 'bez'); if (rear) { form(c, 'M-14,0 Q-18,-32 0,-33 Q18,-32 15,0 Q0,8 -14,0 Z', p.mane, 'bez'); seam(c, 'M-6,-28 L-8,-4 M0,-31 L0,0 M6,-28 L8,-4', p.gleam, 1.6); place(c, p, CREST, 0, -31, 0.8); return; }
      form(c, 'M-12,-2 Q-16,-31 1,-32 Q16,-32 16,-18 Q15,2 0,5 Q-8,5 -12,-2 Z', p.body, 'deri'); form(c, 'M8,-24 Q30,-25 42,-1 Q26,-9 12,-1 Q4,-12 8,-24 Z', p.horn, 'celik'); ink(c, 'M11,-9 Q26,-13 42,-1 Q26,-9 12,-1 Z', 'rgba(10,4,18,0.3)', null); disc(c, 19, -17, 1.6, EDGE, null); seam(c, 'M12,-20 Q24,-20 33,-9', '#ffffff', 1.1);
      disc(c, 3, -17, 7.6, p.metal, EDGE, 2); disc(c, 3, -17, 4.8, '#140d14', null); disc(c, 3.6, -17, 3, p.glow, null); disc(c, 4.4, -18, 1.1, p.core, null); seam(c, 'M-11,-18 L-4.6,-17', p.leather, 2.6); place(c, p, CREST, -3, -31, 0.8, -0.3);
    },
    pad(c, p) { form(c, 'M-10,-6 L-2,-13 L6,-9 L14,-12 L13,-3 L20,2 L12,5 L13,13 L4,8 L-2,14 L-6,6 L-12,6 Z', p.mane, 'bez'); place(c, p, SHOULDER, 2, -2, 0.66); },
    cloth: [[{ at: [-5, -12], len: 27, w: [5, 8, 9.6, 8, 4], hem: [0, 7, 2, 9, 3, 8, 0], folds: [[0.25, 'gleam', 1, 1], [0.5, 'deep', 1.5, 1], [0.75, 'gleam', 1, 1]], fill: 'cape', edge: 'trim', trim: null, lay: 0, back: 1.9, weight: 0.8, fly: 1.4 }, { at: [1, -12], len: 25, w: [4, 7, 8, 7, 3], hem: [0, 6, 2, 8, 0], folds: [[0.33, 'gleam', 1, 1], [0.66, 'deep', 1.4, 1]], fill: 'cape', edge: null, trim: null, lay: 0, back: 0.9, weight: 0.8, fly: 1.4 }], [{ at: [0, -13], len: 28, w: [7, 9, 11, 10], hem: [0, 7, 1, 9, 1, 7, 0], folds: [[0.2, 'gleam', 1, 1], [0.4, 'deep', 1.4, 1], [0.6, 'gleam', 1, 1], [0.8, 'deep', 1.4, 1]], fill: 'cape', edge: null, trim: null, lay: 1 }]]
  },
  /* Orman avcısı: dal boynuzlu kapüşon, yaprak pelerin, sırtında sadak. */
  okcu: {
    torso(c, p, rear) {
      if (!rear) { form(c, 'M-17,-38 L-9,-42 L-3,-20 L-10,-16 Z', p.leather, 'deri', EDGE, 1.8); for (const [x, y] of [[-19, -52], [-14, -55], [-9, -52]]) { seam(c, `M${x + 4},${y + 14} L${x},${y}`, p.wood, 2); form(c, `M${x - 3.4},${y + 3} L${x},${y - 6} L${x + 3.4},${y + 3} Z`, p.trim, 'bez', EDGE, 1.2); } }
      form(c, 'M-11,-4 L-16,20 L-8,16 L-2,25 L4,16 L10,23 L15,16 L11,-4 Z', p.cloth, 'bez'); form(c, 'M-14,-34 Q0,-41 14,-34 L11,-18 L9,-8 L11,3 L-11,3 L-9,-8 L-11,-18 Z', p.leather, 'deri'); form(c, 'M-20,-34 Q-8,-43 0,-41 Q10,-43 20,-34 L23,-14 L16,-18 L15,-7 L9,-13 L5,-3 L0,-12 L-5,-2 L-9,-12 L-15,-6 L-16,-17 L-23,-13 Z', p.body, 'bez'); seam(c, 'M-14,-32 L-15,-19 M-6,-37 L-6,-14 M5,-37 L5,-14 M14,-32 L15,-19', dark(p.body, 0.5), 1.4);
      form(c, 'M-11,-6 Q0,-2 11,-6 L12,2 Q0,7 -12,2 Z', p.leather, 'deri', EDGE, 1.9); if (rear) { form(c, 'M-15,-36 L-3,-42 L12,0 L1,6 Z', p.leather, 'deri'); seam(c, 'M-12,-28 L0,-34 M-3,-8 L8,-13', p.trim, 2); for (const [x, y] of [[-20, -52], [-14, -56], [-8, -52]]) { seam(c, `M${x + 4},${y + 14} L${x},${y}`, p.wood, 2); form(c, `M${x - 3.4},${y + 3} L${x},${y - 6} L${x + 3.4},${y + 3} Z`, p.trim, 'bez', EDGE, 1.2); } } else place(c, p, CHEST, 0, -24, 0.56);
    },
    head(c, p, rear) {
      both(c, k => { for (const [col, w] of [[EDGE, 7.4], [p.horn, 4], [pale(p.horn, 0.5), 1]]) seam(k, 'M7,-28 Q14,-40 25,-42 M17,-39 Q18,-50 26,-57 M25,-42 Q33,-44 37,-52 M12,-34 Q9,-43 12,-50', col, w); });
      form(c, 'M-15,2 Q-21,-18 -15,-31 L-9,-42 Q6,-46 16,-32 Q21,-17 16,2 L8,8 L1,3 L-7,9 Z', p.body, 'bez'); seam(c, 'M-10,-34 Q-15,-18 -11,-2 M10,-34 Q16,-18 11,-2', dark(p.body, 0.5), 1.6); place(c, p, CREST, 1, -38, 0.7);
      if (rear) { seam(c, 'M0,-41 L1,2', p.trim, 1.8); for (const [a, b] of [[-7, -26], [-7, -12], [8, -26], [8, -12]]) form(c, `M${a - 4},${b} Q${a},${b - 6} ${a + 4},${b} Q${a},${b + 6} ${a - 4},${b} Z`, p.mane, 'bez', EDGE, 1.2); return; }
      ink(c, 'M-9,-20 Q2,-34 14,-20 Q15,-4 3,4 Q-9,-2 -9,-20 Z', '#0a100d', p.mane, 2.4); eye(c, p, -1, -15, 2.4, 0.75); eye(c, p, 9, -15, 2.2, 0.75); form(c, 'M-10,-27 Q2,-41 15,-26 Q7,-30 2,-23 Q-4,-30 -10,-27 Z', p.trim, 'bez', EDGE, 1.6); seam(c, 'M-4,-4 Q3,-1 10,-4', p.mane, 3);
    },
    pad(c, p) { form(c, 'M-10,-7 Q2,-15 13,-9 L18,3 L11,2 L9,12 L3,5 L-3,12 L-6,4 L-12,6 Z', p.body, 'bez'); seam(c, 'M-4,-8 L-3,4 M5,-9 L6,3', dark(p.body, 0.5), 1.3); place(c, p, SHOULDER, 2, -3, 0.62); },
    cloth: [[{ at: [-2, -17], len: 34, w: [5, 8, 11, 12, 9], hem: [0, 5, 1, 7, 0, 6, 2, 5, 0], folds: [[0.25, 'deep', 1.4, 1], [0.5, 'gleam', 1, 1], [0.75, 'deep', 1.4, 1]], fill: 'cape', edge: null, trim: null, lay: 0, fly: 1.2 }], [{ at: [0, -17], len: 32, w: [7, 9, 11, 12], hem: [0, 5, 1, 7, 0, 5, 0], folds: [[0.25, 'deep', 1.4, 1], [0.5, 'gleam', 1, 1], [0.75, 'deep', 1.4, 1]], fill: 'cape', edge: null, trim: null, lay: 1 }]]
  },
  /* Yürüyen kale: mazgallı miğfer omuzlara gömülü, levha levha zırh. */
  kalkanli: {
    torso(c, p, rear) {
      form(c, 'M-21,-3 L-27,22 L-9,20 L-5,12 L5,12 L9,20 L27,22 L21,-3 Z', p.cloth, 'bez'); form(c, 'M-21,-1 L-25,15 L-11,13 L-7,1 Z', p.metal, 'celik', EDGE, 1.9); form(c, 'M21,-1 L25,15 L11,13 L7,1 Z', p.metal, 'celik', EDGE, 1.9); form(c, 'M-28,-34 Q0,-46 28,-34 L25,-14 L20,-4 Q0,6 -20,-4 L-25,-14 Z', p.metal, 'celik', EDGE, 2.6);
      for (const y of [-20, -11]) { seam(c, `M${-24 - (y + 11) * 0.2},${y} Q0,${y + 9} ${24 + (y + 11) * 0.2},${y}`, dark(p.metal, 0.6), 2); seam(c, `M${-22 - (y + 11) * 0.2},${y + 2.4} Q0,${y + 11} ${22 + (y + 11) * 0.2},${y + 2.4}`, pale(p.metal, 0.45), 1); } if (rear) { form(c, 'M-14,-36 L-18,20 L0,26 L18,20 L14,-36 Z', p.body, 'bez'); seam(c, 'M0,-34 L0,20 M-15,-6 L15,-6', p.trim, 2.4); return; } place(c, p, CHEST, 0, -22, 0.92);
      form(c, 'M-21,-5 Q0,4 21,-5 L22,4 Q0,13 -22,4 Z', p.leather, 'deri', EDGE, 2.1); form(c, 'M-7,-1 L7,-1 L8,10 L0,15 L-8,10 Z', p.trim, 'celik', EDGE, 1.9); disc(c, 0, 5, 2.4, p.glow, EDGE, 1.2);
    },
    head(c, p, rear) {
      form(c, 'M-17,4 L-19,-26 L-19,-38 L-11,-38 L-11,-32 L-4,-32 L-4,-40 L5,-40 L5,-32 L12,-32 L12,-38 L20,-38 L20,-26 L18,4 Q0,13 -17,4 Z', p.metal, 'tas', EDGE, 2.4); seam(c, 'M-18,-25 L19,-25', p.trim, 3); place(c, p, CREST, 0.5, -37, 0.8); if (rear) { seam(c, 'M0,-24 L0,8 M-17,-10 L18,-10', dark(p.metal, 0.55), 2); return; }
      ink(c, 'M-10,-19 L17,-19 L16.6,-11 L8,-11 L6.4,4 L1.6,4 L0,-11 L-9,-11 Z', '#0b0913', EDGE, 1.7); eye(c, p, -3.6, -15, 2.4, 0.7); eye(c, p, 11.6, -15, 2.4, 0.7); for (const [x, y] of [[-13, -4], [-9, 1], [12, -4], [11, 1], [-13, -30], [14, -30]]) disc(c, x, y, 1.3, p.trim, null); seam(c, 'M-15,-21 L-14,0', pale(p.metal, 0.6), 1.7);
    },
    pad(c, p) { form(c, 'M-13,-11 Q0,-23 17,-14 Q25,0 20,18 L-9,14 Z', p.metal, 'celik', EDGE, 2.4); seam(c, 'M-12,2 Q4,-3 21,6', dark(p.metal, 0.6), 2); seam(c, 'M-10,10 Q5,8 19,14', p.trim, 2.2); place(c, p, SHOULDER, 3, -7, 0.92); },
    cloth: [[{ at: [-3, -17], len: 30, w: [9, 11, 12, 12], hem: [0, 3, 0, 4, 0, 3, 0], folds: [[0.3, 'deep', 1.6, 1], [0.7, 'deep', 1.6, 1]], fill: 'cape', edge: null, trim: 'trim', lay: 0, weight: 1.4 }], []]
  },
  /* Zincirci: kova miğferinde tek göz, çapraz zincirler, uzun kollar. */
  kancaci: {
    torso(c, p, rear) {
      form(c, 'M-14,-4 L-19,24 L-10,18 L-4,29 L3,18 L10,27 L17,21 L14,-4 Z', p.cloth, 'bez'); form(c, 'M-20,-33 Q0,-41 20,-33 L16,-14 L13,-3 L-13,-3 L-16,-14 Z', p.body, 'deri'); seam(c, 'M-8,-24 Q0,-20 8,-24 M-7,-14 Q0,-11 7,-14 M0,-28 L0,-8', dark(p.body, 0.5), 1.7); chain(c, -17, -30, 12, -2, 2, 10, p.steel); chain(c, 17, -30, -12, -2, 2, 10, p.steel);
      if (rear) { form(c, 'M-14,-35 L-17,18 L-6,12 L0,22 L7,12 L16,18 L13,-35 Z', p.mane, 'bez'); seam(c, 'M-7,-31 L-8,8 M6,-31 L7,8', p.gleam, 1.4); } else place(c, p, CHEST, 0, -17, 0.56); form(c, 'M-14,-6 Q0,0 14,-6 L15,3 Q0,9 -15,3 Z', p.leather, 'deri', EDGE, 2); disc(c, 1, 0, 4, p.steel, EDGE, 1.7); disc(c, 1, 0, 1.6, p.glow, null); chain(c, -13, 3, 3, 5, 9, 6, p.steel);
    },
    head(c, p, rear) {
      form(c, 'M-15,2 Q-22,-32 0,-38 Q21,-35 17,2 L9,9 L0,4 L-9,10 Z', p.mane, 'bez'); if (rear) { seam(c, 'M-16,-16 Q0,-8 17,-16', p.metal, 5); disc(c, 0, -12, 4, p.steel, EDGE, 2); place(c, p, CREST, 0, -36, 0.8); return; }
      form(c, 'M-11,-30 Q3,-37 17,-29 L17,-6 L8,7 L-2,6 L-11,-6 Z', p.metal, 'celik'); disc(c, 4, -17, 8.4, '#120b10', EDGE, 2.2); disc(c, 4.6, -17, 5.6, p.glow, null); oval(c, 5.4, -17, 1.7, 4.4, '#1d0a08'); disc(c, 2.8, -19.6, 1.5, p.core, null); for (const y of [-4, 0]) seam(c, `M-4,${y} L12,${y}`, '#120b10', 2.2); for (const [x, y] of [[-8, -27], [14, -27], [-8, -7], [14, -7]]) disc(c, x, y, 1.7, p.trim, EDGE, 1.1); seam(c, 'M-8,-23 L-8,-11', pale(p.metal, 0.6), 1.6); place(c, p, CREST, 1, -34, 0.8);
    },
    pad(c, p) { form(c, 'M-11,-9 Q2,-18 16,-9 Q21,3 15,15 L4,11 L-9,12 Z', p.metal, 'celik'); seam(c, 'M-9,8 L16,11', p.trim, 2); place(c, p, SHOULDER, 2, -4, 0.76); },
    cloth: [[{ at: [-4, -17], len: 26, w: [6, 8, 8.5, 6], hem: [0, 6, 1, 7, 0, 5, 0], folds: [[0.35, 'deep', 1.4, 1], [0.7, 'deep', 1.4, 1]], fill: 'cape', edge: null, trim: null, lay: 0 }], []]
  },
  /* Havancı: alev gözlüğü, örgülü sakal, sırtında gülleler. */
  havanci: {
    torso(c, p, rear) {
      if (!rear) { disc(c, -22, -22, 9, '#2c2a36', EDGE, 2.2); disc(c, -24.6, -25, 2.6, 'rgba(255,255,255,0.4)', null); disc(c, -24, -5, 8.4, '#2c2a36', EDGE, 2.2); disc(c, -26, -8, 2.4, 'rgba(255,255,255,0.4)', null); vein(c, 'M-18,-30 q3,-6 8,-4', p.glow, p.core, 1.4); }
      form(c, 'M-22,-24 Q-19,-34 0,-33 Q20,-34 23,-22 Q25,4 12,14 Q0,18 -12,14 Q-25,4 -22,-24 Z', p.body, 'bez'); if (rear) { for (const [x, y] of [[-11, -20], [11, -20], [0, -2]]) { disc(c, x, y, 10.6, '#2c2a36', EDGE, 2.4); disc(c, x - 3, y - 3.6, 2.8, 'rgba(255,255,255,0.4)', null); vein(c, `M${x + 2},${y - 10} q3,-5 8,-3`, p.glow, p.core, 1.4); } seam(c, 'M-20,-30 L18,8 M20,-30 L-18,8', p.leather, 5); return; }
      form(c, 'M-13,-12 L15,-12 L18,17 L-15,17 Z', p.leather, 'deri', EDGE, 2); seam(c, 'M-11,-12 L-16,-30 M13,-12 L17,-30', p.leather, 5); form(c, 'M-6,0 L8,0 L7,11 L-5,11 Z', dark(p.leather, 0.3), 'deri', EDGE, 1.6); seam(c, 'M-3,1 L-3,-6 M2,1 L2,-7 M6,1 L6,-5', p.steel, 2.2); place(c, p, CHEST, 15, -20, 0.4); form(c, 'M-20,-7 Q0,0 21,-7 L22,1 Q0,8 -21,1 Z', dark(p.leather, 0.35), 'deri', EDGE, 1.9); form(c, 'M-4,-5 L8,-5 L8,4 L-4,4 Z', p.trim, 'celik', EDGE, 1.7);
    },
    head(c, p, rear) {
      form(c, 'M-15,-10 Q-16,-32 1,-33 Q18,-32 17,-10 Q15,4 1,5 Q-13,4 -15,-10 Z', '#d9946a', 'ten'); form(c, 'M-18,-18 Q-16,-42 1,-43 Q20,-42 20,-18 Q1,-26 -18,-18 Z', p.metal, 'celik'); seam(c, 'M-12,-30 Q-6,-38 2,-39', pale(p.metal, 0.6), 1.7); place(c, p, CREST, 1, -40, 0.8); if (rear) { form(c, 'M-15,-18 Q1,-11 18,-18 L15,2 Q0,10 -13,2 Z', p.mane, 'bez'); return; }
      form(c, 'M-14,-8 Q-4,-4 2,-7 Q10,-4 17,-8 L21,6 L15,4 L13,16 L6,9 L2,22 L-3,10 L-10,17 L-10,5 L-17,7 Z', p.mane, 'bez'); seam(c, 'M-8,0 L-9,10 M2,0 L2,15 M11,0 L12,10', dark(p.mane, 0.45), 1.7); form(c, 'M-1,8 L5,8 L4,12 L0,12 Z', p.trim, 'celik', EDGE, 1.2); form(c, 'M1,-15 Q9,-14 8,-8 Q4,-4 0,-8 Z', '#e8a57c', 'ten', EDGE, 1.6);
      seam(c, 'M-16,-19 L18,-19', p.leather, 5); for (const x of [-4, 12]) { disc(c, x, -18, 7, p.trim, EDGE, 2); disc(c, x, -18, 4.6, p.glow, EDGE, 1); disc(c, x - 1.6, -19.8, 1.5, '#ffffff', null); }
    },
    pad(c, p) { form(c, 'M-10,-8 Q3,-17 16,-8 Q19,4 14,12 L-9,10 Z', p.metal, 'celik'); seam(c, 'M-8,6 L15,8', p.trim, 2); place(c, p, SHOULDER, 2, -4, 0.7); },
    cloth: [[], []]
  }
};

/* ==================== TAŞIDIKLARI ==================== */
/* hold: silahlı elin eşyası • spare: öteki elinki. arm: { pal, e, k } */
const dagger = (g, a, flash) => stamp(g, ARM.dagger, a.pal, flash);
const CARRY = {
  hamleci: { hold(g, a, flash) { stamp(g, ARM.lance, a.pal, flash); } }, mizrakci: { hold(g, a, flash) { stamp(g, ARM.spear, a.pal, flash); } }, akinci: { hold: dagger, spare: dagger, under: true, over: true },
  okcu: {
    hold(g, a, flash, p) { const x = -10 - p.pull * 12; stamp(g, ARM.bow, a.pal, flash); g.strokeStyle = flash ? '#ffffff' : '#f4ecd8'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-10, -26.4); g.lineTo(x, 0); g.lineTo(-10, 26.4); g.stroke(); if (a.e.state === 'windup' && p.pull > 0.08) { arrow(g, x); if (p.pull > 0.6) { g.globalAlpha *= (p.pull - 0.6) * 1.6; g.fillStyle = a.pal.glow; g.beginPath(); g.arc(x + 34, 0, 4.4, 0, TAU); g.fill(); g.globalAlpha /= (p.pull - 0.6) * 1.6; } } }
  },
  kalkanli: { hold(g, a, flash) { stamp(g, ARM.mace, a.pal, flash); }, spare(g, a, flash) { if (!a.e.broken) { g.scale(0.86, 0.86); stamp(g, ARM.shield, a.pal, flash); } }, under: false, over: true },
  /* Zincir elden çengele uzanır; fırlatılınca kuralların boyuna kadar açılır, kurulurken başın üstünde döner. */
  kancaci: { hold(g, a, flash, p) { const { e } = a, far = e.move?.kind === 'kanca' && p.pull > 0 ? mix(12, Math.max(14, (e.move.len || 60) / a.k - 16), p.pull) : e.state === 'windup' ? 19 : 11; for (const [col, w, dash] of [[EDGE, 3.8, false], [flash ? '#ffffff' : a.pal.steel, 2, true]]) { g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash(DASH); g.beginPath(); g.moveTo(-3, 0); g.lineTo(far, 0); g.stroke(); } g.setLineDash(NONE); g.save(); g.translate(far, 0); g.scale(0.8, 0.8); stamp(g, ARM.hook, a.pal, flash); g.restore(); } },
  havanci: { hold(g, a, flash, p) { stamp(g, ARM.mortar, a.pal, flash); if (p.pull > 0.05) { const q = g.globalAlpha; g.globalAlpha = q * Math.min(1, p.pull); g.fillStyle = a.pal.glow; g.beginPath(); g.arc(25, 0, 2 + p.pull * 4.4, 0, TAU); g.fill(); g.fillStyle = a.pal.core; g.beginPath(); g.arc(25, 0, 1 + p.pull * 2.6, 0, TAU); g.fill(); g.globalAlpha = q; } } },
  davulcu: { hold(g, a, flash) { stamp(g, ARM.stick, a.pal, flash); }, spare(g, a, flash) { stamp(g, ARM.stick, a.pal, flash); }, under: true, over: true }
};
const DASH = [3.2, 2.4], NONE = [], FEET = fine([-10, -8, 28, 18], paintFoot);
/* front ve rear aynı boyayıcıdan çıkar; ikincisi sırttan görünüştür. */
const RIGS = Object.fromEntries(Object.entries(SHAPE).map(([kin, s]) => [kin, Object.freeze({
  b: B[kin], torso: [false, true].map(rear => fine([-40, -66, 80, 104], (c, p) => s.torso(c, p, rear))), head: [false, true].map(rear => fine([-46, -76, 96, 104], (c, p) => s.head(c, p, rear))), pad: fine([-22, -34, 58, 66], s.pad), front: s.front,
  upper: fine([-12, -10, 24, 36], (c, p) => SLEEVE[p.arm].upper(c, p)), fore: fine([-13, -12, 26, 42], (c, p) => SLEEVE[p.arm].fore(c, p)), thigh: fine([-12, -8, 24, 34], (c, p) => LEG[p.leg].thigh(c, p)), shank: fine([-12, -10, 24, 36], (c, p) => LEG[p.leg].shank(c, p)), foot: FEET,
  cloth: s.cloth, ...CARRY[kin]
})]));

/* ==================== HAREKET ==================== */
/* w: gerilme (0–1) • hit: vuruşun ilerleyişi • back: toparlanırken kalan savrulma. Her rolün hazırlığı uzaktan ayırt edilir. */
const MOVES = {
  /* Başını eğer, ayağını yere sürter, gövdesiyle mızrağının ardından atılır. */
  hamleci(e, w, hit, back, t) { const go = e.state === 'strike' ? ease(hit * 2) : back; M.out = 11 - w * 16 + go * 17; M.lean = 0.2 + w * 0.3 + go * 0.34; M.sink = w * 1.3 + go * 0.7; M.push = -w * 5 + go * 7; M.wide = 1 + w * 0.5 + go * 0.6; M.nod = w * 0.24; M.high = -2; if (w > 0.3) M.push += Math.sin(t * 34) * 0.7 * w; },
  /* Geriye yaylanır, mızrağı uzun çeker; saplarken bütün boyunu uzatır. */
  mizrakci(e, w, hit, back) { const go = e.state === 'strike' ? ease(hit) : back; if (e.move?.kind === 'yarik') { M.a = 0; M.high = 16 * w + go * 2; M.out = 6 + go * 24; M.a = (-0.9 * w) * (1 - go); } else M.out = 9 - w * 21 + go * 26; M.lean = -0.24 * w + 0.4 * go; M.sink = 0.9 * w + 0.8 * go; M.push = -4.6 * w + 9 * go; M.wide = 1 + 0.4 * w + 0.9 * go; M.high += 3 * w + 2 * go; },
  /* Çömelir, hançerlerini arkaya açar; havada kanatlanır, inerken ikisini birden saplar. */
  akinci(e, w, hit, back) { const turn = e.move?.kind === 'cark', up = e.state === 'strike' ? 1 : 0; M.lean = 0.24 + w * 0.3 - up * 0.2; M.sink = 0.9 + w * 1.7 + back * 1.4; M.wide = 1.3 + w * 0.5; M.off = true; M.a = 0.5 + w * 1.9 - back * 0.6; M.out = 13; M.high = 2 + up * 16 * (1 - hit); M.ox = -7 - w * 4 + back * 14; M.oy = -8 + w * 3 - up * 12 * (1 - hit); M.oang = 2.4 + w * 0.7 - up * 3 - back * 1.9; M.whirl = up * 1.4 + w * 0.5; if (up) { M.a = mix(-1.5, 0.9, hit); if (turn) M.aim = e.face + TAU * hit; } },
  /* Yayı kaldırır, kirişi yanağına çeker, nişanda donar; bırakınca kol geri sıçrar. */
  okcu(e, w, hit, back, t) { M.out = 17; M.high = 6 * Math.min(1, w * 2 + back); M.lean = -0.1 * w; M.wide = 1 + w * 0.4; M.pull = w; M.off = true; const free = e.state !== 'windup' ? 1 : 0; M.ox = free ? -5 - back * 6 : NaN; M.oy = -8 - back * 5; M.a = free && !back ? 0.5 : 0; if (w > 0.8) M.high += Math.sin(t * 40) * 0.25; },
  /* Kalkanı yana açar, gürzü başının üstüne kaldırır; indirince kalkanı düşük kalır. */
  kalkanli(e, w, hit, back) {
    const run = e.move?.kind === 'hamle', go = e.state === 'strike' ? ease(hit) : back, open = Math.max(w * 0.4, go); M.off = true; if (run) { M.a = 2.4; M.out = 10; M.lean = 0.16 + 0.3 * go + 0.1 * w; M.push = -3 * w + 7 * go; M.wide = 1.4; M.ox = 11 + 5 * go; M.oy = -6; M.oang = 0; M.sink = w; return; }
    M.a = e.state === 'strike' ? mix(-1.9, 1.1, hit) : w ? mix(0.7, -2, w) : back > 0.02 ? mix(-1, 1.2, back) : -2.2; M.own = !(w || go); M.out = M.own ? -3 : 13 + 6 * go; M.high = M.own ? 9 : 14 * w - 2 * go + (e.state === 'strike' ? 10 * (1 - hit) : 0); M.lean = -0.16 * w + 0.34 * go; M.sink = 0.6 * w + 1.3 * go; M.push = -3 * w + 6 * go; M.wide = 1 + 0.3 * w + 0.6 * go; M.ox = mix(10, -11, open); M.oy = mix(-5, 1, open); M.oang = -0.5 * open;
  },
  /* Çengeli başının üstünde döndürür, sonra kolunu uzatıp fırlatır. */
  kancaci(e, w, hit, back, t) { const thrown = e.move?.kind === 'kanca', go = e.state === 'strike' ? ease(hit) : back; if (e.state === 'windup' && w < 0.86) { M.own = true; M.snap = true; M.a = t * 13; M.out = 3; M.high = 28 * Math.min(1, w * 2); M.lean = -0.14 * w; M.sink = 0.5 * w; M.off = true; M.ox = 12; M.oy = -12; return; } M.a = go ? 0 : w ? -0.4 : 0.9; M.out = 12 + 9 * go - 14 * w; M.high = 6 * w + 3 * go; M.lean = -0.2 * w + 0.36 * go; M.push = -3 * w + 7 * go; M.wide = 1 + 0.8 * go; M.sink = 0.7 * go; M.pull = thrown ? go : 0; if (e.move?.kind === 'cark') { M.aim = e.face + TAU * (e.state === 'strike' ? hit : 0); M.out = 18; } },
  /* Diz kırıp namluyu göğe diker, fitil parlar; geri tepme onu sarsar. */
  havanci(e, w, hit, back) { const kick = e.state === 'strike' ? 1 - ease(hit * 1.6) : 0; M.off = true; M.out = 10 - kick * 9; M.high = 2 + w * 3; M.a = -0.2 - w * 0.5 + kick * -0.3; M.lean = -0.12 * w - 0.36 * kick; M.sink = 1.6 * w + 1.2 * kick; M.push = -kick * 5; M.wide = 1 + 0.5 * w; M.ox = 5; M.oy = -5 - w * 3; M.pull = Math.max(w, kick); },
  /* Tokmaklarını göğe kaldırır, ikisini birden indirir; yürürken tempo tutar. */
  davulcu(e, w, hit, back, t) { const roll = e.state === 'roam' ? Math.sin(t * 14) : 0, down = e.state === 'strike' ? 1 : back; M.own = true; M.off = true; M.out = 10; M.high = 4 + w * 21 + roll * 3.4 - down * 3; M.a = mix(0.9, -1.1, w) + (w ? 0 : roll * 0.4) - down * 0.2; M.ox = -9; M.oy = -10 - w * 19 - roll * 3.4 + down * 3; M.oang = Math.PI - M.a; M.lean = -0.18 * w + 0.12 * down; M.sink = 0.8 * w + down; M.nod = -0.2 * w + roll * 0.05; M.wide = 1 + down * 0.4; }
};
const arm = { pal: null, e: null, k: 1 }, GRIP = { hamleci: 15, mizrakci: 19 }, REST = { hamleci: 0.12, mizrakci: -0.9 };
/* Rakibi yerel birimde çizer. x, y, k: dünyadaki yeri ve ölçeği (kumaş dünyada yaşar) • cag: giysisinin çağı */
export function foe(g, e, kin, flash, x, y, k, clock, cag) {
  const pal = foeLook(kin, cag, !!e.cfg.soy), w = strain(e), hit = e.state === 'strike' ? phase(e) : 0, back = e.state === 'recover' ? 1 - ease(phase(e) * 1.25) : 0, busy = w || hit || e.state === 'strike' || back > 0.02; reset(e.face); M.snap = e.state === 'strike';
  MOVES[kin](e, w, hit, back, clock); if (!busy && REST[kin] !== undefined) { M.own = true; M.a = REST[kin]; } if (e.state === 'stagger') { M.own = true; M.a = 1.2; M.off = false; M.lean = -0.18 + Math.sin(clock * 8) * 0.1; M.nod = 0.35; M.sink = 1.4; M.wide = 1.4; M.pull = 0; }
  if (e.flash > 0) { M.lean -= e.flash * 2.4; M.push -= e.flash * 30; M.nod -= e.flash * 2; } const p = pose(e, x, y, k, clock, GRIP[kin] || 0, true, 0.066, kin === 'davulcu' ? -8 : -6.4); p.flash = flash;
  if (kin === 'okcu' && M.off && e.state === 'windup') { const far = 9 + p.pull * 13; p.ox = p.hx - Math.cos(p.ang) * far; p.oy = p.hy - Math.sin(p.ang) * far; } else if (p.ox !== p.ox) p.ox = -6;
  arm.pal = pal; arm.e = e; arm.k = k; figure(g, RIGS[kin], pal, p, RIGS[kin].hold, arm);
}
