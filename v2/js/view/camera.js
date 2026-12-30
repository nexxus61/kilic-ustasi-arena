/* ============================================================================
 * camera.js — Arenanın hangi parçasının, ekranın neresinde görüneceği. Kısa kenar her cihazda aynı uzaklığı gösterir;
 * düğmelerin kapladığı pay (inset) arenaya açılır ki kahraman parmağın altında kalmasın.
 * ==========================================================================*/
import { ARENA, VIEW_SHORT } from '../core/tuning.js';
import { clamp } from '../core/geometry.js';

const MARGIN = 40, LOOK = 0.16; // duvarın görünen payı • koştuğun yöne bakış (sn)

/* short: kısa kenarda görünen uzaklık; yalnızca menüdeki küçük sahneler daha yakından bakar */
export function createCamera(short = VIEW_SHORT) {
  const c = { x: ARENA.w / 2, y: ARENA.h / 2, scale: 1, w: 0, h: 0, midX: 0, midY: 0, freeW: 1, freeH: 1, shake: 0, sx: 0, sy: 0 };
  const hold = (v, free, size) => (free >= size + MARGIN * 2 ? size / 2 : clamp(v, free / 2 - MARGIN, size + MARGIN - free / 2));
  return Object.assign(c, {
    resize(w, h, inset) {
      c.w = w; c.h = h; c.scale = Math.min(w, h) / short;
      c.midX = inset.left + (w - inset.left - inset.right) / 2; c.midY = inset.top + (h - inset.top - inset.bottom) / 2;
      c.freeW = (w - inset.left - inset.right) / c.scale; c.freeH = (h - inset.top - inset.bottom) / c.scale;
    },
    follow(x, y, vx, vy, dt) {
      const k = dt < 0 ? 1 : 1 - Math.exp(-7.5 * dt); // eksi süre: yumuşatmadan yerine geç
      c.x += (hold(x + vx * LOOK, c.freeW, ARENA.w) - c.x) * k; c.y += (hold(y + vy * LOOK, c.freeH, ARENA.h) - c.y) * k;
      c.shake = Math.max(0, c.shake - Math.max(0, dt) * 2.6);
      const s = c.shake * c.shake * 9; // birim; küçük darbeler neredeyse hissedilmez, büyükler belirgin
      c.sx = (Math.random() * 2 - 1) * s; c.sy = (Math.random() * 2 - 1) * s;
    },
    /* Ekranda görünen arena parçası, bir birim payla. */
    sight: () => ({ x: Math.floor(c.x - c.midX / c.scale) - 1, y: Math.floor(c.y - c.midY / c.scale) - 1, w: Math.ceil(c.w / c.scale) + 3, h: Math.ceil(c.h / c.scale) + 3 }),
    left: () => c.midX - (c.x + c.sx) * c.scale, // arena (0,0) noktasının ekrandaki yeri (CSS pikseli)
    top: () => c.midY - (c.y + c.sy) * c.scale
  });
}
