/* ============================================================================
 * heroes.js — Alaz, Sera ve onların bedenini taşıyanlar: Ayna ile yüzü örtülü rakip. Ayakta, yüzü baktığı yana dönük çizilirler;
 * kılıcın açısı kuralların açısıdır. Yerel birim: ayaklar y = 17, gövdenin ortası (0, 0), baş (1, −19).
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { EDGE, LIGHT, SHADE, both, dark, disc, ease, hand, ink, legs, limb, oval, pale, part, seam, stamp } from './kit.js';

/* ==================== RENKLER ==================== */
/* cape: pelerin • body: giysi • trim: süs • metal: zırh • leather: deri • cloth: bacak • boot */
const ROBES = {
  kizil: { cape: '#b3182a', lining: '#6f0d1d', body: '#4a3b45', trim: '#f0b04a', metal: '#8d8792', leather: '#5a3526', cloth: '#362c36', boot: '#2a1d22' },
  gece: { cape: '#2b3a80', lining: '#17204f', body: '#252b4e', trim: '#7fd4ff', metal: '#5c6a94', leather: '#1b2040', cloth: '#1d2240', boot: '#141830' },
  dag: { cape: '#8a5f38', lining: '#5b3d24', body: '#6a4a36', trim: '#e9d7b4', metal: '#9a8a78', leather: '#4a2f20', cloth: '#4b3729', boot: '#2f2019' },
  simya: { cape: '#2f7a5a', lining: '#1c4c3a', body: '#cdbb8c', trim: '#a6f0c4', metal: '#b98f4a', leather: '#6b4a2e', cloth: '#3f4a3c', boot: '#3a2d20' },
  kaftan: { cape: '#efe6d2', lining: '#c9a45a', body: '#e6dac0', trim: '#c9963a', metal: '#d8b45e', leather: '#8f3f36', cloth: '#7a6248', boot: '#5a3a2a' },
  sur: { cape: '#2f5fa8', lining: '#1b3a70', body: '#6f7f9c', trim: '#e3ecf8', metal: '#a9b9d0', leather: '#3a4664', cloth: '#3b455c', boot: '#5b6883' }
};
const FLESH = { alaz: { skin: '#e2a67e', hair: '#33211f', streak: '#ff8a3c', iris: '#ffb347', glove: '#4a2b24' }, sera: { skin: '#f4d6c6', hair: '#e2eaf4', streak: '#a4bcd8', iris: '#5cc8e5', glove: '#33456b' } };
/* Kızıl Pelerin ikisinin de ilk giysisidir; altındaki bedeni kendi rengini taşır: Alaz kor ve kömür, Sera ay gümüşü ve lacivert. */
const OWN = { sera: { kizil: { body: '#33436e', trim: '#d9e4ec', metal: '#b9c9dc', leather: '#26325a', cloth: '#2b3658', boot: '#1f2744' } } };
const METAL = [null, '#dcb669', '#8fcdf0']; // zırhın Demirci'deki üç hâli; ilki giysinin kendi metalidir
/* Ayna sen değildir: aynı beden, soğuk mor. Örtülü rakip külrengidir. */
const MIRROR = { cape: '#3b2a68', lining: '#1f1440', body: '#5c4f8c', trim: '#cdb0ff', metal: '#9a88d8', leather: '#2f2456', cloth: '#352a5c', boot: '#1f1830', skin: '#b9a6e6', hair: '#2a1f4c', streak: '#cdb0ff', iris: '#ffffff', glove: '#2f2456', cold: true };
const CROWNED = '#f2c14e'; // 1000'in taçlı gölgesi
const VEILED = { cape: '#231d29', lining: '#110d16', body: '#33303a', trim: '#e0b04c', metal: '#6f6a78', leather: '#1f1b24', cloth: '#1f1b24', boot: '#141217', glove: '#1a171e', veil: true };
const looks = new Map();
/* kim: 'alaz' | 'sera' • tarz: kostüm • zirh: 0–2 • bakis: '' kendisi, 'ayna', 'ortulu', 'tacli'. Aynı istek aynı nesneyi döndürür: hazır parça buna bağlıdır. */
export function lookOf(kim, tarz, zirh = 0, bakis = '') {
  const who = FLESH[kim] ? kim : 'alaz', robe = ROBES[tarz] ? tarz : 'kizil', key = who + robe + zirh + bakis; let pal = looks.get(key);
  if (!pal) { const base = { ...ROBES[robe], ...OWN[who]?.[robe], ...FLESH[who] }; if (METAL[zirh] && !bakis) base.metal = METAL[zirh]; looks.set(key, pal = Object.freeze({ ...base, ...(bakis === 'ayna' ? MIRROR : bakis ? VEILED : {}), tac: bakis === 'tacli', who, robe })); }
  return pal;
}

