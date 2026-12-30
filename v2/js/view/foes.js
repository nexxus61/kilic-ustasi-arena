/* ============================================================================
 * foes.js — Sekiz rakip ve on çağın bossları. Her biri silueti ile tanınır: yaban domuzu mızrakçı, boynuzlu avcı, yürüyen kale...
 * Beden ayakta durur ve yüzünü döner; silah kuralların açısını izler. Poz kuralların süresinden hesaplanır.
 * ==========================================================================*/
import { TAU, clamp } from '../core/geometry.js';
import { ageOf } from './styles.js';
import { EDGE, LIGHT, SHADE, both, dark, disc, duskOf, ease, hand, ink, legs, limb, mix, oval, pale, part, seam, stamp } from './kit.js';

const TRUNK = [-26, -22, 52, 44], HEAD = [-26, -52, 54, 54], BIGTRUNK = [-30, -26, 60, 50], BIGHEAD = [-34, -58, 68, 62];
/* front ve rear aynı boyayıcıdan çıkar; ikincisi sırttan görünüştür. */
const pair = (box, paint) => [part(box, (c, p) => paint(c, p, false)), part(box, (c, p) => paint(c, p, true))];
const eyes = (c, color, y, a, b, r = 1.5) => { for (const x of [a, b]) { oval(c, x, y, r + 1.3, r + 0.9, '#0d0710'); oval(c, x, y, r, r * 0.86, color); disc(c, x + 0.2, y - 0.2, r * 0.34, '#ffffff', null); } };
export const strain = e => (e.state === 'windup' ? ease(e.t / Math.max(0.01, e.time)) : 0); // saldırıya gerilme

/* ==================== RAKİPLERİN PARÇALARI ==================== */
const PALS = {
  hamleci: { hide: '#a4512c', mane: '#2f1613', plate: '#8f97a8', trim: '#e9a24a', horn: '#f5e8cb', cloth: '#5a2c20', boot: '#2a1512', glove: '#6b3421', eye: '#ffc24d', wood: '#8a5a33', steel: '#e3e9f2' },
  mizrakci: { hide: '#2f7f92', mane: '#e8f4f2', plate: '#c98f3f', trim: '#8fe0dc', horn: '#e8f4f2', cloth: '#1e4a58', boot: '#132c36', glove: '#1b3f4c', eye: '#9ff5ff', wood: '#c7b184', steel: '#e8f4f8' },
  davulcu: { hide: '#8a5a9c', mane: '#38203f', plate: '#c89a4a', trim: '#ffd98a', horn: '#f0e2c4', cloth: '#553263', boot: '#2b1a32', glove: '#a878b8', eye: '#ffe27a', wood: '#7a4f2e', steel: '#f6e7c0' },
  akinci: { hide: '#4a4d60', mane: '#23232f', plate: '#9aa2b6', trim: '#ffd166', horn: '#e6dcc4', cloth: '#2f303e', boot: '#1b1b24', glove: '#33343f', eye: '#ffd166', wood: '#54433a', steel: '#e6ebf3' },
  okcu: { hide: '#3f7d4c', mane: '#1f4730', plate: '#7a5a38', trim: '#c4e08a', horn: '#b79a6c', cloth: '#2c4a34', boot: '#22301f', glove: '#5c4630', eye: '#b8ff9a', wood: '#a9743f', steel: '#eef4e8' },
  kalkanli: { hide: '#3a4d78', mane: '#243357', plate: '#8b9ab8', trim: '#f0c25a', horn: '#dfe8f6', cloth: '#2b385a', boot: '#525f7c', glove: '#5b6a8a', eye: '#8fdcff', wood: '#6b4a30', steel: '#b8c4d8' },
  kancaci: { hide: '#7a6a3c', mane: '#3a2f1e', plate: '#8f8b80', trim: '#d8b46a', horn: '#c9c2b0', cloth: '#4a3d26', boot: '#271f15', glove: '#5a4a2c', eye: '#ffcf5a', wood: '#5a4030', steel: '#dfe4ea' },
  havanci: { hide: '#96566c', mane: '#4a2a3a', plate: '#5c6478', trim: '#ffb347', horn: '#f0b98e', cloth: '#5b3546', boot: '#272029', glove: '#3a3440', eye: '#7cf0ff', wood: '#6b4a30', steel: '#8f98ac' }
};
for (const k of Object.keys(PALS)) Object.freeze(PALS[k]);

