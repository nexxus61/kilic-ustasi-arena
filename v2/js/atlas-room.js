/* ============================================================================
 * atlas-room.js — Motor Odası: v2'nin içini gösteren admin modu. Ayarlar'dan açılır, istenince iner, kapanınca iz bırakmaz.
 * Bağları, düğmeleri, zorluğu ve hesapları atlas/ verir; ekranları shell/atlas-*.js çizer; sahneler savaşın gerçek motorudur.
 * Kaydın kopyasıyla çalışır: burada denenen hiçbir şey oyuncunun ilerlemesine yazılmaz.
 * ==========================================================================*/
import * as sys from './atlas/systems.js';
import * as mac from './atlas/machines.js';
import * as btn from './atlas/buttons.js';
import * as zor from './atlas/difficulty.js';
import * as book from './atlas/functions.js';
import { CALLS } from './atlas/calls.js';
import { ACT, OPEN, growthAt, isBoss, pressureAt, roomPlan } from './core/road.js';
import { kitOf } from './core/forge.js';
import { calm, portrait } from './practice.js';
import { fighterOf, gearOf } from './core/gear.js';
import { HEROES } from './core/story.js';
import { showStory } from './atlas-story.js';
import { roomOf, runBoard, runBout, runRace, yard } from './atlas-scenes.js';
import { el, keyed, line, pickable, tool } from './shell/ui.js';
import { icon } from './shell/icons.js';
import { showRoomFrame } from './shell/atlas-screen.js';
import { fnChip, showButtons, showFunctions, showLinks } from './shell/atlas-views.js';
import { showHard, showMachines } from './shell/atlas-lab.js';

const TABS = [
  { id: 'bag', ad: 'Bağlar', ico: 'bag', ne: 'Ne neyi etkiler?' },
  { id: 'dugme', ad: 'Düğmeler', ico: 'dugme', ne: 'Basınca ne çalışır?' },
  { id: 'zorluk', ad: 'Zorluk', ico: 'dag', ne: 'Neye bağlı?' },
  { id: 'hesap', ad: 'Hesaplar', ico: 'carpan', ne: 'Sayılar nasıl çıkar?' },
  { id: 'islev', ad: 'İşlevler', ico: 'islev', ne: 'Bütün parçalar' },
  { id: 'hikaye', ad: 'Hikâye', ico: 'kitap', ne: 'Hikâye Önizleme' }
];
/* İki yönlü ağ: kimi çağırır, kim çağırır. */
const calls = Object.fromEntries(Object.values(CALLS).flatMap(f => Object.entries(f)).map(([id, to]) => [id, to ? to.split(' ') : []]));
const callers = {}; for (const [id, to] of Object.entries(calls)) for (const t of to) (callers[t] ||= []).push(id);

