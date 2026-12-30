/* ============================================================================
 * portraits.js — Alaz ile Sera'nın hikâyedeki yüzü: önden, ayakta, 200 birim boyunda. Seçim kartları ve sığınak kullanır; bir kez boyanır,
 * sonra kopyalanır, bu yüzden geçişli renk serbesttir. Yerel birim: ayaklar y = 0, başın tepesi y = −200. Kostümün renkleri heroes.js'tendir.
 * ==========================================================================*/
import { EDGE, LIGHT, SHADE, dark, disc, ink, pale, seam } from './kit.js';
import { lookOf } from './heroes.js';

/* Hacimli dolgu: sol üstten gelen ışık. box: [x1, y1, x2, y2] */
function mass(c, d, color, [x1, y1, x2, y2], line = EDGE, w = 2.2, top = 0.22, low = 0.34) { const g = c.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, pale(color, top)); g.addColorStop(0.45, color); g.addColorStop(1, dark(color, low)); ink(c, d, g, line, w); }
const twin = (c, paint) => { paint(c, 1); c.save(); c.scale(-1, 1); paint(c, -1); c.restore(); };

/* ==================== YÜZ ==================== */
/* Başın ortası (0, 0), çene y = 17. Yüz hafifçe sağa dönüktür. */
function eye(c, x, w, iris, soft) {
  const y = soft ? 0.4 : -0.5, k = soft ? 1.25 : 1; ink(c, `M${x - w},${y + 0.6} Q${x - w * 0.2},${y - 3.2 * k} ${x + w},${y - 0.4} Q${x + w * 0.3},${y + 2.6 * k} ${x - w},${y + 0.6} Z`, '#fbf6f0', null);
  disc(c, x + 0.3, y - 0.2, 1.75 * k, iris, dark(iris, 0.6), 0.5); disc(c, x + 0.35, y - 0.1, 0.85 * k, '#120a14', null); disc(c, x - 0.35, y - 0.95, 0.55 * k, '#ffffff', null);
  seam(c, `M${x - w - (soft ? 0.9 : 0.2)},${y + (soft ? 0 : 0.7)} Q${x - w * 0.2},${y - 3.7 * k} ${x + w + 0.4},${y - 0.6}`, '#1c1018', soft ? 1.3 : 1.15); seam(c, `M${x - w * 0.5},${y + 2.1} Q${x + w * 0.3},${y + 2.7 * k} ${x + w * 0.8},${y + 0.8}`, 'rgba(60,20,20,0.45)', 0.5);
}
function face(c, p, sera) {
  const skin = p.skin, cool = dark(skin, 0.3), warm = sera ? '#e79a94' : '#c9785a';
  mass(c, sera ? 'M-5.4,8 L-5.8,25 Q0,29 6.4,24 L5.6,8 Z' : 'M-8,6 L-9.4,25 Q0,31 10,24 L8,6 Z', dark(skin, 0.16), [-8, 8, 8, 26], EDGE, 1.7); ink(c, sera ? 'M-5.4,13 Q1,20 5.8,12 L5.6,8 L-5.4,8 Z' : 'M-8,12 Q1,21.4 8.6,11 L8,6 L-8,6 Z', 'rgba(50,14,30,0.34)', null);
  mass(c, sera ? 'M-10.6,-8 Q-11.8,3 -7.6,10 Q-3.4,15.8 1.2,17 Q6,14.6 9,9 Q11.6,2.6 10.6,-8 Q6,-15 0,-15 Q-7,-15 -10.6,-8 Z' : 'M-12,-8 Q-13,2 -10.6,8.4 Q-7.6,13.6 -2.6,17 L4,17 Q8.8,13 10.8,7.6 Q12.8,1 11.8,-8 Q6,-15.4 0,-15.4 Q-7.4,-15.4 -12,-8 Z', skin, [-10, -12, 10, 16], EDGE, 1.7, 0.16, 0.18);
  ink(c, sera ? 'M4.4,-14 Q10,-12 10.6,-7 Q11.6,2.6 9,9 Q6,14.6 1.2,17 Q6.8,10 6.6,1 Z' : 'M5,-14.4 Q10.6,-12 11.8,-7 Q12.8,1 10.8,7.6 Q8.8,13 4,17 Q8,9 7.8,1 Z', 'rgba(96,30,50,0.16)', null);
  if (!sera) { ink(c, 'M-11.6,3 Q-10.6,8.4 -7.4,11.8 Q-3,16.4 0.8,16.6 Q6,15.6 9.6,9.6 L10.6,4 Q9.4,9.8 5.4,9.4 Q1,7.6 -3,9.4 Q-8.6,10 -11.6,3 Z', 'rgba(52,30,34,0.34)', null); seam(c, 'M7.4,-8 L9,-2.4 M7.6,2.4 L8.4,4.6', '#f3c9ad', 0.9); }
  else { disc(c, -6.4, 5.2, 2.6, 'rgba(232,120,120,0.2)', null); disc(c, 7, 5, 2.2, 'rgba(232,120,120,0.2)', null); }
  eye(c, sera ? -4.9 : -4.7, sera ? 2.9 : 3.1, p.iris, sera); eye(c, sera ? 5.7 : 5.5, sera ? 2.7 : 2.8, p.iris, sera);
  const brow = sera ? '#8c99b4' : p.hair; seam(c, sera ? 'M-8.2,-6.2 Q-5,-7.9 -1.9,-6.6' : 'M-8.8,-4.9 Q-5,-7 -1.4,-4.4', brow, sera ? 1.05 : 2); seam(c, sera ? 'M3,-6.6 Q6,-8 8.7,-6' : 'M2.6,-4.5 Q6,-6.8 9.2,-4.6', brow, sera ? 1.05 : 1.9);
  seam(c, sera ? 'M2.4,3.6 Q2.7,5.4 1,5.8' : 'M1.6,-2 Q2.6,2.4 3.2,4.6 Q2.4,6.2 0.6,5.9', cool, sera ? 0.85 : 0.95);
  if (sera) { ink(c, 'M-1.8,9.9 Q-0.2,8.9 0.9,9.5 Q2.2,8.9 3.8,9.7 Q1.2,12.5 -1.8,9.9 Z', '#d0686f', null); seam(c, 'M-2.4,9.6 Q0.9,11 4.4,9.3', '#7a2f3c', 0.65); } else { seam(c, 'M-3,10.8 Q0.6,11.6 5,10', '#6f3428', 1.15); seam(c, 'M-1,13.1 Q1,13.7 3,12.9', warm, 0.8); }
}
const HAIR = {
  alaz: {
    back: 'M-14,-4 Q-17.6,-14 -11,-21 Q-2,-28 9,-22.6 Q17,-17 14.4,-3 L12.6,6 L-12.8,7 Z',
    front(c, p) {
      mass(c, 'M-12.4,2.4 L-14.8,-6 L-17.6,-11 L-13.6,-13.4 L-15.6,-19.6 L-9.4,-19.4 L-7.4,-26.6 L-1.4,-22.6 L4.6,-28 L6.6,-22 L13.4,-22.4 L12.6,-16.4 L17,-12.4 L13.4,-7.6 L12.4,1.6 L10.6,-5.4 L8.4,-10.4 L3.6,-7.8 L4.2,-12 L-1.6,-7 L-2.4,-11.6 L-7.4,-6.4 L-9.8,-8.6 L-10.6,-3 Z', p.hair, [-14, -26, 12, 0], EDGE, 1.7, 0.2, 0.3);
      ink(c, 'M-7.4,-26.6 L-4.6,-18.4 L-7.4,-6.4 L-2.4,-11.6 L-1.4,-22.6 Z', p.streak, EDGE, 0.9); seam(c, 'M-5.2,-22 L-4,-16 L-5.6,-10.6', '#ffd9a0', 0.8); seam(c, 'M2,-22 L1.6,-13 M7.6,-19 L7,-13.4 M-11,-17 L-10,-10', pale(p.hair, 0.22), 0.9);
    }
  },
  sera: {
    back: 'M-14,-8 Q-18,-24 -2,-26 Q15,-27 16,-8 Q21,6 19,24 Q27,44 20,70 Q17,58 13,68 Q10,50 0,34 Q-9,54 -11,74 Q-16,60 -22,66 Q-28,42 -19.6,22 Q-20.6,4 -14,-8 Z',
    front(c, p) {
      const box = [-14, -24, 14, 10]; mass(c, 'M-11,1 Q-10,-8 -5,-13.4 Q-1,-9 5,-7.4 Q10.4,-5.4 11.4,2 Q15.4,-6 13.2,-14 Q9.6,-24.6 -1,-25 Q-13,-24.6 -14.6,-11 Q-15,-3 -11,1 Z', p.hair, box, EDGE, 1.7, 0.4, 0.18);
      mass(c, 'M-10.8,-6 Q-17,4 -14.6,15 Q-12.6,24 -17.6,35 Q-14,33.6 -12,30.4 Q-12.6,37 -14.4,41 Q-7.6,34 -7.6,22 Q-10.8,12 -9.4,1 Q-9,-4 -7,-9 Z', p.hair, [-16, -6, -8, 38], EDGE, 1.6, 0.34, 0.2);
      mass(c, 'M9.6,-6 Q16.6,2 14.4,13 Q12.4,22 17,31 Q13.6,30.4 11.6,27.4 Q12,32 13.6,35.6 Q7.4,30 7.8,20 Q11,11 10,1.6 Q9.8,-2 9.6,-6 Z', p.hair, [8, -6, 16, 32], EDGE, 1.6, 0.2, 0.28);
      seam(c, 'M-5,-13.4 Q-3.6,-19 1.4,-22.6 M-1,-11 Q1.4,-17 7,-20 M4.6,-8 Q7.6,-13 11.6,-14.4 M-8.4,-10 Q-8.8,-17 -4.6,-21.6 M-13,8 Q-10.8,18 -13.4,28 M12.6,8 Q11,16 13,23', p.streak, 0.95); seam(c, 'M-11.8,-13 Q-9.8,-20.6 -3,-22.8', '#ffffff', 1.4);
      ink(c, 'M-13.4,-10.6 L-9.4,-13.4 L-8.2,-9.4 L-11.6,-6.4 Z', p.iris, EDGE, 1.2); seam(c, 'M-12.2,-10.2 L-9.8,-11.8', '#ffffff', 0.8);
    }
  }
};

