/* ============================================================================
 * chiefs.js — Yolun bossları. Çağ başlarını ve giysilerini verir, yoldaki yeri omuzluğunu, boynuzunu ve rengini değiştirir;
 * büyük boss pelerin ve taç taşır. Silah kuralların açısını izler.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { ageOf } from './styles.js';
import { strain } from './foes.js';
import { EDGE, LIGHT, SHADE, both, dark, disc, ease, hand, ink, legs, limb, mix, oval, pale, part, seam, stamp } from './kit.js';

const TRUNK = [-32, -28, 64, 52], HEAD = [-34, -60, 68, 62];
const pair = (box, paint) => [part(box, (c, p) => paint(c, p, false)), part(box, (c, p) => paint(c, p, true))];
const glare = (c, p, y, a, b) => { ink(c, `M${a - 3},${y - 1.8} L${a + 2.2},${y} L${a - 2},${y + 1.6} Z M${b + 3},${y - 1.8} L${b - 2.2},${y} L${b + 2},${y + 1.6} Z`, p.eye, null); };
/* Öfkenin rengi bütün bosslarda aynıdır; çağın dikişi ancak o zaman kızarır. */
const RAGE = '#ff5a36', looks = new Map();
function palOf(cfg, rage) {
  const { cag = 1, tac = false } = cfg.look || {}, n = cfg.no || 0, kind = n / 10 | 0, key = `${n}|${cag}|${rage ? 1 : 0}`; let p = looks.get(key);
  if (!p) { const [fur, body, metal, stitch, horn] = ageOf(cag).boss, turn = kind % 3, hot = rage ? RAGE : stitch; looks.set(key, p = Object.freeze({ cag, tac, kind, fur, body: turn === 1 ? dark(body, 0.18) : turn === 2 ? pale(body, 0.1) : body, metal: tac ? pale(metal, 0.14) : metal, hot, horn, eye: rage ? '#ff6a40' : pale(stitch, 0.3), boot: dark(body, 0.45), cloth: dark(body, 0.28), glove: dark(metal, 0.3), wood: '#6b4a30', steel: '#c9d2e0' })); }
  return p;
}

