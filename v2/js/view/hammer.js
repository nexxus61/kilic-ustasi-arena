/* ============================================================================
 * hammer.js — Çekicin ritmi: basılan her güçlendirme bir vuruştur. Yalnızca zamanı tutar, çizmez; vuruşun değdiği anı söyler ki
 * kıvılcım, sarsıntı ve ses aynı karede doğsun. Hızlı basınca vuruşlar sıraya girer ve çekiç hızlanır, animasyon yarıda kesilmez.
 * ==========================================================================*/
export const BLOW = Object.freeze({ lift: 0.2, hit: 0.27, end: 0.6 }); // çekicin kalkışı, inişi, toparlanışı (sn)
export const QUEUE = 5; // sırada bekleyebilecek vuruş
const STEP = 1 / 120, IDLE = 99;

export function createHammer() {
  let t = IDLE, wait = 0;
  return {
    /* Bir vuruş daha. Çekiç havadaysa sıraya girer. */
    strike() { if (t >= BLOW.end) t = 0; else wait = Math.min(QUEUE, wait + 1); },
    /* Zamanı ilerletir; bu adımda örse kaç kez değdiğini döndürür. Uzun kare ince adımlara bölünür ki hiçbir vuruş atlanmasın. */
    step(dt) {
      let hits = 0; for (let left = dt; left > 1e-6 && t < BLOW.end; left -= STEP) {
        const was = t; t += Math.min(STEP, left) * (1 + 0.42 * wait) * (wait && was >= BLOW.hit ? 1.7 : 1);
        if (was < BLOW.hit && t >= BLOW.hit) hits++; if (t >= BLOW.end) { if (wait) { wait--; t = 0; } else t = IDLE; }
      }
      return hits;
    },
    time: () => t, busy: () => t < BLOW.end, waiting: () => wait
  };
}
