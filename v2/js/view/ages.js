/* ============================================================================
 * ages.js — On çağın giyimi. Her çağ kendi madenini, ışığını, sorgucunu, omuz süsünü ve göğüs nişanını taşır; aynı mızrakçı Pas ve Kül
 * Çukuru'nda zincirli, Sırça Galerisi'nde kırık camlı, Bininci Kılıç'ta altın işlemeli kara şövalyedir. Rakipler ve bosslar buradan giyinir.
 * Yollar yarım birimle yazılır (kit.js → fine). Hiçbir çağ uyarıların kırmızısını kullanmaz.
 * ==========================================================================*/
import { EDGE, both, dark, disc, form, ink, pale, seam, vein } from './kit.js';

/* metal: zırh • trim: süs • tint: kumaşın çektiği renk • glow, core: ışık • horn: kemik ve sorguç • rim: kenar ışığı */
export const WEAR = Object.freeze([
  { metal: '#94694a', trim: '#cf9550', tint: '#5c4630', glow: '#ff9a4a', core: '#ffe4b8', horn: '#cdb893', rim: '#ffc98a' },
  { metal: '#7fa2b8', trim: '#dcf4f8', tint: '#38566e', glow: '#8fe9f5', core: '#ffffff', horn: '#cdeef4', rim: '#e4fbff' },
  { metal: '#574448', trim: '#e2923e', tint: '#4c2a22', glow: '#ff8a2c', core: '#ffe9a8', horn: '#3c2e30', rim: '#ffa860' },
  { metal: '#a2b8cb', trim: '#eef8ff', tint: '#456180', glow: '#9fdcff', core: '#ffffff', horn: '#e6f1f8', rim: '#ffffff' },
  { metal: '#ae8f50', trim: '#f4d480', tint: '#2e3b60', glow: '#ffd66a', core: '#fff7d4', horn: '#e8dab0', rim: '#fff0b8' },
  { metal: '#74707c', trim: '#b4aeba', tint: '#3d3b46', glow: '#7fe0cc', core: '#e8fff8', horn: '#bdb8c0', rim: '#d6f0ea' },
  { metal: '#86804f', trim: '#dccb70', tint: '#3a4a42', glow: '#ffe07a', core: '#fffbe2', horn: '#dad1a2', rim: '#fff2b0' },
  { metal: '#614a5c', trim: '#ecd2da', tint: '#4a2036', glow: '#ff9cb4', core: '#fff2f4', horn: '#f0e2e4', rim: '#ffd0dc' },
  { metal: '#3f4868', trim: '#8498ce', tint: '#1e233a', glow: '#6fd8ff', core: '#eafbff', horn: '#e0e4f1', rim: '#a8c4ff' },
  { metal: '#33313f', trim: '#e4b954', tint: '#1d1b28', glow: '#ffce6a', core: '#fff7da', horn: '#d2cedb', rim: '#f4d894' }
].map(Object.freeze));
export const wearOf = cag => WEAR[(cag || 1) - 1] || WEAR[0];

const link = (c, x, y, r, turn, color) => { c.save(); c.translate(x, y); c.rotate(turn); c.beginPath(); c.ellipse(0, 0, r, r * 0.62, 0, 0, 6.2832); c.strokeStyle = EDGE; c.lineWidth = 3.2; c.stroke(); c.strokeStyle = color; c.lineWidth = 1.6; c.stroke(); c.restore(); };
/* Zincir: iki nokta arasında sarkan baklalar. */
export function chain(c, x1, y1, x2, y2, sag, n, color) { for (let i = 0; i <= n; i++) { const u = i / n; link(c, x1 + (x2 - x1) * u, y1 + (y2 - y1) * u + Math.sin(u * Math.PI) * sag, 3, i % 2 ? 0.4 : 1.5, color); } }

