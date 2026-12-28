/* ============================================================================
 * draw-enemy.js — Rakip ve bossların görünümü, hareketi ve saldırı uyarısı. Savaş ile
 * tanıtım kartı aynı çizimi kullanır. Durumu yalnızca okur.
 * Yerel birim draw-hero.js ile aynıdır: ayaklar y=17, gövde merkezi (0,0), baş (0,-16).
 * Yalnızca data.js, draw-kit.js ve draw-hero.js'i import eder.
 * ==========================================================================*/
import { ENEMIES, bossKit, dashTuning, isEnraged, lungeLength, slamRadius, slamWindup } from './data.js';
import { TAU, INK, TINT, ink, disc, oval, glow, halo, part, stamp, stampFlat, spriteOf, warm, warmFlat, warnArea, warnDisc, warnLines } from './draw-kit.js';
import { drawLegs } from './draw-hero.js';

const ART_SCALE = 1.22;
const SHADE = 'rgba(8,3,16,0.26)', LIGHT = 'rgba(255,255,255,0.3)', DARK = '#0e0816';
const BODY = 'M-10,-6 Q0,-10.4 10,-6 L11.6,8 Q0,14 -11.6,8 Z', BODY_SHADE = 'M3,-9 Q8,-8 10,-6 L11.6,8 Q7,11.6 2,12 Z';
const ROBE = 'M-9,-6 Q0,-10 9,-6 L14,17 Q10,14 7,18 Q3,14.6 0,18.4 Q-4,14.6 -7,18 Q-10,14 -14,17 Z';
const RAGS = 'M-9,-6 Q0,-10 9,-6 L12,8 L14,20 L8,14 L5,23 L1,15 L-3,24 L-6,14 L-12,20 L-11,7 Z';
const GOLD = '#f5c451';

/* ==================== PARÇA YARDIMCILARI ==================== */
const both = (c, paint) => { paint(c); c.save(); c.scale(-1, 1); paint(c); c.restore(); };
function trunk(c, col, belt, shape = BODY) { ink(c, shape, col); if (shape === BODY) ink(c, BODY_SHADE, SHADE, null); if (belt) ink(c, 'M-11.2,3.6 Q0,7.8 11.2,3.6 L11.5,7.4 Q0,11.8 -11.5,7.4 Z', belt, INK, 1.2); }
const head = (c, col, r = 9.4) => disc(c, 0, -16, r, col, INK);
function eyes(c, col, y = -15.4, w = 1.8, h = 2) { oval(c, -1.8, y, w, h, col); oval(c, 5.4, y, w, h, col); }
const shaft = (c, from, to, col, w = 3) => { c.beginPath(); c.moveTo(from, 0); c.lineTo(to, 0); c.strokeStyle = INK; c.lineWidth = w + 2.4; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke(); };
const LAUREL = 'M-10,-20 Q-13,-26 -9,-30 Q-8,-26 -6,-25 Q-7,-30 -3,-32 Q-3,-28 -1,-26 L2,-26 Q3,-30 5,-32 Q7,-29 6,-25 Q9,-26 10,-30 Q13,-26 10.4,-20 Q0,-25 -10,-20 Z';

/* pose: silahın tutuluşu (blade: savurur, spear: saplar, bow: gerer, staff: kaldırır, fists: yumruk/pençe).
 * legs: çizme rengi veya null (cübbeli/süzülen). hover: yerden süzülme. eye: parlayan göz rengi.
 * rim: koyu zeminde kaybolan rakibin kenar ışığı. */
