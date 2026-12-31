/* ============================================================================
 * atlas-show.js — Admin'in "Görsel & Sahne Testi": bütün kostümler, düşmanlar, bosslar, sekme sahneleri, dövme ve kılıç savurma, tek dokunuşla ve canlı.
 * Oyundaki motorun ve çizimin kendisini koşturur. Kaydın bir kopyasıyla çalışır; hiçbir şeyi açmaz, kayda yazmaz.
 * ==========================================================================*/
import { COSTUMES } from './core/costumes.js';
import { CHARMS } from './core/charms.js';
import { ELEMENTS } from './core/runes.js';
import { ULTIS } from './core/ulti.js';
import { EVOLVED, ROLES } from './core/tuning.js';
import { chiefAt } from './core/bosses.js';
import { loverOf } from './core/lover.js';
import { gearOf } from './core/gear.js';
import { styleOf } from './core/showcase.js';
import { ENDINGS, EPOCHS, HEROES, THRONE, bladeOf, smithOf } from './core/story.js';
import { testSave } from './core/testbed.js';
import { LOBBY_LIST, oathText } from './lines.js';
import { bossName } from './scenes.js';
import { refugeOf, runSanctuary, vowOf } from './refuge.js';
import { renew, runBoon, runDrill, runParade } from './practice.js';
import { acts, block, createStage, keys, picks } from './shell/atlas-admin.js';
import { live, txt } from './atlas/words.js';

const SEALS = live(() => Object.values(ENDINGS).map(e => e.odul.giysi)), BIG = Array.from({ length: 20 }, (_, i) => (i + 1) * 50), WHO = live(() => Object.entries(HEROES).map(([id, h]) => [id, h.ad]));
/* Sekme sahneleri: [yer, adı] */
export const VIEWS = live(() => Object.freeze([['ev', txt('atlasShow.0.1')], ['yol', txt('atlasShow.1.1')], ['demirci', txt('atlasShow.2.1')], ['kostum', txt('atlasShow.3.1')], ['vitrin', txt('atlasShow.4.1')], ['run', txt('atlasShow.5.1')], ['tilsim', txt('atlasShow.6.1')], ['yemin', txt('atlasShow.7.1')], ['ayna', txt('atlasShow.8.1')], ['donguler', txt('atlasShow.9.1')], ['gorev', txt('atlasShow.10.1')], ['antrenman', txt('atlasShow.11.1')], ['rehber', txt('atlasShow.12.1')], ['ayar', txt('atlasShow.13.1')]]));
const DRILL = live(() => [['zincir', txt('atlasShow.0.1.2')], ['don', txt('atlasShow.1.1.2')], ['atil', txt('atlasShow.2.1.2')], ['pasif', txt('atlasShow.3.1.2')]]), FOE = Object.keys(ROLES).filter(r => r !== 'bekci' && r !== 'ayna'), PLAIN = FOE.filter(r => !Object.values(EVOLVED).includes(r)), SWORN = FOE.filter(r => !PLAIN.includes(r));

