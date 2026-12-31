/* ============================================================================
 * atlas-views.js — Motor Odası'nın Bağlar, Düğmeler ve İşlevler bölümleri. Veriyi ve sahneleri atlas-room.js verir.
 * ==========================================================================*/
import { button, el, keyed, line, pickable, swap } from './ui.js';
import { icon } from './icons.js';
import { num, proof, svg } from './atlas-parts.js';
import { locale, txt } from '../core/i18n.js';

const segs = (label, list, now, onPick, k) => el('div', { className: 'segs', role: 'group', 'aria-label': label }, ...list.map(([id, ad, ico]) => pickable(el('button', { type: 'button', className: 'seg', onclick: () => onPick(id) }, ico && icon(ico), el('span', { textContent: ad })), id === now, `${k}-${id}`)));
/* İşlev düğmesi: her bölümde aynı görünür, kartını açar. */
export const fnChip = (id, { name, says, where, card }) => keyed(el('button', { type: 'button', className: 'fn', title: says(id), onclick: () => card(id) }, el('b', { textContent: name(id) }), el('small', { textContent: where(id) })), `fn-${id}`);
const chips = (label, ...children) => children.length ? el('div', { className: 'chips' }, el('small', { textContent: label }), ...children) : null;

/* ==================== BAĞLAR ==================== */
/* sys: systems.js • fn: { name, says, where, card } • go(bölüm, ne) • calm: hareketi azalt • live: { steps(tuval, …), board(tuval) } • quiet(): ses kapalı mı */
export function showLinks(root, { sys, fn, go, calm, live, quiet, first = '', machine }) {
  let part = 'harita', stop = null;
  const body = el('div', { className: 'split' }), top = el('div', { className: 'room-top' }); root.append(top, body);
  const show = () => { stop?.(); stop = null; swap(top, segs(txt('atlasViews.showLinks.show'), [['harita', txt('atlasViews.show.0.1'), 'bag'], ['adim', txt('atlasViews.show.1.1'), 'oyna'], ['olay', txt('atlasViews.show.2.1'), 'ses']], part, id => { part = id; show(); }, 'bag')); stop = { harita: showMap, adim: showStep, olay: showEvents }[part](); };
  show();
  return () => stop?.();

  function showMap() {
    let chosen = sys.nodeOf(first)?.id || 'takim', open = '', wave = null, timers = [];
    const rows = Math.max(...sys.NODES.map(n => n.yer[1])) + 1, W = 400, H = rows * 100, at = ([c, r]) => [(c + 0.5) * W / 4, (r + 0.5) * 100];
    const wires = sys.LINKS.map(l => {
      const [x1, y1] = at(sys.nodeOf(l.a).yer), [x2, y2] = at(sys.nodeOf(l.b).yer), dx = x2 - x1, dy = y2 - y1, far = Math.hypot(dx, dy), out = (!dx || !dy) && far > 100 ? 100 : far * 0.18, mx = (x1 + x2) / 2 - dy / far * out, my = (y1 + y2) / 2 + dx / far * out; // aynı sıradaki uzak iki parçanın bağı aradakilerin yanından dolanır
      return svg('path', { d: `M${x1} ${y1}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2} ${y2}`, class: 'wire', 'vector-effect': 'non-scaling-stroke' });
    });
    const nodes = Object.fromEntries(sys.NODES.map(n => { const b = keyed(el('button', { type: 'button', className: 'node', onclick: () => pick(n.id) }, icon(n.ico), el('b', { textContent: n.ad }), el('em')), `dugum-${n.id}`); b.style.gridColumn = n.yer[0] + 1; b.style.gridRow = n.yer[1] + 1; return [n.id, b]; }));
    const map = el('div', { className: 'map' }, svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', class: 'wires', 'aria-hidden': 'true' }, ...wires), ...Object.values(nodes)), panel = el('aside', { className: 'card panel' });
    body.className = 'split links'; body.replaceChildren(el('div', { className: 'board' }, map, el('p', { className: 'legend' }, el('i', { className: 'out' }), txt('atlasViews.gider'), el('i', { className: 'in' }), txt('atlasViews.gelir'))), panel);
    function pick(id) { chosen = id; open = ''; calmWave(); draw(); panel.scrollTop = 0; }
    function calmWave() { timers.forEach(clearTimeout); timers = []; wave = null; }
    function draw() {
      const near = new Set([chosen]), node = sys.nodeOf(chosen), { gelen, giden } = sys.linksOf(chosen);
      sys.LINKS.forEach((l, i) => { const out = l.a === chosen, into = l.b === chosen; if (out) near.add(l.b); if (into) near.add(l.a); wires[i].setAttribute('class', `wire${wave ? '' : out ? ' out' : into ? ' in' : ''}${open === `${l.a}-${l.b}` ? ' sel' : ''}`); });
      for (const [id, b] of Object.entries(nodes)) { b.classList.toggle('on', id === chosen); b.classList.toggle('far', !wave && !near.has(id)); b.classList.remove('lit'); b.lastChild.textContent = ''; b.setAttribute('aria-pressed', id === chosen); }
      const row = (l, out) => {
        const k = `${l.a}-${l.b}`, other = sys.nodeOf(out ? l.b : l.a), on = open === k;
        return el('li', {}, keyed(el('button', { type: 'button', className: `link ${out ? 'out' : 'in'}${on ? ' on' : ''}`, 'aria-expanded': on, onclick() { open = on ? '' : k; draw(); } }, icon(other.ico), el('span', {}, el('b', { textContent: other.ad }), el('small', { textContent: l.ne }))), `bag-${k}`), on && proof(l.kanit()));
      };
      swap(panel, el('div', { className: 'panel-head' }, icon(node.ico, 'ico emblem'), el('div', {}, el('h2', { textContent: node.ad }), line(node.ne))),
        giden.length ? keyed(button(txt('atlasViews.showLinks.showMap.draw', { a: node.ad }), spread, 'btn small', 'bag'), 'yay') : null,
        giden.length ? el('h3', { className: 'out', textContent: txt('atlasViews.showMap.draw.textContent') }) : null, giden.length ? el('ul', { className: 'links' }, ...giden.map(l => row(l, true))) : null,
        gelen.length ? el('h3', { className: 'in', textContent: txt('atlasViews.showMap.draw.textContent.2') }) : null, gelen.length ? el('ul', { className: 'links' }, ...gelen.map(l => row(l, false))) : null,
        chips(txt('atlasViews.showLinks.showMap.draw.2'), ...node.hesap.map(id => { const m = machine(id); return keyed(el('button', { type: 'button', className: 'fn jump', onclick: () => go('hesap', id) }, icon(m.ico), el('b', { textContent: m.ad })), `git-${id}`); })),
        chips(txt('atlasViews.showLinks.showMap.draw.3'), ...node.islev.map(id => fnChip(id, fn))));
    }
    /* Etki dalga dalga ilerler; köşedeki sayı kaçıncı adımda varıldığıdır. */
    function spread() {
      calmWave(); wave = sys.spread(chosen); open = ''; draw(); const depth = Math.max(...Object.values(wave));
      const light = d => { for (const [id, n] of Object.entries(wave)) if (n === d) { nodes[id].classList.add('lit'); if (d) nodes[id].lastChild.textContent = d; } sys.LINKS.forEach((l, i) => { if (wave[l.a] === d - 1 && wave[l.b] === d) wires[i].setAttribute('class', 'wire out'); }); };
      for (const b of Object.values(nodes)) b.classList.add('far');
      for (let d = 0; d <= depth; d++) if (calm) light(d); else timers.push(setTimeout(() => light(d), d * 420));
      const count = Object.keys(wave).length - 1, said = panel.querySelector('.panel-head p'); said.textContent = txt('atlasViews.showLinks.showMap.spread', { depth, count }); map.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    }
    draw();
    return calmWave;
  }

  function showStep() {
    const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('atlasViews.showStep.canvas.arialabel') }), count = el('b', { className: 'num' });
    const rows = sys.STEPS.map(s => { const now = el('small'), b = keyed(el('button', { type: 'button', className: 'step', onclick: () => fn.card(s.fn) }, icon(s.ico), el('b', { textContent: s.ad }), now), `adim-${s.fn}`); return { b, now, s }; });
    let run = !calm, last = '', n = 0, timers = [], since = 0; const speed = { v: 0.25 };
    const tell = w => { for (const r of rows) { const t = r.s.simdi(w, last); if (r.now.textContent !== t) { if (r.now.textContent) { r.b.classList.remove('beat'); void r.b.offsetWidth; r.b.classList.add('beat'); } r.now.textContent = t; } } count.textContent = n.toLocaleString(locale()); };
    const scene = live.steps(canvas, { speed: () => (run ? speed.v : 0), onNew(w) { n = 0; tell(w); }, onStep(w, events) { n++; if (events.length) last = events.at(-1).type; if (!run || ++since >= 6 || events.length) { since = 0; tell(w); } } });
    const bar = el('div', { className: 'line tools-row' }), clear = () => { timers.forEach(clearTimeout); timers = []; rows.forEach(r => r.b.classList.remove('now')); };
    const halt = () => { run = false; if (scene.world()) tell(scene.world()); }; // akarken seyrek yazılan sayaç, durunca gerçek adımı göstersin
    /* Işık işleri sırayla gezer, sonra savaş tam bir adım ilerler. */
    const one = () => { halt(); clear(); draw(); const pace = calm ? 0 : 150; rows.forEach((r, i) => timers.push(setTimeout(() => { rows.forEach(x => x.b.classList.toggle('now', x === r)); }, i * pace))); timers.push(setTimeout(() => { clear(); scene.once(); }, rows.length * pace)); };
    const draw = () => swap(bar, keyed(button(run ? txt('atlasViews.showLinks.showStep.draw') : txt('atlasViews.showLinks.showStep.draw.2'), () => { clear(); if (run) halt(); else run = true; draw(); }, 'btn small', run ? 'dur' : 'oyna'), 'oynat'), keyed(button(txt('atlasViews.showLinks.showStep.draw.3'), one, 'btn small primary', 'atil'), 'tek'), el('div', { className: 'segs', role: 'group', 'aria-label': txt('atlasViews.showStep.draw.arialabel') }, ...[[0.25, txt('atlasViews.draw.0.1')], [1, txt('atlasViews.draw.1.1')]].map(([v, ad]) => pickable(el('button', { type: 'button', className: 'seg', textContent: ad, onclick() { speed.v = v; draw(); } }), speed.v === v, `hiz-${v}`))));
    draw(); body.className = 'split stepper';
    body.replaceChildren(el('div', { className: 'board' }, el('div', { className: 'stage' }, canvas, el('p', { className: 'counter' }, txt('atlasViews.showLinks.showStep'), count, el('small', { textContent: txt('atlasViews.saniyede') }))), bar), el('ol', { className: 'ring' }, ...rows.map(r => el('li', {}, r.b))));
    return () => { clear(); scene.stop(); };
  }

  function showEvents() {
    const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('atlasViews.showEvents.canvas.arialabel') }), info = el('div', { className: 'echo' }), scene = live.board(canvas);
    let now = sys.EVENTS[2];
    const gauge = (ad, share, value) => { const i = el('i'); i.style.width = `${Math.min(1, share) * 100}%`; return el('li', {}, el('small', { textContent: ad }), el('span', { className: 'meter' }, i), el('b', { className: 'num', textContent: value })); };
    const keys = sys.EVENTS.map(e => { const b = keyed(el('button', { type: 'button', className: 'seg beat-key', textContent: e.ad, onclick() { now = e; draw(); play(); } }), `olay-${e.tip}-${e.ad}`); return { b, e }; });
    const play = () => { const { ses } = sys.echoOf(now); scene.play(now); if (ses) live.sound(ses); };
    const draw = () => {
      const x = sys.echoOf(now); for (const k of keys) { k.b.classList.toggle('on', k.e === now); k.b.setAttribute('aria-pressed', k.e === now); }
      info.replaceChildren(el('ul', { className: 'gauges' }, gauge(txt('atlasViews.showLinks.showEvents.draw'), x.donma / 140, x.donma ? txt('atlasViews.showLinks.showEvents.draw.2', { a: x.donma }) : txt('atlasViews.yok')), gauge(txt('atlasViews.showLinks.showEvents.draw.3'), x.sarsinti, x.sarsinti ? num(x.sarsinti) : 'yok')),
        el('p', { className: 'chips' }, el('small', { textContent: txt('atlasViews.showEvents.draw.textContent') }), fnChip(now.kim, fn), el('small', { textContent: txt('atlasViews.showEvents.draw.textContent.2') }), el('span', { className: 'tone' }, icon(x.ses && !quiet() ? 'ses' : 'sessiz'), x.ses ? (quiet() ? txt('atlasViews.showLinks.showEvents.draw.4') : txt('atlasViews.showLinks.showEvents.draw.5')) : 'sessiz olay')));
    };
    draw(); body.className = 'split events'; body.replaceChildren(el('div', { className: 'board' }, el('div', { className: 'stage' }, canvas), info), el('div', { className: 'keys-grid' }, ...keys.map(k => k.b)));
    scene.play(now); // ilk olay sessiz oynar: ses dokunuşla başlar
    return scene.stop;
  }
}