const LOOKS = [
  { // 0 Piyade Haydut — bandana, deri yelek, paslı pala
    pose: 'blade', legs: '#4a3020', shards: ['#b05a46', '#6b4a2e'],
    torso(c) { trunk(c, '#8a4a38', '#3c2618'); ink(c, 'M-9.6,-5.6 L-3,-8 L-2,9 L-11,7.6 Z M9.6,-5.6 L3,-8 L2,9 L11,7.6 Z', '#6b4a2e', INK, 1.3); ink(c, 'M-9,-3 L7,7', null, '#c9a36a', 2); },
    head(c) { head(c, '#d9a37c'); eyes(c, DARK, -16.4, 1.6, 1.9); ink(c, 'M-4.6,-20 L0,-18.4 M8.6,-20 L4,-18.4', null, INK, 1.7); ink(c, 'M-9.4,-13.4 Q1,-10 9.6,-13.4 Q9,-5.6 1,-3 Q-8,-5.6 -9.4,-13.4 Z', '#c94f3c'); ink(c, 'M-10,-17 Q-10.6,-27 0,-27 Q10.6,-27 10,-17 Q0,-22.6 -10,-17 Z', '#c94f3c'); for (const [x, y] of [[-4, -23], [2, -24.4], [6, -21.6]]) disc(c, x, y, 1, '#ffe0c0'); ink(c, 'M-9,-19 L-17,-22 L-13,-17 L-17,-13 L-9,-15.6 Z', '#a83c2c', INK, 1.3); },
    rear(c) { head(c, '#5a3a24'); ink(c, 'M-10,-14 Q-10.6,-27 0,-27 Q10.6,-27 10,-14 Q0,-10 -10,-14 Z', '#c94f3c'); ink(c, 'M0,-15 L-6,-5 L-1,-8 L3,-3 L4,-13 Z', '#a83c2c', INK, 1.3); },
    weapon(c) { shaft(c, -6, 3, '#4a3020', 3.4); ink(c, 'M3,-5 L6,-5 L6,5 L3,5 Z', '#8d8378'); ink(c, 'M6,-3 Q18,-7 30,-13 Q32,-2 24,4 Q14,6 6,3.4 Z', '#b9aca0'); ink(c, 'M10,2 Q20,1 27,-6 M14,-3 L17,0 M20,-6 L22,-2', null, '#8a5a3c', 1.2); }
  },
  { // 1 Kızıl Okçu — sivri kızıl kapüşon, tüy, uzun yay
    pose: 'bow', legs: '#3b2320', shards: ['#d94848', '#7a1f1f'], bow: ['#8a5a30', '#f0d9b0'], eye: '#ffd36b',
    back(c) { ink(c, 'M-14,-14 L-5,-18 L2,4 L-7,7 Z', '#5a3520'); ink(c, 'M-13,-14 L-16,-24 M-10,-16 L-12,-26 M-7,-17 L-8,-27', null, '#e8d2a8', 1.8); ink(c, 'M-18,-26 L-15,-20 M-14,-28 L-11,-22 M-10,-29 L-7,-23', null, '#ff7a6a', 2.4); },
    torso(c) { trunk(c, '#b03535', '#3b2320'); ink(c, 'M9,-6 L-9,8', null, '#5a3520', 2.6); both(c, k => ink(k, 'M6,-8.6 Q14,-9 14,-1 Q9,-1.4 6.6,-3 Z', '#7a1f1f')); },
    head(c) { head(c, '#2a1414'); eyes(c, '#ffd36b', -14.6, 2.2, 1.5); ink(c, 'M11,-12 Q9.6,-20 1,-20 Q-7,-19.6 -6.8,-8 Q-3,-4.6 2,-4 Q-9,-1.4 -11.6,-10 Q-13.4,-26 -5,-30 Q-12,-38 -19,-39 Q-7,-44 3,-31 Q14,-26 11,-12 Z', '#d94848'); ink(c, 'M10.4,-14 Q9,-20.8 1,-20.8 Q-6.4,-20 -7,-10', null, '#ffb0a0', 1.2); ink(c, 'M2,-29 Q8,-44 20,-44 Q17,-32 6,-26 Z', '#ffe9c9'); ink(c, 'M4,-28 L16,-41', null, '#c94f3c', 1); },
    rear(c) { ink(c, 'M-11.4,-10 Q-13,-28 0,-32 Q13,-28 11.4,-10 Q5,-3 0,-3 Q-5,-3 -11.4,-10 Z', '#d94848'); ink(c, 'M0,-31 L0,-5', null, '#7a1f1f', 1.5); }
  },
  { // 2 Kalkanlı Muhafız — silindir miğfer, dev kalkan, mızrak
    pose: 'spear', legs: '#4c5a6e', shards: ['#6a7d96', '#c6d2e0'], eye: '#ffb45a',
    torso(c) { trunk(c, '#6a7d96', '#38465a'); ink(c, 'M-8,-3 Q0,1.6 8,-3', null, LIGHT, 1.4); both(c, k => ink(k, 'M5.6,-9.6 Q17,-12 17.6,1 Q11,4 6.6,-1 Z', '#92a4ba')); },
    head(c) { ink(c, 'M-9.8,-27 L10.2,-27 L10.8,-5.4 L-9.8,-5.4 Z', '#92a4ba'); ink(c, 'M4,-27 L10.2,-27 L10.8,-5.4 L5,-5.4 Z', SHADE, null); ink(c, 'M-10.4,-28.6 Q0,-33 10.8,-28.6 L10.8,-24.6 L-10.4,-24.6 Z', '#6a7d96'); ink(c, 'M-7,-18 L10.6,-18 L10.6,-14.6 L-7,-14.6 Z', DARK, INK, 1); oval(c, -1.6, -16.3, 1.9, 1.2, '#ffb45a'); oval(c, 6, -16.3, 1.9, 1.2, '#ffb45a'); ink(c, 'M2.2,-24 L2.2,-6', null, '#4c5a6e', 1.6); for (const [x, y] of [[-4, -11], [-4, -8.4], [7, -11], [7, -8.4]]) disc(c, x, y, 0.9, DARK); },
    rear(c) { ink(c, 'M-10,-28 Q0,-33 10,-28 L10.4,-5.4 L-10.4,-5.4 Z', '#7e91a8'); ink(c, 'M-10,-24 L10,-24 M0,-24 L0,-6', null, '#4c5a6e', 1.5); },
    weapon(c) { shaft(c, -20, 30, '#7a5a38', 2.8); ink(c, 'M29,-3.4 L34,-6 L47,0 L34,6 L29,3.4 Z', '#dbe6f2'); },
    off: { col: '#92a4ba', paint(c) { ink(c, 'M-11,-17 Q0,-21 11,-17 L11,10 Q8,18 0,22 Q-8,18 -11,10 Z', '#53667e'); ink(c, 'M-8,-14 Q0,-17.4 8,-14 L8,9 Q6,15 0,18 Q-6,15 -8,9 Z', '#8496ac', '#c6d2e0', 1.4); ink(c, 'M0,-10 L4.6,1 L0,12 L-4.6,1 Z', GOLD, INK, 1.2); } }
  },
  { // 3 Gölge Suikastçı — ninja sargısı, uzun atkı, çift hançer
    pose: 'blade', dual: true, legs: '#2a1740', shards: ['#6e3b9e', '#2a1740'], eye: '#e08bff', lean: 0.12, slim: 0.92,
    back(c) { ink(c, 'M-4,-9 Q-16,-13 -27,-6 Q-21,-4 -24,2 Q-14,-3 -4,-4 Z', '#b04ae0'); },
    torso(c) { trunk(c, '#3d2360', '#1b0f2e'); ink(c, 'M-8,-6 L7,8 M8,-6 L-7,8', null, '#8d58c4', 1.8); ink(c, 'M-9,-8 Q0,-3 9,-8 Q8,-12 0,-12 Q-8,-12 -9,-8 Z', '#b04ae0', INK, 1.3); },
    head(c) { head(c, '#3d2360'); ink(c, 'M-7,-19 L10,-19 L9.4,-13 L-6.6,-13 Z', '#0d0616', INK, 1); ink(c, 'M-4,-17.6 L1.4,-15 L-3,-14 Z M10,-17.6 L5,-15 L9,-14 Z', '#f0b8ff', null); ink(c, 'M-10,-22 Q0,-26 10,-22', null, '#8d58c4', 2.2); ink(c, 'M-4,-25 L-1,-32 L3,-25 Z', '#1b0f2e', INK, 1.3); },
    rear(c) { head(c, '#3d2360'); ink(c, 'M-10,-20 Q0,-16 10,-20 M-2,-17 L-8,-6 M1,-17 L5,-5', null, '#8d58c4', 2.2); },
    weapon(c) { shaft(c, -5, 2, '#1b0f2e', 3); ink(c, 'M2,-4 L4,-4 L4,4 L2,4 Z', '#b04ae0', INK, 1); ink(c, 'M4,-2.6 Q14,-4.6 22,0 Q13,3 4,2.6 Z', '#d6c4ee'); }
  },
  { // 4 Alev Büyücüsü — alev biçimli sivri şapka, kor sakal, ateş küreli asa
    pose: 'staff', legs: null, shards: ['#e86a24', '#7c2a0a'], orb: '#ff8a2a', eye: '#ffdd55',
    torso(c) { trunk(c, '#a8400f', null, ROBE); ink(c, 'M0,-8 L-3,18 L3,18 Z', '#ffb13d', INK, 1.2); ink(c, 'M-13,13 Q-9,9 -7,14 Q-4,9 0,14 Q4,9 7,14 Q10,9 13,13', null, '#ffdd55', 1.8); both(c, k => ink(k, 'M5,-8 Q15,-8 17,5 L10,6 Z', '#c9561a')); },
    head(c) { head(c, '#c98a5e'); eyes(c, '#ffdd55', -15.4, 1.7, 1.9); ink(c, 'M-5,-11.6 Q2,-14 9,-11.6 Q8,-6 5,-3 Q3,2 1,-2 Q-1,3 -2.6,-3 Q-5,-6 -5,-11.6 Z', '#ff8a2a'); ink(c, 'M-15,-19 Q0,-25 16,-19 Q14,-22 9,-23 Q8,-32 14,-38 Q6,-37 5,-43 Q-1,-38 -3,-44 Q-7,-32 -8,-23 Q-13,-22 -15,-19 Z', '#a8400f'); ink(c, 'M-8,-24 Q0,-27.6 9,-24', null, '#ffdd55', 2.4); },
    rear(c) { head(c, '#7c2a0a'); ink(c, 'M-15,-18 Q0,-12 15,-18 Q12,-22 9,-23 Q8,-34 1,-44 Q-7,-34 -8,-23 Q-13,-22 -15,-18 Z', '#a8400f'); ink(c, 'M-8,-23 Q0,-19.6 9,-23', null, '#ffdd55', 2.4); },
    weapon(c) { shaft(c, -15, 22, '#5a2c12'); ink(c, 'M20,-6 Q27,-10 30,-3 M20,6 Q27,10 30,3', null, INK, 4.6); ink(c, 'M20,-6 Q27,-10 30,-3 M20,6 Q27,10 30,3', null, '#8a4a1c', 2.4); disc(c, 27, 0, 5, '#ff8a2a', INK, 1.3); disc(c, 27.6, -1, 2.2, '#fff0a8'); }
  },
  { // 5 BOSS Arena Şampiyonu — tepelikli gladyatör miğferi, dev omuzluk, iki elli büyük kılıç
    pose: 'blade', legs: '#8a5a1c', shards: ['#c9972c', '#a82c2c'], eye: '#ffcf4a', cape: ['#a82c2c', '#f5c451', 22], aura: '#ffb52e',
    torso(c) { trunk(c, '#c08a5c', '#6b2a18'); ink(c, 'M-6,-3 Q-3,0 0,-3 Q3,0 6,-3 M0,-3 L0,4 M-5,2 L-1,2 M1,2 L5,2', null, '#8a5a38', 1.4); ink(c, 'M-9,-6 L10,5', null, '#6b3a1c', 3.4); ink(c, 'M-10,8 L-10,15 L-6,14 L-5,16 L-1,14 L2,16.4 L5,14 L10,15 L10,8 Z', '#8a3a24', INK, 1.4); ink(c, 'M5,-10 Q21,-16 22,-1 Q15,4 7,0 Z', '#e0b040'); ink(c, 'M8,-7 Q16,-10 19,-3 M9,-3 Q15,-5 18,0', null, '#8a5a1c', 1.4); ink(c, 'M12,-12 L15,-21 L18,-11 Z', '#fff0c0', INK, 1.3); ink(c, 'M-5,-9 Q-14,-11 -15,-2 Q-10,0 -7,-2 Z', '#e0b040'); },
    head(c) { ink(c, 'M-15,-15 Q-17,-41 2,-40 Q18,-40 13,-28 L6,-27 Q-9,-27 -11,-13 Z', '#d63a2c'); ink(c, 'M-12,-20 L-15,-22 M-11,-26 L-14,-30 M-7,-30 L-9,-35 M-1,-31 L-1,-38 M5,-30 L7,-37', null, '#8f1c14', 1.4); ink(c, 'M-10.6,-13 Q-12,-29 1,-29 Q12,-28 11,-15 L16,-12 L11,-10 L10,-4 L4.6,-3 L3.6,-9 L-3,-9 L-4,-4 L-9,-6 Z', '#e0b040'); ink(c, 'M-5,-18.6 L11,-18.6 L10,-13.4 L-4,-13.4 Z', DARK, INK, 1.1); oval(c, -0.4, -16, 2.2, 1.4, '#ffcf4a'); oval(c, 7, -16, 2.2, 1.4, '#ffcf4a'); ink(c, 'M3,-29 L3,-19', null, '#8a5a1c', 1.6); },
    rear(c) { ink(c, 'M-10.8,-12 Q-12,-29 0,-29 Q12,-29 10.8,-12 L7,-4 L-7,-4 Z', '#c9972c'); ink(c, 'M-4,-40 Q4,-43 5,-34 L4,-6 Q0,-2 -4,-6 Z', '#d63a2c'); },
    weapon(c) { shaft(c, -11, 4, '#6b2a18', 4); disc(c, -12, 0, 3, GOLD, INK, 1.2); ink(c, 'M3,-11 L8,-9 L8,9 L3,11 Z', '#e0b040'); ink(c, 'M8,-6.6 L44,-8 L54,0 L44,8 L8,6.6 Z', '#dfe5ea'); ink(c, 'M11,-1.6 L42,-2 L42,2 L11,1.6 Z', '#97a3ad', null); ink(c, 'M22,-7 L25,-4 M34,7.4 L37,4', null, INK, 1.2); }
  },
  { // 6 Kemik Mızrakçı — kafatası, kaburga gövde, kemik mızrak
    pose: 'spear', legs: '#cfc5ad', legW: 3.4, shards: ['#e6dcc6', '#8f866f'], eye: '#7dff9a', slim: 0.94,
    torso(c) { ink(c, 'M-8,-7 Q0,-10 8,-7 L7,8 Q0,12 -7,8 Z', '#241c26'); ink(c, 'M0,-8 L0,9', null, '#e6dcc6', 3); ink(c, 'M-8.6,-6 Q0,-2.4 8.6,-6 M-8,-2.6 Q0,1 8,-2.6 M-6.6,1 Q0,4 6.6,1', null, INK, 4.2); ink(c, 'M-8.6,-6 Q0,-2.4 8.6,-6 M-8,-2.6 Q0,1 8,-2.6 M-6.6,1 Q0,4 6.6,1', null, '#e6dcc6', 2.2); ink(c, 'M-7,6 Q0,11 7,6 L5,11 L1.6,9 L0,12 L-1.6,9 L-5,11 Z', '#d4cbb8', INK, 1.2); both(c, k => ink(k, 'M6,-9.4 Q14,-11 14.4,-3.6 Q9,-2 6,-5 Z', '#8f6a48')); },
    head(c) { ink(c, 'M-10,-17 Q-11,-28 1,-28 Q12,-28 11,-17 Q10.6,-12.6 8,-11 L8,-5.4 L-3.6,-5.4 L-4,-10.6 Q-9.4,-12 -10,-17 Z', '#efe6d2'); disc(c, -1.6, -17, 3.4, '#1a1220'); disc(c, 6.4, -17, 3.1, '#1a1220'); disc(c, -1.2, -16.6, 1.4, '#7dff9a'); disc(c, 6.6, -16.6, 1.3, '#7dff9a'); ink(c, 'M2,-13.4 L4,-13.4 L3,-11 Z', '#1a1220', null); ink(c, 'M-1,-9 L-1,-5.6 M2,-9 L2,-5.6 M5,-9 L5,-5.6', null, '#1a1220', 1.2); ink(c, 'M-6,-25 L-3,-21 L-5,-18', null, '#8f866f', 1.2); },
    rear(c) { ink(c, 'M-10,-15 Q-11,-28 0,-28 Q11,-28 10,-15 Q8,-8 4,-6 L-4,-6 Q-8,-8 -10,-15 Z', '#dcd2bc'); ink(c, 'M2,-27 L-1,-21 L3,-17', null, '#8f866f', 1.2); },
    weapon(c) { shaft(c, -22, 30, '#d4cbb8', 3); ink(c, 'M-4,-3 L-2,3 M8,-3 L10,3', null, '#8f6a48', 2.4); ink(c, 'M28,-3 L33,-9 L36,-4 L52,0 L36,4 L33,9 L28,3 Z', '#f6efdf'); }
  },
  { // 7 Zehir Simyacısı — gagalı veba maskesi, geniş şapka, zehir şişesi
    pose: 'staff', flask: true, legs: null, shards: ['#45a854', '#1f3a26'], orb: '#7dff6a', eye: '#b6ff5a',
    torso(c) { trunk(c, '#27452e', null, ROBE); ink(c, 'M0,-8 L0,17', null, '#14261a', 1.6); ink(c, 'M-10,-2 L9,7', null, '#6b4a2e', 2.6); for (const [x, y, k] of [[-6, 1.6, '#7dff6a'], [0, 4.6, '#ff9cf0'], [6, 7.4, '#7dff6a']]) ink(c, `M${x - 1.6},${y - 2} L${x + 1.6},${y - 2} L${x + 2},${y + 3} L${x - 2},${y + 3} Z`, k, INK, 1); both(c, k => ink(k, 'M4,-9 Q14,-9 16,3 L10,5 Z', '#345c3c')); },
    head(c) { head(c, '#2f3a30'); ink(c, 'M-3,-18 Q8,-22 11,-15 Q20,-12 25,-3 Q14,-6 7,-8 Q-2,-8 -3,-18 Z', '#c9b28a'); ink(c, 'M12,-12 L20,-6 M9,-9 L14,-7', null, '#7a6340', 1.2); disc(c, 4.6, -15.4, 3.8, '#5a4a30', INK, 1.3); disc(c, 4.6, -15.4, 2.4, '#b6ff5a'); ink(c, 'M-17,-20 Q0,-26 17,-20 Q14,-23.4 9,-24 L7,-35 L-7,-35 L-9,-24 Q-14,-23.4 -17,-20 Z', '#1f2a22'); ink(c, 'M-8.6,-26.4 L8.6,-26.4', null, '#7dff6a', 2.4); },
    rear(c) { head(c, '#27452e'); ink(c, 'M-17,-19 Q0,-14 17,-19 Q14,-23.4 9,-24 L7,-35 L-7,-35 L-9,-24 Q-14,-23.4 -17,-19 Z', '#1f2a22'); ink(c, 'M-8.6,-26 L8.6,-26', null, '#7dff6a', 2.4); },
    weapon(c) { ink(c, 'M2,-3 L9,-3 L13,-8 Q23,-10 24,0 Q23,10 13,8 L9,3 L2,3 Z', '#bdf5d0'); ink(c, 'M14,-1 L23,-2 Q22.6,8.4 13.6,6.6 L10.6,3 Z', '#59e04a', null); disc(c, 17, 3, 1.4, '#e8ffd8'); disc(c, 20, 0, 1, '#e8ffd8'); ink(c, 'M0,-3.4 L3,-3.4 L3,3.4 L0,3.4 Z', '#8a5a30', INK, 1.1); }
  },
  { // 8 Buz Cadısı — kristal taç, uzun beyaz saç, buz asası
    pose: 'staff', legs: null, shards: ['#8fe4ff', '#2b6f9c'], orb: '#9ff2ff', eye: '#d6fbff',
    back(c) { ink(c, 'M-8,-22 Q-20,-8 -15,12 Q-10,6 -8,10 Q-6,0 0,-4 Q8,2 9,10 Q12,4 15,8 Q17,-10 8,-22 Z', '#dff6ff'); },
    torso(c) { trunk(c, '#2f86b5', null, ROBE); ink(c, 'M0,-8 L-5,17.4 L0,18.4 L5,17.4 Z', '#bff0ff', INK, 1.2); ink(c, 'M-13,12 L-10,8 L-7,13 M13,12 L10,8 L7,13', null, '#dff6ff', 1.6); both(c, k => ink(k, 'M4,-9 L11,-17 L12,-9 L19,-10 L14,-2 L8,-1 Z', '#8fe4ff')); },
    head(c) { head(c, '#cfe9f7'); eyes(c, '#1a6fae', -15, 1.8, 2.4); ink(c, 'M0,-9.8 L4,-9.8', null, '#4a7fa8', 1.3); ink(c, 'M-10,-12 Q-12,-27 0,-27 Q12,-27 10.4,-14 Q8,-21 3,-21 Q-5,-22 -7,-13 L-8,-6 Z', '#eefaff'); ink(c, 'M-9,-23 L-13,-34 L-5,-28 L-3,-40 L2,-29 L7,-42 L8,-28 L15,-34 L10.4,-22 Q0,-27 -9,-23 Z', '#8fe4ff'); ink(c, 'M-3,-37 L-2,-28 M7,-39 L6,-28', null, '#ffffff', 1.1); },
    rear(c) { ink(c, 'M-10.4,-14 Q-12,-27 0,-27 Q12,-27 10.4,-14 Q13,2 8,10 Q3,4 0,10 Q-3,4 -8,10 Q-13,2 -10.4,-14 Z', '#eefaff'); ink(c, 'M-4,-22 Q-5,-6 -4,5 M4,-22 Q5,-6 4,5', null, '#a9d3e8', 1.3); ink(c, 'M-10,-22 L-14,-34 L-5,-28 L-1,-41 L4,-28 L14,-34 L10,-22 Q0,-18 -10,-22 Z', '#8fe4ff'); },
    weapon(c) { shaft(c, -15, 20, '#6fb4d6', 2.6); ink(c, 'M18,-3 L22,-11 L25,-4 L38,0 L25,4 L22,11 L18,3 Z', '#c9f6ff'); ink(c, 'M20,0 L34,0', null, '#ffffff', 1.4); }
  },
  { // 9 Çekiçli Dev — kel kafa, dişler, iri göbek, dev çekiç
    pose: 'blade', heavy: true, legs: '#4a3424', legW: 7, shards: ['#a5734e', '#5c4030'], wide: 1.12,
    torso(c) { ink(c, 'M-12,-7 Q0,-13 12,-7 Q19,4 13,12 Q0,18 -13,12 Q-19,4 -12,-7 Z', '#a5734e'); ink(c, 'M4,-10 Q10,-9 12,-7 Q19,4 13,12 Q8,15 3,15.4 Z', SHADE, null); ink(c, 'M-15,7 Q0,14 15,7 L14,14 L8,12 L5,17 L0,13 L-5,17 L-8,12 L-14,14 Z', '#5c4030'); ink(c, 'M-12,-6 L12,8', null, '#3a2618', 4); disc(c, 0, 1, 3, '#c6b08a', INK, 1.3); both(c, k => { ink(k, 'M7,-10 Q19,-14 20,-1 Q14,3 9,-2 Z', '#6b7480'); ink(k, 'M13,-12 L17,-20 L18.6,-10 Z', '#dfe5ea', INK, 1.2); }); },
    head(c) { ink(c, 'M-9,-15 Q-10,-26 1,-26 Q11,-26 10.6,-15 Q12,-6 2,-5 Q-8,-6 -9,-15 Z', '#b98058'); eyes(c, '#ffe9a0', -17, 1.7, 1.6); ink(c, 'M-6,-21 L1,-18 L9.6,-21', null, INK, 2.6); ink(c, 'M-4,-10.6 Q2,-13 9,-10.6 L8.4,-7 Q2,-5 -3.4,-7 Z', '#5a2a20', INK, 1.2); ink(c, 'M-3,-7.6 L-4,-14 L0,-9 Z M8,-7.6 L9.6,-14 L5,-9 Z', '#fff3d6', INK, 1.1); ink(c, 'M-9,-17 L-14,-20 L-10,-12 Z', '#b98058', INK, 1.4); ink(c, 'M4,-25 L8,-21', null, '#7a4a34', 1.6); },
    rear(c) { ink(c, 'M-10,-15 Q-10.6,-26 0,-26 Q10.6,-26 10,-15 Q9,-6 0,-5 Q-9,-6 -10,-15 Z', '#a5734e'); ink(c, 'M-7,-10 Q0,-7 7,-10 M-6,-7.6 Q0,-5 6,-7.6', null, '#7a4a34', 1.3); },
    weapon(c) { shaft(c, -14, 30, '#5c4030', 4.4); ink(c, 'M26,-16 L46,-16 L48,-12 L48,12 L46,16 L26,16 L24,12 L24,-12 Z', '#7d8794'); ink(c, 'M36,-16 L46,-16 L48,-12 L48,12 L46,16 L36,16 Z', SHADE, null); ink(c, 'M24,-7 L48,-7 M24,7 L48,7', null, '#c3cad2', 2.4); }
  },
  { // 10 Kan Vampiri — yüksek yaka, yarasa pelerin, solgun yüz, pençeler
    pose: 'fists', claw: '#ffd0d8', legs: '#1c0c14', shards: ['#9c193c', '#1c0c14'], eye: '#ff3050', slim: 0.95,
    back(c) { ink(c, 'M0,-10 Q-20,-24 -34,-12 Q-28,-8 -30,2 Q-23,0 -22,9 Q-15,5 -12,14 L0,6 L12,14 Q15,5 22,9 Q23,0 30,2 Q28,-8 34,-12 Q20,-24 0,-10 Z', '#4a0a1c'); ink(c, 'M-4,-8 L-30,-12 M-4,-4 L-26,2 M-4,0 L-18,8 M4,-8 L30,-12 M4,-4 L26,2 M4,0 L18,8', null, '#9c193c', 1.4); },
    torso(c) { trunk(c, '#1c0c14', '#5a0f24'); ink(c, 'M-4,-8 L0,6 L4,-8 Z', '#f2e4e6', INK, 1.1); ink(c, 'M-2.4,-6 L2.4,-6 L1,-2 L3,3 L0,6 L-3,3 L-1,-2 Z', '#d11a3e', INK, 1); both(c, k => ink(k, 'M3,-7 L14,-22 Q17,-10 11,-2 Z', '#9c193c')); },
    head(c) { head(c, '#ecdfe6', 9); ink(c, 'M-4.6,-17 L1,-15 L-3,-13.6 Z M9.6,-17 L4.4,-15 L8.4,-13.6 Z', '#ff3050', INK, 0.8); ink(c, 'M-1,-10 L8,-10', null, '#5a0f24', 1.4); ink(c, 'M0,-10 L1.2,-6.6 L2.4,-10 Z M5,-10 L6.2,-6.6 L7.4,-10 Z', '#ffffff', INK, 0.7); ink(c, 'M-9.6,-13 Q-13,-27 0,-28 Q12,-28 9.6,-15 Q8,-20 2,-23 Q-4,-19 -7,-19 Z', '#160a12'); ink(c, 'M-4,-25 Q2,-26 6,-23', null, '#6b3a56', 1.3); },
    rear(c) { head(c, '#160a12', 9.4); ink(c, 'M-12,-20 L-4,-6 L0,-9 L4,-6 L12,-20 Q15,-6 8,0 L-8,0 Q-15,-6 -12,-20 Z', '#9c193c'); }
  },
  { // 11 Yıldırım Rahibi — piskopos başlığı, elektrik halesi, yıldırım asası
    pose: 'staff', legs: null, shards: ['#3c8ce7', '#ffe066'], orb: '#ffe066', eye: '#c8ecff',
    back(c) { ink(c, 'M0,-42 L5,-34 L14,-37 L13,-28 L22,-25 L15,-18 L20,-10 L11,-9 L0,-3 L-11,-9 L-20,-10 L-15,-18 L-22,-25 L-13,-28 L-14,-37 L-5,-34 Z', '#ffe066'); disc(c, 0, -20, 14, '#1c3f7a', INK, 1.4); },
    torso(c) { trunk(c, '#e8eef8', null, ROBE); ink(c, 'M-4.6,-8.6 L4.6,-8.6 L6,18 L0,15 L-6,18 Z', '#2f6fc4', INK, 1.3); ink(c, 'M1.6,-5 L-2.6,3 L0.4,3 L-1.6,11 L3.4,1 L0.4,1 Z', '#ffe066', INK, 0.9); both(c, k => ink(k, 'M4,-9 Q15,-9 18,6 L10,7 Z', '#c9d8f0')); },
    head(c) { head(c, '#e2b48e'); eyes(c, '#2f6fc4', -14.6, 1.8, 1.8); ink(c, 'M-4.6,-18 L1,-16.6 M9,-18 L4.6,-16.6', null, '#e8eef8', 2); ink(c, 'M-4,-10.6 Q2,-12.6 8.6,-10.6 Q8,-1 2,3 Q-3.6,-1 -4,-10.6 Z', '#f4f7fc'); ink(c, 'M-10,-19 Q-10,-34 1,-42 Q12,-34 11,-19 Q0,-23 -10,-19 Z', '#e8eef8'); ink(c, 'M1,-41 L1,-22 M-9.6,-23.6 Q0,-27 10.6,-23.6', null, '#2f6fc4', 2.6); },
    rear(c) { head(c, '#e8eef8'); ink(c, 'M-10.4,-16 Q-11,-34 0,-42 Q11,-34 10.4,-16 Q0,-11 -10.4,-16 Z', '#d3dff2'); ink(c, 'M0,-41 L0,-14', null, '#2f6fc4', 2.6); },
    weapon(c) { shaft(c, -15, 22, '#b08a3a', 2.8); ink(c, 'M20,-5 L28,-13 L27,-5 L36,-6 L28,1 L33,9 L23,5 L20,5 Z', '#ffe066'); disc(c, 25, 0, 2.6, '#ffffff', '#3c8ce7', 1.3); }
  },
  { // 12 Obsidyen Golem — kaya bloklar, mor kristaller, taş yumruklar
    pose: 'fists', rock: '#2f2c3a', rim: '#9a93b8', heavy: true, legs: '#2a2734', legW: 8, shards: ['#4a4658', '#a46bff'], eye: '#c08bff', wide: 1.1,
    back(c) { ink(c, 'M-10,-8 L-22,-26 L-12,-20 L-10,-34 L-2,-18 Z M8,-8 L10,-30 L15,-19 L24,-24 L16,-8 Z', '#8a4dff'); ink(c, 'M-10,-28 L-6,-16 M11,-25 L12,-12', null, '#d9bfff', 1.3); },
    torso(c) { ink(c, 'M-13,-8 L-3,-13 L10,-11 L17,-2 L13,12 L2,16 L-12,12 L-17,1 Z', '#3c3947'); ink(c, 'M10,-11 L17,-2 L13,12 L2,16 L5,2 Z', SHADE, null); ink(c, 'M-13,-8 L-5,-2 L-17,1 M-5,-2 L-3,8 L-12,12 M-3,8 L2,16', null, '#5d596e', 1.3); ink(c, 'M-2,-5 L4,-8 L8,-1 L4,6 L-2,3 Z', '#a46bff', INK, 1.4); ink(c, 'M0,-3 L4,-5 L5,0 Z', '#ecdcff', null); ink(c, 'M8,-1 L14,-4 M4,6 L7,11 M-2,3 L-8,5', null, '#a46bff', 1.5); both(c, k => ink(k, 'M9,-10 L20,-16 L25,-6 L20,3 L11,1 Z', '#4a4658')); },
    head(c) { ink(c, 'M-9,-12 L-8,-22 L0,-26 L9,-23 L12,-14 L8,-7 L-4,-7 Z', '#4a4658'); ink(c, 'M9,-23 L12,-14 L8,-7 L4,-9 L5,-20 Z', SHADE, null); ink(c, 'M-6,-18 L11,-18 L10.6,-13.6 L-5.6,-13.6 Z', DARK, INK, 1); oval(c, -1, -15.8, 2.6, 1.5, '#c08bff'); oval(c, 6.6, -15.8, 2.6, 1.5, '#c08bff'); ink(c, 'M0,-26 L-2,-21 L2,-19', null, '#a46bff', 1.4); },
    rear(c) { ink(c, 'M-11,-13 L-9,-22 L0,-26 L9,-22 L11,-13 L7,-7 L-7,-7 Z', '#403c4d'); ink(c, 'M0,-26 L-2,-18 L4,-13 L1,-8', null, '#a46bff', 1.5); }
  },
  { // 13 BOSS Karanlık Lord — dört boynuzlu miğfer, dikenli omuzluk, rünlü kara kılıç
    pose: 'blade', legs: '#1a0c26', shards: ['#591d7a', '#c04dff'], eye: '#d94dff', cape: ['#2c0d40', '#a53cff', 27], aura: '#8b2be0',
    back(c) { ink(c, 'M-8,-6 L-26,-30 L-18,-24 L-20,-38 L-8,-20 Z M8,-6 L26,-30 L18,-24 L20,-38 L8,-20 Z', '#2c0d40'); },
    torso(c) { trunk(c, '#2a1238', '#0f0618'); ink(c, 'M-8,-6 L0,1 L8,-6 L6,4 L0,9 L-6,4 Z', '#591d7a'); ink(c, 'M0,-3 L3,1.6 L0,6 L-3,1.6 Z', '#e59bff', INK, 1.1); both(c, k => { ink(k, 'M5,-10 L11,-24 L14,-13 L23,-22 L22,-9 L28,-7 L21,2 Q12,4 7,-1 Z', '#3d1756'); ink(k, 'M9,-7 Q15,-10 20,-5 M10,-3 Q15,-5 19,-1', null, '#a53cff', 1.5); }); },
    head(c) { ink(c, 'M-7,-22 Q-20,-24 -18,-46 Q-12,-34 -3,-30 Z M8,-22 Q20,-24 20,-46 Q13,-34 4,-30 Z', '#e6d9c0'); ink(c, 'M-9,-16 Q-21,-14 -24,-26 Q-15,-23 -8,-23 Z M10,-16 Q21,-14 25,-26 Q16,-23 9,-23 Z', '#c4b594'); ink(c, 'M-11,-13 Q-12,-29 1,-29.6 Q13,-29 12,-14 L9,-3 L4.6,-7.6 L2,-1 L-1,-7.6 L-7,-3 Z', '#2f1340'); ink(c, 'M-6,-18.6 L1.4,-14.6 L-1,-12 L-5,-13.6 Z M12,-18.6 L4.6,-14.6 L6.6,-12 L10.6,-13.6 Z', '#f0a8ff', '#c04dff', 1.3); ink(c, 'M2,-29 L2,-17', null, '#a53cff', 1.8); },
    rear(c) { ink(c, 'M-7,-22 Q-20,-24 -18,-46 Q-12,-34 -3,-30 Z M7,-22 Q20,-24 18,-46 Q12,-34 3,-30 Z', '#d6c8a8'); ink(c, 'M-11.4,-12 Q-12,-29 0,-29.6 Q12,-29 11.4,-12 L6,-2 L-6,-2 Z', '#2a1238'); ink(c, 'M0,-29 L0,-5', null, '#a53cff', 1.8); },
    weapon(c) { shaft(c, -12, 4, '#0f0618', 4); disc(c, -13, 0, 3.2, '#c04dff', INK, 1.3); ink(c, 'M3,0 L-3,-14 L9,-8 L9,8 L-3,14 Z', '#591d7a'); ink(c, 'M9,-6 L16,-10 L20,-6 L34,-9 L38,-5 L56,0 L38,5 L34,9 L20,6 L16,10 L9,6 Z', '#24132f'); ink(c, 'M13,0 L48,0 M20,-3 L23,0 L20,3 M30,-4 L33,0 L30,4 M39,-3 L41.6,0 L39,3', null, '#d94dff', 1.8); }
  },
  { // 14 Lav İblisi — koç boynuzları, lav çatlakları, alev kuyruk, ateş pençeleri
    pose: 'fists', claw: '#ffcf4a', legs: '#5a1408', legW: 6, shards: ['#ff4d1c', '#3a0c06'], eye: '#ffe14d',
    back(c) { ink(c, 'M-4,6 Q-18,10 -24,-2 Q-26,-10 -20,-14 Q-23,-20 -17,-24 Q-17,-18 -13,-16 Q-10,-10 -16,-6 Q-14,2 -4,0 Z', '#ff8a2a'); ink(c, 'M-18,-8 Q-20,-13 -16,-18 Q-14,-13 -16,-8 Z', '#ffe14d', null); },
    torso(c) { ink(c, 'M-11,-7 Q0,-12 11,-7 Q14,3 9,11 Q0,15 -9,11 Q-14,3 -11,-7 Z', '#6e1a0a'); ink(c, 'M-7,-6 L-3,0 L-7,6 M6,-7 L2,-1 L6,6 M-3,0 L2,-1 L0,8', null, '#ff7a1f', 2.2); ink(c, 'M-3,0 L2,-1', null, '#ffe14d', 1.3); both(c, k => ink(k, 'M7,-9 L14,-18 L15,-10 L21,-9 L17,0 Q11,2 8,-2 Z', '#8a260f')); },
    head(c) { ink(c, 'M-6,-22 Q-22,-30 -23,-16 Q-22,-8 -14,-11 Q-18,-14 -17,-18 Q-13,-20 -7,-15 Z M8,-22 Q24,-30 25,-16 Q24,-8 16,-11 Q20,-14 19,-18 Q15,-20 9,-15 Z', '#3a0c06'); ink(c, 'M-10,-15 Q-10,-27 1,-27 Q12,-27 11.4,-15 Q11,-6 2,-3.6 Q-8,-6 -10,-15 Z', '#a8300f'); ink(c, 'M-5.6,-19 L1.4,-15.4 L-4,-13.6 Z M11,-19 L4.6,-15.4 L9.6,-13.6 Z', '#ffe14d', INK, 0.9); ink(c, 'M-4,-10.6 L9,-10.6 L7,-6 L-2,-6 Z', '#ffb03a', INK, 1.2); ink(c, 'M-2,-10.4 L-0.6,-7.6 L1,-10.4 L2.6,-7.6 L4.2,-10.4 L5.8,-7.6 L7.4,-10.4', null, '#3a0c06', 1.2); ink(c, 'M-3,-26 Q-2,-34 1,-30 Q3,-37 6,-26 Z', '#ff8a2a', INK, 1.3); },
    rear(c) { ink(c, 'M-6,-22 Q-22,-30 -23,-16 Q-22,-8 -14,-11 Q-18,-14 -17,-18 Q-13,-20 -7,-15 Z M6,-22 Q22,-30 23,-16 Q22,-8 14,-11 Q18,-14 17,-18 Q13,-20 7,-15 Z', '#3a0c06'); ink(c, 'M-10.6,-14 Q-11,-27 0,-27 Q11,-27 10.6,-14 Q8,-4 0,-3.6 Q-8,-4 -10.6,-14 Z', '#8a260f'); ink(c, 'M-4,-24 L0,-16 L-3,-8 M0,-16 L5,-12', null, '#ff7a1f', 1.8); }
  },
  { // 15 BOSS Kolezyum İmparatoru — defne tacı, mor-altın toga, kartal asa, güneş kalkan
    pose: 'spear', legs: '#c98f1e', shards: ['#e8b923', '#7a2a8a'], eye: '#fff0a0', cape: ['#6d1f86', '#ffd95a', 28], aura: '#ffd23e',
    back(c) { for (let i = -3; i <= 3; i++) { c.save(); c.rotate(i * 0.36); ink(c, 'M-3,-12 L-4.6,-42 L0,-49 L4.6,-42 L3,-12 Z', i % 2 ? '#c98f1e' : '#ffd95a', INK, 1.4); c.restore(); } },
    torso(c) { trunk(c, '#e8b923', '#7a2a8a'); ink(c, 'M-7,-4 Q-3,0 0,-4 Q3,0 7,-4 M-5,1.4 L5,1.4', null, '#a8741a', 1.6); ink(c, 'M-10,-7 Q2,-4 11,8 L7,14 Q-2,2 -12,0 Z', '#7a2a8a'); ink(c, 'M-10,8 L-11,16 L-6,14 L-4,17 L0,14 L4,17 L6,14 L11,16 L10,8 Z', '#8f2f24', INK, 1.4); disc(c, -7, -4, 3, '#ff4b5c', INK, 1.2); both(c, k => { ink(k, 'M5,-10 Q19,-17 24,-5 L20,2 Q12,4 7,-1 Z', '#ffd95a'); ink(k, 'M9,-7 Q16,-10 20,-4 M10,-3 Q15,-5 18,0', null, '#a8741a', 1.5); }); },
    head(c) { head(c, '#e2b083', 9.8); eyes(c, '#fff0a0', -16, 2, 1.7); ink(c, 'M-5,-20 L1,-18 M9.6,-20 L4,-18', null, '#5a4030', 2); ink(c, 'M-6,-12 Q2,-15 10,-12 Q10,-3 2,0 Q-6,-3 -6,-12 Z', '#e6e0d6'); ink(c, 'M-1,-10 L6,-10', null, '#7a4a38', 1.5); ink(c, 'M-10,-16 Q-12,-28 1,-28 Q12,-28 10.4,-17 Q6,-22 0,-21 Q-6,-22 -10,-16 Z', '#d8d0c4'); ink(c, LAUREL, '#ffd95a'); disc(c, 1, -25, 2.6, '#ff4b5c', INK, 1.1); },
    rear(c) { head(c, '#d8d0c4', 9.8); ink(c, 'M-10,-19 Q0,-14 10,-19 Q13,-26 9,-30 Q7,-24 0,-23 Q-7,-24 -9,-30 Q-13,-26 -10,-19 Z', '#ffd95a'); },
    weapon(c) { shaft(c, -24, 32, '#e8b923', 3.4); ink(c, 'M30,-4 Q28,-16 42,-20 Q38,-12 42,-7 L54,0 L42,7 Q38,12 42,20 Q28,16 30,4 Z', '#ffd95a'); disc(c, 36, 0, 3.6, '#ff4b5c', INK, 1.3); },
    off: { col: '#ffd95a', paint(c) { disc(c, 0, 0, 15, '#a8741a', INK, 1.8); disc(c, 0, 0, 12, '#ffd95a', INK, 1.2); ink(c, 'M0,-10 L3,-3 L10,0 L3,3 L0,10 L-3,3 L-10,0 L-3,-3 Z', '#8f2f24', INK, 1.1); disc(c, 0, 0, 3, '#fff3c0', INK, 1); } }
  },
  { // 16 Ruh Biçici — derin kapüşon, yırtık kefen, dev tırpan; ayakları yok
    pose: 'blade', legs: null, hover: 5, shards: ['#38d9a9', '#12352c'], eye: '#8dffdc', slim: 0.98,
    torso(c) { trunk(c, '#173d34', null, RAGS); ink(c, 'M-5,-6 L-4,10 M4,-6 L3,11', null, '#0d241e', 1.6); ink(c, 'M-8,-4 Q0,2 8,-4', null, '#38d9a9', 1.8); both(c, k => ink(k, 'M4,-9 Q15,-11 17,3 L13,1 L12,7 L8,3 Z', '#1f5145')); },
    head(c) { ink(c, 'M-11,-9 Q-14,-26 -2,-31 Q-8,-38 -15,-38 Q-3,-44 6,-31 Q16,-26 12,-10 Q8,-3 1,-2 Q-7,-3 -11,-9 Z', '#1f5145'); ink(c, 'M-7,-12 Q-6,-23 3,-23 Q11.6,-22 10,-11 Q7,-5 2,-4.6 Q-4,-5 -7,-12 Z', '#04100c', null); oval(c, -0.6, -14.6, 2.4, 2.8, '#8dffdc'); oval(c, 6.4, -14.6, 2.4, 2.8, '#8dffdc'); ink(c, 'M0,-8.6 L6,-8.6', null, '#38d9a9', 1.2); },
    rear(c) { ink(c, 'M-11.6,-9 Q-14,-28 0,-32 Q14,-28 11.6,-9 Q6,-1 0,-1 Q-6,-1 -11.6,-9 Z', '#1f5145'); ink(c, 'M0,-31 Q2,-16 0,-3', null, '#0d241e', 1.6); },
    weapon(c) { shaft(c, -20, 34, '#4a3a2e', 3); ink(c, 'M31,-3 Q38,-6 37,2 Q34,20 12,27 Q26,14 28,2 Z', '#d6fff2'); ink(c, 'M34,3 Q31,17 18,23', null, '#38d9a9', 1.6); }
  },
  { // 17 Kristal Okçu — kırık kristal miğfer, saydam zırh, kristal yay
    pose: 'bow', legs: '#2f6f86', shards: ['#66d9e8', '#e8fcff'], bow: ['#66d9e8', '#ffffff'], eye: '#ffffff',
    back(c) { ink(c, 'M-5,-10 L-19,-28 L-13,-12 L-25,-12 L-10,-2 Z', '#8feaf6'); ink(c, 'M-8,-12 L-16,-24 M-9,-7 L-20,-11', null, '#ffffff', 1.1); },
    torso(c) { ink(c, 'M-10,-6 L0,-11 L10,-6 L11,7 L0,14 L-11,7 Z', '#3fa9c0'); ink(c, 'M0,-11 L10,-6 L11,7 L0,14 L4,0 Z', SHADE, null); ink(c, 'M-10,-6 L-2,0 L0,-11 M-2,0 L0,14 M-2,0 L10,-6', null, '#d0f7ff', 1.3); both(c, k => ink(k, 'M5,-9 L15,-19 L16,-8 L20,-4 L11,0 Z', '#8feaf6')); },
    head(c) { ink(c, 'M-10,-13 L-9,-24 L1,-29 L11,-23 L11.6,-12 L4,-5 L-5,-6 Z', '#66d9e8'); ink(c, 'M1,-29 L11,-23 L11.6,-12 L4,-5 L5,-17 Z', SHADE, null); ink(c, 'M-6,-18 L11.4,-18.6 L10,-13 L-4,-13 Z', '#0e3440', INK, 1.1); ink(c, 'M-2,-16 L2,-15.4 M6,-15.4 L10,-16.4', null, '#ffffff', 2.2); ink(c, 'M-7,-24 L-15,-40 L-3,-28 L0,-45 L5,-28 L13,-38 L9,-23 Z', '#c4f6ff'); ink(c, 'M0,-41 L1,-29', null, '#ffffff', 1.2); },
    rear(c) { ink(c, 'M-11,-13 L-9,-24 L0,-29 L9,-24 L11,-13 L5,-5 L-5,-5 Z', '#55c4d4'); ink(c, 'M-7,-24 L-14,-39 L-3,-28 L0,-44 L3,-28 L14,-39 L7,-24 L0,-18 Z', '#c4f6ff'); }
  },
  { // 18 Fırtına Titanı — bulut omuzlar, şimşek taç, gök gürültüsü çekici
    pose: 'blade', heavy: true, legs: '#2b3f9c', legW: 8, shards: ['#4c6ef5', '#ffe066'], eye: '#fff7a8', wide: 1.1,
    back(c) { ink(c, 'M-24,0 Q-32,-8 -24,-16 Q-24,-26 -12,-24 Q-2,-32 8,-24 Q22,-28 24,-15 Q33,-9 24,1 Z', '#7f8fc9'); ink(c, 'M-20,-12 Q-14,-18 -8,-14 M6,-18 Q12,-22 18,-15', null, '#c3cdf0', 1.8); },
    torso(c) { ink(c, 'M-14,-8 Q0,-15 14,-8 L16,8 Q0,17 -16,8 Z', '#3a55c9'); ink(c, 'M4,-12 Q10,-11 14,-8 L16,8 Q9,12.6 3,13 Z', SHADE, null); ink(c, 'M3,-10 L-5,1 L0,1 L-3,11 L7,-2 L2,-2 L6,-10 Z', '#ffe066', INK, 1.3); both(c, k => { ink(k, 'M7,-11 Q21,-20 27,-6 Q24,4 12,2 Z', '#6d8bff'); ink(k, 'M12,-9 Q19,-12 23,-5', null, '#dbe4ff', 1.6); }); },
    head(c) { ink(c, 'M-10,-14 Q-10,-26 1,-26 Q12,-26 11,-14 L8,-6 L-6,-6 Z', '#5674ee'); ink(c, 'M-6,-19 L11,-19 L10,-14 L-5,-14 Z', '#0d1740', INK, 1.1); oval(c, -0.6, -16.5, 2.6, 1.6, '#fff7a8'); oval(c, 6.8, -16.5, 2.6, 1.6, '#fff7a8'); ink(c, 'M-6,-11 Q2,-13 10,-11 Q9,-2 2,3 Q-5,-2 -6,-11 Z', '#dbe4ff'); ink(c, 'M-10,-22 L-15,-34 L-8,-30 L-7,-42 L-1,-30 L4,-44 L6,-30 L15,-38 L11,-22 Q0,-27 -10,-22 Z', '#ffe066'); },
    rear(c) { ink(c, 'M-10.6,-14 Q-10,-26 0,-26 Q10,-26 10.6,-14 L7,-5 L-7,-5 Z', '#4a66dc'); ink(c, 'M-10.4,-21 L-15,-36 L-8,-30 L-4,-43 L1,-30 L7,-43 L8,-30 L15,-36 L10.4,-21 Q0,-17 -10.4,-21 Z', '#ffe066'); },
    weapon(c) { shaft(c, -12, 28, '#2b3f9c', 4.4); ink(c, 'M24,-15 L40,-18 L50,-9 L46,0 L50,9 L40,18 L24,15 L28,0 Z', '#8fa6ff'); ink(c, 'M40,-10 L31,1 L37,0 L33,10 L45,-2 L38,-1 Z', '#ffe066', INK, 1.2); }
  },
  { // 19 Kaos Büyücüsü — asimetrik soytarı başlığı, üçüncü göz, gözlü küre
    pose: 'staff', legs: null, hover: 3, shards: ['#d6336c', '#38d9e8'], orb: '#ff4fa0', eye: '#7dffea',
    torso(c) { trunk(c, '#8a1c4a', null, ROBE); ink(c, 'M-4,-8.6 L0,-9.4 L0,18.4 Q-4,14.6 -7,18 Z', '#1f8c9c', INK, 1.1); ink(c, 'M0,-9.4 L9,-6 L14,17 Q10,14 7,18 Q3,14.6 0,18.4 Z', SHADE, null); for (const y of [-2, 4, 10]) disc(c, 0, y, 1.8, '#ffe066', INK, 1); both(c, k => ink(k, 'M4,-9 L16,-13 L13,-6 L20,-2 L13,0 L15,7 L8,3 Z', '#d6336c')); },
    head(c) { head(c, '#f2e6f0'); oval(c, -1.8, -14.6, 2.2, 2.6, '#1a0a18'); oval(c, 5.8, -14.6, 2.2, 2.6, '#1a0a18'); disc(c, -1.4, -14.4, 1, '#7dffea'); disc(c, 6, -14.4, 1, '#7dffea'); ink(c, 'M-4,-10.6 Q2,-5 9,-11 Q2,-8.4 -4,-10.6 Z', '#d6336c', INK, 1.2); ink(c, 'M-10,-18 Q-8,-28 1,-27 Q-3,-40 -20,-36 Q-27,-32 -23,-24 Q-18,-30 -14,-26 Q-12,-22 -10,-18 Z', '#1f8c9c'); ink(c, 'M10.6,-18 Q10,-28 1,-27 Q6,-44 21,-41 Q29,-36 25,-27 Q20,-34 15,-28 Q12,-24 10.6,-18 Z', '#d6336c'); disc(c, -22, -22, 3, '#ffe066', INK, 1.2); disc(c, 25, -25, 3, '#ffe066', INK, 1.2); ink(c, 'M-3,-22.6 Q2,-27 7,-22.6 Q2,-18.6 -3,-22.6 Z', '#ffffff', INK, 1.2); disc(c, 2, -22.6, 1.6, '#d6336c'); },
    rear(c) { head(c, '#8a1c4a'); ink(c, 'M-10.4,-13 Q-10,-27 0,-27 L0,-8 Q-7,-8 -10.4,-13 Z M0,-27 Q-6,-42 -21,-37 Q-26,-32 -23,-24 Q-17,-31 -10,-20 Z', '#1f8c9c'); ink(c, 'M10.4,-13 Q10,-27 0,-27 L0,-8 Q7,-8 10.4,-13 Z M0,-27 Q6,-42 21,-37 Q26,-32 23,-24 Q17,-31 10,-20 Z', '#d6336c'); },
    weapon(c) { shaft(c, -14, 18, '#3a1030', 2.8); ink(c, 'M16,-4 Q18,-14 30,-13 Q22,-9 24,-5 M16,4 Q18,14 30,13 Q22,9 24,5', '#1f8c9c', INK, 1.4); disc(c, 26, 0, 6, '#f2e6f0', INK, 1.4); disc(c, 27, 0, 3.4, '#ff4fa0'); disc(c, 27.6, 0, 1.6, '#1a0a18'); }
  },
  { // 20 BOSS Ejder Şövalyesi — ejder başı miğfer, deri kanatlar, alevli balta
    pose: 'blade', legs: '#5a1414', shards: ['#c92a2a', '#ff9a3c'], eye: '#ffe14d', cape: ['#6b1212', '#ff9a3c', 20], aura: '#ff4a1c', wing: true,
    back(c) { both(c, k => { ink(k, 'M4,-8 Q18,-40 44,-44 Q36,-34 41,-23 Q32,-23 33,-11 Q24,-13 21,-1 Q12,-5 4,4 Z', '#7a1616'); ink(k, 'M6,-8 Q20,-32 41,-42 M8,-5 Q22,-20 38,-24 M8,-1 Q19,-9 31,-12', null, '#ff9a3c', 1.8); }); },
    torso(c) { trunk(c, '#a82020', '#3a0c0c'); for (const [x, y] of [[-6, -4], [0, -3], [6, -4], [-3, 0.4], [3, 0.4]]) ink(c, `M${x - 3.2},${y - 2} Q${x},${y + 4.4} ${x + 3.2},${y - 2}`, '#d63a2c', '#5a1010', 1.1); ink(c, 'M-10,8 L-12,16 L-4,15 L0,10 L4,15 L12,16 L10,8 Z', '#7a1616', INK, 1.4); both(c, k => { ink(k, 'M5,-10 L10,-23 L15,-14 L24,-20 L22,-8 L27,-4 L20,3 Q12,4 7,-1 Z', '#d63a2c'); ink(k, 'M9,-7 L18,-9 M10,-3 L19,-3', null, '#ff9a3c', 1.6); }); },
    head(c) { ink(c, 'M-5,-24 Q-18,-26 -25,-42 Q-10,-40 2,-30 Z M-8,-17 Q-19,-15 -27,-23 Q-15,-27 -5,-24 Z', '#f0dcc0'); ink(c, 'M-10.6,-9 Q-13,-30 1,-30.6 Q10,-30 13,-23 L25,-20 Q27,-15 21,-13 L12,-13 L22,-9 Q20,-4 11,-4 L4,-2 Q-6,-1 -10.6,-9 Z', '#c92a2a'); ink(c, 'M12,-13 L22,-9 Q20,-4 11,-4 L4,-2 L2,-9 Z', '#8f1c1c', INK, 1.2); ink(c, 'M22,-14 L20.6,-10.6 L19,-13.4 Z M17,-13.6 L15.6,-10.4 L14,-13.4 Z', '#ffffff', INK, 0.8); ink(c, 'M4,-23.6 L12,-20.6 L5,-18.4 Z', '#ffe14d', INK, 1.1); disc(c, 23, -18, 1.1, INK); ink(c, 'M-8,-27 L-6,-34 L-2,-30 L2,-37 L5,-30 L10,-33 L10,-27', '#ff9a3c', INK, 1.3); },
    rear(c) { ink(c, 'M-5,-24 Q-18,-26 -24,-43 Q-10,-40 0,-30 Q10,-40 24,-43 Q18,-26 5,-24 Z', '#f0dcc0'); ink(c, 'M-11.4,-10 Q-13,-30 0,-30.6 Q13,-30 11.4,-10 Q6,-1 0,-1 Q-6,-1 -11.4,-10 Z', '#a82020'); ink(c, 'M-3.6,-30 L0,-38 L3.6,-30 L0,-24 Z M-3.6,-21 L0,-28 L3.6,-21 L0,-15 Z M-3.6,-12 L0,-19 L3.6,-12 L0,-6 Z', '#ff9a3c', INK, 1.2); },
    weapon(c) { shaft(c, -20, 42, '#3a0c0c', 4); ink(c, 'M26,-4 Q24,-20 40,-26 Q56,-18 54,2 Q46,-6 42,-4 L42,4 Q38,12 28,14 Q32,8 26,4 Z', '#e8e2dc'); ink(c, 'M40,-22 Q51,-15 51,-3 M30,10 Q35,9 38,4', null, '#ff7a1f', 2.4); disc(c, 35, 0, 3.4, '#ffe14d', INK, 1.3); }
  },
  { // 21 Hiçlik Gezgini — yıldızlı boşluk yüz, portal halkası, kol bıçakları
    pose: 'blade', dual: true, legs: null, hover: 6, shards: ['#7950f2', '#0d0622'], eye: '#b7a4ff', slim: 0.98,
    back(c) { c.save(); c.translate(-2, -10); c.scale(0.8, 1); c.lineWidth = 6.6; c.strokeStyle = INK; c.beginPath(); c.arc(0, 0, 24, 0.5, TAU - 0.4); c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#9775fa'; c.stroke(); c.restore(); },
    torso(c) { trunk(c, '#1b1040', null, RAGS); for (const [x, y] of [[-5, 0], [3, 4], [-2, 9], [6, -2], [1, -4]]) disc(c, x, y, 0.9, '#cdbfff'); ink(c, 'M-8,-6 L0,3 L8,-6', null, '#9775fa', 2); both(c, k => ink(k, 'M4,-10 L14,-18 L20,-8 L16,-7 L18,2 L10,-1 Z', '#4527a0')); },
    head(c) { ink(c, 'M-11,-10 Q-13,-28 1,-30 Q14,-28 12,-10 L6,-3 L1,-6 L-5,-3 Z', '#4527a0'); ink(c, 'M-7,-13 Q-6,-24 2,-24.4 Q11,-24 9.6,-12 L2,-6.4 Z', '#05020f', '#9775fa', 1.3); for (const [x, y] of [[0, -20], [5, -17], [2, -11], [7, -20], [-3, -15]]) disc(c, x, y, 0.8, '#ffffff'); disc(c, 2.4, -15, 2.8, '#b7a4ff'); disc(c, 2.4, -15, 1.2, '#ffffff'); ink(c, 'M-6,-28 L-11,-37 L-1,-31 M7,-28 L14,-37 L3,-31', '#7950f2', INK, 1.3); },
    rear(c) { ink(c, 'M-11.6,-10 Q-13,-28 0,-30 Q13,-28 11.6,-10 L5,-2 L0,-5 L-5,-2 Z', '#4527a0'); ink(c, 'M-6,-28 L-12,-37 L0,-31 L12,-37 L6,-28 Z', '#7950f2', INK, 1.3); },
    weapon(c) { ink(c, 'M-4,-4 L6,-5 L6,5 L-4,4 Z', '#4527a0'); ink(c, 'M5,-4 L14,-8 L34,2 L16,3 L5,4 Z', '#cdbfff'); ink(c, 'M8,-1 L27,0.6', null, '#7950f2', 1.6); }
  },
  { // 22 Güneş Muhafızı — güneş kurslu miğfer, altın plaka, güneş kalkanı, mızrak
    pose: 'spear', heavy: true, legs: '#a8590a', legW: 6.4, shards: ['#f08c00', '#ffe9a0'], eye: '#ffffff', wide: 1.06,
    back(c) { ink(c, 'M0,-46 L4,-37 L12,-43 L12,-33 L22,-34 L17,-26 L26,-21 L17,-16 L20,-8 L-20,-8 L-17,-16 L-26,-21 L-17,-26 L-22,-34 L-12,-33 L-12,-43 L-4,-37 Z', '#ffc93c'); disc(c, 0, -21, 14, '#f08c00', INK, 1.4); },
    torso(c) { ink(c, 'M-12,-7 Q0,-13 12,-7 L13,8 Q0,16 -13,8 Z', '#e8960f'); ink(c, 'M4,-10.6 Q9,-9.6 12,-7 L13,8 Q8,12 3,12.6 Z', SHADE, null); disc(c, 0, -0.6, 4.6, '#fff3c0', INK, 1.4); for (let i = 0; i < 8; i++) { c.save(); c.translate(0, -0.6); c.rotate(i * TAU / 8); ink(c, 'M5.4,0 L9,0', null, '#fff3c0', 1.8); c.restore(); } both(c, k => { ink(k, 'M6,-11 Q20,-17 23,-3 Q16,4 9,0 Z', '#ffc93c'); ink(k, 'M10,-8 Q16,-11 20,-4', null, '#fff3c0', 1.6); }); },
    head(c) { ink(c, 'M-10.4,-12 Q-12,-28 1,-28 Q13,-28 11.6,-13 L9,-4 L2,-2 L-7,-4 Z', '#ffc93c'); ink(c, 'M5,-28 Q13,-26 11.6,-13 L9,-4 L5,-3 Z', SHADE, null); ink(c, 'M-6,-18 L11,-18 L8,-13.6 L3,-15 L-3,-13.6 Z', '#5a2c00', INK, 1.1); oval(c, -1.4, -16.4, 2, 1.1, '#ffffff'); oval(c, 6.8, -16.4, 2, 1.1, '#ffffff'); ink(c, 'M2.4,-28 L2.4,-19 M2.4,-13 L2.4,-3', null, '#a8590a', 1.7); ink(c, 'M-8,-24 Q2,-29 11,-24', null, '#fff3c0', 1.8); },
    rear(c) { ink(c, 'M-11,-12 Q-12,-28 0,-28 Q12,-28 11,-12 L7,-3 L-7,-3 Z', '#f0a814'); ink(c, 'M0,-28 L0,-4 M-10,-20 Q0,-16 10,-20', null, '#a8590a', 1.7); },
    weapon(c) { shaft(c, -20, 30, '#a8590a', 3.2); ink(c, 'M28,-4 L34,-11 L36,-5 L52,0 L36,5 L34,11 L28,4 Z', '#fff3c0'); disc(c, 32, 0, 2.6, '#ff7a00', INK, 1.1); },
    off: { col: '#ffc93c', paint(c) { for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * TAU / 12); ink(c, 'M12,-3.4 L20,0 L12,3.4 Z', '#ff9a1c', INK, 1.1); c.restore(); } disc(c, 0, 0, 14, '#ffc93c', INK, 1.7); disc(c, 0, 0, 9, '#fff3c0', '#e8960f', 1.6); disc(c, 0, 0, 3.6, '#ff7a00', INK, 1.1); } }
  },
  { // 23 BOSS Ebedi Kolezyum İlahı — ışık kanatları, üçlü hale, yüzen kılıçlar, ilahi asa-kılıç
    pose: 'blade', legs: null, hover: 5, shards: ['#ffd43b', '#ffffff'], eye: '#ffffff', cape: ['#f8f0dc', '#ffd43b', 26], aura: '#fff0a0', swords: 6,
    back(c) { both(c, k => { ink(k, 'M4,-8 Q12,-42 34,-52 Q31,-42 38,-36 Q32,-32 37,-24 Q29,-22 31,-13 Q22,-13 20,-4 Q12,-6 4,2 Z', '#fff7dc'); ink(k, 'M6,-10 Q16,-36 32,-48 M8,-7 Q20,-26 34,-34 M8,-4 Q20,-16 33,-22 M8,-1 Q18,-8 27,-12', null, '#ffd43b', 1.8); }); c.lineWidth = 6; c.strokeStyle = INK; c.beginPath(); c.arc(0, -20, 19, 0, TAU); c.stroke(); c.lineWidth = 3.2; c.strokeStyle = '#ffd43b'; c.stroke(); for (let i = 0; i < 12; i++) { c.save(); c.translate(0, -20); c.rotate(i * TAU / 12); ink(c, i % 3 ? 'M21,-1.6 L26,0 L21,1.6 Z' : 'M21,-2.6 L32,0 L21,2.6 Z', '#ffd43b', INK, 1.1); c.restore(); } },
    torso(c) { ink(c, 'M-10,-7 Q0,-12 10,-7 L13,10 L15,21 L8,16 L4,24 L0,17 L-4,24 L-8,16 L-15,21 L-13,10 Z', '#fff7dc'); ink(c, 'M4,-10 Q8,-9 10,-7 L13,10 L15,21 L8,16 L4,24 Z', 'rgba(180,120,20,0.25)', null); ink(c, 'M-9,-6 Q0,4 9,-6 L9,0 Q0,10 -9,0 Z', '#ffd43b'); disc(c, 0, 1, 3.8, '#7cf3ff', INK, 1.4); ink(c, 'M0,8 L0,18 M-6,8 L-8,15 M6,8 L8,15', null, '#e8a91c', 1.7); both(c, k => { ink(k, 'M5,-11 Q13,-26 27,-22 Q21,-16 25,-9 Q18,-9 17,0 Q10,2 7,-2 Z', '#ffd43b'); ink(k, 'M9,-9 Q14,-18 22,-19 M10,-5 Q15,-11 21,-12', null, '#fff7dc', 1.6); }); },
    head(c) { ink(c, 'M-10.6,-12 Q-12,-28 1,-28.6 Q13,-28 11.6,-13 L9,-4 L2,-1 L-7,-4 Z', '#fff7dc'); ink(c, 'M-6,-18.4 L1.4,-15.4 L-1,-13 L-5,-14 Z M11.6,-18.4 L4.6,-15.4 L6.8,-13 L10.4,-14 Z', '#7cf3ff', '#e8a91c', 1.3); ink(c, 'M3,-13 L3,-4 M-3,-8 Q3,-5 9,-8', null, '#e8a91c', 1.4); ink(c, 'M3,-24 L5.4,-20 L3,-16.6 L0.6,-20 Z', '#7cf3ff', INK, 1); ink(c, 'M-11,-21 L-15,-36 L-7,-29 L-4,-44 L2,-30 L8,-46 L9,-29 L17,-37 L12,-21 Q1,-26 -11,-21 Z', '#ffd43b'); ink(c, 'M-4,-40 L-3,-29 M8,-42 L7,-29', null, '#fff7dc', 1.2); },
    rear(c) { ink(c, 'M-11.4,-12 Q-12,-28 0,-28.6 Q12,-28 11.4,-12 L6,-2 L-6,-2 Z', '#f3e6c0'); ink(c, 'M-11,-20 L-15,-36 L-7,-29 L-3,-45 L2,-30 L7,-45 L8,-29 L15,-36 L11,-20 Q0,-16 -11,-20 Z', '#ffd43b'); },
    weapon(c) { shaft(c, -14, 5, '#e8a91c', 4); disc(c, -15, 0, 3.4, '#7cf3ff', INK, 1.3); ink(c, 'M4,0 Q-2,-14 14,-17 Q9,-9 12,-6 L12,6 Q9,9 14,17 Q-2,14 4,0 Z', '#ffd43b'); disc(c, 8, 0, 3, '#7cf3ff', INK, 1.1); ink(c, 'M12,-5.6 L46,-6 L60,0 L46,6 L12,5.6 Z', '#ffffff'); ink(c, 'M14,0 L52,0', null, '#7cf3ff', 2.6); }
  },
  { // 24 ARA BOSS Taş Avlu Muhafızı — mazgallı kule miğfer, örme taş gövde, kale kapısı kalkan, sütun topuz
    pose: 'blade', heavy: true, legs: '#565e6e', legW: 8, shards: ['#8f97a8', '#565e6e'], eye: '#ffb84a', aura: '#ffc06a', wide: 1.05,
    torso(c) { ink(c, 'M-14,-8 Q0,-14 14,-8 L15.4,9 Q0,16.4 -15.4,9 Z', '#8f97a8'); ink(c, 'M4,-11.6 Q10,-10.4 14,-8 L15.4,9 Q9,12.6 3,13.2 Z', SHADE, null); ink(c, 'M-14.4,-2.4 L14.4,-2.4 M-15,3.4 L15,3.4 M-6,-11 L-6,-2.4 M4,-11.6 L4,-2.4 M-11,-2.4 L-11,3.4 M-1,-2.4 L-1,3.4 M9,-2.4 L9,3.4 M-6,3.4 L-6,12.4 M5,3.4 L5,12.8', null, '#565e6e', 1.5); ink(c, 'M-13.6,-8 Q-10,-3.4 -7,-7.4 Q-4,-3.6 -1,-8.6 Q2,-6 4,-11.4 Q-6,-13 -13.6,-8 Z', '#6fa04e', INK, 1.1); ink(c, 'M-15,4.6 Q0,11 15,4.6 L15.4,8.4 Q0,15 -15.4,8.4 Z', '#5a3a22', INK, 1.2); disc(c, 0, 10, 3.2, '#ffc06a', INK, 1.2); both(c, k => { ink(k, 'M7,-10 L8.6,-20 L13,-20 L13.4,-16 L17,-16 L17.4,-20 L22.4,-20 L25,-4 Q17,4 10,0 Z', '#a7aebd'); ink(k, 'M10,-10 L23,-10 M16.4,-15.6 L16.4,-10 M13,-10 L13,-2 M20,-10 L20,-1.6', null, '#565e6e', 1.3); }); },
    head(c) { ink(c, 'M-10.4,-28 L11.6,-28 L11,-4 L-9.8,-4 Z', '#a7aebd'); ink(c, 'M5,-28 L11.6,-28 L11,-4 L5.4,-4 Z', SHADE, null); ink(c, 'M-10,-23.4 L11.4,-23.4 M-1,-28 L-1,-23.4', null, '#565e6e', 1.3); ink(c, 'M-13.4,-27 L-13.4,-39 L-7.4,-39 L-7.4,-34 L-2.6,-34 L-2.6,-39 L3.8,-39 L3.8,-34 L8.6,-34 L8.6,-39 L14.6,-39 L14.6,-27 Z', '#8f97a8'); ink(c, 'M-13,-31 L14,-31 M-5,-31 L-5,-27 M6,-31 L6,-27', null, '#565e6e', 1.2); ink(c, 'M-6.4,-20.4 L11.4,-20.4 L11.2,-14.8 L-6.4,-14.8 Z', DARK, INK, 1.2); oval(c, -1.4, -17.6, 2.5, 1.7, '#ffb84a'); oval(c, 6.8, -17.6, 2.5, 1.7, '#ffb84a'); ink(c, 'M-3.4,-4 L-3.4,-9 Q2.8,-14.4 9,-9 L9,-4 Z', '#2a2f3a', INK, 1.1); ink(c, 'M0,-11 L0,-4 M3,-11.8 L3,-4 M6,-11 L6,-4', null, '#ffc06a', 1.1); },
    rear(c) { ink(c, 'M-10.6,-28 L10.6,-28 L10.4,-4 L-10.4,-4 Z', '#8f97a8'); ink(c, 'M-10.4,-22 L10.4,-22 M-10.4,-16 L10.4,-16 M-10.4,-10 L10.4,-10 M-3,-28 L-3,-22 M4,-22 L4,-16 M-4,-16 L-4,-10 M3,-10 L3,-4', null, '#565e6e', 1.3); ink(c, 'M-14,-27 L-14,-39 L-8,-39 L-8,-34 L-3,-34 L-3,-39 L3,-39 L3,-34 L8,-34 L8,-39 L14,-39 L14,-27 Z', '#a7aebd'); ink(c, 'M-10,-8 Q-6,-12 -3,-8 Q0,-11 2,-4 L-10,-4 Z', '#6fa04e', INK, 1); },
    weapon(c) { shaft(c, -14, 22, '#5a3a22', 4.6); ink(c, 'M17,-7 L23,-7 L23,7 L17,7 Z', '#ffc06a'); ink(c, 'M23,-13 L29,-15 L29,-10.4 L45,-10.4 L45,-15 L52,-13 L52,13 L45,15 L45,10.4 L29,10.4 L29,15 L23,13 Z', '#a7aebd'); ink(c, 'M29,-10.4 L45,-10.4 L45,10.4 L29,10.4 Z', '#8f97a8', INK, 1.3); ink(c, 'M29,-4 L45,-4 M29,3.4 L45,3.4', null, '#565e6e', 1.6); ink(c, 'M45,-12 Q49,-8 45.6,-4 L52,-3 L52,-13 Z', '#6fa04e', INK, 1); },
    off: { col: '#8f97a8', paint(c) { ink(c, 'M-13,-14 L-13,-21 L-8,-21 L-8,-17.4 L-3,-17.4 L-3,-21 L3,-21 L3,-17.4 L8,-17.4 L8,-21 L13,-21 L13,14 Q0,23 -13,14 Z', '#8f97a8'); ink(c, 'M-8.6,13 L-8.6,-4 Q0,-15 8.6,-4 L8.6,13 Q0,18 -8.6,13 Z', '#5a3a22', INK, 1.4); ink(c, 'M-4.4,-8 L-4.4,15 M0,-9.4 L0,16 M4.4,-8 L4.4,15 M-8.6,0 L8.6,0 M-8.6,8 L8.6,8', null, '#ffc06a', 1.4); } }
  },
  { // 25 ARA BOSS Buzul Bekçisi — buz boynuzlu kürk başlık, donmuş sakal, buzul mızrak
    pose: 'spear', heavy: true, legs: '#2b5f86', legW: 7, shards: ['#7fdcff', '#e8fbff'], eye: '#ffffff', cape: ['#2b5f86', '#dff6ff', 27], aura: '#7fdcff', wide: 1.04,
    back(c) { both(c, k => { ink(k, 'M4,-6 L16,-32 L19,-15 L30,-27 L27,-8 L37,-9 L24,5 L8,6 Z', '#a9ecff'); ink(k, 'M8,-3 L16,-26 M14,0 L27,-20 M16,3 L31,-6', null, '#ffffff', 1.3); }); },
    torso(c) { trunk(c, '#3f7ea6', '#274e6e'); ink(c, 'M0,-7 L5,0 L0,8 L-5,0 Z', '#a9ecff', INK, 1.3); ink(c, 'M0,-7 L0,8 M-5,0 L5,0', null, '#ffffff', 1.1); ink(c, 'M-10,8 L-9,18 L-5,12 L-2,20 L1,12 L5,19 L7,12 L10,17 L10.6,8 Z', '#a9ecff', INK, 1.3); both(c, k => ink(k, 'M4,-10 Q8,-16 13,-14 Q19,-16 20,-10 Q25,-7 21,-2 Q21,3 15,1 Q11,3 7,-2 Z', '#eef9ff')); },
    head(c) { ink(c, 'M-7,-25 Q-22,-26 -22,-43 L-17,-36 L-16,-47 L-10,-35 Q-6,-31 -3,-28 Z M9,-25 Q24,-26 25,-43 L19,-36 L19,-47 L12,-35 Q8,-31 5,-28 Z', '#a9ecff'); ink(c, 'M-19,-37 Q-16,-30 -8,-27 M21,-37 Q18,-30 10,-27', null, '#ffffff', 1.3); ink(c, 'M-13,-9 Q-16,-16 -13,-20 Q-13,-28 -5,-29 Q1,-33 7,-29 Q15,-28 14,-20 Q17,-14 13,-8 Q10,-4 6,-5 L-6,-5 Q-11,-4 -13,-9 Z', '#eef9ff'); ink(c, 'M-7,-12 Q-8,-23 2.4,-23 Q12,-23 10.6,-12 Q9,-7 2,-7 Q-6,-7 -7,-12 Z', '#1b3f5c', INK, 1.2); ink(c, 'M-4.6,-18.6 L1,-16 L-3.6,-14 Z M10,-18.6 L4.6,-16 L9,-14 Z', '#ffffff', null); ink(c, 'M-6,-11 Q2,-14 10,-11 L8.6,-3 L6.4,-6 L4.6,2 L2,-4 L-0.6,3 L-2.4,-5 L-5,-2 Z', '#cdf4ff', INK, 1.3); },
    rear(c) { ink(c, 'M-7,-25 Q-22,-26 -23,-43 L-17,-36 L-16,-47 L-10,-35 Q-6,-31 -3,-28 Z M7,-25 Q22,-26 23,-43 L17,-36 L16,-47 L10,-35 Q6,-31 3,-28 Z', '#a9ecff'); ink(c, 'M-13,-9 Q-16,-16 -13,-20 Q-13,-29 -5,-30 Q0,-33 5,-30 Q13,-29 13,-20 Q16,-16 13,-9 Q8,-2 0,-3 Q-8,-2 -13,-9 Z', '#dff1fb'); ink(c, 'M-6,-26 Q-3,-18 -7,-10 M1,-28 Q3,-18 0,-8 M8,-24 Q8,-16 6,-9', null, '#9cc4dc', 1.4); },
    weapon(c) { shaft(c, -24, 26, '#5f8fae', 3.6); ink(c, 'M4,-3 L6,3 M11,-3 L13,3', null, '#dff6ff', 2.2); ink(c, 'M23,-4 L26,-15 L33,-6 L40,-11 L41,-5 L60,0 L41,5 L40,11 L33,6 L26,15 L23,4 Z', '#bff1ff'); ink(c, 'M27,0 L55,0 M31,-3 L39,-7', null, '#ffffff', 1.6); }
  },
  { // 26 ARA BOSS Kızıl Komutan — boynuzlu sorguçlu miğfer, sırtta sancaklar, çift kılıç
    pose: 'blade', dual: true, legs: '#4a0f1a', legW: 6, shards: ['#e0314b', '#2a1018'], eye: '#ffd36b', cape: ['#8f1226', '#ffb84a', 28], aura: '#ff3b55', lean: 0.08,
    back(c) { both(c, k => { ink(k, 'M5,-2 L17,-50', null, INK, 4.6); ink(k, 'M5,-2 L17,-50', null, '#c9972c', 2.4); ink(k, 'M16,-48 Q26,-52 38,-46 L33,-38 L38,-30 Q26,-34 12.4,-30 Z', '#e0314b', INK, 1.5); ink(k, 'M23,-46 L27,-40 L23,-34 L19,-40 Z', '#ffb84a', INK, 1); ink(k, 'M15,-50 L17.6,-55 L19.4,-49 Z', '#ffe9b0', INK, 1.1); }); },
    torso(c) { trunk(c, '#b51c36', '#2a1018'); ink(c, 'M-8,-6 L0,1 L8,-6 L8,-1 L0,7 L-8,-1 Z', '#ffb84a', INK, 1.3); ink(c, 'M-10.6,7.6 L-13,17 L-7,13 L-5,18 L0,13.6 L5,18 L7,13 L13,17 L10.6,7.6 Q0,12 -10.6,7.6 Z', '#6e1024', INK, 1.4); ink(c, 'M-8,10 L-9,15 M0,10.6 L0,13 M8,10 L9,15', null, '#ffb84a', 1.4); both(c, k => { ink(k, 'M5,-11 L17,-18 L25,-12 L21,-9 L24,-3 L17,-2 L16,4 Q10,3 6.4,-2 Z', '#d1263f'); ink(k, 'M9,-9 L20,-12 M10,-4 L18,-5', null, '#ffb84a', 1.7); }); },
    head(c) { ink(c, 'M-11,-20 Q-24,-34 -8,-45 Q8,-50 15,-41 Q7,-42 5,-34 L4,-26 Q-5,-28 -11,-20 Z', '#ff5a4a'); ink(c, 'M-8,-26 Q-13,-34 -4,-41 M-2,-28 Q-5,-36 4,-42', null, '#8f1226', 1.5); ink(c, 'M-7,-24 Q-17,-22 -21,-32 Q-12,-32 -5,-28 Z M11,-24 Q20,-22 25,-33 Q15,-33 8,-28 Z', '#ffe9b0'); ink(c, 'M-10.4,-12 Q-12,-28 1,-28.6 Q13,-28 11.6,-14 L10,-4 L6,-1.4 L4,-7 L0,-7 L-3,-1.6 L-8,-4 Z', '#c41f3a'); ink(c, 'M5.4,-28 Q13,-26 11.6,-14 L10,-4 L6,-1.4 L5,-7 Z', SHADE, null); ink(c, 'M-6.4,-19 L2.4,-15.6 L11.4,-19 L10.6,-13 L4,-11 L1,-11 L-5,-13 Z', DARK, INK, 1.1); ink(c, 'M-4.4,-16.8 L0.6,-14.6 L-3,-13.4 Z M10,-16.8 L5,-14.6 L8.8,-13.4 Z', '#ffd36b', null); ink(c, 'M2.4,-28.6 L2.4,-17', null, '#ffb84a', 2); },
    rear(c) { ink(c, 'M-7,-24 Q-17,-22 -22,-33 Q-12,-32 -5,-28 Z M7,-24 Q17,-22 22,-33 Q12,-32 5,-28 Z', '#ffe9b0'); ink(c, 'M-11,-12 Q-12,-28.6 0,-28.6 Q12,-28.6 11,-12 L8,-3 L-8,-3 Z', '#a81a32'); ink(c, 'M-4,-45 Q6,-48 6,-36 L5,-4 Q0,2 -5,-4 Z', '#ff5a4a'); ink(c, 'M0,-42 L0,-4', null, '#8f1226', 1.6); },
    weapon(c) { shaft(c, -9, 4, '#2a1018', 4); disc(c, -10, 0, 2.8, '#ffb84a', INK, 1.2); ink(c, 'M3,-10 L7,-7 L7,7 L3,10 L1,0 Z', '#ffb84a'); ink(c, 'M7,-4.6 Q28,-10 48,-14 Q44,2 28,6 Q16,7 7,5 Z', '#f3dfe2'); ink(c, 'M10,2.6 Q30,3 43,-9', null, '#e0314b', 2); }
  },
  { // 27 ARA BOSS Mahzen Gölgesi — çok gözlü karanlık, kopuk zincirler, uzun pençeler; ayakları yok
    pose: 'fists', legs: null, hover: 6, shards: ['#7a5cff', '#130a26'], eye: '#c9b6ff', aura: '#7a5cff', claw: '#d9ccff', wing: true,
    back(c) { both(c, k => { ink(k, 'M3,-8 Q18,-22 16,-44 Q27,-32 25,-18 Q34,-24 38,-36 Q42,-14 28,-3 Q36,-3 42,3 Q24,14 6,8 Z', '#1d1038'); ink(k, 'M8,-6 Q21,-20 20,-34 M12,-1 Q28,-10 35,-24 M12,4 Q26,6 34,3', null, '#5b3fd0', 1.7); }); },
    torso(c) { trunk(c, '#22123f', null, RAGS); ink(c, 'M-8,-5 Q0,3 8,-5', null, '#7a5cff', 2.2); for (const [x, y, r] of [[-4.6, 3, 2], [4, 5, 2.4], [-1, 9, 1.7]]) { oval(c, x, y, r * 1.5, r, '#c9b6ff'); disc(c, x, y, r * 0.5, '#130a26'); } for (const [x, y] of [[-12, -4], [-14, 0], [-13.4, 4.4], [12, -4], [14, 0], [13.4, 4.4]]) { c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#9aa0b8'; c.lineWidth = 1.5; c.stroke(); } both(c, k => ink(k, 'M4,-9 Q13,-18 21,-15 Q17,-11 20,-6 Q15,-6 14,1 L8,1 Z', '#321a5c')); },
    head(c) { ink(c, 'M-12,-8 Q-16,-22 -9,-31 Q-14,-39 -10,-48 Q-5,-40 -1,-34 Q2,-42 9,-49 Q10,-39 8,-32 Q17,-25 13,-9 Q10,-2 5,-5 L2,1 L-2,-5 Q-9,-1 -12,-8 Z', '#321a5c'); ink(c, 'M-8,-13 Q-8,-26 2,-26 Q12.4,-25 11,-12 Q8,-6 2,-6 Q-5,-6 -8,-13 Z', '#07030f', null); ink(c, 'M-5.6,-18 L1,-14.8 L-4,-12.6 Z M11,-18 L4.8,-14.8 L9.6,-12.6 Z', '#c9b6ff', null); ink(c, 'M0.4,-22.6 Q2.8,-25 5.2,-22.6 Q2.8,-20.2 0.4,-22.6 Z', '#ff6bd6', null); ink(c, 'M-3,-10 L-1.4,-7.8 L0.4,-10 L2.4,-7.6 L4.4,-10 L6.2,-7.8 L8,-10', null, '#7a5cff', 1.3); },
    rear(c) { ink(c, 'M-12.4,-8 Q-16,-24 -8,-32 Q-14,-39 -10,-48 Q-4,-40 0,-34 Q4,-40 10,-48 Q14,-39 8,-32 Q16,-24 12.4,-8 Q6,0 0,-2 Q-6,0 -12.4,-8 Z', '#2a164e'); ink(c, 'M0,-32 Q-3,-18 0,-4 M-7,-26 Q-9,-16 -6,-7 M7,-26 Q9,-16 6,-7', null, '#5b3fd0', 1.5); }
  },
  { // 28 ARA BOSS İlahi Muhafız — kılıç tüylü kanatlar, hale, kuleli miğfer, güneş mızrağı ve kule kalkan
    pose: 'spear', legs: '#d9a437', legW: 6, hover: 2, shards: ['#ffe08a', '#ffffff'], eye: '#7cf3ff', cape: ['#4f7fd6', '#ffe08a', 25], aura: '#ffe08a', wing: true,
    back(c) { both(c, k => { for (const [a, l] of [[-0.95, 44], [-0.62, 48], [-0.28, 44], [0.06, 36]]) { k.save(); k.translate(5, -8); k.rotate(a); ink(k, `M2,-4 L${l - 9},-4.6 L${l},0 L${l - 9},4.6 L2,4 Z`, '#ffffff', INK, 1.5); ink(k, `M5,0 L${l - 8},0`, null, '#e8a91c', 1.5); k.restore(); } }); c.lineWidth = 5.4; c.strokeStyle = INK; c.beginPath(); c.ellipse(1, -40, 15, 5, 0, 0, TAU); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#ffe08a'; c.stroke(); },
    torso(c) { trunk(c, '#fff4d6', '#d9a437'); ink(c, 'M-9,-6 L0,4 L9,-6 L9,-1 L0,10 L-9,-1 Z', '#4f7fd6', INK, 1.3); disc(c, 0, 0, 3.6, '#7cf3ff', INK, 1.3); ink(c, 'M-10.8,8 L-12.6,18 L-6,14.4 L0,19 L6,14.4 L12.6,18 L10.8,8 Q0,12.6 -10.8,8 Z', '#ffe08a', INK, 1.4); ink(c, 'M0,11.6 L0,17 M-7,10.6 L-8.6,15 M7,10.6 L8.6,15', null, '#b9791a', 1.4); both(c, k => { ink(k, 'M5,-11 Q13,-20 23,-15 L25,-5 Q18,3 8,0 Z', '#ffe08a'); ink(k, 'M9,-9 Q15,-14 21,-11 M11,-4 Q16,-7 21,-5', null, '#fff7dc', 1.7); }); },
    head(c) { ink(c, 'M-10.4,-12 Q-12,-28 1,-28.6 Q13,-28 11.6,-13 L9.4,-3 L2.4,-0.6 L-7,-3 Z', '#fff4d6'); ink(c, 'M5,-28.4 Q13,-27 11.6,-13 L9.4,-3 L4,-1.2 Z', SHADE, null); ink(c, 'M-11,-20 Q1,-25.6 12,-20 L11.6,-15.8 Q1,-21 -10.8,-15.8 Z', '#ffe08a', INK, 1.3); ink(c, 'M-6,-15.6 L1.6,-13.6 L0,-11 L-5,-11.8 Z M11.4,-15.6 L4.4,-13.6 L6,-11 L10.4,-11.8 Z', '#7cf3ff', INK, 1); ink(c, 'M2.8,-12 L2.8,-2.4', null, '#b9791a', 1.6); ink(c, 'M-2,-24 L1.4,-36 L4.8,-24 L1.4,-20 Z', '#4f7fd6', INK, 1.3); ink(c, 'M-10,-22 L-20,-33 L-6,-28 Z M11,-22 L22,-33 L8,-28 Z', '#ffe08a', INK, 1.3); },
    rear(c) { ink(c, 'M-10,-22 L-21,-33 L-6,-28 Z M10,-22 L21,-33 L6,-28 Z', '#ffe08a', INK, 1.3); ink(c, 'M-11.2,-12 Q-12,-28.6 0,-28.6 Q12,-28.6 11.2,-12 L7,-2 L-7,-2 Z', '#f0e2bc'); ink(c, 'M-11.4,-18 Q0,-13 11.4,-18 M0,-28 L0,-3', null, '#b9791a', 1.8); },
    weapon(c) { shaft(c, -26, 30, '#d9a437', 3.4); disc(c, 29, 0, 6.6, '#ffe08a', INK, 1.4); for (const a of [-1.9, -1.1, 1.1, 1.9]) { c.save(); c.translate(29, 0); c.rotate(a); ink(c, 'M6,-2.4 L13,0 L6,2.4 Z', '#ffc93c', INK, 1.1); c.restore(); } ink(c, 'M35,-5 L41,-7 L61,0 L41,7 L35,5 Z', '#ffffff'); ink(c, 'M37,0 L55,0', null, '#7cf3ff', 2); disc(c, 29, 0, 2.8, '#7cf3ff', INK, 1); },
    off: { col: '#ffe08a', paint(c) { ink(c, 'M0,-23 L12,-17 L13,8 Q8,18 0,23 Q-8,18 -13,8 L-12,-17 Z', '#ffe08a'); ink(c, 'M0,-18.6 L8.8,-14 L9.6,7 Q6,14 0,18 Q-6,14 -9.6,7 L-8.8,-14 Z', '#fff4d6', '#b9791a', 1.4); ink(c, 'M0,-14 L3,-4 L9,-1 L3,2 L0,13 L-3,2 L-9,-1 L-3,-4 Z', '#4f7fd6', INK, 1.2); disc(c, 0, -1, 2.8, '#7cf3ff', INK, 1.1); } }
  }
];

const BOX = { torso: [-34, -32, 68, 58], head: [-36, -56, 72, 64], rear: [-36, -56, 72, 64], weapon: [-28, -30, 92, 62], back: [-52, -56, 104, 74], off: [-23, -24, 46, 50] };
const PARTS = LOOKS.map(L => {
  const p = {};
  for (const k of ['torso', 'head', 'rear', 'weapon', 'back']) p[k] = L[k] ? part(BOX[k], L[k], undefined, L.rim) : null;
  p.off = L.off ? part(BOX.off, L.off.paint) : null;
  return p;
});
/* Yayın gövdesi ve oku ortak biçimdedir; rengi okçudan gelir. */
for (const [i, L] of LOOKS.entries()) if (L.bow) PARTS[i].weapon = part(BOX.weapon, c => { ink(c, 'M-4,-20 Q12,-14 8,0 Q12,14 -4,20', null, INK, 6); ink(c, 'M-4,-20 Q12,-14 8,0 Q12,14 -4,20', null, L.bow[0], 3.2); ink(c, 'M7,-4 L10,-4 L10,4 L7,4 Z', L.bow[1], INK, 1); });

/* Sade ayarda gövde tek görüntüdür: sırt, gövde, baş (dönükken gövde, sırt, arkadan baş). Kenar ışığı bütün siluetin çevresindedir. */
for (const [i, L] of LOOKS.entries()) {
  const wide = (L.wide || 1) * (L.slim || 1), box = [-60 * wide, -66, 120 * wide, 92];
  const paint = order => c => { c.scale(wide, 1); for (const k of order) if (L[k]) { c.save(); L[k](c); c.restore(); } };
  PARTS[i].front = part(box, paint(['back', 'torso', 'head']), undefined, L.rim);
  PARTS[i].behind = part(box, paint(['torso', 'back', 'rear']), undefined, L.rim);
}
const FROST = part([-18, 6, 36, 16], c => { for (let i = 0; i < 4; i++) { c.save(); c.translate(-12 + i * 8, 15 + (i % 2) * 3); ink(c, 'M-3,2 L0,-7 L3,2 Z', '#b9f3ff', '#2b8fb5', 1); c.restore(); } });
const SWORD = part([-8, -16, 16, 34], c => { ink(c, 'M0,16 L-3,6 L-3,-10 L3,-10 L3,6 Z', '#ffffff', '#e8a91c', 1.5); ink(c, 'M-6,-10 L6,-10 L6,-13 L-6,-13 Z', '#ffd43b', INK, 1); });

export const enemyShards = id => LOOKS[id].shards;
/* Yenilince parçalanacak görüntü. Vektör çizimde (res 0) hazır görüntü olmadığı için küçük bir kopya üretilir. */
export function enemySprite(id, res) { return spriteOf(PARTS[id].torso, Math.max(2, res)); }
/* Rakibin görüntülerini doğmadan önce sıraya alır. frozen: Zaman Dondurma kullanılabilir. */
export function warmEnemy(id, v, frozen) {
  const p = PARTS[id], L = LOOKS[id], scale = ENEMIES[id].r / 16 * ART_SCALE, res = v.res(scale);
  for (const tint of frozen ? [TINT.frozen, TINT.flash, TINT.none] : [TINT.flash, TINT.none]) {
    warm(p.weapon, res, tint);
    if (v.body) for (const k of ['back', 'rear', 'head', 'torso']) { warm(p[k], res, tint); warmFlat(p[k], v, scale, tint); }
    else { warmFlat(p.behind, v, scale, tint); warmFlat(p.front, v, scale, tint); }
  }
  warm(p.off, res);
  if (v.body && L.rim) for (const k of ['back', 'rear', 'head', 'torso']) warm(p[k], res, TINT.rim);
  warm(p.torso, 2); // yenilince parçalanan görüntü
}

/* ==================== SALDIRI HAZIRLIĞI ==================== */
export const SHOT_AIM = 0.5;   // atıştan önce nişanın göründüğü süre; atış aralığını değiştirmez
const RING_AIM = 0.55;         // boss mermi halkasından önceki uyarı
const NEAR = 62;               // yakın dövüşçünün silahını kaldırdığı mesafe
/* Parlama süresinin sonu çizilmez: kalabalıkta art arda vurulan rakipler beyaz lekeye dönüşmesin. */
export const FLASH_FLOOR = 0.045;
export const STRIKE = 0.24;    // vuruş pozunun süresi (en.atk buradan geriye sayar)

/* 0…1: hamleye ne kadar kaldı. Yalnızca var olan sayaçlardan okunur. */
function windupOf(en, d) {
  if (en.stun > 0) return 0;
  if (en.phase === 'windup') return 1 - Math.max(0, en.phaseT) / dashTuning(en).windup;
  if (en.phase !== 'stalk' || en.ai === 'dasher') return 0;
  if (en.ai === 'ranged' || en.ai === 'mage') return en.cd < SHOT_AIM ? 1 - Math.max(0, en.cd) / SHOT_AIM : 0;
  if (en.ai === 'boss') return en.slamT > 0 ? 1 - en.slamT / slamWindup(en.id) : en.cd < RING_AIM ? 1 - Math.max(0, en.cd) / RING_AIM : 0;
  return Math.max(0, Math.min(1, 1 - (d - en.r - 18) / NEAR));
}

/* Yerdeki uyarılar: bütün karakterlerin altında çizilir. v: { t, px, py, frozen, edge } */
export function drawTelegraph(c, en, v) {
  if (v.frozen) return;
  const dx = v.px - en.x, dy = v.py - en.y, d = Math.hypot(dx, dy), w = windupOf(en, d), px = v.edge;
  if (w <= 0) return;
  c.save(); c.translate(en.x, en.y); c.lineCap = 'round';
  if (en.phase === 'windup') {
    const len = lungeLength(en) + en.r, locked = en.phaseT <= dashTuning(en).lockAt;
    c.rotate(en.aim);
    c.beginPath(); c.moveTo(0, -en.r * 0.8); c.lineTo(len - 14, -en.r * 0.5); c.lineTo(len + 6, 0); c.lineTo(len - 14, en.r * 0.5); c.lineTo(0, en.r * 0.8); c.closePath();
    warnArea(c, locked ? 'rgba(255,70,50,0.62)' : 'rgba(255,90,70,0.34)', px);
    c.strokeStyle = locked ? '#ffffff' : '#ff5a46'; c.lineWidth = 4;
    for (let i = 0; i < 3; i++) { const x = len * ((w * 1.2 + i / 3) % 1); c.beginPath(); c.moveTo(x - 7, -7); c.lineTo(x, 0); c.lineTo(x - 7, 7); c.stroke(); }
  } else if (en.ai === 'ranged' || en.ai === 'mage') {
    const a = Math.atan2(dy, dx), len = Math.min(d, 300);
    c.setLineDash([10, 9]); c.lineDashOffset = -v.t * 60;
    const fan = en.ai === 'mage' ? 1 : 0;
    c.beginPath(); for (let k = -fan; k <= fan; k++) { const b = a + k * 0.25; c.moveTo(Math.cos(b) * (en.r + 10), Math.sin(b) * (en.r + 10)); c.lineTo(Math.cos(b) * len, Math.sin(b) * len); }
    warnLines(c, '#ff5a3c', 2 + w * 1.6, 0.3 + w * 0.6, px); c.setLineDash([]);
  } else if (en.ai === 'boss' && en.slamT > 0) {
    const R = slamRadius(en), ice = bossKit(en.id).chill > 0;
    warnDisc(c, 0, 0, R, ice ? 'rgba(92,200,255,0.28)' : 'rgba(255,120,40,0.28)', px); disc(c, 0, 0, R - 4, null, ice ? '#5cc8ff' : '#ff8c42', 4);
    disc(c, 0, 0, (R - 4) * w, ice ? 'rgba(60,150,255,0.34)' : 'rgba(255,80,40,0.34)');
    c.strokeStyle = ice ? 'rgba(220,245,255,0.9)' : 'rgba(255,210,150,0.85)'; c.lineWidth = 3; c.beginPath();
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + v.t * 0.5; c.moveTo(Math.cos(a) * (R - 16), Math.sin(a) * (R - 16)); c.lineTo(Math.cos(a) * (R - 4), Math.sin(a) * (R - 4)); }
    c.stroke();
  } else if (en.ai === 'boss' && bossKit(en.id).fan) { // yelpaze: her merminin gideceği çizgi
    const { fan, spread } = bossKit(en.id), a = Math.atan2(dy, dx), from = en.r + 12, to = from + 60 + w * 170;
    c.setLineDash([12, 9]); c.lineDashOffset = -v.t * 60; c.beginPath();
    for (let k = 0; k < fan; k++) { const b = a + (k - (fan - 1) / 2) * spread; c.moveTo(Math.cos(b) * from, Math.sin(b) * from); c.lineTo(Math.cos(b) * to, Math.sin(b) * to); }
    warnLines(c, '#ff7a48', 2.4 + w * 2.4, 0.3 + w * 0.6, px); c.setLineDash([]);
  } else if (en.ai === 'boss') { // mermi halkasının çıkacağı 8 yön: atış anındaki açı şimdiden bellidir
    const at = v.t + Math.max(0, en.cd), from = en.r * 1.5, to = from + 26 + w * 34;
    c.beginPath();
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + at; c.moveTo(Math.cos(a) * from, Math.sin(a) * from); c.lineTo(Math.cos(a) * to, Math.sin(a) * to); }
    warnLines(c, '#ffa83c', 3 + w * 2, 0.35 + w * 0.6, px);
  } else if (en.ai === 'tank') { // ağır çarpma: önündeki yay dolar
    const a = Math.atan2(dy, dx), R = en.r + 24;
    c.globalAlpha = Math.min(1, w * 1.6); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, a - 0.8, a + 0.8); c.closePath(); warnArea(c, 'rgba(255,120,60,0.34)', px); c.globalAlpha = 1;
    c.beginPath(); c.arc(0, 0, R, a - 0.8 * w, a + 0.8 * w); c.strokeStyle = '#ff9a5a'; c.lineWidth = 4; c.stroke();
  }
  c.restore();
}

