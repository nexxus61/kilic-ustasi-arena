/* ============================================================================
 * crest.js — Vitrin'in savaştaki öteki iki sözü: amblemin zemindeki ışığı ile kahramanın ayağındaki mühür ve girişte açılan unvan kuşağı.
 * Işık bütün uyarıların altına çizilir ve soluk kalır; amblem bir kez boyanır, sonra kopyalanır. Nadirlik arttıkça hareketi artar (styles.js → CREST).
 * ==========================================================================*/
import { ARENA } from '../core/tuning.js';
import { TAU } from '../core/geometry.js';
import { RARITIES, SHELVES } from '../core/showcase.js';
import { lang } from '../core/i18n.js';
import { CREST, EMBLEM, RARITY } from './styles.js';
import { glint } from './trails.js';

const SIDE = 264, FINE = 1.5, X = ARENA.w / 2, Y = ARENA.h / 2, arts = new Map();
/* Amblemin renkli kopyası ve ardındaki ışık; parça başına bir kez boyanır. */
function artOf(id) {
  let a = arts.get(id); if (a) return a; const make = (side, draw) => { const c = document.createElement('canvas'); c.width = c.height = side; draw(c.getContext('2d')); return c; }, [rgb] = CREST[id];
  a = { mark: make(Math.round(SIDE * FINE), g => { g.setTransform(FINE, 0, 0, FINE, SIDE * FINE / 2, SIDE * FINE / 2); g.fillStyle = `rgb(${rgb})`; EMBLEM[id](g); }), light: make(64, g => { const s = g.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, `rgba(${rgb},1)`); s.addColorStop(0.5, `rgba(${rgb},0.34)`); s.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = s; g.fillRect(0, 0, 64, 64); }), ink: `rgb(${rgb})` };
  arts.set(id, a); return a;
}
/* Parçalı halka: n dilim, aralarında boşluk */
function dashes(g, x, y, r, n, fill, turn) { g.beginPath(); for (let i = 0; i < n; i++) { const a = turn + i * TAU / n; g.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.arc(x, y, r, a, a + TAU / n * fill); } g.stroke(); }

/* Arenanın ortasındaki işaretin canlı ışığı. see: kameranın gördüğü dikdörtgen • calm: hareketi azaltan oyuncuda ışık durur */
export function drawCrest(g, id, p, clock, see, calm) {
  const look = CREST[id]; if (!look || X + 210 < see.x || X - 210 > see.x + see.w || Y + 210 < see.y || Y - 210 > see.y + see.h) return;
  const rank = look[1], art = artOf(id), t = calm ? 0 : clock, beat = 0.5 + 0.5 * Math.sin(t * 1.8);
  if (p.light && rank > 1) { const r = 190 + beat * 16; g.globalAlpha = 0.07 + rank * 0.03 + beat * 0.04; g.drawImage(art.light, X - r, Y - r, r * 2, r * 2); }
  g.globalAlpha = 0.14 + rank * 0.045 + beat * 0.03 * rank; g.drawImage(art.mark, X - SIDE / 2, Y - SIDE / 2, SIDE, SIDE);
  if (p.trim && rank > 2) {
    g.strokeStyle = g.fillStyle = art.ink; g.globalAlpha = 0.3 + beat * 0.12; g.lineWidth = 2.6; dashes(g, X, Y, 150, 3, 0.72, t * 0.35); if (rank > 3) { g.lineWidth = 5; g.globalAlpha = 0.24; dashes(g, X, Y, 170, 24, 0.3, -t * 0.22); }
    g.globalAlpha = 0.7; for (let i = 0; i < rank * 2; i++) { const a = t * (i % 2 ? 0.5 : -0.38) + i * TAU / (rank * 2), r = 150 + 18 * Math.sin(t * 1.3 + i); glint(g, X + Math.cos(a) * r, Y + Math.sin(a) * r, 5 + (i % 3) * 1.6, t + i); }
  }
  g.globalAlpha = 1;
}
/* Premium amblem kahramanla birlikte yürür: ayağının altında dönen küçük mühür. Uyarılarla karışmasın diye yere yatıktır ve kendi renginde kalır. */
export function drawSigil(g, id, x, y, p, clock, calm) {
  const look = CREST[id]; if (!look || look[1] < 4) return; const art = artOf(id), t = calm ? 0 : clock, beat = 0.5 + 0.5 * Math.sin(t * 2.6);
  g.save(); g.translate(x, y + 15); g.scale(1, 0.5); if (p.light) { g.globalAlpha = 0.24 + beat * 0.1; g.drawImage(art.light, -56, -56, 112, 112); }
  g.globalAlpha = 0.62 + beat * 0.16; g.drawImage(art.mark, -27, -27, 54, 54); g.strokeStyle = g.fillStyle = art.ink; g.lineWidth = 2.4; g.globalAlpha = 0.75; dashes(g, 0, 0, 35, 4, 0.7, t * 0.9); g.lineWidth = 1.6; g.globalAlpha = 0.55; dashes(g, 0, 0, 42, 12, 0.34, -t * 0.7);
  if (p.trim) { g.globalAlpha = 0.95; for (let i = 0; i < 3; i++) { const a = t * 1.7 + i * TAU / 3; glint(g, Math.cos(a) * 39, Math.sin(a) * 39, 6, t * 2 + i); } } g.restore(); g.globalAlpha = 1;
}

