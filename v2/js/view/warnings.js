/* ============================================================================
 * warnings.js — Saldırı uyarıları. Alan kuralların kullandığı şeklin kendisidir. Üç katman: koyu alt, dolan kırmızı, açık kenar.
 * İzlerken soluk ve ince; kilitlenince parlak ve beyaz kenarlıdır: "şimdi kaç" anı renkten değil, değişimden okunur.
 * ==========================================================================*/
import { clamp } from '../core/geometry.js';

export function trace(g, s, k = 1, grow = 0) {
  g.beginPath();
  if (s.kind === 'fan') { for (const l of s.lanes) lane(g, l, k, grow); return; }
  if (s.kind === 'disc') { g.arc(s.x, s.y, s.r * k + grow, 0, Math.PI * 2); return; }
  if (s.kind === 'cone') { g.moveTo(s.x, s.y); g.arc(s.x, s.y, s.reach * k + grow, s.face - s.half, s.face + s.half); g.closePath(); return; }
  lane(g, s, k, grow);
}
function lane(g, s, k, grow) {
  const a = s.a, x2 = s.x + (s.x2 - s.x) * k, y2 = s.y + (s.y2 - s.y) * k, r = s.half + grow;
  g.moveTo(x2 + Math.cos(a - Math.PI / 2) * r, y2 + Math.sin(a - Math.PI / 2) * r); g.arc(x2, y2, r, a - Math.PI / 2, a + Math.PI / 2); g.arc(s.x, s.y, r, a + Math.PI / 2, a + Math.PI * 1.5); g.closePath();
}
export function drawWarning(g, w, e) {
  const s = e.shape;
  if (!s || (e.state !== 'windup' && !(e.state === 'strike' && e.move.kind !== 'ok' && e.move.kind !== 'yaylim'))) return;
  const track = e.move.track * w.axes.track * (e.quick ?? 1), lock = e.move.lock * w.axes.lock; // enemies.js → prepare ile aynı süre
  const late = e.locked ? clamp((e.t - track) / lock, 0, 1) : 0, struck = e.state === 'strike';
  if (s.kind === 'ring') { wave(g, s, e, late); return; }
  if (e.move.kind === 'ok') { sight(g, s, e.locked, late); return; }
  trace(g, s, 1, 3); g.fillStyle = 'rgba(12,2,4,0.34)'; g.fill();
  trace(g, s); g.fillStyle = struck ? 'rgba(255,96,70,0.62)' : e.locked ? 'rgba(255,52,40,0.34)' : 'rgba(255,70,50,0.13)'; g.fill();
  if (e.locked && !struck) { trace(g, s, 0.08 + 0.92 * late); g.fillStyle = 'rgba(255,60,44,0.42)'; g.fill(); }
  trace(g, s); g.lineWidth = e.locked ? 3.4 : 2; g.strokeStyle = e.locked ? '#fff1ea' : 'rgba(255,130,104,0.75)'; g.stroke();
}
/* Büyüyen halka: önce varacağı yer soluk çemberlerle görünür, sonra halkanın kendisi gelir. */
function wave(g, s, e, late) {
  const circle = (r, width, color) => { g.lineWidth = width; g.strokeStyle = color; g.beginPath(); g.arc(s.x, s.y, r, 0, Math.PI * 2); g.stroke(); };
  if (e.state === 'windup') {
    for (const k of [0.4, 0.7, 1]) circle(s.reach * k, 2, `rgba(255,130,104,${(e.locked ? 0.6 : 0.3) * (1.2 - k * 0.6)})`);
    g.beginPath(); g.arc(s.x, s.y, e.r + 26, 0, Math.PI * 2); g.fillStyle = `rgba(255,60,44,${0.16 + 0.4 * late})`; g.fill();
    if (e.locked) circle(e.r + 26, 3.4, '#fff1ea');
    return;
  }
  const fade = Math.min(1, (e.time - e.t) / 0.12);
  circle(s.rad, s.band + 8, `rgba(12,2,4,${0.4 * fade})`); circle(s.rad, s.band, `rgba(255,86,60,${0.8 * fade})`); circle(s.rad + s.band / 2 - 1.5, 3, `rgba(255,241,234,${fade})`);
}
/* Okçunun nişanı: ince çizgi. Kilitlenince kalınlaşır. */
function sight(g, s, locked, late) {
  const line = (width, color) => { g.lineWidth = width; g.strokeStyle = color; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x2, s.y2); g.stroke(); };
  if (!locked) { g.setLineDash([12, 9]); line(5, 'rgba(12,2,4,0.35)'); line(2.2, 'rgba(255,120,96,0.85)'); g.setLineDash([]); return; }
  line(13, 'rgba(12,2,4,0.35)'); line(3 + 6 * late, 'rgba(255,60,44,0.6)'); line(2.2, '#fff1ea');
}
/* Doğuş: yerde dönen bir çağrı halkası ve daralan ışık sütunu; rakip tam ortasında belirir. */
export function drawSpawn(g, e, clock = 0) {
  if (e.state !== 'spawn') return;
  const k = e.t / e.time, r = e.r + 26 * (1 - k), TAU = Math.PI * 2;
  g.fillStyle = 'rgba(12,6,4,0.4)'; g.beginPath(); g.arc(e.x, e.y, e.r * k + 4, 0, TAU); g.fill();
  g.strokeStyle = `rgba(255,214,120,${0.45 + 0.5 * k})`; g.lineWidth = 3; g.beginPath(); g.arc(e.x, e.y, r, 0, TAU); g.stroke(); g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 6; i++) { const a = clock * 3 + i * TAU / 6; g.moveTo(e.x + Math.cos(a) * (r - 5), e.y + Math.sin(a) * (r - 5)); g.lineTo(e.x + Math.cos(a + 1.05) * (r - 5), e.y + Math.sin(a + 1.05) * (r - 5)); } g.stroke();
  const w = r * 0.8 * (1 - k * 0.7), up = 74 * k; g.fillStyle = `rgba(255,224,150,${0.26 * (1 - k) + 0.06})`; g.beginPath(); g.moveTo(e.x - w, e.y); g.lineTo(e.x - w * 0.7, e.y - up); g.lineTo(e.x + w * 0.7, e.y - up); g.lineTo(e.x + w, e.y); g.closePath(); g.fill();
}