/* ==================== GÖVDE ==================== */
const slim = p => p.who === 'sera';
const TORSO = {
  alaz: ['M-11.2,-8.6 Q-6,-12.6 0,-12.4 Q6,-12.6 11.2,-8.6 L9.8,1 L8.8,8 Q0,10.8 -8.8,8 L-9.8,1 Z', 'M3.4,-12 Q8,-11.4 11.2,-8.6 L9.8,1 L8.8,8 Q6,9.4 2.6,9.8 Q5.4,-1 3.4,-12 Z'],
  sera: ['M-8.4,-9 Q-4,-12 0,-11.8 Q4,-12 8.4,-9 L6.9,-1.4 L5.6,2.4 L7.4,8 Q0,10.4 -7.4,8 L-5.6,2.4 L-6.9,-1.4 Z', 'M2.6,-11.6 Q6,-11 8.4,-9 L6.9,-1.4 L5.6,2.4 L7.4,8 Q5,9.2 2.2,9.6 Q3.4,-1 2.6,-11.6 Z']
};
/* Etek parçaları bacakların üstüne iner. */
const SKIRT = { alaz: 'M-8.8,5.6 L-10.8,14.4 L-4.6,13.2 L-2.6,9 L2.6,9 L4.6,13.4 L10.8,14.2 L8.8,5.6 Z', sera: 'M-6.4,4 L-11.6,14.4 Q-7.4,13.6 -4.2,15.6 L-0.6,8.8 L3.4,15.4 Q7.4,13.6 11.4,14 L6.4,4 Z' };
function trunk(c, p) { const [d, half] = TORSO[p.who]; ink(c, SKIRT[p.who], dark(p.body, 0.22)); ink(c, d, p.body); ink(c, half, SHADE, null); }
function belt(c, p, buckle = p.trim) { const w = slim(p) ? 6.2 : 9.2; ink(c, `M${-w},2.6 Q0,6 ${w},2.6 L${w},5.8 Q0,9.4 ${-w},5.8 Z`, p.leather, EDGE, 1.3); if (buckle) ink(c, 'M-2.4,4.2 L2.4,4.2 L2.4,8.4 L-2.4,8.4 Z', buckle, EDGE, 1.1); }
/* Omuzluk: Alaz'ınki iri ve köşeli, Sera'nınki ince bir yaprak. */
function pad(c, p) {
  if (slim(p)) { ink(c, 'M5.6,-10.6 Q12.4,-12.4 13.4,-5.4 Q10,-6 8,-3.4 Q6.4,-6.4 5.6,-10.6 Z', p.metal, EDGE, 1.5); seam(c, 'M7.4,-9.4 Q11,-9.8 12.2,-6.6', LIGHT, 1.2); return; }
  ink(c, 'M6,-11.4 L13.4,-13 L17.2,-6.4 L15,-0.4 L8.4,-2.6 Z', p.metal); ink(c, 'M8.4,-2.6 L15,-0.4 L15.8,-2.8 L7.6,-5.4 Z', dark(p.metal, 0.3), null); seam(c, 'M7.6,-9.8 L13,-11 L15.6,-6.4', LIGHT, 1.3); seam(c, 'M7.6,-5.6 L16.4,-3.4', p.trim, 1.2);
}
/* Sera'nın hilali; ucu yukarı bakar. */
function moon(c, x, y, k, color) { c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-0.25); ink(c, 'M0.6,-4.6 A4.4,4.4 0 1 0 4.4,1.4 A3.5,3.5 0 0 1 0.6,-4.6 Z', color, EDGE, 1); disc(c, 2, -1.2, 1, '#ffffff', EDGE, 0.7); c.restore(); }
/* Göğüsteki işaret: Alaz'da kor yıldız, Sera'da ay kıvrımı. */
function crest(c, p, y = -4) {
  if (slim(p)) { moon(c, 0.4, y, 0.95, p.iris); return; }
  ink(c, `M0.4,${y - 5} L1.8,${y - 1.4} L5.4,${y} L1.8,${y + 1.4} L0.4,${y + 5} L-1,${y + 1.4} L-4.6,${y} L-1,${y - 1.4} Z`, p.streak, EDGE, 1.1); disc(c, 0.4, y, 1, '#fff0c0', null);
}
/* Kostümün gövdede bıraktığı iz. rear: sırttan */
const CHEST = {
  kizil(c, p, rear) {
    if (slim(p)) { seam(c, 'M-5.6,-10.8 L-1.4,-6 L-2.8,3', p.trim, 1.3); seam(c, 'M5.6,-10.8 L2.4,-6 L3.4,3', p.trim, 1.3); seam(c, 'M-10.4,13.2 Q-7,12.4 -4.4,14.2 M10.2,12.9 Q7,12.4 4,14', p.trim, 1.1); }
    else { ink(c, 'M-8.4,-9.4 L8.4,-9.4 L6.4,0.6 L0.4,3.4 L-6,0.6 Z', p.metal, EDGE, 1.4); ink(c, 'M2,-9.4 L8.4,-9.4 L6.4,0.6 L2,2.6 Z', SHADE, null); seam(c, 'M-6.6,-8 L-4.8,-0.4 L0,1.8', LIGHT, 1.2); seam(c, 'M-5.4,9 L-6.2,12.6 M5.4,9 L6.2,12.6', p.trim, 1.2); }
    belt(c, p); if (!rear) crest(c, p);
  },
  gece(c, p, rear) { seam(c, 'M-7,-8 L6,1.6 M7,-8.6 L-6,1.4', p.leather, 3); seam(c, 'M-7,-8 L6,1.6 M7,-8.6 L-6,1.4', p.trim, 1); belt(c, { ...p, leather: p.cape }, null); ink(c, 'M-3,4 L-7.4,13.6 L-3.8,12.6 L-1.4,15.4 L0.4,5 Z', p.cape, EDGE, 1.3); if (!rear) for (const y of [-1.4, -4.6]) ink(c, `M4,${y} l3,-1.2 l0.6,1.6 l-3,1.2 Z`, '#dfe9f5', EDGE, 0.8); },
  dag(c, p, rear) {
    belt(c, p, '#dfd2b4'); ink(c, 'M-12,-9.6 Q-6,-14 0,-13 Q7,-14 12.4,-9.4 L10.4,-5.4 L7.4,-6.6 L5.4,-2.6 L2.4,-5.2 L-0.4,-1.2 L-3,-5 L-6,-2.4 L-7.8,-6.4 L-11,-5 Z', p.cape); seam(c, 'M-8,-10.4 L-7,-7.8 M-3,-11.4 L-2.6,-8 M2.6,-11.4 L2.8,-8 M7.6,-10.6 L7.2,-8', p.lining, 1.2);
    if (!rear) { ink(c, 'M-4.6,-2.6 L-3.4,1 L-2.4,-2.2 Z M0.4,-1 L1.4,2.6 L2.6,-1 Z M5,-2.4 L5.8,1 L7,-2.6 Z', '#f4ead2', EDGE, 0.8); }
  },
  simya(c, p, rear) {
    ink(c, slim(p) ? 'M-5,-7.6 L5.2,-7.6 L5,2 L8.6,12.8 L-8.4,12.8 L-5,2 Z' : 'M-6.6,-7.8 L6.8,-7.8 L7.4,2 L8.6,13 L-8.4,13 L-7.4,2 Z', p.leather, EDGE, 1.4); seam(c, 'M-4.6,-7.6 L-7,-11 M4.8,-7.6 L7,-11', p.leather, 2);
    if (rear) { seam(c, 'M-5,2.6 L5,2.6', p.trim, 1.6); return; }
    ink(c, 'M-4.6,5.6 L4.6,5.6 L4.2,10.4 L-4.2,10.4 Z', dark(p.leather, 0.24), EDGE, 1); for (const [x, col] of [[-5.4, '#ff9d3c'], [0, '#7cc4ff'], [5.4, '#a6f0c4']]) { ink(c, `M${x - 1.8},0.4 L${x - 1.8},3.2 Q${x},5.6 ${x + 1.8},3.2 L${x + 1.8},0.4 Z`, col, EDGE, 1); seam(c, `M${x - 1},-0.4 L${x + 1},-0.4`, '#e9d7b4', 1.5); }
  },
  kaftan(c, p, rear) { if (!rear) { ink(c, 'M-2.2,-11.6 L2.6,-11.6 L3.4,14.4 L-3,14.4 Z', p.trim, EDGE, 1.1); for (const y of [-8.4, -5, -1.6]) seam(c, `M-5,${y} L5.4,${y}`, p.leather, 1.2); seam(c, 'M0.2,9.4 L0.2,13.4', p.leather, 1.1); } ink(c, slim(p) ? 'M-6.2,1.8 Q0,5 6.2,1.8 L6.6,6.6 Q0,10 -6.6,6.6 Z' : 'M-9.4,1.4 Q0,5 9.4,1.4 L9.2,6.8 Q0,10.4 -9.2,6.8 Z', p.leather, EDGE, 1.3); seam(c, 'M-6,4 Q0,7 6,4', p.trim, 1.1); },
  sur(c, p, rear) {
    ink(c, slim(p) ? 'M-7,-10 L7,-10 L5.8,-0.6 L0,2.4 L-5.8,-0.6 Z' : 'M-9.6,-10 L9.6,-10 L8.2,0 L0,3.6 L-8.2,0 Z', p.metal); ink(c, 'M0,-10 L7,-10 L5.8,-0.6 L0,2.4 Z', SHADE, null); seam(c, 'M-5.2,-8 Q0,-4.4 5.4,-8', LIGHT, 1.4);
    for (const s of [-1, 1]) { ink(c, `M${s * 2.4},6.6 L${s * 9.6},5 L${s * 10.6},13.4 L${s * 4},13 Z`, p.metal, EDGE, 1.3); seam(c, `M${s * 3.4},9.6 L${s * 9.6},8.6`, dark(p.metal, 0.4), 1.1); }
    belt(c, p); if (!rear) ink(c, 'M-2.8,-8 L3.2,-8 L3.2,-3.4 L0.2,-0.2 L-2.8,-3.4 Z', p.cape, p.trim, 1.1);
  }
};
const PADS = { kizil: true, dag: false, gece: false, simya: false, kaftan: false, sur: true };
function sleeves(c, p) { both(c, k => ink(k, slim(p) ? 'M6,-9.8 Q10.6,-10 10.6,-4.6 Q9,-2.6 7,-3.4 Z' : 'M8,-10 Q14,-10.4 13.8,-3.8 Q11.6,-1.4 9,-2.6 Z', p.robe === 'kaftan' ? p.cape : p.body, EDGE, 1.4)); }
const FRAME = [-22, -18, 44, 38];
const trunkOf = rear => part(FRAME, (c, p) => { trunk(c, p); if (!PADS[p.robe]) sleeves(c, p); CHEST[p.robe](c, p, rear); if (PADS[p.robe]) both(c, pad, p); });
const FRONT = trunkOf(false), REAR = trunkOf(true);

