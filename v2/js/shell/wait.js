/* ============================================================================
 * wait.js — Süreli bekleme. Tarayıcı bazı isteklere hiç yanıt vermeyebilir (kilitli veritabanı, askıdaki service worker):
 * açılış yolundaki hiçbir adım süresiz beklenmez.
 * ==========================================================================*/
/* İşin sonucu; `ms` içinde gelmezse `late`. Asıl iş iptal edilmez, arkada sürer. */
export function within(work, ms, late) {
  let timer;
  const limit = new Promise(resolve => { timer = setTimeout(() => resolve(late), ms); });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}
