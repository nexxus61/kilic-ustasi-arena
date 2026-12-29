/* ============================================================================
 * event-bus.js — Sistemlerin birbirini tanımadan haberleştiği olay veriyolu.
 * Kimin neyi dinleyip yayınlayabileceği contract.js'tedir. Dinleme izni bağlanırken denetlenir ve hata fırlatır (kod hatası
 * hemen görünsün); savaş sırasındaki her sorun ise yutulup onProblem'e bildirilir (oyun düşmesin).
 * ==========================================================================*/
import { EVENTS, SYSTEM_IDS, CORE, SHELL, systemOf } from './contract.js';

/* Teslim sırası bağlanma sırasına değil kontrata bağlıdır: aynı savaş her zaman aynı sonucu versin. */
const ORDER = [CORE, ...SYSTEM_IDS, SHELL];
const MAX_CHAIN = 64; // bir olayın zincirleme doğurabileceği olay sayısı: iki sistem birbirini sonsuza dek tetikleyemez

export function createBus({ onProblem = () => {} } = {}) {
  const listeners = new Map(Object.keys(EVENTS).map(name => [name, []])); // olay → [{ rank, fn, id }]
  const queue = [];
  let running = false;

  function mayListen(actor, name) { return actor === CORE || actor === SHELL || !!systemOf(actor)?.dinler.includes(name); }

  function on(actor, name, fn) {
    if (!listeners.has(name)) throw new Error(`Tanınmayan olay: ${name}`);
    if (!mayListen(actor, name)) throw new Error(`${actor}, ${name} olayını dinleyemez (contract.js → dinler)`);
    const entry = { rank: ORDER.indexOf(actor), fn, id: actor };
    /* Yeni liste kurulur: teslim sürerken eklenen veya çıkan dinleyici o turu bozmaz. */
    const place = list => { const i = list.findIndex(l => l.rank > entry.rank); return i < 0 ? [...list, entry] : [...list.slice(0, i), entry, ...list.slice(i)]; };
    listeners.set(name, place(listeners.get(name)));
    return () => listeners.set(name, listeners.get(name).filter(l => l !== entry));
  }

  /* Yayınlandıysa true. İç içe yayın sıraya girer: her dinleyici olayları aynı sırada görür. */
  function emit(actor, name, data = {}) {
    const ev = EVENTS[name];
    if (!ev) { onProblem(`Tanınmayan olay: ${name}`); return false; }
    if (!ev.yayan.includes(actor)) { onProblem(`${actor}, ${name} olayını yayınlayamaz`); return false; }
    const missing = ev.alanlar.filter(k => data[k] === undefined);
    if (missing.length) { onProblem(`${name}: eksik alan ${missing.join(', ')}`); return false; }
    queue.push({ name, data: Object.freeze({ ...data }) });
    if (running) return true;
    running = true;
    try {
      for (let n = 0; queue.length; n++) {
        if (n >= MAX_CHAIN) { onProblem(`${name}: olay zinciri ${MAX_CHAIN} adımda kesildi`); queue.length = 0; break; }
        const next = queue.shift();
        for (const l of listeners.get(next.name)) {
          try { l.fn(next.data, next.name); } catch (err) { onProblem(`${l.id} / ${next.name}: ${err?.message || err}`); }
        }
      }
    } finally { running = false; }
    return true;
  }
  return { on, emit };
}
