/* ============================================================================
 * atlas-parts.js — Motor Odası'nın parçaları: işlem zinciri, ayar düğmeleri, kanıt çubuğu ve hesapların çizimleri.
 * Sayıyı ve metni hazır alır; kural bilmez.
 * ==========================================================================*/
import { el, keyed, pickable } from './ui.js';
import { icon } from './icons.js';
import { locale, percent, txt } from '../core/i18n.js';

const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...children) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...children.filter(c => c || c === 0)); return n;
}
export const num = (n, d = 2) => n.toLocaleString(locale(), { maximumFractionDigits: d });
const pct = (n, d = 1) => percent(num(n * 100, d));
const span = (textContent, className = '') => el('span', { textContent, className });
/* Ekran okuyucuya tek cümle, göze çizim. */
const figure = (className, label, ...children) => el('div', { className: `fig ${className}`, role: 'img', 'aria-label': label }, ...children);

/* ==================== İŞLEM ZİNCİRİ ==================== */
/* idle(halka): sonucu değiştirmeyen halka soluk durur */
export function chain(r, result, idle) {
  const show = (s, i) => (r.yuzde && s.op !== '×' && s.op !== '÷' ? pct(s.x) : num(s.x, s.d));
  return el('ol', { className: 'chain' }, ...r.zincir.map((s, i) => el('li', { className: `tok${idle(s) ? ' idle' : ''}` }, s.op && el('i', { textContent: s.op }), el('b', { className: 'num', textContent: show(s, i) }), el('small', { textContent: s.ad }))),
    el('li', { className: 'tok sum' }, el('i', { textContent: '=' }), el('b', { className: 'num', textContent: amount(r, result) }), el('small', { textContent: r.yuvarla ? txt('atlasParts.chain.textContent', { a: r.birim }) : r.birim || txt('atlasParts.chain.textContent.2') })));
}
export const amount = (r, x) => (r.yuzde ? pct(x) : num(x));

/* ==================== AYARLAR ==================== */
export function dial(a, value, onTurn) {
  const id = `ayar-${a.k}`;
  if (a.tip === 'cubuk') {
    const out = el('output', { className: 'num', textContent: a.yaz(value) }), put = x => { input.value = x; out.textContent = a.yaz(+input.value); input.setAttribute('aria-valuetext', out.textContent); fill(); onTurn(+input.value); };
    const input = keyed(el('input', { type: 'range', id, min: a.min, max: a.max, step: a.adim, value }), id); input.oninput = () => put(input.value); input.setAttribute('aria-valuetext', a.yaz(value));
    const fill = () => input.style.setProperty('--at', `${(input.value - a.min) / (a.max - a.min) * 100}%`); fill();
    const nudge = (d, sign) => { const b = el('button', { type: 'button', className: 'tool nudge', 'aria-label': `${a.ad} ${d > 0 ? txt('atlasParts.nudge.b.arialabel') : 'azalt'}`, textContent: sign }); b.onclick = () => put(+input.value + d * a.adim); return b; };
    return el('div', { className: 'dial' }, el('label', { htmlFor: id, textContent: a.ad }), out, el('div', { className: 'slide' }, nudge(-1, '−'), input, nudge(1, '+')));
  }
  if (a.tip === 'sec') return el('div', { className: 'dial choose' }, span(a.ad, 'name'), el('div', { className: 'wrap', role: 'group', 'aria-label': a.ad }, ...a.liste.map(([v, ad]) => pickable(el('button', { type: 'button', className: 'seg', textContent: ad, onclick: () => onTurn(v) }), v === value, `${id}-${v}`))));
  return pickable(el('button', { type: 'button', className: 'seg flip', onclick: () => onTurn(!value) }, el('i', { 'aria-hidden': 'true' }), a.ad), !!value, id);
}

