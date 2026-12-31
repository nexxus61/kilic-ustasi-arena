/* ============================================================================
 * i18n.js — Oyunun dili: hangi dil açık, bir anahtarın sözü ne, sayılar nasıl yazılır. Tarayıcıyı bilmez: cihazın dil listesini kabuk verir.
 * Sözler data/i18n/ altındaki en.json ve tr.json'dadır; tarayıcı onlardan üretilen sozluk.js'i okur (tests/v2.paket.mjs).
 * Ana dil İngilizce'dir: eksik anahtar oyunda sessizce ona düşer, testte ise hemen yakalanır.
 * ==========================================================================*/
import { EN, TR } from '../../data/i18n/sozluk.js';

export const LANGS = Object.freeze(['en', 'tr']), HOME = 'en';
const WORDS = { en: { ...EN }, tr: { ...TR } }, LOCALE = { en: 'en-US', tr: 'tr-TR' }, heard = new Set();
let now = HOME, turn = 0; // turn: dil her değiştiğinde artar; saklanan tablolar buna bakıp yenilenir

export const isLang = id => LANGS.includes(id);
export const lang = () => now;
export const locale = () => LOCALE[now];
/* Oyuncunun seçimi cihazın dilinden önce gelir. list: cihazın dilleri, en sevileni başta; yalnızca birincisine bakılır. */
export function detect(chosen, list) {
  if (isLang(chosen)) return chosen;
  const first = Array.isArray(list) ? list.find(x => typeof x === 'string' && x) : '';
  return first && /^tr(?:[-_]|$)/i.test(first) ? 'tr' : HOME;
}
/* Dönen: dil gerçekten değişti mi */
export function setLang(id) {
  if (!isLang(id) || id === now) return false;
  now = id; turn++; for (const fn of [...heard]) fn(id);
  return true;
}
/* Dil değişince çağrılır. Dönen işlev dinlemeyi bırakır. */
export function onLang(fn) { heard.add(fn); return () => heard.delete(fn); }

/* Anahtarın sözü. {ad}: vars'taki değer • {ad|tekil|çoğul}: değer 1 ise tekili, değilse çoğulu */
export function txt(key, vars) {
  const text = WORDS[now][key] ?? WORDS[HOME][key] ?? key;
  return vars ? text.replace(/\{(\w+)(?:\|([^|{}]*)\|([^|{}]*))?\}/g, (all, k, one, many) => (!Object.hasOwn(vars, k) ? all : one === undefined ? String(vars[k]) : String(vars[k]) === '1' ? one : many)) : text;
}
export const known = (key, id = now) => Object.hasOwn(WORDS[id], key);
/* Motor Odası'nın sözleri ayrı iner: oyunun açılışını ağırlaştırmaz. */
export function addWords(id, words) { Object.assign(WORDS[id], words); }
/* Yüzde: Türkçede işaret önde durur, İngilizcede arkada. n yazılmaya hazır sayı veya metindir. */
export const percent = n => (now === 'tr' ? `%${n}` : `${n}%`);

/* Modül açılırken bir kez kurulan söz tablosu: dil değişince kendini yeniden kurar, okuyan bunu bilmez. */
export function live(make) {
  let made, at = -1; const it = () => { if (at !== turn) { made = make(); at = turn; } return made; }, list = Array.isArray(it());
  return new Proxy(list ? [] : {}, {
    get: (_, k) => it()[k], has: (_, k) => k in it(), ownKeys: () => Reflect.ownKeys(it()), set: () => false, deleteProperty: () => false, defineProperty: () => false,
    getOwnPropertyDescriptor(_, k) { const d = Reflect.getOwnPropertyDescriptor(it(), k); return d && { value: it()[k], enumerable: d.enumerable, writable: true, configurable: !(list && k === 'length') }; }
  });
}
