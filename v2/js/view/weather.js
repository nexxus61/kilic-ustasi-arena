/* ============================================================================
 * weather.js — Çağın havası: süzülen kül, kar, kor, zaman tozu ve titreyen ışık. Zemin gibi önbellekte durmaz, her karede çizilen tek arena katmanıdır;
 * bu yüzden tane sayısı sabittir, yeri saatten hesaplanır ve kare başına hiçbir nesne üretilmez. Savaş bilgisi taşımaz: seviye düşünce azalır.
 * ==========================================================================*/
import { ARENA } from '../core/tuning.js';
import { TAU } from '../core/geometry.js';

const MOST = 46, seed = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const SEEDS = Array.from({ length: MOST }, (_, i) => Object.freeze({ x: seed(i), y: seed(i + 100), z: 0.45 + seed(i + 200) * 0.55, a: seed(i + 300) * TAU })); // z: derinliği; yakındaki iri ve hızlıdır
/* vx, vy: saniyedeki yolu • sway: sağa sola salınımı • size • ink: renkleri • kind: 'toz' kare, 'cizgi' yolu boyunca ince çizgi, 'cam' dönen kırık • n: yüksek seviyedeki sayısı
 * lights: [x, y, yarıçap, renk, saydamlık, titreme]; ışığın yeri arena birimidir • mist: yatay sürüklenen sis [renk, saydamlık, hız, adet] */
const FLAMES = [0.2, 0.5, 0.8].flatMap(k => [[-20, ARENA.h * k], [ARENA.w + 20, ARENA.h * k]]);
const AIR = Object.freeze([
  { n: 30, kind: 'toz', vx: 7, vy: -17, sway: 14, size: 3, ink: ['rgba(188,178,184,0.34)', 'rgba(140,128,134,0.4)', 'rgba(214,150,104,0.3)'] },
  { n: 20, kind: 'cam', vx: 9, vy: 11, sway: 18, size: 6, ink: ['rgba(224,250,255,0.42)', 'rgba(150,222,244,0.32)', 'rgba(255,255,255,0.5)'], lights: [[ARENA.w * 0.3, ARENA.h * 0.3, 210, '170,232,255', 0.07, 0.5], [ARENA.w * 0.72, ARENA.h * 0.7, 230, '170,232,255', 0.06, 0.4]] },
  { n: 44, kind: 'cizgi', vx: 12, vy: -92, sway: 24, size: 3.2, ink: ['rgba(255,150,60,0.75)', 'rgba(255,206,120,0.8)', 'rgba(255,96,40,0.65)'], lights: [[ARENA.w * 0.5, ARENA.h + 10, 420, '255,112,40', 0.11, 1.6]] },
  { n: 40, kind: 'cizgi', vx: 210, vy: 38, sway: 10, size: 2.6, ink: ['rgba(240,248,255,0.5)', 'rgba(206,226,250,0.42)'], mist: ['214,230,252', 0.1, 46, 3] },
  { n: 20, kind: 'toz', vx: 4, vy: -26, sway: 16, size: 2.8, ink: ['rgba(255,200,112,0.55)', 'rgba(255,232,176,0.5)'], lights: FLAMES.map(([x, y], i) => [x, y, 150, '255,170,76', 0.2, 6 + i]) },
  { n: 24, kind: 'toz', vx: -12, vy: -9, sway: 16, size: 3.6, ink: ['rgba(120,110,136,0.4)', 'rgba(74,66,90,0.5)', 'rgba(176,156,214,0.3)'], mist: ['36,30,48', 0.3, 15, 3] },
  { n: 38, kind: 'toz', vx: 0, vy: -44, sway: 7, size: 2.6, ink: ['rgba(255,226,142,0.55)', 'rgba(196,184,152,0.42)', 'rgba(255,246,206,0.5)'] }, // kum yukarı akar
  { n: 32, kind: 'toz', vx: -9, vy: 20, sway: 22, size: 3.2, ink: ['rgba(222,84,102,0.46)', 'rgba(142,40,58,0.55)', 'rgba(255,160,166,0.3)'], mist: ['176,44,66', 0.12, 13, 3], lights: [[ARENA.w * 0.5, ARENA.h * 0.12, 330, '232,76,98', 0.08, 0.5]] },
  { n: 26, kind: 'toz', vx: 2, vy: -3, sway: 5, size: 2, ink: ['rgba(206,216,255,0.7)', 'rgba(150,164,240,0.5)'] },
  { n: 26, kind: 'toz', vx: 3, vy: 12, sway: 12, size: 2.6, ink: ['rgba(255,226,150,0.5)', 'rgba(206,196,160,0.36)'], lights: [[ARENA.w * 0.36, ARENA.h * 0.34, 260, '255,226,150', 0.06, 0.35], [ARENA.w * 0.64, ARENA.h * 0.34, 260, '255,226,150', 0.06, 0.45]] }
].map(Object.freeze));
const MIRROR = Object.freeze({ n: 26, kind: 'cam', vx: -7, vy: -10, sway: 20, size: 6, ink: ['rgba(238,228,255,0.46)', 'rgba(180,146,250,0.4)', 'rgba(255,255,255,0.5)'], lights: [[ARENA.w / 2, ARENA.h / 2, 330, '172,136,255', 0.12, 0.7]] });
export const airOf = (cag, ayna) => (ayna ? MIRROR : AIR[Math.max(0, Math.min(AIR.length, cag || 1) - 1)]);
/* Sahnesi olan bölümün ışığı: 500'de mühür nabız gibi atar, 750'de ay halesi, 1000'de Taht'ın önü */
const GRAND = Object.freeze({ 500: [ARENA.w / 2, ARENA.h / 2, 400, '255,196,104', 0.2, 1.3], 750: [ARENA.w / 2, 210, 300, '240,92,112', 0.13, 0.8], 1000: [ARENA.w / 2, 90, 380, '190,150,255', 0.14, 0.9] });

