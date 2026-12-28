/* ============================================================================
 * draw-hero.js — Kostümlü karakterler: gövde, başlık, pelerin, kılıç, aura ve kılıç izi.
 * Savaş, Ayna rakibi, gölge ordusu ve mağaza vitrini aynı çizimi kullanır.
 * Yerel birim: ayaklar y=17, gövde merkezi (0,0), başın merkezi (0,-16); yüz sağa dönük.
 * Yalnızca data.js ve draw-kit.js'i import eder.
 * ==========================================================================*/
import { SKINS } from './data.js';
import { TAU, INK, TINT, ink, disc, oval, glow, halo, part, stamp, stampFlat, warm, warmFlat } from './draw-kit.js';

const HERO_SCALE = 1.22; // çarpışma yarıçapı değişmeden karakter ekranda daha okunur

/* ==================== ORTAK PARÇALAR ==================== */
const SHADE = 'rgba(10,4,18,0.24)', LIGHT = 'rgba(255,255,255,0.34)';
const FACE = '#e8c4a2', DARK = '#120b1c';
const TORSO = 'M-9.5,-6 Q0,-10 9.5,-6 L11,8 Q0,13.5 -11,8 Z';
const TORSO_SHADE = 'M3,-8.7 Q7,-8 9.5,-6 L11,8 Q7,11 2,11.4 Z';
const BELT = 'M-10.8,3.4 Q0,7.4 10.8,3.4 L11,7.2 Q0,11.4 -11,7.2 Z';

function torso(c, body, belt, buckle) {
  ink(c, TORSO, body); ink(c, TORSO_SHADE, SHADE, null);
  ink(c, BELT, belt, INK, 1.3); if (buckle) ink(c, 'M-2.6,5 L2.6,5 L2.6,10 L-2.6,10 Z', buckle, INK, 1.1);
}
/* Omuzluk: iki yana aynı parça. */
function pads(c, paint) { paint(c); c.save(); c.scale(-1, 1); paint(c); c.restore(); }
function eyes(c, col, y = -15, w = 1.7, h = 2.4) { oval(c, -1.6, y, w, h, col); oval(c, 5.2, y, w, h, col); }
function skull(c, fill) { disc(c, 0, -16, 9.4, fill, INK); }
const GRIP = 'M-8,-1.9 L4,-1.9 L4,1.9 L-8,1.9 Z';