/* ==================== GÖVDE ==================== */
const PADS = [
  (c, p) => { disc(c, 14.4, -9, 7.4, p.metal); seam(c, 'M10,-12.4 Q13.4,-15.4 18,-13', LIGHT, 1.5); ink(c, 'M12,-15.4 L15,-23.4 L18,-14.6 Z M19.4,-13 L26,-17.6 L21.6,-8.6 Z', p.horn, EDGE, 1.3); }, // dikenli yuvarlak
  (c, p) => { for (const [y, k] of [[-3, 0.9], [-7.4, 1], [-12, 0.92]]) ink(c, `M6,${y - 4} Q${20 * k},${y - 6.6} ${23 * k},${y + 4} L${20 * k},${y + 5} Q15,${y + 1} 8,${y + 2} Z`, p.metal, EDGE, 1.5); seam(c, 'M9,-14.6 Q17,-16.4 19.6,-9', p.hot, 1.4); }, // üst üste binen lamalar
  (c, p) => { ink(c, 'M5,-15 L12,-18 L14,-15 L19,-17.4 L20,-12.6 L25.4,-11.4 L22.4,-7 L24,-2 L18.4,-3 L15,1 L11.6,-3.4 L6,-2 Z', p.fur); seam(c, 'M10,-13.6 L11,-9 M15,-13 L16,-8 M19.6,-10 L18.6,-6', 'rgba(255,255,255,0.2)', 1.3); } // kürk yaka
];
const CREST = [
  (c, p) => { disc(c, 0, -2, 3.8, null, EDGE, 4); disc(c, 0, -2, 3.8, null, p.hot, 2); seam(c, 'M0,2 L0,8 M0,5 L2.6,5 M0,7.6 L2.6,7.6', EDGE, 3.4); seam(c, 'M0,2 L0,8 M0,5 L2.6,5 M0,7.6 L2.6,7.6', p.hot, 1.6); }, // zindan anahtarı
  (c, p) => { ink(c, 'M0,-9 L5,-2 L1,7 L-5,0 Z', p.hot, EDGE, 1.3); ink(c, 'M0,-9 L1,7 L-5,0 Z', 'rgba(255,255,255,0.45)', null); },
  (c, p) => { ink(c, 'M-7,-6 L7,-6 L6,6 L-6,6 Z', '#1a100c', EDGE, 1.4); for (const x of [-4, 0, 4]) seam(c, `M${x},-4.4 L${x},4.4`, p.hot, 1.9); },
  (c, p) => { seam(c, 'M0,-8 L0,6 M-6,-4.6 L6,2.6 M6,-4.6 L-6,2.6', EDGE, 3.6); seam(c, 'M0,-8 L0,6 M-6,-4.6 L6,2.6 M6,-4.6 L-6,2.6', p.hot, 1.7); },
  (c, p) => { ink(c, 'M-6,-8 L-3,-8 L-3,-5.6 L-1.4,-5.6 L-1.4,-8 L1.4,-8 L1.4,-5.6 L3,-5.6 L3,-8 L6,-8 L5,6 L0,8.6 L-5,6 Z', p.hot, EDGE, 1.4); ink(c, 'M-1.6,6.6 L-1.6,1.6 Q0,-0.6 1.6,1.6 L1.6,6.6 L0,7.4 Z', '#23140f', null); },
  (c, p) => { c.beginPath(); c.arc(0, -1, 5, 0.6, 5.4); c.strokeStyle = EDGE; c.lineWidth = 4.2; c.stroke(); c.strokeStyle = p.hot; c.lineWidth = 2; c.stroke(); seam(c, 'M1,-9 L-1.6,-3 L2,0 L-1,8', EDGE, 1.8); },
  (c, p) => { disc(c, 0, -1, 6, '#171c22', EDGE, 1.4); disc(c, 0, -1, 4.8, null, p.hot, 1.2); seam(c, 'M0,-1 L0,-4.8 M0,-1 L2.8,0.8', p.hot, 1.5); },
  (c, p) => { ink(c, 'M2.4,-8 A7,7 0 1 0 5.6,3.4 A6,6 0 0 1 2.4,-8 Z', p.hot, EDGE, 1.3); },
  (c, p) => { oval(c, 0, -1, 5.4, 6.4, '#050308', EDGE, 1.4); oval(c, 0, -1, 2, 4.4, p.hot); },
  (c, p) => { for (const [x, h] of [[-5, 4], [0, 8], [5, 4]]) ink(c, `M${x - 1.5},-7 L${x + 1.5},-7 L${x},${h} Z`, p.steel, EDGE, 1); seam(c, 'M-7,-7 L7,-7', p.hot, 2); }
];
const trunk = (c, p, rear) => {
  ink(c, 'M-10,4 L-14.6,15.4 L-7.4,13.4 L-3.4,16 L0,12.6 L3.4,16 L7.4,13.4 L14.6,15.4 L10,4 Z', p.cloth); ink(c, 'M-16,-11 Q0,-18.6 16,-11 L12.6,3 L11,8.4 Q0,12 -11,8.4 L-12.6,3 Z', p.body); ink(c, 'M4,-15.4 L16,-11 L12.6,3 L11,8.4 L2.6,10 Q8,-3 4,-15.4 Z', SHADE, null);
  ink(c, 'M-10.4,-12 Q0,-16 10.4,-12 L8.4,1.6 L0,5.6 L-8.4,1.6 Z', p.metal, EDGE, 1.6); ink(c, 'M2,-14.4 L10.4,-12 L8.4,1.6 L2,4.6 Z', SHADE, null); seam(c, 'M-8,-10.4 Q-3,-12.6 2,-12.6', LIGHT, 1.5);
  ink(c, 'M-11.4,3 Q0,7.6 11.4,3 L11,7.6 Q0,12 -11,7.6 Z', p.fur, EDGE, 1.4); disc(c, 0, 7.4, 2.8, p.hot, EDGE, 1.3);
  if (rear) { ink(c, p.tac ? 'M-13,-13 L-16,12 L-10,10 L-6,16 L-1,11.4 L4,16.6 L9,10.6 L15.6,13 L13,-13 Z' : 'M-12,-13 L-13,3 L-8,0.6 L-5,7 L0,2 L5,7.4 L8,0.6 L13,3.4 L12,-13 Z', p.fur); seam(c, 'M-7,-9 L-8,1 M0,-10 L0,3 M7,-9 L8,1', 'rgba(255,255,255,0.16)', 1.6); if (p.tac) seam(c, 'M-13.6,-3 Q0,1 13.8,-3', p.hot, 1.5); } else { c.save(); c.translate(0, -4.4); c.scale(0.84, 0.84); CREST[p.cag - 1](c, p); c.restore(); }
  both(c, PADS[p.kind % 3], p);
};

