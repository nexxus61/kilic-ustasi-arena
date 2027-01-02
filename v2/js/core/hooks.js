/* ============================================================================
 * hooks.js — Kuralların olaylara bağlandığı tek yer. Rünler, tılsımlar ve ulti savaşın içine yama koymaz: neyi beklediğini
 * söyler (listen), savaş da her adımın sonunda o adımın haberlerini dağıtır (hear). Hiçbir modülü import etmez.
 * Çizimin okuduğu w.events ayrıdır: ekranın olayı ne zaman boşalttığı kuralı etkilemez.
 * ==========================================================================*/
const MOST = 240; // bir adımda dağıtılan en çok haber: birbirini doğuran kurallar sonsuza gidemez

/* table: { olay: (w, haber) => {} } */
export function listen(w, table) { for (const [type, fn] of Object.entries(table)) (w.hooks[type] ||= []).push(fn); }
/* Kuralın iki haber arasında aklında tuttuğu düz sayaç. Kapanışta değil dünyada durur ki savaşın anlık kopyası (moment.js) onu da taşısın. */
export const recall = (w, id, start) => (w.memo[id] ||= start);
/* Haber, onu bekleyen varsa saklanır (combat.js → tell). Dağıtırken doğan haber de aynı adımda duyulur. */
export function hear(w) {
  for (let i = 0; i < w.news.length && i < MOST; i++) for (const fn of w.hooks[w.news[i].type]) fn(w, w.news[i]);
  w.news.length = 0;
}
