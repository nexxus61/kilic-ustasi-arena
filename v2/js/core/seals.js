/* ============================================================================
 * seals.js — Yerdeki mühürler: önce daire olarak çizilir, süresi dolunca patlar. Sevgili'nin Bozuk Tutulma mühürleri (lover.js) ve
 * Mühürlü rakibin düştüğü yer (traits.js) aynı yoldan geçer. Oda bitince söner: kazanılmış odada kimse ölmez.
 * ==========================================================================*/
import { touches } from './geometry.js';
import { alive, hitFriend, strikeHero, tell } from './combat.js';

export function stepSeals(w, dt) {
  for (const s of w.seals) {
    s.t += dt; if (s.state !== 'warn' || s.t < s.warn) continue;
    s.state = 'live'; s.t = 0; tell(w, 'muhur', s.x, s.y, { r: s.r }); strikeHero(w, s.shape, s, s.dmg); // darbe yalnızca patladığı anda
    if (s.foe) for (const e of w.enemies) if (alive(e) && touches(s.shape, e.x, e.y, e.r * 0.5)) hitFriend(w, e, s, s.dmg * w.growth.hp);
  }
  if (w.seals.length) w.seals = w.seals.filter(s => s.state === 'warn' || s.t < s.live);
}
