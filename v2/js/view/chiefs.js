/* ============================================================================
 * chiefs.js — Yolun yüz bossu. Çağ başlarını ve madenini, yoldaki yeri zırhını, boynuzunu ve rengini verir. On sekiz büyük boss kendi
 * başını, ışık halkasını, örtüsünü ve silah ağzını taşır; 500'ün göğsünde kilit mührü yanar. 750 ve 1000 kahraman bedenidir (figures.js).
 * Silah ve gövde kuralların evresini izler: her hamlenin hazırlığı uzaktan okunur.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { EDGE, both, dark, disc, ease, fine, form, ink, mix, oval, pale, seam, stamp, vein } from './kit.js';
import { CHEST, CREST, SHOULDER, chain, wearOf } from './ages.js';
import { LEG, SLEEVE, paintFoot } from './garb.js';
import { HEAVY } from './arms.js';
import { figure } from './rig.js';
import { M, phase, pose, reset, strain } from './motion.js';
import { flames, rise } from './wisps.js';
import { glint } from './trails.js';

/* ==================== RENKLER ==================== */
/* Perde bossunun kumaşı: aynı çağda sekiz boss sekiz ayrı renktedir. */
const DYE = ['#6b4a2e', '#4f5a3a', '#5a3a4a', '#3a4a5e', '#6a5a34', '#43385a', '#3a5a54', '#5e3e34', '#4a4a52', '#32324a'];
const hex = v => Math.round(v).toString(16).padStart(2, '0'), blend = (a, b, k) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return `#${hex(mix(x >> 16, y >> 16, k))}${hex(mix((x >> 8) & 255, (y >> 8) & 255, k))}${hex(mix(x & 255, y & 255, k))}`; };
/* Büyük bosslar: [örtü, giysi, zırhın biçimi, silah ağzı, boy: '' | 'ince' | 'dev'] ve varsa kendi madeni ile ışığı */
const GREAT = {
  50: ['#3a2a24', '#2b2226', 3, 0, 'dev'], 100: ['#6a3a22', '#4c3a30', 0, 1, 'dev'], 150: ['#22384a', '#1c2c3c', 1, 2, 'ince'], 200: ['#d4e8f0', '#5f86a4', 1, 2, 'ince'], 250: ['#4a2a20', '#5a3626', 2, 0, 'dev'], 300: ['#8a4a1c', '#5a261c', 1, 2, 'dev'],
  350: ['#c4d6e6', '#3e5a78', 3, 1, 'ince'], 400: ['#e6f0f8', '#5a7a98', 1, 1, 'dev'], 450: ['#8a2a34', '#4a2630', 0, 0, ''], 500: ['#22305a', '#2a3658', 0, 3, 'dev'], 550: ['#4a4650', '#2c2a32', 4, 2, ''], 600: ['#3c3a46', '#4e4a58', 1, 1, 'dev'],
  650: ['#5e5a30', '#3c463c', 2, 0, 'dev'], 700: ['#d8d2b0', '#3a4a44', 1, 1, ''], 800: ['#2c1024', '#1e1422', 0, 1, ''], 850: ['#1a2038', '#232a48', 1, 2, 'ince'], 900: ['#2a3258', '#171c34', 4, 2, 'dev'], 950: ['#e8e4f0', '#3a3848', 0, 0, '']
};
const pals = new Map(), FIRST = Object.freeze({ cag: 1, silah: 'balta' }); // yolun dışındaki deneme bossu ilk çağın bossudur
const palOf = (cfg, rage) => {
  const no = cfg.no || 10, key = no * 2 + (rage ? 1 : 0); let p = pals.get(key); if (p) return p;
  const { cag } = cfg.look || FIRST, w = wearOf(cag), g = GREAT[no], kind = no / 10 % 10, body = g ? g[1] : blend(DYE[kind], w.tint, 0.42), cape = g ? g[0] : blend(DYE[(kind + 3) % 10], w.tint, 0.5), metal = kind % 3 === 1 ? dark(w.metal, 0.18) : kind % 3 ? pale(w.metal, 0.1) : w.metal;
  p = { ...w, metal, body, cape, cloth: dark(body, 0.3), leather: blend('#5a4030', w.tint, 0.3), boot: dark(metal, 0.42), glove: dark(metal, 0.25), wood: blend('#6b4a30', w.tint, 0.25), steel: pale(metal, 0.5), lining: dark(cape, 0.4), sleeve: dark(body, 0.12), deep: dark(cape, 0.45), gleam: pale(cape, 0.2), arm: 'plaka', leg: 'zirh', plated: true, cag, kind, no, great: !!g, tors: g ? g[2] : (kind * 3 + cag) % 5, rage };
  if (rage) { p.glow = pale(w.glow, 0.25); p.rim = w.glow; } pals.set(key, p = Object.freeze(p)); return p;
};
const place = (c, p, list, x, y, k, turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(k, k); list[p.cag - 1](c, p); c.restore(); };
const eye = (c, p, x, y, r = 2.4, tall = 0.7) => { oval(c, x, y, r + 2, (r + 1.5) * tall, '#0d0710'); oval(c, x, y, r, r * tall, p.rage ? p.core : p.glow); disc(c, x, y, r * 0.42, '#ffffff', null); };
const rays = (c, n, r1, r2, w, color) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(i * TAU / n); ink(c, `M${-w},${-r1} L0,${-r2 + (i % 2 ? 5 : 0)} L${w},${-r1} Z`, color, EDGE, 1.3); c.restore(); } };
const at = (c, x, y, draw) => { c.save(); c.translate(x, y); draw(); c.restore(); };

