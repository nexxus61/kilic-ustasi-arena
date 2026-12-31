/* ============================================================================
 * side-screens.js — Antrenman, Nasıl Oynanır ve Ayarlar.
 * ==========================================================================*/
import { button, card, el, keyed, line, page, pickable, switcher, vista, tongues } from './ui.js';
import { icon } from './icons.js';
import { removeSection } from './screens.js';
import { live, locale, txt } from '../core/i18n.js';

/* ==================== ANTRENMAN ==================== */
/* trials: [{ id, ad, faces }] • levels: [[id, ad]] • picked: { trial, level } • record(id, level): en iyi sonuç metni */
export function showTraining({ trials, levels, picked, record, onPick, onPlay, onBack }) {
  const best = Object.fromEntries(trials.map(t => [t.id, el('small', { className: 'val' })]));
  const trialPicks = trials.map(t => [t.id, keyed(el('button', { type: 'button', className: 'plate trial', onclick: () => choose({ trial: t.id }) }, el('span', { className: 'faces' }, ...t.faces), el('b', { textContent: t.ad }), best[t.id]), `deneme-${t.id}`)]);
  const levelPicks = levels.map(([id, name]) => [id, keyed(button(name, () => choose({ level: id }), 'seg'), `zorluk-${id}`)]);
  function choose(next) { Object.assign(picked, next); onPick(picked); show(); }
  function show() {
    for (const [list, on] of [[trialPicks, picked.trial], [levelPicks, picked.level]]) for (const [id, b] of list) { b.classList.toggle('on', id === on); b.setAttribute('aria-pressed', id === on); }
    for (const t of trials) best[t.id].textContent = record(t.id, picked.level);
  }
  const { canvas, box } = vista(txt('sideScreens.showTraining'));
  page('training', txt('sideScreens.showTraining.2'), onBack, box, line(txt('sideScreens.showTraining.3')),
    el('div', { className: 'trials', role: 'group', 'aria-label': txt('sideScreens.showTraining.arialabel') }, ...trialPicks.map(p => p[1])),
    el('div', { className: 'segs', role: 'group', 'aria-label': txt('sideScreens.showTraining.arialabel.2') }, ...levelPicks.map(p => p[1])),
    el('div', { className: 'go' }, keyed(button(txt('sideScreens.showTraining.4'), () => onPlay(picked), 'btn primary', 'hedef'), 'gir')));
  show();
  return { canvas, show };
}

/* ==================== NASIL OYNANIR ==================== */
export const moveList = moves => el('ul', { className: 'moves' }, ...moves.map(m => el('li', {}, m.ico ? icon(m.ico, `ico move ${m.k || ''}`) : el('kbd', { textContent: m.key }), el('p', {}, el('b', { textContent: m.ad }), m.key && m.ico ? el('kbd', { textContent: m.key }) : null, el('span', { textContent: m.ne })))));
/* moves: [{ ico, k, ad, key, ne }] • rules: [{ ico, ad, ne }] • foes: [{ role, ad, ne, face, known }] */
export function showGuide({ moves, rules, foes, traits, watched, onWatch, onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('sideScreens.showGuide.canvas.arialabel') }), text = el('p'), picks = foes.map(f => {
    const b = pickable(el('button', { type: 'button', className: 'plate foe-pick', onclick: () => choose(f.role) }, f.known ? f.face : icon('kilit'), el('small', { textContent: f.known ? f.ad : txt('sideScreens.picks.b.textContent') })), false, `rakip-${f.role}`); b.disabled = !f.known; return b;
  });
  function choose(role) { onWatch(role); foes.forEach((f, i) => { const on = f.role === role; picks[i].classList.toggle('on', on); picks[i].setAttribute('aria-pressed', on); if (on) text.replaceChildren(el('b', { textContent: `${f.ad}. ` }), f.ne); }); }
  const seen = foes.some(f => f.known);
  const { canvas: view, box } = vista(txt('sideScreens.showGuide'));
  page('guide', txt('sideScreens.showGuide.2'), onBack, box,
    card(txt('sideScreens.showGuide.3'), moveList(moves)),
    card(txt('sideScreens.showGuide.4'), seen ? el('div', { className: 'stage' }, canvas) : null, seen ? text : line(txt('sideScreens.showGuide.5')), el('div', { className: 'foe-picks', role: 'group', 'aria-label': txt('sideScreens.showGuide.arialabel') }, ...picks)),
    traits.length ? card(txt('sideScreens.showGuide.6'), line(txt('sideScreens.showGuide.7')), el('ul', { className: 'moves' }, ...traits.map(t => el('li', {}, t.face, el('p', {}, el('b', { textContent: t.ad }), el('span', { textContent: t.ne })))))) : null,
    card(txt('sideScreens.showGuide.8'), moveList(rules)));
  if (seen) choose(watched);
  return { view, canvas: seen ? canvas : null };
}

