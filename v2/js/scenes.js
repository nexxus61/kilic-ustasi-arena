/* ============================================================================
 * scenes.js — Sahne Yönetmeni: hikâyenin dört anını ('secim', 'oda', 'temiz', 'lobi') oyuna bağlar, metni data/story'den okur ve
 * görülen sahneyi kayda işler. Hangi sahnenin sırası geldiğini core/story.js söyler. İlerleme sahneden önce yazılmıştır: yarıda kapanan sahne kaybolmaz, yeniden sorulur.
 * ==========================================================================*/
import { BETRAYAL, ENDINGS, HEROES, LAST_SEAL, LOVER_AT, MEMORIES, NAME, SCENES, THRONE, chooseEnding, chooseHero, cleanName, dueMemory, dueScene, epochOf, namesOf, openMemory, phaseOf, seeScene } from './core/story.js';
import { chiefAt } from './core/bosses.js';
import { FIGHTER_KITS } from './core/fighter-kits.js';
import { kitOf } from './core/forge.js';
import { styleOf } from './core/showcase.js';
import { ask, toast } from './shell/ui.js';
import { showHeroes, showTale } from './shell/scene-screen.js';
import { runStyle } from './practice.js';
import { SAHNELER } from '../data/story/sahneler.js';
import { CAGLAR } from '../data/story/caglar.js';
import { ANILAR } from '../data/story/anilar.js';
import { LOBI } from '../data/story/lobi.js';

const ICON = Object.freeze({ alaz: 'korkirigi', sera: 'girdap' }), TITLES = Object.freeze({ ihanet500: 'Büyük Kapı', lobi501: 'Boş Sığınak', yuzlesme750: 'İlk Yüzleşme', final1000: LAST_SEAL });
const mine = (s, x) => !x.icin || x.icin === s.hikaye.seciliKarakter;
/* Adlar yerine konur, konuşanın adı yazılır. Kahraman seçilmeden ikisinin de adı yoktur; Taht'a ihaneti izlemeden varan, karşısındakini tanımaz. */
function beats(s, rows, masked = false) {
  const n = namesOf(s), sen = n.sen || 'Sen', sevgili = masked ? chiefAt(THRONE).ad : n.sevgili || 'Sevgilin';
  return rows.map(([kim, t]) => ({ kim, ad: { sen, sevgili }[kim] || '', text: t.replace(/\{(sen|sevgili)\}/g, (_, w) => ({ sen, sevgili })[w]) }));
}
const told = list => list.map(t => ['anlatici', t]);
/* Bir sahnenin sözleri. an: '' sahnenin kendisi, yoksa yalnızca o anınki */
export const linesOf = (s, id, an = '') => (id.startsWith('cag') ? told(CAGLAR.find(c => `cag${c.cag}` === id)?.satir || []) : SAHNELER.filter(x => x.sahne === id && (x.an || '') === an && mine(s, x)).flatMap(x => x.satir));
export const memoryOf = (s, id) => told(ANILAR.find(x => x.ani === id && mine(s, x))?.satir || []);

/* İhanet izlenmeden Sevgili'nin adı hiçbir yerde görünmez. 750'de yüzü, ancak karşısına çıkınca açılır. */
export const unveiled = (s, n) => !!s.hikaye.seciliKarakter && s.hikaye.sahne.ihanet500 && !s.hikaye.kopru && (n === THRONE || s.hikaye.sahne.yuzlesme750);
export const bossName = (s, chief) => (chief?.sevgili && unveiled(s, chief.no) ? `${chief.no === THRONE ? 'Taçlı ' : ''}${namesOf(s).sevgili}` : chief?.ad || '');

