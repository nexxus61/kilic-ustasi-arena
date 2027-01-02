/* ============================================================================
 * director.js — Sahne Yönetmeni: scenes.json'daki sahneyi savaşın veya sığınağın üstünde oynatır. Zamanı core/timeline.js, görüntüyü view/stage.js,
 * ekranı shell/stage-screen.js yürütür. Kaydı yalnızca okur (adlar, takım); hiçbir şey yazmaz, ne zaman çağrılacağını da bilmez.
 * Müzik, simge ve görüntü beklenmez: gelmeyen parça yoktur, sahne yine akar.
 * ==========================================================================*/
import { PACE, canSkip, createTimeline, paceOf } from './core/timeline.js';
import { EMBLEMS, HEROES, THRONE, isHero } from './core/story.js';
import { chiefAt } from './core/bosses.js';
import { gearOf } from './core/gear.js';
import { SCORE, scriptOf, trackOf } from './lines.js';
import { calm } from './practice.js';
import { refugeOf } from './refuge.js';
import { castOf, createStage } from './view/stage.js';
import { showStage } from './shell/stage-screen.js';
import { emblemArt } from './shell/emblem.js';
import { NO_AMBIENCE } from './shell/ambience.js';

const DRONE = /^music_/, FADE = /music_fade/, BLACK = /blackout/; // dosya çalıyorsa onun yerini tutan ses susar • müziğin söndüğü an • zifirde başlayan kesik: çizgi sesiyle aynı anda görünmeli

/* onShift(): sahne açıldı veya kapandı; altındaki savaş tehlikesini ve yazısını kaldırır */
export function createDirector({ audio, music, quality, ambience = NO_AMBIENCE, onShift = () => {} }) {
  let show = null, held = false; // oynayan sahne { skip, close } • held: üstünde Admin çekmecesi açık, sahne bekler

  /* save: adların ve takımın okunduğu kayıt • roll: art arda oynayacak sahnelerin kimlikleri (story.js → SCENES, 'son-<yol>')
   * isReplay, isAdminPreview: "Atla" var mı • hold: sahne bitince müzik sürsün (savaş devam ediyor) • choice: { cards, warning, later, onPick(yol), onLater() }; son sözden sonra sorulur, o zaman sahneyi close() kapatır
   * then(atlandı mı): bir kez, ekran kapandıktan sonra */
  function play(save, roll, { isReplay = false, isAdminPreview = false, hold = false, choice = null, then = () => {} } = {}) {
    stop(); const masked = save.hikaye.kopru && roll[0] !== 'ihanet500' ? chiefAt(THRONE).ad : undefined, scripts = roll.map(id => scriptOf(save, id, masked)), beats = scripts.flatMap(s => s.beats.map((b, i) => ({ ...b, duration: paceOf(b), sharp: BLACK.test(b.visual), hook: i ? '' : s.hook })));
    const who = isHero(save.hikaye.seciliKarakter) ? save.hikaye.seciliKarakter : 'alaz', { es } = HEROES[who], old = roll[0] === 'ihanet500', files = { ...EMBLEMS, sen: EMBLEMS[who], es: EMBLEMS[es] }, art = id => emblemArt(files[id]); Object.keys(files).forEach(art);
    const skippable = canSkip({ isReplay, isAdminPreview }), screen = showStage({ title: scripts[0].title, skippable, onTap: () => line.tap(), onSkip: () => skip() });
    const stage = createStage(screen.canvas, { cast: castOf({ who, es, look: gearOf(save).look, kirik: !old }), art, refuge: refugeOf(save), calm: calm() });
    const cued = beats.some(b => DRONE.test(b.sfx)); // müziğin gireceği an işaretliyse sahne başında çalmaz
    let raf = 0, last = 0, asked = false, extra = 0, open = true;
    const line = createTimeline(beats, { skippable, lock: PACE.lock, fade: PACE.fade, stay: !!choice, onBeat, onEnd });

    function onBeat(i) {
      const b = beats[i]; screen.say(b); extra = 0;
      const drone = DRONE.test(b.sfx); if (b.hook && !cued || drone && !music.playing()) { const t = trackOf(b.hook || scripts[0].hook); if (t) music.play(t.id, t.level); }
      if (FADE.test(b.sfx)) music.stop(2.6);
      if (!drone || !music.playing()) audio.play(b.sfx);
    }
    /* "Atla" karardan önceki sözleri atlar, kararı değil; kartlar açıkken bir daha basılırsa ekran kapanır. */
    function onEnd(skipped) { if (choice) { asked = true; screen.choose({ ...choice, onLater() { close(); choice.onLater(); } }); } else { close(skipped); then(skipped); } }
    function frame(ms) {
      if (!open) return; raf = requestAnimationFrame(frame); const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0; last = ms; // gizlenen sekme sahneyi ileri sarmaz
      if (!held) line.tick(dt); if (!open) return; if (asked) extra += dt; screen.veil(line.veil(), line.ready());
      const { clientWidth: cw, clientHeight: ch } = screen.canvas, b = beats[line.at()]; if (cw && ch) stage.draw(b.visual, Math.min(b.duration, line.time() + extra), b.duration, dt, cw, ch, quality.pixelRatio(cw, ch, window.devicePixelRatio || 1));
    }
    function skip(force) { if (asked && skippable) { close(true); then(true); } else line.skip(force); }
    /* cut: sahne yarıda kesildi, sesi de kesilir */
    function close(cut = false) { if (!open) return; open = false; show = null; cancelAnimationFrame(raf); ambience.soften(false); if (cut) audio.fade(); if (!hold) music.stop(); stage.release(); screen.close(); onShift(); }
    show = { skip, close }; onShift(); ambience.soften(true); line.start(); if (open) raf = requestAnimationFrame(frame);
    return show;
  }
  function stop() { show?.close(true); }
  return {
    play, stop, active: () => !!show, skip: force => show?.skip(force), hold(on) { held = on; },
    /* Savaşın müziği. n: girilen oda, 0: savaş yok • due: 500'ün sahnesi hâlâ bekliyor mu. Yaklaşan odanın parçası önceden iner; Taht'ın müziği sahneleri geçilmişken de çalar. */
    tune(n, due = false) {
      if (n === THRONE) { if (music.playing() !== SCORE.throne) { const t = trackOf(SCORE.throne); music.play(t.id, t.level); } } else music.stop();
      if (n > THRONE - 10 && n < THRONE) music.prepare(SCORE.throne); if (due && n > 490 && n <= 500) music.prepare(SCORE.betrayal);
    }
  };
}