/* ==================== SORGUÇ ==================== */
/* Miğferin tepesi (0, 0); yukarı doğru büyür. */
export const CREST = [
  (c, p) => { form(c, 'M-7,3 L-9,-9 L-4,-5 L-2,-18 L2,-8 L6,-13 L7,3 Z', p.metal, 'tas'); seam(c, 'M-3,-2 L-1.6,-11 M4,-1 L5,-8', p.trim, 1.2); link(c, 9, 3, 3, 1.2, p.trim); link(c, 11, 8, 2.8, 0.3, p.trim); },
  (c, p) => { form(c, 'M-8,3 L-13,-12 L-5,-3 Z', p.horn, 'celik', EDGE, 1.7); form(c, 'M-4,3 L-3,-24 L4,-6 L5,3 Z', p.horn, 'celik', EDGE, 1.9); form(c, 'M5,3 L13,-15 L10,3 Z', p.glow, 'celik', EDGE, 1.7); seam(c, 'M-2.4,-18 L0,0 M11.4,-11 L8,1', '#ffffff', 1.1); },
  (c, p) => { form(c, 'M-9,3 Q-13,-8 -6,-13 Q-7,-7 -3,-8 Q-5,-18 3,-24 Q1,-15 6,-12 Q10,-10 9,3 Z', p.metal, 'celik'); vein(c, 'M-5,1 Q-7,-5 -3,-6 Q0,-12 1.6,-17 M3,1 Q5,-5 3.6,-9', p.glow, p.core, 1.4); },
  (c, p) => { for (const [x, h, w] of [[-9, -10, 3], [-4, -17, 3.4], [2, -23, 4], [7.4, -14, 3.4], [11.4, -7, 2.8]]) form(c, `M${x - w},3 L${x},${h} L${x + w},3 Z`, p.horn, 'celik', EDGE, 1.7); seam(c, 'M1,-14 L0.6,0', '#ffffff', 1.2); },
  (c, p) => { form(c, 'M-10,4 L-10,-12 L-5.4,-12 L-5.4,-7 L-2.4,-7 L-2.4,-14 L2.8,-14 L2.8,-7 L5.8,-7 L5.8,-12 L10.4,-12 L10.4,4 Z', p.metal, 'tas'); seam(c, 'M-9,0 L9.4,0', p.trim, 2); disc(c, 0.2, -2, 1.8, p.glow, EDGE, 1); },
  (c, p) => { form(c, 'M-8,3 Q-17,-6 -13,-20 Q-9,-10 -1,-7 L1,3 Z', p.metal, 'tas'); form(c, 'M4,3 L5,-6 L8,-3 L10,-9 L11,3 Z', p.metal, 'tas', EDGE, 1.7); vein(c, 'M-10,-10 L-7,-5 L-9,0', p.glow, p.core, 1); for (const [x, y, r] of [[9, -15, 2], [13, -11, 1.4], [6, -20, 1.5]]) ink(c, `M${x - r},${y} L${x},${y - r * 1.3} L${x + r},${y + 0.5} L${x - 0.3},${y + r} Z`, p.metal, EDGE, 1); },
  (c, p) => { c.beginPath(); c.arc(0, -4, 13, Math.PI * 0.94, Math.PI * 2.06); c.strokeStyle = EDGE; c.lineWidth = 6; c.stroke(); c.strokeStyle = p.trim; c.lineWidth = 3; c.stroke(); for (let i = 0; i < 7; i++) { const a = Math.PI * (1 + i / 6), x = Math.cos(a) * 15, y = -4 + Math.sin(a) * 15; disc(c, x, y, i % 2 ? 1.7 : 2.6, p.metal, EDGE, 1.1); } seam(c, 'M0,-4 L0,-13 M0,-4 L6,-7', p.glow, 1.5); },
  (c, p) => { form(c, 'M-14,-19 Q-19,-1 0,3 Q19,-1 14,-19 Q13,-6 0,-4 Q-13,-6 -14,-19 Z', p.horn, 'celik'); seam(c, 'M-14,-13 Q-13,-1 0,0.6', '#ffffff', 1.1); disc(c, 0, -10, 2.6, p.glow, EDGE, 1.2); },
  (c, p) => { form(c, 'M-4,4 Q-6,-8 0,-26 Q6,-8 4,4 Z', p.metal, 'celik'); both(c, k => form(k, 'M6,4 Q13,-2 13,-15 Q8,-7 4,-5 Z', p.metal, 'celik', EDGE, 1.7)); disc(c, 0, -8, 2.2, p.glow, EDGE, 1); disc(c, 0, -31, 1.8, p.glow, null); },
  (c, p) => { for (const [a, h] of [[-0.75, 15], [-0.38, 21], [0, 27], [0.38, 21], [0.75, 15]]) { c.save(); c.rotate(a); form(c, `M-2.4,2 L-2,${-h + 5} L0,${-h} L2,${-h + 5} L2.4,2 Z`, a ? p.horn : p.trim, 'celik', EDGE, 1.5); c.restore(); } form(c, 'M-10,4 Q0,-3 10,4 L9,0 Q0,-7 -9,0 Z', p.trim, 'celik', EDGE, 1.4); }
];

