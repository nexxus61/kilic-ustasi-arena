/* ============================================================================
 * fields.js — Savaşta yere serilen geçici alanlar. Tuzaktan farkı: senindir, sana dokunmaz ve süresi dolunca söner.
 * ==========================================================================*/
import { HERO } from './tuning.js';
import { alive, hitEnemy } from './combat.js';

/* every: iki etki arası • dmg: ilk savuruşun katı • most: aynı anda en çok */
export const FIELDS = Object.freeze({ koz: Object.freeze({ r: 78, time: 3, every: 0.5, dmg: 0.22, poise: 3, most: 3 }) });

export function layField(w, kind, x, y) {
  const c = FIELDS[kind], same = w.fields.filter(f => f.kind === kind);
  if (same.length >= c.most) w.fields.splice(w.fields.indexOf(same[0]), 1); // en eskisi söner
  w.fields.push({ kind, x, y, r: c.r, t: 0, next: c.every });
}
export const under = (w, f) => w.enemies.filter(e => alive(e) && Math.hypot(e.x - f.x, e.y - f.y) < f.r);
const WORK = {
  koz(w, f, c) {
    const { swing } = w.hero.kit;
    for (const e of under(w, f)) hitEnemy(w, e, { dmg: c.dmg * swing[0].dmg, poise: c.poise * swing[0].poise / HERO.swing[0].poise, push: 0, x: f.x, y: f.y, kind: 'koz', heavy: false, through: true });
  }
};
export function stepFields(w, dt) {
  for (const f of w.fields) { const c = FIELDS[f.kind]; f.t += dt; if (f.t >= f.next) { f.next += c.every; WORK[f.kind](w, f, c); } }
  w.fields = w.fields.filter(f => f.t < FIELDS[f.kind].time);
}