/* ==================== KANIT ==================== */
/* once → sonra: sayıysa iki çubuk, metinse iki levha */
export function proof({ yap, ad, once, sonra, d = 2 }) {
  const numeric = typeof once === 'number' && typeof sonra === 'number', top = numeric ? Math.max(Math.abs(once), Math.abs(sonra)) || 1 : 1;
  const side = (x, k) => { const bar = el('i'); if (numeric) bar.style.width = `${Math.max(2, Math.abs(x) / top * 100)}%`; return el('div', { className: `side-${k}` }, el('small', { textContent: k === 'a' ? txt('atlasParts.proof.side.textContent') : txt('atlasParts.proof.side.textContent.2') }), numeric && el('span', { className: 'meter' }, bar), el('b', { className: 'num', textContent: numeric ? num(x, d) : String(x) })); };
  return el('div', { className: `proof${numeric ? '' : ' words'}` }, yap && el('p', { className: 'did' }, icon('dugme'), yap), el('p', { className: 'what', textContent: ad }), side(once, 'a'), side(sonra, 'b'));
}

/* ==================== ÇİZİMLER ==================== */
const COLOR = { sen: '#4f9fe0', rakip: '#d9584a', altin: '#c9921f' };
const column = (share, label, value, className = '') => { const bar = el('i'); bar.style.height = `${Math.max(1.5, share * 100)}%`; return el('div', { className: `col ${className}` }, el('b', { className: 'num', textContent: value }), el('span', { className: 'well' }, bar), el('small', { textContent: label })); };
const circle = (cx, cy, r, attrs) => svg('circle', { cx, cy, r, ...attrs }), path = (d, attrs) => svg('path', { d, ...attrs }), text = (x, y, s, attrs = {}) => { const t = svg('text', { x, y, ...attrs }); t.textContent = s; return t; };
const sector = (x, y, r, a, half) => { const p = t => `${(x + Math.cos(t) * r).toFixed(1)} ${(y + Math.sin(t) * r).toFixed(1)}`; return `M${x} ${y}L${p(a - half)}A${r} ${r} 0 ${half * 2 > Math.PI ? 1 : 0} 1 ${p(a + half)}Z`; };
const body = (x, y, r, color, face = null) => svg('g', {}, circle(x, y, r, { fill: color, stroke: '#120d16', 'stroke-width': 2 }), face !== null && path(`M${x + Math.cos(face) * r * 0.2} ${y + Math.sin(face) * r * 0.2}L${x + Math.cos(face) * (r + 7)} ${y + Math.sin(face) * (r + 7)}`, { stroke: '#f5ecdf', 'stroke-width': 3 }));
const lifeBar = share => { const bar = el('i'); bar.style.width = `${Math.max(0, Math.min(1, share)) * 100}%`; return bar; };