/* ==================== KARAKTER ==================== */
/* Dünya koordinatıyla, rakibin dönüşümü kurulmadan önce. */
function bossGlow(c, en, L, v, rage, scale) {
  const beat = 0.5 + 0.5 * Math.sin(v.t * (rage ? 11 : 3));
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = (rage ? 0.5 : 0.34) + beat * 0.16;
  halo(c, v, en.x, en.y - 8 * scale, 44 * scale, rage ? '#ff2a1c' : L.aura); c.globalAlpha = 0.5; halo(c, v, en.x, en.y + 12 * scale, 34 * scale, L.aura);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
function bossAura(c, L, v, rage) {
  c.save(); c.translate(0, 16); c.scale(1, 0.42); c.rotate(v.t * (rage ? 1.6 : 0.6)); // yerdeki boss mührü
  c.strokeStyle = rage ? '#ff2a1c' : L.aura; c.lineWidth = rage ? 3.4 : 2.6; c.beginPath(); c.arc(0, 0, 27, 0, TAU); c.stroke();
  if (v.trim) { c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; c.moveTo(Math.cos(a) * 27, Math.sin(a) * 27); c.lineTo(Math.cos(a + 0.12) * 33, Math.sin(a + 0.12) * 33); } c.stroke(); }
  c.restore();
  if (rage && v.light) { // öfke alevleri
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) { const u = (v.t * 1.3 + i * 0.137 * 3) % 1; c.globalAlpha = (1 - u) * 0.8; glow(c, Math.sin(i * 2.4) * 24, 14 - u * 52, 9 * (1 - u * 0.5), i % 2 ? '#ff2a1c' : '#ff9a3c'); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
}
/* Son boss'un çevresinde dönen ışık kılıçları. */
function orbitSwords(c, n, t, front, res) {
  for (let i = 0; i < n; i++) {
    const a = t * 1.1 + i * TAU / n; if ((Math.sin(a) > 0) !== front) continue;
    const x = Math.cos(a) * 42, y = -8 + Math.sin(a) * 15;
    c.translate(x, y); stamp(c, SWORD, res); c.translate(-x, -y);
  }
}

/* ==================== RAKİBİN PARÇALARI ==================== */
/* Çizilmekte olan rakibin pozu. Nesne yeniden kullanılır: kare başına kapanış veya nesne üretilmez. */
const P = { L: null, p: null, dir: 0, flip: 1, w: 0, hit: 0, res: 2, tint: 0, move: 0, t: 0, ang: 0, push: 0, hx: 0, hy: 0, fx: 0, fy: 0, sway: 0, exact: false, v: null, x: 0, y: 0, scale: 1 };

function hold(c, x, y, angle, off) {
  c.save(); c.translate(x, y); c.rotate(angle); if (P.flip < 0) c.scale(1, -1); if (off) c.translate(off, 0); stamp(c, P.p.weapon, P.res, P.tint); c.restore();
}
/* Yumruğun yeri: vuran taraf öne uzanır. */
function fistAt(side) {
  const { dir, w, hit } = P, q = side === P.flip ? -7 * w + 12 * hit : -3 * w + 5 * hit;
  P.fx = side * 13 + Math.cos(dir) * (4 + q); P.fy = 5 + Math.sin(dir) * (3 + q) - w * 5;
}
function drawFist(c, side) {
  const { L, tint, dir, w } = P;
  fistAt(side);
  const x = P.fx, y = P.fy;
  if (L.rock) { disc(c, x, y, 7.6, tint ? (tint === TINT.flash ? '#ffffff' : '#8fe9ff') : L.rock, INK, 1.8); if (!tint) disc(c, x + 2, y - 2, 2, '#a46bff'); return; }
  disc(c, x, y, 3.6, tint === TINT.flash ? '#ffffff' : L.shards[1], INK, 1.4); c.strokeStyle = L.claw; c.lineWidth = 1.9; c.lineCap = 'round'; c.beginPath();
  for (let i = -1; i <= 1; i++) { const k = i * 0.5, far = 10 + w * 3; c.moveTo(x + Math.cos(dir + k) * 3, y + Math.sin(dir + k) * 3); c.lineTo(x + Math.cos(dir + k * 0.6) * far, y + Math.sin(dir + k * 0.6) * far); }
  c.stroke();
}
function drawWeapon(c) {
  const { L, dir, w, hx, hy } = P;
  if (L.pose === 'fists') { drawFist(c, -1); drawFist(c, 1); return; }
  if (L.bow) { // gerilen kiriş ve ok
    hold(c, hx, hy, dir, 0);
    c.save(); c.translate(hx, hy); c.rotate(dir); c.strokeStyle = L.bow[1]; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-4, -19); c.lineTo(-4 - w * 9, 0); c.lineTo(-4, 19); c.stroke();
    if (w > 0) { c.beginPath(); c.moveTo(-4 - w * 9, 0); c.lineTo(18 - w * 6, 0); c.lineWidth = 2.2; c.stroke(); c.fillStyle = L.shards[0]; c.beginPath(); c.moveTo(25 - w * 6, 0); c.lineTo(17 - w * 6, -4); c.lineTo(17 - w * 6, 4); c.fill(); } c.restore();
    return;
  }
  hold(c, hx, hy, P.ang, P.push);
  if (!P.tint) disc(c, hx, hy, 3.2, L.shards[1], INK, 1.3);
}
function drawBackPart(c, tone) {
  const { p, L, t } = P;
  if (!p.back) return;
  if (!P.sway && !L.wing && !L.swords) { bodyPart(c, p.back, tone); return; }
  c.save(); if (P.sway) c.transform(1, 0, P.sway, 1, 0, 0); if (L.wing || L.swords) c.scale(1 + Math.sin(t * 4) * 0.06, 1); stamp(c, p.back, P.res, tone); c.restore();
}
function drawEnemyCape(c) {
  const { L, tint } = P;
  if (!L.cape || tint === TINT.flash) return;
  const len = L.cape[2], s = Math.sin(P.t * 3.2) * 2.4 + P.move * 2, y = 5 + len * 0.55;
  c.beginPath(); c.moveTo(-9, -7); c.quadraticCurveTo(-17 + s * 0.5, y * 0.4, -16 + s, y); for (let i = 1; i <= 5; i++) c.lineTo(-16 + s + i * 5.2, y + (i % 2 ? -3.4 : 4)); c.quadraticCurveTo(11, 0, 9, -7); c.closePath();
  c.fillStyle = tint ? '#8fe9ff' : L.cape[0]; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.7; c.stroke();
  c.beginPath(); c.moveTo(-14 + s, y - 4); c.quadraticCurveTo(s, y - 1, 8 + s, y - 5); c.strokeStyle = L.cape[1]; c.lineWidth = 1.7; c.stroke();
}