/* ==================== KOSTÜMLER ==================== */
/* cape: [renk, uç rengi, uzunluk, biçim]; biçim 0 düz, 1 sivri, 2 yırtık. boots: çizme rengi. len: kılıç boyu. */
const HEROES = [
  { // 0 — Acemi Gezgin: yamalı yolcu tuniği, atkı, saç bandı, kısa kılıç
    cape: ['#6a5647', '#4e3f35', 15, 0], boots: '#4a372a', len: 38,
    torso(c) {
      torso(c, '#8a7c6c', '#5b3d26', '#c9b28a');
      ink(c, 'M-9,-5 L6,8.5', null, '#5b3d26', 2.6);
      ink(c, 'M4,-3 L8,-3 L8,1 L4,1 Z', '#a5947f', '#5a4e45', 0.9);
      ink(c, 'M-10,-7 Q0,-1 10,-7 Q9,-11 0,-11 Q-9,-11 -10,-7 Z', '#a8763e', INK, 1.4);
      ink(c, 'M-8,-6 L-13,4 L-8.6,2.6 L-6,6 L-4,-4 Z', '#a8763e', INK, 1.4);
    },
    head(c) {
      skull(c, FACE); eyes(c, DARK);
      ink(c, 'M0,-10.4 Q2.4,-9 5,-10.6', null, '#a3694a', 1.2);
      ink(c, 'M-9.8,-14 Q-13,-27 -3,-27.5 L-1,-30 L2,-27.6 Q12,-27 9.6,-15 Q8,-20 4,-19.4 Q-2,-22 -5,-18 Q-7.5,-18 -9.8,-14 Z', '#5a3a24');
      ink(c, 'M-10,-19.6 Q0,-24.4 10,-19.6 L10,-17 Q0,-21.4 -10,-17 Z', '#b0483a', INK, 1.2);
    },
    rear(c) {
      skull(c, '#5a3a24'); ink(c, 'M-9.8,-12 Q-12,-28 0,-28 Q12,-28 9.8,-12 Q4,-7 0,-8 Q-5,-7 -9.8,-12 Z', '#5a3a24');
      ink(c, 'M-10,-19 Q0,-15 10,-19 L10,-16.4 Q0,-12.4 -10,-16.4 Z', '#b0483a', INK, 1.2); ink(c, 'M1,-15 L6,-9 L2,-10 L0,-6 Z', '#b0483a', INK, 1);
    },
    blade(c) {
      ink(c, GRIP, '#6b4a2e'); ink(c, 'M3,-6 L6,-6 L6,6 L3,6 Z', '#8d8378');
      ink(c, 'M6,-3.2 L33,-2.8 L38,0 L33,2.8 L6,3.2 Z', '#bfc5cc'); ink(c, 'M8,0 L32,0', null, '#8f97a1', 1);
    }
  },
  { // 1 — Demir Muhafız: tam zırh, kapalı miğfer, mavi sorguç, geniş şövalye kılıcı
    cape: ['#2c466b', '#1e3150', 19, 0], boots: '#77889e', len: 43,
    torso(c) {
      torso(c, '#8294aa', '#3a4a60', '#dfeaf6');
      ink(c, 'M0,-8.6 L0,4', null, '#4b5b71', 1.2); ink(c, 'M-7,-4 Q0,1 7,-4', null, LIGHT, 1.4);
      ink(c, 'M-3,-5 L3,-5 L3,-1 L0,2.4 L-3,-1 Z', '#2f6fb0', '#dfeaf6', 1);
      pads(c, k => { ink(k, 'M6,-9 Q16,-11 16.5,0 Q11,3 7,-1 Z', '#a9b9cb'); ink(k, 'M9,-3.6 Q13,-3.8 16,-1.6', null, '#5a6b82', 1.2); });
    },
    head(c) {
      ink(c, 'M-2,-26 Q-16,-40 -15,-22 Q-13,-27 -5,-24 Z', '#3f86d8');
      ink(c, 'M-10,-14 Q-11.4,-28 0,-28.6 Q11.4,-28 10.4,-14 L8.6,-6.6 L2,-4.4 L-7.6,-6.6 Z', '#a9b9cb');
      ink(c, 'M4,-28 Q11.4,-26 10.4,-14 L8.6,-6.6 L4,-5 Z', SHADE, null);
      ink(c, 'M-6.4,-17.6 L10.2,-17.6 L9.8,-14 L-6,-14 Z', DARK, INK, 1);
      oval(c, -1.2, -15.8, 1.8, 1.1, '#8fd6ff'); oval(c, 5.6, -15.8, 1.8, 1.1, '#8fd6ff');
      ink(c, 'M2.2,-28.4 L2.2,-5', null, '#dfeaf6', 1.8);
      ink(c, 'M-3.6,-11 L-3.6,-8.6 M-0.8,-10.6 L-0.8,-8 M5.4,-10.6 L5.4,-8', null, '#3a4a60', 1.2);
    },
    rear(c) {
      ink(c, 'M-10.2,-12 Q-11.4,-28 0,-28.6 Q11.4,-28 10.2,-12 L7,-5.4 L-7,-5.4 Z', '#94a5b9'); ink(c, 'M0,-28 L0,-6', null, '#dfeaf6', 1.8);
      ink(c, 'M-3,-27 Q0,-42 5,-27 Q4,-14 0,-10 Q-4,-14 -3,-27 Z', '#3f86d8');
    },
    blade(c) {
      ink(c, GRIP, '#2c466b'); disc(c, -9, 0, 2.6, '#dfeaf6', INK, 1.2); ink(c, 'M3,-8.6 L6.6,-8 L6.6,8 L3,8.6 Z', '#c6d8ee');
      ink(c, 'M6.6,-4.8 L36,-4 L43,0 L36,4 L6.6,4.8 Z', '#e0f0ff'); ink(c, 'M9,-1.2 L33,-1 L33,1 L9,1.2 Z', '#7ecbff', null);
    }
  },
  { // 2 — Kızıl Samuray: kabuto, altın hilal boynuz, savaş maskesi, katana
    cape: ['#c92a2a', '#8f1d24', 18, 1], boots: '#3a1418', len: 49,
    torso(c) {
      torso(c, '#a3252c', '#1d1216', '#f5c451');
      for (const y of [-4, -0.6, 2.8]) ink(c, `M-9.6,${y} Q0,${y + 3.6} 9.6,${y}`, null, '#5d1015', 1.3);
      ink(c, 'M-10,8 L-12,15 L-4.4,15.6 L-4,10.4 Z M10,8 L12,15 L4.4,15.6 L4,10.4 Z', '#8f1d24'); ink(c, 'M-11,12 L-4.4,13 M11,12 L4.4,13', null, '#f5c451', 1.1);
      pads(c, k => { ink(k, 'M6.6,-8.6 L16.6,-7 L18,4.4 L9.6,2.6 Z', '#c92a2a'); ink(k, 'M7.6,-4.6 L17,-3 M8.6,-1 L17.4,1', null, '#f5c451', 1.1); });
    },
    head(c) {
      ink(c, 'M-10,-16 L-15.6,-7 L-8,-5.4 L-6,-12 Z M10,-16 L15,-7.6 L8.6,-5.6 L7,-12 Z', '#8f1d24');
      skull(c, '#2a1014'); eyes(c, '#ffd36b', -16.2, 2, 1.3);
      ink(c, 'M-6,-12.6 L10,-12.6 Q9.6,-6 2,-5.4 Q-5.6,-6 -6,-12.6 Z', '#7c1a20'); ink(c, 'M-3,-9.6 L-1.4,-8 L0.4,-9.6 L2,-8 L3.8,-9.6 L5.4,-8 L7.2,-9.6', null, '#ffe9c9', 1.3);
      ink(c, 'M-11.4,-17.6 Q-11.4,-29.6 0,-29.6 Q11.8,-29.6 11.6,-17.6 Q0,-22.4 -11.4,-17.6 Z', '#a3252c'); ink(c, 'M0,-29.4 L0,-20.6 M-6,-28 L-6.4,-19.6 M6,-28 L6.6,-19.6', null, '#5d1015', 1.1);
      ink(c, 'M2,-20.6 Q-9,-27 -9,-41 Q-2,-31 2,-29 Q6,-31 13,-41 Q13,-27 2,-20.6 Z', '#f5c451'); disc(c, 2, -24, 2.3, '#ff4b5c', INK, 1);
    },
    rear(c) {
      ink(c, 'M-2,-24 Q-10,-30 -9,-41 Q-2,-31 0,-29 Q2,-31 9,-41 Q10,-30 2,-24 Z', '#d8a93e');
      ink(c, 'M-11.6,-17 Q-11.6,-29.6 0,-29.6 Q11.6,-29.6 11.6,-17 L15,-6.6 Q0,-1.6 -15,-6.6 Z', '#a3252c'); ink(c, 'M-12.4,-14 Q0,-10 12.4,-14 M-13.8,-10 Q0,-6 13.8,-10', null, '#f5c451', 1.2);
    },
    blade(c) {
      ink(c, 'M-11,-1.8 L4,-1.8 L4,1.8 L-11,1.8 Z', '#1d1216'); ink(c, 'M-9,-1.8 L-6,1.8 M-5,-1.8 L-2,1.8 M-1,-1.8 L2,1.8', null, '#f5c451', 1);
      oval(c, 5, 0, 2, 5.4, '#f5c451');
      ink(c, 'M6.6,-1.6 Q28,-5.6 49,-10 Q34,1 6.6,3 Z', '#ffe6e6'); ink(c, 'M8,1.6 Q30,-0.4 45,-8', null, '#ff4b5c', 1.5);
    }
  },
  { // 3 — Zümrüt Avcı: sivri kapüşon, tüy, yaprak pelerin, yaprak biçimli elf kılıcı
    cape: ['#144d33', '#2f9e63', 20, 1], boots: '#3c2f1c', len: 46,
    torso(c) {
      torso(c, '#23794f', '#5a4020', '#8dffb5');
      ink(c, 'M-9,-6 L0,4 L9,-6', null, '#8dffb5', 1.5); ink(c, 'M0,4 L0,11', null, '#123d29', 1.2);
      ink(c, 'M9,-6 L-7,9', null, '#5a4020', 2.4);
      pads(c, k => ink(k, 'M6,-9 Q15,-12 19,-3 Q13,-3.6 12,1 Q8,-1 6,-3 Z', '#3cae6d'));
    },
    head(c) {
      skull(c, '#1c2b22'); eyes(c, '#a8ff78', -15, 2, 1.9);
      ink(c, 'M10.4,-13 Q9,-20 1,-20 Q-7,-19 -6.6,-9 Q-3,-5.6 1,-5.4 Q-9,-3 -11.6,-11 Q-13,-27 -1,-29.6 Q-9,-35 -16,-33 Q-8,-38 2,-32 Q14,-27 10.4,-13 Z', '#1d6b47');
      ink(c, 'M10,-15 Q8.4,-20.6 1,-20.6 Q-6.6,-20 -7,-11', null, '#8dffb5', 1.3);
      ink(c, 'M-6,-26 Q-18,-34 -21,-46 Q-9,-42 -2,-28 Z', '#a8ff78'); ink(c, 'M-4,-28 L-16,-41', null, '#2f9e63', 1.1);
    },
    rear(c) {
      ink(c, 'M-11.4,-11 Q-13,-28 0,-31 Q13,-28 11.4,-11 Q6,-4 0,-3 Q-6,-4 -11.4,-11 Z', '#1d6b47'); ink(c, 'M0,-30 Q1,-16 0,-4', null, '#144d33', 1.4);
      ink(c, 'M4,-26 Q16,-34 19,-46 Q8,-42 1,-28 Z', '#a8ff78');
    },
    blade(c) {
      ink(c, GRIP, '#5a4020'); ink(c, 'M4,0 Q2,-8 9,-9 Q7,-4 9,0 Q7,4 9,9 Q2,8 4,0 Z', '#3cd070');
      ink(c, 'M8,-2 Q22,-9.4 46,-2 Q28,7 8,2.6 Z', '#c4ffe0'); ink(c, 'M10,0.4 Q26,-3.4 41,-1.8 M18,-1 L23,-5 M24,-1.6 L29,-5 M20,0 L25,3 M27,-1 L32,2', null, '#3cd070', 1.1);
    }
  },
  { // 4 — Fırtına Şövalyesi: şimşek kanatlı miğfer, mavi plaka, zikzak kılıç
    cape: ['#1a2a54', '#48d1ff', 21, 1], boots: '#31498c', len: 50,
    torso(c) {
      torso(c, '#2f4c97', '#141f42', '#fff275');
      ink(c, 'M2,-8 L-4,-0.6 L0,-0.2 L-2.6,6 L5,-2.4 L1,-2.8 L4,-8 Z', '#fff275', INK, 1);
      pads(c, k => { ink(k, 'M6,-9.6 Q14,-13 21,-10 L16,-5.6 L20,-3 L14.6,0 Q9,1 7,-3 Z', '#4c74d6'); ink(k, 'M9,-7 L17,-8.4', null, '#a8ecff', 1.3); });
    },
    head(c) {
      ink(c, 'M-9,-20 L-24,-34 L-18,-26 L-26,-25 L-17,-20 L-23,-16 L-9,-15 Z', '#70e1ff');
      ink(c, 'M-10.4,-13 Q-12,-28 0,-29.4 Q12,-28 10.8,-14 L8,-6 L0,-4.6 L-7.6,-6.6 Z', '#3a5cb4'); ink(c, 'M4,-29 Q12,-27 10.8,-14 L8,-6 L4,-5.4 Z', SHADE, null);
      ink(c, 'M-5,-18.6 L11,-20 L9.6,-13 L3,-11.6 L-4,-13.4 Z', '#0d1733', INK, 1.1); ink(c, 'M-2.6,-16.4 L2.4,-14.8 M5.4,-14.8 L9.6,-17', null, '#8ff0ff', 2);
      ink(c, 'M-2,-29 L4,-40 L3.6,-32 L9,-35 L3,-24.6 Z', '#fff275');
    },
    rear(c) {
      ink(c, 'M-9,-20 L-24,-33 L-17,-20 L-9,-15 Z M9,-20 L24,-33 L17,-20 L9,-15 Z', '#70e1ff');
      ink(c, 'M-10.6,-12 Q-12,-28 0,-29.4 Q12,-28 10.6,-12 L7,-5 L-7,-5 Z', '#33519f'); ink(c, 'M-3,-29 L2,-40 L2,-32 L7,-35 L1,-22 Z', '#fff275');
    },
    blade(c) {
      ink(c, GRIP, '#141f42'); ink(c, 'M4,0 L1,-9 L8,-5 L8,5 L1,9 Z', '#fff275');
      ink(c, 'M7,-4 L22,-5.4 L20,-1.6 L36,-5 L33,-1.4 L50,-1.6 L34,4.6 L36,1.2 L20,5 L22,2 L7,4 Z', '#d4f7ff'); ink(c, 'M9,0 L19,-1 L18,1 L32,-1.6 L31,0.8 L42,-0.6', null, '#48d1ff', 1.3);
    }
  },
  { // 5 — Cehennem Lordu: kıvrık boynuzlar, alev taç, lav çatlaklı zırh, alevli dalgalı kılıç
    cape: ['#9e1b1b', '#ff5500', 23, 2], boots: '#2a0f0f', len: 53,
    torso(c) {
      torso(c, '#421414', '#1a0808', '#ff8c24');
      ink(c, 'M-6,-6 L-3,-1 L-6,3 M5,-7 L3,-2 L7,2 M-3,-1 L3,-2 L0,4', null, '#ff7a1f', 1.7); ink(c, 'M-3,-1 L3,-2', null, '#ffdd33', 0.9);
      pads(c, k => { ink(k, 'M6,-9 L13,-18 L14,-10 L22,-13 L18,-4 L20,2 Q11,3 7,-2 Z', '#5a1a1a'); ink(k, 'M10,-5 L16,-6 M11,-1 L16,-1', null, '#ff8c24', 1.3); });
    },
    head(c) {
      ink(c, 'M-7,-22 Q-22,-22 -20,-41 Q-14,-31 -4,-30 Z M7,-22 Q21,-23 21,-40 Q14,-31 5,-30 Z', '#2c1010'); ink(c, 'M-17,-32 L-13,-28 M18,-32 L14,-28', null, '#ff8c24', 1.2);
      ink(c, 'M-10.4,-13 Q-12,-28 0,-29 Q12,-28 10.8,-14 L9,-5 L4,-8 L1.6,-3.6 L-1.4,-8 L-7,-5.4 Z', '#4d1717');
      ink(c, 'M-5,-17.6 L1.6,-14.6 L0,-12.6 L-4,-13.4 Z M10,-18 L4.4,-14.6 L5.6,-12.6 L9.4,-13.6 Z', '#ffdd33', '#ff5500', 1.1);
      ink(c, 'M-5,-26 Q-4,-34 -1,-31 Q0,-42 4,-34 Q8,-37 7,-26 Q1,-23 -5,-26 Z', '#ff8c24', INK, 1.4); ink(c, 'M-1.6,-26 Q0,-34 2.4,-30 Q5,-31 4,-26 Z', '#ffdd33', null);
    },
    rear(c) {
      ink(c, 'M-7,-22 Q-22,-22 -20,-41 Q-14,-31 -4,-30 Z M7,-22 Q22,-22 20,-41 Q14,-31 4,-30 Z', '#2c1010');
      ink(c, 'M-10.6,-12 Q-12,-28 0,-29 Q12,-28 10.6,-12 L7,-4.6 L-7,-4.6 Z', '#421414'); ink(c, 'M-5,-24 L0,-14 L-3,-6 M0,-14 L5,-20', null, '#ff7a1f', 1.6);
    },
    blade(c) {
      ink(c, GRIP, '#1a0808'); ink(c, 'M4,0 L-1,-11 L9,-6 L9,6 L-1,11 Z', '#7c2020'); disc(c, 5, 0, 2.4, '#ffdd33', INK, 1);
      ink(c, 'M8,-5 Q14,-9 19,-5 Q25,-1.6 31,-5.4 Q38,-9 53,-1 Q40,1 36,4.4 Q30,8.4 24,4.6 Q17,1.6 8,5 Z', '#ffb03a'); ink(c, 'M10,0 Q16,-4 22,0 Q29,3 35,-1 Q40,-3 46,-1.4', null, '#ff4a00', 2);
      ink(c, 'M12,0 Q17,-2.6 22,0', null, '#fff3b0', 0.9);
    }
  },
  { // 6 — Gölge İmparatoru: sivri karanlık taç, tek parlayan göz çifti, çatallı hilal kılıç
    cape: ['#2a0f52', '#b06cff', 25, 2], boots: '#1a0d2e', len: 54,
    torso(c) {
      torso(c, '#2a1748', '#120a20', '#ff4fd8');
      ink(c, 'M-9,-6 Q0,6 9,-6 L9.6,-2 Q0,11 -9.6,-2 Z', '#4c1d95'); ink(c, 'M0,-2 L2.6,2 L0,6.6 L-2.6,2 Z', '#ff4fd8', INK, 1);
      pads(c, k => { ink(k, 'M5,-9 Q12,-22 24,-20 Q17,-14 21,-6 Q15,-7 15,1 Q9,1 6,-3 Z', '#3b1a6b'); ink(k, 'M9,-8 Q13,-15 19,-17', null, '#d8b4fe', 1.2); });
    },
    head(c) {
      ink(c, 'M-10,-20 L-15,-38 L-7,-30 L-4,-43 L1,-31 L7,-45 L8,-30 L16,-37 L10.4,-20 Z', '#3b1a6b'); ink(c, 'M-4,-40 L-3,-30 M7,-42 L6,-30', null, '#d8b4fe', 1);
      ink(c, 'M-11,-12 Q-13,-26 0,-27 Q13,-26 11.4,-13 Q11,-4 1,-1.6 Q-9,-4 -11,-12 Z', '#1b0f30'); ink(c, 'M-6.6,-13 Q-6,-20.6 2,-20.8 Q10.4,-20 9.4,-12 Q8,-5.6 1.4,-4.4 Q-5.4,-6 -6.6,-13 Z', '#07030d', null);
      ink(c, 'M-4.4,-15.6 L1,-13 L-3,-12 Z M9,-15.6 L4,-13 L7.6,-12 Z', '#ff8bea', '#ff4fd8', 1.2); disc(c, 2, -23.6, 2.4, '#ff4fd8', INK, 1.1);
    },
    rear(c) {
      ink(c, 'M-10,-20 L-15,-38 L-7,-30 L-4,-43 L0,-31 L5,-45 L7,-30 L15,-37 L10,-20 Z', '#3b1a6b');
      ink(c, 'M-11.4,-12 Q-13,-26 0,-27 Q13,-26 11.4,-12 Q8,-2 0,-1 Q-8,-2 -11.4,-12 Z', '#1b0f30'); ink(c, 'M0,-26 L0,-4', null, '#4c1d95', 1.5);
    },
    blade(c) {
      ink(c, GRIP, '#120a20'); ink(c, 'M4,-2 Q0,-12 12,-13 Q8,-7 10,0 Q8,7 12,13 Q0,12 4,2 Z', '#4c1d95'); disc(c, 6.4, 0, 2.2, '#ff4fd8', INK, 1);
      ink(c, 'M9,-3 Q30,-12 54,-7 Q38,-4 32,0 Q38,2 48,7 Q26,10 9,3.4 Z', '#d9c2ff'); ink(c, 'M12,-1 Q28,-7 44,-6.4 M12,1.4 Q26,5.4 38,5.4', null, '#8b3dff', 1.6);
    }
  },
  { // 7 — Kozmik İlah: yıldız taç, gezegen halkası, nebula cübbe, kristal kılıç
    cape: ['#312e81', '#60f5ff', 26, 1], boots: '#2a2766', len: 56,
    back(c) { c.save(); c.translate(0, -18); c.rotate(-0.32); c.scale(1, 0.36); c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = '#ffe28a'; c.lineWidth = 4; c.stroke(); c.restore(); },
    torso(c) {
      ink(c, 'M-9.5,-6 Q0,-10 9.5,-6 L12.6,11 Q0,18 -12.6,11 Z', '#1f2560'); ink(c, 'M3,-8.7 Q7,-8 9.5,-6 L12.6,11 Q8,14.6 2,15 Z', SHADE, null);
      for (const [x, y, r, k] of [[-5, 0, 1.2, '#ffffff'], [4, 5, 1, '#ff7ae5'], [-3, 8, 0.9, '#60f5ff'], [7, 0, 0.9, '#ffffff'], [1, 11, 1.1, '#ffe28a']]) disc(c, x, y, r, k);
      ink(c, 'M-9,-6 Q0,2 9,-6', null, '#ffe28a', 2.2); disc(c, 0, -1.8, 3, '#60f5ff', '#ffe28a', 1.4);
      pads(c, k => { ink(k, 'M6,-10 Q18,-16 22,-5 Q16,-4 13,0 Q8,0 6,-4 Z', '#4038a8'); disc(k, 14, -6.6, 2.4, '#ff7ae5', '#ffe28a', 1.2); });
    },
    head(c) {
      ink(c, 'M-9,-10 Q-20,-8 -17,4 Q-13,-2 -6,-4 Q-14,-20 -4,-27 Q-15,-27 -9,-10 Z', '#6b4cff');
      skull(c, '#9fb4ff'); eyes(c, '#ffffff', -15, 2.1, 2.5); eyes(c, '#1f2560', -14.6, 1, 1.4);
      ink(c, 'M-9.6,-15 Q-12,-28 0,-28 Q12,-28 9.6,-16 Q7,-21 2,-19 Q-4,-22 -9.6,-15 Z', '#6b4cff'); disc(c, -4, -24, 0.9, '#ffffff'); disc(c, 5, -25, 0.8, '#60f5ff');
      ink(c, 'M-9,-22 L-8,-29 L-4,-25.4 L2,-36 L7,-25.4 L11,-29.6 L10.4,-22 Q1,-26 -9,-22 Z', '#ffe28a'); ink(c, 'M2,-32.4 L4.2,-28 L2,-24.6 L-0.2,-28 Z', '#60f5ff', INK, 0.9);
    },
    rear(c) {
      skull(c, '#6b4cff'); ink(c, 'M-10,-14 Q-12,-28 0,-28 Q12,-28 10,-14 Q13,0 7,5 Q2,0 0,5 Q-3,0 -7,5 Q-13,0 -10,-14 Z', '#6b4cff'); for (const [x, y] of [[-4, -20], [4, -14], [-2, -8], [5, -23]]) disc(c, x, y, 0.9, '#ffffff');
      ink(c, 'M-10,-20 L-9,-28 L-5,-24 L0,-35 L5,-24 L9,-28 L10,-20 Q0,-16 -10,-20 Z', '#ffe28a');
    },
    blade(c) {
      ink(c, GRIP, '#312e81'); disc(c, 6, 0, 6, '#ffe28a', INK, 1.4); disc(c, 6, 0, 3.4, '#60f5ff', INK, 1);
      ink(c, 'M12,0 L24,-6.6 L56,0 L24,6.6 Z', '#e8fdff'); ink(c, 'M12,0 L24,-6.6 L30,0 Z', '#ff9cec', null); ink(c, 'M30,0 L24,6.6 L56,0 Z', '#8af0ff', null); ink(c, 'M12,0 L24,-6.6 L56,0 L24,6.6 Z M12,0 L56,0 M24,-6.6 L30,0 L24,6.6', null, '#4038a8', 1);
    }
  },
  { // 8 — Güneş Ejderi: ejder miğferi, kanatlar, pullu altın zırh, ejder başlı büyük kılıç
    cape: ['#d97706', '#fff3b0', 20, 2], boots: '#8a4a10', len: 58,
    back(c) {
      pads(c, k => { ink(k, 'M4,-6 Q14,-32 36,-36 Q30,-28 33,-20 Q27,-19 27,-10 Q20,-11 17,-2 Q10,-4 4,2 Z', '#b45309'); ink(k, 'M6,-6 Q16,-26 34,-34 M8,-4 Q18,-16 31,-20 M8,-2 Q16,-8 26,-10', null, '#ffbe2e', 1.5); });
    },
    torso(c) {
      torso(c, '#c4760f', '#5c2808', '#fff3b0');
      for (const [x, y] of [[-6, -4], [0, -3], [6, -4], [-3, 0], [3, 0]]) ink(c, `M${x - 3},${y - 1.6} Q${x},${y + 4} ${x + 3},${y - 1.6}`, '#f0a020', '#7a4208', 1);
      pads(c, k => { ink(k, 'M5,-10 Q12,-18 20,-16 L17,-10 L24,-8 L18,-3 L20,2 Q11,3 7,-2 Z', '#ffbe2e'); ink(k, 'M9,-8 L16,-9 M10,-4 L16,-4', null, '#a35a08', 1.2); });
    },
    head(c) {
      ink(c, 'M-6,-24 Q-20,-28 -27,-42 Q-12,-40 0,-30 Z M-8,-18 Q-20,-18 -26,-26 Q-14,-28 -4,-24 Z', '#fff3b0');
      skull(c, '#5c2808'); eyes(c, '#fff7cf', -14.4, 2.1, 1.7);
      ink(c, 'M-10.6,-12 Q-13,-29 0,-30 Q10,-30 14,-22 L20,-20 Q19,-15.6 12,-16.4 L3,-18.6 Q-4,-19 -5,-10 L-7,-4 Z', '#ffbe2e'); ink(c, 'M14,-20 L12.8,-16.6 L15,-16.8 L16.6,-19.4', '#ffffff', INK, 0.8);
      ink(c, 'M2,-25 L8,-22.6 L3,-21.6 Z', '#ff5924', INK, 1); ink(c, 'M-6,-28 L-3,-34 L0,-29 L4,-34 L6,-28', '#ff8c24', INK, 1.2); ink(c, 'M-5,-9 Q2,-3 10,-8 L8,-4 Q1,0 -6,-4 Z', '#ffbe2e');
    },
    rear(c) {
      ink(c, 'M-5,-24 Q-18,-28 -24,-42 Q-10,-40 0,-30 Q10,-40 24,-42 Q18,-28 5,-24 Z', '#fff3b0');
      ink(c, 'M-11,-11 Q-13,-29 0,-30 Q13,-29 11,-11 Q6,-3 0,-3 Q-6,-3 -11,-11 Z', '#f0a020'); ink(c, 'M-3,-29 L0,-36 L3,-29 L0,-24 Z M-3,-22 L0,-28 L3,-22 L0,-17 Z M-3,-14 L0,-20 L3,-14 L0,-9 Z', '#ff8c24', INK, 1.1);
    },
    blade(c) {
      ink(c, GRIP, '#5c2808'); ink(c, 'M3,-3 Q2,-12 13,-13 L10,-8 Q17,-9 18,-4 L10,0 L18,4 Q17,9 10,8 L13,13 Q2,12 3,3 Z', '#ffbe2e'); disc(c, 8, -4.6, 1.3, '#ff3b14'); disc(c, 8, 4.6, 1.3, '#ff3b14');
      ink(c, 'M12,-4 L44,-7 Q48,-10 47,-5 L58,0 L47,5 Q48,10 44,7 L12,4 Z', '#fff7d6'); ink(c, 'M14,0 L52,0', null, '#ff8c24', 2.6); ink(c, 'M20,-4.4 L24,0 L20,4.4 M29,-5 L33,0 L29,5 M38,-6 L42,0 L38,6', null, '#ffbe2e', 1.3);
    }
  },
  { // 9 — Hiçlik Hükümdarı: yüzsüz boşluk, kırık hale, yüzen taç, ortasından ayrık prizma kılıç
    cape: ['#150a26', '#e879f9', 28, 2], boots: '#120b20', len: 62,
    back(c) {
      c.lineCap = 'butt';
      for (const [r, w, k] of [[25, 6.4, INK], [25, 3.6, '#e879f9'], [20, 2, '#38bdf8']]) for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, -17, r, i * TAU / 3 + 0.3 + (r < 25 ? 0.8 : 0), i * TAU / 3 + 1.8 + (r < 25 ? 0.8 : 0)); c.strokeStyle = k; c.lineWidth = w; c.stroke(); }
      pads(c, k => ink(k, 'M8,-4 L34,-22 L25,-8 L36,-4 L24,1 L28,10 L9,5 Z', '#2b1147'));
      pads(c, k => ink(k, 'M10,-3 L30,-18 M10,0 L31,-3.4 M10,3 L25,7', null, '#38bdf8', 1.1));
    },
    torso(c) {
      ink(c, 'M-10,-7 Q0,-11 10,-7 L13,11 L8,9 L6,16 L1,11 L-4,17 L-6,10 L-13,12 Z', '#1a1030'); ink(c, 'M0,-6 L4,0 L0,8 L-4,0 Z', '#ffffff', '#e879f9', 1.8); ink(c, 'M-9,-5 L-3.6,0 L-8,7 M9,-5 L3.6,0 L8,7', null, '#38bdf8', 1.5);
      pads(c, k => { ink(k, 'M5,-10 L13,-24 L14,-14 L25,-18 L19,-7 L26,-2 L15,1 L7,-2 Z', '#3b0764'); ink(k, 'M8,-9 L12,-17 M11,-7 L20,-12', null, '#f0abfc', 1.3); });
    },
    head(c) {
      ink(c, 'M-11,-12 Q-13,-27 0,-28 Q13,-27 11.4,-13 L6,-2 L1,-5 L-4,-2 Z', '#241040'); ink(c, 'M-7,-14 Q-6,-23 2,-23 Q11,-22 9.6,-13 L5,-6 L1,-8 L-3,-6 Z', '#030106', '#e879f9', 1.2);
      ink(c, 'M2,-20 L6.4,-14.6 L2,-9.4 L-2.4,-14.6 Z', '#ffffff', '#38bdf8', 1.6); disc(c, 2, -14.6, 1.5, '#e879f9');
      ink(c, 'M-12,-28 L-10,-38 L-6,-30 Z M-4,-31 L1,-46 L6,-31 L1,-28 Z M8,-30 L12,-38 L14,-28 Z', '#f5d0fe', '#a21caf', 1.3);
    },
    rear(c) {
      ink(c, 'M-11.4,-12 Q-13,-27 0,-28 Q13,-27 11.4,-12 L5,-1 L0,-4 L-5,-1 Z', '#241040'); ink(c, 'M0,-26 L-3,-18 L2,-12 L0,-5', null, '#e879f9', 1.5);
      ink(c, 'M-14,-28 L-12,-38 L-8,-30 Z M-5,-31 L0,-46 L5,-31 L0,-28 Z M8,-30 L12,-38 L14,-28 Z', '#f5d0fe', '#a21caf', 1.3);
    },
    blade(c) {
      ink(c, GRIP, '#0d0b18'); ink(c, 'M3,0 L-2,-12 L8,-7 L14,-14 L13,-4 L13,4 L14,14 L8,7 L-2,12 Z', '#3b0764'); ink(c, 'M7,-3 L10,0 L7,3 L4,0 Z', '#ffffff', '#38bdf8', 1);
      ink(c, 'M14,-3 L20,-9 L60,-2 L22,-1.6 Z', '#fbe4ff', '#a21caf', 1.5); ink(c, 'M14,3 L20,9 L62,1 L22,1.6 Z', '#d6f1ff', '#0369a1', 1.5); ink(c, 'M16,0 L52,-0.4', null, '#ffffff', 1);
    }
  }
];