/* ==================== DÜĞMELER ==================== */
/* btn: buttons.js • save: kaydın kopyası • live.yard(tuval, el, hız): ağır çekim avlu */
export function showButtons(root, { btn, fn, save, calm, live, first = null }) {
  let screen = first?.ekran || btn.SCREENS[0], chosen = first?.dugme || null, stop = null, timers = [];
  const picks = el('div', { className: 'picks', role: 'group', 'aria-label': txt('atlasViews.showButtons.picks.arialabel') }), phone = el('div', { className: 'phone' }), wire = el('aside', { className: 'card panel circuit', 'aria-live': 'polite' });
  root.append(picks, el('div', { className: 'split buttons' }, el('div', { className: 'board' }, phone), wire));
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const open = s => { clear(); stop?.(); stop = null; screen = s; if (!s.dugme.includes(chosen)) chosen = null; drawPicks(); drawPhone(); drawWire(false); };
  const drawPicks = () => swap(picks, ...btn.SCREENS.map(s => pickable(el('button', { type: 'button', className: 'seg pick', onclick: () => open(s) }, icon(s.ico), el('span', { textContent: s.ad })), s === screen, `ekran-${s.id}`)));
  open(screen); if (chosen) drawWire(true);
  return () => { clear(); stop?.(); };

  function press(b) {
    chosen = b; for (const n of phone.querySelectorAll('[data-b]')) n.classList.toggle('hot', n.dataset.b === b.id); drawWire(true);
    if (wire.getBoundingClientRect().top > root.getBoundingClientRect().top + root.clientHeight * 0.6) phone.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); // dar ekranda zincir de görünsün
  }
  /* Düğme oyundaki sınıfıyla çizilir; burada yalnızca zincirini yakar. */
  function face(b) {
    const look = { primary: 'btn primary', btn: 'btn', danger: 'btn danger', enter: 'btn primary enter', where: 'plate where', door: 'plate door', seg: 'seg', tool: 'tool', key: 'plate key', switch: 'switch', ad: 'btn ad-btn' }[b.tur];
    const n = el('button', { type: 'button', className: `${look}${chosen === b ? ' hot' : ''}`, onclick: () => press(b) }, ...(b.tur === 'tool' ? [icon(b.ico)] : b.tur === 'switch' ? [el('b', { textContent: b.ad }), el('i', { 'aria-hidden': 'true' })] : [b.ico && icon(b.ico), el(b.tur === 'door' || b.tur === 'where' ? 'b' : 'span', { textContent: b.ad })]));
    if (b.tur === 'tool') { n.setAttribute('aria-label', b.ad); n.title = b.ad; } if (b.tur === 'switch') n.setAttribute('aria-checked', 'true');
    n.dataset.b = b.id; return keyed(n, `dugme-${b.id}`);
  }
  function drawPhone() {
    if (screen.canli) { drawFight(); return; }
    const rows = []; for (const b of screen.dugme) (rows[b.yer] ||= []).push(b);
    phone.className = 'phone'; phone.replaceChildren(el('p', { className: 'phone-name' }, icon(screen.ico), screen.ad), ...rows.filter(Boolean).map(list => { const r = el('div', { className: `phone-row t-${list[0].tur}` }, ...list.map(face)); return r; }));
  }
  /* Savaş: gerçek düğmeler, gerçek motor, dörtte bir hız. */
  function drawFight() {
    const canvas = el('canvas', { className: 'field', role: 'img', 'aria-label': txt('atlasViews.drawFight.canvas.arialabel') }), hand = { act: '', x: 0, walk: 0 }; let still = false;
    const input = { move: () => ({ x: hand.x, y: 0 }), held: () => false, consume(k) { if (k !== hand.act) return false; hand.act = ''; return true; } };
    const scene = live.yard(canvas, input, () => (still ? 0 : 0.28), () => { if (hand.walk > 0 && --hand.walk === 0) hand.x = 0; });
    const by = id => screen.dugme.find(b => b.id === id), act = b => { const n = el('button', { type: 'button', className: `act ${b.id}${chosen === b ? ' hot' : ''}`, onclick() { still = false; hand.act = b.id; press(b); } }, icon(b.ico), el('span', { textContent: b.ad })); n.dataset.b = b.id; return keyed(n, `dugme-${b.id}`); };
    const stick = el('button', { type: 'button', className: `stick${chosen?.id === 'yuru' ? ' hot' : ''}`, 'aria-label': txt('atlasViews.drawFight.stick.arialabel'), onclick() { still = false; const w = scene.world(); hand.x = w && w.hero.x > 720 ? -1 : 1; hand.walk = 30; press(by('yuru')); } }, el('i')); stick.dataset.b = 'yuru';
    const pause = el('button', { type: 'button', className: 'tool pause', 'aria-label': txt('atlasViews.drawFight.pause.arialabel'), onclick() { still = !still; press(by('dur')); } }, icon('dur')); pause.dataset.b = 'dur';
    phone.className = 'phone live'; phone.replaceChildren(canvas, el('p', { className: 'slow-tag', textContent: txt('atlasViews.showButtons.drawFight.textContent') }), pause, el('div', { className: 'pad' }, stick, act(by('vur')), act(by('atil')), act(by('don')), act(by('ulti'))));
    stop = scene.stop;
  }
  /* Işık zinciri gezer: önce düğmeyi kuran, sonra basınca çalışan işlevler; en sonda ne değiştiği yazar. */
  function drawWire(run) {
    clear();
    if (!chosen) { wire.replaceChildren(el('div', { className: 'panel-head' }, icon('dugme', 'ico emblem'), el('div', {}, el('h2', { textContent: txt('atlasViews.showButtons.drawWire.textContent') }), line(txt('atlasViews.showButtons.drawWire'))))); return; }
    const b = chosen, parts = btn.chainOf(b), says = el('p', { className: 'ticker' }), nodes = [], list = part => el('ol', { className: 'fuse' }, ...part.map(id => { const n = fnChip(id, fn); nodes.push({ n, id }); return el('li', {}, n); }));
    const built = list(parts[0]), after = el('div', { className: 'after' }, ...parts.slice(1).map(list)), result = el('div', { className: 'outcome' });
    const end = () => { nodes.forEach(x => x.n.classList.add('lit')); says.textContent = txt('atlasViews.showButtons.drawWire.end', { a: nodes.length }); if (b.dene) { result.replaceChildren(proof(b.dene(save))); } };
    wire.replaceChildren(el('div', { className: 'panel-head' }, icon(b.ico || 'dugme', 'ico emblem'), el('div', {}, el('h2', { textContent: b.ad }), line(b.ne))), says, el('small', { className: 'fuse-name', textContent: txt('atlasViews.showButtons.drawWire.textContent.2') }), built, el('small', { className: 'fuse-name go', textContent: txt('atlasViews.showButtons.drawWire.textContent.3') }), after, result);
    if (!run || calm) { end(); return; }
    nodes.forEach((x, i) => timers.push(setTimeout(() => { x.n.classList.add('lit'); says.textContent = fn.says(x.id); }, 60 + i * 210)));
    timers.push(setTimeout(end, 60 + nodes.length * 210 + 200));
  }
}

