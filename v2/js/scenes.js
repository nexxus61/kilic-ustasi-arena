/* ============================================================================
 * scenes.js — Hikâyenin anlarını ('secim', 'oda', 'esik', 'temiz', 'lobi') oyuna bağlar ve görülen sahneyi kayda işler. Büyük sahneleri director.js oynatır,
 * çağ kapılarını ve anıları sözlü ekran (scene-screen.js). Hangi sahnenin sırası geldiğini core/story.js söyler.
 * İlerleme sahneden önce yazılmıştır: yarıda kapanan sahne kaybolmaz, yeniden sorulur.
 * ==========================================================================*/
import { BETRAYAL, EMBLEMS, ENDINGS, MEMORIES, NAME, SCENES, THRONE, chooseEnding, chooseHero, cleanName, dueMemory, dueScene, endingDue, epochOf, nameClash, namesOf, oathState, openMemory, phaseOf, seeScene } from './core/story.js';
import { ANILAR, CAGLAR, CHOICE, LOBI, PROLOGUE, clashText, heroCards, isStaged, replaysOf, sealCards, wakeText } from './lines.js';
import { ask } from './shell/ui.js';
import { showOpening, showTale } from './shell/scene-screen.js';
import { heroFace } from './refuge.js';
import { lang, txt } from './core/i18n.js';

const LATER = () => txt('scenes.LATER'), mine = (s, x) => !x.icin || x.icin === s.hikaye.seciliKarakter;
/* Adlar yerine konur, konuşanın adı yazılır. Kahraman seçilmeden ikisinin de adı yoktur. */
function beats(s, rows) {
  const n = namesOf(s), sen = n.sen || txt('scenes.beats.sen'), sevgili = n.sevgili || txt('scenes.beats.sevgili');
  return rows.map(([kim, t]) => ({ kim, ad: { sen, sevgili }[kim] || '', text: t.replace(/\{(sen|sevgili)\}/g, (_, w) => ({ sen, sevgili })[w]) }));
}
const told = list => list.map(t => ['anlatici', t]);
/* Çağ kapısının ve anının sözleri */
export const linesOf = id => told(CAGLAR.find(c => `cag${c.cag}` === id)?.satir || []);
export const memoryOf = (s, id) => told(ANILAR.find(x => x.ani === id && mine(s, x))?.satir || []);

/* İhanet izlenmeden Sevgili'nin adı hiçbir yerde görünmez. 750'de yüzü, ancak karşısına çıkınca açılır. */
export const unveiled = (s, n) => !!s.hikaye.seciliKarakter && s.hikaye.sahne.ihanet500 && !s.hikaye.kopru && (n === THRONE || s.hikaye.sahne.yuzlesme750);
export const bossName = (s, chief) => (chief?.sevgili && unveiled(s, chief.no) ? `${chief.no === THRONE ? txt('scenes.bossName') : ''}${namesOf(s).sevgili}` : chief?.ad || '');