const PARTS = HEROES.map((h, id) => {
  const col = SKINS[id].fx;
  return {
    torso: part([-30, -28, 60, 50], h.torso, col), head: part([-32, -50, 64, 58], h.head, col), rear: part([-32, -50, 64, 58], h.rear, col),
    blade: part([-14, -17, 80, 34], h.blade, col), back: h.back ? part([-40, -46, 80, 66], h.back, col) : null
  };
});

/* ==================== AURA ==================== */
/* Hepsi zamandan hesaplanır, parçacık üretmez. v.halo: ayak ve gövde ışıması, v.light: ışıyan süsler, v.trim: süslerin kendisi. */
const AURA_R = [16, 19, 21, 23, 26, 29, 31, 34, 37, 40]; // pahalı kostüm başlangıçta da daha görkemli
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const flatGlow = (c, x, y, rx, ry, col) => { c.save(); c.translate(x, y); c.scale(1, ry / rx); glow(c, 0, 0, rx, col); c.restore(); };

function zigzag(c, x0, y0, x1, y1, seed, amp) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
  c.beginPath(); c.moveTo(x0, y0);
  for (let i = 1; i < 4; i++) { const k = (hash(seed + i) - 0.5) * amp; c.lineTo(x0 + dx * i / 4 - dy / len * k, y0 + dy * i / 4 + dx / len * k); }
  c.lineTo(x1, y1); c.stroke();
}
function leafAt(c, x, y, r, rot, col) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col;
  c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.8, r, 0); c.quadraticCurveTo(0, r * 0.8, -r, 0); c.fill(); c.restore();
}
function diamond(c, x, y, r, rot, col, edge) {
  c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(0, -r * 1.7); c.lineTo(r, 0); c.lineTo(0, r * 1.7); c.lineTo(-r, 0); c.closePath();
  c.fillStyle = col; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = 1; c.stroke(); } c.restore();
}

