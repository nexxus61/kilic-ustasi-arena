/* ============================================================================
 * tests/v2.paket.mjs — Hikâye paketinin JSON dosyalarından tarayıcının okuduğu tek modülü üretir.
 * Çalıştırma: node tests/v2.paket.mjs > v2/data/story/paket.js   (JSON değişince; iki taraf aynı değilse tests/v2.anlati.test.mjs düşer.)
 * JSON'u tarayıcı kendisi okumaz: v2'de fetch yalnızca kapınındır, JSON modülünü de eski iOS açamaz.
 * ==========================================================================*/
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const PACK = { BOSS_LINES: 'boss-lines', BANTER: 'lobby-banter', SHARD_TEXTS: 'memories', SCENARIOS: 'scenes', UI: 'ui-and-systems' };
export const readPack = name => JSON.parse(readFileSync(new URL(`../v2/data/story/${name}.json`, import.meta.url), 'utf8'));
export const packText = () => `/* paket.js — Hikâye paketi. Elle yazılmaz: metin yanındaki JSON dosyalarındadır, bu dosyayı tests/v2.paket.mjs üretir. */\n${Object.entries(PACK).map(([key, name]) => `export const ${key} = ${JSON.stringify(readPack(name), null, 1)};\n`).join('')}`;
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.stdout.write(packText());
