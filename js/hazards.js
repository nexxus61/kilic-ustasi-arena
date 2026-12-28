/* ============================================================================
 * hazards.js — Tuzakların ortaya çıkışı ve hareketi. Savaş ile tanıtım kartı aynı kuralları
 * kullanır; hasar ve çekim oyuncuya bağlı olduğu için game.js'tedir. Yalnızca data.js'i import eder.
 * ==========================================================================*/
import { ARENA_W, ARENA_H } from './data.js';

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clampX = (x, pad) => clamp(x, pad, ARENA_W - pad), clampY = (y, pad) => clamp(y, pad, ARENA_H - pad);
export const ARENA_BOUNDS = { left: 78, right: ARENA_W - 78, top: 78, bottom: ARENA_H - 78 };

/* Tuzağı hedefin (px, py) yakınında kurup `out` dizisine ekler. */
export function spawnHazards(tr, px, py, dmg, out) {
  const jitter = range => (Math.random() - 0.5) * range;
  const tx = clampX(px + jitter(160), 130), ty = clampY(py + jitter(160), 130);
  const add = h => {
    /* Çizim, uyarının ve etkin sürenin ne kadarının geçtiğini bilmeli. */
    out.push({ dmg, col: tr.col, look: tr.kind, ...h, warnMax: h.warn, activeMax: h.active });
  };
  switch (tr.kind) {
    case 'flame':
    case 'laser':
      add({ kind: tr.kind, y: clampY(py, 100), warn: 1.25, active: 0.75 });
      break;
    case 'saw': {
      const a = Math.random() * TAU;
      add({ kind: 'saw', x: tx, y: ty, rot: 0, vx: Math.cos(a) * 290, vy: Math.sin(a) * 290, r: 30, warn: 0.85, active: 4.2 });
      break;
    }
    case 'storm':
    case 'solar':
      for (let i = 0; i < 3; i++) {
        add({
          kind: 'circle',
          x: clampX(tx + jitter(220), 120), y: clampY(ty + jitter(220), 120),
          r: 78, warn: 1.15 + (tr.kind === 'storm' ? i * 0.24 : 0), active: 0.45 // solar: eşzamanlı
        });
      }
      break;
    case 'quake':
      add({ kind: 'quake', x: tx, y: ty, r: 24, maxR: 150, warn: 1.0, active: 0.9 });
      break;
    case 'soul':
      add({ kind: 'soul', x: tx, y: ty, r: 140, minR: 32, warn: 1.1, active: 1.2 });
      break;
    default: {
      const lingering = tr.kind === 'frost' || tr.kind === 'poison' || tr.kind === 'vortex';
      add({
        kind: 'circle', x: tx, y: ty,
        r: (tr.kind === 'meteor' || tr.kind === 'vortex') ? 105 : 86,
        warn: 1.2, active: lingering ? 2.4 : 0.48,
        pull: tr.kind === 'vortex', slow: tr.kind === 'frost'
      });
    }
  }
}

/* Bir adım ilerletir. Uyarı sürerken false, tuzak etkinken true döner. */
export function stepHazard(h, dt, bounds = ARENA_BOUNDS) {
  if (h.kind === 'saw') h.rot += dt * 12;
  if (h.warn > 0) { h.warn -= dt; return false; }
  h.active -= dt;
  if (h.kind === 'saw') {
    h.x += h.vx * dt; h.y += h.vy * dt;
    if (h.x < bounds.left || h.x > bounds.right) { h.vx *= -1; h.x = clamp(h.x, bounds.left, bounds.right); }
    if (h.y < bounds.top || h.y > bounds.bottom) { h.vy *= -1; h.y = clamp(h.y, bounds.top, bounds.bottom); }
  } else if (h.kind === 'quake') h.r = Math.min(h.maxR, h.r + 145 * dt);
  else if (h.kind === 'soul') h.r = Math.max(h.minR, h.r - 92 * dt);
  return true;
}