/* Usta mührü (Sv. 5): yerde dönen altın halka. */
function masterSeal(c, t, R, col) {
  c.save(); c.translate(0, 16); c.scale(1, 0.42); c.rotate(t * 0.7);
  c.lineWidth = 2.4; c.strokeStyle = '#ffe89e'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
  c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath();
  for (let i = 0; i <= 5; i++) { const a = i * TAU * 2 / 5; if (i) c.lineTo(Math.cos(a) * R, Math.sin(a) * R); else c.moveTo(R, 0); }
  c.stroke(); c.restore();
}

/* Işımalar dünya koordinatıyla, karakterin dönüşümü kurulmadan önce basılır. */
function auraGlow(c, h, v) {
  const { id, lv } = h, sk = SKINS[id], k = (lv - 1) / 4, R = AURA_R[id] * (1 + k * 0.42) * HERO_SCALE;
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = h.alpha * (0.20 + id * 0.02 + k * 0.34) * (0.88 + 0.12 * Math.sin(h.t * 3));
  halo(c, v, h.x, h.y + 14 * HERO_SCALE, R * 1.35, sk.fx, R * 0.62);
  halo(c, v, h.x, h.y - 8 * HERO_SCALE, R * 1.25, id === 6 || id === 9 ? sk.fx2 : sk.fx);
  c.globalCompositeOperation = 'source-over';
}
function auraBehind(c, id, lv, t, light) {
  const sk = SKINS[id], k = (lv - 1) / 4, R = AURA_R[id] * (1 + k * 0.42);
  if (id === 8) { // güneş kursu
    const n = 10 + lv * 2; c.save(); c.translate(0, -12); c.rotate(t * 0.4); c.globalAlpha *= 0.34 + k * 0.4; c.fillStyle = sk.fx; c.beginPath();
    for (let i = 0; i < n; i++) { const a = i * TAU / n, r = R * (i % 2 ? 1.12 : 0.9); c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a - 0.09) * R * 0.5, Math.sin(a - 0.09) * R * 0.5); c.lineTo(Math.cos(a + 0.09) * R * 0.5, Math.sin(a + 0.09) * R * 0.5); }
    c.fill(); c.restore();
  }
  if (lv >= 5) masterSeal(c, t, R * 0.95, sk.fx2);
  orbit(c, id, lv, t, light, false);
}