/* ==================== OMUZ SÜSÜ ==================== */
/* Omuzluğun üstü (0, 0); dışarı +x. */
export const SHOULDER = [
  (c, p) => { ink(c, 'M-4,-3 Q2,-7 5,-2 Q2,2 -3,1 Z', dark(p.trim, 0.3), null); for (const [x, y] of [[-6, 3], [2, 4], [9, 5]]) disc(c, x, y, 1.5, p.trim, EDGE, 1); link(c, 13, 9, 3, 1.4, p.trim); link(c, 14, 14, 3, 0.2, p.trim); link(c, 13.4, 19, 2.8, 1.4, p.trim); },
  (c, p) => { form(c, 'M0,-3 L4,-22 L10,-4 Z', p.horn, 'celik', EDGE, 1.7); form(c, 'M8,-1 L20,-13 L15,5 Z', p.glow, 'celik', EDGE, 1.7); seam(c, 'M4.4,-17 L5,-5 M18,-10 L12,2', '#ffffff', 1.1); },
  (c, p) => { for (const x of [-5, 1, 7]) vein(c, `M${x},-4 L${x + 2},6`, p.glow, p.core, 1.6); form(c, 'M9,-6 Q18,-10 17,-19 Q23,-9 15,1 Z', p.metal, 'celik', EDGE, 1.7); },
  (c, p) => { form(c, 'M-10,-4 L-7,-9 L-3,-6 L1,-11 L5,-6 L10,-9 L13,-3 L16,-3 L13,3 L9,0 L6,5 L2,1 L-2,5 L-5,1 L-9,3 Z', pale(p.horn, 0.3), 'bez', EDGE, 1.8); for (const x of [2, 8, 13]) form(c, `M${x - 2},4 L${x},15 L${x + 2.4},4 Z`, p.glow, 'celik', EDGE, 1.3); },
  (c, p) => { form(c, 'M-7,-3 L-7,-11 L-2.6,-11 L-2.6,-7 L1.6,-7 L1.6,-12 L6.4,-12 L6.4,-7 L10,-6 L10,-10 L14.6,-8 L15,0 Z', p.metal, 'tas', EDGE, 1.8); seam(c, 'M-7,-1 L15,2', p.trim, 2.2); },
  (c, p) => { vein(c, 'M-6,-3 L-1,1 L-3,6 L4,3 L9,8 M-1,1 L4,-5', p.glow, p.core, 1.2); for (const [x, y, r] of [[15, -8, 2.6], [19, -2, 1.8], [11, -14, 1.7]]) ink(c, `M${x - r},${y} L${x},${y - r * 1.2} L${x + r},${y + 0.6} L${x},${y + r} Z`, p.metal, EDGE, 1.1); },
  (c, p) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.save(); c.translate(4, -1); c.rotate(a); ink(c, 'M-2,-8 L-1.6,-11.6 L1.6,-11.6 L2,-8 Z', p.trim, EDGE, 1.1); c.restore(); } disc(c, 4, -1, 8, p.trim, EDGE, 1.7); disc(c, 4, -1, 4.4, dark(p.metal, 0.4), EDGE, 1.2); disc(c, 4, -1, 1.7, p.glow, null); },
  (c, p) => { form(c, 'M-2,-6 Q14,-10 17,-26 Q25,-8 11,4 Q3,5 -2,-6 Z', p.horn, 'celik'); seam(c, 'M4,-3 Q17,-6 18.6,-18', '#ffffff', 1.1); },
  (c, p) => { form(c, 'M-4,-3 Q8,-8 25,-19 Q18,-2 8,6 Z', p.metal, 'celik'); vein(c, 'M1,-1 Q10,-5 19,-13', p.glow, p.core, 1); },
  (c, p) => { form(c, 'M-10,-2 Q0,-13 14,-6 Q20,0 19,6 Q8,-3 -10,3 Z', p.metal, 'celik'); seam(c, 'M-9,1 Q5,-7 18.4,4', p.trim, 2); form(c, 'M10,-7 L16,-19 L17,-3 Z', p.trim, 'celik', EDGE, 1.5); }
];