/* ==================== BAŞ ==================== */
/* Alaz: köşeli çene, kirli sakal, geriye savrulan koyu saç ve ucunda kor. Sera: ince yüz, ay gümüşü uzun saç, hilal toka. */
const FACE = {
  alaz(c, p) {
    disc(c, -6.4, -17, 2, p.skin, EDGE, 1.3); ink(c, 'M-6.6,-21 Q-7.4,-14 -2.8,-11 L1.6,-9 L5.8,-10.8 Q9.6,-14 9,-21 Q8,-27 1,-27 Q-6,-27 -6.6,-21 Z', p.skin);
    ink(c, 'M-6.6,-16.4 Q-4,-13.4 -0.4,-14 Q2.6,-14.8 5.6,-14 Q8,-13.8 8.9,-16.4 Q8.4,-12.6 5.8,-10.8 L1.6,-9 L-2.8,-11 Q-6,-13 -6.6,-16.4 Z', 'rgba(58,28,20,0.42)', null);
    for (const x of [-1.2, 5.6]) { oval(c, x, -17.7, 1.75, 1.9, '#fff6ea'); oval(c, x + 0.35, -17.6, 1.25, 1.7, '#2a1512'); oval(c, x + 0.45, -17.1, 0.75, 0.85, p.iris); }
    seam(c, 'M-3.8,-20.6 L0.8,-19.6 M3.9,-19.6 L8.2,-20.8', p.hair, 1.9); seam(c, 'M3,-16.6 L3.7,-14.9 L2.5,-14.6', dark(p.skin, 0.4), 1); seam(c, 'M0.6,-12.2 L4.9,-12.5', '#6e3428', 1.2); seam(c, 'M6.6,-23 L7.4,-14.8', '#f7d5bf', 1);
  },
  sera(c, p) {
    ink(c, 'M-5.9,-21 Q-6.6,-14.8 -2,-11.2 Q1.4,-8.8 4.6,-11 Q8.8,-14.6 8.4,-21 Q7.6,-27 1,-27 Q-5.2,-27 -5.9,-21 Z', p.skin); ink(c, 'M4.4,-11 Q8.8,-14.6 8.4,-21 L7,-24 Q7.4,-15 3,-10.2 Z', 'rgba(150,80,110,0.2)', null);
    oval(c, -2.6, -14.4, 1.7, 0.9, 'rgba(236,120,130,0.35)'); oval(c, 6.4, -14.4, 1.5, 0.9, 'rgba(236,120,130,0.35)');
    for (const x of [-0.9, 5.4]) { oval(c, x, -17.4, 1.9, 2.4, '#ffffff'); oval(c, x + 0.3, -17.2, 1.45, 2.2, '#1b2a4c'); oval(c, x + 0.35, -16.5, 0.95, 1.2, p.iris); disc(c, x - 0.15, -18.2, 0.5, '#ffffff', null); }
    seam(c, 'M-3.4,-18.8 Q-1.4,-20.9 1,-19.4 M3.6,-19.4 Q5.6,-20.9 7.8,-18.9', '#22304f', 1.5); seam(c, 'M-2.8,-22 Q-0.8,-22.9 0.8,-22.2 M4.2,-22.2 Q5.8,-22.9 7.4,-22.1', dark(p.streak, 0.3), 1); seam(c, 'M1.6,-12.4 Q2.9,-11.7 4.2,-12.5', '#b8485e', 1.3);
  }
};
const HAIR = {
  alaz(c, p) {
    ink(c, 'M-7,-14 Q-11.4,-15.6 -16,-13.6 Q-13.6,-18 -11.2,-19.4 Q-15,-20.6 -18,-24.6 Q-13.6,-25.6 -11.4,-26 Q-14,-29 -14.4,-33.4 Q-9.4,-32.8 -6.6,-31.4 Q-5.8,-35.4 -2,-38 Q-0.6,-34.8 1.4,-32.8 Q5.6,-35.6 11,-35.2 Q8.6,-32 9,-29.6 Q12.4,-26 10,-18.4 Q9.6,-22.6 7.2,-24.6 Q5.8,-21.8 3.4,-20.6 Q3.2,-23 1.8,-24.8 Q-1.6,-22 -5,-22.4 Q-6.4,-19.6 -5.2,-15.6 Z', p.hair);
    ink(c, 'M-18,-24.6 Q-13.6,-25.6 -11.4,-26 L-10.6,-23.4 Q-14.4,-22.6 -18,-24.6 Z M-14.4,-33.4 Q-9.4,-32.8 -6.6,-31.4 L-8.6,-28.6 Q-12.4,-30 -14.4,-33.4 Z M-2,-38 Q-0.6,-34.8 1.4,-32.8 L-2.4,-31.2 Q-3.6,-34.6 -2,-38 Z M11,-35.2 Q8.6,-32 9,-29.6 L5.6,-30.4 Q7.2,-33.8 11,-35.2 Z', p.streak, null); seam(c, 'M-9.6,-21.6 Q-5,-28.6 1.4,-29.2 M3.4,-29.6 Q6.6,-29 8.4,-25.4', 'rgba(255,214,170,0.22)', 1.5);
  },
  sera(c, p) {
    ink(c, 'M-6.8,-11 Q-11,-18.6 -8.8,-26 Q-5.4,-32.6 1.8,-32.4 Q9.8,-31.8 10.8,-23 Q11.2,-16.6 9,-10.4 Q9.6,-17.6 7.8,-22 Q4.4,-23.4 2.8,-27 Q0.6,-22.4 -4.6,-21.2 Q-6.2,-17 -5.4,-11 Q-5.6,-7.6 -8.8,-4.6 Q-8.2,-8.4 -6.8,-11 Z', p.hair);
    seam(c, 'M2.8,-27 Q3,-30 1.6,-32 M-7.4,-23 Q-5,-28 0,-29.6 M8.8,-19 Q9,-26 5,-29.6 M-7.6,-17 Q-7.8,-12 -7.4,-9', p.streak, 1.2); seam(c, 'M-6.6,-26.4 Q-3.4,-30.4 0.6,-30.8', '#ffffff', 1.3);
    moon(c, -7, -24.4, 1, p.iris);
  }
};
const NAPE = {
  alaz(c, p) { ink(c, 'M-8.2,-11.4 Q-13,-12.6 -15,-16.6 Q-11.6,-17.6 -10.4,-19 Q-15,-21 -16.6,-25.4 Q-12.6,-25.4 -10.8,-26.4 Q-13.4,-29.6 -13,-33.6 Q-8.6,-32.6 -6.2,-31.4 Q-4.6,-36 -0.6,-38 Q0.4,-34.6 2.4,-32.6 Q6.6,-35.4 11.6,-34.6 Q9.2,-31.4 9.8,-28.8 Q13.6,-27.8 16,-24 Q12.6,-22.8 11.2,-20.4 Q12.4,-17.4 15,-15.4 Q11.4,-12.4 8,-11.8 Q6,-8.4 2.6,-7.6 Q2.6,-9.6 0.6,-10.6 Q-2.4,-7.4 -5,-7.8 Q-5.4,-10 -8.2,-11.4 Z', p.hair); ink(c, 'M-16.6,-25.4 Q-12.6,-25.4 -10.8,-26.4 L-9.8,-23 Q-14,-22.6 -16.6,-25.4 Z M-13,-33.6 Q-8.6,-32.6 -6.2,-31.4 L-8,-28 Q-12,-29.6 -13,-33.6 Z M-0.6,-38 Q0.4,-34.6 2.4,-32.6 L-1.4,-31 Q-2.4,-35 -0.6,-38 Z M11.6,-34.6 Q9.2,-31.4 9.8,-28.8 L6,-30 Q7.6,-33.6 11.6,-34.6 Z M16,-24 Q12.6,-22.8 11.2,-20.4 L9.4,-23.6 Q12.4,-25.4 16,-24 Z', p.streak, null); seam(c, 'M-6,-24 Q-6.4,-17 -4.4,-11.4 M0.4,-28 Q-0.6,-19 0.8,-12.4 M6.4,-25 Q7,-18 5.4,-12', 'rgba(255,214,170,0.16)', 1.4); },
  sera(c, p) { ink(c, 'M-9,-12 Q-11.4,-20 -8.8,-26 Q-5.4,-32.6 1,-32.4 Q8.4,-32.4 10.4,-25 Q12,-18 9.4,-11 Q11,-2 8,7 Q5,3.4 3.4,9.4 Q0.8,5 -2,9.6 Q-4,4 -7.6,7.4 Q-10.6,-2 -9,-12 Z', p.hair); seam(c, 'M-5.4,-26 Q-8,-14 -5.4,4 M0.6,-31 Q-1.4,-14 0.6,5 M6,-27.4 Q8.6,-14 5.6,4', p.streak, 1.3); moon(c, 0.6, -24, 1.1, p.iris); seam(c, 'M-7.4,-23 Q0,-19.4 8.6,-23.4', p.iris, 1.1); }
};
/* Kostümün başlığı. Saçın üstüne giyilir; rear: arkadan */
const HOOD = 'M-9.2,-8.4 Q-13.4,-18 -10,-26.4 Q-5,-34.4 3.4,-33.6 Q11.8,-32.4 12.2,-22 Q12.4,-15 9.4,-9.6 Q10.6,-18 8,-22.6 Q3.6,-26.6 -2,-24.8 Q-6.8,-22 -6.2,-14 Q-6,-10.4 -4.4,-8 Q-7,-6.4 -9.2,-8.4 Z', COWL = 'M-10,-9 Q-13.4,-20 -9.4,-28 Q-4.4,-34.6 1.4,-34 Q8.6,-34 11.4,-26 Q13.6,-17 10,-9 Q0.4,-3.6 -10,-9 Z';
const CROWN = {
  kizil(c, p, rear) { if (!rear) { if (!slim(p)) { ink(c, 'M-7.6,-23.2 Q1,-26 9.6,-22.6 L9.5,-20.7 Q1,-23.8 -7.4,-21 Z', '#8f1424', EDGE, 1.1); } return; } if (!slim(p)) { ink(c, 'M-9.8,-22.4 Q0,-18.8 9.8,-22.4 L9.7,-20 Q0,-16.4 -9.6,-20 Z', '#8f1424', EDGE, 1.1); ink(c, 'M-1,-18.6 L-6,-11 L-2.4,-12.2 L0,-8.6 L1.6,-17.8 Z', '#b3182a', EDGE, 1.1); } },
  gece(c, p, rear) { if (rear) { ink(c, COWL, p.cape); seam(c, 'M0.8,-33 Q2.4,-20 0.8,-7', p.lining, 1.5); seam(c, 'M-9.6,-10.4 Q0,-5.6 9.8,-10.4', p.trim, 1.3); return; } ink(c, 'M-6,-14.8 Q1.4,-17.2 8.8,-14.8 Q8.4,-10.6 4.6,-9.2 Q1.4,-8 -2,-9.8 Q-5.8,-11.4 -6,-14.8 Z', p.lining, EDGE, 1.3); ink(c, HOOD, p.cape); seam(c, 'M9.6,-11.6 Q10.2,-18.4 7.8,-22.4 Q3.4,-26 -2,-24.4 Q-6.4,-21.6 -5.9,-14', p.trim, 1.2); },
  dag(c, p, rear) {
    const ears = () => { disc(c, -6.8, -32, 3.4, p.cape); disc(c, -6.8, -32, 1.4, p.lining, null); disc(c, 8.2, -32, 3.4, p.cape); disc(c, 8.2, -32, 1.4, p.lining, null); }; ears();
    if (rear) { ink(c, 'M-10.4,-8 L-12,-14 Q-13,-24 -8.6,-29.6 Q0,-35.4 9.4,-29.6 Q14,-24 12.4,-14 L10.8,-8 L7.4,-9.6 L4.6,-5.6 L1,-8.4 L-2.6,-5.2 L-6,-9 Z', p.cape); seam(c, 'M-5,-26 L-4.4,-21 M1,-29 L1,-23 M7,-26 L6.4,-21 M-4,-16 L-3,-11 M4,-17 L4,-12', p.lining, 1.4); return; }
    ink(c, 'M-10,-8.6 L-12.4,-14 Q-13.4,-24 -8.6,-29.6 Q0,-36 9.6,-29.6 Q13.8,-25 12.4,-15 L10.2,-10 L9.8,-16.6 L8.4,-21 L5.6,-19.6 L4.4,-22.4 L1.6,-20.4 L0,-22.8 L-2.6,-20.4 L-4.6,-22 Q-6.8,-17 -5.8,-12 Z', p.cape); oval(c, 1.6, -27, 4.6, 2.9, p.trim, EDGE, 1.2); oval(c, 4.2, -28.2, 1.7, 1.2, '#1c1310'); disc(c, -3, -30, 1, '#1c1310', null); disc(c, 6.6, -30.6, 1, '#1c1310', null);
    ink(c, 'M-2.6,-23.6 L-1.6,-20.4 L-0.4,-24 Z M4.4,-24 L5.4,-20.6 L6.6,-23.8 Z', '#fff8e4', EDGE, 0.8);
  },
  simya(c, p, rear) { const y = rear ? -22 : -24.6; ink(c, `M-9.8,${y} Q1,${y - 3.4} 10.6,${y + 0.6} L10.4,${y + 3.2} Q1,${y - 0.6} -9.6,${y + 3} Z`, p.leather, EDGE, 1.2); if (rear) { ink(c, 'M-1.6,-24.4 L2.8,-24.4 L2.8,-20 L-1.6,-20 Z', p.metal, EDGE, 1.1); return; } for (const x of [-1.6, 6]) { disc(c, x, -25, 3.5, p.metal); disc(c, x, -25, 2.1, '#7cf0c4', EDGE, 0.9); seam(c, `M${x - 1.2},-25.4 L${x + 0.2},-26.6`, '#ffffff', 1); } },
  kaftan(c, p, rear) {
    ink(c, 'M-6.8,-27 L-4.4,-42 Q1,-45.4 6.4,-42 L8.8,-27 Z', p.leather); ink(c, 'M2.4,-44 Q5,-43.4 6.4,-42 L8.8,-27 L3.4,-27 Z', SHADE, null);
    ink(c, 'M-10,-22.6 Q-12,-27.4 -7.6,-29.6 Q1,-33 9.4,-29.4 Q13.4,-27 11,-22 Q1,-26.6 -10,-22.6 Z', p.cape); seam(c, 'M-9.6,-25.6 Q0,-29.4 11.4,-25 M-7.6,-28.4 Q-2,-29 2,-26.8 M4,-30.6 Q8,-29.6 10,-26.8', p.lining, 1.1);
    if (!rear) { ink(c, 'M2,-28 Q-1,-38 4.4,-43.6 Q8.4,-38 4.4,-28 Z', '#ffffff', EDGE, 1.1); seam(c, 'M3.6,-40 L3.4,-29', p.trim, 0.9); disc(c, 3.2, -27, 2.3, '#4fd0b8', EDGE, 1.2); }
  },
  sur(c, p, rear) {
    ink(c, 'M-1,-32 Q-15,-44 -17,-24 Q-13.4,-30 -4,-27.6 Z', p.cape); seam(c, 'M-14.4,-30 Q-10,-35 -3,-30.6', p.trim, 1.1);
    if (rear) { ink(c, 'M-10.2,-9 Q-12.4,-33 0.6,-34 Q13,-33 11,-9 Q0.6,-4.4 -10.2,-9 Z', p.metal); seam(c, 'M0.6,-33.6 L0.6,-7.4', p.trim, 1.8); seam(c, 'M-10.4,-14 Q0,-10 11,-14', dark(p.metal, 0.4), 1.2); return; }
    ink(c, 'M-9.6,-8.6 Q-12.4,-33 1,-34 Q13.4,-33 11,-9 L8.4,-10.6 Q10.4,-17 8.8,-21.6 L4.4,-21.6 L3.6,-15.4 L2,-15.4 L1.4,-21.6 L-4.8,-21.6 Q-6.4,-16 -4.4,-9.4 Q-7,-7 -9.6,-8.6 Z', p.metal); ink(c, 'M4,-33.6 Q13.4,-31 11,-9 L8.4,-10.6 Q10.4,-17 8.8,-21.6 L6,-21.6 Q8,-28 4,-33.6 Z', SHADE, null);
    seam(c, 'M-8.6,-22 Q1,-24.8 10,-22', p.trim, 1.6); seam(c, 'M-6.4,-30 Q-3,-32 0,-31.8', LIGHT, 1.5);
  }
};
const tiara = c => { ink(c, 'M-10.6,-26 L-13.6,-37.6 L-6.6,-33 L-4,-42.6 L1,-35.6 L6.4,-42.6 L8.4,-33 L15,-37 L11.8,-25.4 Q1,-30.4 -10.6,-26 Z', CROWNED); seam(c, 'M-9.4,-28 Q1,-32.4 11,-27.6', LIGHT, 1.2); disc(c, 1, -32, 1.6, '#7a3fd0', EDGE, 1); };
/* Yüzü örtülü: başlığın altı karanlıktır, yalnızca iki göz yanar. */
function veiled(c, p, rear) {
  if (rear) { ink(c, COWL, p.cape); seam(c, 'M0.8,-33 Q2.4,-20 0.8,-7', p.lining, 1.6); seam(c, 'M-9.6,-10.4 Q0,-5.6 9.8,-10.4', p.trim, 1.2); return; }
  ink(c, 'M-6.6,-21 Q-6.4,-12 1.4,-8.8 Q9.4,-12 9,-21 Q7,-27 1,-27 Q-5,-27 -6.6,-21 Z', '#0b080f'); ink(c, 'M-6.2,-15 Q1.4,-18 9,-15 L6.4,-8.4 L1.6,-3.6 L-2.6,-8 Z', p.lining, EDGE, 1.2); seam(c, 'M-4.4,-12.6 Q1.4,-15 7,-12.6', p.trim, 0.9);
  ink(c, 'M-3.6,-19.4 L1,-17.9 L-2.8,-16.8 Z M8.2,-19.4 L4,-17.9 L7.6,-16.8 Z', p.who === 'sera' ? '#9fe6ff' : '#ffb347', null); ink(c, HOOD, p.cape); seam(c, 'M9.6,-11.6 Q10.2,-18.4 7.8,-22.4 Q3.4,-26 -2,-24.4 Q-6.4,-21.6 -5.9,-14', p.trim, 1.3);
}
const COVERED = new Set(['gece', 'dag', 'sur', 'kaftan']); // saçı içine alan başlıklar
const TOP = [-20, -48, 40, 46];
const FACED = part(TOP, (c, p) => { if (p.veil) { veiled(c, p, false); if (p.tac) tiara(c); return; } FACE[p.who](c, p); if (!COVERED.has(p.robe) || slim(p) && p.robe === 'kaftan') HAIR[p.who](c, p); else if (slim(p)) seam(c, 'M-6,-15 Q-8,-9 -9,-4', p.hair, 3.4); CROWN[p.robe](c, p, false); });
const NAPED = part([-20, -48, 40, 60], (c, p) => { if (p.veil) { veiled(c, p, true); if (p.tac) tiara(c); return; } if (!COVERED.has(p.robe) || p.robe === 'kaftan' || slim(p) && p.robe !== 'gece') NAPE[p.who](c, p); CROWN[p.robe](c, p, true); });