/* ==================== ÇAĞIN BAŞI ==================== */
/* Boynuz dört türlüdür: yukarı, aşağı, öne kıvrık, kırık tek. */
const HORNS = [
  (c, p) => both(c, k => { ink(k, 'M6,-26 Q18,-28 18.6,-44 Q23.4,-27 8.6,-18.6 Z', p.horn); seam(k, 'M12,-26.6 L14,-22.6 M16,-31 L19,-28.4', dark(p.horn, 0.4), 1.2); }),
  (c, p) => both(c, k => { ink(k, 'M6,-28 Q22,-30 22,-16 Q21.6,-8 14.6,-7 Q19,-15 14,-19 Q11,-21 7,-20 Z', p.horn); seam(k, 'M13,-27 L13,-21 M19.4,-22 L15.4,-19', dark(p.horn, 0.4), 1.2); }),
  (c, p) => both(c, k => { ink(k, 'M4,-29 Q10,-46 2.6,-54 Q17,-47 11.6,-24 Z', p.horn); seam(k, 'M7.6,-36 L12.4,-36 M7.4,-42 L11.6,-43', dark(p.horn, 0.4), 1.2); }),
  (c, p) => { ink(c, 'M6,-26 Q20,-27 23,-41 Q25,-24 8.6,-18.6 Z', p.horn); ink(c, 'M-6,-26 L-14.6,-27.4 L-12,-24.6 L-15.4,-21.6 L-8,-18.6 Z', p.horn); }
];
const helm = (c, p, fill = p.metal) => { ink(c, 'M-10.4,-9 Q-13,-31 0.4,-32.4 Q13.6,-31 11.4,-9 Q0.6,-4 -10.4,-9 Z', fill); ink(c, 'M4,-32 Q13.6,-30 11.4,-9 Q8,-6.8 3.6,-6 Q9,-20 4,-32 Z', SHADE, null); seam(c, 'M-7.6,-25 Q-5,-29.4 0,-29.8', LIGHT, 1.6); };
const FACE = [
  /* 1 Zindan: demir kafes miğfer */
  (c, p, rear) => { HORNS[p.kind % 4](c, p); helm(c, p); if (rear) { seam(c, 'M0,-31 L0,-7', p.hot, 2); return; } ink(c, 'M-7,-22 L10,-22 L9,-9 L1.6,-6 L-6,-9 Z', '#120b0e', EDGE, 1.4); glare(c, p, -17.4, -1.6, 6); for (const x of [-4.4, 1.6, 7.4]) seam(c, `M${x},-22 L${x},-7.6`, dark(p.metal, 0.12), 1.9); seam(c, 'M-9,-22.6 L11,-22.6', p.hot, 1.8); },
  /* 2 Sırça: yontulmuş cam baş */
  (c, p, rear) => {
    const v = p.kind % 4; for (const [a, h] of [[-0.95, 15], [-0.5, 20 + v * 2], [0, 25 + (v % 2) * 5], [0.5, 20 + v * 2], [0.95, 15]]) { const sx = Math.sin(a), sy = -Math.cos(a), x = sx * 9, y = -20 + sy * 9; ink(c, `M${x - 3.4},${y + 2} L${x + sx * h - 0.6},${y + sy * h * 0.86} L${x + 3.4},${y + 2} Z`, p.horn, EDGE, 1.4); ink(c, `M${x},${y + 2} L${x + sx * h - 0.6},${y + sy * h * 0.86} L${x + 3.4},${y + 2} Z`, 'rgba(255,255,255,0.4)', null); }
    ink(c, 'M-10.6,-21 L-6,-30 L5,-31 L11.4,-22 L9,-10 L1,-4.6 L-8,-10 Z', p.metal); ink(c, 'M-6,-30 L-1,-20 L-10.6,-21 Z M5,-31 L-1,-20 L11.4,-22 Z', 'rgba(255,255,255,0.42)', null); ink(c, 'M11.4,-22 L-1,-20 L1,-4.6 L9,-10 Z', SHADE, null); if (rear) return; ink(c, 'M-7,-19.6 L10,-19.6 L6.6,-14.4 L2.4,-16 L-2.4,-14.4 Z', '#101826', EDGE, 1.1); glare(c, p, -17.4, -2.4, 6); seam(c, 'M1,-4.8 L2.6,-9.6 L-0.4,-12', p.hot, 1.2);
  },
  /* 3 Ocak: içi kor dolu fırın baş */
  (c, p, rear) => {
    both(c, k => { ink(k, 'M4.6,-29 L6,-45 L12.6,-44 L11.4,-26 Z', p.horn); oval(k, 9.4, -44.6, 3.4, 1.5, p.hot, EDGE, 1.3); }); if (p.kind % 2) { ink(c, 'M-2.4,-31 L-2,-49 L4,-49 L3.6,-31 Z', p.metal); oval(c, 1, -49, 3, 1.4, p.hot, EDGE, 1.2); }
    ink(c, 'M-12,-9 L-13,-24 Q-9,-33.4 0.4,-33.4 Q10,-33.4 14,-24 L12.6,-9 Q0.6,-3 -12,-9 Z', p.metal); ink(c, 'M5,-33 Q11,-32 14,-24 L12.6,-9 Q8.6,-6.6 4,-6 Q9,-20 5,-33 Z', SHADE, null); for (const [x, y] of [[-10, -23], [11.4, -23], [-9.4, -11], [10.4, -11]]) disc(c, x, y, 1.2, p.horn, EDGE, 0.9); if (rear) { seam(c, 'M-11,-17 L12,-17', dark(p.metal, 0.4), 2); return; }
    ink(c, 'M-7,-12.6 Q1,-15.6 9.4,-12.6 L7.6,-6.8 Q1,-4.8 -5.6,-6.8 Z', p.hot, EDGE, 1.5); for (const x of [-3, 1, 5]) seam(c, `M${x},-13.6 L${x},-6`, dark(p.metal, 0.4), 1.7); ink(c, 'M-7,-23 L0,-19.6 L-6.6,-17 Z M10,-23 L3,-19.6 L9.4,-17 Z', p.eye, EDGE, 1.1);
  },
  /* 4 Buz: kürk başlık, kemik maske, buz boynuz */
  (c, p, rear) => {
    if (p.kind % 2) both(c, k => { seam(k, 'M5,-28 Q9,-38 19,-40 M9.6,-35 Q8.6,-43 13,-48 M14,-38.6 Q20,-41 20.4,-48', EDGE, 6); seam(k, 'M5,-28 Q9,-38 19,-40 M9.6,-35 Q8.6,-43 13,-48 M14,-38.6 Q20,-41 20.4,-48', p.horn, 3.4); }); else HORNS[1](c, p);
    ink(c, 'M-14,-5 L-12,-10 L-16,-13.6 L-12.6,-18 L-15,-24 L-9.6,-26.4 L-9,-32.6 L-3,-31 L1,-36 L5,-31 L11,-32.4 L11,-26 L16,-23 L13.4,-17.6 L16.6,-13 L12.6,-9.6 L14,-4.6 L6,-5.6 L0,-2 L-6,-5 Z', p.fur); if (rear) { seam(c, 'M-6,-26 L-6.6,-19 M1,-29 L1,-21 M7.6,-26 L7.6,-19 M-3,-15 L-3,-8 M5,-15 L5,-8', dark(p.fur, 0.22), 1.6); return; }
    ink(c, 'M-7.4,-23 Q1,-29 9.6,-23 L9,-14 L5.6,-11.6 L5,-6 L-2.4,-6 L-3,-11.6 L-6.6,-14 Z', p.horn); ink(c, 'M-5.4,-19.6 L0.4,-18 L-1.6,-14.4 L-5,-15.4 Z M8,-19.6 L2.4,-18 L4,-14.4 L7.6,-15.4 Z', '#0e1a28', EDGE, 1); disc(c, -2.6, -17, 1.5, p.eye, null); disc(c, 5.4, -17, 1.5, p.eye, null); seam(c, 'M-0.8,-10.6 L-0.8,-6.6 M1.2,-10.6 L1.2,-6.6 M3.2,-10.6 L3.2,-6.6', dark(p.horn, 0.5), 1.1);
    for (const x of [-5, 8]) ink(c, `M${x - 1.6},-8 L${x},1.6 L${x + 1.6},-8 Z`, '#dff4ff', EDGE, 1);
  },
  /* 5 Sur: burç miğfer */
  (c, p, rear) => {
    if (p.kind % 2) { ink(c, 'M-1,-30 L-1,-52 L1.4,-52 L1.4,-30 Z', p.wood, EDGE, 1.2); ink(c, 'M1.4,-51.6 L15,-48.4 L10.6,-44.6 L15,-41 L1.4,-40.4 Z', p.hot, EDGE, 1.4); } else both(c, k => ink(k, 'M9,-24 L21,-31 L19,-19 L10,-16 Z', p.horn));
    ink(c, 'M-11,-8 L-12.4,-26 L-13.6,-34 L-8.4,-34 L-8.4,-30 L-3,-30 L-3,-35 L3.6,-35 L3.6,-30 L9,-30 L9,-34 L14.4,-34 L13.2,-26 L11.8,-8 Q0.6,-3 -11,-8 Z', p.metal); ink(c, 'M5,-30 L9,-30 L9,-34 L14.4,-34 L13.2,-26 L11.8,-8 Q8,-6 4,-5.4 Z', SHADE, null); seam(c, 'M-12,-25.6 L13,-25.6', p.hot, 1.9); seam(c, 'M-11.6,-21 L-7,-21 M8,-12 L12,-12 M-10.8,-13 L-6,-13', dark(p.metal, 0.4), 1.3); if (rear) return;
    ink(c, 'M-5.6,-20.6 L9.6,-20.6 L8.6,-16.6 L-4.6,-16.6 Z', '#160d10', EDGE, 1.2); glare(c, p, -18.6, -1.6, 6); ink(c, 'M-3,-13 L7,-13 L6.4,-6.6 L-2.4,-6.6 Z', '#160d10', EDGE, 1.1); seam(c, 'M0,-13 L0,-6.6 M4,-13 L4,-6.6 M-3,-10 L7,-10', p.horn, 1.2);
  },
  /* 6 Eşik: yarısı kırılmış miğfer; altında tek göz */
  (c, p, rear) => {
    if (p.kind % 2) HORNS[3](c, p); ink(c, 'M-9.4,-9 Q-11,-29 1,-30 Q12,-29 10.4,-9 Q0.6,-4.6 -9.4,-9 Z', '#17131a'); ink(c, rear ? 'M-10.4,-9 Q-13,-32 0.4,-32.8 L4,-27 L1,-22 L5,-17 L2,-12 L4,-6.4 Q-4,-5 -10.4,-9 Z' : 'M11.4,-9 Q13.6,-32 0.4,-32.8 L-3,-27.6 L0.6,-23.6 L-2.4,-19 L1.4,-14.6 L-0.4,-10 L2,-6 Q7,-6 11.4,-9 Z', p.metal); seam(c, rear ? 'M-6,-28 L-7.6,-14' : 'M5,-29 Q9,-27 9.6,-20', LIGHT, 1.5);
    for (const [x, y, r] of [[-12.6, -27, 2.4], [-15, -20, 1.6], [-9, -33.6, 1.8]]) ink(c, `M${x - r},${y} L${x},${y - r} L${x + r},${y + 0.6} L${x - 0.4},${y + r} Z`, p.metal, EDGE, 1.1); if (rear) return; ink(c, 'M2.4,-20.4 L9.6,-20.4 L8.6,-17.2 L3.4,-17.2 Z', '#120d15', EDGE, 1); disc(c, -4.4, -18.4, 3.4, dark(p.hot, 0.5), null); disc(c, -4.4, -18.4, 2.1, p.eye, null); disc(c, -4.4, -18.4, 0.8, '#ffffff', null); seam(c, 'M6.6,-13.6 L4,-10.4 L7,-8', p.hot, 1.3);
  },
  /* 7 Döngü: kum saati maske, başın ardında halka */
  (c, p, rear) => {
    disc(c, 0.6, -23, 17.6, null, EDGE, 5); disc(c, 0.6, -23, 17.6, null, p.hot, 2.4); const n = 8 + p.kind % 4 * 2; for (let i = 0; i < n; i++) { const a = i * TAU / n + 0.2, x = 0.6 + Math.cos(a) * 17.6, y = -23 + Math.sin(a) * 17.6; disc(c, x, y, i % 2 ? 1.4 : 2.5, p.horn, EDGE, 1); }
    helm(c, p, p.fur); if (rear) { seam(c, 'M0.4,-31 L0.4,-8', p.hot, 1.6); return; } disc(c, 1.4, -17.4, 9, p.horn, EDGE, 1.7); ink(c, 'M-4.6,-24 L7.4,-24 L2.4,-17.4 L7.4,-10.8 L-4.6,-10.8 L0.4,-17.4 Z', '#171c22', EDGE, 1.1); ink(c, 'M-2,-22 L4.8,-22 L1.4,-18 Z M-3,-11.6 L5.8,-11.6 L1.4,-14.8 Z', p.hot, null); disc(c, -4, -17.4, 1.5, p.eye, EDGE, 0.9); disc(c, 6.8, -17.4, 1.5, p.eye, EDGE, 0.9);
  },
  /* 8 Kızıl Ay: hilal tacı ve peçe */
  (c, p, rear) => {
    const s = p.kind % 2 ? 1.12 : 1; c.save(); c.translate(0.6, -25); c.scale(s, s); ink(c, 'M-15,-15.6 Q-25,3 -9.4,12.6 L9.4,12.6 Q25,3 15,-15.6 Q17.4,-1.6 8,3 L-8,3 Q-17.4,-1.6 -15,-15.6 Z', p.horn); seam(c, 'M-17,-7 Q-18.6,3 -9,9.4 M17,-7 Q18.6,3 9,9.4', 'rgba(255,255,255,0.4)', 1.3); c.restore();
    ink(c, 'M-11,-4 Q-13.6,-31 0.6,-32 Q14.6,-31 12,-4 L6,-7 L0.6,-1.6 L-5,-7 Z', p.body); if (rear) { seam(c, 'M0.6,-30 L0.6,-6', p.hot, 1.5); return; } ink(c, 'M-6.6,-21.6 Q1,-28 9,-21.6 L8,-15 L-5.6,-15 Z', '#160a12', EDGE, 1.2); ink(c, 'M-7,-15.6 Q1,-18.4 9,-15.6 L7,-5.6 L1,-0.4 L-5,-5.6 Z', p.fur, EDGE, 1.3); glare(c, p, -18.6, -1.8, 5); disc(c, 1, -28.4, 2, p.hot, EDGE, 1.1); seam(c, 'M-4.4,-12.6 Q1,-14.6 6.6,-12.6 M-3,-9 Q1,-10.6 5,-9', p.hot, 1);
  },
  /* 9 Sessizlik: ağızsız porselen yüz */
  (c, p, rear) => {
    if (p.kind % 2) both(c, k => ink(k, 'M7,-27 L17,-38 L21,-52 L23.4,-34 L12,-19 Z', p.fur)); else { ink(c, 'M-4,-31 L0.6,-54 L5,-31 Z', p.fur); both(c, k => ink(k, 'M4,-30 L12,-44 L11,-26 Z', p.fur)); }
    ink(c, 'M-13,-3 Q-16.4,-33 0.6,-34 Q17.6,-33 14,-3 L9.6,-7 L7,0.6 L3.4,-6 L0,2 L-3.6,-6 L-7,0 L-9,-7 Z', p.fur); if (rear) { seam(c, 'M-5,-28 L-6,-9 M0.6,-31 L0.6,-6 M6,-28 L7,-9', p.metal, 1.4); return; }
    ink(c, 'M-6.6,-20 Q-6,-28.4 1.4,-28.6 Q9,-28.4 9.4,-20 Q9,-10 1.4,-5.6 Q-6,-10 -6.6,-20 Z', p.horn); ink(c, 'M4,-28 Q9,-27 9.4,-20 Q9,-10 1.4,-5.6 Q7,-16 4,-28 Z', SHADE, null); oval(c, -2, -18, 2, 3.2, '#08050c'); oval(c, 5.4, -18, 2, 3.2, '#08050c'); disc(c, -2, -17.4, 1, p.eye, null); disc(c, 5.4, -17.4, 1, p.eye, null); seam(c, 'M-2,-14.4 L-2.6,-9.6 M5.4,-14.4 L6,-9.6', p.hot, 1.1); seam(c, 'M1.4,-28.4 L0,-24 L2.6,-21.4', dark(p.horn, 0.5), 1);
  },
  /* 10 Kılıçlar: kılıçlardan sorguç */
  (c, p, rear) => {
    const n = 5 + p.kind % 3; for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 2.1, h = 25 - Math.abs(a) * 5; c.save(); c.translate(0.6 + Math.sin(a) * 8, -23 - Math.cos(a) * 7); c.rotate(a); ink(c, `M-2,0 L-1.7,${-h + 5} L0,${-h} L1.7,${-h + 5} L2,0 Z`, i % 2 ? p.horn : p.steel, EDGE, 1.3); seam(c, `M0,-2 L0,${-h + 5}`, 'rgba(20,10,20,0.35)', 0.9); ink(c, 'M-4,-1 L4,-1 L4,1.4 L-4,1.4 Z', p.hot, EDGE, 1); c.restore(); }
    helm(c, p); if (rear) { seam(c, 'M0.4,-31 L0.4,-7 M-10,-16 L11,-16', p.hot, 1.6); return; } ink(c, 'M-6.6,-21 L1.4,-18.4 L10,-21 L8.8,-15 L3,-14.4 L2.4,-6 L0.4,-6 L-0.2,-14.4 L-5.6,-15 Z', '#130d14', EDGE, 1.3); glare(c, p, -17.4, -2, 6); seam(c, 'M-9.4,-23 L1,-20.4 L11,-23', p.hot, 1.7);
  }
];
/* Büyük bossun tacı: başının üstünde süzülür, çağın rengindedir. */
const tiara = (c, p) => { ink(c, 'M-10,-29 L-13,-39 L-6.6,-35 L-3.4,-44 L0.6,-36 L4.6,-44 L8,-35 L14,-39 L11.4,-29 Q0.6,-33.6 -10,-29 Z', '#f0bf4c'); seam(c, 'M-8.6,-31 Q0.6,-35 10.4,-31', '#fff0c0', 1.2); disc(c, 0.6, -33, 1.8, p.hot, EDGE, 1); };
const BODY = pair(TRUNK, trunk), FACES = FACE.map(f => pair(HEAD, (c, p, rear) => { f(c, p, rear); if (p.tac && p.cag !== 2 && p.cag !== 10) tiara(c, p); }));

