/* ============================================================================
 * side-screens.js — Antrenman, Nasıl Oynanır ve Ayarlar.
 * ==========================================================================*/
import { button, card, el, keyed, line, page, pickable, switcher, vista } from './ui.js';
import { icon } from './icons.js';
import { removeSection } from './screens.js';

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
  const { canvas, box } = vista('Talim avlusu');
  page('training', 'Antrenman', onBack, box, line('Yalnızca elini dener: Demirci ve Ustalık burada işlemez, altın verilmez.'),
    el('div', { className: 'trials', role: 'group', 'aria-label': 'Antrenman' }, ...trialPicks.map(p => p[1])),
    el('div', { className: 'segs', role: 'group', 'aria-label': 'Zorluk' }, ...levelPicks.map(p => p[1])),
    el('div', { className: 'go' }, keyed(button('Antrenmana Gir', () => onPlay(picked), 'btn primary', 'hedef'), 'gir')));
  show();
  return { canvas, show };
}

/* ==================== NASIL OYNANIR ==================== */
export const moveList = moves => el('ul', { className: 'moves' }, ...moves.map(m => el('li', {}, m.ico ? icon(m.ico, `ico move ${m.k || ''}`) : el('kbd', { textContent: m.key }), el('p', {}, el('b', { textContent: m.ad }), m.key && m.ico ? el('kbd', { textContent: m.key }) : null, el('span', { textContent: m.ne })))));
/* moves: [{ ico, k, ad, key, ne }] • rules: [{ ico, ad, ne }] • foes: [{ role, ad, ne, face, known }] */
export function showGuide({ moves, rules, foes, traits, watched, onWatch, onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': 'Rakibin veya tuzağın yaptığı ve doğru cevabı' }), text = el('p'), picks = foes.map(f => {
    const b = pickable(el('button', { type: 'button', className: 'plate foe-pick', onclick: () => choose(f.role) }, f.known ? f.face : icon('kilit'), el('small', { textContent: f.known ? f.ad : 'Bilinmiyor' })), false, `rakip-${f.role}`); b.disabled = !f.known; return b;
  });
  function choose(role) { onWatch(role); foes.forEach((f, i) => { const on = f.role === role; picks[i].classList.toggle('on', on); picks[i].setAttribute('aria-pressed', on); if (on) text.replaceChildren(el('b', { textContent: `${f.ad}. ` }), f.ne); }); }
  const seen = foes.some(f => f.known);
  const { canvas: view, box } = vista('Kürsüdeki açık kitap');
  page('guide', 'Nasıl Oynanır', onBack, box,
    card('Hamleler', moveList(moves)),
    card('Rakipler ve tuzaklar', seen ? el('div', { className: 'stage' }, canvas) : null, seen ? text : line('Karşılaştığın her rakip ve tuzak burada görünür: ne yaptığı ve nasıl alt edildiği.'), el('div', { className: 'foe-picks', role: 'group', 'aria-label': 'Rakipler ve tuzaklar' }, ...picks)),
    traits.length ? card('Nitelikli rakipler', line('Başının solundaki mühür huyunu söyler.'), el('ul', { className: 'moves' }, ...traits.map(t => el('li', {}, t.face, el('p', {}, el('b', { textContent: t.ad }), el('span', { textContent: t.ne })))))) : null,
    card('Bilmen iyi olur', moveList(rules)));
  if (seen) choose(watched);
  return { view, canvas: seen ? canvas : null };
}

/* ==================== TEST MODU ==================== */
/* t: { on, set: { bolum, kahraman, tam, son }, heroes: [[id, ad]], ends: [[id, ad]], start(set), stop } */
function testCard(t) {
  const set = { ...t.set }, room = keyed(el('input', { type: 'number', id: 'test-bolum', min: 1, max: 1000, value: set.bolum, inputMode: 'numeric' }), 'test-bolum'); room.onchange = () => { room.value = set.bolum = Math.max(1, Math.min(1000, Math.floor(+room.value) || 1)); };
  const picks = (label, key, list) => { const row = el('div', { className: 'segs trial-row', role: 'group', 'aria-label': label }), show = () => row.replaceChildren(...list.map(([id, ad]) => pickable(button(ad, () => { set[key] = id; show(); }, 'seg'), set[key] === id, `test-${key}-${id || 'yok'}`))); show(); return row; };
  const jump = el('div', { className: 'segs trial-row', role: 'group', 'aria-label': 'Hazır bölümler' }, ...[1, 50, 300, 500, 501, 750, 1000].map(n => keyed(button(String(n), () => { room.value = set.bolum = n; }, 'seg'), `test-git-${n}`)));
  return card('Test Modu', line('Kaydının bir kopyasıyla istediğin bölümden başla. Bol altın ve Kırık verilir, hiçbir şey kaydedilmez; çıkınca gerçek kaydın geri gelir.'), t.on && line('Test Modu şu an açık.', 'ver'),
    el('label', { className: 'named', htmlFor: 'test-bolum' }, el('b', { textContent: 'Bölüm' }), room), jump, picks('Kahraman', 'kahraman', t.heroes), picks('Final', 'son', [['', 'Final yok'], ...t.ends]),
    switcher('Tam güç', 'Demirci, kostüm, rün, tılsım ve ulti o bölümün izin verdiği en yüksekte.', set.tam, on => { set.tam = on; }),
    el('div', { className: 'row' }, keyed(button(t.on ? 'Bu Ayarla Yeniden Başlat' : 'Teste Başla', () => t.start({ ...set }), 'btn primary', 'oyna'), 'test-basla'), t.on && keyed(button('Testten Çık', t.stop, 'btn'), 'test-cik')));
}

