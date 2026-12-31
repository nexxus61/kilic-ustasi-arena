/* ============================================================================
 * tests/v2.source.mjs — v2'nin kaynak kodundan işlev listesini ve kimin kimi çağırdığını çıkarır (test değildir).
 * Motor Odası'nın işlev ağı (v2/js/atlas/calls.js) bununla karşılaştırılır; elle tutulan liste koddan ayrılamaz.
 * Ağı yenilemek için: node tests/v2.source.mjs > v2/js/atlas/calls.js
 * ==========================================================================*/
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../v2/js/', import.meta.url);
export const FILES = ['core/', 'view/', '', 'shell/'].flatMap(d => readdirSync(new URL(d, root)).filter(f => f.endsWith('.js') && !/^atlas/.test(f)).sort().map(f => d + f));
/* Veri tablolarının küçük işlevleri: her biri tek satırlık bir değerdir, işlev sayılmaz. */
const TABLES = ['SOUND', 'ON', 'DEMOS', 'MEET', 'PARTS', 'MASTERY', 'IDLE', 'SHOWS', 'BOONS', 'SWING', 'DEFAULTS', 'AXES', 'SHOTS', 'RECIPES'];
/* Kural tabloları: her satırı bir kuraldır ve ağda yer alır; kuralın dinlediği olaylar o satırın parçası sayılır. */
const RULE_TABLES = ['HOOKS'];
/* Nesne üzerinden çağrılan işlevler hangi dosyada? Her dosyada aynı adla anılırlar; `screen` bunlardan değildir, çağıranın kapsamından bulunur (screenOf). */
const HANDLES = { audio: 'audio', quality: 'quality', feel: 'feel', input: 'input', store: 'store', settings: 'store', log: 'store', scene: 'scene', fx: 'effects', camera: 'camera', director: 'director', music: 'music', lobby: 'lobby', shop: 'workshop', arms: 'arsenal', back: 'back', home: 'home-screen', road: 'road-screen', panel: 'settings', mirror: 'duel-room', closet: 'wardrobe', quests: 'quests', vitrine: 'showroom', market: 'market', ads: 'ads-room', profile: 'profile-room', band: 'feat-band'
};
const SHORT = 60; // bundan kısa iç ok işlevi, işlev sayılmaz
/* Yalnızca sözlükten bir söz veren ok işlevi ve okunurken hesaplanan alan (get) işlev sayılmaz: onlar sözün kendisidir. */
const SAYS = /^[\w$]+\s*[:=]\s*\(?[\w$, ]*\)?\s*=>\s*(?:\(\{\s*ad:\s*)?txt\([^]*\)$/;
const WORDS = new Set(['if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'typeof', 'await', 'new', 'of', 'in', 'super', 'do', 'else']);
/* Yerinde yazılmış küçük geri çağrılar: içini saran işlevin parçası sayılır. */
const INLINE = new Set(['workshop.run', 'practice.held', 'practice.consume', 'lobby.onSound', 'lobby.onPick', 'fight.play', 'scenes.kit', 'showroom.kit', 'ui.onerror']);

/* Yorum, metin ve desenlerin içi boşlukla dolar; konumlar değişmez. Şablon metnin ${…} bölümü kalır. */
export function blank(src) {
  const out = [...src]; let i = 0;
  const wipe = (a, b) => { for (let k = a; k < b; k++) if (out[k] !== '\n') out[k] = ' '; };
  function code(stop) {
    let depth = 0;
    for (; i < src.length; i++) {
      const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') { const e = src.indexOf('\n', i); const end = e < 0 ? src.length : e; wipe(i, end); i = end - 1; }
      else if (c === '/' && d === '*') { const end = src.indexOf('*/', i) + 2; wipe(i, end); i = end - 1; }
      else if (c === '"' || c === "'") { let k = i + 1; while (src[k] !== c) k += src[k] === '\\' ? 2 : 1; wipe(i + 1, k); i = k; }
      else if (c === '`') { i++; template(); }
      else if (c === '/' && /(^|[(,=:[!&|?{};\n]|return|=>)\s*$/.test(src.slice(Math.max(0, i - 12), i))) { let k = i + 1, set = false; while (src[k] !== '/' || set) { if (src[k] === '\\') k++; else if (src[k] === '[') set = true; else if (src[k] === ']') set = false; k++; } wipe(i + 1, k); i = k; }
      else if (c === '{') depth++;
      else if (c === '}') { if (stop && !depth) return; depth--; }
    }
  }
  function template() { let from = i; for (; src[i] !== '`'; i++) { if (src[i] === '\\') { i++; continue; } if (src[i] === '$' && src[i + 1] === '{') { wipe(from, i); i += 2; code(true); from = i + 1; } } wipe(from, i); }
  code(false);
  return out.join('');
}
const PAIR = { '(': ')', '{': '}', '[': ']' };
function close(t, i) { const open = t[i], end = PAIR[open]; let depth = 0; for (; i < t.length; i++) { if (t[i] === open) depth++; else if (t[i] === end && !--depth) return i + 1; } return t.length; }
/* Ok işlevinin gövdesi: { … } veya ilk ayrılan virgüle kadar. */
function bodyEnd(t, i) { while (/\s/.test(t[i])) i++; if (t[i] === '{') return close(t, i); for (; i < t.length; i++) { if (PAIR[t[i]]) { i = close(t, i) - 1; continue; } if (',;)}]'.includes(t[i])) return i; } return i; }
const arrow = (t, i) => { const m = /^\s*(async\s+)?/.exec(t.slice(i))[0].length; i += m; const e = t[i] === '(' ? close(t, i) : i + (/^[\w$]+/.exec(t.slice(i, i + 40))?.[0].length || 0); const a = /^\s*=>/.exec(t.slice(e, e + 12)); return a && e > i ? bodyEnd(t, e + a[0].length) : 0; };

/* İşlevin kendi adları: parametreler ile const / let bildirimleri. */
function localsOf(own) {
  const names = new Set(), take = p => { for (const m of p.matchAll(/([A-Za-z_$][\w$]*)(?![\w$])(?!\s*:)/g)) if (!/[=.]\s*$/.test(p.slice(0, m.index))) names.add(m[1]); };
  const pattern = i => { while (/\s/.test(own[i])) i++; const e = PAIR[own[i]] ? close(own, i) : i + (/^[\w$]*/.exec(own.slice(i, i + 60))[0].length || 1); take(own.slice(i, e)); return e; };
  const head = /^\s*[=:]?\s*(?:async\s+)?/.exec(own)[0].length; pattern(head);
  for (const m of own.matchAll(/(?<![\w$.])(?:const|let|var)\s+/g)) for (let i = m.index + m[0].length; ;) {
    i = pattern(i); while (/\s/.test(own[i])) i++;
    if (own[i] === '=') { i++; while (i < own.length && !',;)}]'.includes(own[i])) i = PAIR[own[i]] ? close(own, i) : i + 1; }
    if (own[i] !== ',') break; i++;
  }
  return names;
}

function functionsIn(t, base) {
  const list = [], add = (name, from, to, table = '', full = false) => { if (to > from) list.push({ name, from, to, table, full }); };
  for (const m of t.matchAll(/\bfunction\s+([\w$]+)\s*\(/g)) { const p = close(t, m.index + m[0].length - 1); add(m[1], m.index, close(t, t.indexOf('{', p)), '', true); }
  for (const m of t.matchAll(/(?<=[\s,({])([\w$]+)\s*=(?![=>])/g)) add(m[1], m.index, arrow(t, m.index + m[0].length));
  for (const m of t.matchAll(/(?<=[\s,{(])([\w$]+)\s*:/g)) add(m[1], m.index, arrow(t, m.index + m[0].length), '?');
  for (const m of t.matchAll(/(?<=[\s,{])(?<!function\s)([\w$]+)\s*\(/g)) { if (WORDS.has(m[1])) continue; const p = close(t, m.index + m[0].length - 1), b = /^\s*\{/.exec(t.slice(p, p + 6)); if (b) add(m[1], m.index, close(t, p + b[0].length - 1), '?'); }
  const tables = [...t.matchAll(/\bconst\s+([A-Z][A-Z_]*)\s*=\s*(?:Object\.freeze\(\s*)?\{/g)].map(m => ({ name: m[1], from: m.index, to: close(t, m.index + m[0].length - 1) }));
  list.sort((a, b) => a.from - b.from || b.to - a.to);
  const kept = [];
  for (const f of list) {
    if (f.name !== 'txt' && SAYS.test(t.slice(f.from, f.to)) || /\bget\s+$/.test(t.slice(Math.max(0, f.from - 8), f.from))) continue;
    const own = tables.find(x => x.from < f.from && f.to <= x.to), up = kept.filter(k => k.from < f.from && f.to <= k.to).at(-1);
    if (own && TABLES.includes(own.name) && !(up && up.from > own.from)) continue;
    if (own && RULE_TABLES.includes(own.name)) { if (!(up && up.from > own.from)) kept.push({ ...f, up, own: own.name }); continue; }
    if (!f.full && (up || own || f.table) && f.to - f.from < SHORT) continue;
    if (f.table && (INLINE.has(`${base}.${f.name}`) || !up && !own)) continue;
    kept.push({ ...f, up, own: own && !(up && up.from > own.from) ? own.name : '' });
  }
  return kept;
}

/* `screen` hangi ekran? İşlevin kendisinden dışarı doğru ilk `screen = showX(` satırı söyler: aynı dosyada iki ekran açan iki işlev karışmaz. */
function screenOf(t, f, imports) {
  for (let k = f; ; k = k.up) { const text = k ? t.slice(k.from, k.to) : t, found = [...text.matchAll(/(?<![\w$.])screen\s*=\s*([\w$]+)\(/g)].map(m => imports[m[1]]?.split('.')[0]).filter(Boolean); if (found.length || !k) return [...new Set(found)]; }
}

const TEXTS = {}, RAW = {};
/* İşlevin kendi metni: yorum ve metinler boş, içindeki başka işlevlerin gövdesi boş. rawOf: dosyada nasıl yazıldıysa öyle. */
export const textOf = id => TEXTS[id];
export const rawOf = id => RAW[id];
/* Dönen: [{ id, file, name, calls }] — kaynaktaki sırayla. */
export function readGraph() {
  const all = [], byFile = {}, base = f => f.split('/').at(-1).slice(0, -3);
  for (const file of FILES) {
    const src = readFileSync(new URL(file, root), 'utf8'), t = blank(src), b = base(file), list = functionsIn(t, b);
    /* Kimlik: dosyada tek kalana kadar saran işlevin adı başa eklenir. */
    const path = f => [...(f.up ? path(f.up) : f.own ? [f.own] : []), f.name], paths = list.map(path);
    list.forEach((f, i) => { let n = 1; const cut = p => p.slice(-n).join('.'); while (n < paths[i].length && paths.filter(p => cut(p) === cut(paths[i])).length > 1) n++; f.id = `${b}.${cut(paths[i])}`; });
    const imports = {}; for (const m of t.matchAll(/import\s*\{([^}]*)\}\s*from\s*'/g)) { const path = /'([^']+)'/.exec(src.slice(m.index + m[0].length - 1))[1]; for (const n of m[1].split(',')) { const [from, to = from] = n.trim().split(/\s+as\s+/); if (from) imports[to] = `${base(path)}.${from}`; } }
    for (const f of list) RAW[f.id] = src.slice(f.from, f.to);
    byFile[b] = { t, list, imports, b }; all.push(...list.map(f => ({ id: f.id, file, name: f.name })));
  }
  const ids = new Set(all.map(f => f.id)), calls = {};
  for (const { t, list, imports, b } of Object.values(byFile)) for (const f of list) {
    const inner = list.filter(k => k !== f && k.from >= f.from && k.to <= f.to), found = new Set(); let text = t.slice(f.from, f.to);
    for (const k of inner) text = text.slice(0, k.from - f.from) + text.slice(k.from - f.from, k.to - f.from).replace(/[^\n]/g, ' ') + text.slice(k.to - f.from);
    const head = text.slice(0, f.name.length + 12).indexOf(f.name) + f.name.length, own = text.slice(Math.max(0, head)); TEXTS[f.id] = calls[f.id] ? `${TEXTS[f.id]}\n${own}` : own;
    const hidden = localsOf(own); // aynı adı taşıyan yerel değişken işlevi gizler
    for (const m of own.matchAll(/(?<![\w$.])(\.\.\.)?([A-Za-z_$][\w$]*)(?![\w$])/g)) {
      const name = m[2]; if (/^\s*:/.test(own.slice(m.index + m[0].length, m.index + m[0].length + 4)) && /[{,]\s*$/.test(own.slice(0, m.index))) continue; if (/^\s*=(?![=>])/.test(own.slice(m.index + m[0].length, m.index + m[0].length + 4))) continue;
      const local = list.filter(k => k.name === name && k !== f && !k.table && (!k.up || k.up === f || contains(k.up, f))).sort((x, y) => depth(y) - depth(x))[0];
      const id = local ? local.id : imports[name]; if (id && ids.has(id) && (local?.up === f || !hidden.has(name))) found.add(id);
    }
    for (const m of own.matchAll(/(?<![\w$])([A-Za-z_$][\w$]*)\??\.(?:fight\(\)\??\.)?([\w$]+)/g)) {
      const at = m[1] === 'screen' ? screenOf(t, f, imports) : [HANDLES[m[1]]].filter(x => x && (x !== b || m[1] === 'camera'));
      for (const x of /fight\(\)/.test(m[0]) && at.length ? ['fight'] : at) for (const id of ids) if (id === `${x}.${m[2]}` || (id.startsWith(`${x}.create`) || id.startsWith(`${x}.show`) || id.startsWith(`${x}.open`)) && id.endsWith(`.${m[2]}`) && id.split('.').length === 3) found.add(id);
    }
    for (const m of own.matchAll(/\b([A-Z][A-Z_]+)(?:\[|\.([\w$]+)\()/g)) for (const k of list) if (k.own === m[1] && (!m[2] || k.name === m[2])) found.add(k.id);
    found.delete(f.id); calls[f.id] = [...new Set([...(calls[f.id] || []), ...found])];
  }
  function contains(a, b) { return a.from <= b.from && b.to <= a.to; }
  function depth(k) { let n = 0; for (let u = k.up; u; u = u.up) n++; return n; }
  /* Tablonun her satırında aynı adla duran iş (her giysinin göğsü, her rolün başı) tek işlevdir: çağrıları birleşir. */
  return all.filter((f, i) => all.findIndex(x => x.id === f.id) === i).map(f => ({ ...f, calls: calls[f.id] }));
}

export function writeCalls(graph = readGraph()) {
  const files = FILES.map(file => { const list = graph.filter(f => f.file === file); return list.length ? `  '${file}': {\n${list.map(f => `    '${f.id}': '${f.calls.join(' ')}'`).join(',\n')}\n  }` : ''; }).filter(Boolean);
  return `/* ============================================================================
 * calls.js — v2'nin işlev ağı: hangi işlev hangilerini çağırır. Koddan çıkarılır, elle yazılmaz:
 * node tests/v2.source.mjs > v2/js/atlas/calls.js   (tests/v2.motor.test.mjs koddan ayrıldığını yakalar)
 * ==========================================================================*/
export const CALLS = Object.freeze({\n${files.join(',\n')}\n});\n`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) process.stdout.write(writeCalls());