/* ==================== GÖVDE ==================== */
const TRUNK = 'M-30,-32 Q-24,-42 -8,-42 L10,-42 Q26,-41 31,-31 L27,-14 L20,2 L-20,2 L-26,-14 Z';
const SKIRT = 'M-19,-3 L-27,24 L-15,19 L-8,29 L-2,17 L5,28 L12,18 L25,24 L19,-3 Z';
const CHESTS = [
  /* Levha zırh: üst üste üç kuşak. */
  (c, p) => { form(c, TRUNK, p.metal, 'celik', EDGE, 2.6); for (const y of [-22, -12]) { seam(c, `M-26,${y} Q0,${y + 9} 27,${y}`, dark(p.metal, 0.6), 2.2); seam(c, `M-24,${y + 2.6} Q0,${y + 11} 25,${y + 2.6}`, pale(p.metal, 0.4), 1); } },
  /* Cübbe ve göğüslük. */
  (c, p) => { form(c, TRUNK, p.body, 'bez', EDGE, 2.6); form(c, 'M-17,-39 Q0,-32 18,-39 L16,-16 Q0,-6 -15,-16 Z', p.metal, 'celik', EDGE, 2); seam(c, 'M-25,-30 L-21,-2 M26,-30 L21,-2', p.trim, 2.4); },
  /* Karnında ocak: ızgarasından ışık sızar. */
  (c, p) => { form(c, 'M-30,-32 Q-24,-42 -8,-42 L10,-42 Q26,-41 31,-31 L30,-10 Q26,6 0,8 Q-26,6 -29,-10 Z', p.metal, 'celik', EDGE, 2.6); disc(c, 1, -10, 13, dark(p.metal, 0.6), EDGE, 2.2); disc(c, 1, -10, 10, p.glow, null); disc(c, 1, -10, 6, p.core, null); for (const x of [-6, 1, 8]) seam(c, `M${x},-21 L${x},1`, dark(p.metal, 0.5), 3); },
  /* Deri ve zincir. */
  (c, p) => { form(c, TRUNK, p.leather, 'deri', EDGE, 2.6); seam(c, 'M-12,-26 Q0,-20 13,-26 M-10,-14 Q0,-10 11,-14 M0,-32 L0,-6', dark(p.leather, 0.5), 2); chain(c, -24, -36, 18, -2, 3, 12, p.steel); chain(c, 25, -36, -17, -2, 3, 12, p.steel); },
  /* Çatlak zırh: içi ışık. */
  (c, p) => { form(c, TRUNK, dark(p.metal, 0.3), 'tas', EDGE, 2.6); vein(c, 'M-22,-32 L-12,-24 L-16,-14 L-4,-8 L-8,0 M22,-34 L12,-26 L18,-16 L6,-10 L10,0 M-12,-24 L0,-28 L12,-26', p.glow, p.core, 1.7); }
];
/* 500'ün göğsünde yanan kilit mührü */
const lock = (c, p) => { rays(c, 12, 15, 21, 2.4, p.trim); disc(c, 0, 0, 16, p.metal, EDGE, 2.4); disc(c, 0, 0, 12.4, dark(p.metal, 0.6), EDGE, 1.6); vein(c, 'M-8,0 Q-8,-8 0,-8 Q8,-8 8,0 Q8,8 0,8 Q-8,8 -8,0', p.glow, p.core, 1.6); disc(c, 0, -2.6, 4, p.core, EDGE, 1.4); ink(c, 'M-2,0 L2,0 L4,8 L-4,8 Z', p.core, EDGE, 1.4); };
function torso(c, p, rear) {
  form(c, SKIRT, p.cloth, 'bez', EDGE, 2.2); form(c, 'M-20,-2 L-26,16 L-10,14 L-6,2 Z', p.metal, 'celik', EDGE, 1.9); form(c, 'M20,-2 L26,16 L10,14 L6,2 Z', p.metal, 'celik', EDGE, 1.9); CHESTS[p.tors](c, p);
  if (rear) { seam(c, 'M0,-40 L0,-4', dark(p.metal, 0.5), 2.4); place(c, p, CHEST, 0, -22, 0.9); } else if (p.no === 500) at(c, 1, -21, () => lock(c, p)); else if (p.tors !== 2) place(c, p, CHEST, 0, -23, p.great ? 1.12 : 0.92);
  form(c, 'M-21,-6 Q0,3 21,-6 L22,4 Q0,13 -22,4 Z', p.leather, 'deri', EDGE, 2.2); if (!rear) { form(c, 'M-8,-2 L9,-2 L8,11 L0.5,16 L-7,11 Z', p.trim, 'celik', EDGE, 2); disc(c, 0.5, 5, 3, p.glow, EDGE, 1.3); if (p.no === 500 || p.no === 450) { for (const x of [-14, 14]) { seam(c, `M${x},6 L${x},20`, p.trim, 2.4); disc(c, x, 23, 3.4, null, p.trim, 2.2); } } }
  if (p.great) { form(c, 'M-16,-42 Q0,-34 18,-42 L16,-34 Q0,-26 -14,-34 Z', p.trim, 'celik', EDGE, 1.8); } if (p.rage) vein(c, 'M-24,-28 L-15,-20 L-20,-10 L-10,-4 M25,-28 L16,-20 L21,-10 L11,-4', p.glow, p.core, 1.4);
}

