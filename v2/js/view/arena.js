/* ============================================================================
 * arena.js — Zemin ve duvarlar. Bir kez çizilip saklanır, savaşta yalnızca kopyalanır; ölçek veya seviye değişince yeniden kurulur.
 * Zemin bilerek soluktur: uyarılar ve karakterler öne çıkmalı.
 * ==========================================================================*/
import { ARENA } from '../core/tuning.js';
import { TAU, createRandom } from '../core/geometry.js';
import { EMBLEM, ageOf } from './styles.js';

export const WALL = 56; // duvar kalınlığı, arena dışında

export const WHOLE = Object.freeze({ x: -WALL, y: -WALL, w: ARENA.w + WALL * 2, h: ARENA.h + WALL * 2 });

/* Saklanan zeminin en çok pikseli. 13 inç iPad'de bütün arena bunun üstüne çıkar ve iOS sayfanın tuval belleğini boşaltabilirdi: ölçek iner, çizerken büyütülür. */
export const FLOOR_MAX = 8e6;
export const floorScale = (scale, area = WHOLE) => Math.min(scale, Math.sqrt(FLOOR_MAX / (area.w * area.h)));
/* area: çizilecek parça (arena birimi). Yakından bakan menü sahnesi yalnızca gördüğünü saklar, yoksa tablet belleği taşar.
 * dress: zeminin giysisi { ayna: düello arenası, amblem: ortadaki işaret (Vitrin), cag: yolun çağı } */
