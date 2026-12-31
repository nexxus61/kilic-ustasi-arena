/* ============================================================================
 * thrift.js — Tutumlu çizim: ekran kartı kullanamayan cihazda parça kopyalamak pahalıdır. Düşük seviyede yürüyen ve hazırlanan rakibin bedeni iki
 * karede bir küçük bir tuvale boyanır, aradaki karede o kopya basılır; yeri her karede yenidir. Vuran, darbe yiyen, doğan, ölen rakip ve
 * boss her karede boyanır; uyarı alanı zaten bedenden ayrıdır: okunması gereken hiçbir an seyrelmez.
 * ==========================================================================*/
import { drawEnemy } from './figures.js';

const SLOTS = 8, BOX = Object.freeze({ side: 92, top: 100, low: 44 }); // dünya birimi: en uzun mızrak ve sorguç da sığar
const steady = e => (e.state === 'roam' || e.state === 'windup') && !(e.flash > 0) && !e.cfg.boss && e.role !== 'ayna' && !e.cfg.look?.golge;

export function createThrift() {
  const list = Array.from({ length: SLOTS }, () => ({ e: null, c: null, g: null, used: 0 })); let frame = 0;
  const slotOf = e => list.find(s => s.e === e) || list.find(s => frame - s.used > 1 || !s.e);
  return {
    next() { frame++; },
    drop() { for (const s of list) { if (s.c) s.c.width = s.c.height = 1; s.e = null; } },
    /* px: tuval pikseli / dünya birimi • ox, oy: dünyanın sol üst köşesi (piksel) */
    draw(g, e, x, y, px, ox, oy, clock, twin, cag) {
      const s = steady(e) ? slotOf(e) : null; if (!s) { drawEnemy(g, e, x, y, false, clock, twin, cag); return; }
      const fresh = s.e !== e || frame - s.used > 1, wide = Math.ceil(BOX.side * 2 * px), high = Math.ceil((BOX.top + BOX.low) * px), at = list.indexOf(s); s.e = e; s.used = frame;
      if (!s.c) { s.c = document.createElement('canvas'); s.g = s.c.getContext('2d'); } const resized = s.c.width !== wide || s.c.height !== high; if (resized) { s.c.width = wide; s.c.height = high; }
      if (fresh || resized || (frame + at) % 2) { s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.globalAlpha = 1; s.g.clearRect(0, 0, wide, high); s.g.setTransform(px, 0, 0, px, (BOX.side - x) * px, (BOX.top - y) * px); drawEnemy(s.g, e, x, y, false, clock, twin, cag); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(s.c, Math.round(ox + (x - BOX.side) * px), Math.round(oy + (y - BOX.top) * px)); g.setTransform(px, 0, 0, px, ox, oy); // tam piksel: kopya bulanıklaşmaz
    }
  };
}
