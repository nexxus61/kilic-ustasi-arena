/* ============================================================================
 * status.js — Rakibin üstündeki geçici hâller: rünün bıraktığı iz ve tepkimelerin sonucu. Kurallar hâlleri tek tek bilmez;
 * hepsi dört çarpana iner ve her adımda yeniden hesaplanır.
 * ==========================================================================*/
import { alive, kill, wound } from './combat.js';

/* soft: aldığı hasar • force: verdiği hasar • frail: bozulan dengesi • haste: zamanının hızı • burn: saniyede verdiği can (ortak ölçünün payı)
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
  const { asim } = w.hero.kit; // Rün Aşımı izin etkisini derinleştirir (awaken.js)
  for (const e of w.enemies) {
    e.soft = e.force = e.frail = 1;
    if (!alive(e)) continue;
    let burn = 0; const share = e.cfg.boss ? STATUS.boss : 1;
    for (const id of Object.keys(e.tags)) {
      if ((e.tags[id] -= dt) <= 0) { delete e.tags[id]; continue; }
      const s = STATUS[id], deep = asim?.[id] || 1, by = k => 1 + ((s[k] || 1) - 1) * deep;
      e.soft *= by('soft'); e.force *= by('force'); e.frail *= by('frail'); burn += (s.burn || 0) * deep;
      if (s.haste) e.haste *= 1 - (1 - s.haste) * deep * share;
    }
    if (!burn) continue;
    wound(e, burn * w.hero.kit.base.dmg * dt);
    if (e.hp <= 0) kill(w, e, 'yanma');
  }
}
