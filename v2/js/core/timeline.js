/* ============================================================================
 * timeline.js — Sahnenin zaman çizelgesi: adım süresi dolunca kendiliğinden, oyuncu dokununca hemen ilerler. Saate bakmaz, geçen süreyi çağıran verir;
 * ekranı, sesi ve kaydı bilmez.
 * ==========================================================================*/

/* "Atla" yalnızca yeniden izlerken ve Admin önizlemesinde vardır: ilk izleyiş yanlış bir dokunuşla kaçmasın. */
export const canSkip = ({ isReplay = false, isAdminPreview = false } = {}) => isReplay || isAdminPreview;

/* beats: [{ duration }] (sn) • onBeat(i): adım başladı • onEnd(atlandı mı): bir kez • grace: sahnenin başında dokunuşun sayılmadığı süre; savaştan taşan basışlar ilk sözü yutmasın */
export function createTimeline(beats, { skippable = false, grace = 0, onBeat = () => {}, onEnd = () => {} } = {}) {
  let at = -1, t = 0, clock = 0, done = false;
  function go(rest = 0) { if (++at >= beats.length) { finish(false); return; } t = rest; onBeat(at); }
  function finish(skipped) { if (done) return; done = true; at = Math.min(at, beats.length - 1); onEnd(skipped); }
  return {
    start() { if (at < 0) go(); },
    /* Artan süre sonraki adıma geçer: kare hızı ne olursa olsun sahne aynı sürede biter. */
    tick(dt) { if (done || at < 0) return; clock += dt; t += dt; while (!done && t >= beats[at].duration) go(t - beats[at].duration); },
    tap() { if (done || at < 0 || clock < grace) return false; go(); return true; },
    /* force: "Atla"sı olmayan ilk izleyişi de bitirir; yalnızca Admin kullanır */
    skip(force = false) { if (!skippable && !force || done) return false; finish(true); return true; },
    done: () => done, at: () => at, time: () => t
  };
}
