/* ============================================================================
 * refuge.js — Sığınağın canlı sahnesi: kaydın o anki hâlini (core/story.js) çizime (view/sanctuary.js) verir ve menü hızında oynatır.
 * ==========================================================================*/
import { HEROES, isHero, lobbyOf } from './core/story.js';
import { lobbyText } from './lines.js';
import { createSanctuary } from './view/sanctuary.js';
import { bakeFigure } from './view/portraits.js';
import { emblemArt } from './shell/emblem.js';
import { calm, watchKit } from './practice.js';

/* Kaydın sığınağı: hangi hâl, kim, üstünde ne var. */
export function refugeOf(save, state = lobbyOf(save)) { const who = isHero(save.hikaye.seciliKarakter) ? save.hikaye.seciliKarakter : 'alaz'; return { state, who, es: HEROES[who].es, tarz: save.kostum.secili, emblem: lobbyText(save, state).emblem }; }
/* look(): refugeOf'un verdiği • inset(): başlığın ve menünün örttüğü pay. Dönen: { stop, head(kim) } */
export function runSanctuary(canvas, quality, look, inset = () => ({ top: 0, left: 0, right: 0, bottom: 0 })) {
  const room = createSanctuary(canvas), still = calm(), worn = watchKit(look); let raf = 0, last = 0, seen = '', now = null, ratio = 1, t = 0;
  function frame(ms) {
    raf = requestAnimationFrame(frame); if (last && ms - last < 1000 / quality.profile().menuFps - 4) return;
    const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return;
    t += Math.min(0.1, (ms - (last || ms)) / 1000); last = ms; const key = worn(); if (key !== seen) { seen = key; now = look(); }
    ratio = quality.pixelRatio(cw, ch, window.devicePixelRatio || 1); room.draw(now, emblemArt(now.emblem), cw, ch, inset(), ratio, t, still);
  }
  raf = requestAnimationFrame(frame);
  return { stop() { cancelAnimationFrame(raf); room.release(); }, head: kim => room.head(kim, ratio) };
}
/* Seçim kartındaki portre */
export const heroFace = who => bakeFigure(who, { kol: 'kilic' }, 3);