/* Karakterin çevresinde dönen kostüme özgü unsurlar; arkadakiler gövdeden önce, öndekiler sonra çizilir. */
function orbit(c, id, lv, t, light, front) {
  const sk = SKINS[id], k = (lv - 1) / 4, R = AURA_R[id] * (1 + k * 0.3), alpha = c.globalAlpha;
  const each = (n, speed, fn) => { for (let i = 0; i < n; i++) { const a = t * speed + i * TAU / n; if ((Math.sin(a) > 0) === front) fn(a, i); } };
  switch (id) {
    case 0: // tozlu rüzgâr
      each(lv + 1, 1.5, (a, i) => { c.globalAlpha = alpha * 0.7; disc(c, Math.cos(a) * R * 1.1, 8 + Math.sin(a) * 7 - (i % 3) * 7, 1.3 + k, '#d8c7a8'); }); break;
    case 1: // çelik kalkan levhaları
      each(1 + Math.ceil(lv / 1.5), 1.3, a => { c.globalAlpha = alpha * 0.9; c.save(); c.translate(Math.cos(a) * R * 1.15, -2 + Math.sin(a) * 8); c.scale(0.55 + 0.45 * Math.abs(Math.cos(a)), 1); ink(c, 'M-4,-5 L4,-5 L4,1 L0,6 L-4,1 Z', '#cfe4fb', '#2c5d92', 1.3); c.restore(); }); break;
    case 2: // düşen sakura yaprakları
      for (let i = 0; i < 2 + lv; i++) { const u = (t * 0.38 + hash(i)) % 1, x = (hash(i + 9) - 0.5) * R * 2.5 + Math.sin(t * 2 + i) * 5; if ((i % 2 === 0) !== front) continue; c.globalAlpha = alpha * Math.sin(u * Math.PI); leafAt(c, x, -40 + u * 56, 3 + k, t * 2 + i, i % 3 ? sk.fx2 : sk.fx); } break;
    case 3: // yaprak girdabı
      each(2 + lv, 2, (a, i) => { c.globalAlpha = alpha * 0.95; leafAt(c, Math.cos(a) * R * 1.15, 6 - (i % 4) * 9 + Math.sin(a) * 7, 4 + k * 1.4, a + 1.6, i % 2 ? sk.fx : sk.fx2); }); break;
    case 4: { // gövdeye sıçrayan elektrik
      const step = Math.floor(t * 14); c.strokeStyle = sk.fx2; c.lineWidth = 1.5 + k * 0.6; c.lineCap = 'round';
      for (let i = 0; i < 1 + lv; i++) { if (hash(step + i * 7) < 0.35 || (i % 2 === 0) !== front) continue; const a = hash(step * 3 + i) * TAU, b = a + 0.8 + hash(i + step); c.globalAlpha = alpha * 0.9; c.strokeStyle = i % 2 ? sk.fx : sk.fx2; zigzag(c, Math.cos(a) * R, -6 + Math.sin(a) * R * 0.9, Math.cos(b) * R * 0.95, -6 + Math.sin(b) * R * 0.85, step + i * 5, 11); } break; }
    case 5: // ayaktan yükselen alevler
      if (light) c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4 + lv * 2; i++) { if ((i % 2 === 0) !== front) continue; const u = (t * 1.1 + hash(i)) % 1, x = (hash(i + 3) - 0.5) * R * 1.9; c.globalAlpha = alpha * (1 - u) * 0.75; glow(c, x + Math.sin(t * 5 + i) * 2, 16 - u * (20 + R * 0.6), (7 + k * 4) * (1 - u * 0.6), i % 3 ? sk.fx : sk.fx2); } break;
    case 6: // karanlık duman ve yüzen kırıklar
      for (let i = 0; i < 3 + lv; i++) { if ((i % 2 === 0) !== front) continue; const u = (t * 0.6 + hash(i)) % 1; c.globalAlpha = alpha * Math.sin(u * Math.PI) * 0.6; glow(c, (hash(i + 5) - 0.5) * R * 2.1, 18 - u * 26, 11 + k * 5, '#3b1466'); }
      each(2 + Math.ceil(lv / 2), -1.2, a => { c.globalAlpha = alpha; diamond(c, Math.cos(a) * R * 1.12, -10 + Math.sin(a) * 9, 2.7 + k, a, '#2a0f52', sk.fx2); }); break;
    case 7: // eğik yörüngede gezegenler ve yıldızlar
      each(2 + Math.ceil(lv / 2), 1.6, (a, i) => { const x = Math.cos(a) * R * 1.2, y = -6 + Math.sin(a) * 9 + Math.cos(a) * 7; c.globalAlpha = alpha; if (light) { c.globalCompositeOperation = 'lighter'; glow(c, x, y, 8 + k * 4, i % 2 ? sk.fx2 : sk.fx); c.globalCompositeOperation = 'source-over'; } disc(c, x, y, 2.6 + k, i % 2 ? sk.fx2 : i ? '#ffe28a' : sk.fx, INK, 1); });
      if (!front) for (let i = 0; i < 3 + lv * 2; i++) { c.globalAlpha = alpha * (0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))); disc(c, (hash(i) - 0.5) * R * 2.6, -36 + hash(i + 4) * 48, 0.9, '#ffffff'); } break;
    case 8: // korlar
      if (light) c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4 + lv * 2; i++) { if ((i % 2 === 0) !== front) continue; const u = (t * 0.7 + hash(i)) % 1, a = hash(i + 2) * TAU + t; c.globalAlpha = alpha * Math.sin(u * Math.PI); glow(c, Math.cos(a) * R * 1.05, 14 - u * 50, 5 + k * 3, i % 2 ? sk.fx : sk.fx2); } break;
    case 9: // prizma kırıkları ve ters yönde dönen ışıklar
      each(3 + lv, 1.1, (a, i) => { c.globalAlpha = alpha; diamond(c, Math.cos(a) * R * 1.15, -8 + Math.sin(a) * 12, 2.8 + k * 1.2, a * 1.7, i % 2 ? '#f5d0fe' : '#d6f1ff', i % 2 ? sk.fx : sk.fx2); });
      if (light) { c.globalCompositeOperation = 'lighter'; each(2 + Math.ceil(lv / 2), -2.1, (a, i) => { c.globalAlpha = alpha * 0.8; glow(c, Math.cos(a) * R * 0.95, -8 + Math.sin(a) * R * 0.8, 7 + k * 4, i % 2 ? sk.fx : sk.fx2); }); } break;
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = alpha;
  if (front && lv >= 5) { // Usta parıltısı: başın üstünde yanıp sönen yıldız
    const s = 0.5 + 0.5 * Math.sin(t * 4); c.globalAlpha = alpha * (0.35 + 0.65 * s); diamond(c, 13, -36, 1.6 + s * 1.6, 0, '#ffffff'); diamond(c, 13, -36, 1.6 + s * 1.6, Math.PI / 2, '#ffe89e'); c.globalAlpha = alpha;
  }
}

