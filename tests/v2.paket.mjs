/* ============================================================================
 * tests/v2.paket.mjs — Hikâye paketinin ve sözlüklerin JSON dosyalarından tarayıcının okuduğu modülleri üretir.
 * Çalıştırma: node tests/v2.paket.mjs   (JSON değişince; iki taraf aynı değilse tests/v2.anlati.test.mjs ve tests/v2.dil.test.mjs düşer.)
 * JSON'u tarayıcı kendisi okumaz: v2'de fetch yalnızca kapınındır, JSON modülünü de eski iOS açamaz.
 * ==========================================================================*/
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const PACK = { BOSS_LINES: 'boss-lines', BANTER: 'lobby-banter', SHARD_TEXTS: 'memories', SCENARIOS: 'scenes', UI: 'ui-and-systems' };
const at = path => new URL(`../v2/data/${path}`, import.meta.url), json = path => JSON.parse(readFileSync(at(path), 'utf8'));
export const readPack = (name, lang = 'tr') => json(`story/${lang === 'tr' ? '' : `${lang}/`}${name}.json`);
export const readWords = (lang, name = '') => json(`i18n/${name && `${name}.`}${lang}.json`);
export const packText = (lang = 'tr') => `/* ${lang === 'tr' ? 'paket' : `paket-${lang}`}.js — Hikâye paketi. Elle yazılmaz: metin ${lang === 'tr' ? 'yanındaki' : `${lang}/ altındaki`} JSON dosyalarındadır, bu dosyayı tests/v2.paket.mjs üretir. */\n${Object.entries(PACK).map(([key, name]) => `export const ${key} = ${JSON.stringify(readPack(name, lang), null, 1)};\n`).join('')}`;
/* name: '' oyunun sözlüğü, 'motor' Motor Odası'nınki */
export const wordsText = (name = '') => `/* ${name || 'sozluk'}.js — ${name ? 'Motor Odası\'nın sözlüğü' : 'Sözlük'}. Elle yazılmaz: sözler yanındaki ${name && `${name}.`}en.json ve ${name && `${name}.`}tr.json'dadır, bu dosyayı tests/v2.paket.mjs üretir. */\n${['en', 'tr'].map(id => `export const ${id.toUpperCase()} = ${JSON.stringify(readWords(id, name), null, 1)};\n`).join('')}`;
/* Motor Odası'nın işlev cümleleri: Türkçesi js/atlas/functions.js'te durur, İngilizcesi burada. */
export const bookText = () => `/* islev-en.js — İşlev cümlelerinin İngilizcesi. Elle yazılmaz: metin yanındaki islev.en.json'dadır, bu dosyayı tests/v2.paket.mjs üretir. */\nexport const BOOK_EN = ${JSON.stringify(json('i18n/islev.en.json'), null, 1)};\n`;
export const OUTPUT = { 'story/paket.js': () => packText(), 'story/paket-en.js': () => packText('en'), 'i18n/sozluk.js': () => wordsText(), 'i18n/motor.js': () => wordsText('motor'), 'i18n/islev-en.js': bookText };
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) for (const [path, make] of Object.entries(OUTPUT)) if (!process.argv[2] || path.includes(process.argv[2])) writeFileSync(at(path), make());