/* onDraw(): seçim değişti, sayfa yeniden kurulsun */
export function createShow({ getSave, quality, audio, onDraw }) {
  const stage = createStage(txt('atlasShow.createShow.stage')), set = { kim: '', hal: 'sicak', giysi: 'kizil', uyanis: 0, cag: 1, yuz: 1 }; let mode = ['yer', 'ev'], room = null, halt = null, live = false;
  const hero = () => set.kim || getSave().hikaye.seciliKarakter || 'alaz', sealed = () => SEALS.some(([id]) => id === set.giysi);
  /* Denenen hâle gelmiş kopya kayıt: kılıcı, örsün başındaki usta ve yemin o hâlden gelir. */
  let copy = null; const model = () => (copy ||= Object.assign(testSave(getSave(), { bolum: set.hal === 'sicak' ? 460 : 960, kahraman: hero(), tam: true, son: set.hal.startsWith('final_') ? set.hal.slice(6) : '' })));
  const worn = () => ({ tarz: sealed() ? 'kizil' : set.giysi, giysi: sealed() ? set.giysi : '', uyanis: sealed() ? 0 : set.uyanis });
  function look() {
    const s = model(), yer = mode[1];
    return refugeOf(s, set.hal, { yer, ...worn(), cag: set.cag, runler: Object.keys(ELEMENTS), tilsimlar: Object.keys(CHARMS).slice(0, 2), gorevler: [true, true, false], anilar: 12, ...(yer === 'yemin' ? vowOf(s, 'firtina') : { sec: yer === 'run' ? 'kor' : yer === 'tilsim' ? 'muska' : '' }) });
  }
  function kit() {
    const s = model(), g = gearOf(s), { tarz, giysi, uyanis } = worn(), ulti = mode[0] === 'ulti' ? mode[1] : 'firtina';
    return { ...g, look: { ...g.look, costume: tarz }, style: { ...styleOf(s), giysi }, uyanis: { kostum: uyanis ? tarz : '', kademe: uyanis, asim: {}, yemin: 0 }, kitap: s.hikaye.kitap, kilic: bladeOf(s), golge: oathText(s, ulti).golge };
  }
  const chief = n => { const c = chiefAt(n); return c.sevgili ? loverOf(c, hero()) : c; }, tag = () => `${mode.join()}|${JSON.stringify(set)}`;
  const nameOf = n => { const s = testSave(getSave(), { bolum: Math.min(THRONE, n + 1), kahraman: hero() }); return bossName(s, chiefAt(n)); };
  /* Çalışan sahneyi seçime göre değiştirir. Sekme sahneleri arasında tuval kapanmaz, geçişi sahnenin kendisi yapar. */
  function play(next) {
    const same = next[0] === 'yer' && mode[0] === 'yer' && room; mode = next; copy = null; renew(); if (same) { room.renew(); return; }
    close(); live = true; const { canvas } = stage, [tur, id] = mode;
    if (tur === 'yer') { room = runSanctuary(canvas, quality, look, { onHit: () => audio.play('dovme') }); halt = room.stop; }
    else if (tur === 'hamle') halt = runDrill(canvas, quality, () => ({ id: mode[1], tag: tag(), kit, cag: set.cag }));
    else if (tur === 'ulti') halt = runBoon(canvas, quality, () => ({ id: mode[1], tag: tag(), kit }));
    else { const foe = tur === 'boss' ? { role: 'bekci', chief: chief(id), cag: Math.ceil(id / 100), faz: id === THRONE ? set.yuz : 1 } : { role: id, cag: set.cag }; halt = runParade(canvas, quality, () => ({ id, tag: tag(), kit, ...foe }), tur === 'boss' ? 320 : 240); }
  }
  function close() { halt?.(); halt = room = null; live = false; }
  /* Seçim değişti: aynı sahne yeni görünüşle sürer. to: başka bir sahneye geçilsin */
  function pick(more, to = mode) { Object.assign(set, more); play(to); onDraw(); }
  function act(yer, id) { if (mode[0] !== 'yer' || mode[1] !== yer) { play(['yer', yer]); onDraw(); } room.act(id); }
  const now = tur => (mode[0] === tur ? mode[1] : null), hall = () => (mode[0] === 'yer' ? mode : ['yer', 'ev']);
  const TITLE = { yer: id => VIEWS.find(v => v[0] === id)[1], hamle: id => DRILL.find(d => d[0] === id)[1], ulti: id => ULTIS[id].ad, dusman: id => txt('atlasShow.createShow.TITLE.dusman', { a: ROLES[id].ad, b: set.cag }), boss: id => txt('atlasShow.createShow.TITLE.boss', { a: nameOf(id), id }) };

  return {
    /* Sayfanın düğmeleri; ilk çağrıda sahne başlar. */
    page() {
      if (!live) play(mode); stage.tell(`${TITLE[mode[0]](mode[1])} • ${HEROES[hero()].ad}`); const smith = smithOf(set.hal);
      return [
        stage.node,
        block(txt('atlasShow.createShow.page.1'), smith.kim === 'ortak' ? txt('atlasShow.createShow.page.1.2', { a: HEROES[HEROES[hero()].es].ad, b: smith.sargi ? txt('atlasShow.createShow.page.1.3') : txt('atlasShow.createShow.page.1.4') }) : txt('atlasShow.createShow.page.1.5', { a: HEROES[hero()].ad }), acts('g-is', [txt('atlasShow.page.1.0'), () => act('demirci', 'dov'), 'primary'], [txt('atlasShow.page.1.0.2'), () => act('kostum', 'savur'), 'primary'], [txt('atlasShow.page.1.0.3'), () => act('run', 'parla')], [txt('atlasShow.page.1.0.4'), () => act('yemin', 'parla')])),
        block(txt('atlasShow.createShow.page.2'), '', picks('g-kim', txt('atlasShow.createShow.page.2.2'), WHO, hero(), id => pick({ kim: id })), keys('g-hamle', txt('atlasShow.createShow.page.2.3'), DRILL, id => pick({}, ['hamle', id]), id => id === now('hamle')), keys('g-ulti', txt('atlasShow.createShow.page.2.4'), Object.entries(ULTIS).map(([id, u]) => [id, u.ad]), id => pick({}, ['ulti', id]), id => id === now('ulti'))),
        block(txt('atlasShow.createShow.page.3'), txt('atlasShow.createShow.page.3.2'), picks('g-giysi', txt('atlasShow.createShow.page.3.3'), Object.entries(COSTUMES).map(([id, c]) => [id, c.ad]), set.giysi, dress), picks('g-uyanis', txt('atlasShow.createShow.page.3.4'), [0, 1, 2, 3].map(n => [n, n ? String(n) : txt('atlasShow.page.3.1')]), set.uyanis, n => pick({ uyanis: n }, ['yer', 'kostum'])), picks('g-muhur', txt('atlasShow.createShow.page.3.5'), SEALS, set.giysi, dress)),
        block(txt('atlasShow.createShow.page.4'), '', picks('g-hal', txt('atlasShow.createShow.page.4.2'), LOBBY_LIST, set.hal, id => pick({ hal: id }, hall())), keys('g-yer', txt('atlasShow.createShow.page.4.3'), VIEWS, id => pick({}, ['yer', id]), id => id === now('yer'))),
        block(txt('atlasShow.createShow.page.5'), txt('atlasShow.createShow.page.5.2'), picks('g-cag', txt('atlasShow.createShow.page.5.3'), EPOCHS.map(e => [e.no, `${e.no}. ${e.ad}`]), set.cag, n => pick({ cag: n })), ...[[txt('atlasShow.5.0.0'), PLAIN], [txt('atlasShow.5.1.0'), SWORN], [txt('atlasShow.5.2.0'), ['ayna']]].map(([ad, list], i) => keys(`g-dusman${i}`, ad, list.map(r => [r, ROLES[r].ad]), id => pick({}, ['dusman', id]), id => id === now('dusman')))),
        block(txt('atlasShow.createShow.page.6'), '', keys('g-boss', '', BIG.map(n => [n, `${n} ${nameOf(n)}`]), n => pick({ yuz: 1 }, ['boss', n]), n => n === now('boss') && set.yuz === 1), acts('g-yuz', [txt('atlasShow.page.6.0'), () => pick({ yuz: 2 }, ['boss', THRONE])]))
      ];
    },
    stop: close
  };
  function dress(id) { pick({ giysi: id }, ['yer', 'kostum']); }
}