export function createScenes({ getSave, persist, audio, quality, visit, onBack, log = () => {} }) {
  let tale = null;
  const toneOf = id => (id === 'ihanet500' ? 'kirik' : id === 'son-affet' ? 'sicak' : getSave().hikaye.kitap === 2 ? 'soguk' : 'sicak');
  function play(id, title, rows, then, more = {}) {
    if (!rows.length) { then(false); return; }
    log(`sahne: ${id}`); tale = showTale({ tone: toneOf(id), title, beats: beats(getSave(), rows, title === LAST_SEAL && getSave().hikaye.kopru), onStep: () => audio.play('dokun'), ...more, onEnd(skipped) { tale = null; then(skipped); } });
  }
  const seen = id => { if (seeScene(getSave(), id)) persist(true); };
  /* Bir sahneyi oynatır, bitince veya atlanınca görüldü yazar. Final seçim ister; ertelenirse borç kalır. */
  function run(id, then) {
    if (id === 'final1000') { finale(then); return; }
    const chapter = id.startsWith('cag') ? epochOf(SCENES[id].bolum + 1).ad : TITLES[id];
    play(id, chapter, linesOf(getSave(), id), () => { seen(id); then(); });
  }
  function remember(id, then) { play(id, MEMORIES[id].dongu ? `Döngü ${MEMORIES[id].dongu}` : 'Kendi El Yazın', memoryOf(getSave(), id), () => { if (openMemory(getSave(), id)) persist(true); then(); }); }
  function finale(then) {
    const picks = Object.entries(ENDINGS).map(([id, x]) => ({ id, ad: x.ad, run: () => seal(id) }));
    play('final1000', LAST_SEAL, linesOf(getSave(), 'final1000'), then, { picks, later: 'Sonra Karar Ver' });
    async function seal(id) {
      if (!await ask(`${ENDINGS[id].ad}?`, 'Bu seçim kalıcıdır, geri alınamaz.', 'Evet, mühürle') || !chooseEnding(getSave(), id)) return;
      seen('final1000'); log(`final: ${id}`); audio.play('ulti_basla'); tale?.close(); play(`son-${id}`, ENDINGS[id].son, linesOf(getSave(), 'final1000', id), then);
    }
  }

  /* ==================== DÖRT AN ==================== */
  /* 'secim': ilk savaştan önce. Seçilmişse savaş hemen başlar. */
  function gate(then) {
    const s = getSave(); if (!dueScene(s, 'secim')) { then(); return; }
    if (s.hikaye.seciliKarakter) { seen('acilis'); then(); return; }
    choose(then);
  }
  function choose(then) {
    const s = getSave(); let looked = 'alaz'; const lines = beats(s, linesOf(s, 'acilis', s.enBolum >= LOVER_AT[0] ? 'gec' : '')).map(b => b.text);
    const heroes = Object.entries(FIGHTER_KITS).map(([id, k]) => ({ id, ico: ICON[id], ad: k.ad, stil: k.stil, ne: k.ne, pasif: `${k.pasif.ad}: ${k.pasif.ne}` }));
    const screen = showHeroes({ heroes, picked: looked, most: NAME.max, lines, note: s.enBolum ? 'İlerlemen, altının ve bütün yükseltmelerin aynen kalır; yalnızca dövüş stilin değişir.' : '', onPick(id) { looked = id; audio.play('dokun'); }, onStart: start, onBack });
    visit(null, runStyle(screen.canvas, quality, () => ({ id: 'iz', tag: looked, kit: () => ({ ...kitOf(getSave().demirci, FIGHTER_KITS[looked]), style: styleOf(getSave()) }) })));
    async function start(id, typed) {
      const name = cleanName(typed) || HEROES[id].ad;
      if (!await ask(`${HEROES[id].ad} olarak mı?`, `Adın ${name} olacak. ${HEROES[HEROES[id].es].ad} sığınakta seni bekleyecek. Bu seçim kalıcıdır, yalnızca ilerlemeyi sıfırlayınca değişir.`, 'Evet, bu benim', 'primary')) return;
      if (!chooseHero(getSave(), id, typed)) return;
      seen('acilis'); log(`kahraman: ${id}`); audio.play('ulti_hazir'); then();
    }
  }
  /* 'oda' ve 'temiz': oynanan bölümün anısı ve sahnesi. Yoksa null, savaş beklemeden sürer. */
  function interlude(an, n) {
    const s = getSave(), id = dueScene(s, an, n), memory = an === 'temiz' && MEMORIES[dueMemory(s)]?.bolum === n ? dueMemory(s) : '';
    if (!id && !memory) return null;
    return then => { const rest = () => (id ? run(id, then) : then()); if (memory) remember(memory, rest); else rest(); };
  }
  /* İhanet odasında zafer sesi, altın ve kutlama yoktur; hepsi sahneden sonra gelir. */
  const hushed = n => n === BETRAYAL && getSave().hikaye.kopru;
  /* 'lobi': menü açılınca. Yarıda kalan veya eski kaydın borçlu olduğu sahneler sırayla oynar; geçilmiş çağların kartları topluca değil, yalnızca sonuncusu görünür. */
  function menu(then) {
    const s = getSave(); if (tale || !s.hikaye.seciliKarakter) return;
    const ages = Object.keys(SCENES).filter(id => id.startsWith('cag') && SCENES[id].bolum <= s.enBolum); let dropped = false;
    for (const id of ages.slice(0, -1)) if (!s.hikaye.sahne[id]) dropped = seeScene(s, id) || dropped;
    if (dropped) persist();
    const id = [dueScene(s, 'temiz'), dueScene(s, 'lobi')].find(x => x && x !== 'final1000'), memory = dueMemory(s); // final kendi kapısından sorulur
    if (id) run(id, () => { then(); menu(then); }); else if (memory) remember(memory, then); // birikmiş anılar üst üste değil, menüye her dönüşte bir tane açılır
  }
  return {
    gate, interlude, hushed, menu, finale,
    active: () => !!tale, skip: () => tale?.skip(), stop() { tale?.close(); tale = null; },
    /* Yenilgi kartının sözü: seni kimin geri çektiği kitapla ve evreyle değişir. */
    fallen() { const s = getSave(), x = s.hikaye.seciliKarakter && LOBI.find(r => r.evre === phaseOf(s) && r.an === 'yenilgi' && mine(s, r)); if (!x) return ''; const [b] = beats(s, x.satir); return b.ad ? `${b.ad}: ${b.text}` : b.text; },
    fled() { const [b] = beats(getSave(), linesOf(getSave(), 'yuzlesme750', 'kacis')); return `${b.ad}: ${b.text}`; }
  };
}