/* ==================== SİLAH ==================== */
/* Uç +x yönünde; iki el 14 ve 24'te durur. */
const ARMS = {
  balta: part([-12, -24, 66, 48], (c, p) => { ink(c, 'M-10,-2 L42,-2 L42,2 L-10,2 Z', p.wood); ink(c, 'M29,-4 Q28,-14 21,-19 Q38,-23.6 47,-11 Q50.6,0 47,11 Q38,23.6 21,19 Q28,14 29,4 Z', p.steel, EDGE, 2); ink(c, 'M30,0 L49.4,0 Q50,6 47,11 Q38,23.6 21,19 Q28,14 29,4 Z', SHADE, null); seam(c, 'M34,-17.8 Q43.4,-13.6 46,-4 M34,17.8 Q43.4,13.6 46,4', p.hot, 1.8); ink(c, 'M26,-5 L36,-5 L36,5 L26,5 Z', p.metal, EDGE, 1.5); disc(c, 31, 0, 2.6, p.hot, EDGE, 1.1); disc(c, -10, 0, 3, p.metal, EDGE, 1.3); }),
  topuz: part([-12, -20, 76, 40], (c, p) => { ink(c, 'M-10,-2.2 L36,-2.2 L36,2.2 L-10,2.2 Z', p.wood); ink(c, 'M33,-9 L28,-16 L38,-12.6 L45,-18.6 L49,-11 L59,-10 L55,-1 L60,7 L51,9.6 L47,18 L39,12.6 L29,16 L33,8 Z', p.horn, EDGE, 1.5); disc(c, 43.6, 0, 11.6, p.metal, EDGE, 2); disc(c, 43.6, 0, 5, p.hot, EDGE, 1.4); seam(c, 'M37,-6.6 Q40,-9.6 44.6,-9.4', '#ffffff', 1.6); disc(c, -10, 0, 3, p.metal, EDGE, 1.3); }),
  mizrak: part([-22, -13, 98, 26], (c, p) => { ink(c, 'M-20,-1.8 L46,-1.8 L46,1.8 L-20,1.8 Z', p.wood); ink(c, 'M42,-3 L48,-10 Q58,-6 74,0 Q58,6 48,10 L42,3 L46,0 Z', p.steel, EDGE, 1.9); ink(c, 'M46,0 L74,0 Q58,6 48,10 L42,3 Z', SHADE, null); seam(c, 'M50,0 L66,0', p.hot, 1.8); ink(c, 'M42,-3 L32,-10.6 L36,-2 L36,2 L32,10.6 L42,3 Z', p.metal, EDGE, 1.4); }),
  kilic: part([-10, -14, 82, 28], (c, p) => { ink(c, 'M-8,-2.2 L12,-2.2 L12,2.2 L-8,2.2 Z', p.wood); ink(c, 'M15,-6 L26,-7.6 L30,-5.4 L46,-7 L50,-5 L60,-6 L70,0 L60,6 L15,6 Z', p.steel, EDGE, 1.9); ink(c, 'M15,0.6 L70,0 L60,6 L15,6 Z', SHADE, null); seam(c, 'M18,0 L61,0', p.hot, 1.9); ink(c, 'M9,-12.6 L15.6,-10 L15.6,10 L9,12.6 L11.6,0 Z', p.metal, EDGE, 1.5); disc(c, 12.8, 0, 2.2, p.hot, EDGE, 1); })
};

