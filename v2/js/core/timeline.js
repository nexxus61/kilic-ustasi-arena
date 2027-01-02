/* ============================================================================
 * timeline.js — Sahnenin zaman çizelgesi: adım süresi dolunca kendiliğinden, oyuncu dokununca kararıp ilerler. Saate bakmaz, geçen süreyi çağıran verir;
 * ekranı, sesi ve kaydı bilmez.
 * ==========================================================================*/

/* "Atla" yalnızca yeniden izlerken ve Admin önizlemesinde vardır: ilk izleyiş yanlış bir dokunuşla kaçmasın. */
export const canSkip = ({ isReplay = false, isAdminPreview = false } = {}) => isReplay || isAdminPreview;

/* Sahnenin temposu (sn). least: hiçbir kare bundan kısa durmaz • rest + harf / cps: sözün okunma süresi, kararıp açılma dahil • lock: her karenin başında dokunuşun sayılmadığı süre • fade: kararma ve açılma */
export const PACE = Object.freeze({ least: 2.2, rest: 1.4, cps: 18, lock: 0.8, fade: 0.4 });
/* Karenin ekranda kalacağı süre: dosyadaki süre, okumaya yetmiyorsa uzar. */
export const paceOf = ({ duration, text = '', title = '' }) => Math.max(duration, PACE.least, text || title ? PACE.rest + (text.length + title.length) / PACE.cps : 0);

/* beats: [{ duration, sharp }] (sn); sharp: kare zaten karanlıkta başlar, açılma beklenmez • onBeat(i): adım başladı • onEnd(atlandı mı): bir kez • lock: adımın başında dokunuşun sayılmadığı süre; savaştan taşan ya da çift basış sözü yutmasın
 * fade: adımlar arasında kararma süresi, 0 ise geçiş anidir • stay: son adım kararmaz, çünkü üstünde karar sorulur. Bütün süreler geçen gerçek zamandan sayılır, kare sayısından değil. */
export function createTimeline(beats, { skippable = false, lock = 0, fade = 0, stay = false, onBeat = () => {}, onEnd = () => {} } = {}) {
  let at = -1, t = 0, end = 0, done = false;
  const held = () => stay && at === beats.length - 1;
  function go(rest = 0) { if (++at >= beats.length) { finish(false); return; } t = rest; end = beats[at].duration; onBeat(at); }
  function finish(skipped) { if (done) return; done = true; at = Math.min(at, beats.length - 1); onEnd(skipped); }
  return {
    start() { if (at < 0) go(); },
    /* Artan süre sonraki adıma geçer: kare hızı ne olursa olsun sahne aynı sürede biter. */
    tick(dt) { if (done || at < 0) return; t += dt; while (!done && t >= end) go(t - end); },
    /* Dokunuş kareyi kesmez, karartmayı başlatır; sonraki kare kararma bitince gelir. */
    tap() { if (done || at < 0 || t < lock) return false; if (!fade || held()) go(); else end = Math.min(end, t + fade); return true; },
    /* Dokunuş şimdi sayılır mı; kararma başladıysa hayır */
    ready: () => !done && at >= 0 && t >= lock && end - t > fade + 1e-6,
    /* Ekranın karanlığı: 0 açık, 1 kapkara */
    veil: () => (!fade || done || at < 0 ? 0 : Math.max(0, Math.min(1, Math.max(beats[at].sharp ? 0 : 1 - t / fade, held() ? 0 : 1 - (end - t) / fade)))),
    /* force: "Atla"sı olmayan ilk izleyişi de bitirir; yalnızca Admin kullanır */
    skip(force = false) { if (!skippable && !force || done) return false; finish(true); return true; },
    done: () => done, at: () => at, time: () => t
  };
}