/* ==================== PELERİN VE SAÇ ==================== */
const fillTo = (g, color, flash, w = 1.7) => { g.fillStyle = flash ? '#ffffff' : color; g.fill(); g.strokeStyle = EDGE; g.lineWidth = w; g.stroke(); };
/* k: hız (0–1) • s: salınım • whirl: dönüşte açılma. Yüz sağdadır, kumaş sola savrulur. rear: pelerin gövdenin üstündedir */
const BACK = {
  kizil(g, p, k, s, whirl, rear, flash) {
    const x = -15 - k * 13, y = 15.4 - k * 5; g.beginPath(); g.moveTo(rear ? 9.6 : 6, -10.6); g.lineTo(-9.4, -10.6); g.quadraticCurveTo(-13 - k * 5, 0, x + s, y); g.lineTo(x + 5.4 + s, y - 2.6); g.lineTo(x + 9 + s * 0.8, y + 1.8); g.lineTo(x + 13.6 + s * 0.6, y - 1.6); g.lineTo((rear ? 3 : -1) + s * 0.4, 16.4); g.lineTo(rear ? 7 : 3, 12.8); g.lineTo(rear ? 12.4 : 8, 14.8); g.quadraticCurveTo(12, 2, rear ? 9.6 : 6, -10.6); g.closePath(); fillTo(g, rear ? p.cape : p.lining, flash);
    if (flash) return; g.beginPath(); g.moveTo(-5, -8); g.quadraticCurveTo(-9 - k * 3, 2, x + 7 + s, y - 3); g.moveTo(1, -8); g.quadraticCurveTo(-2 - k * 2, 3, x + 13 + s * 0.7, y - 3); if (rear) { g.moveTo(6, -8); g.quadraticCurveTo(6, 3, 6.4, 11); } g.strokeStyle = rear ? p.lining : p.cape; g.lineWidth = 1.8; g.stroke();
  },
  gece(g, p, k, s, whirl, rear, flash) { for (const [y, l, c] of [[-9, 1, p.lining], [-7, 0.8, p.cape]]) { const x = (-19 - k * 16) * l, up = y + 13 - k * 11; g.beginPath(); g.moveTo(-3, y - 2); g.quadraticCurveTo(x * 0.5, y + 3 + s, x, up + s * 1.6); g.lineTo(x - 2.6, up + 5 + s * 1.6); g.quadraticCurveTo(x * 0.4, y + 9 + s, -1, y + 3); g.closePath(); fillTo(g, c, flash, 1.5); } },
  dag(g, p, k, s, whirl, rear, flash) { const x = -13 - k * 5; g.beginPath(); g.moveTo(9, -10); g.lineTo(-10, -10); g.lineTo(x - 2, -2 + s * 0.4); g.lineTo(x + 0.6, 2); g.lineTo(x - 1 + s, 7); g.lineTo(x + 5 + s, 5.4); g.lineTo(x + 7 + s, 11); g.lineTo(-1, 7.6); g.lineTo(3, 12); g.lineTo(6, 7); g.lineTo(11.6, 8.8); g.closePath(); fillTo(g, p.cape, flash); if (flash || !rear) return; g.beginPath(); for (const [a, b] of [[-6, -5], [0, -3], [5, -5], [-4, 2], [2, 3]]) { g.moveTo(a, b); g.lineTo(a - 0.6, b + 3.4); } g.strokeStyle = p.lining; g.lineWidth = 1.4; g.stroke(); },
  simya(g, p, k, s, whirl, rear, flash) { for (const d of rear ? [-1, 1] : [-1]) { const x = d < 0 ? -11 - k * 9 : 9; g.beginPath(); g.moveTo(d * 1, 1); g.lineTo(d * 7.6, 0); g.quadraticCurveTo(x - 1, 7, x - 2 + s, 15.6 - k * 3); g.lineTo(d * 2 + s * 0.4, 16); g.closePath(); fillTo(g, p.cape, flash); } },
  kaftan(g, p, k, s, whirl, rear, flash) { const w = 12.4 + whirl * 13 + k * 2, y = 16 - whirl * 5; g.beginPath(); g.moveTo(-6, 2); g.quadraticCurveTo(-w * 0.8, 8, -w - k * 4 + s, y); g.quadraticCurveTo(-w * 0.4, y + 3.4 - whirl * 2, 0, y + 1.4); g.quadraticCurveTo(w * 0.5, y + 3, w + s * 0.4, y); g.quadraticCurveTo(w * 0.8, 8, 6, 2); g.closePath(); fillTo(g, p.cape, flash); if (flash) return; g.beginPath(); g.moveTo(-w * 0.8 - k * 3 + s, y - 2.6); g.quadraticCurveTo(0, y + 0.8, w * 0.84, y - 2.6); g.strokeStyle = p.trim; g.lineWidth = 1.5; g.stroke(); },
  sur(g, p, k, s, whirl, rear, flash) { const x = -12.6 - k * 7; g.beginPath(); g.moveTo(9, -10); g.lineTo(-9, -10); g.lineTo(x + s, 11.4 - k * 2); g.lineTo(rear ? 11 : 4, 12.4); g.closePath(); fillTo(g, rear ? p.cape : p.lining, flash); if (flash) return; g.beginPath(); g.moveTo(x + 1.6 + s, 8.2 - k * 2); g.lineTo(rear ? 9.6 : 3, 9.2); if (rear) { g.moveTo(0, -6); g.lineTo(-1, 5); g.moveTo(-4.6, -1.6); g.lineTo(4, -1.2); } g.strokeStyle = p.trim; g.lineWidth = 1.7; g.stroke(); }
};
/* Sera'nın saçı sırtından akar; hızlanınca arkasında uzar. */
function locks(g, p, k, s, flash) {
  const x = -13.4 - k * 13, y = 5 - k * 9; g.beginPath(); g.moveTo(5, -27); g.quadraticCurveTo(-11, -29, -10.6, -16); g.quadraticCurveTo(-11 - k * 3, -5, x + s, y); g.quadraticCurveTo(x + 5 + s, y - 2, x + 6.4 + s * 0.7, y + 4.4); g.quadraticCurveTo(-6.4 - k * 3, 1, -4.6, 5 - k * 5); g.quadraticCurveTo(1, -6, 4, -14); g.closePath(); fillTo(g, p.hair, flash);
  if (flash) return; g.beginPath(); g.moveTo(-6.6, -22); g.quadraticCurveTo(-8 - k * 2, -9, x + 3.4 + s, y - 1); g.moveTo(-3.6, -14); g.quadraticCurveTo(-5 - k * 2, -5, -6.4 - k * 4 + s * 0.5, 2 - k * 4); g.strokeStyle = p.streak; g.lineWidth = 1.4; g.stroke();
}