/* ==================== POZ ==================== */
const turnBy = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from)); // kısa yoldan dönüş
/* Beklerken silahını yanında dik tutar; saldırırken iki eliyle kavrar ve kuralların açısına getirir. */
function weapon(g, e, a, side, p, flash, arm) {
  const w = strain(e), kind = e.move?.kind, hit = e.state === 'strike' ? 1 : e.state === 'recover' ? 1 - ease(e.t / e.time) : 0, wide = kind === 'darbe' || kind === 'cark', turn = (wide ? mix(0.95, 2.3, w) * (1 - hit) - 1.05 * hit : mix(0.95, 0.06, Math.max(w, hit))) * side, out = wide ? 0 : hit * 9 - w * 13;
  const q = Math.max(hit, Math.min(1, w * 1.8)), rest = -Math.PI / 2 + side * 0.34, t = rest + turnBy(rest, a + turn) * q, x = Math.cos(t), y = Math.sin(t), ox = mix(side * 21 - x * 12, x * out, q), oy = mix(2 - y * 12, y * out * 0.8, q);
  const hx = ox + x * mix(12, 23, q), hy = oy + y * mix(12, 23, q), kx = mix(-side * 18, ox + x * 13, q), ky = mix(4, oy + y * 13, q);
  limb(g, -side * 14, -8, kx, ky, p.body, flash, 6.6); g.save(); g.translate(ox, oy); g.rotate(t); if (x < 0) g.scale(1, -1); stamp(g, arm, p, flash); g.restore();
  hand(g, kx, ky, p.glove, flash, 4.4); limb(g, side * 14, -8, hx, hy, p.body, flash, 6.6); hand(g, hx, hy, p.glove, flash, 4.4);
}
/* Bossu yerel birimde çizer. */
export function chief(g, e, flash, turn = 0) {
  const p = palOf(e.cfg, e.rage), a = e.face + turn, cos = Math.cos(a), sin = Math.sin(a), side = cos < -0.05 ? -1 : 1, rear = sin < -0.52, far = sin < -0.32, move = Math.hypot(e.vx, e.vy) > 18 ? 1 : 0, walk = e.walked * 0.055, bob = move * Math.abs(Math.sin(walk)) * 1.5, lean = e.state === 'strike' ? 3 : -strain(e) * 2.4, i = rear ? 1 : 0, arm = ARMS[e.cfg.look?.silah || 'balta'], sway = Math.sin(walk) * 1.6 * move;
  g.lineJoin = 'round'; g.save(); g.translate(cos * lean, sin * lean * 0.6 - bob); if (far) weapon(g, e, a, side, p, flash, arm);
  g.save(); g.scale(side, 1);
  if (!rear && p.tac) { g.beginPath(); g.moveTo(8, -12); g.lineTo(-12, -12); g.quadraticCurveTo(-20, 0, -23 + sway, 14); g.lineTo(-17 + sway, 12); g.lineTo(-13 + sway, 16); g.lineTo(-6, 12); g.lineTo(6, 12); g.closePath(); g.fillStyle = flash ? '#ffffff' : p.fur; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.8; g.stroke(); }
  g.translate(0, bob * 0.6); legs(g, walk, move, p.cloth, p.boot, flash, 7, 6.4); g.translate(0, -bob * 0.6); stamp(g, BODY[i], p, flash); stamp(g, FACES[p.cag - 1][i], p, flash); g.restore();
  if (!far) weapon(g, e, a, side, p, flash, arm); g.restore();
}