/* ==================== GÖĞÜS NİŞANI ==================== */
/* Göğsün ortası (0, 0). */
export const CHEST = [
  (c, p) => { chain(c, -15, -10, 14, 9, 4, 9, p.trim); disc(c, 0, 2, 4.4, dark(p.metal, 0.3), EDGE, 1.6); disc(c, 0, 2, 1.7, p.glow, null); },
  (c, p) => { form(c, 'M0,-11 L7,0 L1,12 L-6,1 Z', p.horn, 'celik', EDGE, 1.7); vein(c, 'M0,-7 L2,0 L-1,3 L1,8', p.glow, '#ffffff', 1); seam(c, 'M-13,-7 L-7,-2 M12,-8 L8,-1 M-11,8 L-6,4', p.trim, 1.3); },
  (c, p) => { form(c, 'M-9,-6 L9,-6 L7,8 L-7,8 Z', dark(p.metal, 0.4), 'celik', EDGE, 1.7); for (const y of [-2.6, 1, 4.6]) vein(c, `M-6,${y} L6,${y}`, p.glow, p.core, 1.6); },
  (c, p) => { c.save(); for (let i = 0; i < 3; i++) { c.rotate(Math.PI / 3); vein(c, 'M0,-9 L0,9 M-2.6,-6 L0,-3.6 L2.6,-6 M-2.6,6 L0,3.6 L2.6,6', p.glow, p.core, 1); } c.restore(); },
  (c, p) => { disc(c, 0, -5, 5, null, EDGE, 4.4); disc(c, 0, -5, 5, null, p.trim, 2.4); ink(c, 'M-1.6,0 L1.6,0 L1.6,12 L6,12 L6,9 L4.4,9 L4.4,6 L1.6,6 Z M-1.6,0 L-1.6,12 L1.6,12 Z', p.trim, EDGE, 1.1); disc(c, 0, -5, 1.7, p.glow, null); },
  (c, p) => { vein(c, 'M-10,-9 L-3,-3 L-6,3 L2,6 L0,12 M-3,-3 L6,-7 M2,6 L10,3', p.glow, p.core, 1.3); },
  (c, p) => { form(c, 'M-7,-10 L7,-10 L1.4,0 L7,10 L-7,10 L-1.4,0 Z', p.horn, 'celik', EDGE, 1.7); ink(c, 'M-4,-8 L4,-8 L0,-2 Z M-4.6,8.6 L4.6,8.6 L0,3.4 Z', p.glow, null); seam(c, 'M-8,-10.4 L8,-10.4 M-8,10.4 L8,10.4', p.trim, 2.2); },
  (c, p) => { disc(c, 0, 0, 8, dark(p.tint || p.metal, 0.4), EDGE, 1.7); ink(c, 'M3,-7 Q-9,-4 -5,6 Q0,9 5,5 Q-4,2 3,-7 Z', p.glow, null); },
  (c, p) => { disc(c, 0, 0, 8, '#070a16', p.trim, 1.6); for (const [x, y, r] of [[-3, -3, 1], [2, 1, 1.6], [4, -4, 0.7], [-2, 4, 0.8]]) disc(c, x, y, r, p.core, null); vein(c, 'M-6,2 Q0,-3 6,2', p.glow, p.core, 0.8); },
  (c, p) => { form(c, 'M-2.4,-14 L0,-18 L2.4,-14 L2.4,6 L7,7 L7,10 L2,10 L2,16 L-2,16 L-2,10 L-7,10 L-7,7 L-2.4,6 Z', p.trim, 'celik', EDGE, 1.5); both(c, k => seam(k, 'M5,-12 Q14,-9 14,2 M6,-6 Q10,-4 10,4', p.trim, 1.6)); }
];
