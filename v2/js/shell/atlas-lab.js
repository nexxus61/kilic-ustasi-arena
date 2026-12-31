/* ============================================================================
 * atlas-lab.js — Motor Odası'nın Zorluk ve Hesaplar bölümleri: sürüklenen dağ, eksen yarışı ve ayarlanan makineler.
 * ==========================================================================*/
import { el, keyed, line, pickable, swap } from './ui.js';
import { icon } from './icons.js';
import { amount, chain, dial, drawing, num, svg } from './atlas-parts.js';
import { fnChip } from './atlas-views.js';
import { locale, percent, txt } from '../core/i18n.js';

const pct = n => percent(num(n * 100, 0));

/* ==================== ZORLUK ==================== */
/* zor: difficulty.js • road: { open, act, great (kafatası aralığı), pressure(n), growth(n), room(n) → [roller], boss(n) } • kits: [{ id, ad, kit(n) }] • start: oyuncunun bölümü
 * live: { room(tuval, n()), race(sol, sağ, pick, onCount) } • face(rol) */
export function showHard(root, { zor, road, kits, start, live, face, go, calm }) {
  let n = start, axis = null, kit = kits[1].id, stop = null, shown = n, timer = 0, counters = null;
  const N = road.open, W = 1000, H = 300, x = i => (i - 1) / (N - 1) * W, y = p => H - 14 - p * (H - 60);
  const steps = [1, ...Array.from({ length: Math.floor(N / 5) }, (_, i) => (i + 1) * 5)], ridge = steps.map((q, i) => `${i ? 'L' : 'M'}${x(q).toFixed(1)} ${y(road.pressure(q)).toFixed(1)}`).join(''), full = `${ridge}L${W} ${H}L0 ${H}Z`;
  const clip = svg('rect', { x: 0, y: 0, width: 0, height: H });
  const peak = el('div', { className: 'peak' }, svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    svg('defs', {}, svg('clipPath', { id: 'gecilen' }, clip)), svg('path', { d: full, class: 'hill' }), svg('path', { d: full, class: 'hill climbed', 'clip-path': 'url(#gecilen)' }), svg('path', { d: ridge, class: 'ridge', 'vector-effect': 'non-scaling-stroke' })));
  for (let b = road.great; b <= N; b += road.great) { const s = el('span', { className: 'skull' }, icon('kafa')); s.style.left = `${x(b) / 10}%`; s.style.top = `${y(road.pressure(b)) / H * 100}%`; peak.append(s); }
  const flag = el('span', { className: 'pin-line' }, el('b', { className: 'num' })), slider = keyed(el('input', { type: 'range', min: 1, max: N, step: 1, value: n, className: 'climb', 'aria-label': txt('atlasLab.showHard.slider.arialabel') }), 'dag');
  peak.append(flag, slider); slider.oninput = () => { n = +slider.value; draw(); clearTimeout(timer); timer = setTimeout(() => { shown = n; }, 220); };
  const branch = el('div', { className: 'branches' }), pistons = el('div', { className: 'pistons', role: 'group', 'aria-label': txt('atlasLab.showHard.pistons.arialabel') }), arena = el('div', { className: 'arena' }), scale = el('section', { className: 'card scale' });
  root.append(el('div', { className: 'hard' }, peak, branch, el('section', { className: 'card press' }, el('h2', { textContent: txt('atlasLab.showHard.textContent') }), line(txt('atlasLab.showHard')), pistons), arena, scale));
  draw(); scene();
  return () => { clearTimeout(timer); stop?.(); };

  function draw() {
    const p = road.pressure(n), g = road.growth(n), room = road.room(n), boss = road.boss(n);
    clip.setAttribute('width', x(n)); flag.style.left = `${x(n) / 10}%`; flag.classList.toggle('flip', n > N * 0.7); flag.firstChild.textContent = txt('atlasLab.showHard.draw', { n }); slider.setAttribute('aria-valuetext', txt('atlasLab.showHard.draw.2', { n, b: pct(p) }));
    const tile = (id, ico, ad, value, note, ...more) => keyed(el('button', { type: 'button', className: 'plate branch-tile', onclick: () => go('hesap', id) }, icon(ico), el('small', { textContent: ad }), el('b', { className: 'num', textContent: value }), ...more, el('span', { textContent: note })), `dal-${id}`);
    const bar = share => { const i = el('i'); i.style.width = `${share * 100}%`; return el('span', { className: 'meter' }, i); };
    swap(branch, tile('baski', 'uyari', txt('atlasLab.showHard.draw.3'), pct(p), txt('atlasLab.showHard.draw.4'), bar(p)), tile('guc', 'zirh', txt('atlasLab.showHard.draw.5'), `×${num(g.hp)}`, txt('atlasLab.showHard.draw.6'), bar((g.hp - 1) / (road.growth(N).hp - 1))), tile('oda', 'kafa', txt('atlasLab.showHard.draw.7'), boss ? txt('atlasLab.showHard.draw.8') : txt('atlasLab.showHard.draw.9', { a: room.length }), boss ? txt('atlasLab.showHard.draw.10') : txt('atlasLab.kimler'), el('span', { className: 'faces' }, ...[...new Set(room)].map(r => face(r)))));
    swap(pistons, ...zor.AXES.map(a => {
      const s = zor.axisAt(a.k, n), rod = el('i'), mark = el('u'); rod.style.height = `${Math.max(3, s.hard * 100)}%`; mark.style.bottom = `${s.start * 100}%`;
      return pickable(el('button', { type: 'button', className: 'piston', title: a.ne, onclick() { axis = axis === a ? null : a; draw(); scene(); if (axis) arena.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); } }, el('span', { className: 'well' }, rod, mark), icon(a.ico), el('b', { className: 'num', textContent: a.yaz(s.now) }), el('small', { textContent: a.ad })), axis === a, `eksen-${a.k}`);
    }));
    if (counters) counters.name.textContent = txt('atlasLab.showHard.draw.11', { n });
    drawScale();
  }
  function scene() {
    stop?.(); counters = null;
    if (!axis) {
      const canvas = el('canvas', { className: 'dojo tall', role: 'img', 'aria-label': txt('atlasLab.scene.canvas.arialabel') }), tag = el('p', { className: 'counter' }, el('small', { textContent: txt('atlasLab.scene.tag.textContent') }));
      arena.className = 'arena'; arena.replaceChildren(el('div', { className: 'stage' }, canvas, tag)); stop = live.room(canvas, () => shown, () => kits.find(k => k.id === kit).kit(shown)); return;
    }
    const lane = title => { const canvas = el('canvas', { className: 'dojo tall', role: 'img', 'aria-label': title }), value = el('b', { className: 'num', textContent: '0' }), name = el('span', { textContent: title }); return { canvas, value, name, box: el('div', { className: 'stage lane' }, canvas, el('p', { className: 'counter' }, name, value)) }; };
    const a = lane(txt('atlasLab.showHard.scene.a')), b = lane(txt('atlasLab.showHard.scene.b', { n })), now = axis; counters = b;
    arena.className = 'arena race'; arena.replaceChildren(el('p', { className: 'race-head' }, icon(now.ico), el('b', { textContent: now.ad }), el('span', { textContent: now.ne }), el('small', { textContent: txt('atlasLab.showHard.scene.textContent', { a: now.olcu.toLocaleLowerCase(locale()) }) })), a.box, b.box);
    stop = live.race(a.canvas, b.canvas, () => ({ axis: now, n: shown }), ([l, r]) => { const say = v => (v ? `${num(v)}${now.birim}` : '…'), ls = say(l), rs = say(r); if (a.value.textContent !== ls) a.value.textContent = ls; if (b.value.textContent !== rs) b.value.textContent = rs; });
  }
  /* Terazi: sen onu kaç savuruşta, o seni kaç darbede düşürür? */
  function drawScale() {
    const k = kits.find(q => q.id === kit), r = zor.balance(k.kit(n), n), pips = (count, ico, cls) => el('span', { className: `pips-row ${cls}` }, ...Array.from({ length: Math.min(count, 24) }, () => icon(ico)), count > 24 && el('b', { textContent: `+${count - 24}` }));
    swap(scale, el('div', { className: 'headline' }, el('h2', { textContent: txt('atlasLab.showHard.drawScale.textContent') }), icon('terazi', 'ico emblem')),
      el('div', { className: 'segs', role: 'group', 'aria-label': txt('atlasLab.showHard.drawScale.arialabel') }, ...kits.map(q => pickable(el('button', { type: 'button', className: 'seg', textContent: q.ad, onclick() { kit = q.id; drawScale(); } }), q.id === kit, `takim-${q.id}`))),
      el('div', { className: 'pan' }, el('p', {}, el('b', { className: 'num', textContent: r.vurus }), txt('atlasLab.showHard.drawScale', { a: r.rakip })), pips(r.vurus, 'kilic', 'sword')), el('div', { className: 'pan' }, el('p', {}, el('b', { className: 'num', textContent: r.darbe }), txt('atlasLab.showHard.drawScale.2')), pips(r.darbe, 'can', 'heart')));
  }
}