const DRAW = {
  sira(c) {
    const top = Math.max(...c.kutu.map(k => k.x), 1e-9), at = c.kutu.find(k => k.on);
    return figure(`cols${c.dar ? ' tight' : ''}`, `${c.ad}: ${at ? `${at.ad} ${num(at.x)}` : ''}`, ...c.kutu.map(k => column(k.x / top, k.ad, num(k.x, k.x >= 100 ? 0 : 1), k.on ? 'on' : '')));
  },
  azalan(c) {
    const few = c.kalan.length > 12 ? [...c.kalan.slice(0, 11), c.kalan.at(-1)] : c.kalan;
    return figure(`cols fall${c.can ? ' life' : ''}${few.length > 8 ? ' tight' : ''}`, `${c.ad}: ${few.map(x => num(x, 0)).join(', ')}`, ...few.map((x, i) => column(x / c.tam, c.can ? `${i + 1}` : `${i === few.length - 1 ? c.kalan.length : i + 1}.`, num(x, 0), x <= 0 ? 'zero' : 'on')));
  },
  /* Payların toplamı 1'in altında kalırsa şerit dolmaz; bu yüzden hepsi yüzle çarpılır. */
  zaman(c) {
    const all = c.parca.reduce((t, p) => t + p[1], 0), sums = {}; for (const [k, s] of c.parca) sums[k] = (sums[k] || 0) + s;
    const head = el('i', { className: 'head' }); head.style.animationDuration = `${Math.max(1.2, all * 2)}s`;
    return figure('time', Object.entries(sums).map(([k, s]) => txt('atlasParts.zaman', { a: c.ad[k], b: num(s) })).join(', '), el('div', { className: 'strip' }, ...c.parca.map(([k, s]) => { const i = el('i', { className: `k-${k}` }); i.style.flexGrow = s * 100; return i; }), head),
      el('ul', { className: 'keys' }, ...Object.entries(sums).map(([k, s]) => el('li', {}, el('i', { className: `k-${k}` }), c.ad[k], el('b', { className: 'num', textContent: txt('atlasParts.zaman.textContent', { a: num(s) }) })))));
  },
  nokta: c => figure('dots', txt('atlasParts.nokta', { a: num(c.dolu, 0) }), ...Array.from({ length: 100 }, (_, i) => el('i', { className: i < Math.round(c.dolu) ? 'on' : '' }))),
  /* Eğrinin üstünde sürükleyince onPick(sıra) */
  egri(c, { onPick } = {}) {
    const W = 340, H = 132, L = 8, R = 8, T = 22, B = 22, n = c.x.length, top = Math.max(...c.seri.flatMap(s => s.y)) || 1, low = Math.min(0, ...c.seri.flatMap(s => s.y));
    const x = i => L + (W - L - R) * i / Math.max(1, n - 1), y = v => H - B - (H - T - B) * (v - low) / (top - low), show = v => (c.yuzde ? pct(v, 0) : num(v, v >= 100 ? 0 : 2)), many = c.seri.length > 1;
    const d = s => s.y.map((v, i) => `${i ? (c.basamak ? `H${x(i).toFixed(1)}V` : 'L') : 'M'}${i && c.basamak ? y(v).toFixed(1) : `${x(i).toFixed(1)} ${y(v).toFixed(1)}`}`).join('');
    const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'curve' }, path(`M${L} ${H - B}H${W - R}`, { stroke: '#4d3f50', 'stroke-width': 1 }));
    for (const s of c.seri) { if (!many || s.on) g.append(path(`${d(s)}L${x(n - 1)} ${H - B}L${L} ${H - B}Z`, { fill: COLOR[s.renk], opacity: 0.16 })); g.append(path(d(s), { fill: 'none', stroke: COLOR[s.renk], 'stroke-width': many && !s.on ? 1.5 : 2.5, 'stroke-linejoin': 'round', opacity: many && !s.on ? 0.5 : 1 })); }
    const mark = svg('g'); g.append(mark);
    const at = i => { mark.replaceChildren(path(`M${x(i)} ${T - 6}V${H - B}`, { stroke: '#f5ecdf', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0.6 })); for (const s of c.seri) if (!many || s.on) { mark.append(circle(x(i), y(s.y[i]), 5, { fill: COLOR[s.renk], stroke: '#1e1726', 'stroke-width': 2 }), text(Math.max(26, Math.min(W - 26, x(i))), Math.max(13, y(s.y[i]) - 11), show(s.y[i]), { class: 'val', 'text-anchor': 'middle' })); } };
    const now = c.simdi ?? n - 1; at(Math.max(0, Math.min(n - 1, now)));
    g.append(text(L, H - 6, c.uc[0]), text(W - R, H - 6, c.uc[1], { 'text-anchor': 'end' }));
    const pick = e => { const b = g.getBoundingClientRect(); return Math.max(0, Math.min(n - 1, Math.round(((e.clientX - b.left) / b.width * W - L) / (W - L - R) * (n - 1)))); };
    let held = Math.max(0, Math.min(n - 1, now)); const take = e => { const i = pick(e); at(i); if (i !== held) { held = i; onPick(i); } };
    g.addEventListener('pointermove', e => { if (e.buttons && onPick) take(e); else if (e.pointerType === 'mouse') at(pick(e)); });
    g.addEventListener('pointerleave', () => at(held));
    if (onPick) { g.addEventListener('pointerdown', take); g.classList.add('drag'); }
    return figure('line', `${c.ad}: ${c.seri.filter(s => !many || s.on).map(s => `${s.ad} ${show(s.y[Math.max(0, Math.min(n - 1, now))])}`).join(', ')}`, el('p', { className: 'cap', textContent: c.ad }), g, many && el('ul', { className: 'keys' }, ...c.seri.map(s => { const i = el('i'); i.style.background = COLOR[s.renk]; return el('li', { className: s.on ? 'on' : '' }, i, s.ad); })));
  },
  /* Sağ uç darbenin indiği andır */
  pencere(c) {
    const at = t => `${(1 - t / c.son) * 100}%`, pin = el('i', { className: 'pin' }); pin.style.left = at(c.simdi);
    return figure('window', txt('atlasParts.pencere', { a: num(c.simdi) }), el('div', { className: 'strip' }, ...[...c.bant].reverse().map(([k, from, to]) => { const i = el('i', { className: `w-${k}` }); i.style.flexGrow = (to - from) * 100; return i; }), pin, el('span', { className: 'blow' }, icon('uyari'))),
      el('ul', { className: 'keys' }, ...[...c.bant].reverse().map(([k, from, to, ad]) => el('li', { className: c.simdi >= from && c.simdi <= to ? 'on' : '' }, el('i', { className: `w-${k}` }), ad))));
  },
  hedef(c) {
    const R = 96, z = R / 200, g = svg('svg', { viewBox: '-110 -104 220 208', class: 'plan' }, circle(0, 0, (c.menzil + 18) * z, { fill: 'rgba(159,214,255,.07)', stroke: '#9fd6ff', 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }), path(`M0 0L${R} 0`, { stroke: '#f5ecdf', 'stroke-width': 1, opacity: 0.35 }));
    c.foes.forEach((f, i) => { const d = (f.d + 18) * z, x = Math.cos(f.a) * d, y = Math.sin(f.a) * d; if (i === c.best) g.append(path(`M0 0L${x} ${y}`, { stroke: '#f5c451', 'stroke-width': 3.5 }), circle(x, y, 16, { fill: 'none', stroke: '#f5c451', 'stroke-width': 2.5 })); g.append(body(x, y, 10, i ? COLOR.sen : COLOR.rakip)); });
    g.append(body(0, 0, 10, '#b5121b', 0));
    return figure('top', c.best < 0 ? txt('atlasParts.hedef') : txt('atlasParts.hedef.2', { a: c.best ? 'mavi' : txt('atlasParts.hedef.3') }), g);
  },
  alan(c) {
    const s = c.shape, z = 0.5, g = svg('svg', { viewBox: s.kind === 'disc' || s.kind === 'ring' ? '-160 -100 320 200' : '-40 -90 320 180', class: 'plan' }), fill = { fill: 'rgba(217,88,74,.4)', stroke: '#ffd9d0', 'stroke-width': 1.6 };
    const lane = l => svg('g', { transform: `rotate(${l.a * 180 / Math.PI} ${l.x * z} ${l.y * z})` }, svg('rect', { x: l.x * z, y: (l.y - l.half) * z, width: Math.hypot(l.x2 - l.x, l.y2 - l.y) * z, height: l.half * 2 * z, ...fill }));
    if (s.kind === 'lane') g.append(lane(s)); else if (s.kind === 'fan') g.append(...s.lanes.map(lane)); else if (s.kind === 'disc') g.append(circle(s.x * z, s.y * z, s.r * z, fill)); else if (s.kind === 'ring') g.append(circle(s.x * z, s.y * z, s.rad * z, { fill: 'none', stroke: 'rgba(217,88,74,.55)', 'stroke-width': s.band * z })); else g.append(path(sector(s.x * z, s.y * z, s.reach * z, s.face, s.half), fill));
    if (c.rakip) g.append(body(0, 0, c.rakip * z, '#7d3730'));
    g.append(circle(c.x * z, c.y * z, c.r * z, { fill: c.hit ? 'rgba(181,18,27,.5)' : 'rgba(79,159,224,.35)', stroke: '#f5ecdf', 'stroke-width': 1, 'stroke-dasharray': '3 2' }), circle(c.x * z, c.y * z, c.body * z, { fill: c.hit ? '#b5121b' : COLOR.sen, stroke: '#120d16', 'stroke-width': 1.5 }));
    return figure('top', c.hit ? txt('atlasParts.alan') : txt('atlasParts.alan.2'), g, el('ul', { className: 'keys' }, el('li', {}, el('i', { className: 'k-vur' }), txt('atlasParts.alan.3')), el('li', {}, el('i', { className: 'w-hit' }), txt('atlasParts.alan.4'))));
  },
  nisan(c) {
    const z = 0.62, X = c.uzak * z, Y = -c.on * z, g = svg('svg', { viewBox: '-24 -150 250 190', class: 'plan' }, path(`M${X} 20V-140`, { stroke: '#f5ecdf', 'stroke-width': 1, opacity: 0.3, 'stroke-dasharray': '4 4' }), path(`M0 0L${X} ${Y}`, { stroke: COLOR.rakip, 'stroke-width': 9, opacity: 0.55 }), body(0, 0, 11, '#7d3730'));
    g.append(svg('g', { opacity: 0.45 }, body(X, 0, 11, '#b5121b', -Math.PI / 2)), body(X, Y, 11, '#b5121b', -Math.PI / 2), text(X + 17, 4, txt('atlasParts.nisan')), text(X + 17, Y + 4, txt('atlasParts.nisan.2')));
    return figure('top', txt('atlasParts.nisan.3', { a: num(c.on, 0) }), g);
  },
  liste: c => el('dl', { className: 'fig sheet-list' }, ...c.satir.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])),
  can(c) {
    const left = Math.max(0, c.tam - c.giden), gone = el('i', { className: 'gone' }); gone.style.left = `${left / c.tam * 100}%`; gone.style.width = `${Math.min(1, c.giden / c.tam) * 100}%`;
    const guard = el('i', { className: 'guard' }); guard.style.width = `${Math.min(1, c.kalkan / c.tam) * 100}%`;
    return figure('hp', txt('atlasParts.can', { a: num(c.tam, 0), b: num(c.giden, 1) }), el('div', { className: 'gauge' }, lifeBar(left / c.tam), gone, guard), el('p', { className: 'ends' }, span(txt('atlasParts.can.2', { a: num(left, 0) })), span(txt('atlasParts.can.3', { a: num(c.giden, 1) }))));
  },
  boss(c, { face } = {}) {
    const marks = c.isaret.map(m => { const b = el('span', { className: `flag${m.ofke ? ' rage' : ''}${c.can <= m.at ? ' past' : ''}` }, ...(m.ofke ? [icon('uyari')] : m.roller.map(r => face(r)))); b.style.left = `${m.at * 100}%`; return b; });
    return figure('boss-line', txt('atlasParts.boss', { a: pct(c.can, 0) }), el('div', { className: 'flags' }, ...marks), el('div', { className: 'gauge' }, lifeBar(c.can)), el('div', { className: 'moves-row' }, ...c.hamle.map(h => el('span', { className: h.on ? 'on' : '' }, h.ad, el('small', { textContent: h.on ? txt('atlasParts.biliyor') : txt('atlasParts.boss.textContent', { a: h.from }) })))));
  },
  dalga: (c, { face } = {}) => figure('waves', txt('atlasParts.dalga', { a: c.dalga.length }), ...c.dalga.map((list, i) => el('div', { className: 'wave' }, el('small', { textContent: txt('atlasParts.dalga.textContent', { a: i + 1 }) }), el('span', {}, ...list.map(r => el('span', { className: 'mate' }, face(r), el('b', { className: 'num', textContent: num(c.bedel[r], 1) })))))))
};
export const drawing = (c, tools) => DRAW[c.tip](c, tools);
export const SHAPES = Object.freeze(Object.keys(DRAW));
