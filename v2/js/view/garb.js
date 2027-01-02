/* ============================================================================
 * garb.js — Giysiler: altı kostüm, dört Son Mühür zırhı ve altı kozmetik kostüm. Her biri kendi başlığını, omuzluğunu, göğsünü, kemerini, kolunu, bacağını ve
 * örtüsünü taşır; renk değişimi değil, ayrı bir siluettir. Yollar yarım birimle yazılır (kit.js → fine): kalça (0, 0), omuz y = −34, boyun y = −41.
 * ==========================================================================*/
import { EDGE, both, dark, disc, form, ink, oval, pale, seam, vein } from './kit.js';

/* ==================== İKİ BEDENE BİR KALIP ==================== */
/* Kalıplar Alaz'ın geniş gövdesine çizilir; Sera'da omuz, bel ve kalça ayrı oranla daralır. */
const HIPS = [[-44, 0.72], [-30, 0.7], [-10, 0.6], [2, 0.82], [22, 0.94]], cuts = new Map();
const squeeze = y => { if (y <= HIPS[0][0]) return HIPS[0][1]; for (let i = 1; i < HIPS.length; i++) if (y <= HIPS[i][0]) { const [a, m] = HIPS[i - 1], [b, n] = HIPS[i]; return m + (n - m) * (y - a) / (b - a); } return 0.94; };
export function fit(p, d) {
  if (p.who !== 'sera') return d; let out = cuts.get(d);
  if (!out) { out = d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${(x * squeeze(+y)).toFixed(1)},${y}`); cuts.set(d, out); } return out;
}
const F = (c, p, d, color, feel, line, w) => form(c, fit(p, d), color, feel, line, w), S = (c, p, d, color, w) => seam(c, fit(p, d), color, w), V = (c, p, d, w) => vein(c, fit(p, d), p.glow, p.core, w);

/* ==================== ORTAK PARÇALAR ==================== */
const TRUNK = 'M-20,-35 Q-12,-42 -5,-42 L8,-42 Q16,-41 20,-34 L17,-20 L13,-8 L14.6,3 L-14.6,3 L-13,-8 L-17,-20 Z';
const trunk = (c, p, color = p.body) => { F(c, p, TRUNK, color, 'bez'); S(c, p, 'M-12,-9 Q-6,-6 -3,-9 M8,-8 Q11,-9 12,-12 M-14,-20 Q-10,-17 -8,-20', dark(color, 0.45), 1.5); };
const belt = (c, p, color = p.leather, buckle = p.trim) => { F(c, p, 'M-14.6,-7 Q2,-1.6 14.6,-7 L15.4,0.4 Q2,6 -15.4,0.4 Z', color, 'deri', EDGE, 2); if (buckle) { F(c, p, 'M-2,-5 L8,-5.4 L8.6,3.4 L-1.6,4 Z', buckle, 'celik', EDGE, 1.7); F(c, p, 'M1,-2.4 L5.6,-2.6 L5.8,1 L1.2,1.2 Z', dark(color, 0.4), 'deri', null); } };
/* Kürk ve yırtık kenarlar için diş dizisi. */
const teeth = (x0, y0, x1, y1, n, deep) => { let d = `M${x0},${y0}`; for (let i = 1; i <= n * 2; i++) { const k = i / (n * 2), x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; d += ` L${x.toFixed(1)},${(i % 2 ? y + deep * (i % 4 === 1 ? 1 : 0.7) : y).toFixed(1)}`; } return d; };

/* ==================== KOL VE BACAK ==================== */
/* Üst kol, ön kol, uyluk, baldır ve ayak; her biri eklemden aşağı 20 yarım birimdir. */
export const SLEEVE = {
  bez: { upper(c, p) { form(c, 'M-6,-3 Q0,-7 6,-3 L5,12 L4.4,21 L-4.4,21 L-5,12 Z', p.sleeve || p.body, 'bez'); seam(c, 'M-3,14 Q0,16 3,13', dark(p.body, 0.5), 1.2); }, fore(c, p) { form(c, 'M-5,-2 L5,-2 L4,14 L-4,14 Z', p.sleeve || p.body, 'bez'); form(c, 'M-5,6 L5,6 L4.4,16 L-4.4,16 Z', p.leather, 'deri', EDGE, 1.8); seam(c, 'M-4.6,9 L4.6,9 M-4.4,12.6 L4.4,12.6', p.trim, 1.1); fist(c, p); } },
  plaka: { upper(c, p) { form(c, 'M-6,-3 Q0,-7 6,-3 L5,12 L4.4,21 L-4.4,21 L-5,12 Z', p.body, 'bez'); form(c, 'M-6.4,4 L6.4,4 L5.4,15 L-5.4,15 Z', p.metal, 'celik', EDGE, 1.8); }, fore(c, p) { form(c, 'M-6.4,0 L6.2,0 L4.8,15 L-4.8,15 Z', p.metal, 'celik'); seam(c, 'M-5.6,3 L5.6,3 M-4.8,12.6 L4.8,12.6', p.trim, 1.5); form(c, 'M-6.4,-3.4 Q0,-8 6.4,-3.4 Q7,2 0,4.4 Q-7,2 -6.4,-3.4 Z', p.metal, 'celik', EDGE, 1.8); fist(c, p); } },
  sargi: { upper(c, p) { form(c, 'M-5.6,-3 Q0,-6 5.6,-3 L4.6,21 L-4.6,21 Z', p.body, 'bez'); seam(c, 'M-5,8 L5,11 M-4.8,12 L4.8,15', p.cape, 2.6); }, fore(c, p) { form(c, 'M-4.8,-2 L4.8,-2 L4,16 L-4,16 Z', p.lining, 'bez'); seam(c, 'M-4.6,1 L4.6,4 M-4.4,5 L4.4,8 M-4.2,9 L4.2,12 M-4,13 L4,15.4', p.cape, 2.4); seam(c, 'M-4.6,2.4 L4.6,5.4 M-4.2,10.4 L4.2,13.4', p.trim, 0.8); fist(c, p); } },
  kurk: { upper(c, p) { form(c, 'M-6,-3 Q0,-7 6,-3 L5.4,21 L-5.4,21 Z', p.body, 'deri'); }, fore(c, p) { form(c, 'M-5,-2 L5,-2 L4,16 L-4,16 Z', p.leather, 'deri'); form(c, 'M-7,-1 L-3,-3 L1,-1 L5,-3 L7,0 L5.4,9 L3.4,6.6 L1.4,10 L-1,6.6 L-3.4,10 L-5.4,7 Z', p.cape, 'bez', EDGE, 1.8); seam(c, 'M-4,12 L4,12', p.trim, 1.4); fist(c, p); } },
  kolluk: { upper(c, p) { form(c, 'M-6.4,-3 Q0,-7 6.4,-3 L7,21 L-7,21 Z', p.sleeve || p.cape, 'bez'); }, fore(c, p) { form(c, 'M-6.4,-2 L6.4,-2 L9,11 Q0,15 -9,11 Z', p.sleeve || p.cape, 'bez'); seam(c, 'M-8.4,8.4 Q0,12 8.4,8.4', p.trim, 2); form(c, 'M-3.8,11 L3.8,11 L3.8,16.6 L-3.8,16.6 Z', p.leather, 'deri', EDGE, 1.6); fist(c, p); } }
};
const fist = (c, p) => { form(c, 'M-4.4,14.6 L4.4,14.6 Q6,19 4.4,23 Q0,26 -4.4,23 Q-6,19 -4.4,14.6 Z', p.glove, 'deri', EDGE, 1.9); seam(c, 'M-2.6,19 L-2.4,23 M0.4,19 L0.4,24 M3,19 L2.8,22.6', dark(p.glove, 0.5), 1); };
export const LEG = {
  bez: { thigh(c, p) { form(c, 'M-7,-4 L7,-4 L5.4,21 L-5.4,21 Z', p.cloth, 'bez'); seam(c, 'M-3,6 Q0,9 3,6', dark(p.cloth, 0.5), 1.2); }, shank(c, p) { form(c, 'M-5.4,-2 L5.4,-2 L4.4,21 L-4.4,21 Z', p.boot, 'deri'); form(c, 'M-6,0 L6.2,0 L5.6,5 L-5.6,5 Z', dark(p.boot, 0.15), 'deri', EDGE, 1.7); seam(c, 'M-4.6,10 L4.8,12 M-4.4,15 L4.6,17', p.leather, 2); } },
  zirh: { thigh(c, p) { form(c, 'M-7,-4 L7,-4 L5.4,21 L-5.4,21 Z', p.cloth, 'bez'); form(c, 'M-5,2 L7,1 L6,14 L-3.6,14 Z', p.metal, 'celik', EDGE, 1.8); }, shank(c, p) { form(c, 'M-5.6,-1 L5.4,-1 L4.6,21 L-4.4,21 Z', p.boot, 'deri'); form(c, 'M-3.4,2 L6.8,1 L5.8,19 L-2,20 Z', p.metal, 'celik', EDGE, 1.9); seam(c, 'M2.4,4 L2.2,18', pale(p.metal, 0.4), 1.2); form(c, 'M-4.6,-5 Q3,-8 7.4,-3.4 Q8,2.4 2,5 Q-5,2 -4.6,-5 Z', p.metal, 'celik', EDGE, 1.9); disc(c, 2, -1.2, 1.5, p.trim, EDGE, 0.9); } },
  sargi: { thigh(c, p) { form(c, 'M-6.6,-4 L6.6,-4 L5,21 L-5,21 Z', p.cloth, 'bez'); }, shank(c, p) { form(c, 'M-5,-2 L5,-2 L4,21 L-4,21 Z', p.boot, 'bez'); seam(c, 'M-4.8,3 L4.8,6 M-4.6,8 L4.6,11 M-4.4,13 L4.2,16', p.cape, 2.4); } },
  kurk: { thigh(c, p) { form(c, 'M-7,-4 L7,-4 L5.6,21 L-5.6,21 Z', p.cloth, 'deri'); }, shank(c, p) { form(c, 'M-5.2,2 L5.2,2 L4.6,21 L-4.6,21 Z', p.boot, 'deri'); form(c, 'M-7.6,-3 L-3,-5 L1,-3.4 L5,-5 L8,-2 L6.6,8 L4,5.6 L2,10 L-0.6,6 L-3.4,10 L-6,6.6 Z', p.cape, 'bez', EDGE, 1.9); seam(c, 'M-4.6,14 L4.6,16 M-4.4,17.4 L4.4,14', p.trim, 1.3); } },
  salvar: { thigh(c, p) { form(c, 'M-8,-4 L8,-4 L8.6,21 L-8.6,21 Z', p.cloth, 'bez'); }, shank(c, p) { form(c, 'M-8.6,-3 Q0,-5 8.6,-3 Q9,5 5,8 L-5,8 Q-9,5 -8.6,-3 Z', p.cloth, 'bez'); form(c, 'M-4.8,6 L4.8,6 L4.2,21 L-4.2,21 Z', p.boot, 'deri'); seam(c, 'M-4.8,8 L4.8,8', p.trim, 1.8); } }
};
const FOOT = (c, p) => { form(c, 'M-4.6,-4 L4.4,-4 L5.4,0 Q11,1.6 12.4,4.8 L-5.4,4.8 Q-6,0 -4.6,-4 Z', p.boot, p.plated ? 'celik' : 'deri', EDGE, 2.1); seam(c, 'M-5,3.4 L12,3.4', dark(p.boot, 0.6), 1.5); };

/* ==================== KUMAŞ TARİFLERİ ==================== */
/* at: kalçaya göre bağ yeri (birim) • len: boy • w: yarı enler, omuzdan uca • hem: etek ucunun dişleri • folds: [yer, renk, kalınlık, başladığı düğüm] • lay: 0 gövdenin arkası, 1 gövdenin üstü, 2 başın üstü */
const cape = (o = {}) => ({ at: [-1.5, -18], len: 33, w: [7, 9.5, 12, 13.5, 14.5], hem: [0, 2, 0.4, 2.4, 0.2, 2, 0], folds: [[0.24, 'deep', 1.6, 1], [0.5, 'deep', 1.6, 2], [0.76, 'deep', 1.6, 1], [0.36, 'gleam', 0.9, 2]], fill: 'cape', edge: 'rim', trim: null, lay: 0, ...o });
const both2 = (front, rear) => [front, rear];

/* ==================== GİYSİLER ==================== */
/* torso(c, p, sırt) • pad(c, p): dışa bakan omuzluk, (0, 0) omuz eklemi • helm(c, p, sırt): başın üstüne, boyun (0, 0) • hair: saç görünür mü; 'alt' ise yalnızca başlığın altından görünen kısmı • face: 'acik' | 'yarim' | 'kapali' */
export const GARB = {
  /* Kızıl Pelerin. Alaz: ağır, omuzları zırhlı, yere değen pelerin. Sera: dar ceket, uzun atkı, yırtmaçlı etek. */
  kizil: {
    arm: p => (p.who === 'sera' ? 'bez' : 'plaka'), leg: p => (p.who === 'sera' ? 'bez' : 'zirh'), hair: true,
    torso(c, p, rear) {
      if (p.who === 'sera') {
        F(c, p, 'M-14,-3 Q-20,8 -21,21 L-10,18 L-3,5 L4,5 L11,19 L21,18 Q19,7 14,-3 Z', p.body, 'bez'); S(c, p, 'M-20,18.6 L-10.6,15.4 M12,16.4 L20.4,15.4', p.trim, 1.6); trunk(c, p); if (rear) { S(c, p, 'M0,-40 L1,-8 M-11,-32 Q-6,-20 -8,-8 M12,-32 Q8,-20 9,-8', p.trim, 1.5); belt(c, p, p.leather, null); return; }
        F(c, p, 'M-16,-37 L-6,-42 L5,-24 L4,-6 L-3,-6 L-7,-22 Z', p.trim, 'bez', EDGE, 1.6); F(c, p, 'M10,-41 L18,-35 L11,-22 L5,-24 Z', p.trim, 'bez', EDGE, 1.6); F(c, p, 'M-5,-41 L9,-41 L5,-25 Z', dark(p.body, 0.4), 'bez', EDGE, 1.4);
        S(c, p, 'M9,-19 L14,-20 M8.6,-14 L13,-15', p.trim, 2); F(c, p, 'M-17,-34 L-12,-37 L14,-13 L12,-8 Z', p.leather, 'deri', EDGE, 1.6); S(c, p, 'M-15,-34 L12,-10', p.trim, 0.9); belt(c, p); moon(c, -1.4, -26, 1.5, p.glow); return;
      }
      F(c, p, 'M-14,-3 L-20,19 L-9,16 L-4,4 L5,4 L10,18 L20,15 L14,-3 Z', dark(p.body, 0.2), 'bez'); trunk(c, p);
      if (rear) { F(c, p, 'M-18,-36 Q0,-31 18,-36 L15,-14 Q0,-8 -15,-14 Z', p.metal, 'celik'); S(c, p, 'M0,-33 L0,-11 M-13,-26 Q0,-21 13,-26', dark(p.metal, 0.5), 1.6); belt(c, p, p.leather, null); return; }
      F(c, p, 'M-14.6,-17 Q3,-9 14.6,-17 L13.4,-6 Q3,0 -13.4,-6 Z', dark(p.metal, 0.2), 'celik', EDGE, 1.8); S(c, p, 'M-13.6,-11.4 Q3,-4.6 13.6,-11.6', dark(p.metal, 0.6), 1.5);
      F(c, p, 'M-18.6,-36 Q-6,-30 4,-31 Q12,-31 18.6,-35 L16.6,-20 Q12,-12 4,-9.6 Q-8,-11 -16,-19 Z', p.metal, 'celik'); S(c, p, 'M4,-30 L4,-10.6', dark(p.metal, 0.5), 1.6); S(c, p, 'M-14,-22 Q-6,-16 3,-19 M5.4,-19 Q11,-17 15,-22', pale(p.metal, 0.35), 1.3); S(c, p, 'M-17.4,-34.4 Q-6,-28.6 4,-29.4 Q12,-29.6 17.6,-33.4 M-15.4,-18.6 Q-8,-12 4,-11 Q11,-13 15.8,-19.6', p.trim, 1.7);
      ink(c, 'M4,-27 L6.4,-22.6 L10.6,-20.4 L6.4,-18.2 L4,-13.6 L1.6,-18.2 L-2.6,-20.4 L1.6,-22.6 Z', p.glow, EDGE, 1.6); disc(c, 4, -20.4, 2, p.core, null);
      belt(c, p); for (const d of ['M-16,-1.6 L-4,2 L-7.6,15 L-19,10.4 Z', 'M7,2.4 L16,-1.6 L19.4,9.6 L10,15 Z']) F(c, p, d, p.metal, 'celik', EDGE, 1.9); S(c, p, 'M-18,8.4 L-7.6,12.4 M10.4,12.6 L18.4,7.8', p.trim, 1.6);
    },
    pad(c, p) {
      if (p.who === 'sera') { form(c, 'M-6,-7 Q3,-13 11,-6 Q14,0 12,6 Q7,2 0,2 Q-5,0 -6,-7 Z', p.metal, 'celik'); seam(c, 'M-4.6,-5 Q3,-10 9.6,-4.6 Q11.6,-1 11,3', p.trim, 1.5); disc(c, 3.4, -4, 2, p.glow, EDGE, 1.2); return; }
      form(c, 'M-3,2 Q9,3 19,8 L16,19 Q7,14 -2,13 Z', dark(p.metal, 0.12), 'celik'); form(c, 'M-6,-4 Q8,-4 20,1 L20,11 Q8,6 -5,6 Z', p.metal, 'celik'); form(c, 'M-10,-8 L-9,-15 Q4,-20 14,-13 Q21,-7 21,3 Q8,-3 -8,-1 Z', p.metal, 'celik');
      seam(c, 'M-8,-3 Q8,-5 19.6,1 M-4,4.4 Q8,4.4 18.8,9 M-1,11.4 Q8,12.4 15.4,17', p.trim, 1.6); seam(c, 'M-7,-13 Q4,-17 12,-11.6', pale(p.metal, 0.5), 1.4); disc(c, 4, -8.6, 2.2, p.trim, EDGE, 1.2); disc(c, 12.6, -4.6, 1.6, p.trim, EDGE, 1);
    },
    helm(c, p, rear) { if (p.who === 'sera') { if (!rear) moon(c, -9, -21, 1.5, p.glow); else moon(c, 1, -20, 1.6, p.glow); return; } if (rear) { form(c, 'M-12,-19 Q0,-14 12,-19 L12,-15 Q0,-10 -12,-15 Z', p.cape, 'bez', EDGE, 1.7); form(c, 'M-2,-14 L-9,-1 L-4,-3 L-1,3 L3,-13 Z', p.cape, 'bez', EDGE, 1.7); } else form(c, 'M-9.8,-20 Q2,-22.6 11.6,-19.4 L11.4,-15.8 Q2,-19 -9.6,-16.4 Z', p.cape, 'bez', EDGE, 1.7); },
    cloth: p => (p.who === 'sera'
      ? both2([{ ...cape({ at: [-3.6, -19], len: 34, w: [3, 3.4, 3.8, 4.4, 5], hem: [0, 5, 1, 6, 0], folds: [[0.5, 'deep', 1.3, 1]], back: 2.6, fly: 2.2, weight: 0.55 }) }, cape({ at: [-1, -2], len: 18, w: [4.4, 6, 7.4, 8], hem: [0, 3, 0, 4, 0], fill: 'body', trim: 'trim', folds: [[0.4, 'shade', 1.4, 2]], back: 1.6, fly: 1.4, weight: 0.8 })],
        [cape({ at: [-1, -2], len: 18, w: [5, 7, 8.4, 9], hem: [0, 3, 0, 4, 0], fill: 'body', trim: 'trim', folds: [[0.5, 'shade', 1.4, 2]], lay: 1 }), cape({ at: [-2, -19], len: 34, w: [3, 3.4, 3.8, 4.4, 5], hem: [0, 5, 1, 6, 0], folds: [[0.5, 'deep', 1.3, 1]], back: 2.2, fly: 2.2, weight: 0.55, lay: 1 })])
      : both2([cape({ w: [8, 11, 14, 16, 17], hem: [0, 3, 0.6, 3.4, 0.4, 3, 0.6, 2.6, 0], weight: 1.15 })], [cape({ at: [0, -18.6], w: [8.6, 11, 13, 14.6, 15.6], hem: [0, 3, 0.6, 3.4, 0.4, 3, 0.6, 2.6, 0], weight: 1.15, lay: 1, trim: 'trim' })]))
  },
  /* Gece Kuşağı: derin kapüşon, ağız örtüsü, çapraz bıçaklık, belde uçuşan iki kuşak. */
  gece: {
    arm: () => 'sargi', leg: () => 'sargi', hair: false, face: 'yarim',
    torso(c, p, rear) {
      F(c, p, 'M-14,-3 L-17,13 L-8,10 L-2,18 L4,5 L10,15 L16,9 L14,-3 Z', dark(p.body, 0.2), 'bez'); trunk(c, p); F(c, p, 'M-18,-37 L-10,-41 L8,-24 L15,-12 L12,-6 L-4,-19 Z', p.cape, 'bez', EDGE, 1.7);
      if (rear) { F(c, p, 'M16,-37 L9,-41 L-14,-10 L-10,-6 Z', p.leather, 'deri', EDGE, 1.6); belt(c, p, p.cape, null); return; }
      F(c, p, 'M18,-36 L12,-40 L-13,-13 L-11,-7 Z', p.leather, 'deri', EDGE, 1.6); S(c, p, 'M16,-36 L-11,-10', p.trim, 0.9); for (const [x, y] of [[9, -31], [4, -25], [-1, -19.4]]) ink(c, fit(p, `M${x},${y} L${x + 5},${y + 6} L${x + 3},${y + 8} L${x - 3},${y + 3} Z`), '#dbe7f4', EDGE, 1.2);
      belt(c, p, p.cape, null); F(c, p, 'M-10,-5 L-3,-4 L-4,3 L-11,2 Z', dark(p.cape, 0.3), 'bez', EDGE, 1.5); S(c, p, 'M-13,-2.6 Q2,2.6 14,-3', p.trim, 1.1);
    },
    pad(c, p) { form(c, 'M-8,-9 Q3,-13 11,-5 L15,8 L9,5 L6,11 L1,5 L-5,7 Z', p.cape, 'bez'); seam(c, 'M-5,-6 Q3,-9 8,-3 L10.6,3', p.trim, 1.1); },
    helm(c, p, rear) {
      if (rear) { form(c, 'M-13,1 Q-17,-16 -11,-26 Q-4,-34 2,-33 Q11,-32 14,-22 Q16,-9 12,1 Q0,8 -13,1 Z', p.cape); seam(c, 'M1,-31 Q4,-15 1,3 M-9,-18 Q-10,-8 -8,0 M10,-18 Q11,-8 9,0', p.lining, 1.7); return; }
      form(c, 'M-8,-8.4 Q2,-11 10.8,-8.4 Q10.6,-1 6,1.6 Q2,3.6 -3,1.4 Q-7.6,-1.6 -8,-8.4 Z', p.lining, 'bez', EDGE, 1.8); seam(c, 'M-6.6,-4 Q2,-6.6 10,-4 M-5,-0.4 Q2,-2.6 8,-0.6', dark(p.lining, 0.5), 1.2);
      form(c, 'M-12,5 Q-18,-14 -12,-26 Q-5,-35 4,-33.6 Q13,-32 15,-22 Q16,-14 12,-5 Q12.6,-16 9,-20.4 Q3,-24.6 -3,-22 Q-9,-18 -8,-7 Q-8,0 -5,5 Q-9,8 -12,5 Z', p.cape); form(c, 'M4,-33.6 Q11,-37 17,-31 Q14,-27 13.6,-25 Q10,-31 4,-33.6 Z', p.cape, 'bez', EDGE, 1.7); seam(c, 'M11.6,-8 Q11.6,-16.6 8.6,-19.8 Q3,-23.4 -2.6,-21 Q-7.6,-17 -6.8,-7.4', p.trim, 1.3);
    },
    cloth: () => both2([cape({ at: [-3, -18], len: 24, w: [6, 8, 9, 8, 5], hem: [0, 5, 2, 7, 0], back: 1.5 }), cape({ at: [-6, -2], len: 24, w: [2, 2.4, 2.8, 3.2], hem: [0, 3.4, 0], folds: [[0.5, 'deep', 1, 1]], back: 2, fly: 2, weight: 0.6, edge: null }), cape({ at: [-4, -2], len: 19, w: [2, 2.4, 2.8, 3], hem: [0, 3, 0], folds: [[0.5, 'gleam', 0.8, 2]], back: 3, fly: 2.4, weight: 0.55, edge: null })],
      [cape({ at: [0, -18], len: 25, w: [7, 9, 10, 9, 6], hem: [0, 5, 2, 8, 1, 5, 0], lay: 1 }), cape({ at: [-3, -2], len: 23, w: [2, 2.4, 2.8, 3.2], hem: [0, 3.4, 0], folds: [[0.5, 'deep', 1, 1]], back: 2, fly: 2, weight: 0.6, lay: 1, edge: null })])
  },
  /* Dağ Kürkü: ayı başı kapüşon, omuzlarda kalın post, pençe kolye, kürk etek. */
  dag: {
    arm: () => 'kurk', leg: () => 'kurk', hair: false,
    torso(c, p, rear) {
      F(c, p, `${teeth(-19, 9, 19, 9, 6, 9)} L15,-3 L-15,-3 Z`, p.cape); trunk(c, p); if (!rear) { S(c, p, 'M4,-38 L3,-9', dark(p.body, 0.6), 2); S(c, p, 'M-1,-30 L7,-27 M7,-30 L-1,-27 M-1,-23 L7,-20 M7,-23 L-1,-20 M-1,-16 L7,-13 M7,-16 L-1,-13', p.trim, 1.3); }
      belt(c, p, p.leather, '#dcccaa'); if (!rear) { F(c, p, 'M9,2 L16,1 L17,10 L10,11 Z', p.leather, 'deri', EDGE, 1.6); S(c, p, 'M-15,-34 Q3,-18 17,-33', p.leather, 2); for (const [x, y] of [[-8, -28], [-2, -24], [4, -22.6], [10, -25]]) form(c, fit(p, `M${x - 2.4},${y} Q${x},${y - 2} ${x + 2.4},${y} Q${x + 1.4},${y + 6} ${x - 0.8},${y + 8} Q${x - 1},${y + 4} ${x - 2.4},${y} Z`), '#f0e4c8', 'celik', EDGE, 1.3); }
      F(c, p, 'M-23,-31 L-19,-40 Q-8,-47 3,-45 Q14,-46 21,-38 L24,-29 L19,-31 L17,-25 L12,-32 L8,-28 L4,-34 L-1,-29 L-5,-34 L-10,-27 L-14,-32 L-19,-26 Z', p.cape); S(c, p, 'M-15,-39 L-14,-33 M-7,-42 L-6,-36 M3,-42 L3,-37 M12,-41 L11,-35 M18,-37 L18,-32', p.lining, 1.7);
    },
    pad(c, p) { form(c, 'M-9,-8 L-4,-14 L2,-12 L7,-16 L11,-10 L17,-9 L16,-2 L20,3 L14,5 L14,12 L8,8 L4,14 L0,7 L-6,9 L-6,2 Z', p.cape); seam(c, 'M-3,-8 L-1,-3 M5,-9 L6,-3 M11,-4 L11,2 M2,1 L3,7', p.lining, 1.7); seam(c, 'M-6,-9 L-3,-11 M5,-13 L8,-12', p.gleam, 1.4); },
    helm(c, p, rear) {
      for (const x of [-9, 11]) { form(c, `M${x - 5},-25 Q${x - 6},-34 ${x},-34 Q${x + 6},-34 ${x + 5},-25 Z`, p.cape); oval(c, x, -28.6, 2.4, 3, p.lining); }
      if (rear) { form(c, 'M-14,2 L-16,-8 Q-17,-22 -10,-28 Q1,-34 12,-28 Q18,-21 16,-8 L14,2 L9,-2 L6,6 L1,0 L-4,7 L-8,-1 Z', p.cape); seam(c, 'M-7,-24 L-6,-16 M1,-27 L1,-18 M9,-24 L8,-16 M-6,-10 L-4,-3 M6,-10 L5,-3', p.lining, 1.8); return; }
      form(c, 'M-13,4 L-15,-6 Q-17,-22 -10,-28 Q1,-35 13,-28 Q18,-22 15.6,-9 L13,-4 L12.4,-14 L10.6,-18 L7.4,-16.6 L5.4,-19.4 L2,-17.4 L-1,-19.6 L-4,-17 L-7,-18 Q-10,-11 -8.4,-2 Z', p.cape); seam(c, 'M-11,-18 L-12,-8 M13,-20 L13.6,-12 M-6,-27 L-5,-22', p.lining, 1.6);
      form(c, 'M-3,-22 Q-2,-28 4,-28 Q11,-28 11.6,-22 Q10,-18.4 4.6,-18.4 Q-2,-18.6 -3,-22 Z', p.trim, 'bez', EDGE, 1.8); form(c, 'M4,-27 Q8,-29.6 11,-26 Q9,-23 6.6,-23.6 Z', '#1d1412', 'deri', EDGE, 1.2); disc(c, -2.4, -27.6, 1.7, '#ffcf6a', EDGE, 1.2); disc(c, 11.4, -29, 1.4, '#ffcf6a', EDGE, 1.1);
      for (const [x, y] of [[-1.6, -19.4], [3, -18.6], [9.4, -19.2]]) form(c, `M${x - 1.6},${y} L${x + 1.6},${y} L${x},${y + 5.6} Z`, '#fff4da', 'celik', EDGE, 1.1);
    },
    cloth: () => both2([cape({ len: 27, w: [9, 13, 15, 14, 10], hem: [0, 5, 0.6, 6, 1, 7, 0.6, 5, 0], weight: 1.25, wave: 0.5, folds: [[0.3, 'deep', 1.7, 1], [0.7, 'deep', 1.7, 1]] })], [cape({ at: [0, -18], len: 27, w: [10, 13, 14, 13, 9], hem: [0, 5, 0.6, 6, 1, 7, 0.6, 5, 0], weight: 1.25, wave: 0.5, lay: 1, folds: [[0.25, 'deep', 1.7, 1], [0.5, 'deep', 1.7, 2], [0.75, 'deep', 1.7, 1]] })])
  },
  /* Simya Önlüğü: alında çift gözlük, dik yaka, şişeli önlük, omuzda bakır hazne ve boru. */
  simya: {
    arm: () => 'bez', leg: () => 'bez', hair: true,
    torso(c, p, rear) {
      F(c, p, 'M-14,-3 L-19,17 L-8,15 L-3,4 L6,4 L10,16 L19,14 L14,-3 Z', p.cape, 'bez'); trunk(c, p); F(c, p, 'M-10,-46 Q-13,-39 -11,-35 L4,-31 L15,-35 Q16,-41 13,-45 L8,-38 L-3,-38 Z', p.cape, 'bez', EDGE, 1.8);
      if (rear) { S(c, p, 'M-10,-36 L9,-8 M11,-36 L-8,-8', p.leather, 3.4); F(c, p, 'M-8,-30 L8,-30 L8,-12 L-8,-12 Z', p.metal, 'celik'); S(c, p, 'M-8,-25 L8,-25 M-8,-17 L8,-17', dark(p.metal, 0.5), 1.7); vein(c, 'M0,-23 L0,-19', p.glow, p.core, 2.4); belt(c, p, p.leather, null); return; }
      F(c, p, 'M-11,-31 L13,-31 L12,-8 L17,16 L-15,18 L-11,-8 Z', p.leather, 'deri'); S(c, p, 'M-9,-30 L-13,-38 M12,-30 L15,-37', p.leather, 3.4); S(c, p, 'M-9.4,-28.6 L11.6,-28.6 M-13.4,15.4 L15,13.6', p.trim, 1.2); F(c, p, 'M-8,5 L10,4 L11,13 L-9,14 Z', dark(p.leather, 0.25), 'deri', EDGE, 1.6);
      F(c, p, 'M-15,-9 Q2,-4 15,-9 L15.6,-3 Q2,2 -15.6,-3 Z', dark(p.leather, 0.35), 'deri', EDGE, 1.8); for (const [x, col] of [[-9, '#ff9d3c'], [-1.4, '#7cc4ff'], [6, p.glow], [12.6, '#d59cff']]) { form(c, fit(p, `M${x - 2.6},-13 L${x + 2.6},-13 L${x + 3},-5 Q${x},-1.6 ${x - 3},-5 Z`), col, 'celik', EDGE, 1.4); S(c, p, `M${x - 1.8},-14.4 L${x + 1.8},-14.4`, '#e6d2a6', 2.4); }
      F(c, p, 'M-4,-26 L8,-26 L7,-18 L-3,-18 Z', dark(p.leather, 0.2), 'deri', EDGE, 1.5); S(c, p, 'M-1,-29 L-1,-21 M3,-30 L3,-21 M6,-28 L6,-21', '#d9cfae', 1.5);
    },
    pad(c, p) { form(c, 'M-7,-8 Q3,-13 12,-6 L14,7 Q5,3 -5,5 Z', p.leather, 'deri'); form(c, 'M-2,-14 L8,-16 L11,-5 L1,-3 Z', p.metal, 'celik'); disc(c, 4.6, -9.6, 3, p.glow, EDGE, 1.5); disc(c, 3.8, -10.6, 1, '#ffffff', null); seam(c, 'M10,-9 Q17,-8 15,3', dark(p.metal, 0.2), 2.6); },
    helm(c, p, rear) {
      form(c, rear ? 'M-12,-20 Q0,-16 12,-20 L12,-15 Q0,-11 -12,-15 Z' : 'M-10,-22 Q2,-25 12,-21 L11.8,-17 Q2,-21 -9.8,-18 Z', p.leather, 'deri', EDGE, 1.7); if (rear) { form(c, 'M-3,-20 L4,-20 L4,-13 L-3,-13 Z', p.metal, 'celik', EDGE, 1.5); return; }
      for (const x of [-1.6, 8]) { disc(c, x, -21, 5, p.metal, EDGE, 1.9); disc(c, x, -21, 3.3, dark(p.glow, 0.35), EDGE, 1.2); oval(c, x + 0.6, -20, 2, 1.6, p.glow); seam(c, `M${x - 2},-21.6 L${x},-23.6`, '#ffffff', 1.4); }
    },
    cloth: () => both2([cape({ at: [-2, -3], len: 22, w: [6, 7.4, 8.6, 9], hem: [0, 2, 0, -4, 0, 2, 0], back: 1.4, fly: 1.3, trim: 'trim' })], [cape({ at: [0, -3], len: 21, w: [7, 8, 9, 9.4], hem: [0, 2, 0, -5, 0, 2, 0], lay: 1, trim: 'trim' })])
  },
  /* Yel Kaftanı: sorguçlu sarık, sırma omuz şalı, geniş kuşak, iki yana açılan uzun etekler. */
  kaftan: {
    arm: () => 'kolluk', leg: () => 'salvar', hair: 'alt',
    torso(c, p, rear) {
      F(c, p, 'M-14,-3 Q-20,7 -20,20 L-3,22 L2,6 L8,21 L20,18 Q19,7 14,-3 Z', p.cape); S(c, p, 'M-19,17 L-4,18.6 M9,17.6 L19,15', p.trim, 2.2); trunk(c, p, p.cape);
      if (!rear) { F(c, p, 'M-3,-42 L9,-42 L6,-8 L0,-8 Z', p.cloth, 'bez', EDGE, 1.6); S(c, p, 'M-4,-41 L0,-9 M10,-41 L6,-9', p.trim, 2.2); for (const y of [-34, -28, -22, -16]) { S(c, p, `M-11,${y} L-2,${y + 1} M8,${y + 1} L14,${y}`, p.trim, 1.7); disc(c, fitX(p, 3, y), y + 1, 1.4, p.trim, EDGE, 1); } }
      F(c, p, 'M-22,-30 Q-17,-41 -7,-43 L0,-30 L8,-43 Q17,-41 22,-30 Q14,-25 11,-27 L2,-20 L-8,-26 Q-15,-24 -22,-30 Z', p.lining); S(c, p, 'M-20,-30.4 Q-14,-27 -8,-28.4 L2,-22.4 L10.6,-29 Q15,-27.6 20,-30.6', p.trim, 1.9); S(c, p, 'M-14,-37 Q-12,-33 -9,-34 Q-10,-37 -13,-36 M13,-37 Q15,-33 17,-34', p.gleam, 1.2);
      F(c, p, 'M-15,-11 Q2,-4 15,-11 L16,1 Q2,8 -16,1 Z', p.leather, 'bez'); S(c, p, 'M-14.6,-6.6 Q2,0 14.8,-6.8 M-15,-2.4 Q2,4 15.4,-2.6', dark(p.leather, 0.4), 1.4); S(c, p, 'M-14.4,-9 Q2,-2.4 14.6,-9.2', p.trim, 1.3); if (!rear) disc(c, 2, -3.4, 3.2, p.glow, p.trim, 1.8);
    },
    pad(c, p) { form(c, 'M-9,-7 Q2,-14 12,-6 L17,9 Q6,6 -7,8 Z', p.lining); seam(c, 'M-7,5.4 Q6,3.4 15.4,6.4', p.trim, 2); seam(c, 'M-2,-6 Q4,-9 8,-3 Q5,1 1,-1', p.trim, 1.2); for (const x of [-5, 0, 5, 10, 14]) seam(c, `M${x},7 L${x + 0.6},11`, p.trim, 1.4); },
    helm(c, p, rear) {
      form(c, 'M-9,-21 Q-10,-33 0,-37 Q12,-35 12,-21 Z', p.leather); form(c, 'M-13,-14 Q-16,-22 -9,-26 Q2,-31 13,-25 Q17,-20 13.6,-13.6 Q2,-20 -13,-14 Z', p.cape); seam(c, 'M-12,-18 Q0,-26 15,-19 M-10,-24 Q-2,-25 4,-20 M4,-28.6 Q10,-26 13.4,-21', p.lining, 1.7);
      if (rear) { form(c, 'M-3,-18 L6,-18 L9,4 L2,0 L-4,5 Z', p.cape); seam(c, 'M-3,1 L2,-3 L8,0', p.trim, 1.5); return; } form(c, 'M4,-24 Q-1,-40 8,-48 Q15,-38 9,-24 Z', '#f6fbff', 'bez', EDGE, 1.7); seam(c, 'M7,-43 L6.6,-26', p.trim, 1.3); disc(c, 6.4, -22, 3.6, p.glow, p.trim, 2); disc(c, 5.4, -23, 1.1, '#ffffff', null);
    },
    cloth: () => both2([cape({ at: [-5, -3], len: 20, w: [4, 6.6, 8.6, 9.6], hem: [0, 1.4, 1.8, 1.4, 0], trim: 'trim', back: 1.7, fly: 1.6, weight: 0.75 }), cape({ at: [5, -3], len: 19, w: [3, 5, 6.4, 7.4], hem: [0, 1.4, 1.8, 1.4, 0], trim: 'trim', back: -0.6, fly: 1.6, weight: 0.8, edge: null })], [cape({ at: [-4, -3], len: 20, w: [5, 7, 8.6, 9.4], hem: [0, 1.6, 2, 1.6, 0], trim: 'trim', lay: 1, fly: 1.6, weight: 0.75 }), cape({ at: [5, -3], len: 20, w: [4, 6, 7.4, 8], hem: [0, 1.6, 2, 1.6, 0], trim: 'trim', lay: 1, back: -1, fly: 1.6, weight: 0.75 })])
  },
  /* Sur Zırhı: kale mazgallı omuzluk, siperli miğfer, tam göğüs plakası, kısa flama. */
  sur: {
    arm: () => 'plaka', leg: () => 'zirh', hair: false, face: 'yarim', plated: true,
    torso(c, p, rear) {
      F(c, p, 'M-15,-3 L-20,12 L-7,17 L-2,5 L6,5 L10,17 L20,12 L15,-3 Z', p.metal, 'celik'); S(c, p, 'M-18.4,5 L-6,9 M8,9 L18.4,5 M-19.4,9.4 L-6.6,13.6 M9.4,13.6 L19.4,9.4', dark(p.metal, 0.55), 1.6); trunk(c, p);
      F(c, p, 'M-19.6,-37 Q0,-33 19.6,-37 L18,-19 Q12,-9 2,-6 Q-10,-8 -17,-19 Z', p.metal, 'celik'); if (rear) { S(c, p, 'M0,-34 L0,-8 M-17,-26 Q0,-21 17,-26 M-14,-16 Q0,-11 14,-16', dark(p.metal, 0.5), 1.7); belt(c, p, p.leather, null); return; }
      F(c, p, 'M-8,-41 L12,-41 L12,-35 L2,-31 L-8,-35 Z', p.metal, 'celik', EDGE, 1.8); S(c, p, 'M-16,-32 Q-6,-25 2,-26 Q12,-26 17,-32 M-15,-18 Q-8,-11 2,-9 Q11,-11 16,-18', p.trim, 1.8); F(c, p, 'M-6,-27 L10,-27 L10,-17 L2,-10.6 L-6,-17 Z', p.cape, 'bez', p.trim, 1.8); ink(c, fit(p, 'M-3,-25 L-3,-22 L-1,-22 L-1,-24 L1,-24 L1,-22 L3,-22 L3,-24 L5,-24 L5,-22 L7,-22 L7,-25 L7,-17 L2,-13.4 L-3,-17 Z'), p.trim, null);
      belt(c, p);
    },
    pad(c, p) { form(c, 'M-2,3 L20,6 L18,18 L-1,13 Z', dark(p.metal, 0.12), 'celik'); form(c, 'M-10,-6 L-10,-17 L-5,-17 L-5,-13 L0,-14 L0,-19 L6,-19 L6,-14 L11,-13 L11,-17 L17,-15 L17,-9 L22,-4 L21,8 L-8,3 Z', p.metal, 'celik'); seam(c, 'M-8,0 L20.6,5 M-8.6,-8 L18,-6', p.trim, 1.7); seam(c, 'M4,-5 L4,0 M12,-5 L12,2', dark(p.metal, 0.55), 1.5); },
    helm(c, p, rear) {
      form(c, 'M0,-31 Q-14,-46 -23,-34 Q-28,-22 -22,-10 Q-20,-20 -13,-24 Q-8,-28 0,-26 Z', p.cape); seam(c, 'M-20,-18 Q-20,-30 -11,-34 M-14,-24 Q-10,-30 -3,-30', p.trim, 1.3);
      if (rear) { form(c, 'M-13,3 Q-16,-30 1,-32 Q17,-30 14,3 Q0,9 -13,3 Z', p.metal, 'celik'); seam(c, 'M1,-31 L1,5', p.trim, 2.4); seam(c, 'M-13.6,-8 Q0,-3 14,-8 M-13,-1 Q0,4 14,-1', dark(p.metal, 0.55), 1.7); return; }
      form(c, 'M-12,4 Q-16,-30 2,-32 Q17,-30 14.4,-10 L12.6,3 L5,6.6 L-6,6 Z', p.metal, 'celik'); ink(c, 'M-6,-14 L12.8,-14.4 L12.2,-9.6 L6.6,-8.6 L5,-6.4 L3.4,-8.6 L-5.4,-9 Z', '#0c0912', EDGE, 1.6); for (const x of [-0.6, 9]) { oval(c, x, -11.4, 1.9, 1.2, p.iris); disc(c, x + 0.5, -11.5, 0.7, '#ffffff', null); }
      form(c, 'M3.6,-32 L6.8,-32 L7.4,-9 L5,-4 L2.8,-9 Z', p.metal, 'celik', EDGE, 1.7); seam(c, 'M-12,-16 Q2,-19 13.8,-16', p.trim, 2); seam(c, 'M-3,-3 L-3,1.6 M0.4,-2.6 L0.4,2.4 M8.6,-3 L8.4,1.8 M11.2,-3.6 L10.8,0.8', '#141019', 1.7);
    },
    cloth: () => both2([cape({ len: 28, w: [9, 11, 12, 12.4], hem: [0, 0, 0, 0], trim: 'trim', weight: 1.2, wave: 0.7 })], [cape({ at: [0, -18.6], len: 28, w: [9.6, 11, 11.6, 12], hem: [0, 0, 0, 0], trim: 'trim', weight: 1.2, wave: 0.7, lay: 1 })])
  },

  /* ---------- Son Mühür: yalnızca finalin ödülü ---------- */
  /* Altın Çatlak (Affet): obsidyen plaka, her kırığı altınla dikilmiş; dikişlerden sıcak ışık sızar. */
  altinCatlak: {
    arm: () => 'plaka', leg: () => 'zirh', hair: true, plated: true, prestij: true,
    torso(c, p, rear) {
      F(c, p, 'M-15,-3 L-21,17 L-9,20 L-3,6 L6,6 L12,20 L21,16 L15,-3 Z', p.metal, 'tas'); trunk(c, p); F(c, p, 'M-20,-37 Q-6,-31 4,-32 Q13,-32 20,-36 L18,-19 Q12,-8 3,-5 Q-9,-7 -17,-18 Z', p.metal, 'tas');
      V(c, p, 'M-18,8 L-12,11 L-10,18 M16,5 L13,12 L15,17', 1.4); if (rear) { V(c, p, 'M-14,-32 L-4,-26 L-7,-18 L4,-13 L2,-6 M-4,-26 L8,-30 M4,-13 L13,-17', 1.9); belt(c, p, p.leather, null); return; }
      V(c, p, 'M-17,-32 L-8,-27 L-10,-20 L-1,-16 L-3,-8 M-8,-27 L3,-29 L7,-22 L15,-25 M7,-22 L5,-14 L11,-11 M-1,-16 L5,-14', 2); disc(c, fitX(p, 2, -22), -22, 4.4, p.glow, EDGE, 1.7); disc(c, fitX(p, 2, -22), -22, 2.4, p.core, null); belt(c, p);
    },
    pad(c, p) { form(c, 'M-4,1 Q10,2 21,9 L16,20 Q6,14 -3,12 Z', p.metal, 'tas'); form(c, 'M-10,-8 L-8,-16 L4,-20 L12,-17 L22,-20 L20,-9 L24,2 Q8,-2 -8,2 Z', p.metal, 'tas'); vein(c, 'M-7,-13 L1,-10 L0,-3 M1,-10 L10,-13 L12,-5 L20,-3 M10,-13 L13,-18 M2,5 L8,8 L7,14 M8,8 L15,9', p.glow, p.core, 1.8); },
    helm(c, p, rear) { form(c, rear ? 'M-13,-14 L-11,-27 L-5,-22 L0,-33 L6,-22 L12,-27 L13,-14 Q0,-9 -13,-14 Z' : 'M-11,-17 L-12,-28 L-5,-24 L-2,-34 L4,-26 L10,-34 L11,-24 L16,-27 L12.8,-16 Q2,-21 -11,-17 Z', p.metal, 'tas'); vein(c, rear ? 'M-9,-17 L-3,-20 L2,-15 L9,-19' : 'M-8,-20 L-2,-24 L3,-21 L9,-25 L11,-20 M-2,-24 L-2,-30', p.glow, p.core, 1.6); if (!rear) disc(c, 4, -20.4, 2.3, p.glow, EDGE, 1.3); },
    cloth: () => both2([cape({ w: [8, 11, 14, 16, 16], hem: [0, 1.5, 0, 2, 0, 1.5, 0], trim: 'glow', folds: [[0.22, 'deep', 1.7, 1], [0.5, 'glow', 0.8, 2], [0.76, 'deep', 1.7, 1]] })], [cape({ at: [0, -18.6], w: [8.6, 11, 13, 15, 16], hem: [0, 1.5, 0, 2, 0, 1.5, 0], trim: 'glow', lay: 1, folds: [[0.22, 'deep', 1.7, 1], [0.36, 'glow', 0.8, 2], [0.64, 'glow', 0.8, 3], [0.78, 'deep', 1.7, 1]] })])
  },
  /* Kızıl İnfaz (İnfaz): siyah çelik yüz maskesi, sivri omuzlar, yerde sürünen lime lime kızıl pelerin. */
  kizilInfaz: {
    arm: () => 'plaka', leg: () => 'zirh', hair: false, face: 'kapali', plated: true, prestij: true,
    torso(c, p, rear) {
      F(c, p, 'M-15,-3 L-20,22 L-13,15 L-8,21 L-3,6 L6,6 L9,21 L14,14 L20,20 L15,-3 Z', p.cape); trunk(c, p); F(c, p, 'M-20,-38 L3,-31 L20,-37 L17,-18 L9,-10 L3,-4 L-4,-10 L-16,-18 Z', p.metal, 'celik'); if (rear) { S(c, p, 'M0,-32 L0,-7', p.trim, 1.6); belt(c, p, p.leather, null); return; }
      S(c, p, 'M3,-30 L3,-5 M-17,-34 L3,-25 L18,-33 M-15,-25 L3,-16 L16,-25', dark(p.metal, 0.6), 1.7); S(c, p, 'M-18,-35.4 L3,-28.6 L18.6,-34.8', p.trim, 1.5); vein(c, fit(p, 'M-14,-31 L13,-11'), p.glow, p.core, 2.2); vein(c, fit(p, 'M-10,-33 L-13,-26 M10,-16 L13,-20'), p.glow, p.core, 1); belt(c, p); F(c, p, 'M-14,0 L-8,1.6 L-10,12 L-15,10 Z', p.metal, 'celik', EDGE, 1.7);
    },
    pad(c, p) { form(c, 'M-4,2 Q9,1 22,8 L15,19 Q6,13 -3,12 Z', p.metal, 'celik'); form(c, 'M-10,-7 L-6,-15 L4,-15 L8,-28 L13,-14 L25,-18 L19,-6 L24,4 Q8,-3 -8,2 Z', p.metal, 'celik'); seam(c, 'M-7,-1 Q8,-6 21.6,1.6 M8,-24 L9,-13', p.trim, 1.6); vein(c, 'M-2,-9 L14,-5', p.glow, p.core, 1.3); },
    helm(c, p, rear) {
      if (rear) { form(c, 'M-13,4 Q-17,-16 -11,-27 Q-2,-36 5,-33 Q13,-30 14,-20 Q16,-8 12,3 L5,-1 L0,8 L-5,0 Z', p.cape); seam(c, 'M1,-31 Q3,-15 0,3 M-8,-20 Q-9,-8 -8,0 M9,-20 Q10,-8 9,0', p.deep, 1.8); return; }
      form(c, 'M-13,8 Q-19,-14 -12,-27 Q-3,-36 5,-34 Q14,-31 15.6,-21 Q16,-12 12.4,-3 L9,-19 L-6,-20 L-7,3 Z', p.cape); form(c, 'M-8,-17 L2,-20 L12.4,-16.6 L12.6,-7 L8,1.4 L4,5 L-2,2.4 L-7,-5 Z', p.metal, 'celik'); seam(c, 'M4,-19 L4.4,3.4', dark(p.metal, 0.5), 1.4);
      ink(c, 'M-5,-13.4 L2,-10.4 L1,-8.4 L-4,-9.8 Z M12,-13.6 L6.4,-10.4 L7.2,-8.4 L11.4,-9.8 Z', '#12060c', EDGE, 1.2); vein(c, 'M-3.4,-11.4 L0.8,-9.8 M11,-11.6 L7.6,-9.8', p.glow, p.core, 1.4); seam(c, 'M-1,-3 L0.4,1 M2,-3 L2.6,2 M6.6,-3 L6.2,2 M9.4,-3.4 L8.2,0.4', '#12060c', 1.6); seam(c, 'M13,-8 Q14.6,-20 9,-25 Q2,-29 -5,-25 Q-10,-18 -9,-5', p.trim, 1.2);
    },
    cloth: () => both2([cape({ len: 37, w: [8, 12, 15, 17, 18], hem: [0, 6, 0, 8, -4, 7, 1, 9, -3, 6, 0], drag: -1 })], [cape({ at: [0, -18.6], len: 36, w: [8.6, 12, 14, 16, 17], hem: [0, 6, 0, 8, -4, 7, 1, 9, -3, 6, 0], lay: 1, drag: -1 })])
  },
  /* Obsidyen Gardiyan (Mühürle): tahtın muhafızı. Dağ gibi omuzluklar, kapalı miğfer, hayalet zincirler. */
  obsidyenGardiyan: {
    arm: () => 'plaka', leg: () => 'zirh', hair: false, face: 'kapali', plated: true, prestij: true, chains: true,
    torso(c, p, rear) {
      F(c, p, 'M-16,-3 L-22,18 L-7,22 L-3,6 L6,6 L10,22 L22,18 L16,-3 Z', p.metal, 'tas'); S(c, p, 'M-20,10 L-7,14 M9,14 L20,10', p.trim, 1.6); trunk(c, p); F(c, p, 'M-21,-38 Q0,-32 21,-38 L20,-18 Q13,-6 2,-3 Q-11,-5 -19,-18 Z', p.metal, 'tas');
      if (rear) { S(c, p, 'M0,-34 L0,-6 M-18,-26 Q0,-20 18,-26', p.trim, 1.6); belt(c, p, p.leather, null); return; }
      F(c, p, 'M-10,-43 L14,-43 L15,-35 L2,-30 L-11,-35 Z', p.metal, 'tas', EDGE, 1.9); S(c, p, 'M-19,-35 Q-6,-29 2,-29 Q12,-29 19,-35', p.trim, 1.7); disc(c, fitX(p, 2, -19), -19, 7, dark(p.metal, 0.3), p.trim, 2); vein(c, fit(p, 'M2,-23.6 L2,-15 M-1.4,-19 L5.4,-19'), p.glow, p.core, 1.7); disc(c, fitX(p, 2, -19), -19, 4.6, null, p.glow, 1.3); belt(c, p, p.leather, p.trim);
    },
    pad(c, p) { form(c, 'M-3,6 L24,11 L20,25 L-2,17 Z', p.metal, 'tas'); form(c, 'M-5,-3 L25,0 L25,13 L-5,8 Z', p.metal, 'tas'); form(c, 'M-11,-7 L-10,-20 L4,-25 L18,-20 L27,-9 L27,3 L-9,1 Z', p.metal, 'tas'); seam(c, 'M-8.6,-3 L25.6,-1 M-3.6,5 L24,10 M-2,14 L20,21', p.trim, 1.6); form(c, 'M4,-25 L18,-20 L16,-10 L3,-13 Z', p.trim, 'celik', EDGE, 1.6); ink(c, 'M9,-21 L12,-17 L9,-13 L6,-17 Z', p.glow, EDGE, 1.3); },
    helm(c, p, rear) {
      form(c, 'M-10,-26 L-19,-40 L-6,-33 Z', p.trim, 'celik'); form(c, 'M11,-27 L21,-40 L7,-34 Z', p.trim, 'celik'); if (rear) { form(c, 'M-14,5 L-15,-20 Q-12,-33 1,-35 Q14,-33 16,-20 L15,5 Q0,11 -14,5 Z', p.metal, 'tas'); seam(c, 'M1,-34 L1,7 M-14,-12 Q0,-7 15,-12', p.trim, 1.7); return; }
      form(c, 'M-13,6 L-15,-20 Q-12,-34 2,-36 Q15,-34 16,-20 L14.6,4 L6,9 L-6,8.6 Z', p.metal, 'tas'); form(c, 'M3,-36 L8,-34 L9,-12 L5.4,-1 L1.6,-12 Z', p.metal, 'celik', EDGE, 1.8); ink(c, 'M-8,-14.6 L1.4,-13.4 L2.6,-10.6 L-6.4,-10.8 Z M14.6,-14.8 L9,-13.4 L8.2,-10.6 L14,-11 Z', '#070a12', EDGE, 1.3); vein(c, 'M-5.6,-12.6 L0.4,-12 M10.2,-12.2 L13.4,-12.8', p.glow, p.core, 1.6); seam(c, 'M-13,-19 Q2,-22 15.4,-19', p.trim, 2); seam(c, 'M-4,-4 L-4,3 M0,-3.4 L0,4.6 M10,-4 L9.6,3', '#070a12', 1.8);
    },
    cloth: () => both2([cape({ w: [9, 12, 14, 15, 15], hem: [0, 1, 0, 1, 0], weight: 1.35, wave: 0.6, trim: 'trim' })], [cape({ at: [0, -18.6], w: [10, 12, 13.6, 14.6, 15], hem: [0, 1, 0, 1, 0], weight: 1.35, wave: 0.6, trim: 'trim', lay: 1 })])
  },
  /* Kül ve Hiçlik (Reddet): mühürsüz göçebe. Dolanmış örtü, gölgeli kapüşon, ucu küle dönen kumaş. */
  kulHiclik: {
    arm: () => 'sargi', leg: () => 'sargi', hair: false, face: 'golge', prestij: true,
    torso(c, p, rear) {
      F(c, p, 'M-14,-3 L-21,19 L-15,14 L-11,21 L-6,12 L-2,20 L3,8 L8,20 L12,13 L17,19 L20,12 L14,-3 Z', p.cape); trunk(c, p); F(c, p, 'M-21,-31 Q-16,-41 -6,-44 L9,-44 Q18,-41 22,-31 L14,-21 L4,-15 L-6,-10 L-13,-15 Z', p.cape); S(c, p, 'M-17,-31 Q-4,-22 12,-24 M-15,-24 Q-6,-17 4,-19 M-8,-38 Q4,-30 18,-32', p.deep, 1.8); S(c, p, 'M-15,-34 Q-2,-26 16,-29', p.gleam, 1.1);
      F(c, p, 'M-15,-8 Q2,-2 15,-9 L15,-3 Q2,3 -15,-2 Z', p.leather, 'deri', EDGE, 1.8); if (!rear) { S(c, p, 'M-6,-2 Q-10,6 -7,14 M-4,-1 Q-6,6 -2,11', p.trim, 1.6); disc(c, fitX(p, 6, -5), -4.4, 2.6, '#8d8a92', EDGE, 1.4); S(c, p, 'M4,-6 L8.6,-2.6', EDGE, 1.4); }
    },
    pad(c, p) { form(c, 'M-9,-6 Q3,-13 13,-4 L18,10 L12,7 L10,15 L4,8 L-1,12 L-6,5 Z', p.cape); seam(c, 'M-4,-5 Q4,-8 10,0 L13,6 M-3,1 Q3,0 7,6', p.deep, 1.7); },
    helm(c, p, rear) {
      if (rear) { form(c, 'M-14,3 Q-18,-15 -12,-27 Q-5,-37 4,-34 Q14,-31 15,-20 Q17,-8 13,3 L7,0 L2,8 L-4,1 L-8,7 Z', p.cape); seam(c, 'M1,-32 Q-3,-15 2,3 M-9,-20 Q-11,-8 -8,0 M10,-19 Q12,-8 9,0', p.deep, 1.8); return; }
      ink(c, 'M-8,-20 Q-8,-4 1,1.6 Q12,-3 11.6,-19 Q8,-25 2,-25 Q-5,-25 -8,-20 Z', '#0b0910', EDGE, 1.7); vein(c, 'M-3.4,-11.8 L1.4,-10.8 M6.4,-10.8 L10,-11.8', p.glow, p.core, 1.3); form(c, 'M-7,-5 Q2,-8.6 11,-5 L8,4 L2,8 L-4,4 Z', p.cape, 'bez', EDGE, 1.8); seam(c, 'M-4.6,-1.6 Q2,-4.6 8.8,-1.8', p.deep, 1.5);
      form(c, 'M-13,8 Q-19,-13 -13,-26 Q-6,-37 5,-35 Q15,-32 16,-21 Q16.6,-12 13,-4 Q13,-16 9.4,-20.4 Q3,-25 -3.4,-22.4 Q-9.6,-18 -8.4,-6 Q-8,2 -5,8 Q-9,11 -13,8 Z', p.cape); seam(c, 'M-12,-20 Q-14,-8 -10,4 M-7,-28 Q-11,-20 -10.6,-12', p.deep, 1.7);
    },
    cloth: () => both2([cape({ len: 32, w: [7, 9, 10, 9, 7], hem: [0, 8, 0, 10, -2, 7, 1, 9, 0], back: 2, fly: 2, weight: 0.6, wave: 1.5 }), cape({ at: [-5, -17], len: 26, w: [2.6, 3, 3.4, 2], hem: [0, 5, 0], back: 3, fly: 2.6, weight: 0.45, wave: 1.6, fill: 'lining', edge: null, folds: [[0.5, 'deep', 1, 1]] })],
      [cape({ at: [0, -18], len: 31, w: [8, 10, 11, 10, 8], hem: [0, 8, 0, 10, -2, 7, 1, 9, 0], lay: 1, back: 1.6, fly: 2, weight: 0.6, wave: 1.5 })])
  }
};

/* ---------- Karşındaki eski ortağın ---------- */
/* 750: yolcu kapüşonu, çatlak yarım maske. Saçı ve gözü tanıdıktır. */
GARB.ortulu = {
  arm: () => 'plaka', leg: () => 'zirh', hair: 'alt', prestij: true,
  torso(c, p, rear) {
    F(c, p, 'M-15,-3 L-20,20 L-12,16 L-6,21 L-2,6 L6,6 L10,21 L15,15 L20,19 L15,-3 Z', p.cape); trunk(c, p); F(c, p, 'M-19,-36 Q-6,-30 3,-31 Q12,-31 19,-35 L16,-18 Q11,-10 3,-7 Q-8,-9 -16,-18 Z', p.metal, 'celik'); if (rear) { belt(c, p, p.leather, null); return; }
    S(c, p, 'M-18,-34.4 Q-6,-28.6 3,-29.4 Q12,-29.6 18,-33.4 M-15,-17 Q-8,-9.6 3,-8.6 Q11,-11 15.4,-17.6', p.trim, 1.6); V(c, p, 'M3,-29 L-1,-22 L5,-17 L1,-9', 1.6); belt(c, p); S(c, p, 'M-17,-32 L10,-9', p.leather, 3);
  },
  pad(c, p) { form(c, 'M-4,2 Q9,3 20,9 L15,19 Q6,13 -3,12 Z', p.metal, 'celik'); form(c, 'M-10,-7 L-8,-15 Q4,-20 14,-14 L23,-12 L20,4 Q8,-2 -8,1 Z', p.metal, 'celik'); seam(c, 'M-8,-2 Q8,-4 19.6,2 M-2,9.6 Q8,11 15,16', p.trim, 1.7); },
  helm(c, p, rear) {
    if (rear) { form(c, 'M-13,3 Q-17,-16 -11,-27 Q-4,-36 3,-34 Q12,-32 14,-22 Q16,-9 12,3 L6,-1 L0,7 L-6,0 Z', p.cape); seam(c, 'M1,-32 Q3,-15 0,4', p.deep, 1.8); return; }
    form(c, 'M-8.4,-17 L2,-15 L3.4,-8 L1.6,1 Q-4,1 -7,-5 Z', '#3a3344', 'celik', EDGE, 1.8); ink(c, 'M-3,-12 L2.4,-11 L1.8,-9 L-1.6,-9.4 Z', '#120c18', EDGE, 1); vein(c, 'M-5,-16 L-2,-13 M-1.6,-8.6 L-3.6,-5 L-0.6,-1', p.glow, p.core, 1.2); seam(c, 'M2,-15 L3.4,-8 L1.6,1', p.trim, 1.3);
    form(c, 'M-13,8 Q-19,-13 -12,-27 Q-5,-37 5,-35 Q14,-32 16,-22 Q16.4,-15 13.4,-10 Q12,-18 8,-22 Q2,-26.6 -4,-23 Q-9.6,-18 -8.6,-6 Q-8,2 -5,7 Q-9,11 -13,8 Z', p.cape); seam(c, 'M12.6,-12 Q11.6,-18.6 7.6,-21.4 Q2,-25.8 -3.6,-22.2 Q-8.6,-17.4 -7.6,-6', p.trim, 1.4);
  },
  cloth: () => both2([cape({ len: 36, w: [8, 11, 14, 15, 16], hem: [0, 5, 0.6, 7, 0, 6, 1, 5, 0] })], [cape({ at: [0, -18.6], len: 35, w: [8.6, 11, 13, 14.6, 15.6], hem: [0, 5, 0.6, 7, 0, 6, 1, 5, 0], lay: 1 })])
};
/* 1000: obsidyen taç, Taht'ın karanlık pelerini. */
GARB.tacli = {
  arm: () => 'plaka', leg: () => 'zirh', hair: true, plated: true, prestij: true,
  torso(c, p, rear) {
    F(c, p, 'M-15,-3 L-22,20 L-12,17 L-4,22 L-2,6 L6,6 L9,22 L15,16 L22,19 L15,-3 Z', p.cape); trunk(c, p); F(c, p, 'M-8,-46 L-15,-52 L-13,-36 L16,-36 L18,-52 L12,-46 Z', p.metal, 'tas', EDGE, 1.9); F(c, p, 'M-21,-38 Q-6,-31 3,-32 Q12,-32 21,-37 L18,-18 L10,-8 L3,-3 L-6,-8 L-17,-18 Z', p.metal, 'tas'); if (rear) { V(c, p, 'M0,-32 L-3,-22 L3,-14 L0,-5', 1.8); belt(c, p, p.leather, null); return; }
    S(c, p, 'M-19.6,-36 Q-6,-29.6 3,-30.4 Q12,-30.6 19.6,-35.4 M-16,-18 L-6,-9.6 L3,-5 L10,-9.6 L17,-18', p.trim, 1.8); disc(c, fitX(p, 3, -21), -21, 6, '#0a0710', p.trim, 1.9); disc(c, fitX(p, 3, -21) + 1.6, -22, 4.6, p.glow, null); disc(c, fitX(p, 3, -21) - 0.6, -20.6, 4.6, '#0a0710', null); V(c, p, 'M-12,-32 L-8,-24 L-13,-17 M16,-31 L12,-24 L15,-17', 1.3); belt(c, p);
  },
  pad(c, p) { form(c, 'M-4,2 Q9,2 22,9 L17,20 Q6,14 -3,13 Z', p.metal, 'tas'); form(c, 'M-10,-7 L-7,-16 L2,-19 L7,-30 L13,-18 L25,-24 L21,-8 L25,3 Q8,-3 -8,2 Z', p.metal, 'tas'); seam(c, 'M-8,-2 Q8,-5 22.6,1 M7,-26 L8.6,-14 M22,-20 L16,-9', p.trim, 1.6); },
  helm(c, p, rear) { const d = 'M-13,-15 L-17,-33 L-9,-26 L-7,-42 L-1,-29 L3,-48 L8,-29 L14,-42 L15,-26 L22,-33 L15,-14 Q2,-21 -13,-15 Z'; form(c, d, p.metal, 'tas'); seam(c, 'M-12,-17.6 Q2,-23.4 14.6,-16.6', p.trim, 2); vein(c, 'M3,-42 L2,-32 L4,-24 M-7,-37 L-6,-27 M13,-37 L11,-27', p.glow, p.core, 1.3); if (!rear) { ink(c, 'M3,-26 L6,-21.6 L3,-17 L0,-21.6 Z', p.glow, EDGE, 1.4); } },
  cloth: () => both2([cape({ len: 38, w: [10, 14, 17, 19, 21], hem: [0, 5, 0, 7, -2, 6, 0, 8, -1, 5, 0], drag: -1, trim: 'trim', weight: 1.15 })], [cape({ at: [0, -18.6], len: 37, w: [10, 13, 16, 18, 20], hem: [0, 5, 0, 7, -2, 6, 0, 8, -1, 5, 0], drag: -1, trim: 'trim', weight: 1.15, lay: 1 })])
};
const fitX = (p, x, y) => (p.who === 'sera' ? x * squeeze(y) : x);
/* Sera'nın hilali; ucu yukarı bakar. */
export function moon(c, x, y, k, color) { c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-0.25); form(c, 'M0.6,-4.6 Q-4.8,-4.4 -4.8,0 Q-4.6,4.4 0,4.8 Q3.4,4.6 4.6,1.4 Q1.4,2.6 -0.6,0.4 Q-2,-2.4 0.6,-4.6 Z', color, 'celik', EDGE, 1.1); disc(c, 2, -1.4, 0.9, '#ffffff', EDGE, 0.6); c.restore(); }
/* Örtüsü ve tacı düşen ortak: giysi aynı, başı açık. */
/* Mağaza'nın setleri var olan kalıplardan biçilir: siluet ve isabet alanı bildiğin gibidir. */
/* Kozmetiğin işareti kalıbın üstüne çizilir: [önde, arkada değil] */
const over = (base, draw) => (c, p, rear) => { base(c, p, rear); if (!rear) draw(c, p); };
const horn = (c, p, x, k = 1) => { form(c, `M${x - 5 * k},-9 Q${x - 3 * k},-25 ${x + 13 * k},-29 Q${x + 5 * k},-20 ${x + 6 * k},-8 Z`, p.trim, 'celik', EDGE, 1.8); seam(c, `M${x - 1.6 * k},-12 L${x + 3.6 * k},-14 M${x + 0.4 * k},-18 L${x + 5 * k},-20`, dark(p.trim, 0.45), 1.3); };
GARB.kulGocebesi = { ...GARB.kaftan, arm: GARB.dag.arm, cloth: GARB.gece.cloth, prestij: true, torso: over(GARB.kaftan.torso, (c, p) => { F(c, p, 'M-20,-36 Q-8,-44 4,-43 Q16,-43 21,-35 Q14,-27 2,-28 Q-10,-28 -20,-36 Z', p.cape); S(c, p, 'M-16,-35 Q0,-29 17,-35 M-10,-31 Q2,-28 12,-31', p.deep, 1.6); disc(c, fitX(p, 7, -31), -31, 2.6, p.trim, EDGE, 1.3); }) };
GARB.sarayMuhafizi = { ...GARB.sur, cloth: GARB.kizil.cloth, prestij: true, torso: over(GARB.sur.torso, (c, p) => { F(c, p, 'M3,-31 L11,-25 L9,-15 L3,-10 L-3,-15 L-5,-25 Z', p.cape, 'bez', EDGE, 1.8); F(c, p, 'M3,-28 L5,-22 L9,-22 L6,-18.6 L7,-14 L3,-16.6 L-1,-14 L0,-18.6 L-3,-22 L1,-22 Z', p.trim, 'celik', EDGE, 1.2); }), helm: over(GARB.sur.helm, (c, p) => { form(c, 'M-2,-31 Q-6,-47 -24,-48 Q-30,-40 -25,-26 Q-18,-37 -9,-28 Z', p.cape, 'bez', EDGE, 2); seam(c, 'M-5,-33 Q-12,-43 -23,-43 M-8,-31 Q-15,-37 -22,-35', p.gleam, 1.4); }) };
GARB.ayDuellocusu = { ...GARB.kizil, arm: GARB.kaftan.arm, pad: GARB.gece.pad, cloth: GARB.gece.cloth, prestij: true, torso: over(GARB.kizil.torso, (c, p) => { S(c, p, 'M-15,-33 L-4,-24 L4,-12 M17,-32 L8,-24 L4,-12', p.trim, 1.8); moon(c, fitX(p, 4, -23), -23, 1.25, p.trim); }) };
/* Ak Yemin: lekesiz beyaz, göğsünde doğan güneş. Sırça: kırık ayna levhaları. Dev Avcısı: omuzda boynuz, kemerde diş. */
GARB.akYemin = { ...GARB.kizil, arm: GARB.sur.arm, pad: GARB.sur.pad, prestij: true, torso: over(GARB.kizil.torso, (c, p) => { F(c, p, 'M-5,-36 L9,-36 L10,-4 L3,9 L-5,-4 Z', p.cape, 'bez', EDGE, 1.9); const x = fitX(p, 2.4, -22); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; seam(c, `M${(x + Math.cos(a) * 4.4).toFixed(1)},${(-22 + Math.sin(a) * 4.4).toFixed(1)} L${(x + Math.cos(a) * 7).toFixed(1)},${(-22 + Math.sin(a) * 7).toFixed(1)}`, p.trim, 1.6); } disc(c, x, -22, 3.2, p.trim, EDGE, 1.2); S(c, p, 'M-4,-9 L2.6,-5 L9,-9', p.trim, 1.6); }) };
GARB.sircaZirh = { ...GARB.gece, arm: GARB.sur.arm, leg: GARB.sur.leg, cloth: GARB.kaftan.cloth, prestij: true, torso: over(GARB.gece.torso, (c, p) => { F(c, p, 'M-16,-34 L-4,-38 L1,-25 L-8,-13 Z', p.metal, 'celik', EDGE, 1.8); F(c, p, 'M3,-37 L17,-34 L14,-19 L4,-24 Z', dark(p.metal, 0.18), 'celik', EDGE, 1.8); F(c, p, 'M-7,-12 L2,-23 L13,-17 L8,-5 L-3,-4 Z', pale(p.metal, 0.25), 'celik', EDGE, 1.8); V(c, p, 'M1,-25 L-8,-13 M2,-23 L13,-17', 1.3); }), pad(c, p) { form(c, 'M-10,2 L-7,-13 L4,-19 L9,-8 L2,5 Z', p.metal, 'celik', EDGE, 1.9); form(c, 'M5,-7 L16,-22 L22,-5 L11,8 Z', pale(p.metal, 0.28), 'celik', EDGE, 1.9); vein(c, 'M8,-8 L2,4 M12,-10 L14,2', p.glow, p.core, 1.2); } };
GARB.devAvcisi = { ...GARB.dag, leg: GARB.sur.leg, cloth: GARB.kizil.cloth, prestij: true, pad: (c, p) => { horn(c, p, 2); horn(c, p, 13, 0.8); GARB.dag.pad(c, p); }, torso: over(GARB.dag.torso, (c, p) => { for (const [x, y, k] of [[-9, -2, 1], [-3.4, 0.4, 1.2], [3, 1, 1.35], [9.6, -0.4, 1.1]]) form(c, `M${fitX(p, x, y) - 2.2 * k},${y} L${fitX(p, x, y) + 2.2 * k},${y} L${fitX(p, x, y)},${y + 8 * k} Z`, p.trim, 'celik', EDGE, 1.4); S(c, p, 'M-15,-32 L12,-6', p.leather, 3.4); disc(c, fitX(p, -3, -20), -20, 3.4, p.trim, EDGE, 1.4); }) };
GARB.yuz = { ...GARB.ortulu, hair: true, face: '', helm() {} }; GARB.yenik = { ...GARB.tacli, hair: true, face: '', helm() {} };
export const armOf = p => SLEEVE[GARB[p.robe].arm(p)], legOf = p => LEG[GARB[p.robe].leg(p)], paintFoot = FOOT;

/* ==================== KOSTÜM UYANIŞI ==================== */
/* 501'den sonra uyanan kostümün hatlarında rün damarları yürür: ilk kademede göğüste, ikincide omuzlarda, üçüncüde başta ve bacaklarda. */
export function runes(c, p, where) {
  if (!p.uyanis || GARB[p.robe].prestij) return; const w = 1 + p.uyanis * 0.25;
  if (where === 'torso') vein(c, fit(p, 'M-15,-30 L-10,-24 L-13,-17 L-8,-12 M17,-29 L13,-23 L15,-16 L11,-11 M-10,-24 L-5,-26 M13,-23 L9,-26'), p.rune, '#ffffff', w); else if (where === 'pad' && p.uyanis > 1) vein(c, 'M-4,-4 L2,-9 L9,-6 L12,2 M2,-9 L3,-2 M9,-6 L7,1', p.rune, '#ffffff', w); else if (where === 'limb' && p.uyanis > 2) vein(c, 'M-2.4,1 L1.6,5 L-1.6,9 L2,13', p.rune, '#ffffff', 1.1);
}
