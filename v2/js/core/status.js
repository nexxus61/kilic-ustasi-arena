/* ============================================================================
 * status.js — Rakibin üstündeki geçici hâller: rünün bıraktığı iz ve tepkimelerin sonucu. Kurallar hâlleri tek tek bilmez;
 * hepsi dört çarpana iner ve her adımda yeniden hesaplanır.
 * ==========================================================================*/
import { ROLES } from './tuning.js';
import { alive, kill } from './combat.js';

/* soft: aldığı hasar • force: verdiği hasar • frail: bozulan dengesi • haste: zamanının hızı • burn: saniyede verdiği can (ilk savuruşun payı)
 * boss: zamanı yavaşlatan hâlin bossa işleyen payı */
export const STATUS = Object.freeze({
  boss: 0.4,
  kor: Object.freeze({ burn: 0.16 }), ayaz: Object.freeze({ haste: 0.86 }), simsek: Object.freeze({ frail: 1.25 }), pas: Object.freeze({ soft: 1.08 }), kul: Object.freeze({ force: 0.88 }),
  erimis: Object.freeze({ soft: 1.22 }), donuk: Object.freeze({ haste: 0.04 }), curuk: Object.freeze({ force: 0.65 }), agir: Object.freeze({ haste: 0.6 }), yorgun: Object.freeze({}) // yorgun: yeni tepkimeye hazır değil
});
/* Aynı hâl üst üste binmez, süresi yenilenir. */
export function afflict(e, id, time) { e.tags[id] = Math.max(e.tags[id] || 0, time); }

/* Hâllerin saati. dt kahramanın zamanıdır; haste'i traps.js her adımın başında 1'e çeker. */
export function wear(w, dt) {
  for (const e of w.enemies) {
    e.soft = e.force = e.frail = 1;
    if (!alive(e)) continue;
    let burn = 0; const share = ROLES[e.role].boss ? STATUS.boss : 1;
    for (const id of Object.keys(e.tags)) {
      if ((e.tags[id] -= dt) <= 0) { delete e.tags[id]; continue; }
      const s = STATUS[id];
      e.soft *= s.soft || 1; e.force *= s.force || 1; e.frail *= s.frail || 1; burn += s.burn || 0;
      if (s.haste) e.haste *= 1 - (1 - s.haste) * share;
    }
    if (!burn) continue;
    e.hp -= burn * w.hero.kit.swing[0].dmg * dt; e.shown = 1;
    if (e.hp <= 0) kill(w, e, 'yanma');
  }
}