/* ==================== KILIÇ ==================== */
/* Ucu yere dayalı durur; kabza (0, 0). */
function greatsword(c, p, steel = '#c9ced9', glow = p.streak) {
  mass(c, 'M-7,8 L7,8 L7.4,92 L0,108 L-7.4,92 Z', steel, [-7, 0, 8, 90], EDGE, 2.2, 0.5, 0.3); ink(c, 'M0,8 L7,8 L7.4,92 L0,108 Z', SHADE, null); seam(c, 'M0,14 L0,92', dark(steel, 0.4), 2.4); seam(c, 'M0,16 L0,60', glow, 1.3); seam(c, 'M-5,12 L-5.2,90', '#ffffff', 0.9);
  mass(c, 'M-20,2 L-15,-2.6 L15,-2.6 L20,2 L14,8.6 L4,7 L0,11 L-4,7 L-14,8.6 Z', p.trim, [-16, -4, 14, 10], EDGE, 2); disc(c, 0, 3, 3.2, glow, EDGE, 1.2); ink(c, 'M-2.6,-24 L2.6,-24 L3,-2.6 L-3,-2.6 Z', p.leather, EDGE, 1.7); seam(c, 'M-2.6,-19 L2.6,-16.6 M-2.6,-13.6 L2.6,-11.2 M-2.6,-8.4 L2.6,-6', p.trim, 0.9); disc(c, 0, -27, 4.2, p.trim, EDGE, 1.8);
}
function saber(c, p, steel = '#e4edf7', glow = p.iris) {
  mass(c, 'M-3.4,6 L3.2,6 Q8,58 -7.4,110 Q-7,58 -3.4,6 Z', steel, [-4, 0, 6, 90], EDGE, 1.9, 0.6, 0.24); seam(c, 'M1,10 Q4.8,56 -5,98', glow, 1.1); seam(c, 'M-2.2,10 Q-2.8,56 -6.2,96', '#ffffff', 0.8);
  mass(c, 'M-12,-1 Q-6,-4.6 0,-3.6 Q8,-4.6 13,2.6 Q6,2.4 3,6.6 L-3,6.6 Q-7,2.6 -12,-1 Z', p.trim, [-10, -4, 10, 6], EDGE, 1.7); ink(c, 'M-2,-22 L2,-22 L2.3,-3.6 L-2.3,-3.6 Z', '#24305a', EDGE, 1.5); seam(c, 'M-2,-18 L2,-15.6 M-2,-13 L2,-10.6 M-2,-8 L2,-5.8', p.trim, 0.8); disc(c, 0, -24.4, 3, p.iris, EDGE, 1.5);
}
const BLADE = { alaz: greatsword, sera: saber };
/* Kabzası (0, 0), ucu aşağıda duran kılıç. kirik: 501'den sonraki obsidyen kırığı */
export function restingBlade(c, who, tarz = 'kizil', kirik = false) {
  const p = lookOf(who, tarz); if (!kirik) { BLADE[who](c, p); return; }
  c.save(); c.beginPath(); c.rect(-30, -40, 60, 96); c.lineTo(-30, 56); c.clip(); BLADE[who](c, { ...p, trim: '#6d6676' }, '#3a3247', '#b7391f'); c.restore();
  ink(c, who === 'alaz' ? 'M-7.2,52 L-7.3,60 L-3,55 L0,66 L3.4,57 L7.2,63 L7.2,52 Z' : 'M-4.6,52 L-5,60 L-1.6,56 L0.6,65 L3.6,52 Z', '#3a3247', null); seam(c, who === 'alaz' ? 'M-7.3,56 L-7.3,60 L-3,55 L0,66 L3.4,57 L7.2,63 L7.2,56' : 'M-4.7,56 L-5,60 L-1.6,56 L0.6,65 L3.4,56', EDGE, 2); seam(c, 'M-2,18 L1.6,28 L-1.4,38 L2,50', '#ff6a3a', 1.1);
}

