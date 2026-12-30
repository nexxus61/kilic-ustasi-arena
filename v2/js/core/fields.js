/* ============================================================================
 * fields.js — Savaşta yere serilen geçici alanlar. Tuzaktan farkı: senindir, sana dokunmaz ve süresi dolunca söner.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { alive, heal, hitEnemy, tell } from './combat.js';
import { afflict } from './status.js';

/* every: iki etki arası • dmg: ilk savuruşun katı • heal: canının payı, oda bütçesinden düşer • most: aynı anda en çok */
export const FIELDS = Object.freeze({
  koz: Object.freeze({ r: 78, time: 3, every: 0.5, dmg: 0.22, poise: 3, most: 3 }),
  siginak: Object.freeze({ r: 128, time: 4, every: 0.5, heal: 0.01, most: 1 })
});

/* long: süresinin katı */
export function layField(w, kind, x, y, long = 1) {
  const c = FIELDS[kind], same = w.fields.filter(f => f.kind === kind);
  if (same.length >= c.most) w.fields.splice(w.fields.indexOf(same[0]), 1); // en eskisi söner
  w.fields.push({ kind, x, y, r: c.r, t: 0, time: c.time * long, next: c.every });
}
const inside = (f, o) => Math.hypot(o.x - f.x, o.y - f.y) < f.r;
export const under = (w, f) => w.enemies.filter(e => alive(e) && inside(f, e));
/* Aralıkla işleyenler */
const WORK = {
  koz(w, f, c) {
    const { swing } = w.hero.kit;
    for (const e of under(w, f)) hitEnemy(w, e, { dmg: c.dmg * swing[0].dmg, poise: c.poise * swing[0].poise / HERO.swing[0].poise, push: 0, x: f.x, y: f.y, kind: 'koz', heavy: false, through: true });
  },
  siginak(w, f, c) { if (inside(f, w.hero)) heal(w, c.heal); }
};
/* Sığınak hiç aralık vermez: hızlı ok arasından geçemesin. */
function shelter(w, f) {
  for (const a of w.arrows) if (!a.gone && !a.back && inside(f, a)) { a.gone = true; w.tally.cut++; tell(w, 'ok_kes', a.x, a.y); }
  for (const e of under(w, f)) afflict(e, 'agir', 0.1);
}
export function stepFields(w, dt) {
  for (const f of w.fields) { const c = FIELDS[f.kind]; f.t += dt; if (f.kind === 'siginak') shelter(w, f); if (f.t >= f.next) { f.next += c.every; WORK[f.kind](w, f, c); } }
  w.fields = w.fields.filter(f => f.t < f.time);
}