/* ==================== BAŞLAR ==================== */
/* Boynuzlar: aynı çağın bosslarını ayırır. */
const HORNS = [
  () => {}, (c, p) => both(c, k => { form(k, 'M11,-24 Q30,-26 32,-46 Q22,-36 8,-34 Z', p.horn, 'celik', EDGE, 2); }), (c, p) => both(c, k => form(k, 'M12,-22 Q32,-16 34,2 Q24,-10 10,-12 Z', p.horn, 'celik', EDGE, 2)), (c, p) => { form(c, 'M-6,-34 Q-2,-60 14,-58 Q6,-48 8,-34 Z', p.horn, 'celik', EDGE, 2); }
];
const HELM = 'M-17,2 Q-22,-34 0,-37 Q22,-35 18,2 Q10,10 0,9 Q-10,10 -17,2 Z';
const shine = (c, p) => seam(c, 'M-13,-20 Q-9,-31 1,-32', pale(p.metal, 0.6), 1.9);
const slit = (c, d) => ink(c, d, '#0b0712', EDGE, 1.6);
const FACES = [
  /* 1 Kafesli kova miğfer */
  (c, p, rear) => { form(c, 'M-18,4 L-19,-30 Q0,-40 20,-30 L19,4 Q0,13 -18,4 Z', p.metal, 'tas', EDGE, 2.4); seam(c, 'M-19,-26 Q0,-34 20,-26', p.trim, 3); if (rear) return; slit(c, 'M-10,-21 L16,-21 L15,-9 L-9,-9 Z'); eye(c, p, -2, -15.4); eye(c, p, 10, -15.4); for (const x of [-5, 4, 13]) seam(c, `M${x},-22 L${x},-8`, p.metal, 2.4); for (const y of [-3, 1]) seam(c, `M-6,${y} L12,${y}`, '#0b0712', 2.2); chain(c, -17, -2, -20, 14, 0, 3, p.trim); },
  /* 2 Kırık ayna yüz */
  (c, p, rear) => { form(c, HELM, dark(p.metal, 0.25), 'celik', EDGE, 2.4); if (rear) { vein(c, 'M-8,-30 L-2,-16 L-9,-4 M6,-30 L10,-12', p.glow, p.core, 1.2); return; } form(c, 'M-11,-30 L3,-34 L17,-28 L18,-8 L8,8 L-4,7 L-12,-8 Z', p.horn, 'celik', EDGE, 2); vein(c, 'M3,-33 L0,-18 L8,-10 L2,4 M0,-18 L-11,-12 M8,-10 L17,-14', p.glow, '#ffffff', 1.2); eye(c, p, -4, -20); eye(c, p, 11, -20); },
  /* 3 Ocak ağızlı */
  (c, p, rear) => { form(c, HELM, p.metal, 'celik', EDGE, 2.4); shine(c, p); if (rear) { vein(c, 'M0,-34 L0,4', p.glow, p.core, 1.6); return; } form(c, 'M-13,-22 L18,-22 L16,-14 L-12,-14 Z', dark(p.metal, 0.4), 'celik', EDGE, 1.7); eye(c, p, -4, -18); eye(c, p, 10, -18); form(c, 'M-9,-9 L15,-9 L11,7 L-5,7 Z', '#160a08', 'celik', EDGE, 1.9); for (const y of [-5.4, -1, 3.4]) vein(c, `M-5,${y} L11,${y}`, p.glow, p.core, 1.7); },
  /* 4 Kürk kapüşon, buz maske */
  (c, p, rear) => { form(c, 'M-17,8 L-24,4 L-20,-4 L-26,-12 L-19,-18 L-22,-30 L-11,-31 L-6,-42 L2,-35 L11,-41 L13,-30 L23,-28 L20,-17 L26,-11 L20,-4 L24,5 L16,8 Q0,16 -17,8 Z', pale(p.cape, 0.45), 'bez', EDGE, 2.2); if (rear) { seam(c, 'M0,-34 L0,8 M-10,-28 L-12,2 M10,-28 L12,2', dark(p.cape, 0.2), 2); return; } form(c, 'M-10,-24 Q3,-32 16,-24 L16,-8 L4,8 L-8,-7 Z', p.horn, 'celik', EDGE, 2); eye(c, p, -3, -16); eye(c, p, 10, -16); for (const [x, h] of [[-5, 10], [0, 17], [5, 21], [10, 15], [14, 8]]) form(c, `M${x - 2.6},-2 L${x},${h} L${x + 2.6},-2 Z`, p.glow, 'celik', EDGE, 1.4); },
  /* 5 Kapı parmaklığı */
  (c, p, rear) => { form(c, 'M-18,4 L-20,-28 L-20,-40 L-12,-40 L-12,-34 L-4,-34 L-4,-42 L5,-42 L5,-34 L13,-34 L13,-40 L21,-40 L21,-28 L19,4 Q0,14 -18,4 Z', p.metal, 'tas', EDGE, 2.4); seam(c, 'M-19,-27 L20,-27', p.trim, 3.2); if (rear) { seam(c, 'M0,-26 L0,8 M-18,-10 L19,-10', dark(p.metal, 0.5), 2.2); return; } slit(c, 'M-11,-20 Q3,-28 17,-20 L16,6 L-9,6 Z'); eye(c, p, -3, -13); eye(c, p, 10, -13); for (const x of [-6, 0, 6, 12]) seam(c, `M${x},-23 L${x},8`, p.trim, 2.2); seam(c, 'M-10,-7 L16,-7 M-10,1 L15,1', p.trim, 2.2); },
  /* 6 Yarısı kırık miğfer, altında kemik */
  (c, p, rear) => { form(c, HELM, '#c9c0b4', 'tas', EDGE, 2.4); form(c, rear ? 'M-17,2 Q-22,-34 0,-37 L6,-26 L-1,-18 L7,-8 L1,8 Q-10,10 -17,2 Z' : 'M18,2 Q22,-35 0,-37 L-7,-27 L1,-20 L-4,-11 L3,-4 L0,9 Q10,10 18,2 Z', p.metal, 'celik', EDGE, 2.2); for (const [x, y, r] of [[-22, -30, 3.4], [-26, -18, 2.4], [-16, -42, 2.6]]) ink(c, `M${x - r},${y} L${x},${y - r} L${x + r},${y + 1} L${x - 0.5},${y + r} Z`, p.metal, EDGE, 1.4); if (rear) return; disc(c, -7, -15, 6, '#120b12', EDGE, 1.7); disc(c, -7, -15, 3, p.glow, null); disc(c, -7, -15, 1.3, p.core, null); slit(c, 'M5,-19 L17,-20 L15,-13 L6,-13 Z'); eye(c, p, 11, -16.4, 1.9); seam(c, 'M-12,-3 L-3,-3 M-10,-5 L-10,0 M-7,-5 L-7,0 M-4,-5 L-4,0', '#4a3f3c', 1.5); },
  /* 7 Kum saati yüz, ardında halka */
  (c, p, rear) => { at(c, 1, -16, () => { disc(c, 0, 0, 29, null, EDGE, 8); disc(c, 0, 0, 29, null, p.trim, 4); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; disc(c, Math.cos(a) * 29, Math.sin(a) * 29, i % 3 ? 2 : 4, i % 3 ? p.metal : p.glow, EDGE, 1.4); } }); form(c, HELM, p.metal, 'celik', EDGE, 2.4); if (rear) { seam(c, 'M0,-34 L0,6', p.trim, 2.6); return; } disc(c, 3, -15, 14.6, p.horn, EDGE, 2.2); ink(c, 'M-6,-26 L12,-26 L4.6,-15 L12,-4 L-6,-4 L1.4,-15 Z', '#161a18', EDGE, 1.6); ink(c, 'M-3,-24 L9,-24 L3,-17 Z M-4,-5.4 L10,-5.4 L3,-11 Z', p.glow, null); eye(c, p, -7, -15, 2); eye(c, p, 13, -15, 2); },
  /* 8 Peçe ve hilal taç */
  (c, p, rear) => { at(c, 1, -30, () => { form(c, 'M-24,-22 Q-34,4 0,10 Q34,4 24,-22 Q24,0 0,0 Q-24,0 -24,-22 Z', p.horn, 'celik', EDGE, 2.2); seam(c, 'M-25,-12 Q-22,5 0,6', '#ffffff', 1.4); }); form(c, 'M-17,6 Q-24,-36 1,-38 Q25,-36 19,6 L9,0 L1,10 L-8,0 Z', p.body, 'bez', EDGE, 2.2); if (rear) { seam(c, 'M1,-34 L1,4', p.glow, 1.8); return; } slit(c, 'M-10,-25 Q3,-34 16,-25 L14,-14 L-8,-14 Z'); eye(c, p, -3, -19); eye(c, p, 9, -19); form(c, 'M-11,-15 Q3,-20 17,-15 L13,2 L3,11 L-8,2 Z', p.cape, 'bez', EDGE, 1.9); seam(c, 'M-7,-10 Q3,-14 13,-10 M-5,-4 Q3,-8 11,-4', p.trim, 1.5); disc(c, 3, -31, 3, p.glow, EDGE, 1.4); },
  /* 9 Ağızsız porselen */
  (c, p, rear) => { form(c, 'M-20,10 Q-27,-38 1,-42 Q29,-38 22,10 L14,3 L9,14 L3,4 L-3,15 L-8,4 L-14,11 Z', p.cape, 'bez', EDGE, 2.2); if (rear) { seam(c, 'M-9,-32 L-11,4 M1,-38 L1,6 M10,-32 L12,4', p.gleam, 1.7); return; } form(c, 'M-10,-20 Q-9,-34 3,-34 Q16,-34 16,-20 Q15,-3 3,6 Q-9,-3 -10,-20 Z', '#ece8f2', 'ten', EDGE, 2); oval(c, -3, -18, 3.2, 5.4, '#06040c'); oval(c, 9.6, -18, 3.2, 5.4, '#06040c'); disc(c, -3, -17, 1.8, p.glow, null); disc(c, 9.6, -17, 1.8, p.glow, null); vein(c, 'M-3,-11 L-4,-2 M9.6,-11 L10.6,-2', p.glow, p.core, 0.9); seam(c, 'M3,-33 L0,-26 L5,-22', '#8d86a0', 1.5); },
  /* 10 Kara şövalye miğferi */
  (c, p, rear) => { form(c, HELM, p.metal, 'celik', EDGE, 2.4); shine(c, p); if (rear) { seam(c, 'M0,-36 L0,8 M-17,-14 L18,-14', p.trim, 2.4); return; } form(c, 'M-14,-24 L4,-19 L21,-24 L20,-8 L8,9 L-2,9 L-12,-6 Z', p.metal, 'celik', EDGE, 2.1); slit(c, 'M-9,-19 L3,-15 L17,-19 L15,-12 L5,-10 L4,6 L1,6 L0,-10 L-8,-12 Z'); eye(c, p, -3.4, -14.4, 2); eye(c, p, 11, -14.4, 2); seam(c, 'M-15,-25 L4,-20 L21,-25', p.trim, 2.6); }
];
/* Büyük bosslar: aynı çağın yüzünü kendi başlığı, halkası ya da maskesiyle taşırlar. */
const CROWN = {
  50(c, p, rear) { form(c, 'M-20,12 Q-22,-20 -7,-40 L2,-62 L9,-40 Q24,-20 21,12 L10,6 L1,16 L-9,6 Z', p.body, 'bez', EDGE, 2.4); chain(c, -16, 2, 17, 2, 9, 10, p.trim); if (rear) return; slit(c, 'M-10,-18 L-1,-15 L-2,-10 L-9,-12 Z'); slit(c, 'M6,-15 L15,-18 L14,-12 L7,-10 Z'); eye(c, p, -5, -13.8, 1.9); eye(c, p, 10, -13.8, 1.9); seam(c, 'M2,-46 L2,-26 M-4,-2 L8,-2', dark(p.body, 0.6), 1.8); },
  100(c, p, rear) { both(c, k => { form(k, 'M12,-28 Q42,-30 44,-62 Q30,-44 6,-42 Z', p.metal, 'tas', EDGE, 2.4); seam(k, 'M18,-32 Q34,-36 39,-50', p.trim, 2); }); FACES[0](c, p, rear); form(c, 'M-20,-30 L-24,-46 L-14,-39 L-9,-54 L0,-41 L9,-54 L15,-39 L25,-46 L21,-30 Q0,-40 -20,-30 Z', p.trim, 'celik', EDGE, 2.2); if (!rear) form(c, 'M-12,5 L-9,24 L-3,15 L2,32 L7,15 L13,24 L16,5 Q2,12 -12,5 Z', '#5a3a2a', 'bez', EDGE, 1.9); },
  150(c, p, rear) { form(c, 'M-20,12 Q-28,-36 2,-44 Q14,-54 24,-50 Q18,-42 22,-28 Q27,-8 21,12 L8,5 L0,14 L-9,5 Z', p.cape, 'bez', EDGE, 2.4); if (rear) { seam(c, 'M2,-42 L1,6', p.gleam, 2); return; } form(c, 'M-10,-20 Q-9,-33 3,-33 Q17,-33 17,-19 Q16,-2 4,6 Q-9,-2 -10,-20 Z', '#dff4fa', 'celik', EDGE, 2.1); vein(c, 'M9,-32 L4,-20 L11,-12 L6,4 M4,-20 L-9,-15', p.glow, '#ffffff', 1.5); seam(c, 'M-5,-24 L1,-29', '#ffffff', 2.2); },
  200(c, p, rear) { at(c, 1, -30, () => { for (let i = -3; i <= 3; i++) { c.save(); c.rotate(i * 0.36); form(c, `M-4.6,2 L-2,${-34 + Math.abs(i) * 5} L1,${-40 + Math.abs(i) * 6} L4.6,2 Z`, i % 2 ? p.glow : p.horn, 'celik', EDGE, 1.8); c.restore(); } }); form(c, 'M-15,14 Q-23,-32 1,-35 Q24,-32 18,14 L11,4 L-8,4 Z', '#e8f2f8', 'bez', EDGE, 2.2); if (rear) { seam(c, 'M-7,-28 L-9,8 M1,-32 L1,6 M8,-28 L11,8', '#9fbccc', 1.7); return; } form(c, 'M-8,-22 Q3,-30 14,-22 Q14,-4 4,4 Q-7,-3 -8,-22 Z', '#e4d6dc', 'ten', EDGE, 1.9); form(c, 'M-8,-22 Q3,-30 14,-22 L13,-12 L4,-15 L-7,-12 Z', p.horn, 'celik', EDGE, 1.7); eye(c, p, -2, -17.6, 2); eye(c, p, 9, -17.6, 2); seam(c, 'M1,-3 Q4,-1.6 7,-3', '#8a4a5e', 1.7); vein(c, 'M10,-12 L8,-6 L11,-1', p.glow, '#ffffff', 0.9); },
  250(c, p, rear) { both(c, k => { form(k, 'M14,-8 L18,-52 L30,-54 L31,-6 Z', p.metal, 'celik', EDGE, 2.2); seam(k, 'M16.6,-20 L30.6,-20 M17,-34 L30,-35', p.trim, 3); form(k, 'M18,-52 Q14,-66 24,-76 Q23,-66 31,-64 Q34,-58 30,-53 Z', p.glow, 'ten', EDGE, 1.9); ink(k, 'M21,-54 Q20,-62 25,-67 Q25,-60 28,-58 L27,-54 Z', p.core, null); }); FACES[2](c, p, rear); form(c, 'M-18,-26 Q0,-44 20,-26 Q0,-33 -18,-26 Z', p.leather, 'deri', EDGE, 2); },
  300(c, p, rear) { form(c, 'M-19,-20 Q-30,-46 -6,-54 Q4,-60 16,-52 Q32,-44 21,-20 Q0,-30 -19,-20 Z', '#e8d6b0', 'bez', EDGE, 2.4); seam(c, 'M-20,-34 Q-4,-50 16,-50 M-19,-26 Q2,-46 24,-38 M-10,-25 Q8,-38 24,-30', '#a8854e', 2); if (rear) { form(c, 'M-15,2 Q-18,-20 0,-24 Q18,-20 16,2 Q0,10 -15,2 Z', p.body, 'bez', EDGE, 2); return; } FACES[2](c, p, false); form(c, 'M-20,-24 Q-28,-46 -6,-54 Q4,-60 16,-52 Q30,-44 22,-24 Q0,-34 -20,-24 Z', '#e8d6b0', 'bez', EDGE, 2.2); seam(c, 'M-18,-32 Q0,-48 18,-48 M-14,-28 Q6,-42 24,-36', '#a8854e', 1.9); form(c, 'M2,-46 Q-8,-68 8,-84 Q6,-68 16,-60 Q14,-50 8,-44 Z', p.trim, 'bez', EDGE, 1.9); disc(c, 4, -40, 6, p.glow, EDGE, 2.2); disc(c, 3, -41.6, 2.4, p.core, null); form(c, 'M-10,4 Q-6,22 4,30 Q14,22 16,4 Q4,10 -10,4 Z', p.glow, 'ten', EDGE, 1.8); },
  350(c, p, rear) { both(c, k => { form(k, 'M10,-26 Q22,-50 50,-62 L42,-50 L52,-46 L41,-39 L48,-32 L34,-28 L36,-20 L14,-14 Z', pale(p.horn, 0.3), 'bez', EDGE, 2.2); seam(k, 'M18,-26 Q28,-42 42,-54 M18,-22 L42,-42 M18,-19 L34,-29', dark(p.horn, 0.3), 1.4); }); form(c, HELM, p.metal, 'celik', EDGE, 2.4); shine(c, p); if (rear) return; form(c, 'M2,-24 Q24,-22 30,-4 Q16,-10 4,-4 Z', p.trim, 'celik', EDGE, 2); slit(c, 'M-10,-22 L15,-20 L13,-12 L-8,-13 Z'); eye(c, p, -3, -17); eye(c, p, 9, -16.6); },
  400(c, p, rear) { form(c, 'M-19,-20 L-22,-56 L-12,-48 L-8,-68 L1,-54 L10,-68 L14,-48 L24,-56 L21,-20 Q0,-30 -19,-20 Z', p.glow, 'celik', EDGE, 2.4); seam(c, 'M-14,-26 L-15,-42 M1,-28 L1,-48 M15,-26 L17,-42', '#ffffff', 1.7); FACES[3](c, p, rear); form(c, 'M-20,-22 Q0,-34 22,-22 L21,-30 Q0,-42 -19,-30 Z', p.trim, 'celik', EDGE, 2); if (rear) return; form(c, 'M-8,2 Q-8,28 2,42 Q14,28 16,2 Q4,10 -8,2 Z', '#f2faff', 'bez', EDGE, 2); seam(c, 'M-2,8 Q-1,24 2,34 M8,8 Q8,22 4,32', '#a4c4d8', 1.6); },
  450(c, p, rear) { form(c, 'M-4,-34 Q-28,-62 -46,-40 Q-32,-42 -28,-30 Q-40,-32 -44,-18 Q-28,-26 -14,-24 Z', '#a83440', 'bez', EDGE, 2.4); seam(c, 'M-10,-32 Q-26,-46 -38,-42 M-12,-28 Q-26,-34 -36,-24', '#6a1a26', 1.7); FACES[4](c, p, rear); form(c, 'M-18,-38 L-23,-54 L-12,-47 L-6,-60 L1,-48 L8,-60 L14,-47 L25,-54 L20,-38 Z', p.trim, 'celik', EDGE, 2); disc(c, 1, -43, 3, p.glow, EDGE, 1.4); },
  500(c, p, rear) { both(c, k => { form(k, 'M16,-22 L16,-60 L20,-60 L20,-54 L25,-54 L25,-62 L30,-62 L30,-54 L35,-54 L35,-60 L39,-60 L38,-18 Q28,-12 16,-14 Z', p.metal, 'tas', EDGE, 2.5); seam(k, 'M17,-48 L38,-48', p.trim, 3); ink(k, 'M24,-42 Q27.5,-48 31,-42 L31,-30 L24,-30 Z', p.glow, EDGE, 1.7); ink(k, 'M26,-41 Q27.5,-44 29,-41 L29,-31 L26,-31 Z', p.core, null); }); FACES[4](c, p, rear); form(c, 'M-22,-36 Q0,-68 24,-36 L18,-34 Q0,-54 -17,-34 Z', p.trim, 'celik', EDGE, 2.2); at(c, 1, -52, () => { disc(c, 0, 0, 7, p.trim, EDGE, 2); disc(c, 0, -1, 3, p.glow, EDGE, 1.2); ink(c, 'M-1.4,0 L1.4,0 L2.4,4.6 L-2.4,4.6 Z', p.glow, null); }); },
  550(c, p, rear) { at(c, 0, -18, () => { for (let i = 0; i < 9; i++) if (i !== 3 && i !== 4) { c.save(); c.rotate(i * TAU / 9 - 0.6); form(c, 'M-5,-32 L-3,-46 L4,-44 L6,-32 Q0,-35 -5,-32 Z', p.metal, 'tas', EDGE, 1.9); c.restore(); } }); FACES[5](c, p, rear); form(c, 'M-12,-32 Q-18,-50 -4,-62 Q-6,-50 3,-52 Q4,-60 12,-64 Q9,-54 16,-48 Q19,-40 13,-32 Z', dark(p.metal, 0.4), 'bez', EDGE, 2); vein(c, 'M-6,-36 Q-9,-46 -4,-53 M6,-36 Q8,-46 10,-54', p.glow, p.core, 1.6); },
  600(c, p, rear) { form(c, 'M-34,18 L-34,-34 Q-32,-68 0,-70 Q34,-68 36,-34 L36,18 L26,18 L26,-32 Q24,-56 0,-58 Q-24,-56 -24,-32 L-24,18 Z', p.metal, 'tas', EDGE, 2.6); vein(c, 'M-29,8 L-30,-30 M31,8 L31,-20 L28,-34 M-12,-63 L4,-66', p.glow, p.core, 1.6); form(c, 'M-20,14 Q-24,-34 1,-44 Q26,-34 22,14 L10,6 L1,16 L-8,6 Z', p.body, 'bez', EDGE, 2.4); if (rear) return; slit(c, 'M-10,-22 Q3,-34 16,-22 Q17,-6 3,4 Q-10,-6 -10,-22 Z'); eye(c, p, -3, -17, 2.8, 0.55); eye(c, p, 10, -17, 2.8, 0.55); eye(c, p, 3.6, -25, 2.2, 1.2); },
  650(c, p, rear) { at(c, 1, -18, () => { disc(c, 0, 0, 40, null, EDGE, 10); disc(c, 0, 0, 40, null, p.trim, 5); rays(c, 12, 40, 50, 3.4, p.trim); vein(c, 'M0,-34 L0,-24 M0,34 L0,24 M34,0 L24,0 M-34,0 L-24,0', p.glow, p.core, 2); }); form(c, 'M-17,-40 L19,-40 L19,-34 Q17,-20 6,-14 Q17,-8 19,6 L19,12 L-17,12 L-17,6 Q-15,-8 -4,-14 Q-15,-20 -17,-34 Z', p.horn, 'celik', EDGE, 2.5); form(c, 'M-20,-45 L22,-45 L22,-37 L-20,-37 Z', p.trim, 'celik', EDGE, 2); form(c, 'M-20,8 L22,8 L22,16 L-20,16 Z', p.trim, 'celik', EDGE, 2); ink(c, 'M-11,-28 L13,-28 Q10,-20 1,-15 Q-8,-20 -11,-28 Z M-13,7 Q-10,-2 1,-6 Q12,-2 15,7 Z', p.glow, null); if (!rear) { eye(c, p, -5, -22, 2.4); eye(c, p, 7, -22, 2.4); } },
  700(c, p, rear) { form(c, 'M-26,10 Q-32,-34 -6,-42 L1,-36 L9,-42 Q34,-34 28,10 L14,4 L1,14 L-11,4 Z', p.cape, 'bez', EDGE, 2.4); if (rear) { seam(c, 'M1,-34 L1,8', p.trim, 2.4); return; } form(c, 'M-20,-19 Q-19,-32 -9,-32 Q1,-31 1,-17 Q0,-2 -9,5 Q-19,-3 -20,-19 Z', '#f0ecd8', 'ten', EDGE, 2.1); form(c, 'M3,-17 Q3,-31 13,-32 Q23,-32 24,-19 Q23,-3 13,5 Q4,-2 3,-17 Z', '#2c3830', 'celik', EDGE, 2.1); eye(c, p, -14, -17, 1.9, 0.9); eye(c, p, -5, -17, 1.9, 0.9); eye(c, p, 9, -17, 1.9, 0.9); eye(c, p, 18, -17, 1.9, 0.9); seam(c, 'M-13,-5 Q-9,-2 -5,-5', '#6a5a4a', 1.8); seam(c, 'M9,-3 Q13,-6 17,-3', p.glow, 1.8); vein(c, 'M2,-34 L2,6', p.glow, p.core, 1.6); },
  800(c, p, rear) { at(c, 1, -22, () => { rays(c, 16, 30, 48, 3.6, p.glow); disc(c, 0, 0, 33, '#12080f', p.horn, 3); disc(c, 0, 0, 29, null, p.glow, 1.4); }); form(c, HELM, dark(p.metal, 0.4), 'celik', EDGE, 2.4); shine(c, p); both(c, k => form(k, 'M12,-28 Q28,-30 24,-52 Q18,-40 6,-38 Z', p.horn, 'celik', EDGE, 2)); if (rear) return; slit(c, 'M-11,-21 L3,-16 L18,-21 L16,-13 L3,-9 L-9,-13 Z'); eye(c, p, -4, -15.6, 2.3); eye(c, p, 11, -15.6, 2.3); seam(c, 'M-15,-24 L3,-18 L20,-24', p.trim, 2.4); },
  850(c, p, rear) { at(c, 1, -20, () => { for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.42, x = Math.cos(a) * 38, y = Math.sin(a) * 38; oval(c, x, y, 5.4, 4, '#0a0c18', p.trim, 1.6); disc(c, x, y, 2, p.glow, null); } }); form(c, 'M-20,12 Q-27,-38 2,-46 Q30,-38 22,12 L12,4 L2,15 L-9,4 Z', p.cape, 'bez', EDGE, 2.4); if (rear) return; slit(c, 'M-12,-18 Q3,-38 18,-18 Q3,2 -12,-18 Z'); oval(c, 3, -18, 10, 8.6, '#eef2ff', EDGE, 1.7); disc(c, 4, -18, 6, p.glow, EDGE, 1.4); disc(c, 4, -18, 2.8, '#05060e', null); disc(c, 1.6, -20.6, 1.6, '#ffffff', null); seam(c, 'M-6,0 L12,0 M-3,-3 L-3,3 M3,-3 L3,3 M9,-3 L9,3', p.trim, 1.7); },
  900(c, p, rear) { at(c, 1, -20, () => { for (const [k, w] of [[1, 3], [0.72, 1.7]]) { c.save(); c.scale(k, k); c.rotate(0.4); ink(c, 'M0,-48 L42,-24 L42,24 L0,48 L-42,24 L-42,-24 Z', null, EDGE, w + 4); ink(c, 'M0,-48 L42,-24 L42,24 L0,48 L-42,24 L-42,-24 Z', null, p.trim, w); c.restore(); } vein(c, 'M0,-44 L0,-30 M38,-22 L26,-15 M-38,-22 L-26,-15', p.glow, p.core, 1.6); for (const [x, y] of [[18, -44], [-41, -22], [41, 4]]) { form(c, `M${x},${y - 7} L${x + 6},${y - 3} L${x + 6},${y + 4} L${x},${y + 8} L${x - 6},${y + 4} L${x - 6},${y - 3} Z`, p.metal, 'tas', EDGE, 1.7); } }); FACES[8](c, p, rear); form(c, 'M-8,-38 L1,-62 L10,-38 L1,-34 Z', p.metal, 'celik', EDGE, 2); disc(c, 1, -44, 3, p.glow, EDGE, 1.4); },
  950(c, p, rear) { both(c, k => { form(k, 'M10,-28 Q18,-54 40,-70 L36,-56 L46,-56 L36,-46 L42,-42 L30,-36 L32,-30 L14,-18 Z', '#f4f0fa', 'celik', EDGE, 2.2); seam(k, 'M16,-28 Q24,-48 34,-60 M18,-26 L38,-50 M18,-23 L34,-39', p.trim, 1.3); }); c.save(); FACES[9](c, { ...p, metal: '#e4e0ee' }, rear); c.restore(); form(c, 'M-4,-34 L-3,-64 L1,-74 L5,-64 L6,-34 Z', p.trim, 'celik', EDGE, 2); }
};
const head = (c, p, rear) => { if (CROWN[p.no]) { CROWN[p.no](c, p, rear); return; } HORNS[p.kind % 4](c, p); FACES[p.cag - 1](c, p, rear); if (p.kind % 2) place(c, p, CREST, 0, -36, 0.86); };
/* Büyük bossun omuzluğu iki katlıdır ve çağın süsünü iri taşır. */
const pad = (c, p) => { form(c, 'M-14,-11 Q0,-25 18,-15 Q27,0 22,19 L-10,15 Z', p.metal, 'celik', EDGE, 2.5); seam(c, 'M-13,2 Q4,-4 23,7', dark(p.metal, 0.6), 2.2); seam(c, 'M-11,11 Q5,9 21,15.4', p.trim, 2.4); if (p.no === 500) { form(c, 'M-10,-14 L-10,-30 L-4,-30 L-4,-24 L2,-24 L2,-32 L9,-32 L9,-24 L15,-23 L15,-29 L21,-27 L22,-10 Z', p.metal, 'tas', EDGE, 2.2); seam(c, 'M-10,-14 L22,-9', p.trim, 2.6); return; } place(c, p, SHOULDER, 3, -8, p.great ? 1.22 : 0.94); };

