/* ============================================================================
 * atlas-story.js — Motor Odası'nın Hikâye bölümü: altı sığınak, beş simge, konuşmalar, anılar, boss bantları, yemin ve açılış.
 * Büyük sahneleri ve dört finali de tek dokunuşla oynatır. Test Modu'nun kopya kaydıyla çalışır; hiçbir şeyi açmaz, kayda yazmaz.
 * ==========================================================================*/
import { EMBLEMS, ENDINGS, HEROES } from './core/story.js';
import { ULTIS } from './core/ulti.js';
import { testSave } from './core/testbed.js';
import { BANNER_AT, CHOICE, LOBBY_LIST, WHISPERS, bossLine, clashText, heroCards, lobbyText, oathText, scriptOf, sealCards, shardsOf, speak, wakeText, whisperOf } from './lines.js';
import { heroFace, refugeOf, runSanctuary } from './refuge.js';
import { renew } from './practice.js';
import { button, el, keyed, line, pickable, swap } from './shell/ui.js';
import { emblem } from './shell/emblem.js';
import { createBanner, createTalk } from './shell/speech.js';
import { shard } from './shell/loops-screen.js';
import { keeperOf } from './shell/scene-screen.js';
import { live, txt } from './atlas/words.js';

export const STAGES = live(() => [[50, txt('atlasStory.0.1')], [320, txt('atlasStory.1.1')], [430, txt('atlasStory.2.1')], [470, txt('atlasStory.3.1')], [550, txt('atlasStory.4.1')], [700, '700'], [900, '900']]); // sığınağın durduğu bölüm: konuşma havuzu ona bakar
/* Sahne düğmeleri: [ad, art arda oynayacak sahneler, sahnenin sorulduğu bölüm] */
const REEL = [['500', ['ihanet500'], 500], ['501', ['lobi501'], 501], ['750', ['yuzlesme750', 'kacis750'], 750], ['1000', ['giris1000', 'faz1000', 'final1000'], 1000]];
export const CUES = live(() => [['', txt('atlasStory.0.1.2')], ['demirci', txt('atlasStory.1.1.2')], ['kostum', txt('atlasStory.2.1.2')], ['yenilgi', txt('atlasStory.3.1.2')], ['ayna', txt('atlasStory.4.1.2')]]);

/* Sahneyi kaydın kopyasıyla oynatır: hiçbir şey görülmüş veya seçilmiş sayılmaz. Dört kart da sorulur ama seçim yalnızca kapanışını oynatır. n: sahnenin bölümü • preview: "Atla" var mı • then(): hepsi bitince */
export function film({ save, hero, director, roll, n, preview = true, then = () => {} }) {
  const { warning, cards } = sealCards();
  director.play(testSave(save, { bolum: n, kahraman: hero }), roll, { isAdminPreview: preview, then, choice: roll.at(-1) === 'final1000' ? { warning, cards, later: txt('atlasStory.film.choice.later'), onPick(id) { director.stop(); film({ save, hero, director, roll: [`son-${id}`], n, preview, then }); }, onLater: then } : null });
}