/* ==================== İŞLEVLER ==================== */
/* book: functions.js • graph: { count, calls } */
export function showFunctions(root, { book, fn, count }) {
  let layer = 'core', file = '', word = '';
  const find = keyed(el('input', { type: 'search', className: 'find', placeholder: txt('atlasViews.showFunctions.find.placeholder'), 'aria-label': txt('atlasViews.showFunctions.find.arialabel'), autocomplete: 'off', spellcheck: false }), 'ara'), top = el('div', { className: 'room-top' }), body = el('div', { className: 'codex' });
  find.oninput = () => { word = find.value.trim(); draw(); };
  root.append(el('label', { className: 'plate finder' }, icon('ara'), find), top, body); draw();

  function draw() {
    const files = Object.entries(book.BOOK).filter(([f]) => book.layerOf(f) === layer), low = s => s.toLocaleLowerCase(locale());
    swap(top, word ? null : segs(txt('atlasViews.showFunctions.draw'), Object.entries(book.LAYERS).map(([id, l]) => [id, l.ad, l.ico]), layer, id => { layer = id; file = ''; draw(); }, 'kat'));
    const row = id => keyed(el('button', { type: 'button', className: 'fn-row', onclick: () => fn.card(id) }, el('b', { textContent: fn.name(id) }), el('span', { textContent: fn.says(id) })), `fn-${id}`);
    if (word) {
      const hits = Object.entries(book.BOOK).flatMap(([, b]) => Object.entries(b.islev)).filter(([id, t]) => low(id).includes(low(word)) || low(t).includes(low(word))).map(([id]) => id);
      body.replaceChildren(line(hits.length ? txt('atlasViews.showFunctions.draw.2', { a: hits.length }) : txt('atlasViews.showFunctions.draw.3'), 'note tally'), el('div', { className: 'fn-list' }, ...hits.slice(0, 60).map(row)), hits.length > 60 && line(txt('atlasViews.showFunctions.draw.4')) || ''); return;
    }
    const tile = ([f, b]) => pickable(el('button', { type: 'button', className: 'plate file', onclick() { file = file === f ? '' : f; draw(); if (file) body.querySelector('.file.on')?.scrollIntoView({ block: 'nearest' }); } }, icon(b.ico), el('b', { textContent: b.ad }), el('em', { className: 'num', textContent: Object.keys(b.islev).length })), f === file, `dosya-${f}`);
    const open = el('section', { className: 'file-open' }); if (file) { const b = book.BOOK[file]; open.append(el('p', { className: 'file-say' }, el('code', { textContent: file }), b.ne), el('div', { className: 'fn-list' }, ...Object.keys(b.islev).map(row))); }
    swap(body, line(txt('atlasViews.showFunctions.draw.5', { a: book.LAYERS[layer].ne, b: files.length, count }), 'note tally'), el('div', { className: 'files' }, ...files.flatMap(x => (x[0] === file ? [tile(x), open] : [tile(x)]))));
  }
}