/* ==================== İSKELET ==================== */
const BUILD = {
  ince: { hip: -6.4, sh: 9.8, top: -17.4, neck: -20.2, jut: 0.8, arm: 11, fore: 11, thigh: 11.6, shin: 11.2, ankle: 2.2, hips: 3.6, stance: 7, stride: 7, thick: 0.98, pad: 0.94 }, '': { hip: -5.4, sh: 12.4, top: -17.6, neck: -20, jut: 1, arm: 11, fore: 11, thigh: 10.8, shin: 10.4, ankle: 2.2, hips: 4.6, stance: 8.4, stride: 6, thick: 1.22, pad: 1.08 },
  dev: { hip: -5, sh: 14, top: -18, neck: -19.8, jut: 1.4, arm: 11.4, fore: 11.4, thigh: 10.4, shin: 10, ankle: 2.2, hips: 5.4, stance: 9.4, stride: 5, thick: 1.48, pad: 1.26 }
};
const TORSO = [false, true].map(rear => fine([-44, -56, 90, 92], (c, p) => torso(c, p, rear))), HEAD = [false, true].map(rear => fine([-62, -94, 126, 142], (c, p) => head(c, p, rear))), PAD = fine([-28, -48, 74, 76], pad), FOOT = fine([-10, -8, 28, 18], paintFoot);
const LIMB = { upper: fine([-12, -10, 24, 36], (c, p) => SLEEVE[p.arm].upper(c, p)), fore: fine([-13, -12, 26, 42], (c, p) => SLEEVE[p.arm].fore(c, p)), thigh: fine([-12, -8, 24, 34], (c, p) => LEG[p.leg].thigh(c, p)), shank: fine([-12, -10, 24, 36], (c, p) => LEG[p.leg].shank(c, p)) };
/* Perde bossunun kısa örtüsü; büyük bossun yere değen, işlemeli pelerini. */
const RAG = lay => ({ at: [-2, -17], len: 28, w: [9, 11, 12, 11], hem: [0, 5, 1, 7, 0, 5, 1], folds: [[0.3, 'deep', 1.6, 1], [0.68, 'deep', 1.6, 1]], fill: 'cape', edge: null, trim: null, lay, weight: 1.2 });
const MANTLE = lay => ({ at: [-2, -18], len: 37, w: [11, 14, 17, 19, 20], hem: [0, 2.4, 0, 3, 0.4, 2.6, 0, 3, 0], folds: [[0.18, 'deep', 1.8, 1], [0.4, 'gleam', 1.2, 1], [0.6, 'deep', 1.8, 1], [0.82, 'deep', 1.6, 1]], fill: 'cape', edge: 'trim', trim: 'trim', lay, weight: 1.2 });
const orb = (g, a, flash, p) => { if (p.pull < 0.05) return; const q = g.globalAlpha; g.globalAlpha = q * p.pull * 0.45; g.fillStyle = a.pal.glow; g.beginPath(); g.arc(3, 0, 5 + p.pull * 5, 0, TAU); g.fill(); g.globalAlpha = q * p.pull; g.beginPath(); g.arc(3, 0, 2 + p.pull * 3.4, 0, TAU); g.fill(); g.fillStyle = a.pal.core; glint(g, 3, 0, 3 + p.pull * 9, p.clock * 3); g.globalAlpha = q; };
const rigs = new Map();
function rigOf(cfg) {
  const g = GREAT[cfg.no], size = g ? g[4] : cfg.r > 36 ? 'dev' : cfg.r < 30 ? 'ince' : '', key = size + (g ? 'b' : ''); let r = rigs.get(key);
  if (!r) rigs.set(key, r = Object.freeze({ b: BUILD[size], torso: TORSO, head: HEAD, pad: PAD, foot: FOOT, ...LIMB, spare: orb, over: true, cloth: g ? [[MANTLE(0)], [MANTLE(1)]] : [[RAG(0)], [RAG(1)]] })); return r;
}
const TIP = { balta: 48, topuz: 56, mizrak: 74, kilic: 68 };
/* Silah gerildikçe parlar, ucunda ışık toplanır. */
function wield(g, a, flash, p) {
  const look = a.e.cfg.look, kind = look?.silah || 'balta', i = GREAT[a.e.cfg.no]?.[3] ?? a.pal.kind % 3; stamp(g, a.e.cfg.no === 500 ? HEAVY.kapi[0] : HEAVY[kind][i], a.pal, flash);
  if (a.w > 0.25) { const q = g.globalAlpha, tip = a.e.cfg.no === 500 ? 62 : TIP[kind]; g.globalAlpha = q * (a.w - 0.25) * 1.2; g.fillStyle = a.pal.core; glint(g, tip, 0, 7 + a.w * 12, p.clock * 4); g.strokeStyle = a.pal.glow; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(14, 0); g.lineTo(tip, 0); g.stroke(); g.lineCap = 'butt'; g.globalAlpha = q; }
}