/* ==================== GÖVDE ==================== */
/* Beyaz sargı: dirsekten bükülü kol, boyundan geçen bant. */
function sling(c, sera) {
  const k = sera ? 0.84 : 1; c.save(); c.scale(k, 1);
  mass(c, 'M-34,-140 Q-42,-124 -36,-108 L-14,-100 Q0,-98 9,-104 L10,-114 Q-6,-112 -18,-118 L-20,-140 Z', '#f1ece2', [-38, -140, 0, -98], EDGE, 2.1, 0.5, 0.2);
  seam(c, 'M-38.4,-126 L-20,-121 M-38,-117 L-17,-111 M-33,-107 L-12,-108 M-22,-103 L-6,-109 M-10,-100 L2,-108', '#b9ae9f', 1.3); mass(c, 'M-20,-160 L-14,-162 L10,-113 L4,-108 Z', '#f6f2ea', [-18, -160, 6, -110], EDGE, 1.8, 0.4, 0.18); seam(c, 'M-15,-157 L5,-114', '#c9bfb0', 1);
  ink(c, 'M-37,-110 Q-41,-98 -37,-88 L-33,-93 L-31,-106 Z', '#e9e2d6', EDGE, 1.5); disc(c, 11.4, -109, 5, '#e7b795', EDGE, 1.7); c.restore();
}
/* side: −1 sağ kol (bakana göre solda), 1 sol kol • to: elin yeri */
function arm(c, p, sera, side, [hx, hy], bare = p.body) {
  const x = side * (sera ? 20 : 30), y = -150, ex = side * (sera ? 27 : 39), ey = -120, w = sera ? 8.4 : 13;
  const run = (color, wide) => { c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(ex, y + 8, ex, ey); c.lineTo(hx, hy); c.strokeStyle = color; c.lineWidth = wide; c.stroke(); };
  run(EDGE, w + 4.4); run(side < 0 ? pale(bare, 0.08) : dark(bare, 0.16), w); c.beginPath(); c.moveTo(ex, ey + 2); c.lineTo(hx, hy); c.strokeStyle = EDGE; c.lineWidth = w + 5.4; c.stroke(); c.strokeStyle = side < 0 ? p.metal : dark(p.metal, 0.2); c.lineWidth = w + 1.4; c.stroke();
  c.beginPath(); c.moveTo(ex + (hx - ex) * 0.12 - 2, ey + (hy - ey) * 0.12); c.lineTo(ex + (hx - ex) * 0.72 - 2, ey + (hy - ey) * 0.72); c.strokeStyle = LIGHT; c.lineWidth = 2.2; c.stroke(); disc(c, ex, ey, w * 0.5, dark(p.metal, 0.1), EDGE, 1.8); disc(c, ex, ey, w * 0.2, p.trim, null); disc(c, hx, hy, sera ? 5 : 7, p.glove, EDGE, 2);
}
function cloak(c, p, sera) {
  mass(c, sera ? 'M-19,-158 Q-34,-120 -38,-60 Q-41,-22 -46,-6 Q-34,-11 -27,-3 Q-12,-10 0,-4 Q14,-11 26,-3 Q35,-10 46,-7 Q40,-26 37,-62 Q33,-122 19,-158 Z' : 'M-30,-160 Q-46,-118 -47,-60 Q-49,-24 -56,-5 Q-42,-10 -34,-2 Q-18,-9 0,-3 Q18,-10 33,-2 Q43,-9 55,-6 Q48,-26 46,-62 Q45,-120 30,-160 Z', p.cape, [-40, -150, 40, 0], EDGE, 2.4, 0.16, 0.5);
  ink(c, sera ? 'M-15,-150 Q-24,-80 -27,-3 Q-12,-10 0,-4 Q14,-11 26,-3 Q24,-80 15,-150 Z' : 'M-22,-150 Q-32,-80 -34,-2 Q-18,-9 0,-3 Q18,-10 33,-2 Q32,-80 22,-150 Z', p.lining, null); seam(c, sera ? 'M-31,-110 Q-37,-50 -38,-14 M31,-108 Q36,-50 38,-14' : 'M-39,-112 Q-44,-54 -46,-14 M39,-112 Q44,-54 45,-14', dark(p.cape, 0.4), 1.8); seam(c, sera ? 'M-23,-146 Q-35,-100 -39,-44' : 'M-34,-148 Q-46,-104 -47,-46', pale(p.cape, 0.3), 1.6);
}
function lower(c, p, sera) {
  twin(c, (c, s) => {
    const x = sera ? 9.5 : 14.5, cloth = s > 0 ? dark(p.cloth, 0.18) : p.cloth, boot = s > 0 ? dark(p.boot, 0.14) : p.boot;
    mass(c, sera ? `M${x - 7.4},-92 L${x + 7.4},-92 L${x + 6},-46 L${x + 5},-12 L${x - 5},-12 L${x - 6},-46 Z` : `M${x - 11},-92 L${x + 11},-92 L${x + 9.4},-44 L${x + 8},-12 L${x - 8},-12 L${x - 9.4},-44 Z`, cloth, [x - 9, -92, x + 9, -20], EDGE, 2.1);
    mass(c, sera ? `M${x - 6.6},-54 Q${x},-60 ${x + 7},-54 Q${x + 7.6},-34 ${x + 5},-13 L${x + 10},-4 L${x + 9.4},-0.6 L${x - 5},-0.6 L${x - 5},-13 Q${x - 7},-34 ${x - 6.6},-54 Z` : `M${x - 10.6},-48 L${x},-56 L${x + 10.6},-48 L${x + 8.6},-13 L${x + 14},-5 L${x + 13},-0.6 L${x - 8},-0.6 L${x - 8.6},-13 Z`, boot, [x - 9, -52, x + 9, 0], EDGE, 2.1, 0.3, 0.3);
    seam(c, sera ? `M${x - 5.8},-51 Q${x},-57 ${x + 6},-51 M${x - 5.4},-15 Q${x},-12 ${x + 4.8},-15` : `M${x - 9},-46.6 L${x},-53.6 L${x + 9},-46.6 M${x - 8.6},-26 L${x + 8.8},-26 M${x - 8.4},-20 L${x + 8.4},-20`, p.trim, 1.4); seam(c, sera ? `M${x - 3.6},-47 Q${x - 4.6},-32 ${x - 3},-18` : `M${x - 6.6},-43 L${x - 5.4},-30`, LIGHT, 1.5);
  });
}
function chest(c, p, sera) {
  if (sera) {
    mass(c, 'M-12,-100 L-22,-54 Q-12,-60 -7,-50 L-1,-84 L6,-48 Q13,-58 23,-56 L12,-100 Z', dark(p.body, 0.1), [-18, -100, 18, -50], EDGE, 2.1); seam(c, 'M-19.6,-58 Q-12,-63 -7,-54 M6,-52 Q13,-61 20.4,-59.6', p.trim, 1.4);
    mass(c, 'M-21,-156 Q-10,-162 0,-161 Q10,-162 21,-156 Q20,-138 15,-126 Q12,-114 13.6,-98 Q0,-92 -13.6,-98 Q-12,-114 -15,-126 Q-20,-138 -21,-156 Z', p.body, [-20, -158, 18, -98], EDGE, 2.2, 0.2, 0.36);
    mass(c, 'M-17,-152 Q-9,-140 0,-146 Q9,-140 17,-152 Q18,-136 11,-129 Q5,-125 0,-131 Q-5,-125 -11,-129 Q-18,-136 -17,-152 Z', p.metal, [-14, -152, 14, -128], EDGE, 1.8, 0.5, 0.2); seam(c, 'M-14,-146 Q-13,-136 -8,-132 M8,-143 Q12,-141 14,-146', LIGHT, 1.8); seam(c, 'M-10,-124 L-7,-102 M10,-124 L7,-102 M0,-129 L0,-102', p.trim, 1.2);
    mass(c, 'M-14.4,-103 Q0,-96 14.4,-103 L15,-96 Q0,-88 -15,-96 Z', p.leather, [-14, -104, 14, -90], EDGE, 1.8); ink(c, 'M1.4,-101.4 A4.6,4.6 0 1 0 5,-95 A3.8,3.8 0 0 1 1.4,-101.4 Z', p.trim, EDGE, 1.1);
    disc(c, 0, -148.4, 3.8, p.iris, EDGE, 1.4); disc(c, -1, -149.6, 1.2, '#ffffff', null);
  } else {
    mass(c, 'M-19,-98 L-25,-54 L-12,-59 L-7,-80 L7,-80 L12,-58 L25,-55 L19,-98 Z', dark(p.body, 0.16), [-20, -98, 20, -54], EDGE, 2.2); seam(c, 'M-23,-58.6 L-13,-62.6 M13,-61.8 L23,-59.6', p.trim, 1.6); mass(c, 'M-7,-94 L7,-94 L8.4,-52 L0,-43 L-8.4,-52 Z', p.cape, [-6, -94, 6, -46], EDGE, 2); seam(c, 'M-5.4,-54 L0,-48 L5.4,-54', p.trim, 1.5);
    mass(c, 'M-33,-158 Q-16,-166 0,-164 Q16,-166 33,-158 L29,-126 L21,-96 Q0,-88 -21,-96 L-29,-126 Z', p.body, [-30, -160, 28, -98], EDGE, 2.3, 0.16, 0.36);
    mass(c, 'M-28,-155 Q-14,-150 0,-153 Q14,-150 28,-155 L25,-132 Q14,-122 0,-128 Q-14,-122 -25,-132 Z', p.metal, [-24, -156, 24, -124], EDGE, 2.1, 0.34, 0.36); ink(c, 'M0,-153 Q14,-150 28,-155 L25,-132 Q14,-122 0,-128 Z', SHADE, null); seam(c, 'M-24,-150 L-21.6,-134 Q-13,-128 -3,-131', LIGHT, 2); mass(c, 'M-20,-124 Q0,-120 20,-124 L18,-112 Q0,-107 -18,-112 Z', p.metal, [-18, -124, 18, -108], EDGE, 1.8, 0.2, 0.4); seam(c, 'M-28,-156 Q-14,-151 0,-154 Q14,-151 28,-156', p.trim, 1.7);
    mass(c, 'M-21.6,-104 Q0,-97 21.6,-104 L22,-93 Q0,-85 -22,-93 Z', p.leather, [-20, -104, 20, -88], EDGE, 2); ink(c, 'M-6.6,-101 L6.6,-101 L6.6,-88.6 L-6.6,-88.6 Z', p.trim, EDGE, 1.7); ink(c, 'M-2.6,-97.6 L2.6,-97.6 L2.6,-92 L-2.6,-92 Z', p.leather, null);
    ink(c, 'M0,-151 L3,-143.6 L10,-141 L3,-138.4 L0,-131 L-3,-138.4 L-10,-141 L-3,-143.6 Z', p.streak, EDGE, 1.5); ink(c, 'M0,-146.6 L1.6,-142.4 L5,-141 L1.6,-139.6 L0,-135.4 L-1.6,-139.6 L-5,-141 L-1.6,-142.4 Z', '#fff0c0', null);
  }
}
function shoulders(c, p, sera) {
  twin(c, (c, s) => {
    if (sera) { mass(c, 'M13,-160 Q28,-164 32,-146 Q25,-149 20,-142 Q16,-150 11,-153 Z', s > 0 ? dark(p.metal, 0.12) : p.metal, s > 0 ? [12, -162, 32, -144] : [32, -162, 12, -144], EDGE, 2, 0.5, 0.2); seam(c, 'M16,-157.6 Q26,-159 29.4,-149.6', p.trim, 1.4); }
    else { mass(c, 'M20,-163 L38,-168 L49,-151 L44,-133 L26,-139 Z', s > 0 ? dark(p.metal, 0.14) : p.metal, s > 0 ? [20, -166, 46, -136] : [46, -166, 20, -136], EDGE, 2.3, 0.4, 0.3); ink(c, 'M26,-139 L44,-133 L46.6,-142 L24.4,-148.6 Z', dark(p.metal, 0.34), EDGE, 1.4); seam(c, 'M23.6,-160 L36.8,-163.6 L45,-151', LIGHT, 2); seam(c, 'M24.4,-148.6 L46.6,-142', p.trim, 1.6); }
  });
  mass(c, sera ? 'M-19,-160 Q-9,-153 0,-157 Q9,-153 19,-160 Q12,-168 6.6,-168 Q0,-160 -6,-168 Q-12,-168 -19,-160 Z' : 'M-27,-161 Q-12,-152 0,-157 Q12,-152 27,-161 Q19,-172 10.4,-171 Q0,-160 -9.6,-171 Q-19,-172 -27,-161 Z', p.cape, [-18, -170, 18, -154], EDGE, 2, 0.2, 0.36);
}