export function paintArena(scale, trim, area = WHOLE, { ayna = false, amblem = 'kilic', cag = 1 } = {}) {
  const c = document.createElement('canvas'), { w: W, h: H } = WHOLE, R = createRandom(11);
  c.width = Math.ceil(area.w * scale); c.height = Math.ceil(area.h * scale);
  const g = c.getContext('2d', { alpha: false });
  g.setTransform(scale, 0, 0, scale, -area.x * scale, -area.y * scale);
  g.fillStyle = '#0d0a11'; g.fillRect(-WALL, -WALL, W, H);
  const age = ageOf(cag), [fire, core, rgb] = age.lamba, lamp = ayna ? COLD : { fire, core, glow: [`rgba(${rgb},0.17)`, `rgba(${rgb},0)`] }; floor(g, R, trim, age); circle(g, amblem); if (ayna) shards(g); walls(g, R, trim, lamp, age); shade(g, lamp);
  return c;
}
function floor(g, R, trim, { ton, doy }) {
  g.fillStyle = `hsl(${ton}, ${doy}%, 17%)`; g.fillRect(0, 0, ARENA.w, ARENA.h);
  /* Büyük, eşit olmayan döşeme: 4 × 5 hücrelik bölmelere serpilen levhalar. */
  const cell = 80, cols = Math.ceil(ARENA.w / cell), rows = Math.ceil(ARENA.h / cell), used = new Set();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (used.has(`${c},${r}`)) continue;
    const free = (x, y) => x < cols && !used.has(`${x},${y}`), wide = free(c + 1, r) && R() < 0.55 ? 2 : 1, tall = R() < 0.4 && (wide === 1 || free(c + 1, r + 1)) ? 2 : 1;
    for (let i = 0; i < wide; i++) for (let j = 0; j < tall; j++) used.add(`${c + i},${r + j}`);
    const x = c * cell, y = r * cell, w = wide * cell, h = tall * cell;
    g.fillStyle = `hsl(${ton + R() * 22}, ${doy}%, ${23.5 + R() * 3}%)`; slab(g, x + 1, y + 1, w - 2, h - 2, 6); g.fill();
    if (!trim) continue;
    g.fillStyle = 'rgba(255,255,255,0.022)'; g.fillRect(x + 6, y + 3, w - 12, 2);
    g.fillStyle = 'rgba(0,0,0,0.10)'; for (let i = 0; i < 4; i++) g.fillRect(x + 8 + R() * (w - 18), y + 8 + R() * (h - 18), 2 + R() * 3, 2);
    if (R() < 0.14) crack(g, x + w * (0.2 + R() * 0.5), y + 16 + R() * 40, R);
  }
}
function slab(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function crack(g, x, y, R) {
  g.strokeStyle = 'rgba(8,5,10,0.42)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y);
  for (let i = 0, a = R() * TAU; i < 4; i++) { a += (R() - 0.5) * 1.3; x += Math.cos(a) * 11; y += Math.sin(a) * 9; g.lineTo(x, y); }
  g.stroke();
}
/* Ortadaki oyma halka: yön duygusu verir, uyarıyla karışmasın diye yalnızca taştan koyu. */
function circle(g, amblem) {
  const x = ARENA.w / 2, y = ARENA.h / 2;
  g.strokeStyle = 'rgba(10,6,12,0.4)'; g.lineWidth = 7; ring(g, x, y, 232); g.lineWidth = 3; ring(g, x, y, 212);
  g.strokeStyle = 'rgba(214,196,160,0.09)'; g.lineWidth = 2; ring(g, x, y, 236);
  g.fillStyle = 'rgba(10,6,12,0.34)';
  for (let i = 0; i < 8; i++) { g.save(); g.translate(x, y); g.rotate(i * TAU / 8); g.beginPath(); g.moveTo(196, 0); g.lineTo(178, -9); g.lineTo(150, 0); g.lineTo(178, 9); g.fill(); g.restore(); }
  g.save(); g.translate(x, y);
  (EMBLEM[amblem] || EMBLEM.kilic)(g);
  g.restore();
}
/* Düello arenası: ortadaki halka kırık bir aynadır. Uyarılar okunsun diye bu da soluktur. */
function shards(g) {
  const x = ARENA.w / 2, y = ARENA.h / 2, R = createRandom(29), rim = Array.from({ length: 11 }, (_, i) => (i + R() * 0.7) / 11 * TAU), mid = rim.map(a => [Math.cos(a + 0.12) * (84 + R() * 60), Math.sin(a + 0.12) * (84 + R() * 60)]);
  g.save(); g.translate(x, y);
  rim.forEach((a, i) => {
    const n = (i + 1) % rim.length, b = n ? rim[n] : rim[n] + TAU;
    g.beginPath(); g.moveTo(18, -12); g.lineTo(...mid[i]); g.arc(0, 0, 230, a, b); g.lineTo(...mid[n]); g.closePath(); g.fillStyle = `rgba(${i % 2 ? '150,140,215' : '118,108,178'},${0.07 + R() * 0.09})`; g.fill();
    g.strokeStyle = 'rgba(214,204,255,0.16)'; g.lineWidth = 1.6; g.stroke();
  });
  g.restore();
}
function ring(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
function walls(g, R, trim, lamp, { duvar, doy, kenar }) {
  const { w, h } = ARENA;
  g.fillStyle = '#1b1620';
  g.fillRect(-WALL, -WALL, w + WALL * 2, WALL); g.fillRect(-WALL, h, w + WALL * 2, WALL); g.fillRect(-WALL, 0, WALL, h); g.fillRect(w, 0, WALL, h);
  const brick = (x, y, bw, bh) => { g.fillStyle = `hsl(${duvar + R() * 30}, ${doy + 2}%, ${17 + R() * 5}%)`; slab(g, x + 1, y + 1, bw - 2, bh - 2, 4); g.fill(); };
  for (let k = 0; k < 2; k++) {
    const d = -26 - k * 27;
    for (let x = -WALL + (k ? 0 : -24); x < w + WALL; x += 62) { brick(x, d, 62, 27); brick(x, h - d - 27, 62, 27); }
    for (let y = k ? 0 : -24; y < h; y += 62) { brick(d, y, 27, 62); brick(w - d - 27, y, 27, 62); }
  }
  g.strokeStyle = kenar; g.lineWidth = 3; g.strokeRect(-1.5, -1.5, w + 3, h + 3);
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  if (trim) for (const [x, y] of LAMPS) { g.fillStyle = '#3a2a16'; g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); g.strokeStyle = '#a7834a'; g.lineWidth = 3; g.stroke(); g.fillStyle = lamp.fire; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.fillStyle = lamp.core; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
}
export const LAMPS = [0.2, 0.5, 0.8].flatMap(k => [[ARENA.w * k, -26], [ARENA.w * k, ARENA.h + 26], [-26, ARENA.h * k], [ARENA.w + 26, ARENA.h * k]]);
const COLD = { fire: '#a37bff', core: '#f0e6ff', glow: ['rgba(163,123,255,0.2)', 'rgba(140,100,255,0)'] };
function shade(g, lamp) {
  for (const [x, y] of LAMPS) { const glow = g.createRadialGradient(x, y, 0, x, y, 170); lamp.glow.forEach((c, i) => glow.addColorStop(i, c)); g.fillStyle = glow; g.fillRect(x - 170, y - 170, 340, 340); }
  const v = g.createRadialGradient(ARENA.w / 2, ARENA.h / 2, 260, ARENA.w / 2, ARENA.h / 2, 760);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,2,8,0.42)'); g.fillStyle = v; g.fillRect(-WALL, -WALL, ARENA.w + WALL * 2, ARENA.h + WALL * 2);
}
