/* ============================================================================
 * lobby-screen.js — Menünün oyun kartları: yol, Demirci, Ustalık ve antrenman. Yalnızca DOM kurar; metinleri ve sayıları lobby.js verir.
 * Kart yenilenince klavye odağı aynı düğmede kalır (data-k).
 * ==========================================================================*/
import { app, button, card, el, line } from './screens.js';

export const coin = n => el('span', { className: 'coin' }, el('i', { 'aria-hidden': 'true' }), el('b', { textContent: n.toLocaleString('tr-TR') }), el('span', { className: 'sr', textContent: ' altın' }));
const keyed = (node, k) => { node.dataset.k = k; return node; };
const off = (node, disabled) => { node.disabled = disabled; return node; };
function swap(root, ...children) {
  const k = root.contains(document.activeElement) ? document.activeElement.dataset.k : '';
  root.replaceChildren(...children.filter(Boolean));
  if (k) [...root.querySelectorAll('[data-k]')].find(n => n.dataset.k === k && !n.disabled)?.focus({ preventScroll: true });
}

/* ==================== YOL ==================== */
export function createRoadCard() {
  const root = el('section', { className: 'card road' });
  return {
    root,
    /* v: { gold, title, note, acts: [{ n, state, text }], picked, main: { text, run }, extra: { text, run } | null, doors: [{ k, ad, note, hot, run }], pick(n) } */
    show(v) {
      const tiles = v.acts.map(a => {
        const b = keyed(off(el('button', { type: 'button', className: `act-tile ${a.state}`, onclick: () => v.pick(a.n) }, el('b', { textContent: a.n }), el('small', { textContent: a.text })), a.state === 'kilit'), `perde${a.n}`);
        b.setAttribute('aria-pressed', a.n === v.picked); b.classList.toggle('on', a.n === v.picked); b.setAttribute('aria-label', `Perde ${a.n}, ${a.text}`);
        return b;
      });
      swap(root,
        el('div', { className: 'headline' }, el('h2', { textContent: v.title }), coin(v.gold)),
        el('div', { className: 'acts', role: 'group', 'aria-label': 'Perdeler' }, ...tiles),
        line(v.note),
        keyed(button(v.main.text, v.main.run, 'btn primary big'), 'gir'),
        v.extra && keyed(button(v.extra.text, v.extra.run), 'bastan'),
        el('div', { className: 'doors' }, ...v.doors.map(d => keyed(el('button', { type: 'button', className: `btn door${d.hot ? ' hot' : ''}`, onclick: d.run }, el('span', { textContent: d.ad }), el('small', { textContent: d.note })), d.k))));
    }
  };
}

/* ==================== ANTRENMAN ==================== */
export function createTrialCard({ trials, levels, picked, record, onPick, onPlay }) {
  const best = Object.fromEntries(Object.keys(trials).map(id => [id, el('small')]));
  const trialPicks = Object.entries(trials).map(([id, name]) => { const b = button('', () => choose({ trial: id }), 'seg'); b.append(name, best[id]); return [id, b]; });
  const levelPicks = Object.entries(levels).map(([id, name]) => [id, button(name, () => choose({ level: id }), 'seg')]);
  function choose(next) { Object.assign(picked, next); onPick(picked); show(); }
  function show() {
    for (const [list, on] of [[trialPicks, picked.trial], [levelPicks, picked.level]]) for (const [id, b] of list) { b.classList.toggle('on', id === on); b.setAttribute('aria-pressed', id === on); }
    for (const id of Object.keys(trials)) best[id].textContent = record(id, picked.level);
  }
  const root = card('Antrenman', line('Demirci ve Ustalık burada işlemez, altın da verilmez. Yalnızca elini dener.'),
    el('div', { className: 'trials', role: 'group', 'aria-label': 'Antrenman' }, ...trialPicks.map(p => p[1])), el('div', { className: 'segs three', role: 'group', 'aria-label': 'Zorluk' }, ...levelPicks.map(p => p[1])),
    button('Antrenmana Gir', () => onPlay(picked)));
  show();
  return { root, show };
}
export const controlsCard = lines => card('Kontroller', el('ul', { className: 'keys' }, ...lines.map(textContent => el('li', { textContent }))));