/* ==================== KILIÇ ==================== */
/* Demirci'de değişen her şey kılıçta görünür: çelik rengi, boy ve en. [ağız, damar] */
const STEEL = [['#e8eef7', '#9fb0c8'], ['#cfeaff', '#6fb0e0'], ['#ffe9a8', '#d59a2c'], ['#ffc2a3', '#e0603a'], ['#e6c8ff', '#9a5fe0'], ['#bdf5e4', '#2f9c86'], ['#ffd3e2', '#c24a78'], ['#fff6d8', '#c08a1e']];
const GLASS = { alaz: ['#241c26', '#ff7a2c', '#ffd08a'], sera: ['#1c2233', '#6fc6ee', '#d6f4ff'] }; // İkinci Kitap'ın obsidyen kırığı: [taş, çatlak, öz]
const blades = new Map();
/* look: takımın görünüşü (forge.js → kitOf) • kirik: İkinci Kitap'ın kılıcı • steel: Ayna'nın ve örtülünün kendi çeliği */
export function bladeOf(who, look, kirik = false, steel = null) {
  const tier = Math.min(STEEL.length - 1, look.tier || 0), key = `${who}${tier}${look.long ? 'u' : ''}${look.wide ? 'e' : ''}${kirik ? 'k' : ''}${steel || ''}`; let b = blades.get(key);
  if (!b) { const [face, line] = steel === 'ayna' ? ['#e9dcff', '#9a78e6'] : steel ? ['#fff1c4', '#c9962e'] : STEEL[tier]; blades.set(key, b = Object.freeze({ who, face, line, kirik, n: look.long ? 1.17 : 1, m: look.wide ? 1.4 : 1, guard: steel === 'ayna' ? '#a99be0' : who === 'sera' ? '#d9e4ec' : '#f0b04a', grip: who === 'sera' ? '#33456b' : '#6b3b28', gem: who === 'sera' ? '#5cc8e5' : '#ff7a2c' })); }
  return b;
}
const x = (n, v) => (v * n).toFixed(1);
/* Alaz'ın ağır uzun kılıcı: geniş, düz, tek ağızlı. Sera'nınki ince ve hafif kavisli. */
const SWORD = part([-20, -16, 104, 32], (c, b) => {
  const { n, m } = b, X = v => x(n, v), Y = v => x(m, v), [stone, crack, core] = GLASS[b.who];
  if (b.who === 'sera') {
    ink(c, 'M-13,-1.8 Q-4,-2.6 5,-1.9 L5,1.9 Q-4,1.6 -13,2 Z', b.grip); seam(c, 'M-11,-1.6 L-9,1.7 M-7.4,-1.8 L-5.4,1.6 M-3.8,-1.9 L-1.8,1.7 M-0.2,-1.9 L1.8,1.8', b.guard, 1); disc(c, -14, 0.2, 2.2, b.gem, EDGE, 1.2);
    if (b.kirik) { ink(c, `M6,${Y(-2.6)} L${X(17)},${Y(-4.4)} L${X(26)},${Y(-3.4)} L${X(40)},${Y(-6.4)} L${X(52)},${Y(-5)} L${X(70)},-5 L${X(56)},${Y(0.6)} L${X(44)},${Y(0.4)} L${X(33)},${Y(3)} L${X(21)},${Y(2)} L6,${Y(3)} Z`, stone); seam(c, `M9,0.4 L${X(20)},-1.6 L${X(28)},0 L${X(41)},-3 L${X(50)},-2.4 L${X(64)},-4.6`, crack, 1.7); seam(c, `M${X(20)},-1.6 L${X(24)},-3.6 M${X(41)},-3 L${X(45)},-0.4`, core, 0.9); }
    else { ink(c, `M6,${Y(-2.4)} Q${X(34)},${Y(-6.6)} ${X(71)},-5.6 Q${X(48)},${Y(3)} 6,${Y(2.9)} Z`, b.face); ink(c, `M6,0.6 Q${X(40)},0 ${X(71)},-5.6 Q${X(48)},${Y(3)} 6,${Y(2.9)} Z`, b.line, null); seam(c, `M10,-0.8 Q${X(34)},${Y(-3.6)} ${X(58)},-4.4`, '#ffffff', 1); }
    ink(c, 'M3.6,0 Q1,-8.6 9.6,-10 Q6.6,-5 7.4,0 Q6.6,5 9.6,10 Q1,8.6 3.6,0 Z', b.guard, EDGE, 1.4); disc(c, 5.4, 0, 1.7, b.gem, EDGE, 0.9); return;
  }
  ink(c, 'M-15,-2.4 L4,-2.4 L4,2.4 L-15,2.4 Z', b.grip); seam(c, 'M-12.6,-2.2 L-10,2.2 M-8,-2.2 L-5.4,2.2 M-3.4,-2.2 L-0.8,2.2', dark(b.grip, 0.5), 1.2); ink(c, 'M-19,0 L-16,-3.4 L-13,0 L-16,3.4 Z', b.guard, EDGE, 1.2);
  if (b.kirik) { ink(c, `M7,${Y(-5)} L${X(20)},${Y(-6.8)} L${X(27)},${Y(-5)} L${X(39)},${Y(-8)} L${X(49)},${Y(-6)} L${X(65)},-1.6 L${X(57)},${Y(2.6)} L${X(52)},${Y(6.4)} L${X(41)},${Y(5)} L${X(30)},${Y(7.4)} L${X(18)},${Y(5)} L7,${Y(5.6)} Z`, stone); seam(c, `M9,0 L${X(19)},-1.8 L${X(27)},1.6 L${X(37)},-2.6 L${X(47)},1.4 L${X(60)},-1`, crack, 2.2); seam(c, `M${X(19)},-1.8 L${X(23)},-5 M${X(27)},1.6 L${X(31)},5 M${X(47)},1.4 L${X(51)},4.6 M${X(37)},-2.6 L${X(40)},-6`, crack, 1.3); seam(c, `M9,0 L${X(19)},-1.8 L${X(27)},1.6 L${X(37)},-2.6`, core, 0.9); }
  else { ink(c, `M7,${Y(-4.8)} L${X(52)},${Y(-5.4)} L${X(66)},${Y(1.8)} L${X(55)},${Y(6)} L7,${Y(5.2)} Z`, b.face); ink(c, `M7,${Y(1.6)} L${X(58)},${Y(2)} L${X(66)},${Y(1.8)} L${X(55)},${Y(6)} L7,${Y(5.2)} Z`, b.line, null); ink(c, `M12,-1.8 L${X(47)},-2.4 L${X(43)},0.6 L12,0.8 Z`, dark(b.line, 0.18), null); seam(c, `M10,${Y(-3.4)} L${X(51)},${Y(-3.8)}`, '#ffffff', 1.1); }
  ink(c, 'M2.4,-10.4 L8,-8.2 L8.6,-3 L8.6,3 L8,8.2 L2.4,10.4 L4,3 L4,-3 Z', b.guard, EDGE, 1.5); ink(c, 'M6,-3.8 L8.2,0 L6,3.8 L3.8,0 Z', b.gem, EDGE, 1);
});

