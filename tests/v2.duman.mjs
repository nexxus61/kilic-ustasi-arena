/* ============================================================================
 * tests/v2.duman.mjs — Duman testi: v2'yi başsız tarayıcıda açar, kahraman seçer, bir oda oynar, Çırak düellosunu 20 sn sürdürür.
 * Birim testleri çizimi ve sayfa akışını görmez; konsola düşen tek hata burada testi kırar.
 * Çalıştırma: node tests/v2.duman.mjs   (Playwright ister; depoya paket girmez, bu yüzden adı .test.mjs değildir ve node --test onu koşmaz.)
 * Yetki sahtedir, sunucuya istek gitmez: Supabase yanıtları burada üretilir, başka her dış adres kesilir ve hata sayılır.
 * ==========================================================================*/
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { freshSave } from '../v2/js/core/save.js';
import { advanceStory, chooseHero, seeScene } from '../v2/js/core/story.js';

const { chromium } = createRequire(import.meta.url)('playwright'); // NODE_PATH'ten gelir
const ROOT = fileURLToPath(new URL('..', import.meta.url)), SUB = '/kilic-ustasi-arena/', DUEL_MS = 20000;
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

/* Oyun canlıda da bir alt dizinde yaşar: kökten başlayan adres burada da kırılır. */
const server = createServer(async (q, a) => {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), file = resolve(ROOT, path.slice(SUB.length).replace(/\/$|^$/, '/index.html').replace(/^\//, ''));
  try { if (!path.startsWith(SUB) || !file.startsWith(resolve(ROOT) + sep)) throw 0; const body = await readFile(file); a.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(body); }
  catch { a.writeHead(404); a.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch();

async function open(save = null, ready = '.camp .btn.primary') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' }), page = await ctx.newPage(), errors = []; page.setDefaultTimeout(15000);
  page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', e => errors.push(e.stack || String(e)));
  await ctx.route(url => url.origin !== base, r => {
    const url = r.request().url(); if (!/^https:\/\/[a-z]+\.supabase\.co\//.test(url)) { errors.push(`dış istek: ${url}`); return r.abort(); }
    const body = r.request().method() === 'OPTIONS' ? '' : JSON.stringify(url.includes('/auth/') ? { id: 'duman', is_anonymous: false } : [{ role: 'admin' }]);
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body });
  });
  await ctx.addInitScript(save => {
    localStorage.setItem('kilic_ustasi_auth_v1', JSON.stringify({ access_token: 'sahte', user: { id: 'duman' }, expires_at: Date.now() / 1000 + 9e4 }));
    if (save) localStorage.setItem('kua2_save', JSON.stringify({ damga: Date.now(), veri: save }));
  }, save);
  await page.goto(`${base}${SUB}v2/`); await page.waitForSelector(ready);
  return { page, saved: () => page.evaluate(() => JSON.parse(localStorage.getItem('kua2_save') || '{}').veri), async close(what) { assert.deepEqual(errors, [], `${what}: konsol hatası`); await ctx.close(); } };
}
/* VUR basılı; arada ATIL ve DÖN, yön her turda döner. Kart çıkarsa "Yeniden"e, yoksa ilk düğmesine basar. Beklenen olunca veya süre bitince döner. */
async function fight(page, done, most) {
  const WAY = ['KeyD', 'KeyS', 'KeyA', 'KeyW']; let cards = 0; const end = Date.now() + most;
  await page.keyboard.down('Space');
  for (let i = 0; Date.now() < end && !await done(); i++) {
    if (await page.locator('.sheet').count()) { await page.keyboard.up('Space'); await page.waitForTimeout(500); const again = page.locator('.sheet .btn', { hasText: 'Yeniden' }); await (await again.count() ? again : page.locator('.sheet .btn')).first().click().catch(() => {}); cards++; await page.waitForTimeout(200); await page.keyboard.down('Space'); continue; }
    const way = WAY[i % 4]; await page.keyboard.down(way); await page.waitForTimeout(160); if (i % 5 === 2) await page.keyboard.press('ShiftLeft'); if (i % 7 === 4) await page.keyboard.press('KeyE'); await page.keyboard.up(way); await page.waitForTimeout(380);
  }
  await page.keyboard.up('Space'); return cards;
}

try {
  /* 1 — Boş kayıt: açılış, seçim ve ad, sığınak, sonra ilk oda. Ortağın adı alınamaz; seçim bir daha sorulmaz. */
  const first = await open(null, '.prologue .btn'); await first.page.click('.prologue .btn'); await first.page.click('[data-k="kahraman-sera"]');
  await first.page.fill('#ad', 'alaz'); assert.ok(await first.page.locator('[data-k="yemin"]').isDisabled(), 'ortağın adı alınabildi'); await first.page.fill('#ad', 'Deniz'); await first.page.click('[data-k="yemin"]'); await first.page.waitForSelector('.camp .btn.primary');
  await first.page.reload(); await first.page.waitForSelector('.camp .btn.primary'); assert.equal(await first.page.locator('.dawnless').count(), 0, 'seçim yeniden soruldu'); await first.page.click('.camp .btn.primary'); await first.page.waitForSelector('.fight .field');
  await fight(first.page, async () => (await first.saved())?.enBolum >= 1, 60000);
  const after = await first.saved(); assert.equal(after.hikaye.seciliKarakter, 'sera'); assert.equal(after.hikaye.oyuncuAdi, 'Deniz'); assert.ok(after.enBolum >= 1, 'ilk oda 60 sn içinde temizlenmedi'); assert.ok(after.altin > 0, 'oda altın vermedi'); await first.close('ilk oda');
  console.log('ok: yemin edildi, ilk oda temizlendi');

  /* 2 — Çırak düellosu: Ayna'nın uyarıları burada çizilir. Erken biten düello yeniden açılır. */
  const s = freshSave(Date.now()); s.enBolum = 30; s.ayna.gecti = 1; chooseHero(s, 'alaz'); seeScene(s, 'acilis'); advanceStory(s);
  const duel = await open(s); await duel.page.locator('.door', { hasText: 'Ayna' }).click(); assert.match(await duel.page.locator('[aria-pressed="true"]').first().textContent(), /Çırak/); await duel.page.click('[data-k="savas"]'); await duel.page.waitForSelector('.fight .field');
  const ink = () => duel.page.evaluate(() => { const c = document.querySelector('.fight .field'); return c.width * c.height; }); assert.ok(await ink() > 0, 'savaş alanı boş');
  const cards = await fight(duel.page, async () => false, DUEL_MS); assert.ok(await duel.page.locator('.fight .field').count(), 'düello ekranı kapandı'); await duel.close('Çırak düellosu');
  console.log(`ok: Çırak düellosu 20 sn sürdü (${cards} kart)`);
} finally { await browser.close(); server.close(); }
