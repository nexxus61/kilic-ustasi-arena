/* ============================================================================
 * radar.js — Bilek Karnesi'nin sekiz eksenli ağı (SVG). Tek seri, tek renk; değerler hem köşede hem altındaki çubuklarda yazılıdır, renk tek başına bir şey anlatmaz.
 * ==========================================================================*/
import { txt } from '../core/i18n.js';
const NS = 'http://www.w3.org/2000/svg', R = 100;
const svg = (tag, props, ...children) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props)) n.setAttribute(k, v); n.append(...children); return n; };
const at = (i, n, r) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; };
const ring = (n, r) => Array.from({ length: n }, (_, i) => at(i, n, r).map(v => v.toFixed(1)).join(',')).join(' ');
/* list: [{ id, ad, yuzde }] • top: en baskın alışkanlıkların kimlikleri • faded: karne henüz okunmadı */
export function radar(list, top = [], faded = false) {
  const n = list.length, shape = list.map((x, i) => at(i, n, Math.max(3, x.yuzde) / 100 * R));
  return svg('svg', { class: `radar${faded ? ' faded' : ''}`, viewBox: '-178 -134 356 268', role: 'img', 'aria-label': faded ? txt('radar.radar.arialabel') : list.map(x => txt('radar.radar.arialabel.2', { a: x.ad, b: x.yuzde })).join(', ') },
    ...[25, 50, 75, 100].map(k => svg('polygon', { class: k === 50 ? 'web mid' : 'web', points: ring(n, k / 100 * R) })), ...list.map((_, i) => { const [x, y] = at(i, n, R); return svg('line', { class: 'web', x1: 0, y1: 0, x2: x.toFixed(1), y2: y.toFixed(1) }); }),
    svg('polygon', { class: 'shape', points: shape.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ') }),
    ...list.map((x, i) => { const [cx, cy] = shape[i], dot = svg('circle', { class: top.includes(x.id) ? 'dot top' : 'dot', cx: cx.toFixed(1), cy: cy.toFixed(1), r: top.includes(x.id) ? 5.5 : 4 }), name = svg('title', {}); name.textContent = txt('radar.radar', { a: x.ad, b: x.yuzde }); dot.append(name); return dot; }),
    ...list.map((x, i) => { const [tx, ty] = at(i, n, R + 13), t = svg('text', { x: tx.toFixed(1), y: (ty + (ty > 80 ? 9 : ty < -80 ? -11 : -2)).toFixed(1), 'text-anchor': tx > 8 ? 'start' : tx < -8 ? 'end' : 'middle', class: top.includes(x.id) ? 'top' : '' }); const [one, ...rest] = x.ad.split(' '); [one, rest.join(' ')].filter(Boolean).forEach((word, k) => { const s = svg('tspan', { x: tx.toFixed(1), dy: k ? 13 : 0 }); s.textContent = word; t.append(s); }); return t; }));
}
