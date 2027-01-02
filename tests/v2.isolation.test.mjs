/* ============================================================================
 * tests/v2.isolation.test.mjs — v2/ klasörünün v1'den tam ayrı olduğunu denetler.
 * Çalıştırma: node --test   (Ağa çıkmaz; v2/ içindeki bütün dosyaları tarar.)
 * ==========================================================================*/
import './v2.turkce.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url), v2 = new URL('v2/', root);
const walk = dir => readdirSync(new URL(dir, v2), { withFileTypes: true })
  .flatMap(e => (e.isDirectory() ? walk(`${dir}${e.name}/`) : [`${dir}${e.name}`]));
const files = walk('');
const read = file => readFileSync(new URL(file, v2), 'utf8');
const code = files.filter(f => /\.(js|css|html)$/.test(f));
/* Yorumlar kuralı anlatır, uygulamaz. Dize içindeki `https://` yorum sayılmaz. */
const bare = file => read(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const GATE = 'js/shell/gate.js', SESSION = 'kilic_ustasi_auth_v1';

/* Bir dosyanın yüklediği her adres: import, href, src, url(), register(). */
function references(file) {
  const text = bare(file);
  const patterns = [/\bfrom\s*['"]([^'"]+)['"]/g, /\bimport\s*\(?\s*['"]([^'"]+)['"]/g, /\b(?:href|src)=["']([^"']+)["']/g, /url\(\s*['"]?([^'")]+)['"]?\s*\)/g, /new URL\(\s*['"]([^'"]+)['"]/g];
  return patterns.flatMap(re => [...text.matchAll(re)].map(m => m[1]));
}

test('klasör beklenen dosyaları içeriyor', () => {
  for (const f of ['index.html', 'sw.js', 'ARCHITECTURE.md', 'STORY.md', 'js/main.js', 'js/lobby.js', 'js/workshop.js', 'js/settings.js', 'js/fight.js', 'js/practice.js', 'js/lore.js', 'js/atlas-room.js', 'js/atlas-scenes.js', 'js/atlas-admin.js', 'js/atlas/admin.js', 'js/atlas/calls.js', 'css/shell.css', 'css/menu.css', 'css/fight.css', 'css/atlas.css', 'css/admin.css', 'fonts/grenze.woff2', 'fonts/grenze-gotisch.woff2', 'fonts/OFL.txt']) assert.ok(files.includes(f), f);
});

test('(a) hiçbir dosya v2/ dışından kod, stil veya görsel almaz', () => {
  for (const file of code) {
    assert.doesNotMatch(bare(file), /\.\.\/(js|css|icons)\//, `${file} v1 klasörüne uzanıyor`);
    for (const ref of references(file)) {
      if (ref === '../' || /^(data:|#)/.test(ref)) continue; // "v1.3.4'e Dön" bağlantısı
      const target = new URL(ref, ref === 'sw.js' ? v2 : new URL(file, v2)); // service worker kapsam adresine göre çözülür
      assert.ok(target.href.startsWith(v2.href), `${file} → ${ref}`);
      assert.ok(existsSync(target), `${file} → ${ref} yok`);
    }
  }
});

test('(b) v1 anahtar ve önbellek adları hiçbir dosyada geçmez; tek istisna kapının okuduğu oturum anahtarı', () => {
  for (const file of files) {
    const text = file === GATE ? read(file).replaceAll(SESSION, '') : read(file);
    for (const name of [/kilic_ustasi/i, /kilic-ustasi-/i, /KilicUstasi/i, /KUA_SAVE/]) assert.doesNotMatch(text, name, `${file}: ${name}`);
  }
  assert.equal(bare(GATE).split(SESSION).length, 2, 'oturum anahtarı tek yerde tanımlı');
});

test('(b) kapı localStorage\'a yazmaz; v2\'de yazan tek modül kua2_ önekini denetleyen store.js\'tir', () => {
  assert.doesNotMatch(bare(GATE), /setItem|removeItem|\.clear\(/);
  for (const file of code) {
    const text = bare(file);
    if (file !== 'js/shell/store.js') assert.doesNotMatch(text, /\.setItem\(/, file);
    if (file !== 'js/shell/traces.js') assert.doesNotMatch(text, /removeItem\(|deleteDatabase\(|unregister\(/, file);
    if (file !== 'js/shell/traces.js' && file !== 'sw.js') assert.doesNotMatch(text, /caches\.delete\(/, file);
    assert.doesNotMatch(text, /(localStorage|storage)\.clear\(/, file);
    assert.doesNotMatch(text, /sessionStorage|document\.cookie/, file);
  }
});

test('(b) bütün depolama adları kua2 önekiyle başlar', async () => {
  const c = await import('../v2/js/shell/config.js');
  for (const key of [c.LOCAL_PREFIX, c.SAVE_KEY, c.BROKEN_KEY, c.SETTINGS_KEY, c.VAULT_KEY, c.DB_NAME]) assert.ok(key.startsWith('kua2_'), key);
  assert.equal(c.CACHE_PREFIX, 'kua2-cache-');
  assert.equal(read('sw.js').match(/const PREFIX = '([^']+)'/)[1], c.CACHE_PREFIX);
  assert.match(read('sw.js'), /const CACHE = `\$\{PREFIX\}v\d+`/);
});

test('(c) sunucuya yazan hiçbir çağrı yok: yalnızca iki GET adresi', () => {
  const all = code.map(bare).join('\n');
  assert.doesNotMatch(all, /player_saves|leaderboard/);
  assert.doesNotMatch(all, /['"`](POST|PUT|PATCH|DELETE)['"`]/);
  assert.doesNotMatch(all, /supabase-js|createClient|refresh_token|grant_type|signIn|signOut|sendBeacon|XMLHttpRequest|WebSocket/);
  assert.deepEqual([...all.matchAll(/\/(?:rest|auth)\/v1\/[a-z_/]*/g)].map(m => m[0]).sort(), ['/auth/v1/user', '/rest/v1/profiles']);
  assert.deepEqual(code.filter(f => /SUPABASE_URL/.test(bare(f))).sort(), ['js/shell/config.js', GATE]);
  assert.deepEqual(code.filter(f => /\bfetch\(/.test(bare(f))).sort(), [GATE, 'sw.js']);
});

test('çekirdek tarayıcıyı, kabuk çekirdeği bilmez; çizim kabuğu bilmez; hepsini yalnızca js/ kökündeki dosyalar bağlar', () => {
  for (const file of files.filter(f => f.startsWith('js/core/'))) {
    for (const ref of references(file)) assert.match(ref, file === 'js/core/i18n.js' ? /^\.\.\/\.\.\/data\/i18n\/sozluk\.js$/ : /^\.\/[\w-]+\.js$/, `${file} → ${ref}`);
    assert.doesNotMatch(bare(file), /\b(document|window|navigator|localStorage|indexedDB|caches|performance|setTimeout|setInterval|requestAnimationFrame|Date|Math\.random)\b/, file);
  }
  for (const file of files.filter(f => f.startsWith('js/view/'))) {
    for (const ref of references(file)) assert.match(ref, /^(\.\/|\.\.\/core\/)[\w-]+\.js$/, `${file} → ${ref}`);
    assert.doesNotMatch(bare(file), /shadowBlur|\.filter\s*=/, `${file}: kare başına pahalı çizim`);
  }
  for (const file of files.filter(f => f.startsWith('js/atlas/'))) {
    for (const ref of references(file)) assert.match(ref, /^(\.\/[\w-]+|\.\.\/core\/[\w-]+|\.\.\/view\/reactions|\.\.\/\.\.\/data\/i18n\/(motor|islev-en))\.js$/, `${file} → ${ref}`);
    assert.doesNotMatch(bare(file), /\b(document|navigator|localStorage|indexedDB|caches|performance|setTimeout|setInterval|requestAnimationFrame|Date|Math\.random)\b/, file);
  }
  assert.deepEqual(files.filter(f => /^js\/[\w-]+\.js$/.test(f)).sort(), ['js/ads-room.js', 'js/arsenal.js', 'js/atlas-admin.js', 'js/atlas-room.js', 'js/atlas-scenes.js', 'js/atlas-show.js', 'js/atlas-story.js', 'js/director.js', 'js/duel-room.js', 'js/endless-room.js', 'js/fight.js', 'js/fitting.js', 'js/lines.js', 'js/lobby.js', 'js/loops.js', 'js/lore.js', 'js/main.js', 'js/market.js', 'js/practice.js', 'js/profile-room.js', 'js/purse.js', 'js/quests.js', 'js/refuge.js', 'js/scenes.js', 'js/settings.js', 'js/showroom.js', 'js/wardrobe.js', 'js/workshop.js']);
  for (const file of files.filter(f => f.startsWith('js/shell/'))) {
    for (const ref of references(file)) assert.match(ref, /^(\.\/[\w-]+\.js|\.\.\/core\/i18n\.js|sw\.js|\.\.\/|#\w+)$/, `${file} → ${ref}`);
  }
});

test('v1 tarafı: önbellek adı ilerledi, v2 listeye girmedi, düğme aynı pencerede açar', () => {
  const sw = readFileSync(new URL('sw.js', root), 'utf8'), admin = readFileSync(new URL('js/admin.js', root), 'utf8');
  assert.ok(Number(sw.match(/'kilic-ustasi-v(\d+)'/)[1]) >= 16);
  assert.doesNotMatch(sw.match(/const ASSETS = \[([\s\S]*?)\];/)[1], /v2/);
  assert.match(admin, /v2 Test Sürümüne Gir/);
  assert.match(admin, /location\.assign\('\.\/v2\/'\)/);
});