/* Gövde parçası. Rakip dik duruyorsa ekrandaki boyutundan, ölçeklenmeden kopyalanır; eğilen veya ezilen gövde dönüşümle çizilir. */
function bodyPart(c, part, tone, dx = 0, dy = 0) {
  if (P.exact) { c.save(); stampFlat(c, part, P.v, P.x + dx * P.flip * P.scale, P.y + dy * P.scale, P.scale, P.flip, tone); c.restore(); return; }
  c.translate(dx, dy); stamp(c, part, P.res, tone); c.translate(-dx, -dy);
}
/* Bütün parçalar ayrı ayrı oynar: eğilme, ezilme, baş sallama, pelerin, sallanan sırt. */
function drawFullBody(c, en, v, scale, back, up, lift, lunging, dazed, rage) {
  const { L, p, w, hit, tint, move, t, flip } = P;
  /* Darbe tepkisi: vuruş yönünde kısa itilme ve ezilme (yalnızca görüntü, konum değişmez). */
  c.translate(en.kx / scale, en.ky / scale - lift);
  const squash = en.flash > 0 ? 0.08 : 0, crouch = en.ai === 'boss' && en.slamT > 0 ? w * 0.1 : w * 0.05;
  const wide = (L.wide || 1) * (L.slim || 1), press = squash + crouch;
  c.scale(wide * (1 + press), 1 - press);
  const lean = (v.body > 1 ? (L.lean || 0) * move - w * 0.12 : 0) + (lunging ? 0.3 : 0) + (dazed ? Math.sin(t * 14) * 0.1 : 0) + hit * 0.14;
  const upright = Math.abs(lean) < 0.012; // gözle görülmeyen eğim uygulanmaz: döndürülen görüntü birebir kopyanın 10 katı sürer
  if (!upright) c.rotate(lean * flip);
  P.exact = v.k > 0 && upright && wide === 1 && press < 0.012;
  P.v = v; P.scale = scale; P.x = en.x + en.kx; P.y = en.y + en.ky - lift * scale;
  P.sway = v.body > 1 ? Math.sin(t * 3 + 1) * 0.05 + move * Math.sin(en.walk) * 0.05 : 0;

  const nodX = move, nodY = Math.sin(en.walk * 2) * move * 0.6 + w * 0.8, head = back ? p.rear : p.head;
  if (L.rim && !tint) { // önce bütün gövdenin açık silueti: parçaların arasına çizgi girmez, yalnızca dış kenar parlar
    if (L.rock) for (let side = -1; side <= 1; side += 2) { fistAt(side); disc(c, P.fx, P.fy, 10, L.rim); }
    c.save(); c.scale(flip, 1); drawBackPart(c, TINT.rim); if (L.legs) drawLegs(c, en.walk, move, L.rim, (L.legW || 5) + 3.4, L.rim);
    bodyPart(c, p.torso, TINT.rim); bodyPart(c, head, TINT.rim, nodX, nodY); c.restore();
  }

  if (L.dual) hold(c, -P.hx * 0.8, P.hy, P.dir + flip * (0.7 + w * 1.2 - hit * 1.8), 0);
  if (up) drawWeapon(c);
  c.save(); c.scale(flip, 1);
  if (!back) { drawBackPart(c, tint); drawEnemyCape(c); }
  if (L.legs) drawLegs(c, en.walk, move, tint === TINT.flash ? '#ffffff' : tint ? '#8fe9ff' : L.legs, L.legW || 5);
  bodyPart(c, p.torso, tint);
  if (back) { drawEnemyCape(c); drawBackPart(c, tint); }
  bodyPart(c, head, tint, nodX, nodY);
  if (L.eye && !back && v.halo && !tint) { c.translate(nodX, nodY); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.45 + w * 0.5; glow(c, 2.4, -15.6, rage ? 13 : 8 + w * 4, rage ? '#ff2a1c' : L.eye); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  c.restore();
  if (!up) drawWeapon(c);
  drawShield(c);
}
function drawShield(c) {
  const { p, dir, flip, w } = P;
  if (!p.off || P.tint) return;
  c.save(); c.translate(Math.cos(dir) * 13 - flip * (w > 0 ? w * 4 : 0), 5 + Math.sin(dir) * 6); c.scale(0.62 + 0.3 * Math.abs(Math.sin(dir)), 0.86); stamp(c, p.off, P.res); c.restore();
}
const enter = (c, x, y, scale) => { c.translate(x, y); c.scale(scale, scale); }; // stampFlat sahnenin dönüşümüne döner
/* Sade ayar: tek parça gövde, iki çizgilik bacak ve silah. Rakibin silueti, duruşu ve silahının hazırlığı aynen okunur. */
function drawFlatBody(c, en, v, scale, back, up, lift) {
  const { L, p, w, hit, tint, flip } = P, x = en.x + en.kx, y = en.y + en.ky - lift * scale, art = back ? p.behind : p.front;
  if (L.rim && !tint) { // önce bütün siluetin kenar ışığı
    stampFlat(c, art, v, x, y, scale, flip, TINT.rim); enter(c, x, y, scale);
    if (L.rock) for (let side = -1; side <= 1; side += 2) { fistAt(side); disc(c, P.fx, P.fy, 10, L.rim); }
    c.scale(flip, 1); drawLegs(c, en.walk, P.move, L.rim, (L.legW || 5) + 3.4, L.rim, true); c.scale(flip, 1);
  } else { c.setTransform(v.k, 0, 0, v.k, v.ox, v.oy); enter(c, x, y, scale); }
  if (L.dual) hold(c, -P.hx * 0.8, P.hy, P.dir + flip * (0.7 + w * 1.2 - hit * 1.8), 0);
  if (up) drawWeapon(c);
  if (L.legs) { c.scale(flip, 1); drawLegs(c, en.walk, P.move, tint === TINT.flash ? '#ffffff' : tint ? '#8fe9ff' : L.legs, L.legW || 5, INK, true); }
  stampFlat(c, art, v, x, y, scale, flip, tint); enter(c, x, y, scale);
  if (!up) drawWeapon(c);
  drawShield(c);
}

/* v: { t, px, py, frozen, halo, light, trim, body, res(ölçek), k, ox, oy }. Tüm animasyon mevcut durumdan türetilir. */
export function drawEnemy(c, en, v) {
  const L = LOOKS[en.id], p = PARTS[en.id], dx = v.px - en.x, dy = v.py - en.y;
  const committed = en.phase === 'windup' || en.phase === 'lunge';
  const dir = committed ? en.aim : Math.atan2(dy, dx), flip = Math.cos(dir) < 0 ? -1 : 1, back = Math.sin(dir) < -0.6;
  const w = v.frozen ? 0 : windupOf(en, Math.hypot(dx, dy)), hit = Math.max(0, en.atk) / STRIKE;
  const rage = isEnraged(en), lunging = en.phase === 'lunge', dazed = en.phase === 'recover' || en.stun > 0;
  const scale = en.r / 16 * ART_SCALE, res = v.res(scale), tint = en.flash > FLASH_FLOOR ? TINT.flash : v.frozen ? TINT.frozen : TINT.none;
  const t = v.frozen ? en.seed : v.t + en.seed, move = v.frozen ? 0 : en.move, flat = !v.body && v.k > 0;
  const hover = L.hover ? L.hover + Math.sin(t * 2.6) * 2 : 0, bob = L.legs ? Math.abs(Math.sin(en.walk)) * (L.heavy ? 2.6 : 1.8) * move : 0;
  P.L = L; P.p = p; P.dir = dir; P.flip = flip; P.w = w; P.hit = hit; P.res = res; P.tint = tint; P.move = move; P.t = t;

  if (lunging && !v.frozen) { // hamle izi: kendi siluetinin soluk kopyaları
    for (let k = 3; k >= 1; k--) {
      const x = en.x - Math.cos(en.aim) * k * 17, y = en.y - Math.sin(en.aim) * k * 17;
      c.globalAlpha = 0.34 - k * 0.08;
      if (flat) { stampFlat(c, back ? p.behind : p.front, v, x, y, scale, flip, tint); continue; }
      c.save(); c.translate(x, y); c.scale(scale * flip, scale);
      stamp(c, p.torso, res, tint); stamp(c, back ? p.rear : p.head, res, tint); c.restore();
    }
    c.globalAlpha = 1;
  }
  oval(c, en.x, en.y + 16.6 * scale, (15 * (L.wide || 1) - hover * 0.4) * scale, 5.6 * scale, 'rgba(0,0,0,0.4)');
  if (en.ai === 'boss' && v.halo) bossGlow(c, en, L, v, rage, scale);
  c.save();
  c.translate(en.x, en.y); c.scale(scale, scale); c.lineJoin = 'round';
  if (en.ai === 'boss') bossAura(c, L, v, rage);
  if (L.swords) orbitSwords(c, L.swords, t, false, res);

  /* Silahın açısı ve eli */
  P.ang = dir; P.push = 0;
  if (L.pose === 'blade') P.ang = dir + flip * (-0.95 - w * 1.15 + hit * 2.2);
  else if (L.pose === 'spear') P.push = -8 * w + 13 * hit;
  else if (L.pose === 'staff') P.ang = -Math.PI / 2 + flip * (0.22 + hit * 0.7 - w * 0.15);
  P.hx = Math.cos(dir) * 10; P.hy = 3 + Math.sin(dir) * 5 - (L.pose === 'staff' ? w * 6 : 0);
  const up = L.pose !== 'staff' && Math.sin(P.ang) < -0.35;

  if (flat) drawFlatBody(c, en, v, scale, back, up, bob + hover);
  else drawFullBody(c, en, v, scale, back, up, bob + hover, lunging, dazed, rage);

  if (w > 0 && v.halo && !tint) { // hazırlık parıltısı: silahın ucunda büyüyen ışık
    const reach = L.pose === 'staff' ? 27 : L.pose === 'bow' ? 16 : L.pose === 'fists' ? 12 : 26, a = L.pose === 'blade' || L.pose === 'staff' ? P.ang : dir;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 + w * 0.6; glow(c, P.hx + Math.cos(a) * reach, P.hy + Math.sin(a) * reach, 6 + w * 12, L.orb || (rage ? '#ff2a1c' : '#ffb35a')); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  if (L.swords) orbitSwords(c, L.swords, t, true, res);
  if (dazed) for (let i = 0; i < 3; i++) { const a = t * 6 + i * TAU / 3; disc(c, Math.cos(a) * 11, -34 + Math.sin(a) * 3.4, 1.9, '#ffe066', INK, 0.9); }
  if (en.slow > 0 && !v.frozen) stamp(c, FROST, res);
  c.restore();

  /* Can çubuğu */
  const top = en.y - scale * (en.ai === 'boss' ? 62 : 48) - hover * scale;
  if (en.ai === 'boss') {
    bar(c, en.x, top, 96, 8, en.hp / en.maxHp, rage ? '#ff3b2a' : '#f0a020');
    c.font = '900 13px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = INK; c.fillStyle = rage ? '#ff9a8a' : '#ffe89e';
    const name = ENEMIES[en.id].name; c.strokeText(name, en.x, top - 5); c.fillText(name, en.x, top - 5);
  } else if (en.hp < en.maxHp) bar(c, en.x, top, Math.max(34, en.r * 2), 5, en.hp / en.maxHp, '#e04848');
}
export function bar(c, x, y, w, h, ratio, col) {
  c.fillStyle = 'rgba(0,0,0,0.7)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2);
  c.fillStyle = col; c.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, ratio)), h);
}
