/* ============================================================================
 * arena.js — Zemin ve duvarlar. Bir kez çizilip saklanır, savaşta yalnızca kopyalanır; ölçek veya seviye değişince yeniden kurulur.
 * Zemin bilerek soluktur: uyarılar ve karakterler öne çıkmalı. Çağın döşemesi ve mimarisi epochs.js'tedir; hareketli ışığı ve havası weather.js'te.
 * ==========================================================================*/
import { ARENA } from '../core/tuning.js';
import { TAU, createRandom } from '../core/geometry.js';
import { epochOfArena, ownsMedal } from './epochs.js';
import { EMBLEM, ageOf } from './styles.js';

export const WALL = 56; // duvar kalınlığı, arena dışında

export const WHOLE = Object.freeze({ x: -WALL, y: -WALL, w: ARENA.w + WALL * 2, h: ARENA.h + WALL * 2 });

/* Saklanan zeminin en çok pikseli. 13 inç iPad'de bütün arena bunun üstüne çıkar ve iOS sayfanın tuval belleğini boşaltabilirdi: ölçek iner, çizerken büyütülür. */
export const FLOOR_MAX = 8e6;
export const floorScale = (scale, area = WHOLE) => Math.min(scale, Math.sqrt(FLOOR_MAX / (area.w * area.h)));
/* area: çizilecek parça (arena birimi). Yakından bakan menü sahnesi yalnızca gördüğünü saklar, yoksa tablet belleği taşar.
 * dress: zeminin giysisi { ayna: düello arenası, amblem: ortadaki işaret (Vitrin), cag: yolun çağı, oda: sahnesi olan bölüm (500, 750, 1000) } */
export function paintArena(scale, trim, area = WHOLE, { ayna = false, amblem = 'kilic', cag = 1, oda = 0 } = {}) {
  const c = document.createElement('canvas'), { w: W, h: H } = WHOLE, R = createRandom(11);
  c.width = Math.ceil(area.w * scale); c.height = Math.ceil(area.h * scale);
  const g = c.getContext('2d', { alpha: false });
  g.setTransform(scale, 0, 0, scale, -area.x * scale, -area.y * scale);
  g.fillStyle = '#0d0a11'; g.fillRect(-WALL, -WALL, W, H);
  const age = ageOf(cag), [fire, core, rgb] = age.lamba, lamp = ayna ? COLD : { fire, core, glow: [`rgba(${rgb},0.17)`, `rgba(${rgb},0)`] }, epoch = epochOfArena(cag, ayna), kit = { R, trim, wall: WALL, age, oda };
  epoch.floor(g, kit); circle(g, amblem, ownsMedal(cag, ayna)); if (ayna) shards(g); epoch.frame(g, kit); rim(g, trim && !epoch.dark, lamp, age); epoch.light?.(g, kit); shade(g, epoch.dark ? null : lamp);
  return c;
}
/* Ortadaki oyma halka: yön duygusu verir, uyarıyla karışmasın diye yalnızca taştan koyu. */
function circle(g, amblem, bare) {
  const x = ARENA.w / 2, y = ARENA.h / 2;
  if (!bare) {
    g.strokeStyle = 'rgba(10,6,12,0.4)'; g.lineWidth = 7; ring(g, x, y, 232); g.lineWidth = 3; ring(g, x, y, 212);
    g.strokeStyle = 'rgba(214,196,160,0.09)'; g.lineWidth = 2; ring(g, x, y, 236);
    g.fillStyle = 'rgba(10,6,12,0.34)';
    for (let i = 0; i < 8; i++) { g.save(); g.translate(x, y); g.rotate(i * TAU / 8); g.beginPath(); g.moveTo(196, 0); g.lineTo(178, -9); g.lineTo(150, 0); g.lineTo(178, 9); g.fill(); g.restore(); }
  }
  g.fillStyle = 'rgba(10,6,12,0.3)';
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
/* Duvarın iç çizgisi: basılan yerin sınırı her çağda aynı okunur. */
function rim(g, lamps, lamp, { kenar }) {
  const { w, h } = ARENA;
  g.strokeStyle = kenar; g.lineWidth = 3; g.strokeRect(-1.5, -1.5, w + 3, h + 3);
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  if (lamps) for (const [x, y] of LAMPS) { g.fillStyle = '#3a2a16'; g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); g.strokeStyle = '#a7834a'; g.lineWidth = 3; g.stroke(); g.fillStyle = lamp.fire; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.fillStyle = lamp.core; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
}
export const LAMPS = [0.2, 0.5, 0.8].flatMap(k => [[ARENA.w * k, -26], [ARENA.w * k, ARENA.h + 26], [-26, ARENA.h * k], [ARENA.w + 26, ARENA.h * k]]);
const COLD = { fire: '#a37bff', core: '#f0e6ff', glow: ['rgba(163,123,255,0.2)', 'rgba(140,100,255,0)'] };
function shade(g, lamp) {
  if (lamp) for (const [x, y] of LAMPS) { const glow = g.createRadialGradient(x, y, 0, x, y, 170); lamp.glow.forEach((c, i) => glow.addColorStop(i, c)); g.fillStyle = glow; g.fillRect(x - 170, y - 170, 340, 340); }
  const v = g.createRadialGradient(ARENA.w / 2, ARENA.h / 2, 260, ARENA.w / 2, ARENA.h / 2, 760);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,2,8,0.42)'); g.fillStyle = v; g.fillRect(-WALL, -WALL, ARENA.w + WALL * 2, ARENA.h + WALL * 2);
}