/* ==================== UNVAN KUŞAĞI ==================== */
export const HAIL = 2.6; // kuşağın ekranda kaldığı süre (sn)
const wide = new Map();
/* t: kuşak açılalı geçen süre. İlk çeyrekte açılır, sonunda söner; nadir olanın üstünden ışık geçer, premium olanın uçlarında taş parlar. */
export function drawTitle(g, id, x, y, t, calm) {
  const piece = SHELVES.unvan.liste[id]; if (!piece || t < 0 || t > HAIL) return; const rank = piece.nadir, rgb = RARITY[rank], text = piece.ad, key = `${lang()}/${id}`, open = calm ? 1 : 1 - (1 - Math.min(1, t / 0.34)) ** 3, a = g.globalAlpha * Math.min(1, t / 0.14) * Math.min(1, (HAIL - t) / 0.5);
  g.font = '700 21px Grenze, -apple-system, "Segoe UI", Roboto, sans-serif'; let w = wide.get(key); if (!w) wide.set(key, w = Math.ceil(g.measureText(text).width) + 44 + rank * 5);
  const half = w / 2 * open, top = y - 15, low = y + 15; g.globalAlpha = a * 0.86; g.fillStyle = '#17101c'; g.beginPath(); g.moveTo(x - half, top); g.lineTo(x + half, top); g.lineTo(x + half + 13, y); g.lineTo(x + half, low); g.lineTo(x - half, low); g.lineTo(x - half - 13, y); g.closePath(); g.fill();
  g.globalAlpha = a; g.strokeStyle = `rgb(${rgb})`; g.lineWidth = rank > 2 ? 2.6 : 1.8; g.stroke(); if (rank > 1) { g.globalAlpha = a * 0.5; g.lineWidth = 1; g.strokeRect(x - half + 4, top + 4, Math.max(0, half * 2 - 8), 22); }
  if (open > 0.7) { g.globalAlpha = a * Math.min(1, (open - 0.7) / 0.3); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = rank ? `rgb(${rgb})` : '#e9dfd2'; g.fillText(text, x, y + 1); g.textBaseline = 'alphabetic'; }
  if (rank > 2 && !calm) { const k = (t * 0.75) % 1.25, at = x - half + k * half * 2; if (k < 1) { g.globalAlpha = a * 0.3; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(at - 12, low); g.lineTo(at - 2, top); g.lineTo(at + 10, top); g.lineTo(at, low); g.closePath(); g.fill(); } }
  if (rank > 2) { g.globalAlpha = a; g.fillStyle = `rgb(${rgb})`; for (const s of [-1, 1]) glint(g, x + s * (half + 13), y, (rank > 3 ? 15 : 9) * (0.8 + 0.2 * Math.sin(t * 7 + s)), calm ? 0 : t * 1.6); if (rank === RARITIES.length - 1) for (let i = 0; i < 6; i++) { const q = calm ? 0.3 : (t * 0.7 + i * 0.37) % 1; g.globalAlpha = a * (1 - q) * 0.9; glint(g, x + (i / 5 - 0.5) * half * 1.9, top - q * 20, 4.6, t + i); } }
  g.globalAlpha = 1;
}
