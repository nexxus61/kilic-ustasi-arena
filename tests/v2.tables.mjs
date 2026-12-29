/* ============================================================================
 * tests/v2.tables.mjs — v2/ARCHITECTURE.md içindeki tabloları kontratın kendisinden üretir.
 * Belgeyi yenilemek için: node tests/v2.tables.mjs   (v2.contract.test.mjs belge ile kodun aynı olduğunu denetler.)
 * ==========================================================================*/
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CORE, EVENTS, HEALING, SAFE_POINTS, STATS, SYSTEMS, WORLD, systemOf } from '../v2/js/core/contract.js';
import { hardCap, powerIndex, resolveStats } from '../v2/js/core/stats.js';
import { difficulty, powerBudget, skillDemand } from '../v2/js/core/progression.js';

export const DOC = new URL('../v2/ARCHITECTURE.md', import.meta.url);
const num = (n, digits = 2) => n.toLocaleString('tr-TR', { maximumFractionDigits: digits, useGrouping: false });
const fixed = n => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');
const code = list => list.map(x => `\`${x}\``).join(', ') || '–';
const nameOf = id => (id === CORE ? 'Çekirdek' : systemOf(id).ad);
const WALLET = { kazanir: 'kazanır', harcar: 'harcar', ikisi: 'kazanır ve harcar' };
const LAYER = { kalici: 'Kalıcı', gecici: 'Geçici' };

export const permanentAll = Object.fromEntries(SYSTEMS.filter(s => s.katman === 'kalici').map(s => [s.id, s.stat]));

export const TABLES = {
  sistemler: () => table(['#', 'Sistem', 'Tek görevi', 'Katman', 'Dokunabildiği statlar (en çok katkı)', 'Dünya değerleri', 'İyileşme payı', 'Altın', 'Özel yasağı'],
    SYSTEMS.map((s, i) => [i + 1, `**${s.ad}** \`${s.id}\``, s.rol, LAYER[s.katman] || '–',
      Object.entries(s.stat).map(([k, v]) => `\`${k}\` ${num(v)}`).join(', ') || '**hiçbiri**', code(s.dunya),
      s.iyilesme ? `%${num(s.iyilesme * 100)}` : '**yok**', WALLET[s.cuzdan] || '–', s.yasak])),
  statlar: () => table(['Stat', 'Anlamı', 'Taban', 'Birleşme', 'Kalıcı tavan', 'Geçici tavan', 'Sert tavan', 'Kalıcı pay sahipleri', 'Geçici pay sahipleri'],
    Object.entries(STATS).map(([key, st]) => {
      const owners = layer => SYSTEMS.filter(s => s.katman === layer && s.stat[key]).map(s => `${s.ad} ${num(s.stat[key])}`).join(', ') || '–';
      return [`\`${key}\``, st.ad, num(st.taban), st.tur === 'carpan' ? 'taban × (1+K) × (1+G)' : 'taban + K + G', num(st.kalici), num(st.gecici), `**${num(hardCap(key), 3)}**`, owners('kalici'), owners('gecici')];
    })),
  dunya: () => table(['Değer', 'Anlamı', 'En az', 'En çok', 'Belirleyebilen'],
    Object.entries(WORLD).map(([key, w]) => [`\`${key}\``, w.ad, num(w.min), num(w.max), w.sahip.map(nameOf).join(', ')])),
  egri: () => table(['Bölüm', 'Zorluk Z', 'Kalıcı güç tavanı G', 'Tam yatırımın gerçek gücü', 'İstenen beceri Z / G'],
    [1, 50, 100, 200, 400, 500, 550, 700, 850, 1000].map(n => [n, fixed(difficulty(n)), fixed(powerBudget(n)), fixed(powerIndex(resolveStats(permanentAll, n).stats)), fixed(skillDemand(n))])),
  iyilesme: () => table(['Oda türü', 'Bütün kaynakların toplam tavanı (maks. canın oranı)'],
    Object.entries(HEALING.tavan).map(([kind, v]) => [`\`${kind}\``, `%${num(v * 100)}`])),
  olaylar: () => table(['Olay', 'Ne zaman', 'Yükü', 'Yayınlayan', 'Dinleyebilen sistemler', 'Kayıt anı'],
    Object.entries(EVENTS).map(([name, ev]) => [`\`${name}\``, ev.aciklama, code(ev.alanlar), ev.yayan.map(nameOf).join(', '),
      SYSTEMS.filter(s => s.dinler.includes(name)).map(s => s.ad).join(', ') || '–', SAFE_POINTS.includes(name) ? 'evet' : '']))
};

/* <!-- tablo:ad --> … <!-- /tablo --> arasını üretilmiş tabloyla değiştirir. */
export function renderDoc(text) {
  return text.replace(/<!-- tablo:(\w+) -->[\s\S]*?<!-- \/tablo -->/g, (_, name) => `<!-- tablo:${name} -->\n${TABLES[name]()}\n<!-- /tablo -->`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(DOC, renderDoc(readFileSync(DOC, 'utf8')));
  console.log('v2/ARCHITECTURE.md tabloları yenilendi.');
}