const SHAPE = {
  /* Yaban domuzu miğferli hücumcu: kambur, yeleli, dişleri yukarı kıvrık. */
  hamleci: [
    (c, p, rear) => {
      ink(c, 'M-10,5 L-12.6,14.6 L-6,13 L-2,15.4 L3,12.8 L8,15 L11.6,12.6 L9.6,4 Z', p.cloth); ink(c, 'M-14,-7 Q-9,-15 1,-14 Q11,-14 13,-5 L10.6,7 Q0,11.6 -10.6,8 Z', p.hide); ink(c, 'M4,-13.6 Q11.4,-13 13,-5 L10.6,7 Q7,8.8 2.6,9.4 Q7,-2 4,-13.6 Z', SHADE, null);
      if (rear) { ink(c, 'M-9,-13 L-7,-4 L-4,-8 L-2,2 L0.6,-6 L3,1 L5,-8 L8,-4 L9,-13 Z', p.mane, EDGE, 1.4); return; }
      ink(c, 'M-4.6,-7 Q3,-10.4 10,-6 L8.8,3.6 Q2.6,7 -4,4.4 Z', p.plate, EDGE, 1.5); seam(c, 'M-2.6,-5.6 Q3,-8 8,-5', LIGHT, 1.3); seam(c, 'M-3.6,-0.6 Q3,1.6 9,-1', dark(p.plate, 0.4), 1.2); for (const x of [-1, 3, 7]) disc(c, x, 3, 0.9, p.trim, null); seam(c, 'M-11,-8 L-3,6', p.mane, 3); seam(c, 'M-11,-8 L-3,6', p.trim, 1);
    },
    (c, p, rear) => {
      if (rear) { ink(c, 'M-11,-10 Q-14,-26 0,-29 Q13,-26 11,-10 Q0,-4 -11,-10 Z', p.hide); ink(c, 'M-5,-6 L-7,-14 L-4,-16 L-8,-24 L-3.6,-25 L-5,-33 L0,-28.6 L4.6,-33 L3.6,-25 L8,-24 L4,-16 L7,-14 L5,-6 L0,-10 Z', p.mane); both(c, k => ink(k, 'M7,-24 L14,-31 L13,-20 Z', p.hide, EDGE, 1.5)); return; }
      ink(c, 'M-4,-8 L-13,-7 L-9.6,-12 L-16,-14 L-10.4,-18 L-16,-23 L-9.6,-24 L-12,-31 L-5.4,-28 L-3.4,-34.6 L1.4,-28 Z', p.mane); ink(c, 'M-9,-12 Q-10,-25 0,-27.4 Q7.4,-28 10.4,-22 L18,-18.6 Q20,-14.6 17.6,-11.2 L10,-8.6 Q-2,-4 -9,-12 Z', p.hide);
      ink(c, 'M-9,-12 Q-2,-8.6 10,-13 L18.6,-13.4 L17.6,-11.2 L10,-8.6 Q-2,-4 -9,-12 Z', SHADE, null); ink(c, 'M-4,-25.6 L-7.4,-34 L2.4,-27.4 Z', p.hide); ink(c, 'M-3.4,-26.8 L-5.6,-31.6 L0,-27.6 Z', '#6b2a24', null); oval(c, 17.4, -15.4, 2.7, 3.4, '#d98a6a', EDGE, 1.4); disc(c, 17.2, -16.4, 0.7, EDGE, null); disc(c, 17.4, -14.2, 0.7, EDGE, null);
      ink(c, 'M9,-9.4 Q17,-6.6 18.4,-20.6 Q14.8,-13.6 9.6,-13 Z', p.horn, EDGE, 1.4); ink(c, 'M4.4,-9 Q9,-6.4 10.6,-15.6 Q7.4,-11.6 4.4,-12 Z', p.horn, EDGE, 1.2); ink(c, 'M2,-23 L10,-20 L3.6,-17.6 Z', '#14090c', null); ink(c, 'M3.6,-21.2 L8.6,-19.8 L4.4,-18.6 Z', p.eye, null); seam(c, 'M1,-24.4 L10.8,-21', p.mane, 2);
    }
  ],
  /* Turna miğferli mızrakçı: uzun boyunlu, ince, tüy sorguçlu. */
  mizrakci: [
    (c, p, rear) => {
      ink(c, 'M-6,4 L-11,15 L-4.6,13.4 L0,16 L5,13.4 L10.6,15 L6,4 Z', p.cloth); ink(c, 'M-9,-10 Q0,-13 9,-10 L6.6,1 L7.4,7.6 Q0,10 -7.4,7.6 L-6.6,1 Z', p.hide); ink(c, 'M2.6,-11.8 L9,-10 L6.6,1 L7.4,7.6 Q5,8.8 2,9.2 Q3.6,-2 2.6,-11.8 Z', SHADE, null);
      for (const y of [-6, -1.6, 2.8]) seam(c, `M-6.6,${y} Q-3.4,${y + 3} 0,${y} Q3.4,${y + 3} 6.6,${y}`, p.trim, 1.1); both(c, k => { ink(k, 'M5,-11.4 Q14,-13 14.6,-4 Q10,-6.4 7,-4.4 Z', p.plate, EDGE, 1.5); seam(k, 'M7.4,-10 Q11.6,-10.4 13,-6.6', LIGHT, 1.1); });
      ink(c, 'M-7,2.6 Q0,5.8 7,2.6 L7,5.4 Q0,8.8 -7,5.4 Z', p.plate, EDGE, 1.2); if (rear) { ink(c, 'M-5,-10 L-6,8 L0,5 L6,8 L5,-10 Z', p.cloth, EDGE, 1.3); seam(c, 'M0,-9 L0,3', p.trim, 1.2); }
    },
    (c, p, rear) => {
      ink(c, 'M-2,-24 Q-13,-31 -20,-22 Q-14,-22.6 -11,-19.6 Q-16.6,-18 -18,-11 Q-10,-16 -4,-14 Z', p.mane); seam(c, 'M-17,-22.6 Q-10,-25 -4,-20 M-16,-13.6 Q-11,-17.6 -5,-16.6', '#9cc7cc', 1.1); ink(c, 'M-3.4,-34 Q-10,-39 -12.6,-34.6 Q-8.6,-34 -5.6,-28 Z', p.eye, EDGE, 1.2);
      if (rear) { ink(c, 'M-8,-10 Q-10,-30 0.4,-31 Q10.6,-30 8.6,-10 Q0,-5.4 -8,-10 Z', p.hide); ink(c, 'M-2,-31 L3,-31 L2.4,-9 L-1.6,-9 Z', p.mane, EDGE, 1.2); return; }
      ink(c, 'M-7,-10 Q-9.4,-29.6 1,-30.6 Q9.4,-30 9,-22 L22,-17.4 L9,-15.4 Q8.6,-10.4 5,-8 Q-1.6,-5.6 -7,-10 Z', p.mane); ink(c, 'M8.6,-22 L22,-17.4 L8.8,-15.6 Q6.6,-18.6 8.6,-22 Z', p.plate, EDGE, 1.4); seam(c, 'M9.4,-18.4 L19,-17.4', dark(p.plate, 0.5), 1);
      ink(c, 'M-7,-22 Q-6.6,-30 1,-30.6 Q8.4,-30.4 9,-23.6 Q2,-26 -7,-22 Z', p.hide, EDGE, 1.4); seam(c, 'M-5.6,-23.8 Q1,-27 7.4,-25', p.trim, 1.1); ink(c, 'M0,-20.6 Q4,-23 8,-20.4 Q4,-16.6 0,-20.6 Z', '#0d1a20', null); disc(c, 4.2, -20, 1.6, p.eye, null); disc(c, 4.6, -20.4, 0.6, '#ffffff', null);
    }
  ],
  /* Koca kulaklı, tombul davulcu. */
  davulcu: [
    (c, p, rear) => { ink(c, 'M-13,-3 Q-12,-13 0,-12.6 Q12,-13 13,-3 Q14.6,9 6,12 Q0,13.6 -6,12 Q-14.6,9 -13,-3 Z', p.hide); ink(c, 'M3,-12.6 Q12,-12.6 13,-3 Q14.6,9 6,12 L2,12.8 Q8.6,0 3,-12.6 Z', SHADE, null); seam(c, 'M-10,-9 Q0,4 11,-8', p.mane, 4); seam(c, 'M-10,-9 Q0,4 11,-8', p.trim, 1.4); if (rear) { ink(c, 'M-9,-10 L-11,9 L-4,6.6 L0,10.6 L4,6.6 L11,9 L9,-10 Z', p.cloth); seam(c, 'M-6,-7 L-6.6,5 M6,-7 L6.6,5', p.trim, 1.2); } both(c, k => ink(k, 'M7,-11 Q15,-12 15,-4 Q11,-6 8,-4 Z', p.cloth, EDGE, 1.4)); },
    (c, p, rear) => {
      both(c, k => { ink(k, 'M7,-18 Q19,-29 25,-24 Q21,-13.6 8,-12 Z', p.hide); ink(k, 'M10,-17 Q18,-24.6 22,-22.6 Q18.6,-15.4 10,-14.2 Z', '#5e3668', null); disc(k, 20, -17.4, 1.7, null, p.trim, 1.3); });
      ink(c, 'M-10,-15 Q-10,-27.6 0.6,-28 Q11.6,-27.6 11,-15 Q10,-7.4 0.6,-7 Q-9,-7.4 -10,-15 Z', p.hide);
      for (const [x, h, col] of [[-6, -40, p.eye], [0, -45, '#ff9ecb'], [6, -40, '#8fe0ff']]) ink(c, `M${x * 0.6 - 2},-26 Q${x - 5},${h + 8} ${x},${h} Q${x + 5},${h + 8} ${x * 0.6 + 2},-26 Z`, col, EDGE, 1.3); ink(c, 'M-10.6,-20.6 Q0,-28 11.4,-20.6 L11,-25 Q0.4,-31.6 -10,-25 Z', p.plate, EDGE, 1.4); disc(c, 0.6, -26, 2, p.trim, EDGE, 1.1);
      if (rear) return; oval(c, 2.6, -13, 4, 3, '#a878b8', EDGE, 1.3); disc(c, 1.6, -13.2, 0.6, EDGE, null); disc(c, 4, -13.2, 0.6, EDGE, null); eyes(c, p.eye, -17.8, -2.4, 7, 1.9); ink(c, 'M-3,-9.8 Q3,-7 9,-10 L7.6,-7.6 Q3,-5.8 -1.4,-7.6 Z', '#2a1024', EDGE, 1); ink(c, 'M-0.6,-9 L0.6,-6.2 L1.8,-8.6 Z M5,-8.6 L6,-6.4 L7.2,-9.2 Z', p.horn, null);
    }
  ],
  /* Kuzgun akıncı: gagalı maske, tüy yaka. Kanatları ayrı çizilir. */
  akinci: [
    (c, p, rear) => { ink(c, 'M-6,4 L-9,13.6 L-3,11.6 L0,15 L3,11.6 L9,13.6 L6,4 Z', p.cloth); ink(c, 'M-9,-9 Q0,-13 9,-9 L6.6,2 L6.8,7.6 Q0,10 -6.8,7.6 L-6.6,2 Z', p.hide); ink(c, 'M2.6,-11.8 L9,-9 L6.6,2 L6.8,7.6 L2,9 Q4,-2 2.6,-11.8 Z', SHADE, null); if (!rear) { seam(c, 'M-6,-7 L5,3 M6,-7 L-5,3', p.wood, 2.6); disc(c, 0, -2, 2.2, p.trim, EDGE, 1.1); } ink(c, 'M-12,-10 L-13,-3 L-9,-6 L-8,-0.6 L-4.6,-5 L-2,0 L0.4,-5 L3,0 L5.4,-5 L9,-0.4 L10,-6 L13.6,-3 L12,-10 Q0,-16 -12,-10 Z', p.mane, EDGE, 1.4); },
    (c, p, rear) => {
      ink(c, 'M-4,-10 L-13,-9 L-9.4,-14 L-17,-17.4 L-9.6,-20 L-15.4,-27 L-6.8,-26 L-7.6,-34 L0,-28 Z', p.mane);
      if (rear) { ink(c, 'M-8.6,-10 Q-11,-29 0,-30 Q11,-29 8.8,-10 Q0,-5 -8.6,-10 Z', p.mane); seam(c, 'M-4,-26 L-4.6,-12 M0,-28 L0,-10 M4,-26 L4.6,-12', '#4a4d60', 1.6); return; }
      ink(c, 'M-7.6,-11 Q-9.6,-28.4 1,-29 Q10,-28.6 9.6,-20 Q9.4,-9.6 0,-7.6 Q-5,-7.6 -7.6,-11 Z', p.hide); ink(c, 'M5,-23 Q17,-23.6 24,-10.6 Q15,-14 7,-10.4 Q2.6,-16 5,-23 Z', p.horn); ink(c, 'M6.4,-15.4 Q14,-17.4 24,-10.6 Q15,-14 7,-10.4 Z', SHADE, null); disc(c, 11.6, -18.6, 0.9, EDGE, null);
      disc(c, 2.6, -19.4, 4.4, p.plate, EDGE, 1.5); disc(c, 2.6, -19.4, 2.7, '#140d14', null); disc(c, 2.9, -19.4, 1.7, p.eye, null); disc(c, 3.4, -20, 0.6, '#ffffff', null); seam(c, 'M-6.6,-19.6 L-1.6,-19.4', p.wood, 1.6);
    }
  ],
  /* Boynuzlu orman avcısı: yaprak pelerin, dal boynuzlar, karanlıkta iki göz. */
  okcu: [
    (c, p, rear) => {
      ink(c, 'M-8.4,-9 Q0,-12.6 8.4,-9 L6.4,2 L7.6,9.4 Q0,12 -7.6,9.4 L-6.4,2 Z', p.plate); ink(c, 'M-11,-9 Q-4,-14 0,-13 Q5,-14 11,-9 L13,2 L9.4,0.6 L9,6.4 L5.6,3.6 L3.4,9 L0.6,4.4 L-2.6,9.4 L-5,4 L-8.6,7 L-9.4,1 L-13,2.6 Z', p.hide); seam(c, 'M-7,-8 L-7.6,1 M-2.6,-10 L-2.6,4 M3,-10 L3.4,3.4 M7.4,-8 L8,1', p.mane, 1.3); ink(c, 'M3,-13 Q6,-13 11,-9 L13,2 L9.4,0.6 L9,6.4 L5.6,3.6 Q6.6,-6 3,-13 Z', SHADE, null);
      if (rear) { ink(c, 'M-7,-14 L-1,-17 L6,4 L0.4,7 Z', p.wood); for (const [x, y] of [[-8, -21], [-4.6, -23], [-1.6, -21]]) { seam(c, `M${x + 2},${y + 7} L${x},${y}`, '#d7c49a', 1.6); ink(c, `M${x - 2},${y} L${x},${y - 4} L${x + 2},${y} Z`, '#e8c06a', EDGE, 0.9); } } else ink(c, 'M-1.8,-11 L2.2,-11 L0.8,-5 L-0.8,-5 Z', p.trim, EDGE, 1.1);
    },
    (c, p, rear) => {
      both(c, k => { for (const [col, w] of [[EDGE, 4.6], [p.horn, 2.4]]) seam(k, 'M4,-26 Q8,-32 14,-33 M9.6,-31.6 Q10,-37 14.6,-41 M14,-33 Q18,-34 20.6,-38.6 M7,-29.6 Q5.6,-34 7,-38', col, w); });
      ink(c, 'M-8.6,-8.6 Q-12.6,-18 -9,-25 L-5,-31.6 Q3,-34 9,-26.6 Q12.8,-18.6 9.6,-8.6 L5,-5.4 L0.6,-8 L-4,-4.6 Z', p.hide); ink(c, 'M4,-32 Q8,-30 9,-26.6 Q12.8,-18.6 9.6,-8.6 L5,-5.4 Q10,-18 4,-32 Z', SHADE, null);
      if (rear) { seam(c, 'M0,-31 L0.4,-9', p.mane, 1.6); for (const [a, b] of [[-5, -22], [-5, -15], [5, -22], [5, -15]]) ink(c, `M${a - 2.4},${b} Q${a},${b - 3.4} ${a + 2.4},${b} Q${a},${b + 3.4} ${a - 2.4},${b} Z`, p.mane, null); return; }
      ink(c, 'M-5.4,-20 Q1,-27 8.4,-20 Q9,-12.6 2,-8.6 Q-5.6,-12 -5.4,-20 Z', '#0c1410', p.mane, 1.6); eyes(c, p.eye, -17, -0.6, 5.2, 1.7); ink(c, 'M-6,-24 Q1,-30.6 9,-23.6 Q4,-25 1,-21.6 Q-2,-25 -6,-24 Z', p.trim, EDGE, 1.2);
    }
  ],
  /* Yürüyen kale: gövdesi mazgallı, başı omuzlarına gömülü. */
  kalkanli: [
    (c, p, rear) => {
      ink(c, 'M-12,4 L-13.6,14 L-4,13 L-3,9 L3,9 L4,13 L13.6,14 L12,4 Z', p.cloth); ink(c, 'M-14.6,-8 Q0,-14 14.6,-8 L13,6 Q0,12 -13,6 Z', p.plate); ink(c, 'M4,-12 L14.6,-8 L13,6 Q8,8.8 3,9.4 Q7,-2 4,-12 Z', SHADE, null); seam(c, 'M-12.6,-3 Q0,2 12.6,-3 M-12.4,2 Q0,7 12.4,2', dark(p.plate, 0.45), 1.4); seam(c, 'M-11,-7 Q-4,-10.4 3,-10.4', LIGHT, 1.5);
      both(c, k => { ink(k, 'M8,-14 L20,-12.6 L20.4,-2 L10,-1 Z', p.hide); ink(k, 'M7.6,-17.6 L11,-17.4 L11,-14.6 L13.8,-14.4 L13.8,-17 L17,-16.6 L17,-13.8 L20.6,-13 L20,-9 L8,-10.4 Z', p.plate, EDGE, 1.4); seam(k, 'M10,-4.4 L19.4,-5', p.trim, 1.4); });
      if (!rear) { ink(c, 'M-3,5.4 L3,5.4 L3.6,10 L-3.6,10 Z', p.trim, EDGE, 1.2); } else { ink(c, 'M-8,-9 L-9,11 L9,11 L8,-9 Z', p.mane); seam(c, 'M0,-7 L0,9 M-5,0 L5,0', p.trim, 1.6); }
    },
    (c, p, rear) => {
      ink(c, 'M-9.6,-7 L-10.6,-23 L-10.6,-29 L-6.6,-29 L-6.6,-26 L-2.4,-26 L-2.4,-29.6 L2.6,-29.6 L2.6,-26 L6.8,-26 L6.8,-29 L10.8,-29 L10.8,-23 L9.8,-7 Q0,-3 -9.6,-7 Z', p.plate); ink(c, 'M4,-26 L6.8,-26 L6.8,-29 L10.8,-29 L10.8,-23 L9.8,-7 Q7,-5.4 3,-4.8 Z', SHADE, null); seam(c, 'M-10.4,-22.6 L10.6,-22.6', p.trim, 1.6); if (rear) { seam(c, 'M0,-22 L0,-6 M-9,-14 L9,-14', dark(p.plate, 0.45), 1.5); return; }
      ink(c, 'M-5.4,-18.6 L9.6,-18.6 L9.4,-14.8 L4.4,-14.8 L3.4,-8 L1.2,-8 L0.2,-14.8 L-5,-14.8 Z', '#0b0e18', EDGE, 1.2); oval(c, -1.8, -16.7, 1.9, 1.1, p.eye); oval(c, 6.6, -16.7, 1.9, 1.1, p.eye); for (const [x, y] of [[-6.6, -10.4], [-4, -8.6], [7, -8.8]]) disc(c, x, y, 0.8, p.mane, null); seam(c, 'M-8.6,-20.6 L-8,-9', LIGHT, 1.4);
    }
  ],
  /* Tek gözlü demir maskeli zincirci. */
  kancaci: [
    (c, p, rear) => {
      ink(c, 'M-9,4 L-11,14.6 L-5,12.6 L-1,15.6 L4,12.4 L10,14.6 L9,4 Z', p.cloth); ink(c, 'M-11.6,-9 Q0,-14 11.6,-9 L9.4,3 L9,7.6 Q0,10.6 -9,7.6 L-9.4,3 Z', p.hide); ink(c, 'M3,-12.4 L11.6,-9 L9.4,3 L9,7.6 L2.6,9.4 Q6,-2 3,-12.4 Z', SHADE, null);
      for (const d of ['M-10,-8 L8,5', 'M-11,-3 L4,8']) { seam(c, d, EDGE, 4); c.setLineDash([2.6, 1.8]); seam(c, d, p.steel, 2.2); c.setLineDash([]); } ink(c, 'M4,-12 Q15,-15 16,-4 L12,-6 L10.4,-1.6 L7,-6 Z', p.plate, EDGE, 1.5); ink(c, 'M12,-13 L18,-17 L15.4,-9.6 Z', p.steel, EDGE, 1.1); if (rear) { ink(c, 'M-7,-11 L-9,9 L-3,6.6 L0,10 L4,6.4 L8,9 L7,-11 Z', p.mane); }
    },
    (c, p, rear) => {
      ink(c, 'M-9,-9 Q-12.6,-28 0,-30.6 Q12.6,-28.6 10.4,-9 L6,-5 L0,-7 L-5.4,-4.4 Z', p.mane); if (rear) { seam(c, 'M-9.6,-20 Q0,-15.6 10.4,-20', p.plate, 3); disc(c, 0.4, -17.6, 2.2, p.steel, EDGE, 1.3); return; }
      ink(c, 'M-6,-24 Q2,-28.6 10,-23.6 L10.2,-12 L4,-5.6 L-1,-6.4 L-6,-12.4 Z', p.plate); ink(c, 'M4.6,-26 L10,-23.6 L10.2,-12 L4,-5.6 L2.4,-6 Q6.6,-15 4.6,-26 Z', SHADE, null); disc(c, 3, -18, 4.8, '#1a130c', EDGE, 1.4); disc(c, 3.4, -18, 3.2, p.eye, null); oval(c, 3.8, -18, 1, 2.5, '#2a1405'); disc(c, 2.4, -19.4, 0.8, '#ffffff', null);
      for (const y of [-11.6, -9.4]) seam(c, `M-1.4,${y} L7,${y}`, '#1a130c', 1.3); for (const [x, y] of [[-4, -22], [8.4, -21.6], [-4, -12.6], [8.4, -12.6]]) disc(c, x, y, 0.9, p.trim, EDGE, 0.7); seam(c, 'M-4.4,-20 L-4.4,-14.6', LIGHT, 1.3);
    }
  ],
  /* Havancı: alev gözlüğü, fitil sakalı, sırtında gülleler. */
  havanci: [
    (c, p, rear) => {
      for (const [x, y] of rear ? [[-7, -9], [6, -10], [0, 0]] : [[-13, -8], [-13.6, 0]]) { disc(c, x, y, rear ? 6 : 4.8, '#2c2a36'); disc(c, x - 1.6, y - 1.8, 1.4, 'rgba(255,255,255,0.35)', null); seam(c, `M${x + 1},${y - 5} q2,-3 4,-2`, p.trim, 1.5); }
      if (rear) { seam(c, 'M-9,-12 L6,9 M9,-12 L-6,9', p.wood, 2.4); ink(c, 'M-11,4 L-12,13.6 L12,13.6 L11,4 Q0,8 -11,4 Z', p.cloth); return; }
      ink(c, 'M-11.6,-5 Q-10,-13 0,-12.6 Q11,-13 12.6,-4 Q13.6,8 6,11.6 Q0,13 -6,11.6 Q-13,8 -11.6,-5 Z', p.hide); ink(c, 'M4,-12.4 Q11.4,-12 12.6,-4 Q13.6,8 6,11.6 L2.6,12.4 Q9,0 4,-12.4 Z', SHADE, null); ink(c, 'M-6,-4 L7.6,-4 L9,12.4 L-7,12.4 Z', p.cloth, EDGE, 1.4); seam(c, 'M-5,-4 L-8,-11 M6.6,-4 L9,-11', p.cloth, 2.4); ink(c, 'M-3,3 L5,3 L4.6,8 L-2.6,8 Z', p.mane, EDGE, 1); seam(c, 'M-0.6,3 L-0.6,-0.6 M2.4,3 L2.4,-1', p.trim, 1.4); both(c, k => ink(k, 'M7,-11 Q15,-12 15,-4 Q11.6,-6 9,-3.6 Z', p.plate, EDGE, 1.4));
    },
    (c, p, rear) => {
      ink(c, 'M-9,-14 Q-9.6,-27 1,-27.4 Q11,-27 10.6,-14 Q9,-7 0.6,-7 Q-8,-7 -9,-14 Z', p.horn); ink(c, 'M-10.6,-20 Q-9.6,-33 1,-33.4 Q12,-33 12.2,-20 Q1,-24.6 -10.6,-20 Z', p.plate); seam(c, 'M-7.4,-26 Q-4,-30.6 1,-31', LIGHT, 1.4); ink(c, 'M-1.4,-33 L-1.4,-38 L4,-38 L4,-33 Z', p.plate, EDGE, 1.3); ink(c, 'M-0.4,-38 Q-3,-42 1.6,-46 Q1.4,-42.6 4.4,-41.6 Q4.6,-39.4 3,-38 Z', p.trim, EDGE, 1.1);
      if (rear) { ink(c, 'M-9.4,-20.6 Q1,-15 11,-20.6 L9.6,-10 Q0.6,-5 -8,-10 Z', p.mane); return; }
      ink(c, 'M-8.4,-13.6 Q-3,-11 1,-12.6 Q6,-11 10.4,-13.6 L12,-6 L8.4,-7.4 L7.6,-1 L4,-5 L1.6,1.6 L-1.6,-4.6 L-5.6,-0.6 L-5.6,-6.4 L-10,-5.4 Z', p.mane); seam(c, 'M-5,-10 L-6,-4 M1.4,-10 L1.4,-2.6 M7,-10 L7.4,-4', p.trim, 1.2); disc(c, 3.4, -14.2, 2.1, '#dd946a', EDGE, 1.2);
      seam(c, 'M-9.4,-18 L11,-18', p.wood, 2.6); for (const x of [-2, 7]) { disc(c, x, -18, 4.1, p.trim, EDGE, 1.5); disc(c, x, -18, 2.6, p.eye, null); disc(c, x - 0.9, -19, 0.8, '#ffffff', null); }
    }
  ]
};
const PARTS = Object.fromEntries(Object.entries(SHAPE).map(([k, [trunk, head]]) => [k, { trunk: pair(TRUNK, trunk), head: pair(HEAD, head) }]));