/* ==================== KARAKTER ==================== */
function drawCape(c, cape, dark, t, stride, back) {
  const col = dark ? SHADOW_CAPE[0] : cape[0], edge = dark ? SHADOW_CAPE[1] : cape[1], len = cape[2], form = cape[3], sway = Math.sin(t * 3.4) * 2 + stride * 1.5, y = 6 + len * 0.55, w = 11 + len * 0.18;
  c.beginPath(); c.moveTo(-8, -7);
  c.quadraticCurveTo(-w - 2 + sway * 0.4, y * 0.4, -w + sway, y);
  if (form === 0) c.quadraticCurveTo(sway, y + 4, w * 0.5 + sway, y);
  else if (form === 1) { c.lineTo(-w * 0.35 + sway * 1.3, y + 6); c.lineTo(w * 0.5 + sway, y - 1); }
  else for (let i = 1; i <= 5; i++) c.lineTo(-w + sway + i * w * 0.32, y + (i % 2 ? -4 : 4));
  c.quadraticCurveTo(w * 0.7, 0, 8, -7); c.closePath();
  c.fillStyle = col; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.7; c.stroke();
  c.beginPath(); c.moveTo(-w + 1 + sway, y - 2.4); c.quadraticCurveTo(sway, y + 1, w * 0.45 + sway, y - 2.8); c.strokeStyle = edge; c.lineWidth = 1.8; c.stroke();
  if (back) { c.beginPath(); c.moveTo(-3, -5); c.quadraticCurveTo(-4, 2, -4 + sway, y - 5); c.moveTo(3, -5); c.quadraticCurveTo(3, 2, 2 + sway, y - 5); c.strokeStyle = SHADE; c.stroke(); }
}
const stepX = (i, walk, move) => i * 4.6 + Math.sin(walk + (i > 0 ? Math.PI : 0)) * move * 3.6;
const stepY = (i, walk, move) => 15.4 - Math.max(0, Math.cos(walk + (i > 0 ? Math.PI : 0)) * move) * 3;
/* İki bacak aynı yolda: karakter başına sekiz yerine dört çizgi. simple: çizme ayrı çizilmez (iki çizgi). */
export function drawLegs(c, walk, move, col, w = 5, line = INK, simple = false) {
  const lx = stepX(-1, walk, move), ly = stepY(-1, walk, move), rx = stepX(1, walk, move), ry = stepY(1, walk, move);
  c.lineCap = 'round';
  c.beginPath(); c.moveTo(-4.4, 8); c.lineTo(lx, ly); if (simple) c.lineTo(lx + 2.6, ly + 0.6);
  c.moveTo(4.4, 8); c.lineTo(rx, ry); if (simple) c.lineTo(rx + 2.6, ry + 0.6);
  c.strokeStyle = line; c.lineWidth = w + 2.6; c.stroke(); c.strokeStyle = col; c.lineWidth = w; c.stroke();
  if (simple) return;
  c.beginPath(); c.moveTo(lx, ly + 0.6); c.lineTo(lx + 2.6, ly + 0.6); c.moveTo(rx, ry + 0.6); c.lineTo(rx + 2.6, ry + 0.6);
  c.strokeStyle = line; c.lineWidth = w + 2; c.stroke(); c.strokeStyle = col; c.lineWidth = w - 0.8; c.stroke();
}

