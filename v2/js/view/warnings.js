/* ============================================================================
 * warnings.js — Saldırı uyarıları. Alan kuralların kullandığı şeklin kendisidir. Üç katman: koyu alt, dolan kırmızı, açık kenar.
 * İzlerken soluk ve ince; kilitlenince parlak ve beyaz kenarlıdır: "şimdi kaç" anı renkten değil, değişimden okunur.
 * ==========================================================================*/
import { ROLES } from '../core/tuning.js';

function trace(g, s, k = 1, grow = 0) {
  g.beginPath();
  if (s.kind === 'cone') { g.moveTo(s.x, s.y); g.arc(s.x, s.y, s.reach * k + grow, s.face - s.half, s.face + s.half); g.closePath(); return; }
  const a = s.a, x2 = s.x + (s.x2 - s.x) * k, y2 = s.y + (s.y2 - s.y) * k, r = s.half + grow;
  g.arc(x2, y2, r, a - Math.PI / 2, a + Math.PI / 2); g.arc(s.x, s.y, r, a + Math.PI / 2, a + Math.PI * 1.5); g.closePath();
}
export function drawWarning(g, w, e) {
  const s = e.shape;
  if (!s || (e.state !== 'windup' && !(e.state === 'strike' && e.role !== 'okcu'))) return;
  const cfg = ROLES[e.role].attack, track = cfg.track * w.axes.track, lock = cfg.lock * w.axes.lock;
  const late = e.locked ? Math.min(1, (e.t - track) / lock) : 0, struck = e.state === 'strike';
  if (e.role === 'okcu') { sight(g, s, e.locked, late); return; }
  trace(g, s, 1, 3); g.fillStyle = 'rgba(12,2,4,0.34)'; g.fill();
  trace(g, s); g.fillStyle = struck ? 'rgba(255,96,70,0.62)' : e.locked ? 'rgba(255,52,40,0.34)' : 'rgba(255,70,50,0.13)'; g.fill();
  if (e.locked && !struck) { trace(g, s, 0.08 + 0.92 * late); g.fillStyle = 'rgba(255,60,44,0.42)'; g.fill(); }
  trace(g, s); g.lineWidth = e.locked ? 3.4 : 2; g.strokeStyle = e.locked ? '#fff1ea' : 'rgba(255,130,104,0.75)'; g.stroke();
}
/* Okçunun nişanı: ince çizgi. Kilitlenince kalınlaşır. */
function sight(g, s, locked, late) {
  const line = (width, color) => { g.lineWidth = width; g.strokeStyle = color; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x2, s.y2); g.stroke(); };
  if (!locked) { g.setLineDash([12, 9]); line(5, 'rgba(12,2,4,0.35)'); line(2.2, 'rgba(255,120,96,0.85)'); g.setLineDash([]); return; }
  line(13, 'rgba(12,2,4,0.35)'); line(3 + 6 * late, 'rgba(255,60,44,0.6)'); line(2.2, '#fff1ea');
}
export function drawSpawn(g, e) {
  if (e.state !== 'spawn') return;
  const k = e.t / e.time, r = e.r + 26 * (1 - k);
  g.strokeStyle = `rgba(255,214,120,${0.45 + 0.5 * k})`; g.lineWidth = 3; g.beginPath(); g.arc(e.x, e.y, r, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(12,6,4,0.4)'; g.beginPath(); g.arc(e.x, e.y, e.r * k + 4, 0, Math.PI * 2); g.fill();
}