/* ==================== HESAPLAR ==================== */
/* mac: machines.js • save: kaydın kopyası */
export function showMachines(root, { mac, fn, save, face, first = '' }) {
  let machine = mac.machineOf(first) || mac.MACHINES[0], v = machine.bas(save), frame = 0;
  const groups = el('div', { className: 'room-top' }), shelf = el('div', { className: 'shelf', role: 'group', 'aria-label': txt('atlasLab.showMachines.shelf.arialabel') }), answer = el('div', { className: 'answer' }), read = el('section', { className: 'card readout' }), show = el('section', { className: 'card shown' }), dials = el('section', { className: 'card dials', 'aria-label': txt('atlasLab.showMachines.dials.arialabel') });
  root.append(groups, shelf, el('div', { className: 'calc' }, answer, read, dials, show));
  const open = m => { machine = m; v = m.bas(save); draw(); };
  draw();
  return () => cancelAnimationFrame(frame);

  function draw() {
    swap(groups, el('div', { className: 'segs', role: 'group', 'aria-label': txt('atlasLab.showMachines.draw.arialabel') }, ...Object.entries(mac.GROUPS).map(([g, ad]) => pickable(el('button', { type: 'button', className: 'seg', textContent: ad, onclick: () => open(mac.MACHINES.find(m => m.grup === g)) }), g === machine.grup, `grup-${g}`))));
    swap(shelf, ...mac.MACHINES.filter(m => m.grup === machine.grup).map(m => pickable(el('button', { type: 'button', className: 'plate machine', onclick: () => open(m) }, icon(m.ico), el('b', { textContent: m.ad })), m === machine, `makine-${m.id}`)));
    const on = shelf.querySelector('.on'); shelf.scrollLeft = on.offsetLeft - (shelf.clientWidth - on.offsetWidth) / 2; drawDials(); drawRead();
  }
  /* Çubuk sürüklenirken yerinden sökülmez; yalnızca bağlı anahtarlar eşitlenir. */
  function drawDials() {
    const flips = machine.ayar.filter(a => a.tip === 'anahtar'), nodes = flips.map(a => [a, dial(a, v[a.k], set(a))]);
    const sync = () => nodes.forEach(([a, b]) => pickable(b, !!v[a.k], `ayar-${a.k}`));
    function set(a) { return x => { mac.turn(machine, v, a.k, x); if (a.tip === 'cubuk') sync(); else drawDials(); cancelAnimationFrame(frame); frame = requestAnimationFrame(() => drawRead()); }; }
    swap(dials, el('h3', { textContent: txt('atlasLab.showMachines.drawDials.textContent') }), ...machine.ayar.filter(a => a.tip !== 'anahtar').map(a => dial(a, v[a.k], set(a))), flips.length ? el('div', { className: 'wrap flips' }, ...nodes.map(q => q[1])) : null);
  }
  /* held: eğri parmağın altındayken yerinde kalır, çevresi yenilenir. */
  function drawRead(held = null) {
    const r = machine.hesap(v), x = mac.outcome(r), m = r.motor, ok = m.yazi ? m.olculen === m.beklenen : Math.abs(m.olculen - m.beklenen) <= m.pay, road = machine.ayar.find(a => a.k === 'bolum');
    const said = q => (m.yuzde || !m.birim && r.yuzde ? percent(num(q * 100, 1)) : `${num(q)}${m.birim ? ` ${m.birim}` : ''}`);
    const pick = road && r.cizim.simdi !== undefined ? i => { v.bolum = Math.min(road.max, road.min + i); drawDials(); drawRead(show.querySelector('.fig')); } : null;
    answer.replaceChildren(el('p', { textContent: machine.ne }), el('strong', { className: 'num' }, r.cevap ? r.cevap[0] : amount(r, x), (r.cevap ? r.cevap[1] : r.birim) && el('small', { textContent: r.cevap ? r.cevap[1] : r.birim })));
    read.replaceChildren(chain(r, x, mac.idle), line(r.yani, 'mean'));
    const after = [el('p', { className: `seal${ok ? '' : ' bad'}` }, icon(ok ? 'tamam' : 'uyari'), el('span', {}, el('b', { textContent: ok ? txt('atlasLab.after.0.textContent') : txt('atlasLab.after.0.textContent.2') }), el('small', { textContent: m.yazi ? m.ad : `${m.ad}: ${said(m.olculen)}${m.not ? ` • ${m.not}` : ''}` }))),
      el('div', { className: 'chips' }, el('small', { textContent: txt('atlasLab.after.1.textContent') }), ...machine.islev.map(id => fnChip(id, fn)))];
    if (!held) { swap(show, drawing(r.cizim, { face, onPick: pick }), ...after); return; }
    for (const n of [...show.children]) if (n !== held) n.remove();
    held.after(...after);
  }
}