/* director: director.js • quality: seçim ekranının canlı görselleri • visit: menü sayfası açar (lobby.js) • onLanguage(dil): oyuncu açılışta dil seçti (main.js) */
export function createScenes({ getSave, persist, audio, director, visit, quality, onLanguage = () => {}, log = () => {} }) {
  let tale = null, put = null; // tale: açık sözlü ekran • put: finali bu oturumda erteleyen kayıt; menü ona bir daha kendiliğinden sormaz
  const active = () => !!tale || director.active();
  function play(id, title, rows, then) {
    if (!rows.length) { then(false); return; }
    log(txt('scenes.createScenes.play', { id })); tale = showTale({ tone: getSave().hikaye.kitap === 2 ? 'soguk' : 'sicak', title, seal: EMBLEMS[oathState(getSave())], beats: beats(getSave(), rows), onStep: () => audio.play('dokun'), onEnd(skipped) { tale = null; then(skipped); } });
  }
  const seen = id => { if (seeScene(getSave(), id)) persist(true); };
  /* Bir sahneyi oynatır, bitince görüldü yazar. Final seçim ister; ertelenirse borç kalır. */
  function run(id, then) {
    if (id === 'final1000') { finale(then); return; }
    if (!isStaged(id)) { play(id, epochOf(SCENES[id].bolum + 1).ad, linesOf(id), () => { seen(id); then(); }); return; }
    log(txt('scenes.createScenes.run', { id })); director.play(getSave(), [id], { hold: SCENES[id].an === 'oda' || id === 'faz1000', then() { seen(id); then(); } });
  }
  function remember(id, then) { play(id, MEMORIES[id].dongu ? txt('scenes.createScenes.remember', { a: MEMORIES[id].dongu }) : txt('scenes.createScenes.remember.2'), memoryOf(getSave(), id), () => { if (openMemory(getSave(), id)) persist(true); then(); }); }
  /* Taht'ın kararı. Kayda kapanıştan önce yazılır: sayfa kapansa da seçilen yol seçilmiştir, seçilmemişse yeniden sorulur. */
  function finale(then) {
    const { warning, cards } = sealCards(); log(txt('scenes.createScenes.finale'));
    const show = director.play(getSave(), ['final1000'], { choice: { warning, cards, later: LATER(), onPick: seal, onLater() { put = getSave(); then(); } } });
    async function seal(id) {
      if (!await ask(`${cards.find(c => c.id === id).ad}?`, warning, txt('scenes.createScenes.finale.seal')) || !chooseEnding(getSave(), id)) return;
      persist(true); log(txt('scenes.createScenes.finale.seal.2', { id })); show.close(); director.play(getSave(), [`son-${id}`], { then });
    }
  }

  /* ==================== ANLAR ==================== */
  /* 'secim': ilk savaştan önce. Seçilmişse savaş hemen başlar. */
  function gate(then) {
    const s = getSave(); if (!dueScene(s, 'secim')) { then(); return; }
    if (s.hikaye.seciliKarakter) { seen('acilis'); then(); return; }
    choose(then);
  }
  /* Açılış: seçim ve ad tek düğmeyle, bir kez mühürlenir; kilidi ekranın kendisi söyler. */
  function choose(then) {
    visit(() => { if (getSave().hikaye.seciliKarakter) then(); }, null, false); // başka sekmede yemin edildiyse burada yeniden sorulmaz
    const show = from => showOpening({
      from, language: { now: lang(), pick(id, kept) { onLanguage(id); show(kept); } },
      prologue: PROLOGUE, ...CHOICE, heroes: heroCards().map(h => ({ ...h, face: heroFace(h.id, h.emblem, quality) })), most: NAME.max, onPick: () => audio.play('dokun'),
      check: (id, typed) => (nameClash(id, typed) ? clashText(id) : typed.trim() && !cleanName(typed) ? txt('scenes.createScenes.choose.check', { a: NAME.min }) : ''),
      onStart(id, typed) { if (!chooseHero(getSave(), id, typed)) return; seen('acilis'); log(txt('scenes.createScenes.choose.onStart', { id })); audio.play('ulti_hazir'); then(); }
    });
    show();
  }
  /* Kayıp Döngüler'den yeniden izleme: "Atla" vardır, seçim sormaz, kayda hiçbir şey yazmaz. */
  function replay(id) { const x = replaysOf(getSave()).find(r => r.id === id); if (x && !active()) director.play(getSave(), x.roll, { isReplay: true }); }
  /* 'oda', 'esik' ve 'temiz': oynanan bölümün anısı ve sahnesi. Yoksa null, savaş beklemeden sürer. */
  function interlude(an, n) {
    const s = getSave(), id = dueScene(s, an, n), memory = an === 'temiz' && MEMORIES[dueMemory(s)]?.bolum === n ? dueMemory(s) : '';
    if (!id && !memory) return null;
    return then => { const rest = () => (id ? run(id, then) : then()); if (memory) remember(memory, rest); else rest(); };
  }
  /* İhanet odasında ve Taht'ta ilk zaferin sesi, altını ve kutlaması yoktur; hepsi sahneden sonra gelir. */
  const hushed = n => n === BETRAYAL && getSave().hikaye.kopru || n === THRONE && endingDue(getSave());
  /* 'lobi': menü açılınca. Yarıda kalan veya eski kaydın borçlu olduğu sahneler sırayla oynar; geçilmiş çağların kartları topluca değil, yalnızca sonuncusu görünür. */
  function menu(then) {
    const s = getSave(); if (active() || !s.hikaye.seciliKarakter) return;
    const ages = Object.keys(SCENES).filter(id => id.startsWith('cag') && SCENES[id].bolum <= s.enBolum); let dropped = false;
    for (const id of ages.slice(0, -1)) if (!s.hikaye.sahne[id]) dropped = seeScene(s, id) || dropped;
    if (dropped) persist();
    const id = [dueScene(s, 'temiz'), dueScene(s, 'lobi')].find(x => x && !(x === 'final1000' && put === s)), memory = dueMemory(s); // ertelenen final kendi kapısından sorulur
    if (id) run(id, () => { then(id); menu(then); }); else if (memory) remember(memory, then); // birikmiş anılar üst üste değil, menüye her dönüşte bir tane açılır
  }
  return {
    gate, choose, replay, interlude, hushed, menu, finale, active,
    /* Girilen odanın müziği; 0: savaş yok */
    tune: n => director.tune(n, !getSave().hikaye.sahne.ihanet500),
    skip(force) { if (tale) tale.skip(); else director.skip(force); }, stop() { tale?.close(); tale = null; director.stop(); director.tune(0); },
    /* Yenilgi kartının sözü: seni kimin geri çektiği kitapla ve evreyle değişir. */
    fallen() { const s = getSave(); if (s.hikaye.kitap === 2) return wakeText(s); const x = s.hikaye.seciliKarakter && LOBI.find(r => r.evre === phaseOf(s) && r.an === 'yenilgi' && mine(s, r)); if (!x) return ''; const [b] = beats(s, x.satir); return b.ad ? `${b.ad}: ${b.text}` : b.text; }
  };
}