const SHADOW_CAPE = ['#140a30', '#8f7bd0'], SHADOW_BOOTS = '#150b30'; // ayna rakibinin pelerini ve çizmesi
/* Sade ayarda sırt, pelerin, gövde ve baş tek görüntüdür. */
for (const [id, p] of PARTS.entries()) {
  const look = HEROES[id], box = [-44, -52, 88, 86], put = (c, paint) => { if (paint) { c.save(); paint(c); c.restore(); } };
  p.front = part(box, c => { put(c, look.back); drawCape(c, look.cape, false, 0, 0, false); put(c, look.torso); put(c, look.head); }, SKINS[id].fx);
  p.behind = part(box, c => { put(c, look.torso); drawCape(c, look.cape, false, 0, 0, true); put(c, look.back); put(c, look.rear); }, SKINS[id].fx);
}
/* Kılıç ve onu tutan el. */
function drawBlade(c, p, look, id, lv, aim, flip, boots, res, tint, shine) {
  const x = Math.cos(aim) * 11, y = 1 + Math.sin(aim) * 7;
  c.save(); c.translate(x, y); c.rotate(aim); if (flip < 0) c.scale(1, -1);
  if (shine) {
    const a = c.globalAlpha; c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * (0.10 + id * 0.018 + lv * 0.055);
    flatGlow(c, look.len * 0.58, 0, look.len * 0.62, 9 + lv * 1.6, SKINS[id].fx); c.globalCompositeOperation = 'source-over'; c.globalAlpha = a;
  }
  stamp(c, p.blade, res, tint); c.restore();
  disc(c, x, y, 3.4, boots, INK, 1.4);
}
/* exact: ölçeklenmeden kopyalanabilir. Ayna zeminindeki yansıma (v.flipY) ters çizildiği için kopyalanamaz. */
function heroPart(c, part, v, exact, x, y, dx, dy, flip, res, tint) {
  if (!part) return;
  if (exact) { c.save(); stampFlat(c, part, v, x + dx * flip * HERO_SCALE, y + dy * HERO_SCALE, HERO_SCALE, flip, tint); c.restore(); return; }
  c.translate(dx, dy); stamp(c, part, res, tint); c.translate(-dx, -dy);
}
/* h: { x, y, angle, swing, swinging, walk, move, id, lv, alpha, t }
 * res: hazır görüntü çözünürlüğü (0: vektör). v: { halo, light, trim, k, ox, oy }. bare: yalnızca gövde (gölge izi, gölge ordusu). */
export function drawHero(c, h, res, v, tint = 0, bare = false) {
  const { id, lv, t } = h, p = PARTS[id], look = HEROES[id];
  const dark = tint === TINT.shadow, plain = !tint || dark; // plain: parlama ve donma dışında; pelerin ve bacaklar da çizilir
  const boots = dark ? SHADOW_BOOTS : look.boots;
  const back = Math.sin(h.angle) < -0.5, flip = Math.cos(h.angle) < 0 ? -1 : 1;
  const bob = h.move > 0 ? Math.abs(Math.sin(h.walk)) * 1.8 * h.move : Math.sin(t * 2.6) * 0.7;
  /* Boştayken kılıç hafif kalkık durur; savuruşta tam kesik yönünü izler. */
  const aim = h.angle + (h.swinging ? h.swing : -0.5 * flip);
  const bladeUp = Math.sin(aim) < -0.25, shine = v.halo && !bare && plain && id >= 1;
  c.save();
  c.globalAlpha = h.alpha; c.lineJoin = 'round';
  if (!bare) {
    oval(c, h.x, h.y + 16.6 * HERO_SCALE, 15 * HERO_SCALE, 5.4 * HERO_SCALE, 'rgba(0,0,0,0.38)');
    if (v.halo) { auraGlow(c, h, v); c.globalAlpha = h.alpha; }
  }
  c.translate(h.x, h.y); c.scale(HERO_SCALE, HERO_SCALE);
  if (!bare) {
    if (v.trim) auraBehind(c, id, lv, t, v.light);
    else { c.beginPath(); c.ellipse(0, 16.6, 19, 7.4, 0, 0, TAU); c.strokeStyle = SKINS[id].fx; c.lineWidth = 2; c.stroke(); } // sade ayar: kostümün rengi tek halka
  }
  c.translate(0, -bob);

  if (bladeUp) drawBlade(c, p, look, id, lv, aim, flip, boots, res, tint, shine);
  if (v.k && (bare ? v.body < 2 : !v.body) && tint !== GHOST) { // Orta'da yalnızca gölge ordusu, Düşük'te herkes tek görüntü
    c.scale(flip, 1); drawLegs(c, h.walk, h.move, boots, 5, INK, true);
    stampFlat(c, back ? p.behind : p.front, v, h.x, h.y - bob * HERO_SCALE, HERO_SCALE, flip, tint);
    c.translate(h.x, h.y); c.scale(HERO_SCALE, HERO_SCALE); c.translate(0, -bob);
    if (!bladeUp) drawBlade(c, p, look, id, lv, aim, flip, boots, res, tint, false);
    c.restore();
    return;
  }
  const exact = v.k > 0 && !v.flipY, y = h.y - bob * HERO_SCALE;
  c.save(); c.scale(flip, 1);
  if (!back) { heroPart(c, p.back, v, exact, h.x, y, 0, 0, flip, res, tint); if (plain) drawCape(c, look.cape, dark, t, h.move, false); }
  if (plain) drawLegs(c, h.walk, h.move, boots);
  heroPart(c, p.torso, v, exact, h.x, y, 0, 0, flip, res, tint);
  if (back) { if (plain) drawCape(c, look.cape, dark, t, h.move, true); heroPart(c, p.back, v, exact, h.x, y, 0, 0, flip, res, tint); }
  heroPart(c, back ? p.rear : p.head, v, exact, h.x, y, h.move * 0.8, Math.sin(h.walk * 2) * h.move * 0.5, flip, res, tint);
  c.restore();
  if (!bladeUp) drawBlade(c, p, look, id, lv, aim, flip, boots, res, tint, shine);
  if (!bare && v.trim) orbit(c, id, lv, t, v.light, true);
  c.restore();
}
/* Karakterin görüntülerini savaş başlamadan sıraya alır. */
export function warmHero(id, v, tints) {
  const p = PARTS[id];
  for (const tint of tints) {
    warm(p.blade, v.res(HERO_SCALE), tint);
    for (const k of v.body ? ['back', 'rear', 'head', 'torso'] : ['behind', 'front']) warmFlat(p[k], v, HERO_SCALE, tint);
  }
}
export const GHOST = TINT.ghost;

