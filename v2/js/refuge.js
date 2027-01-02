/* ============================================================================
 * refuge.js — Canlı Sığınak'ı kayda bağlar: kaydın o anki hâlini (core/story.js) ve açık sekmeyi çizime (view/sanctuary.js) verir, menü hızında
 * oynatır. Çekiç örse değince sesi o anda çaldırır.
 * ==========================================================================*/
import { actOf } from './core/road.js';
import { gearOf } from './core/gear.js';
import { HEROES, atHome, bladeOf, getVisibleProgressionCap, isHero, lobbyOf, oathState, smithOf } from './core/story.js';
import { oathOf } from './core/fighter-kits.js';
import { garbOf } from './core/showcase.js';
import { lobbyText } from './lines.js';
import { createSanctuary } from './view/sanctuary.js';
import { createPortrait } from './view/portraits.js';
import { createSeal } from './view/circle.js';
import { emblemArt } from './shell/emblem.js';
import { calm, edition } from './practice.js';
import { roomLook } from './fitting.js';

const GONE = Object.freeze({ ad: 'yok', ortak: false, sargi: 0 }); // 501'e sahnesi borçla geçen: ocak sıcak, başında kimse yok
const NONE = Object.freeze({ top: 0, left: 0, right: 0, bottom: 0 });
/* Kaydın sığınağı: hangi hâl, kim, üstünde ve elinde ne var. hal: önizlemenin seçtiği hâl, boşsa kaydınki • more: sekmenin eklediği (yer, sec, cag …) */
export function refugeOf(save, hal = '', more = {}) {
  const who = isHero(save.hikaye.seciliKarakter) ? save.hikaye.seciliKarakter : 'alaz', kit = gearOf(save), state = hal || lobbyOf(save), home = !!hal || state !== 'sicak' || atHome(save), { armor, tier, long, wide } = kit.look, seal = lobbyText(save, state).emblem;
  return { yer: 'ev', state, who, es: HEROES[who].es, ...save.vitrin.secili, tarz: save.kostum.secili, giysi: garbOf(save), uyanis: kit.uyanis?.kademe || 0, zirh: armor, kilicim: { tier, long, wide }, kilic: bladeOf(save), usta: smithOf(state, home), ...(!home && { fark: GONE }), cag: Math.ceil(actOf(Math.min(getVisibleProgressionCap(save).bolum, save.enBolum + 1)) / 10), emblem: seal, ...roomLook(), ...more };
}
/* Seçili ultinin yemini: hangi mühür döner, yanında ortağın gölgesi var mı */
export function vowOf(save, ulti = save.ulti.secili || 'firtina') { const { seciliKarakter: who, kitap } = save.hikaye, oath = isHero(who) ? oathOf(who, kitap, ulti, oathState(save)) : null; return { sec: ulti, muhur: oath?.muhur || 'tam', golge: !!oath?.golge }; }

/* look(): refugeOf'un verdiği; kayıt değişince ya da renew() çağrılınca yeniden okunur • inset(): başlığın ve menünün örttüğü pay • onHit(): çekiç örse değdi
 * Dönen: { stop, head(kim), act(iş), renew } */
export function runSanctuary(canvas, quality, look, { inset = () => NONE, onHit = () => {} } = {}) {
  const room = createSanctuary(canvas), still = calm(); let raf = 0, last = 0, at = -1, now = null, ratio = 1, t = 0;
  function frame(ms) {
    raf = requestAnimationFrame(frame); const p = quality.profile(), pace = room.busy() ? p.body ? 60 : 30 : p.menuFps; if (last && ms - last < 1000 / pace - 4) return;
    const dt = Math.min(0.1, (ms - (last || ms)) / 1000); last = ms; t += dt; for (let hits = room.step(dt); hits > 0; hits--) onHit();
    const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return; if (now) { const { top, bottom } = canvas.getBoundingClientRect(); if (bottom < 0 || top > window.innerHeight) return; } // kaydırılıp gözden çıkan sahne çizilmez
    if (at !== edition()) { at = edition(); now = look(); } ratio = quality.pixelRatio(cw, ch, window.devicePixelRatio || 1); room.draw(now, emblemArt(now.emblem), cw, ch, inset(), ratio, t, still, performance.now());
  }
  raf = requestAnimationFrame(frame);
  return {
    stop() { cancelAnimationFrame(raf); room.release(performance.now()); }, head: kim => room.head(kim, ratio), renew() { at = -1; },
    act(id) { room.act(id); if (id === 'dov' && still) onHit(); }
  };
}
/* Sekmenin tuvali: canlı sahne durur; istenince yerini kuralın savaştaki gösterimine bırakır, sonra geri gelir.
 * more(kayıt): sekmenin o anki seçimi (yer dahil) • demo(): gösterimi başlatır, durduran işlevi döndürür • flip({ on, run }): düğmeyi çizer
 * Dönen: { stop, act(iş), renew(), demo(açık mı) } */
export function runTab(canvas, quality, { getSave, more, demo = null, flip = () => {}, onHit }) {
  let on = false, room = null, halt = null; const live = () => { room = runSanctuary(canvas, quality, () => { const s = getSave(); return refugeOf(s, '', more(s)); }, { onHit }); };
  const stop = () => { room?.stop(); halt?.(); room = halt = null; };
  function show(want) { if (want !== on && demo) { on = want; stop(); if (on) halt = demo(); else live(); } if (demo) flip({ on, run: () => show(!on) }); }
  live(); show(false);
  return { stop, act(id) { if (room) room.act(id); else if (id === 'dov') onHit?.(); }, renew: () => room?.renew(), demo: show };
}
/* Sonsuz Çember'in sahnesi: dönen mühür ve Mühür Taşı. look(): { dalga, tas } • Dönen: durduran işlev */
export function runSeal(canvas, quality, look) {
  const seal = createSeal(canvas), still = calm(); let raf = 0, last = 0;
  function frame(ms) {
    raf = requestAnimationFrame(frame); if (last && ms - last < 1000 / (quality.profile().body ? 60 : quality.profile().menuFps) - 4) return; last = ms; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const { top, bottom } = canvas.getBoundingClientRect(); if (bottom < 0 || top > window.innerHeight) return; const ratio = quality.pixelRatio(w, h, window.devicePixelRatio || 1); seal.draw(look(), Math.round(w * ratio), Math.round(h * ratio), ms / 1000, still);
  }
  raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
}
/* Seçim kartındaki canlı önizleme; run() sayfaya konunca başlatır, sayfadan kalkınca kendiliğinden durur. emblem: ardında parlayan simge */
export function heroFace(who, emblem, quality) {
  const canvas = document.createElement('canvas'), man = createPortrait(who), still = calm(); let raf = 0, last = 0, picked = false;
  function paint(ms) {
    if (!canvas.isConnected) { raf = 0; return; } raf = requestAnimationFrame(paint); if (last && ms - last < 1000 / quality.profile().menuFps - 4) return; last = ms; const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    const ratio = quality.pixelRatio(w, h, window.devicePixelRatio || 1); man.draw(canvas, emblemArt(emblem), Math.round(w * ratio), Math.round(h * ratio), ms / 1000, still, picked);
  }
  return { canvas, run() { if (!raf) raf = requestAnimationFrame(paint); }, pick(on) { picked = on; } };
}
