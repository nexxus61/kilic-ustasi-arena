/* ============================================================================
 * veil.js — Sekmeler arası geçiş: biten sahnenin son karesi yeni sahnenin üstünde erir. Her sayfanın tuvali ayrıdır; son kare bu yüzden
 * burada, sayfaların dışında durur.
 * ==========================================================================*/
import { clamp } from '../core/geometry.js';

export const SHIFT = 0.3, FRESH = 900; // sn: geçişin süresi • ms: bu kadar eskimiş kare (araya savaş girdiyse) kullanılmaz
const WIDE = 960; // son karenin en çok kaç piksel genişlikte saklandığı
let last = null, stamp = -1e9;
/* Biten sahnenin karesini saklar. ms: şimdiki an */
export function leave(canvas, ms) {
  if (canvas.width < 2 || canvas.height < 2) return; const k = Math.min(1, WIDE / canvas.width); last ||= document.createElement('canvas'); last.width = Math.round(canvas.width * k); last.height = Math.round(canvas.height * k); last.getContext('2d').drawImage(canvas, 0, 0, last.width, last.height); stamp = ms;
}
/* Yeni sahne başlarken üstünde eriyecek kare var mı */
export const pending = ms => !!last && ms >= stamp && ms - stamp < FRESH;
/* k: 0 geçiş başında, 1 bittiğinde. Kare tuvali kaplar, erirken hafifçe büyür. */
export function drawVeil(g, W, H, k) {
  if (!last || k >= 1) return; const u = clamp(k, 0, 1), fade = 1 - u * u * (3 - 2 * u), z = Math.max(W / last.width, H / last.height) * (1 + 0.07 * u), w = last.width * z, h = last.height * z; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = fade; g.globalCompositeOperation = 'source-over'; g.drawImage(last, (W - w) / 2, (H - h) / 2, w, h); g.restore();
}
/* Yeni sahnenin kamerası yaklaşmış başlar, geçiş biterken yerine oturur. */
export const settleIn = k => 1 + 0.08 * (1 - clamp(k, 0, 1)) ** 2;
export function forget() { if (last) last.width = last.height = 1; last = null; stamp = -1e9; }
