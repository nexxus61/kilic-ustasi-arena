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

const SEALS = Object.values(ENDINGS).map(e => e.odul.giysi), BIG = Array.from({ length: 20 }, (_, i) => (i + 1) * 50), WHO = Object.entries(HEROES).map(([id, h]) => [id, h.ad]);
/* Sekme sahneleri: [yer, adı] */
export const VIEWS = Object.freeze([['ev', 'Sığınak'], ['yol', 'Yol'], ['demirci', 'Demirci'], ['kostum', 'Kostüm'], ['vitrin', 'Vitrin'], ['run', 'Rünler'], ['tilsim', 'Tılsım'], ['yemin', 'Ulti ve Ustalık'], ['ayna', 'Ayna'], ['donguler', 'Kayıp Döngüler'], ['gorev', 'Görevler'], ['antrenman', 'Antrenman'], ['rehber', 'Nasıl Oynanır'], ['ayar', 'Ayarlar']]);
const DRILL = [['zincir', 'VUR zinciri'], ['don', 'DÖN'], ['atil', 'ATIL'], ['pasif', 'Pasif yüklü']], FOE = Object.keys(ROLES).filter(r => r !== 'bekci' && r !== 'ayna'), PLAIN = FOE.filter(r => !Object.values(EVOLVED).includes(r)), SWORN = FOE.filter(r => !PLAIN.includes(r));

/* onDraw(): seçim değişti, sayfa yeniden kurulsun */
export function createShow({ getSave, quality, audio, onDraw }) {
  const stage = createStage('Canlı sahne'), set = { kim: '', hal: 'sicak', giysi: 'kizil', uyanis: 0, cag: 1, yuz: 1 }; let mode = ['yer', 'ev'], room = null, halt = null, live = false;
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
  const TITLE = { yer: id => VIEWS.find(v => v[0] === id)[1], hamle: id => DRILL.find(d => d[0] === id)[1], ulti: id => ULTIS[id].ad, dusman: id => `${ROLES[id].ad}, ${set.cag}. çağ`, boss: id => `${nameOf(id)}, bölüm ${id}` };

  return {
    /* Sayfanın düğmeleri; ilk çağrıda sahne başlar. */
    page() {
      if (!live) play(mode); stage.tell(`${TITLE[mode[0]](mode[1])} • ${HEROES[hero()].ad}`); const smith = smithOf(set.hal);
      return [
        stage.node,
        block('Tek dokunuş', smith.kim === 'ortak' ? `Örsün başında ${HEROES[HEROES[hero()].es].ad} var${smith.sargi ? ', sağ kolu sargılı' : ', sargısı çözülmüş'}.` : `Örsün başında ${HEROES[hero()].ad} var.`, acts('g-is', ['Çekici İndir', () => act('demirci', 'dov'), 'primary'], ['Kılıcı Savur', () => act('kostum', 'savur'), 'primary'], ['Rünü Parlat', () => act('run', 'parla')], ['Mührü Parlat', () => act('yemin', 'parla')])),
        block('Kahraman', '', picks('g-kim', 'Kim', WHO, hero(), id => pick({ kim: id })), keys('g-hamle', 'Savaşta', DRILL, id => pick({}, ['hamle', id]), id => id === now('hamle')), keys('g-ulti', 'Ulti', Object.entries(ULTIS).map(([id, u]) => [id, u.ad]), id => pick({}, ['ulti', id]), id => id === now('ulti'))),
        block('Kostümler', 'Seçilince kahraman giyer ve kılıcını savurur.', picks('g-giysi', 'Kostüm', Object.entries(COSTUMES).map(([id, c]) => [id, c.ad]), set.giysi, dress), picks('g-uyanis', 'Uyanış kademesi', [0, 1, 2, 3].map(n => [n, n ? String(n) : 'Yok']), set.uyanis, n => pick({ uyanis: n }, ['yer', 'kostum'])), picks('g-muhur', 'Son Mühür', SEALS, set.giysi, dress)),
        block('Sığınak ve sekmeler', '', picks('g-hal', 'Sığınağın hâli', LOBBY_LIST, set.hal, id => pick({ hal: id }, hall())), keys('g-yer', 'Sekme', VIEWS, id => pick({}, ['yer', id]), id => id === now('yer'))),
        block('Düşmanlar', 'Bildiği hamleleri sırayla yapar, sonunda düşer.', picks('g-cag', 'Çağ', EPOCHS.map(e => [e.no, `${e.no}. ${e.ad}`]), set.cag, n => pick({ cag: n })), ...[['Düşman', PLAIN], ['Yeminini bozanlar', SWORN], ['Gölge', ['ayna']]].map(([ad, list], i) => keys(`g-dusman${i}`, ad, list.map(r => [r, ROLES[r].ad]), id => pick({}, ['dusman', id]), id => id === now('dusman')))),
        block('Yirmi büyük boss', '', keys('g-boss', '', BIG.map(n => [n, `${n} ${nameOf(n)}`]), n => pick({ yuz: 1 }, ['boss', n]), n => n === now('boss') && set.yuz === 1), acts('g-yuz', ['1000 • İkinci yüz', () => pick({ yuz: 2 }, ['boss', THRONE])]))
      ];
    },
    stop: close
  };
  function dress(id) { pick({ giysi: id }, ['yer', 'kostum']); }
}