/* ==================== SİLAHLAR ==================== */
/* Uç +x yönündedir; el (0, 0)'dadır. */
const ARM = {
  lance: part([-42, -12, 96, 24], (c, p) => { ink(c, 'M-40,-1.8 L26,-1.8 L26,1.8 L-40,1.8 Z', p.wood); ink(c, 'M-6,-2 L2,-9.4 Q6,0 2,9.4 L-6,2 Z', p.plate, EDGE, 1.5); ink(c, 'M20,-5.4 L52,0 L20,5.4 L24,0 Z', p.steel); ink(c, 'M22,0.4 L52,0 L20,5.4 Z', SHADE, null); seam(c, 'M10,-2 L14,2 M14,-2 L18,2', p.trim, 1.5); }),
  spear: part([-50, -11, 122, 22], (c, p) => { ink(c, 'M-48,-1.4 L42,-1.4 L42,1.4 L-48,1.4 Z', p.wood, EDGE, 1.5); ink(c, 'M40,-3 L47,-7.6 Q58,-4 70,0 Q58,4 47,7.6 L40,3 L44,0 Z', p.steel); ink(c, 'M44,0 L70,0 Q58,4 47,7.6 L40,3 Z', SHADE, null); ink(c, 'M40,-2.6 L30,-8 L33,-2 L27,1.4 L33,3 L31,8.4 L40,2.6 Z', p.plate, EDGE, 1.2); disc(c, -48, 0, 2.2, p.plate, EDGE, 1.2); }),
  bow: part([-16, -30, 30, 60], (c, p) => { for (const [col, w] of [[EDGE, 6.4], [p.wood, 3.6]]) seam(c, 'M-9,-26 Q-3,-24 1,-17 Q9,-8 8,0 Q9,8 1,17 Q-3,24 -9,26', col, w); seam(c, 'M8,-4.4 L8,4.4', p.trim, 4); ink(c, 'M2,-16 L8,-21 L5.6,-13 Z M2,16 L8,21 L5.6,13 Z', p.hide, EDGE, 1.1); }),
  dagger: part([-7, -7, 36, 14], (c, p) => { ink(c, 'M-5,-1.6 L3,-1.6 L3,1.6 L-5,1.6 Z', p.wood, EDGE, 1.2); ink(c, 'M4,-3 Q16,-5.4 27,2 Q14,2.4 4,3 Z', p.steel, EDGE, 1.5); ink(c, 'M4,0.8 Q16,-0.6 27,2 Q14,2.4 4,3 Z', SHADE, null); ink(c, 'M2,-5 L5,-5 L5,5 L2,5 Z', p.trim, EDGE, 1.1); }),
  mace: part([-8, -16, 68, 32], (c, p) => { ink(c, 'M-6,-2.2 L36,-2.2 L36,2.2 L-6,2.2 Z', p.wood); for (const [x, y] of [[44, -12.6], [44, 12.6], [56.6, 0], [35, -8.6], [35, 8.6], [53, -9], [53, 9]]) disc(c, x, y, 2.6, p.horn, EDGE, 1.3); disc(c, 44, 0, 10.4, p.steel); disc(c, 44, 0, 4, p.trim, EDGE, 1.2); seam(c, 'M38,-6 Q41,-8.6 45,-8.4', '#ffffff', 1.5); }),
  shield: part([-17, -23, 34, 47], (c, p) => { ink(c, 'M-13.6,-19 L-7,-17.6 L0,-21 L7,-17.6 L13.6,-19 L13.6,6 Q11,16 0,22 Q-11,16 -13.6,6 Z', p.hide, EDGE, 2.2); ink(c, 'M0,-21 L7,-17.6 L13.6,-19 L13.6,6 Q11,16 0,22 Z', SHADE, null); seam(c, 'M-10.8,-15.6 L-6.8,-14.8 L0,-17.6 L6.8,-14.8 L10.8,-15.6 L10.8,5 Q9,13 0,18 Q-9,13 -10.8,5 Z', p.steel, 1.8); ink(c, 'M0,-12 L3,-3.4 L9,-1 L3,2 L0,12 L-3,2 L-9,-1 L-3,-3.4 Z', p.trim, EDGE, 1.3); disc(c, 0, -0.6, 2.6, p.eye, EDGE, 1.1); }),
  hook: part([-6, -14, 26, 28], (c, p) => { for (const [col, w] of [[EDGE, 6.8], [p.steel, 3.8]]) seam(c, 'M-2,0 L6,0 Q17,-1 16,-7 Q14,-13 6,-10', col, w); ink(c, 'M8,-13 L1,-9.4 L8,-6.4 Z', p.steel, EDGE, 1.3); ink(c, 'M4,2 L8,11 L10.6,1.4 Z', p.steel, EDGE, 1.3); disc(c, -1, 0, 3, p.plate, EDGE, 1.4); }),
  mortar: part([-14, -14, 44, 28], (c, p) => { ink(c, 'M-11,-7 L17,-10 L17,10 L-11,7 Q-14,0 -11,-7 Z', p.plate, EDGE, 2); ink(c, 'M-12,1 L17,1 L17,10 L-11,7 Z', SHADE, null); ink(c, 'M16,-12 L23,-12 L23,12 L16,12 Z', p.steel, EDGE, 1.7); oval(c, 23.6, 0, 3.4, 9.4, '#17131c', EDGE, 1.6); for (const x of [-4, 6]) seam(c, `M${x},${-7.8 - x * 0.1} L${x},${7.8 + x * 0.1}`, p.trim, 1.8); seam(c, 'M-8,-4.6 L14,-6.8', LIGHT, 1.5); }),
  drum: part([-14, -13, 28, 29], (c, p) => { ink(c, 'M-11,-5 L-10,9 Q0,15 10,9 L11,-5 Z', p.plate); ink(c, 'M2,-1 L11,-5 L10,9 Q6,12.4 2,12.8 Z', SHADE, null); seam(c, 'M-10.6,-1 L-5,10.6 L0,1.6 L5,10.6 L10.6,-1', p.steel, 1.5); oval(c, 0, -5, 11.4, 5.4, p.steel, EDGE, 1.7); oval(c, 0, -5, 5, 2.4, '#d9a878'); }),
  stick: part([-4, -5, 26, 10], (c, p) => { ink(c, 'M-2,-1.3 L14,-1.3 L14,1.3 L-2,1.3 Z', p.wood, EDGE, 1.3); disc(c, 16.6, 0, 3.7, p.horn, EDGE, 1.5); })
};
export function arrow(g, x) { g.fillStyle = '#d7c49a'; g.strokeStyle = EDGE; g.lineWidth = 1.2; g.beginPath(); g.rect(x, -1.2, 26, 2.4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x + 23, -4.2); g.lineTo(x + 34, 0); g.lineTo(x + 23, 4.2); g.lineTo(x + 26, 0); g.closePath(); g.fillStyle = '#f4f8fc'; g.fill(); g.stroke(); }