/* ==================== HAREKET ==================== */
/* Beklerken: balta ve topuz omuzda, mızrak dik, kılıç alçakta. */
const REST = { balta: [-2.25, -4, 9], topuz: [-2.25, -4, 9], mizrak: [-1.2, 11, 1], kilic: [0.42, 14, 0] };
function chiefMotion(e, w, clock) {
  const kind = e.move?.kind, on = e.state === 'strike', hit = on ? phase(e) : 0, back = e.state === 'recover' ? 1 - ease(phase(e) * 1.15) : 0, go = on ? ease(hit * 1.4) : back, shake = w > 0.7 ? Math.sin(clock * 44) * 0.35 * w : 0; reset(e.face); M.snap = on;
  if (e.state === 'diz') { const k = ease(phase(e)); M.own = true; M.kneel = k; M.sink = 2.1 * k; M.lean = 0.34 * k; M.nod = 0.4 * k; M.a = mix(-2.25, 0.9, k); M.out = mix(-4, 15, k); M.high = mix(9, -3, k); return; } // 500'ün sahnesi
  if (e.state === 'stagger') { M.own = true; M.a = 1.15; M.out = 12; M.lean = 0.3 + Math.sin(clock * 6) * 0.08; M.nod = 0.4; M.sink = 2.6; M.wide = 1.3; return; }
  if (!w && !on && back < 0.03) { const [a, out, high] = REST[e.cfg.look?.silah || 'balta']; M.own = true; M.a = a; M.out = out; M.high = high; return; }
  M.push = shake;
  if (kind === 'darbe' || kind === 'cark') {
    const half = kind === 'cark' ? 1.6 : e.move.half; if (w) { M.a = mix(0.4, half + 0.75, w); M.out = 12; M.high = 5 * w; M.lean = -0.24 * w; M.sink = 1.1 * w; M.push -= 4 * w; M.wide = 1 + 0.5 * w; return; }
    if (on && kind === 'cark') { M.aim = e.face + 2.3 - TAU * 1.25 * hit; M.out = 22; M.sink = 1; M.whirl = Math.sin(Math.PI * hit) + 0.4; M.wide = 1.6; return; }
    M.a = kind === 'cark' ? mix(0.6, 2.3 - TAU * 1.25, back) : on ? mix(half + 0.3, -half - 0.35, 1 - (1 - hit) ** 1.5) : -(half + 0.4) * back; M.out = 14 + 8 * go; M.lean = 0.36 * go; M.sink = 1.2 * go; M.push = 8 * go; M.wide = 1 + 0.8 * go; M.whirl = on ? 0.6 : 0; return;
  }
  if (kind === 'atla') { if (w) { M.own = true; M.a = mix(0.4, -1.9, w); M.out = 5; M.high = 20 * w; M.sink = 2.8 * w; M.lean = 0.24 * w; M.wide = 1 + 0.6 * w; return; } if (on) { M.own = true; M.a = mix(-2, 0.9, hit ** 3); M.out = mix(4, 18, hit ** 3); M.high = mix(22, 0, hit ** 3); M.lean = 0.2 + 0.2 * hit; M.whirl = 1.2; M.wide = 1.5; return; } M.own = true; M.a = 0.9 * back; M.out = 17; M.sink = 3 * back; M.lean = 0.5 * back; M.wide = 1 + 0.9 * back; return; }
  if (kind === 'halka') { M.own = true; if (w) { M.a = mix(0, -1.5, w); M.out = 6; M.high = 25 * w; M.lean = -0.18 * w; M.sink = 0.5 * w; M.wide = 1 + 0.4 * w; M.nod = -0.15 * w; return; } const k = on ? Math.min(1, hit * 8) : back; M.a = mix(-1.5, 1.25, k); M.out = 10; M.high = mix(25, 2, k); M.sink = 2.4 * k; M.lean = 0.42 * k; M.wide = 1 + 0.9 * k; return; }
  if (kind === 'yarik') { if (w) { M.a = -2.1 * w; M.out = 6; M.high = 20 * w; M.lean = -0.26 * w; M.sink = 0.6 * w; M.push -= 3 * w; M.wide = 1 + 0.4 * w; return; } M.a = on ? mix(-1.6, 0.12, Math.min(1, hit * 2.4)) : 0.12; M.out = 22 * go; M.lean = 0.52 * go; M.sink = 2 * go; M.push = 9 * go; M.wide = 1 + 1 * go; return; }
  if (kind === 'yaylim') { M.off = true; M.own = !w && !on; M.a = 2.5; M.out = 9; M.high = 4; M.ox = 14 * Math.max(w, go); M.oy = -13 - 3 * w; M.pull = Math.max(w, go); M.lean = -0.12 * w + 0.2 * go; M.wide = 1.2; return; }
  /* hamle ve yargi: silah geri çekilir, bütün gövde ardından uzanır. */
  M.out = on || back ? mix(13, 30, go) : mix(13, -9, w); M.lean = -0.26 * w + 0.5 * go; M.sink = 1.4 * w + 1.4 * go; M.push += -5 * w + 11 * go; M.wide = 1 + 0.5 * w + 1 * go; M.high = 4 * w + 2 * go; M.nod = 0.1 * w;
}
const arm = { pal: null, e: null, w: 0 };
/* Bossu yerel birimde çizer. x, y, k: dünyadaki yeri ve ölçeği (kumaş dünyada yaşar) */
export function chief(g, e, flash, x, y, k, clock) {
  const { cfg } = e, pal = palOf(cfg, e.rage), w = strain(e), great = !!GREAT[cfg.no]; chiefMotion(e, w, clock); if (e.flash > 0) { M.lean -= e.flash * 1.2; M.push -= e.flash * 14; }
  const p = pose(e, x, y, k, clock, 11, true, 0.05, -7.4); p.flash = flash; arm.pal = pal; arm.e = e; arm.w = w;
  if (e.rage && great) { const q = g.globalAlpha; g.globalAlpha = q * 0.5; flames(g, clock, dark(pal.glow, 0.5), pal.glow, 7, 20, 40); g.globalAlpha = q; } else if (great) rise(g, 0, 14, 6, 38, 46, clock, pal.glow, 1.1, 0, 0.5);
  figure(g, rigOf(cfg), pal, p, wield, arm); if (e.rage) rise(g, 0, 14, 7, 36, 58, clock, pal.core, 1.2);
}
/* Bossun yüzü ve omuzları: portreler aynı parçaları kullanır (portraits.js). */
export const chiefPal = palOf;