/* ==================== KILIÇ İZİ ==================== */
const STEPS = 14;
/* Uçları incelen hilal: dış kenar R, ortadaki kalınlık th. */
function crescent(c, R, th, from, to) {
  c.beginPath();
  for (let i = 0; i <= STEPS; i++) { const a = from + (to - from) * i / STEPS; if (i) c.lineTo(Math.cos(a) * R, Math.sin(a) * R); else c.moveTo(Math.cos(a) * R, Math.sin(a) * R); }
  for (let i = STEPS - 1; i > 0; i--) { const u = i / STEPS, a = from + (to - from) * u, r = R - th * Math.pow(Math.sin(u * Math.PI), 0.7) * (0.55 + 0.45 * u); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.closePath();
}
function arcLine(c, R, from, to, col, w) { c.beginPath(); c.arc(0, 0, R, Math.min(from, to), Math.max(from, to)); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
/* İz boyunca eşit aralıklı n nokta. */
function along(n, from, to, fn) { for (let i = 0; i < n; i++) fn(from + (to - from) * (i + 0.7) / n, i); }
function tongues(c, R, from, to, n, h, t, col) {
  c.fillStyle = col; c.beginPath();
  along(n, from, to, (a, i) => { const w = Math.abs(to - from) / n * 0.55, q = h * (0.6 + 0.4 * Math.sin(t * 22 + i * 2.3)), lean = (to > from ? -1 : 1) * 0.08;
    c.moveTo(Math.cos(a - w) * R * 0.97, Math.sin(a - w) * R * 0.97); c.lineTo(Math.cos(a + lean) * (R + q), Math.sin(a + lean) * (R + q)); c.lineTo(Math.cos(a + w) * R * 0.97, Math.sin(a + w) * R * 0.97); });
  c.fill();
}
const TRAILS = [
  (c, s, R, a, b, k) => { arcLine(c, R * 0.72, a, b, s.col2, 1.5 + k * 1.5); },
  (c, s, R, a, b, k) => { arcLine(c, R * 1.04, a, b, '#ffffff', 1.6 + k); arcLine(c, R * 0.62, a, b, s.col, 1.5 + k * 1.5); },
  (c, s, R, a, b, k, t) => { along(3 + Math.round(k * 5), a, b, (q, i) => leafAt(c, Math.cos(q) * R * (1.02 + (i % 2) * 0.09), Math.sin(q) * R * (1.02 + (i % 2) * 0.09), 4 + k * 2, q * 3 + t * 5, i % 2 ? s.col2 : '#ffffff')); arcLine(c, R * 0.66, a, b, s.col, 2 + k * 2); },
  (c, s, R, a, b, k, t) => { arcLine(c, R * 0.84, a, b, s.col2, 1.6 + k); arcLine(c, R * 0.64, a, b, s.col, 1.6 + k); along(3 + Math.round(k * 5), a, b, (q, i) => leafAt(c, Math.cos(q) * R * 0.92, Math.sin(q) * R * 0.92, 5 + k * 2, q + 1.6 + t * 3, i % 2 ? s.col2 : s.col)); },
  (c, s, R, a, b, k, t) => { const n = 9, step = Math.floor(t * 24); c.strokeStyle = s.col2; c.lineWidth = 2.4 + k * 1.8; for (let l = 0; l < 1 + Math.round(k * 2); l++) { c.beginPath(); for (let i = 0; i <= n; i++) { const q = a + (b - a) * i / n, r = R * (0.93 - l * 0.16) + (hash(step + i + l * 9) - 0.5) * R * 0.22; if (i) c.lineTo(Math.cos(q) * r, Math.sin(q) * r); else c.moveTo(Math.cos(q) * r, Math.sin(q) * r); } c.stroke(); } },
  (c, s, R, a, b, k, t) => { tongues(c, R, a, b, 7, 16 + k * 16, t, s.col); tongues(c, R * 0.94, a, b, 7, 9 + k * 10, t + 1, s.col2); },
  (c, s, R, a, b, k) => { arcLine(c, R * 1.05, a, b, s.col2, 2.5 + k * 2); arcLine(c, R * 0.58, a, b, s.col, 2 + k); along(3 + Math.round(k * 4), a, b, (q, i) => diamond(c, Math.cos(q) * R * (1.1 + (i % 2) * 0.1), Math.sin(q) * R * (1.1 + (i % 2) * 0.1), 3 + k * 2, q, '#1a0833', s.col2)); },
  (c, s, R, a, b, k, t) => { arcLine(c, R * 0.66, a, b, s.col2, 3 + k * 2); arcLine(c, R * 0.5, a, b, '#7c5cff', 2 + k); along(5 + Math.round(k * 6), a, b, (q, i) => { const r = R * (0.75 + hash(i) * 0.42), z = 3 + hash(i + 3) * 3 + k * 2; diamond(c, Math.cos(q) * r, Math.sin(q) * r, z * 0.5, t * 2 + i, '#ffffff'); diamond(c, Math.cos(q) * r, Math.sin(q) * r, z * 0.5, t * 2 + i + Math.PI / 2, i % 2 ? s.col : s.col2); }); },
  (c, s, R, a, b, k, t) => { for (const f of [0.78, 0.6]) { crescent(c, R * f, R * 0.09, a, b); c.fillStyle = s.col; c.fill(); } tongues(c, R, a, b, 9, 18 + k * 18, t, s.col2); tongues(c, R * 0.95, a, b, 9, 10 + k * 10, t + 2, '#fff3b0'); },
  (c, s, R, a, b, k, t) => { crescent(c, R * 1.09, R * 0.1, a, b); c.fillStyle = s.col2; c.fill(); crescent(c, R * 0.7, R * 0.1, a, b); c.fillStyle = s.col2; c.fill(); arcLine(c, R * 0.52, a, b, '#ffffff', 1.5 + k); along(4 + Math.round(k * 5), a, b, (q, i) => diamond(c, Math.cos(q) * R * (1.14 + (i % 3) * 0.08), Math.sin(q) * R * (1.14 + (i % 3) * 0.08), 3 + k * 2.4, q + t * 3, i % 2 ? '#f5d0fe' : '#d6f1ff')); }
];

/* s: { x, y, angle, arc, reach, dir, life, maxLife, id, lv, col, col2 }. id < 0: kostümsüz (boss sarsıntısı, yetenek halkası). */
export function drawSlash(c, s, t, v) {
  const p = 1 - s.life / s.maxLife, open = Math.min(1, p / 0.4), tail = Math.max(0, (p - 0.3) / 0.7);
  const from0 = s.angle - s.dir * s.arc / 2, head = 1 - (1 - open) * (1 - open);
  const a = from0 + s.dir * s.arc * tail * 0.75, b = from0 + s.dir * s.arc * Math.max(head, tail * 0.75 + 0.02);
  const fade = p < 0.45 ? 1 : 1 - (p - 0.45) / 0.55, k = (s.lv - 1) / 4, R = s.reach * (0.94 + p * 0.08), th = R * (s.id < 0 ? 0.16 : 0.24 + s.id * 0.012 + k * 0.1);
  c.save(); c.translate(s.x, s.y); c.lineCap = 'round'; c.lineJoin = 'round';
  if (!v.trim) { // sade ayar: kesiğin yönü ve menzili tek yay
    c.globalAlpha = fade * 0.85; arcLine(c, R * 0.97, a, b, s.col, 7); arcLine(c, R * 0.97, a, b, '#ffffff', 2.4); c.restore();
    return;
  }
  if (s.id === 6 || s.id === 9) { crescent(c, R * 1.02, th * 1.35, a, b); c.globalAlpha = fade * 0.75; c.fillStyle = '#0a0414'; c.fill(); }
  crescent(c, R, th, a, b); c.globalAlpha = fade * (0.55 + k * 0.25); c.fillStyle = s.col; c.fill();
  if (s.id >= 0) { c.globalAlpha = fade * (0.6 + k * 0.4); TRAILS[s.id](c, s, R, a, b, k, t); }
  if (v.light) c.globalCompositeOperation = 'lighter';
  crescent(c, R * 0.985, th * 0.42, a, b); c.globalAlpha = fade * (0.4 + k * 0.2); c.fillStyle = s.col2; c.fill();
  if (s.lv >= 5) { c.globalAlpha = fade * 0.9; arcLine(c, R * 0.99, a, b, '#ffffff', 2.2); }
  c.restore();
}