/* ==================== POZ ==================== */
/* f: o karedeki duruş; nesne tektir, her rakip için yeniden doldurulur. */
const f = { e: null, a: 0, c: 1, s: 0, w: 0, back: 0, flash: false, pal: null, live: 0 };
/* Silahı baktığı yöne göre koyar: along ileri, across yana. Sola bakarken silah baş aşağı durmaz. turn: ek açı */
function hold(g, p, along, across, turn = 0) { const a = f.a + turn, k = Math.cos(a) < 0 ? -1 : 1; g.save(); g.translate(f.c * along - f.s * across, f.s * along * 0.78 + f.c * across * 0.78); g.rotate(a); g.scale(1, k); stamp(g, p, f.pal, f.flash); g.restore(); }
/* Omuzdan silahın tutulduğu yere kol. s: hangi omuz (ekranda sağ +1) */
function reach(g, s, along, across, wide = 4.6, x = 9, y = -6) { const hx = f.c * along - f.s * across, hy = f.s * along * 0.78 + f.c * across * 0.78; limb(g, s * x, y, hx, hy, f.pal.hide, f.flash, wide); hand(g, hx, hy, f.pal.glove, f.flash, wide * 0.68); }
const near = () => (f.c >= 0 ? 1 : -1);
const DEED = {
  hamleci(g, e) { const at = 9 - f.w * 15 + (e.state === 'strike' ? 22 : 15 * f.back), n = near(); reach(g, -n, at - 13, 3); hold(g, ARM.lance, at, 3); reach(g, n, at, 3, 5.4); },
  mizrakci(g, e) { const at = 6 - f.w * 14 + (e.state === 'strike' ? 27 : 21 * f.back), n = near(); reach(g, -n, at - 16, 2, 4); hold(g, ARM.spear, at, 2); reach(g, n, at + 2, 2, 4.2); },
  akinci(g, e) { const up = e.state === 'strike' ? 1 : 0; for (const s of [-1, 1]) { const x = mix(11, 3, f.w) + up * 12 + f.back * 9, y = s * (mix(10, 15, f.w) - f.back * 5); hold(g, ARM.dagger, x, y, -s * (0.25 + f.w * 0.5)); reach(g, s * near(), x, y, 4, 7.6); } },
  okcu(g) {
    const n = near(), pull = f.w * 13, k = 13; hold(g, ARM.bow, k, 0); g.save(); g.translate(f.c * k, f.s * k * 0.78); g.rotate(f.a); g.strokeStyle = f.flash ? '#ffffff' : '#f4ecd8'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-9, -26); g.lineTo(-8 - pull, 0); g.lineTo(-9, 26); g.stroke(); if (f.e.state === 'windup') { g.scale(0.9, 0.9); arrow(g, -10 - pull); } g.restore();
    reach(g, n, k + 7, 0, 4, 7); reach(g, -n, k - 8 - pull, 0, 4, 7);
  },
  kalkanli(g, e) {
    const n = near(), hit = e.state === 'strike' ? 1 : f.back, low = e.state === 'strike' || e.state === 'recover', a = mix(1.2, 2.3, f.w) * (1 - hit) - 0.7 * hit, hx = Math.cos(f.a + a * n) * 15, hy = 1 + Math.sin(f.a + a * n) * 11;
    limb(g, -n * 13, -6, hx, hy, f.pal.plate, f.flash, 6); g.save(); g.translate(hx, hy); g.rotate(f.a + a * n * 1.05); stamp(g, ARM.mace, f.pal, f.flash); g.restore(); hand(g, hx, hy, f.pal.glove, f.flash, 4.2);
    if (e.broken) return;
    /* Kalkan önünü kapatır; vurduktan sonra yana düşer. Yandan bakınca ince görünür. */
    const t = f.a + (low ? -1.45 : -f.w * 0.25) * n, x = Math.cos(t) * 17, y = 3 + Math.sin(t) * 9; g.save(); g.translate(x, y); g.scale(0.62 + 0.42 * Math.abs(Math.sin(t)), 1); stamp(g, ARM.shield, f.pal, f.flash); g.restore();
  },
  kancaci(g, e) {
    const n = near(), hit = e.state === 'strike' ? ease(e.t / Math.max(0.01, e.time)) : e.state === 'recover' ? 1 - ease(e.t / e.time * 1.6) : 0, thrown = e.move?.kind === 'kanca' ? hit : 0, k = e.r / 18 * 1.22, far = mix(24, e.move?.len || 60, thrown) / k;
    if (thrown > 0.02) { /* zincir kuralların hattını izler: burada derinlik basması yoktur */
      const x = f.c * far, y = f.s * far; g.lineCap = 'round'; for (const [col, w, dash] of [[EDGE, 5, false], [f.flash ? '#ffffff' : f.pal.steel, 2.6, true]]) { g.strokeStyle = col; g.lineWidth = w; if (dash) g.setLineDash([4, 4]); g.beginPath(); g.moveTo(f.c * 10, f.s * 8); g.lineTo(x, y); g.stroke(); } g.setLineDash([]); g.lineCap = 'butt';
      g.save(); g.translate(f.c * (far - 12), f.s * (far - 12)); g.rotate(f.a); g.scale(1, n); stamp(g, ARM.hook, f.pal, f.flash); g.restore(); reach(g, n, 13, 0, 5); reach(g, -n, 5, -8, 5); return;
    }
    const at = mix(15, 4, f.w), y = mix(7, 14, f.w) * n; hold(g, ARM.hook, at, y); reach(g, n, at, y, 5); reach(g, -n, 9, -8 * n, 5);
  },
  havanci(g, e) { const kick = e.state === 'strike' ? 1 - ease(e.t / Math.max(0.01, e.time)) : 0, at = 9 - f.w * 3 - kick * 8, n = near(); hold(g, ARM.mortar, at, 0, -0.16 * n * f.w); if (f.w > 0.3 || kick) { g.beginPath(); g.arc(f.c * (at + 23), f.s * (at + 23) * 0.78, 3.4 + 3 * Math.max(f.w, kick), 0, TAU); g.fillStyle = '#ffd98a'; g.fill(); } reach(g, -n, at - 8, 4, 5); reach(g, n, at + 6, 5, 5); },
  davulcu(g, e) {
    const play = e.state === 'roam' ? Math.sin(e.t * 15) : 0, wide = e.state === 'strike' ? 1 : 0; g.save(); g.translate(f.c * 7, 5.4 + f.s * 2); stamp(g, ARM.drum, f.pal, f.flash); g.restore();
    for (const s of [-1, 1]) { const x = f.c * 7 + s * mix(7, 15, Math.max(f.w, wide)), y = -4 - f.w * 14 + play * s * 3.4 + wide * 2, a = s > 0 ? Math.PI - 0.7 - f.w * 0.9 : 0.7 + f.w * 0.9; limb(g, s * 11, -6, x, y, f.pal.hide, f.flash, 5); g.save(); g.translate(x, y); g.rotate(wide ? (s > 0 ? 0 : Math.PI) : a); stamp(g, ARM.stick, f.pal, f.flash); g.restore(); hand(g, x, y, f.pal.glove, f.flash, 3.4); }
  }
};
/* Sırtta kalan, hareketle açılan parçalar */
const BEHIND = {
  akinci(g, e, rear) { const open = mix(0.3, 1, Math.max(e.state === 'strike' ? 1 : 0, f.w * 0.6)); for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.beginPath(); g.moveTo(4, -9); g.quadraticCurveTo(14 + 9 * open, -20 - 12 * open, 17 + 14 * open, -12 - 14 * open); g.lineTo(18 + 12 * open, -4 - 9 * open); g.lineTo(16 + 11 * open, 1 - 5 * open); g.lineTo(14 + 7 * open, 7 - 3 * open); g.lineTo(11 + 4 * open, 10); g.lineTo(4, 5); g.closePath(); g.fillStyle = f.flash ? '#ffffff' : f.pal.mane; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.7; g.stroke(); if (!f.flash) { g.beginPath(); g.moveTo(7, -7); g.lineTo(16 + 12 * open, -8 - 11 * open); g.moveTo(8, -3); g.lineTo(15 + 10 * open, -1 - 6 * open); g.moveTo(8, 1); g.lineTo(13 + 6 * open, 5 - 3 * open); g.strokeStyle = f.pal.plate; g.lineWidth = 1.2; g.stroke(); } g.restore(); } },
  mizrakci(g, e, rear) { if (rear) return; const s = Math.sin(e.walked * 0.085) * 2; g.beginPath(); g.moveTo(3, -9); g.lineTo(-7, -9); g.quadraticCurveTo(-13, 2, -15 + s, 13); g.lineTo(-9 + s, 11); g.lineTo(-5 + s * 0.6, 14); g.lineTo(2, 11); g.closePath(); g.fillStyle = f.flash ? '#ffffff' : f.pal.cloth; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.7; g.stroke(); }
};
const LEGS = { hamleci: [6, 5.6], mizrakci: [4.4, 3.8], davulcu: [6, 6], akinci: [4.4, 3.8], okcu: [4.4, 3.8], kalkanli: [7.4, 7], kancaci: [5.4, 5], havanci: [6.4, 6] };
/* Rakibi yerel birimde çizer. turn: dönüş hamlesinde gövdeye eklenen açı */
export function foe(g, e, kin, flash, soy, turn) {
  const shape = PARTS[kin], move = Math.hypot(e.vx, e.vy) > 20 ? 1 : 0, walk = e.walked * 0.085, bob = move * Math.abs(Math.sin(walk)) * 1.7, w = strain(e);
  f.e = e; f.a = e.face + turn; f.c = Math.cos(f.a); f.s = Math.sin(f.a); f.w = w; f.back = e.state === 'recover' ? 1 - ease(e.t / e.time * 1.3) : 0; f.flash = flash; f.pal = soy ? duskOf(PALS[kin]) : PALS[kin];
  const side = f.c < -0.05 ? -1 : 1, rear = f.s < -0.52, far = f.s < -0.32, lean = e.state === 'strike' ? 3.4 : -w * 2.4; g.lineJoin = 'round';
  g.save(); g.translate(f.c * lean, f.s * lean * 0.6 - bob + w * 1.2); if (far) DEED[kin](g, e);
  g.save(); g.scale(side, 1); if (!rear) BEHIND[kin]?.(g, e, false); g.translate(0, bob * 0.6); legs(g, walk, move, f.pal.cloth, f.pal.boot, flash, LEGS[kin][0], LEGS[kin][1]); g.translate(0, -bob * 0.6); stamp(g, shape.trunk[rear ? 1 : 0], f.pal, flash); if (rear) BEHIND[kin]?.(g, e, true); stamp(g, shape.head[rear ? 1 : 0], f.pal, flash); g.restore();
  if (!far) DEED[kin](g, e); g.restore();
}