/* getSave(): canlı kayıt • visit(yenile, durdur, derin, yukarı): ekranı lobby.js'e tanıtır • onBack: Ayarlar • onHome: ana menü */
export function openRoom({ getSave, quality, audio, feel, director, visit, onBack, onHome }) {
  const save = JSON.parse(JSON.stringify(getSave())), still = calm(), faces = {};
  let now = '', stop = null, trail = [];
  const face = role => { const src = (faces[role] ||= portrait(role, 40)), c = src.cloneNode(); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); return c; };
  const fn = { name: book.nameOf, says: book.saysOf, where: id => book.BOOK[book.fileOf(id)].ad, card: id => { trail = []; openCard(id); } };
  const hero = () => save.hikaye.seciliKarakter || '', frame = showRoomFrame({ tabs: TABS, onTab: id => open(id), onBack, onHome });

  function open(id, what) {
    stop?.(); stop = null; frame.shut(); now = id; frame.tab(id, TABS.find(t => t.id === id).ne);
    if (id === 'dugme' || id === 'zorluk') frame.view.append(tester(() => open(id)));
    stop = SHOW[now](frame.view, what);
  }
  /* Yemin'i bozmadan öteki kahramanın kiti de burada denenir. Kaydın kopyasını değiştirir, gerçek kayda dokunmaz. */
  function tester(again) {
    const now = save.hikaye.seciliKarakter;
    return el('div', { className: 'segs', role: 'group', 'aria-label': 'Denenen kahraman' }, ...[[null, 'Ortak kit'], ...Object.entries(HEROES).map(([id, h]) => [id, h.ad])].map(([id, ad]) => pickable(el('button', { type: 'button', className: 'seg', textContent: ad, onclick() { save.hikaye.seciliKarakter = id; again(); } }), id === now, `test-${id || 'ortak'}`)));
  }
  const live = {
    steps: (canvas, more) => runBout(canvas, quality, { make: () => roomOf(24, gearOf(save)), ...more }),
    board: canvas => runBoard(canvas, quality),
    sound(name) { audio.unlock(); audio.play(name); },
    yard: (canvas, hand, speed, onStep) => runBout(canvas, quality, { make: () => yard(gearOf(save)), hand, speed, view: 270, inset: { top: 0, left: 0, right: 0, bottom: 130 }, onStep(w) { if (w.hero.act !== 'ulti') w.hero.ult = 1; onStep(); } }),
    room: (canvas, n, kit) => runBout(canvas, quality, { make: () => roomOf(n(), kit()), key: () => `${n()}${JSON.stringify(kit())}`, view: 560, speed: () => (still ? 0 : 1) }).stop,
    race: (a, b, pick, onCount) => runRace(a, b, quality, pick, onCount)
  };
  const SHOW = {
    bag: (root, first) => showLinks(root, { sys, fn, go: open, calm: still, live, quiet: () => !feel.on('ses'), first, machine: mac.machineOf }),
    dugme: (root, first) => showButtons(root, { btn, fn, save, calm: still, live, first }),
    zorluk: root => showHard(root, {
      zor, live, face, go: open, calm: still, start: Math.min(OPEN, save.enBolum + 1), road: { open: OPEN, act: ACT, great: 50, pressure: pressureAt, growth: growthAt, boss: isBoss, room: n => roomPlan(n).waves.flat() },
      kits: [{ id: 'bos', ad: 'Yükseltmesiz', kit: () => kitOf(undefined, fighterOf(save)) }, { id: 'sen', ad: 'Senin takımın', kit: () => gearOf(save) }, { id: 'yeten', ad: 'Altının yettiği', kit: n => zor.affordKit(n, hero()) }, { id: 'tam', ad: 'Sınırdaki takım', kit: n => zor.bestKit(n, hero()) }]
    }),
    hesap: (root, first) => showMachines(root, { mac, fn, save, face, first }),
    islev: root => showFunctions(root, { book, fn, count: Object.keys(calls).length }),
    hikaye: root => showStory(root, { save, quality, director })
  };

  visit(null, () => stop?.(), true, () => { if (!frame.shut()) onBack(); });
  open('bag');

  /* ==================== İŞLEV KARTI ==================== */
  /* Ortada işlev, üstünde onu çağıranlar, altında çağırdıkları. Dokunulan işlev ortaya gelir; geri düğmesi izi sürer. */
  function openCard(id) {
    const file = book.fileOf(id), walk = to => { trail.push(id); openCard(to); }, link = { ...fn, card: walk }, around = (title, list, cls) => el('div', { className: `ring-${cls}` }, el('small', { textContent: list.length ? title : cls === 'in' ? 'Tarayıcı veya oyunun açılışı çağırır' : 'Başka işlev çağırmaz: işini kendi bitirir' }), list.length ? el('div', { className: 'chips' }, ...list.map(x => fnChip(x, link))) : null);
    const jump = (ico, ad, run, k) => keyed(el('button', { type: 'button', className: 'fn jump', onclick: run }, icon(ico), el('b', { textContent: ad })), k);
    const nodes = sys.NODES.filter(n => n.islev.includes(id)), machines = mac.MACHINES.filter(m => m.islev.includes(id)), buttons = btn.usedBy(id).slice(0, 6);
    frame.card(book.nameOf(id),
      el('div', { className: 'card-top' }, trail.length ? tool('geri', 'Önceki işlev', () => openCard(trail.pop())) : null, el('p', { className: 'home-file' }, icon(book.BOOK[file].ico), `${book.LAYERS[book.layerOf(file)].ad} • ${book.BOOK[file].ad}`), tool('kapat', 'Kapat', () => frame.shut())),
      around('Çağıran', callers[id] || [], 'in'),
      el('div', { className: 'plate fn-center' }, el('h2', { textContent: book.nameOf(id) }), line(book.saysOf(id), ''), el('code', { textContent: `js/${file}` })),
      around('Çağırdığı', calls[id], 'out'),
      nodes.length + machines.length + buttons.length ? el('div', { className: 'chips seen-in' }, el('small', { textContent: 'Oyunda yeri' }), ...nodes.map(n => jump(n.ico, n.ad, () => open('bag', n.id), `yer-${n.id}`)), ...machines.map(m => jump(m.ico, m.ad, () => open('hesap', m.id), `hes-${m.id}`)), ...buttons.map(b => jump('dugme', b.dugme.ad, () => open('dugme', b), `dug-${b.dugme.id}`))) : null);
  }
}