/* ==================== AYARLAR ==================== */
const CHOICES = [['low', 'Düşük'], ['med', 'Orta'], ['high', 'Yüksek'], ['auto', 'Otomatik']];
export const LEVEL_NAME = Object.fromEntries(CHOICES);
/* feel: { sound, ambient, shake, buzz (null: cihaz desteklemiyor) } • about: { version, old (v1.3.4'e dönüş bağlantısı var mı), restart: sıfırlama düğmesinin adı }
 * actions: { set(ad, açık), testAudio, choose, full (null: desteklenmiyor), atlas (Motor Odası), restart, remove, readLog } — olmayan işlev çizilmez */
export function showSettings({ feel, about, test: trial, admin, actions, onBack }) {
  const canvas = el('canvas', { className: 'dojo', role: 'img', 'aria-label': 'Grafik kalitesi önizlemesi' }), active = line('', 'note val'), save = line('', 'val'), saveNote = line(''), rows = el('ol', { className: 'log' });
  const picks = CHOICES.map(([id, name]) => pickable(button(name, () => actions.choose(id), 'seg'), false, `kalite-${id}`));
  const sound = switcher('Ses', '', feel.sound, on => { actions.set('ses', on); test.disabled = !on; }), test = keyed(button('Sesi Dene', actions.testAudio, 'btn small', 'ses'), 'ses-dene'); test.disabled = !feel.sound; keyed(sound, 'ses');
  const ambient = keyed(switcher('Ortam Sesleri', 'Sığınağın ocağı ve çağların havası, kısık sesle.', feel.ambient, on => actions.set('ortam', on)), 'ortam');
  const trouble = actions.readLog && el('details', {}, el('summary', { textContent: 'Sorun giderme' }), saveNote, rows, actions.remove && removeSection(actions.remove));
  if (trouble) trouble.ontoggle = async () => {
    if (!trouble.open) return;
    const list = await actions.readLog();
    rows.replaceChildren(...list.map(r => el('li', { textContent: `${new Date(r.an).toLocaleTimeString('tr-TR')} • ${r.tur} • ${r.metin}` })));
  };
  const { canvas: view, box } = vista('Közü kalmış ocak');
  page('settings', 'Ayarlar', onBack, box,
    actions.atlas && el('section', { className: 'card engine' }, icon('motor', 'ico emblem'), el('div', {}, el('h2', { textContent: 'Motor Odası' }), line('Oynamak yerine oyunun içini gör: neyin neye bağlı olduğunu, bütün hesapları, düğmeleri ve zorluğu.')), keyed(button('Motor Odasına Geç', actions.atlas, 'btn primary', 'motor'), 'motor')),
    admin && card('Admin Modu', keyed(switcher('ADMIN düğmesi', 'Ekranın sol kenarında durur. Kaydı yedekler, istediğin bölüme götürür, her yükseltmeyi, sahneyi ve sesi denetir.', admin.on, admin.flip), 'admin')),
    trial && testCard(trial),
    card('Ses ve his', sound, ambient, keyed(switcher('Ekran sarsıntısı', 'Sert darbelerde ekran sarsılır.', feel.shake, on => actions.set('sarsinti', on)), 'sarsinti'),
      feel.buzz === null ? null : keyed(switcher('Titreşim', 'Darbe yediğinde telefon titrer.', feel.buzz, on => actions.set('titresim', on)), 'titresim'), el('div', { className: 'line' }, test, actions.full && keyed(button('Tam Ekran', actions.full, 'btn small', 'tam'), 'tam'))),
    card('Grafik', el('div', { className: 'stage' }, canvas), el('div', { className: 'segs', role: 'group', 'aria-label': 'Grafik kalitesi' }, ...picks), active,
      line('Otomatik, cihazına uygun seviyeyi seçer ve savaş yavaşlarsa kendisi düşürür. Elle seçtiğin seviye değişmez.')),
    card('Kayıt', line('İlerlemen bu cihazda kendiliğinden saklanır, hiçbir yere gönderilmez.', ''), save, el('div', { className: 'line' }, keyed(button(about.restart, actions.restart, 'btn small danger', 'yenile'), 'sifirla'))),
    el('section', { className: 'card about' }, el('h2', { textContent: 'Kılıç Ustası: Arena' }), line(`Sürüm ${about.version}`, 'val'), line('Geliştirici: Hüseyin Kadıoğlu'), line('Yazı karakteri: Grenze (SIL Open Font License)'),
      about.old && el('div', { className: 'line' }, el('a', { href: '../', className: 'btn small', textContent: 'v1.3.4\'e Dön' })), trouble));
  return {
    canvas, view,
    quality(choice, level, guarded, fps) { picks.forEach((b, i) => pickable(b, CHOICES[i][0] === choice, b.dataset.k)); active.textContent = `Şu an: ${LEVEL_NAME[level]}${guarded ? ' (savaş akıcı kalsın diye düşürüldü)' : ''}${fps ? ` • saniyede ${fps} kare` : ''}`; },
    /* s: { stamp, note, detail } */
    save({ stamp, note, detail }) { save.textContent = note || (stamp ? `Son kayıt: ${new Date(stamp).toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' })}` : 'Henüz kayıt yok.'); saveNote.textContent = detail || ''; }
  };
}