/* ==================== DEMİRCİ ==================== */
export function showForge({ onBack }) {
  const canvas = el('canvas', { className: 'anvil', role: 'img', 'aria-label': 'Kılıcının şu anki hâli' }), top = el('div', { className: 'headline' }), stats = line('', 'val'), parts = el('div', { className: 'parts' }), foot = el('div', { className: 'foot' });
  app.replaceChildren(el('div', { className: 'panel forge' }, el('section', { className: 'card' }, top, canvas, stats, foot), parts));
  window.scrollTo(0, 0);
  return {
    canvas,
    /* v: { gold, stats, fight: { text, run }, weights: [{ id, ad, ne, on, run }], refund: { text, run } | null,
     *      parts: [{ id, ad, ne, level, max, now, next, price, blocked, why, run, stamps: { open, text, list: [{ ad, ne, on, run }] } }] } */
    show(v) {
      swap(top, el('h2', { textContent: 'Demirci' }), coin(v.gold));
      stats.textContent = v.stats;
      const heavy = v.weights.find(w => w.on);
      swap(foot, keyed(button(v.fight.text, v.fight.run, 'btn primary'), 'savas'), keyed(button('Menüye Dön', onBack), 'menu'),
        el('h3', { textContent: 'Kılıcın ağırlığı' }), el('div', { className: 'segs three', role: 'group', 'aria-label': 'Kılıcın ağırlığı' }, ...v.weights.map(w => pickable(button(w.ad, w.run, 'seg'), w.on, `agirlik-${w.id}`))), line(`${heavy.ne} Bedava, istediğin an değişir.`),
        v.refund && keyed(button(v.refund.text, v.refund.run, 'btn small'), 'sok'));
      swap(parts, ...v.parts.map(part));
    }
  };
}
const pickable = (node, on, k) => { node.classList.toggle('on', on); node.setAttribute('aria-pressed', on); return keyed(node, k); };
function part(p) {
  const buy = keyed(off(el('button', { type: 'button', className: `btn buy${p.blocked ? '' : ' primary'}`, onclick: p.run }), !!p.blocked), p.id);
  if (p.price) buy.append(el('span', { textContent: 'Döv' }), coin(p.price)); else buy.textContent = p.why;
  const track = el('div', { className: 'track', 'aria-hidden': 'true' }, ...Array.from({ length: p.max }, (_, i) => el('i', { className: i < p.level ? 'done' : i < p.cap ? '' : 'shut' })));
  return el('section', { className: 'card part' },
    el('div', { className: 'headline' }, el('h2', { textContent: p.ad }), el('span', { className: 'val', textContent: `Seviye ${p.level} / ${p.max}` })),
    line(p.ne), track,
    el('p', { className: 'gain' }, el('b', { textContent: p.now }), p.next && el('span', { textContent: ` → ${p.next}` })),
    buy, p.price && p.why ? line(p.why) : null,
    p.stamps.open ? el('div', { className: 'stamps', role: 'group', 'aria-label': `${p.ad} damgası` }, ...p.stamps.list.map(s => { const b = pickable(button('', s.run, 'seg stamp'), s.on, `damga-${s.id}`); b.append(el('b', { textContent: s.ad }), el('small', { textContent: s.ne })); return b; })) : line(p.stamps.text),
    p.stamps.open && !p.stamps.list.some(s => s.on) ? line('Bir damga seç. Bedavadır, istediğin an değiştirirsin.', 'ver') : null);
}

/* ==================== USTALIK ==================== */
/* Kilitli kurala dokunmak seçmez, yalnızca gösterir: puanını vermeden önce ne alacağını görürsün. */
export function showMastery({ onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': 'Kuralın savaşta ne yaptığı' }), tag = el('b', { className: 'pass' }), name = el('h3'), about = line(''), head = el('div', { className: 'headline' }), note = line(''), foot = el('div', { className: 'foot' }), list = el('div', { className: 'parts' });
  app.replaceChildren(el('div', { className: 'panel mastery' }, el('div', { className: 'side' }, el('section', { className: 'card' }, head, note, foot), el('section', { className: 'card watch', 'aria-live': 'polite' }, el('div', { className: 'stage' }, canvas, tag), name, about)), list));
  window.scrollTo(0, 0);
  return {
    canvas,
    pass(text, on) { tag.textContent = text; tag.classList.toggle('on', on); },
    /* v: { points, note, fight: { text, run }, refund: { text, run } | null, watch: { ad, ne },
     *      branches: [{ id, ad, points, max, gates, now, next, buy: { text, off, run }, tiers: [{ open, text, wait, list: [{ id, ad, ne, on, watched, run }] }] }] } */
    show(v) {
      head.replaceChildren(el('h2', { textContent: 'Ustalık' }), el('b', { className: `points${v.points ? ' hot' : ''}`, textContent: `${v.points} puan` }));
      note.textContent = v.note; name.textContent = v.watch.ad; about.textContent = v.watch.ne;
      swap(foot, keyed(button(v.fight.text, v.fight.run, 'btn primary'), 'savas'), keyed(button('Menüye Dön', onBack), 'menu'), v.refund && keyed(button(v.refund.text, v.refund.run, 'btn small'), 'geri'));
      swap(list, ...v.branches.map(branch));
    }
  };
}
function branch(b) {
  const track = el('div', { className: 'track points-track', 'aria-hidden': 'true' }, ...Array.from({ length: b.max }, (_, i) => el('i', { className: `${i < b.points ? 'done' : ''}${b.gates.includes(i + 1) ? ' knot' : ''}` })));
  return el('section', { className: 'card part' },
    el('div', { className: 'headline' }, el('h2', { textContent: b.ad }), el('span', { className: 'val', textContent: `${b.points} / ${b.max} puan` })), track,
    el('p', { className: 'gain' }, el('b', { textContent: b.now }), b.next && el('span', { textContent: ` → ${b.next}` })),
    keyed(off(button(b.buy.text, b.buy.run, `btn${b.buy.off ? '' : ' primary'}`), b.buy.off), `puan-${b.id}`),
    ...b.tiers.map(t => el('div', { className: `tier${t.open ? '' : ' shut'}` }, el('p', { className: t.wait ? 'ver' : '', textContent: t.text }),
      el('div', { className: 'stamps', role: 'group', 'aria-label': `${b.ad}, ${t.text}` }, ...t.list.map(r => { const x = pickable(button('', r.run, `seg stamp${r.watched ? ' seen' : ''}`), r.on, `kural-${r.id}`); x.append(el('b', { textContent: r.ad }), el('small', { textContent: r.ne })); if (!t.open) x.setAttribute('aria-label', `${r.ad}, kilitli. ${r.ne} Dokununca gösterilir.`); return x; })))));
}