/* ==================== KİŞİ ==================== */
/* p: { aim: baktığı yön, pose: { a, out }, still: kılıcı bekliyor, fast (0–1), sway, walk, move, whirl, lean, flash } • pal: lookOf • blade: bladeOf; eli boşsa null */
export function person(g, p, pal, blade) {
  const side = Math.cos(p.aim) < -0.06 ? -1 : 1, rear = Math.sin(p.aim) < -0.52, { flash } = p, thin = slim(pal), ang = p.still ? (side > 0 ? 0.62 : Math.PI - 0.62) : p.aim + p.pose.a, out = p.still ? (thin ? 13 : 16.5) : p.pose.out;
  const cos = Math.cos(ang), sin = Math.sin(ang), hx = cos * out * 0.82, hy = 0.6 + sin * out * 0.62, up = sin < -0.3 || rear && sin < 0.3, bob = p.move ? Math.abs(Math.sin(p.walk)) * 1.7 * p.move : p.idle * 0.7;
  g.save(); g.lineJoin = 'round'; g.translate(Math.cos(p.aim) * p.lean, Math.sin(p.aim) * p.lean * 0.6 - bob);
  const armed = () => {
    const sx = (cos >= 0 ? 1 : -1) * (thin ? 7 : 9.4); limb(g, sx, -6, hx, hy, pal.robe === 'kaftan' ? pal.cape : pal.body, flash, thin ? 3.8 : 5); if (!thin && !p.still) limb(g, -sx * 0.7, -5, hx - cos * 9, hy - sin * 9, pal.body, flash, 5);
    if (blade) { g.save(); g.translate(hx, hy); g.rotate(ang); if (cos < 0) g.scale(1, -1); stamp(g, SWORD, blade, flash); g.restore(); }
    hand(g, hx, hy, pal.glove, flash, thin ? 2.8 : 3.5); if (!thin && !p.still) hand(g, hx - cos * 9, hy - sin * 9, pal.glove, flash, 3.3);
  };
  if (up) armed();
  g.save(); g.scale(side, 1);
  if (!rear) { BACK[pal.robe](g, pal, p.fast, p.sway, p.whirl, false, flash); if (thin && !pal.veil && pal.robe !== 'gece' && pal.robe !== 'dag') locks(g, pal, p.fast, p.sway, flash); }
  g.translate(0, bob * 0.6); legs(g, p.walk, p.move, pal.cloth, pal.boot, flash, thin ? 4.4 : 5.6, thin ? 3.6 : 4.8); g.translate(0, -bob * 0.6);
  if (p.still) limb(g, thin ? -7 : -9.6, -6, thin ? -9.4 : -12, 3.4, pal.robe === 'kaftan' ? pal.cape : pal.body, flash, thin ? 3.8 : 5);
  if (p.still) hand(g, thin ? -9.6 : -12.4, 4.4, pal.glove, flash, thin ? 2.6 : 3.2);
  stamp(g, rear ? REAR : FRONT, pal, flash); if (rear) BACK[pal.robe](g, pal, p.fast, p.sway, p.whirl, true, flash);
  g.translate(p.fast * 1.4, 0); stamp(g, rear ? NAPED : FACED, pal, flash); g.restore();
  if (!up) armed();
  g.restore();
}
/* Elde olmayan kılıç: yere saplı veya havada. Kabzası (0, 0), ucu sağda. */
export const sword = (g, blade) => stamp(g, SWORD, blade);
export const breath = t => Math.sin(t * 2.4);