/* kol: 'sargi' sağ kolu sargılı ortak • 'kilic' kılıcına yaslanan oyuncu • 'serbest' • 'kirik' obsidyen kırığıyla */
export function drawFigure(c, who, { tarz = 'kizil', kol = 'serbest' } = {}) {
  const p = lookOf(who, tarz), sera = who === 'sera', armed = kol === 'kilic' || kol === 'kirik'; c.save(); c.lineJoin = c.lineCap = 'round';
  cloak(c, p, sera); if (sera) { c.save(); c.translate(0, -183); c.scale(1.14, 1.14); mass(c, HAIR.sera.back, dark(p.hair, 0.16), [-18, -20, 18, 66], EDGE, 1.8, 0.1, 0.3); seam(c, 'M-17,20 Q-22,40 -18,58 M17,20 Q22,40 17,58', p.streak, 1.1); c.restore(); }
  lower(c, p, sera); if (kol !== 'sargi') arm(c, p, sera, -1, armed ? [sera ? -29 : -44, -96] : [sera ? -29 : -42, -88]); arm(c, p, sera, 1, [sera ? 15 : 23, -96]);
  chest(c, p, sera); if (kol === 'sargi') sling(c, sera); shoulders(c, p, sera);
  c.save(); c.translate(0.6, sera ? -183 : -182); c.scale(1.14, 1.14); if (!sera) ink(c, HAIR.alaz.back, dark(p.hair, 0.3), EDGE, 1.8); if (!sera) { disc(c, -12.4, 1, 3, p.skin, EDGE, 1.4); } face(c, p, sera); HAIR[who].front(c, p); c.restore();
  if (armed) { c.save(); c.translate(sera ? -30 : -45, sera ? -88 : -84); if (!sera) c.scale(0.8, 0.8); else c.scale(0.8, 0.8); restingBlade(c, who, tarz, kol === 'kirik'); c.restore(); disc(c, sera ? -29.4 : -44.6, sera ? -99 : -95, sera ? 5 : 7, p.glove, EDGE, 2); }
  c.restore();
}
/* Figürün kapladığı alan: [x, y, en, boy] */
export const FIGURE = Object.freeze([-64, -214, 128, 222]);
/* Hazır görüntü. px: bir birimin kaç piksel olduğu */
export function bakeFigure(who, opts, px) { const img = document.createElement('canvas'), [x, y, w, h] = FIGURE; img.width = Math.ceil(w * px); img.height = Math.ceil(h * px); const c = img.getContext('2d'); c.scale(px, px); c.translate(-x, -y); drawFigure(c, who, opts); return img; }