/* ==================== TEST MODU ==================== */
/* t: { on, set: { bolum, kahraman, tam, son }, heroes: [[id, ad]], ends: [[id, ad]], start(set), stop } */
function testCard(t) {
  const set = { ...t.set }, room = keyed(el('input', { type: 'number', id: 'test-bolum', min: 1, max: 1000, value: set.bolum, inputMode: 'numeric' }), 'test-bolum'); room.onchange = () => { room.value = set.bolum = Math.max(1, Math.min(1000, Math.floor(+room.value) || 1)); };
  const picks = (label, key, list) => { const row = el('div', { className: 'segs trial-row', role: 'group', 'aria-label': label }), show = () => row.replaceChildren(...list.map(([id, ad]) => pickable(button(ad, () => { set[key] = id; show(); }, 'seg'), set[key] === id, `test-${key}-${id || 'yok'}`))); show(); return row; };
  const jump = el('div', { className: 'segs trial-row', role: 'group', 'aria-label': txt('sideScreens.testCard.jump.arialabel') }, ...[1, 50, 300, 500, 501, 750, 1000].map(n => keyed(button(String(n), () => { room.value = set.bolum = n; }, 'seg'), `test-git-${n}`)));
  return card(txt('sideScreens.testCard'), line(txt('sideScreens.testCard.2')), t.on && line(txt('sideScreens.testCard.3'), 'ver'),
    el('label', { className: 'named', htmlFor: 'test-bolum' }, el('b', { textContent: txt('sideScreens.testCard.textContent') }), room), jump, picks(txt('sideScreens.testCard.4'), 'kahraman', t.heroes), picks(txt('sideScreens.testCard.5'), 'son', [['', txt('sideScreens.testCard.0.1')], ...t.ends]),
    switcher(txt('sideScreens.testCard.6'), txt('sideScreens.testCard.7'), set.tam, on => { set.tam = on; }),
    el('div', { className: 'row' }, keyed(button(t.on ? txt('sideScreens.testCard.8') : txt('sideScreens.testCard.9'), () => t.start({ ...set }), 'btn primary', 'oyna'), 'test-basla'), t.on && keyed(button(txt('sideScreens.testCard.10'), t.stop, 'btn'), 'test-cik')));
}

/* ==================== AYARLAR ==================== */
const CHOICES = live(() => [['low', txt('sideScreens.0.1')], ['med', txt('sideScreens.1.1')], ['high', txt('sideScreens.2.1')], ['auto', txt('sideScreens.3.1')]]);
export const LEVEL_NAME = live(() => Object.fromEntries(CHOICES));
/* feel: { sound, ambient, shake, buzz (null: cihaz desteklemiyor) } • about: { version, old (v1.3.4'e dönüş bağlantısı var mı), restart: sıfırlama düğmesinin adı }
 * actions: { set(ad, açık), testAudio, choose, full (null: desteklenmiyor), atlas (Motor Odası), restart, remove, readLog } — olmayan işlev çizilmez */
