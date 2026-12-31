/* ============================================================================
 * ghosts.js — Kahramanın ardında ve yanında beliren gölgeler: ATIL'ın bıraktığı siluetler ve yeminde yanında savaşan ortağın ruhu.
 * Siluet bir kez küçük bir tuvale basılır, sönene dek kopyalanır; ortak ise her karede kahramanın hamlesini kendi bedeniyle yapar.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { drawHero, drawSlash } from './figures.js';
import { rise } from './wisps.js';

const COUNT = 5, LIFE = 0.28, HALF = 62, EVERY = 0.045; // HALF: siluet tuvalinin yarı boyu (dünya birimi)
const HUE = { alaz: '#ffb066', sera: '#a9d8ff' }, HALO = { alaz: ['#ffd9a0', '255,190,110'], sera: ['#e6f4ff', '190,226,255'] };

export function createGhosts() {
  const list = Array.from({ length: COUNT }, () => ({ life: 0, x: 0, y: 0, c: null, g: null }));
  return { list, n: 0, wait: 0, drop() { for (const s of list) { if (s.c) s.c.width = s.c.height = 1; s.life = 0; } } };
}
/* Atılan kahramanın o anki silueti. px: tuval pikseli / dünya birimi */
export function castGhost(all, h, x, y, clock, px, dt) {
  all.wait -= dt; if (all.wait > 0) return; all.wait = EVERY; const s = all.list[all.n = (all.n + 1) % COUNT], size = Math.ceil(HALF * 2 * px);
  if (!s.c) { s.c = document.createElement('canvas'); s.g = s.c.getContext('2d'); } if (s.c.width !== size) s.c.width = s.c.height = size; const { g } = s;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, size, size); g.setTransform(px, 0, 0, px, (HALF - x) * px, (HALF + 10 - y) * px); drawHero(g, h, x, y, false, clock);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.78; g.globalCompositeOperation = 'source-atop'; g.fillStyle = HUE[h.kit.kahraman] || HUE.alaz; g.fillRect(0, 0, size, size); s.life = LIFE; s.x = x; s.y = y;
}
export function drawGhosts(g, all, dt) {
  for (const s of all.list) if (s.life > 0) { s.life -= dt; const k = Math.max(0, s.life / LIFE); g.globalAlpha = k * 0.5; g.drawImage(s.c, s.x - HALF, s.y - HALF - 10, HALF * 2, HALF * 2); } g.globalAlpha = 1;
}
/* Yemin'in gölgesi: ulti sürerken ortak yanında aynı hamleyi yapar. Yalnızca görüntüdür. */
const echo = {}, kit = {};
export function oathSpirit(g, h, x, y, clock) {
  Object.assign(echo, h); Object.assign(kit, h.kit); echo.kit = kit; kit.kahraman = h.kit.golge; kit.kitap = 1; kit.uyanis = null; kit.giysi = ''; kit.kilic = 'celik'; echo.yuk = 0; echo.flash = 0;
  const side = Math.min(1, h.t * 6) * 56, sx = x - Math.sin(h.aim) * side, sy = y + Math.cos(h.aim) * side, [color, ink] = HALO[h.kit.golge] || HALO.sera, pulse = 0.5 + 0.5 * Math.sin(clock * 9), a = g.globalAlpha;
  g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(${ink},${0.1 + 0.03 * pulse})`; g.beginPath(); g.ellipse(sx, sy - 10, 20 + i * 9, 30 + i * 10, 0, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over';
  g.globalAlpha = a * 0.66; drawHero(g, echo, sx, sy, false, clock); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * (0.28 + 0.12 * pulse); drawHero(g, echo, sx, sy, false, clock); g.globalAlpha = a * 0.6; drawSlash(g, echo, sx, sy, clock); g.globalCompositeOperation = 'source-over'; g.globalAlpha = a;
  g.save(); g.translate(sx, sy); rise(g, 0, 14, 9, 30, 62, clock, color, 1.3); g.restore(); g.strokeStyle = `rgba(${ink},0.55)`; g.lineWidth = 1.6; g.setLineDash?.([5, 7]); g.beginPath(); g.moveTo(x, y); g.lineTo(sx, sy); g.stroke(); g.setLineDash?.([]);
}
