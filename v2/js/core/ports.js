/* ============================================================================
 * ports.js — Kabuk ile çekirdek arasındaki sabit arayüzler. Çekirdek tarayıcıyı, kabuk oyun kurallarını bilmez;
 * ikisini yalnızca main.js tanır ve birbirine bağlar.
 * ==========================================================================*/

/* Çekirdeğin kabuktan istediği her şey. Kabuk içeriğe bakmaz: kayıt onun için kapalı bir pakettir.
 *   audio.play(ad)            sesi çalar; ad bir tarif adıdır, tanınmayan ad sessizce geçilir
 *   input.consume(hamle)      son 120 ms içindeki basış varsa bir kez true döner • hamle: ACTIONS
 *   input.held(hamle)         hamle basılı tutuluyor mu
 *   input.move()              { x, y }, uzunluğu en çok 1
 *   store.save(kayıt)         cihaza ve yedeğe yazar; yazıldıysa true
 *   log.write(tür, metin)     sınırlı günlüğe satır ekler
 * Grafik kalitesi burada bilerek yoktur: onu yalnızca çizim katmanı okur, kurallar kaliteye göre değişemez. */
export const PORTS = Object.freeze({
  audio: Object.freeze(['play']),
  input: Object.freeze(['consume', 'held', 'move']),
  store: Object.freeze(['save']),
  log: Object.freeze(['write'])
});
/* Çizim katmanının kabuktan okuduğu arayüz (Faz B). */
export const RENDER_PORTS = Object.freeze({ quality: Object.freeze(['profile', 'pixelRatio']) });
export const ACTIONS = Object.freeze(['vur', 'atil', 'don', 'ulti']);

export function assertPorts(ports, shape = PORTS) {
  for (const [name, methods] of Object.entries(shape)) {
    for (const m of methods) if (typeof ports?.[name]?.[m] !== 'function') throw new Error(`Eksik arayüz: ${name}.${m}`);
  }
}
/* Tarayıcısız çalışma (birim testi, denge simülasyonu) için hiçbir şey yapmayan arayüzler. */
export function silentPorts() {
  return {
    audio: { play() {} },
    input: { consume: () => false, held: () => false, move: () => ({ x: 0, y: 0 }) },
    store: { save: () => true },
    log: { write() {} }
  };
}