export function showSettings({ feel, about, language, test: trial, admin, actions, onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': txt('sideScreens.showSettings.canvas.arialabel') }), active = line('', 'note val'), save = line('', 'val'), saveNote = line(''), rows = el('ol', { className: 'log' });
  const picks = CHOICES.map(([id, name]) => pickable(button(name, () => actions.choose(id), 'seg'), false, `kalite-${id}`));
  const sound = switcher(txt('sideScreens.showSettings.sound'), '', feel.sound, on => { actions.set('ses', on); test.disabled = !on; }), test = keyed(button(txt('sideScreens.showSettings.test'), actions.testAudio, 'btn small', 'ses'), 'ses-dene'); test.disabled = !feel.sound; keyed(sound, 'ses');
  const ambient = keyed(switcher(txt('sideScreens.showSettings.ambient'), txt('sideScreens.showSettings.ambient.2'), feel.ambient, on => actions.set('ortam', on)), 'ortam');
  const trouble = actions.readLog && el('details', {}, el('summary', { textContent: txt('sideScreens.showSettings.trouble.textContent') }), saveNote, rows, actions.remove && removeSection(actions.remove));
  if (trouble) trouble.ontoggle = async () => {
    if (!trouble.open) return;
    const list = await actions.readLog();
    rows.replaceChildren(...list.map(r => el('li', { textContent: `${new Date(r.an).toLocaleTimeString(locale())} • ${r.tur} • ${r.metin}` })));
  };
  const { canvas: view, box } = vista(txt('sideScreens.showSettings'));
  page('settings', txt('sideScreens.showSettings.2'), onBack, box,
    card(txt('sideScreens.showSettings.dil'), tongues(language.now, language.pick), line(txt('sideScreens.showSettings.dil.2'))),
    actions.atlas && el('section', { className: 'card engine' }, icon('motor', 'ico emblem'), el('div', {}, el('h2', { textContent: txt('sideScreens.showSettings.textContent') }), line(txt('sideScreens.showSettings.3'))), keyed(button(txt('sideScreens.showSettings.4'), actions.atlas, 'btn primary', 'motor'), 'motor')),
    admin && card(txt('sideScreens.showSettings.5'), line(txt('sideScreens.showSettings.7')), keyed(button(txt('sideScreens.showSettings.6'), admin, 'btn primary', 'ayar'), 'admin')),
    trial && testCard(trial),
    card(txt('sideScreens.showSettings.8'), sound, ambient, keyed(switcher(txt('sideScreens.showSettings.9'), txt('sideScreens.showSettings.10'), feel.shake, on => actions.set('sarsinti', on)), 'sarsinti'),
      feel.buzz === null ? null : keyed(switcher(txt('sideScreens.showSettings.11'), txt('sideScreens.showSettings.12'), feel.buzz, on => actions.set('titresim', on)), 'titresim'), el('div', { className: 'line' }, test, actions.full && keyed(button(txt('sideScreens.showSettings.13'), actions.full, 'btn small', 'tam'), 'tam'))),
    card(txt('sideScreens.showSettings.14'), el('div', { className: 'stage' }, canvas), el('div', { className: 'segs', role: 'group', 'aria-label': txt('sideScreens.showSettings.arialabel') }, ...picks), active,
      line(txt('sideScreens.showSettings.15'))),
    card(txt('sideScreens.showSettings.16'), line(txt('sideScreens.showSettings.17'), ''), save, el('div', { className: 'line' }, keyed(button(about.restart, actions.restart, 'btn small danger', 'yenile'), 'sifirla'))),
    el('section', { className: 'card about' }, el('h2', { textContent: txt('sideScreens.showSettings.textContent.2') }), line(txt('sideScreens.showSettings.18', { a: about.version }), 'val'), line(txt('sideScreens.showSettings.19')), line(txt('sideScreens.showSettings.20')),
      about.old && el('div', { className: 'line' }, el('a', { href: '../', className: 'btn small', textContent: txt('sideScreens.showSettings.textContent.3') })), trouble));
  return {
    canvas, view,
    quality(choice, level, guarded, fps) { picks.forEach((b, i) => pickable(b, CHOICES[i][0] === choice, b.dataset.k)); active.textContent = txt('sideScreens.showSettings.quality', { a: LEVEL_NAME[level], b: guarded ? txt('sideScreens.showSettings.quality.2') : '', c: fps ? txt('sideScreens.showSettings.quality.3', { fps }) : '' }); },
    /* s: { stamp, note, detail } */
    save({ stamp, note, detail }) { save.textContent = note || (stamp ? txt('sideScreens.showSettings.save', { a: new Date(stamp).toLocaleString(locale(), { dateStyle: 'long', timeStyle: 'short' }) }) : txt('sideScreens.showSettings.save.2')); saveNote.textContent = detail || ''; }
  };
}