/* Yumuşak ışık lekesi renk başına bir kez boyanır; ışık da sis de onu büyüterek kullanır. */
const spots = new Map();
function spot(rgb) { let c = spots.get(rgb); if (!c) { c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), s = g.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, `rgba(${rgb},1)`); s.addColorStop(0.5, `rgba(${rgb},0.34)`); s.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = s; g.fillRect(0, 0, 64, 64); spots.set(rgb, c); } return c; }
const wrap = (v, size) => ((v % size) + size) % size;
function beam(g, [x, y, r, rgb, alpha, pace], t) { g.globalAlpha = alpha * (0.76 + 0.24 * Math.sin(t * pace * 2 + x)); g.drawImage(spot(rgb), x - r, y - r, r * 2, r * 2); }

/* Zeminin hemen üstü: ışık ve yere yatan sis. p: kalite • see: kameranın gördüğü dikdörtgen */
export function drawGlow(g, air, oda, p, t, see) {
  if (!p.light) return;
  if (air.lights) for (const l of air.lights) beam(g, l, t); if (GRAND[oda]) beam(g, GRAND[oda], t);
  if (air.mist && p.trim) { const [rgb, alpha, pace, n] = air.mist, c = spot(rgb); for (let i = 0; i < n; i++) { const w = 620, x = see.x + wrap(i * 377 + t * pace * (0.8 + i * 0.25) - see.x, see.w + w) - w, y = see.y + (i + 0.5) / n * see.h; g.globalAlpha = alpha; g.drawImage(c, x, y - 80 + Math.sin(t * 0.3 + i) * 24, w, 170); } }
  g.globalAlpha = 1;
}
/* Savaşçıların üstü: süzülen taneler. calm: hareketi azaltan oyuncuda neredeyse durur. */
export function drawAir(g, air, p, t, see, calm) {
  const n = Math.round(Math.min(MOST, air.n) * p.pMult), clock = calm ? t * 0.15 : t; if (n < 1) return;
  for (let c = 0; c < air.ink.length; c++) {
    g.beginPath();
    for (let i = c; i < n; i += air.ink.length) {
      const s = SEEDS[i], x = see.x + wrap(s.x * see.w * 3 + air.vx * s.z * clock + Math.sin(clock * 0.7 + s.a) * air.sway - see.x, see.w), y = see.y + wrap(s.y * see.h * 3 + air.vy * s.z * clock + Math.cos(clock * 0.5 + s.a) * air.sway * 0.4 - see.y, see.h), k = air.size * s.z;
      if (air.kind === 'toz') g.rect(x - k / 2, y - k / 2, k, k);
      else if (air.kind === 'cizgi') { const l = 9 * s.z / Math.hypot(air.vx, air.vy), dx = air.vx * l, dy = air.vy * l; g.moveTo(x, y); g.lineTo(x + dx - dy * 0.09, y + dy + dx * 0.09); g.lineTo(x + dx + dy * 0.09, y + dy - dx * 0.09); }
      else { const a = s.a + clock * 0.5, b = Math.cos(a) * k, d = Math.sin(a) * k; g.moveTo(x + b, y + d); g.lineTo(x - d * 0.6, y + b * 0.6); g.lineTo(x - b * 0.7, y - d * 0.7); }
    }
    g.fillStyle = air.ink[c]; g.fill();
  }
}