export function showStory(root, { save, quality, director }) {
  let hero = save.hikaye.seciliKarakter || 'alaz', state = 'sicak', at = 50, copy = null;
  const canvas = el('canvas', { className: 'hall', role: 'img' }), stage = el('div', { className: 'refuge' }, canvas), banner = createBanner(), caption = line('', 'note'), marks = el('div', { className: 'crests' }), words = el('div', { className: 'panel card' }), top = el('div', { className: 'story-dials' });
  stage.append(banner.node); build();
  const hall = runSanctuary(canvas, quality, () => refugeOf(copy, state)), talk = createTalk(stage, kim => hall.head(kim));
  root.append(el('div', { className: 'split' }, el('div', { className: 'board' }, stage, caption, top), words)); draw();
  return () => { director.stop(); talk.stop(); banner.hide(); hall.stop(); };

  /* Sığınak hangi hâldeyse kayıt da oradadır: 501'den önce, sonra veya finalden sonra. */
  function build() { copy = testSave(save, { bolum: at, kahraman: hero, son: state.startsWith('final_') ? state.slice(6) : '' }); }
  function set(more) { ({ hero = hero, state = state, at = at } = more); talk?.stop(); build(); renew(); draw(); }
  function pick(id) { set({ state: id, at: id === 'sicak' ? Math.min(at, 470) : id === 'bos' ? Math.max(at, 550) : at }); }
  function say(cue) { copy.hikaye.sohbet.kalan = 0; const x = speak(copy, cue); if (x) talk.say(x.lines); else caption.textContent = txt('atlasStory.showStory.say'); }
  function group(label, list, now, run, k) { return el('div', { className: 'pack' }, el('small', { textContent: label }), el('div', { className: 'chips' }, ...list.map(([id, ad]) => pickable(el('button', { type: 'button', className: 'fn', onclick: () => run(id) }, el('b', { textContent: ad })), id === now, `${k}-${id || 'bos'}`)))); }
  function draw() {
    const look = lobbyText(copy, state); canvas.setAttribute('aria-label', look.label); caption.textContent = look.atmosphere;
    swap(top,
      group(txt('atlasStory.showStory.draw'), Object.entries(HEROES).map(([id, h]) => [id, h.ad]), hero, id => set({ hero: id }), 'kim'), group(txt('atlasStory.showStory.draw.2'), LOBBY_LIST, state, pick, 'lobi'),
      !state.startsWith('final_') && group(txt('atlasStory.showStory.draw.3'), STAGES.filter(([b]) => (state === 'bos') === b > 500), at, b => set({ at: b }), 'evre'), group(txt('atlasStory.showStory.draw.4'), CUES, null, say, 'soz'),
      group(txt('atlasStory.showStory.draw.5'), BANNER_AT.map(b => [b, String(b)]), null, b => cry(b, 'entry'), 'giris'), group(txt('atlasStory.showStory.draw.6'), BANNER_AT.map(b => [b, String(b)]), null, b => cry(b, 'defeat'), 'son'));
    swap(marks, ...Object.values(EMBLEMS).map(file => el('figure', {}, emblem(file), el('figcaption', { textContent: file }))));
    const keepers = heroCards().map(h => ({ ...h, face: heroFace(h.id, h.emblem, quality) })), past = testSave(save, { bolum: 1000, kahraman: hero }), wake = wakeText(copy);
    swap(words, el('h2', { textContent: txt('atlasStory.showStory.draw.textContent') }), reels(), el('h2', { textContent: txt('atlasStory.showStory.draw.textContent.2') }), marks,
      el('h2', { textContent: txt('atlasStory.showStory.draw.textContent.3') }), ...Object.keys(ULTIS).map(u => { const o = oathText(copy, u); return el('div', { className: 'vow' }, emblem(o.emblem), el('p', {}, el('b', { textContent: `${o.yemin}: ${o.ad}` }), el('span', { textContent: `${o.soz} (${o.alt}${o.golge ? txt('atlasStory.showStory.draw.textContent.4', { a: HEROES[o.golge].ad }) : txt('atlasStory.showStory.draw.textContent.5')})` }))); }),
      el('h2', { textContent: CHOICE.title }), el('div', { className: 'keepers' }, ...keepers.map(h => el('div', { className: `plate oathkeeper on ${h.id}` }, ...keeperOf(h)))), ...keepers.map(h => line(clashText(h.id), 'note')),
      el('h2', { textContent: txt('atlasStory.showStory.draw.textContent.6') }), el('ul', { className: 'shards one' }, ...shardsOf(past).map(shard)),
      el('h2', { textContent: txt('atlasStory.showStory.draw.textContent.7') }), wake && line(wake, 'murmur'), ...WHISPERS.map(w => line(whisperOf(copy, w), 'murmur'))); keepers.forEach(h => h.face.run());
  }
  function reels() {
    const plate = (k, ad, title, roll, n) => { const b = keyed(button(ad, () => { talk.stop(); banner.hide(); film({ save, hero, director, roll, n }); }, 'btn', 'oyna'), `sahne-${k}`); b.append(el('small', { textContent: title })); return b; };
    return el('div', { className: 'reels' }, ...REEL.map(([ad, roll, n]) => plate(ad, ad, scriptOf(copy, roll[0]).title, roll, n)), ...sealCards().cards.map(c => plate(`son-${c.id}`, c.ad, c.yol, [`son-${c.id}`], 1000)));
  }
  function cry(n, an) { const x = bossLine(copy, n, an); banner.show(x, x.ms); }
}
