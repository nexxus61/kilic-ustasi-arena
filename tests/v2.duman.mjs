/* ============================================================================
 * tests/v2.duman.mjs — Duman testi: v2'yi başsız tarayıcıda açar, kahraman seçer, bir oda oynar, Çırak düellosunu 20 sn sürdürür; sonra Admin Modu'yla
 * hikâyenin üç kapısını (500, 750, 1000) ilk ve ikinci kez geçer, yedeğe döner ve yeni döngü başlatır; ayrıca canlı Sığınak'ı ve Admin'in görsel
 * denemesini gezer; son olarak görünen tavanı 500 → 1000 → Sonsuz Çember diye açar, on çağın arenasını ve tehlikesini çizer, Mühür Taşı'yla ölür. Oyuncu Profili, Bilek Karnesi, ödüllü reklamın dört yeri ve Mağaza önizlemeleri de gezilir. En sonda iki dil: cihaz dili, elle seçim, canlı geçiş ve üç ekran boyunda taşma.
 * Birim testleri çizimi ve sayfa akışını görmez; konsola düşen tek hata burada testi kırar.
 * Çalıştırma: node tests/v2.duman.mjs; tek adım için sonuna adı (ilk, duello, ihanet, kacis, taht, siginak, sonsuz, caglar, profil, dil, sans, duzen, tasma)   (Playwright ister; depoya paket girmez, bu yüzden adı .test.mjs değildir ve node --test onu koşmaz.)
 * Yetki sahtedir, sunucuya istek gitmez: Supabase yanıtları burada üretilir, başka her dış adres kesilir ve hata sayılır.
 * ==========================================================================*/
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { freshSave } from '../v2/js/core/save.js';
import { MEMORIES, SCENES, advanceStory, chooseEnding, chooseHero, seeScene } from '../v2/js/core/story.js';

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

/* dil: cihazın dili. Eski adımlar Türkçe cihazda yürür; İngilizce'yi `dil` adımı gezer. */
async function open(save = null, ready = '.camp .btn.primary', dil = 'tr-TR', viewport = { width: 390, height: 844 }, plain = false) {
  const ctx = await browser.newContext({ viewport, hasTouch: true, serviceWorkers: 'block', locale: dil }), page = await ctx.newPage(), errors = []; page.setDefaultTimeout(15000);
  page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', e => errors.push(e.stack || String(e)));
  await ctx.route(url => url.origin !== base, r => {
    const url = r.request().url(); if (!/^https:\/\/[a-z]+\.supabase\.co\//.test(url)) { errors.push(`dış istek: ${url}`); return r.abort(); }
    const body = r.request().method() === 'OPTIONS' ? '' : JSON.stringify(url.includes('/auth/') ? { id: 'duman', is_anonymous: false } : [{ role: 'admin' }]);
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body });
  });
  if (plain) await ctx.route('**/*.woff2', r => r.fulfill({ status: 200, contentType: 'font/woff2', body: 'x' })); // yazı tipi açılmaz: ekran yedeğiyle çizilir
  await ctx.addInitScript(save => {
    localStorage.setItem('kilic_ustasi_auth_v1', JSON.stringify({ access_token: 'sahte', user: { id: 'duman' }, expires_at: Date.now() / 1000 + 9e4 }));
    if (save && !localStorage.getItem('kua2_save')) localStorage.setItem('kua2_save', JSON.stringify({ damga: Date.now(), veri: save }));
  }, save);
  await page.goto(`${base}${SUB}v2/`); await page.waitForSelector(ready);
  return { page, saved: () => page.evaluate(() => JSON.parse(localStorage.getItem('kua2_save') || '{}').veri), async close(what) { assert.deepEqual(errors, [], `${what}: konsol hatası`); await ctx.close(); } };
}
/* VUR basılı; arada ATIL ve DÖN, yön her turda döner. Kart çıkarsa "Yeniden"e, yoksa ilk düğmesine basar. Beklenen olunca veya süre bitince döner. */
async function fight(page, done, most) {
  const WAY = ['KeyD', 'KeyS', 'KeyA', 'KeyW']; let cards = 0; const end = Date.now() + most;
  await page.keyboard.down('Space');
  for (let i = 0; Date.now() < end && !await done(); i++) {
    if (await page.locator('.sheet').count()) { await page.keyboard.up('Space'); await page.waitForTimeout(500); if (await done()) break; /* beklenen kart tam arada açılmış olabilir */ const again = page.locator('.sheet .btn', { hasText: 'Yeniden' }); await (await again.count() ? again : page.locator('.sheet .btn')).first().click().catch(() => {}); cards++; await page.waitForTimeout(200); await page.keyboard.down('Space'); continue; }
    const way = WAY[i % 4]; await page.keyboard.down(way); await page.waitForTimeout(160); if (i % 5 === 2) await page.keyboard.press('ShiftLeft'); if (i % 7 === 4) await page.keyboard.press('KeyE'); await page.keyboard.up(way); await page.waitForTimeout(380);
  }
  await page.keyboard.up('Space'); return cards;
}

/* ==================== ADMIN MODU ==================== */
const fresh = (hero, name = '') => { const s = freshSave(Date.now()); chooseHero(s, hero, name); seeScene(s, 'acilis'); return s; };
function hand(page) {
  const k = id => page.locator(`[data-k="${id}"]`), panel = page.locator('.adm'), stage = page.locator('.scenario'), wait = ms => page.waitForTimeout(ms);
  return {
    /* Panelin iki kapısı vardır: savaşta duraklatma kartı, dışarıda Ayarlar. Açık kart önce kapanır; sonuç kartından menüye dönülür. */
    k, stage, async open(tab) {
      for (const end = Date.now() + 15000, tap = x => x.click({ timeout: 700 }).catch(() => {}); !await panel.isVisible(); await wait(60)) {
        assert.ok(Date.now() < end, 'Admin Paneli açılmadı'); const card = page.locator('.sheet');
        if (await k('admin').count()) await tap(k('admin')); else if (await card.count()) await tap(await card.locator('.stats').count() ? card.locator('.btn').last() : card.locator('.btn').first());
        else if (await page.locator('.fight').count()) await tap(page.locator('.pause')); else if (await k('ayar').isVisible()) await tap(k('ayar')); else await page.keyboard.press('Escape');
      }
      if (tab) await k(`adm-${tab}`).click();
    },
    /* Sahneyi dokunarak bitirir; karar ekranında durur. */
    async watch(most = 40000) { await stage.waitFor(); const end = Date.now() + most; while (await stage.count() && !await page.locator('.fate').count()) { assert.ok(Date.now() < end, 'sahne bitmedi'); await page.locator('.scenario .set').click({ position: { x: 200, y: 160 }, timeout: 800 }).catch(() => {}); await wait(140); } },
    async none(ms) { for (const end = Date.now() + ms; Date.now() < end; await wait(120)) assert.equal(await stage.count(), 0, 'geçilmiş kapıda sahne açıldı'); },
    /* Boss eşiğe inince savaşın kendi akışı sürer; tanımadığı rakip varsa vurmak gerekir. */
    async strike(done) { await page.keyboard.down('Space'); for (const end = Date.now() + 25000; !await page.locator(done).count(); await wait(120)) assert.ok(Date.now() < end, `${done} gelmedi`); await page.keyboard.up('Space'); },
    async until(ask, why) { for (const end = Date.now() + 15000; !await ask(); await wait(80)) assert.ok(Date.now() < end, why); }
  };
}
async function betrayal() {
  const run = await open(fresh('alaz', 'Işıl')), { page } = run, h = hand(page); await h.open('guc'); await h.k('profil-0').click(); await h.until(async () => (await run.saved()).enBolum === 498, 'hazır profil kurulmadı'); await h.open('kayit'); await h.k('yedek-0').click(); const kept = await run.saved();
  await h.open('yol'); await h.k('git-500').click(); await page.waitForSelector('.fight .field'); await page.waitForTimeout(1500); await h.open(); await h.k('oda-0').click(); await h.stage.waitFor(); assert.equal(await page.locator('.scenario .leap').count(), 0, 'ilk izleyişte Atla olmaz');
  const won = await run.saved(); for (const k of ['kirik', 'demirci', 'kostum', 'runler', 'ulti', 'tilsim', 'ustalik']) assert.deepEqual(won[k], kept[k], `500: ${k} değişti`); assert.ok(won.altin >= kept.altin); await page.reload(); await h.watch(); await h.until(async () => { if (await h.stage.count()) await h.watch(); return (await run.saved()).hikaye.lobiDonusumuGoruldu; }, 'sığınak dönüşmedi');
  assert.match(await h.k('demirci').textContent(), /Yasak Ocak/); await page.reload(); await page.waitForSelector('.camp .btn.primary'); await h.none(1000); await h.open('kayit'); await h.k('yedek-1').click(); await h.until(async () => (await run.saved()).enBolum === 498, 'yedeğe dönülmedi'); assert.deepEqual(await run.saved(), kept);
  await page.keyboard.press('Escape'); await h.k('ayar').click(); await page.locator('.btn.danger', { hasText: 'Yeni Döngü' }).click(); await page.locator('.btn', { hasText: 'Devam Et' }).click(); await page.locator('.btn', { hasText: 'Evet, Kaydı Sil' }).click(); await page.waitForSelector('.prologue .btn'); const none = await run.saved(); assert.deepEqual([none.enBolum, none.altin, none.hikaye.seciliKarakter, none.hikaye.oyuncuAdi], [0, 0, null, '']); await run.close('500');
  console.log('ok: 500 ihaneti, sığınağın dönüşümü, yedeğe dönüş ve yeni döngü');
}
async function escape() {
  const run = await open(fresh('sera')), { page } = run, h = hand(page); await h.open('guc'); await h.k('profil-1').click(); await h.open('savas'); await h.k('h-olum').click(); await h.open('yol'); await h.k('git-750').click(); await h.watch(); await page.waitForTimeout(1400); await h.open(); await h.k('boss-1').click(); await h.strike('.scenario'); await h.watch(); await page.waitForSelector('.sheet .btn');
  const won = await run.saved(); assert.equal(won.enBolum, 750); assert.ok(won.hikaye.ilkYuzlesmeGecildi); await h.open('yol'); await h.k('kip-false').click(); await h.k('git-750').click(); await page.waitForSelector('.fight .field'); await h.none(1500); await h.open(); await h.k('boss-1').click(); await h.strike('.sheet .btn, .scenario'); await h.none(300); await run.close('750');
  console.log('ok: 750 yüzleşmesi, %30 kaçışı ve sahnesiz tekrarı');
}
/* Tehlikenin adı sahnenin üstünde ve dönüşte görünmez. */
const named = page => page.locator('.fight .say').evaluate(n => n.textContent);
async function throne() {
  const run = await open(fresh('alaz')), { page } = run, h = hand(page); await h.open('guc'); await h.k('profil-1').click(); await h.open('savas'); await h.k('h-olum').click(); await h.open('yol'); await h.k('git-1000').click(); await h.watch(); await page.waitForTimeout(1400);
  await h.until(async () => { await h.open('sonsuz'); await h.k('tehlike-lav').click(); await page.waitForTimeout(400); return /Lav Yarığı/.test(await named(page)); }, 'tehlike adını söylemedi'); await h.open('savas'); await h.k('boss-0').click(); await h.strike('.scenario'); assert.equal(await named(page), '', 'tehlikenin adı sahneye kaldı'); await h.watch(); assert.doesNotMatch(await named(page), /Lav Yarığı/); await page.waitForTimeout(1200);
  await h.open('savas'); await h.k('boss-2').click(); await h.strike('.scenario'); await h.watch(); assert.equal(await page.locator('.fate').count(), 4); await h.k('son-affet').click(); await page.locator('.btn', { hasText: 'Evet, mühürle' }).click(); await h.until(async () => (await run.saved()).hikaye.finalSecimi === 'affet', 'final yazılmadı'); await h.watch();
  assert.equal((await run.saved()).hikaye.lobiDurumu, 'final_affet'); await page.reload(); await page.waitForSelector('.camp .btn.primary'); await h.open('yol'); await h.k('kip-false').click(); await h.k('git-1000').click(); await page.waitForSelector('.fight .field'); await h.none(1500); await run.close('1000');
  console.log('ok: 1000\'in iki yüzü, final kararı ve sahnesiz tekrarı');
}

/* Boş kayıt: açılış, seçim ve ad, sığınak, sonra ilk oda. Ortağın adı alınamaz; seçim bir daha sorulmaz. */
async function firstRoom() {
  const first = await open(null, '.prologue .btn'); await first.page.click('.prologue .btn'); await first.page.click('[data-k="kahraman-sera"]');
  await first.page.fill('#ad', 'alaz'); assert.ok(await first.page.locator('[data-k="yemin"]').isDisabled(), 'ortağın adı alınabildi'); await first.page.fill('#ad', 'Deniz'); await first.page.click('[data-k="yemin"]'); await first.page.waitForSelector('.camp .btn.primary');
  await first.page.reload(); await first.page.waitForSelector('.camp .btn.primary'); assert.equal(await first.page.locator('.dawnless').count(), 0, 'seçim yeniden soruldu'); await first.page.click('.camp .btn.primary'); await first.page.waitForSelector('.fight .field');
  await fight(first.page, async () => (await first.saved())?.enBolum >= 1, 60000);
  const after = await first.saved(); assert.equal(after.hikaye.seciliKarakter, 'sera'); assert.equal(after.hikaye.oyuncuAdi, 'Deniz'); assert.ok(after.enBolum >= 1, 'ilk oda 60 sn içinde temizlenmedi'); assert.ok(after.altin > 0, 'oda altın vermedi'); await first.close('ilk oda');
  console.log('ok: yemin edildi, ilk oda temizlendi');
}
/* Çırak düellosu: Ayna'nın uyarıları burada çizilir. Erken biten düello yeniden açılır. */
async function apprentice() {
  const s = freshSave(Date.now()); s.enBolum = 30; s.ayna.gecti = 1; chooseHero(s, 'alaz'); seeScene(s, 'acilis'); advanceStory(s);
  const duel = await open(s); await duel.page.locator('.door', { hasText: 'Ayna' }).click(); assert.match(await duel.page.locator('[aria-pressed="true"]').first().textContent(), /Çırak/); await duel.page.click('[data-k="savas"]'); await duel.page.waitForSelector('.fight .field');
  const ink = () => duel.page.evaluate(() => { const c = document.querySelector('.fight .field'); return c.width * c.height; }); assert.ok(await ink() > 0, 'savaş alanı boş');
  const cards = await fight(duel.page, async () => false, DUEL_MS); assert.ok(await duel.page.locator('.fight .field').count(), 'düello ekranı kapandı'); await duel.close('Çırak düellosu');
  console.log(`ok: Çırak düellosu 20 sn sürdü (${cards} kart)`);
}
/* Canlı Sığınak: sahne gerçekten kımıldar, döverken ses çıkar, denenen kostüm kayda yazılmaz. Sonra Admin'in bütün görselleri ve kanon özeti. Mağaza ile Online: etkin değiller, kilit Admin'in verdiği bölümü anında izler. */
async function sanctuary() {
  const s = fresh('alaz'); s.enBolum = 120; s.altin = 50000; advanceStory(s); for (const id of Object.keys(SCENES)) seeScene(s, id); const run = await open(s), { page } = run, h = hand(page), scene = page.locator('canvas.hall, canvas.dojo').first();
  const moves = async why => { const seen = new Set(), look = () => scene.evaluate(c => { const n = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 0; i < n.length; i += 404) k = (k * 31 + n[i] + n[i + 1]) | 0; return k; }); for (const end = Date.now() + 4000; seen.size < 3; await page.waitForTimeout(90)) { assert.ok(Date.now() < end, `${why}: sahne duruyor`); seen.add(await look()); } };
  await moves('ana ekran'); await page.evaluate(() => { window.__ses = 0; const P = AudioContext.prototype, was = P.createOscillator; P.createOscillator = function () { window.__ses++; return was.call(this); }; }); const back = async () => { await page.keyboard.press('Escape'); await page.waitForSelector('.camp .btn.primary'); };
  await h.k('demirci').click(); await moves('Demirci'); await page.waitForTimeout(400); const kasa = (await run.saved()).altin, blow = page.locator('button', { hasText: /^Döv/ }).first(); for (let i = 0; i < 3; i++) await blow.click(); await h.until(() => page.evaluate(() => window.__ses > 0), 'çekiç ses vermedi'); assert.ok((await run.saved()).altin < kasa); await back();
  await h.k('kostumler').click(); await moves('Kostümler'); const was = await run.saved(); await page.locator('[data-k="kostum-gece"]').first().click(); await moves('kostüm deneme'); await page.waitForTimeout(700); assert.deepEqual((await run.saved()).kostum, was.kostum, 'deneme kayda yazıldı'); await back();
  await h.open('gorsel'); const all = await page.$$eval('.adm-body [data-k^="g-"]', b => b.map(x => x.dataset.k)); assert.ok(all.length > 60, `${all.length} görsel`); for (const id of all) { await h.k(id).click(); await page.waitForTimeout(40); }
  await h.open('hikaye'); const parts = await page.$$eval('.adm-body [data-k^="h-bolum-"]', b => b.map(x => x.dataset.k)); assert.equal(parts.length, await page.locator('.adm-tale > section').count()); assert.ok(parts.length >= 10); for (const id of parts) { await h.k(id).click(); assert.ok(await page.evaluate(i => { const s = document.querySelectorAll('.adm-tale > section')[i], b = s.closest('.adm-body'), t = s.getBoundingClientRect().top - b.getBoundingClientRect().top; return s.innerText.length > 120 && (Math.abs(t) < 40 || b.scrollTop + b.clientHeight >= b.scrollHeight - 2); }, +id.split('-').pop()), id); }
  const online = () => h.k('online').innerText(), tell = page.locator('.ask'); for (const [bolum, want] of [[100, /Geçince Açılır/], [101, /Yakında/], [100, /Geçince Açılır/], [102, /Yakında/]]) { await h.open('yol'); await h.k('oda').fill(String(bolum)); await page.locator('button', { hasText: 'Yalnızca Yolu Ayarla' }).click(); await page.waitForSelector('[data-k="online"]'); assert.match(await online(), want, `bölüm ${bolum}`); }
  if (await page.locator('.adm').isVisible()) await page.keyboard.press('Escape'); await h.k('online').click(); assert.match(await tell.innerText(), /Online[\s\S]*Yakında[\s\S]*çevrimiçi arena/); await tell.locator('button').click();
  await h.k('magaza').click(); assert.match(await page.locator('.closed').innerText(), /Şu An Etkin Değil/); const kept = JSON.stringify(await run.saved()); let wares = 0;
  for (const raf of ['konfor', 'izler', 'zirhlar', 'siginak']) { await h.k(`raf-${raf}`).click(); const ids = await page.locator('[data-k^="urun-"][aria-disabled="true"]').evaluateAll(l => l.map(b => b.dataset.k.slice(5))); wares += ids.length; await h.k(`urun-${ids[0]}`).click({ force: true }); assert.match(await tell.innerText(), /henüz etkin değil/); await tell.locator('button').click(); for (const id of ids) if (await h.k(`bak-${id}`).count()) { await h.k(`bak-${id}`).click(); await page.waitForTimeout(260); assert.equal(await tell.count(), 0); assert.match(await page.locator('.ware.on').innerText(), /Canlı Önizle/); } await moves(`Mağaza ${raf}`); }
  assert.equal(wares, 26); assert.equal(JSON.stringify(await run.saved()), kept, 'Mağaza kayda yazdı'); await back();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'ekran taştı'); await run.close('canlı Sığınak'); console.log(`ok: canlı Sığınak, dövme, kostüm deneme, ${all.length} görsel, ${parts.length} hikâye bölümü, Mağaza ve Online`);
}

/* Görünen tavan ve Sonsuz Çember: ilk yarıda ikinci yarının adı hiçbir sayfada geçmez; taş varken ölüm o ana, taşsız ölüm sıfıra döner. */
const SPOILER = /\b1000\b|\b50[1-9]\b|Sonsuz|Kırık Eşik|Unutulmuş|Kanlı Ay|Dilsiz|Bininci|Mühür Taşı|Hiçlik|Yasak Ocak/;
/* Tam anlık devam: dalganın ortasında sayfa yenilenir; Çember'e dönünce hazırlık nefesinde duraklatılan savaş, çıkılan andakinin aynısıdır. */
async function moment({ page, saved }, h) {
  const inFight = async () => { await page.waitForSelector('.fight .field'); await h.until(async () => { if (!await page.locator('.sheet').count()) return true; await page.locator('.sheet .btn').first().click({ timeout: 500 }).catch(() => {}); return false; }, 'kart kapanmadı'); };
  await h.until(async () => /Dalga 12/.test(await page.locator('.fight').innerText()), 'sıradaki dalga gelmedi'); await inFight(); await page.waitForTimeout(900); await inFight(); await page.keyboard.down('ArrowRight'); await page.waitForTimeout(700); await page.keyboard.up('ArrowRight'); await page.keyboard.press('Escape'); await page.waitForSelector('.sheet .btn.primary'); const left = (await saved()).sonsuz.kosu; assert.equal(left.dalga, 11); assert.ok(left.an?.rakip.sira.length, 'an yazılmadı'); assert.ok(await h.k('ek').count(), 'duraklatınca taş düğmesi yok');
  await page.reload(); await page.waitForSelector('.camp .btn.primary'); assert.match(await page.locator('.camp').innerText(), /Kaldığın yerden/); assert.match(await h.k('sonsuz').innerText(), /Dalga 12/); await h.k('sonsuz').click(); await h.k('savas').click(); await page.waitForSelector('.fight .field'); await page.keyboard.press('Escape'); await page.waitForSelector('.sheet .btn.primary');
  const now = (await saved()).sonsuz.kosu, strip = an => { const at = an.rakip.ad.indexOf('flash'); an.rakip.sira.forEach(r => { r[at] = 0; }); an.kahraman.flash = 0; return an; }; assert.deepEqual(strip(now.an), strip(left.an), 'dönülen an aynı değil'); assert.equal(now.dalga, 11); await inFight();
}
async function endless() {
  const s = fresh('sera', 'Işıl'); s.enBolum = 120; s.altin = 5000; const run = await open(s), { page } = run, h = hand(page), camp = page.locator('.camp'), wait = ms => page.waitForTimeout(ms);
  const quiet = async () => { for (let calm = 0, i = 0; calm < 5; i++) { assert.ok(i < 80, 'sahne kapanmadı'); if (await page.locator('.tale').count()) { calm = 0; await page.keyboard.press('Escape'); } else calm++; await wait(150); } }; // biri kapanınca borç kalan öteki sahne açılabilir
  await quiet(); const doors = await page.locator('.camp .door').evaluateAll(l => l.map(b => b.dataset.k)); assert.ok(!doors.includes('sonsuz')); assert.match(await camp.innerText(), /120 \/ 500/); assert.doesNotMatch(await camp.innerText(), SPOILER, 'ana menü');
  for (const id of doors) { await quiet(); await h.k(id).click(); await wait(250); assert.doesNotMatch(await page.locator('body').innerText(), SPOILER, `sayfa ${id}`); if (await page.locator('.fight').count()) { await page.reload(); } else await page.keyboard.press('Escape'); await page.waitForSelector('.camp .btn.primary'); }
  const cap = async (n, text) => { await h.open('sonsuz'); await h.k(`tavan-${n}`).click(); await wait(500); await page.keyboard.press('Escape'); await quiet(); assert.match(await camp.innerText(), text); return h.k('sonsuz').count(); };
  assert.equal(await cap(2, /\d+ \/ 1000/), 0, 'finalden önce Çember görünmez'); await h.k('bolumler').click(); await wait(300); assert.match(await page.locator('body').innerText(), /Kırık Eşik[^]*500 \/ 1000/); await page.keyboard.press('Escape'); await quiet(); assert.equal(await cap(3, /1000 \/ 1000/), 1);
  await quiet(); await h.k('sonsuz').click(); assert.match(await page.locator('.endless').innerText(), /Mühür Taşı elinde[^]*Ölürsen → Dalga 1/); await h.k('bilgi').click(); assert.match(await page.locator('.ask').innerText(), /İstediğin dalgada/); await page.locator('.ask button').last().click(); await h.open('savas'); await h.k('h-olum').click(); await h.k('h-tek').click(); await h.open('sonsuz'); await h.k('dalga-10').click(); await page.waitForSelector('.fight .field');
  /* Dövüş gerçektir, bitişi Admin'dendir: dalganın süresi makinenin hızına bağlı kalmasın */
  const over = async () => !!await page.locator('.sheet .void-list').count(), play = async () => { await fight(page, over, 6000); if (!await over()) { await h.open('savas'); await h.k('oda-0').click(); await h.until(over, 'dalga bitmedi'); } }; await play(); assert.match(await page.locator('.sheet').innerText(), /Eşik Odası 10 geçildi/); await h.k('tas').click(); const stone = (await run.saved()).sonsuz.tas; assert.equal(stone.dalga, 10); await h.k('guc-akis').click(); await h.k('sonraki').click(); await wait(600); await play(); assert.match(await page.locator('.sheet').innerText(), /Dalga 11 geçildi/); assert.ok(await h.k('tas').count(), 'taş her dalgada taşınabilir');
  await h.k('sonraki').click(); await wait(400); await moment(run, h); const die = async () => { await h.open('sonsuz'); await h.k('tas-1').click(); await h.until(async () => { if (await page.locator('.sheet .stats').count()) return true; await page.locator('.sheet .btn').first().click({ timeout: 500 }).catch(() => {}); return false; }, 'düşüş ekranı gelmedi'); }; // yeni rakip kartı açıksa önce o kapanır
  await die(); assert.match(await page.locator('.sheet').innerText(), /taş[^]*11\. dalga/i); let now = (await run.saved()).sonsuz; assert.deepEqual(now.kosu, { ...stone, can: 1, an: null }); assert.deepEqual(now.tas, stone); assert.equal(now.sonsuzEnYuksekDalga, 11);
  await page.reload(); await page.waitForSelector('.camp .btn.primary'); assert.deepEqual((await run.saved()).sonsuz, now); await h.k('sonsuz').click(); await h.k('kir').click(); await page.locator('.ask[open] .btn.danger, .ask[open] .danger').first().click(); await h.until(async () => (await run.saved()).sonsuz.tas === null, 'taş kırılmadı'); await h.k('savas').click(); await page.waitForSelector('.fight .field'); await wait(500); await die(); now = (await run.saved()).sonsuz; assert.equal(now.kosu, null); assert.equal(now.sonsuzEnYuksekDalga, 11);
  await run.close('Sonsuz Çember'); console.log('ok: görünen tavan 500 → 1000 → Sonsuz Çember; taşla ölüm o ana, taşsız ölüm sıfıra döndü');
}
/* On çağın arenası, tehlikesi ve ortam sesi savaşın içinde */
async function epochs() {
  const run = await open(fresh('alaz')), { page } = run, h = hand(page), looks = new Set();
  await h.open('savas'); await h.k('h-olum').click(); await h.open('sonsuz'); const ids = await page.locator('[data-k^="tehlike-"]').evaluateAll(l => l.map(b => b.dataset.k)); assert.equal(ids.length, 10); assert.equal(await page.locator('[data-k^="ortam-"].seg').count(), 13);
  for (let i = 0; i < 10; i++) {
    await h.open('sonsuz'); await h.k(`cag-${i + 1}`).click(); await page.waitForSelector('.fight .field'); await page.keyboard.down('Space'); await page.waitForTimeout(500); await page.keyboard.up('Space');
    if (await page.locator('.sheet').count()) { await page.locator('.sheet .btn').first().click(); } await page.waitForTimeout(700); looks.add(await page.locator('.fight canvas').first().evaluate(c => { const x = document.createElement('canvas'); x.width = x.height = 12; const g = x.getContext('2d'); g.drawImage(c, 0, 0, 12, 12); return [...g.getImageData(0, 0, 12, 12).data].map(v => v >> 3).join(); }));
    await h.open('sonsuz'); await h.k(ids[i]).click(); await page.waitForTimeout(900); await h.open('sonsuz'); await page.locator('[data-k^="ortam-"].seg').nth(i + 2).click(); await page.waitForTimeout(120);
  }
  assert.equal(looks.size, 10, 'iki çağ aynı görünüyor'); await run.close('on çağ'); console.log('ok: on çağın arenası, tehlikesi ve ortam sesi');
}

/* Profil, karne, başarım, ödüllü reklamın dört yeri ve Admin'in Sicil sekmesi. Reklamı yalnızca düğme açar; erken kapanan ödül vermez. */
async function record() {
  const s = fresh('alaz', 'Işıl'); s.enBolum = 49; s.altin = 500; s.kosu = { bolum: 50, can: 1 }; advanceStory(s); for (const id of Object.keys(SCENES)) seeScene(s, id); const run = await open(s), { page } = run, h = hand(page), ad = page.locator('.ask.ad'), wait = ms => page.waitForTimeout(ms), body = () => page.locator('.page').innerText();
  const watch = async (id, done) => { await h.k(id).click(); await ad.waitFor(); assert.match(await ad.innerText(), /Ödüllü Reklam Önizleme[^]*Test Modu/i); if (!done) { await wait(400); await ad.locator('button').click(); } await ad.waitFor({ state: 'detached' }); await wait(120); }, home = async (from = '') => { await page.keyboard.press('Escape'); await page.waitForSelector('.camp .btn.primary'); };
  /* Profil ve karne: ilk yarıda ikinci yarının adı geçmez */
  await h.k('profil').click(); await page.waitForSelector('.profile'); assert.match(await body(), /Işıl[^]*49 \/ 500/); assert.doesNotMatch(await body(), SPOILER, 'profil'); await h.k('sekme-karne').click(); assert.match(await body(), /Sırça henüz bileğini okuyor \(0\/5 oda\)/); assert.equal(await page.locator('.radar text').count(), 8); await h.k('sekme-basarim').click(); assert.match(await body(), /\?\?\?/); assert.doesNotMatch(await body(), SPOILER, 'başarımlar'); await h.k('unvan').click(); assert.doesNotMatch(await body(), SPOILER, 'unvan listesi'); await h.k('duzen-gorunum').click(); assert.doesNotMatch(await body(), SPOILER, 'görünüm listesi'); await h.k('kapat').click(); await h.k('rakip').click(); await page.waitForSelector('.profile.rival'); assert.match(await body(), /Işıl[^]*49/); assert.doesNotMatch(await body(), SPOILER, 'rakip kartı'); await h.k('rakip').click(); await home();
  /* Günlük Ocak Desteği, görev yenileme ve Kırık Kıvılcımı */
  await h.k('gorevler').click(); await h.k('odul-ocak').waitFor(); const was = await run.saved(); await watch('odul-ocak', false); assert.equal((await run.saved()).altin, was.altin, 'erken kapanan reklam ödül verdi'); await watch('odul-ocak', true); let now = await run.saved(); assert.ok(now.altin > was.altin); assert.equal(now.reklam.sayac.ocak, 1); await watch('odul-gorev-0', true); assert.notEqual((await run.saved()).gunluk.gorev[0], was.gunluk.gorev[0]); await home();
  await h.k('demirci').click(); await watch('odul-kivilcim', true); assert.equal((await run.saved()).kirik, was.kirik + 1); assert.ok(await h.k('odul-kivilcim').isDisabled(), 'günde bir kez'); await home();
  /* Mağaza zinciri: bir adım alınır, sayfa yenilenir, aynı gün ikinci adımdan sürer */
  await h.k('magaza').click(); const kese = (await run.saved()).altin; await watch('odul-altinZinciri', false); assert.equal((await run.saved()).altin, kese); await watch('odul-altinZinciri', true); assert.ok((await run.saved()).altin > kese); await page.reload(); await page.waitForSelector('.camp .btn.primary'); await h.k('magaza').click(); assert.match(await page.locator('.chain.altin').innerText(), /1 \/ 10[^]*2\. Adım/); await home();
  /* Yenilgi: yarım canla dönüş, ikinci düşüşte teklif yok. Sonra büyük boss: altın, Kırık ve bant */
  const enter = async () => { await h.open('yol'); await h.k('oda').fill('50'); await page.locator('.adm button', { hasText: 'Savaşa Gir' }).first().click(); await page.waitForSelector('.fight .field'); await wait(700); }, close = async (id, find) => {
    if (await page.locator('.sheet .btn').count()) await page.locator('.sheet .btn').first().click(); // tanıtım kartı
    await wait(500); await h.open('savas'); await h.k(id).click(); await page.waitForSelector(find);
  };
  await enter(); await close('oda-1', '.sheet .stats'); assert.equal(await ad.count(), 0, 'reklam kendiliğinden açıldı'); await watch('odul-sans', true); await h.until(async () => !await page.locator('.sheet .stats').count(), 'ayağa kalkmadı'); assert.deepEqual((await run.saved()).kosu, { bolum: 50, can: 0.5 }); await close('oda-1', '.sheet .stats'); assert.equal(await h.k('odul-sans').count(), 0, 'perdede ikinci kez sunuldu'); await page.locator('.sheet .btn', { hasText: 'Menüye Dön' }).click(); await page.waitForSelector('.camp .btn.primary');
  await enter(); await close('oda-0', '.sheet .stats'); const before = await run.saved(); assert.ok(before.sicil.acik.includes('lekesiz1')); await page.locator('#band.show').waitFor(); await h.k('odul-zafer').waitFor(); await watch('odul-zafer', true); now = await run.saved(); assert.ok(now.altin > before.altin); assert.equal(now.kirik, before.kirik + 1); assert.ok(await h.k('odul-zafer').isDisabled(), 'zafer ödülü ikinci kez sunuldu'); assert.match(await page.locator('.offer').innerText(), /eklendi/); await page.locator('.sheet .btn', { hasText: 'Menüye Dön' }).click(); await page.waitForSelector('.camp .btn.primary');
  /* Admin: sekiz kaydırıcı, simülasyon, limit, başarım ve prova */
  await h.open('kahraman'); assert.equal(await page.locator('.adm-body input[type="range"]').count(), 8); await h.open('sicil'); await h.k('r-kaldir').click(); await page.locator('.adm button', { hasText: 'Günlük Limitleri Sıfırla' }).click(); await page.locator('.adm button', { hasText: 'Hepsini Aç' }).click(); now = await run.saved(); assert.ok(now.reklam.kaldir); assert.equal(now.reklam.sayac.kivilcim, 0); assert.ok(now.sicil.acik.length > 15); await page.locator('.adm button', { hasText: 'Unvanlı Bant' }).click(); await page.locator('#band.show').waitFor();
  if (await page.locator('.adm').isVisible()) await page.keyboard.press('Escape'); await home(); await h.k('demirci').click(); await h.k('odul-kivilcim').click(); await h.until(async () => (await run.saved()).kirik > now.kirik, 'Reklamları Kaldır beklemeden vermedi'); assert.equal(await ad.count(), 0); await home();
  await h.k('magaza').click(); await h.k('odul-altinZinciri').click(); await h.until(async () => (await run.saved()).reklam.sayac.altinZinciri === 10, 'zincir birden toplanmadı'); assert.equal(await ad.count(), 0); assert.ok(await h.k('odul-altinZinciri').isDisabled()); await home();
  await h.k('profil').click(); await h.k('unvan').click(); await h.k('sec-ciziksiz').click(); await h.until(async () => (await run.saved()).vitrin.secili.unvan === 'ciziksiz', 'unvan takılmadı');
  /* Rozet: diz, çıkar, yerine başkasını koy. Görünüm güç kostümüne dokunmaz. Rakip kartı Esc ile profile döner */
  await h.k('duzen-rozet').click(); await h.k('rozet-diz').click(); await h.until(async () => (await run.saved()).sicil.rozet.every(Boolean), 'rozetler dizilmedi'); const [one, two] = (await run.saved()).sicil.rozet; await h.k('yuva-0').click(); await h.k(`sec-${one}`).click(); await h.until(async () => (await run.saved()).sicil.rozet[0] === '', 'rozet çıkmadı'); await h.k(`sec-${two}`).click(); await h.until(async () => { const r = (await run.saved()).sicil.rozet; return r[0] === two && r[1] === ''; }, 'rozet yer değiştirmedi');
  await h.k('duzen-gorunum').click(); const guc = (await run.saved()).kostum.secili; await h.k(`sec-${guc}`).click(); await h.until(async () => (await run.saved()).kostum.gorunum.sabit === guc, 'görünüş sabitlenmedi'); await h.k('sec-son').click(); await h.until(async () => (await run.saved()).kostum.gorunum.sabit === '', 'sabitleme çözülmedi'); assert.equal((await run.saved()).kostum.secili, guc);
  await h.k('rakip').click(); await page.waitForSelector('.profile.rival'); assert.equal(await page.locator('.rival .pin').count(), 3); assert.match(await body(), /Tek Çiziksiz/); await page.keyboard.press('Escape'); await page.waitForSelector('.profile:not(.rival)'); await home(); assert.match(await page.locator('.camp').innerText(), /Tek Çiziksiz/); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'ekran taştı');
  await run.close('profil'); console.log('ok: profil, Bilek Karnesi, başarım bandı, beş ödüllü yer, erken kapanış ve Admin sicili');
}

/* ==================== DİL ==================== */
/* Yalnızca Türkçede geçen sözcükler: İngilizce ekranda biri görünürse sözlüğe uğramamış bir yazı vardır. */
const load = f => JSON.parse(readFileSync(new URL(`../v2/data/i18n/${f}.json`, import.meta.url), 'utf8')), tokens = o => new Set(Object.values(o).join(' ').replace(/\{[^}]*\}/g, ' ').toLocaleLowerCase('tr').match(/\p{L}{3,}/gu));
const [enSaid, trSaid] = [new Set([...tokens(load('en')), ...tokens(load('motor.en'))]), new Set([...tokens(load('tr')), ...tokens(load('motor.tr'))])], NAMES = /^(türkçe|işıl|ışıl|hüseyin|kadıoğlu)$/;
const turkishIn = t => [...new Set(t.replace(/İ/g, 'i').toLowerCase().match(/\p{L}{3,}/gu) || [])].filter(w => (/[çğışöü]/.test(w) || (trSaid.has(w) && !enSaid.has(w))) && !NAMES.test(w));
/* Ekrandan veya kendi kutusundan taşan yazı ve düğme; yana kaydırılan şerit taşma sayılmaz. */
const spills = page => page.evaluate(() => {
  const out = [], W = innerWidth, scrolls = n => { for (let p = n; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowX) && p.scrollWidth > p.clientWidth) return true; return false; };
  if (document.documentElement.scrollWidth > W + 1) out.push(`sayfa ${document.documentElement.scrollWidth} > ${W}`);
  for (const n of document.querySelectorAll('body *')) {
    if (n.closest('svg, canvas, .adm') || !n.offsetParent || !n.textContent.trim()) continue; const own = [...n.childNodes].some(c => c.nodeType === 3 && c.data.trim()), press = n.matches('button, a'); if (!own && !press) continue;
    const r = n.getBoundingClientRect(), css = getComputedStyle(n), what = `${n.tagName}.${n.className} "${n.textContent.trim().slice(0, 40)}"`; if (!r.width || css.visibility === 'hidden' || /clip|rect/.test(css.clipPath) || r.width <= 2) continue;
    if ((r.right > W + 1 || r.left < -1) && !scrolls(n)) out.push(`ekran dışı ${what}`);
    if (css.display !== 'inline' && n.scrollWidth > n.clientWidth + 2 && !scrolls(n)) out.push(`kutudan taşan ${what} ${n.scrollWidth} > ${n.clientWidth}`);
    if (press && css.overflowY === 'hidden' && n.scrollHeight > n.clientHeight + 2) out.push(`kesik ${what} ${n.scrollHeight} > ${n.clientHeight}`);
  }
  return out;
});
const SHOTS = process.env.KUA_CEKIM; // klasör verilirse gezilen ekranlar oraya çekilir
async function crawl(dil, name, viewport, plain = false) {
  const done = fresh('sera'); done.enBolum = 1000; done.altin = 5e6; done.kirik = 900; chooseEnding(done, 'muhurle'); advanceStory(done); for (const id of Object.keys(SCENES)) seeScene(done, id); done.hikaye.finalSecimi = 'muhurle'; done.hikaye.acilanAnilar = Object.keys(MEMORIES);
  const bad = [], look = async (page, where) => { await page.waitForTimeout(180); if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name}-${dil}-${where}.png`) }); bad.push(...(await spills(page)).map(x => `${where}: ${x}`)); if (dil === 'en') bad.push(...turkishIn(await page.locator('body').innerText()).map(w => `${where}: Türkçe kalmış "${w}"`)); };
  const tag = dil === 'en' ? 'en-GB' : 'tr-TR', first = await open(null, '.prologue .btn', tag, viewport, plain); await look(first.page, 'acilis'); await first.page.click('.prologue .btn'); await look(first.page, 'secim'); await first.page.click('[data-k="kahraman-alaz"]'); await first.page.fill('#ad', 'sera'); await look(first.page, 'secim-ad'); await first.close(`${name} ${dil} açılış`);
  const run = await open(done, '.camp .btn.primary', tag, viewport, plain), { page } = run, k = id => page.locator(`[data-k="${id}"]`), home = async (from = '') => { for (let calm = 0, i = 0; calm < 3; i++) { assert.ok(i < 60, `${from}: ana ekrana dönülmedi`); if (await page.locator('.tale').count() || !await page.locator('.camp .btn.primary').count()) { calm = 0; await page.keyboard.press('Escape'); } else calm++; await page.waitForTimeout(110); } }; page.setDefaultTimeout(5000);
  await home(); await look(page, 'siginak');
  for (const id of new Set(['profil', 'donguler', 'ayar', ...await page.locator('.camp [data-k]').evaluateAll(l => l.map(b => b.dataset.k).filter(k => !/^(gir|savas|basla|ses|motor|kapi|oda)$/.test(k)))])) {
    if (!await k(id).count()) continue; await k(id).first().click(); await look(page, id); if (await page.locator('.ask[open]').count()) { await page.keyboard.press('Escape'); await home(id); continue; }
    /* Sayfanın içindeki sekmeler ve raflar */
    for (const t of await page.locator('.page .segs [data-k], .page [role="tablist"] [data-k], .page .tabs [data-k]').evaluateAll(l => l.map(b => b.dataset.k).filter(k => !/^dil-/.test(k)).slice(0, 8))) { if (!await k(t).count()) continue; await k(t).first().click({ timeout: 1500 }).catch(() => {}); await look(page, `${id}-${t}`); }
    await home(id);
  }
  await run.close(`${name} ${dil}`); assert.deepEqual([...new Set(bad)], [], `${name} ${dil}`);
}
/* yedek: yazı tipi inmemişken görünen, daha geniş harfler */
const SIZES = { telefon: { width: 360, height: 740 }, tablet: { width: 820, height: 1180 }, masaustu: { width: 1366, height: 768 } }, ROUNDS = { ...SIZES, yedek: SIZES.telefon };
async function fits() { for (const [name, size] of Object.entries(ROUNDS).filter(([n]) => !process.env.KUA_BOY || n === process.env.KUA_BOY)) await Promise.all(['en', 'tr'].map(dil => crawl(dil, name, size, name === 'yedek'))); console.log('ok: iki dilde telefon, tablet ve masaüstünde taşan yazı yok, İngilizce ekranda Türkçe söz kalmadı'); }

/* Cihaz dili, elle seçim ve sayfa yenilenmeden geçiş */
async function tongue() {
  const title = p => p.locator('.prologue').innerText(), langOf = p => p.evaluate(() => document.documentElement.lang);
  await Promise.all([['tr-TR', 'tr'], ['en-US', 'en'], ['de-DE', 'en'], ['ja-JP', 'en']].map(async ([tag, want]) => { const x = await open(null, '.prologue .btn', tag); assert.equal(await langOf(x.page), want, tag); assert.equal(turkishIn(await title(x.page)).length > 0, want === 'tr', tag); assert.equal(await x.page.locator(`[data-k="dil-${want}"]`).getAttribute('aria-pressed'), 'true'); await x.close(tag); }));
  /* Seçim ekranında yazılan ad ve seçilen kahraman dil değişince yerinde kalır; seçim cihazı ezer */
  const a = await open(null, '.prologue .btn', 'de-DE'); await a.page.click('.prologue .btn'); await a.page.click('[data-k="kahraman-sera"]'); await a.page.fill('#ad', 'Deniz'); await a.page.evaluate(() => { window.__ayni = 1; }); await a.page.click('[data-k="dil-tr"]');
  assert.equal(await langOf(a.page), 'tr'); assert.equal(await a.page.inputValue('#ad'), 'Deniz'); assert.equal(await a.page.locator('[data-k="kahraman-sera"]').getAttribute('aria-pressed'), 'true'); assert.match(await a.page.locator('.dawnless').innerText(), /Gümüş Akış/); await a.page.click('[data-k="yemin"]'); await a.page.waitForSelector('.camp .btn.primary');
  assert.equal((await a.saved()).dilTercihi, 'tr'); await a.page.reload(); await a.page.waitForSelector('.camp .btn.primary'); assert.equal(await langOf(a.page), 'tr', 'elle seçim cihaz dilini ezmedi'); await a.page.evaluate(() => { window.__ayni = 2; localStorage.removeItem('kua2_ayar'); });
  await a.page.reload(); await a.page.waitForSelector('.camp .btn.primary'); assert.equal(await langOf(a.page), 'tr', 'kayıttaki seçim okunmadı');
  await a.page.click('[data-k="ayar"]'); await a.page.evaluate(() => { window.__ayni = 3; }); await a.page.click('[data-k="dil-en"]'); assert.equal(await langOf(a.page), 'en'); assert.deepEqual(turkishIn(await a.page.locator('body').innerText()), []); await a.page.keyboard.press('Escape'); await a.page.waitForSelector('.camp .btn.primary'); assert.deepEqual(turkishIn(await a.page.locator('.camp').innerText()), []); assert.equal(await a.page.evaluate(() => window.__ayni), 3, 'sayfa yenilendi');
  const kept = await a.saved(); assert.equal(kept.dilTercihi, 'en'); assert.equal(kept.hikaye.oyuncuAdi, 'Deniz'); await a.close('dil seçimi');
  /* Admin: on sekme, 500 ve 1000 İngilizce; savaş açıkken panelden değil, duraklatınca ayardan değişir */
  const b = await open(fresh('alaz', 'Mira'), '.camp .btn.primary', 'en-US'), { page } = b, h = hand(page), said = new Set(), left = [], hear = async () => { for (const t of await page.locator('.scenario').allInnerTexts()) t.split('\n').forEach(x => x.trim() && said.add(x.trim())); };
  await h.open(); for (const t of await page.locator('.adm [data-k^="adm-"].seg').evaluateAll(l => l.map(x => x.dataset.k))) { await h.k(t).click(); turkishIn(await page.locator('.adm').innerText()).forEach(w => left.push(`${t}: ${w}`)); } assert.deepEqual(left, [], 'Admin');
  const see = async () => { await h.stage.waitFor(); for (const end = Date.now() + 60000; await h.stage.count() && !await page.locator('.fate').count(); await page.waitForTimeout(90)) { assert.ok(Date.now() < end, 'sahne bitmedi'); await hear(); await page.locator('.scenario .set').click({ position: { x: 200, y: 160 }, timeout: 500 }).catch(() => {}); } await hear(); };
  await h.open('sahne'); await h.k('film-0').click(); await see(); await h.open('sahne'); await h.k('film-7').click(); for (let i = 0; i < 3 && !await page.locator('.fate').count(); i++) { if (await h.stage.count()) await see(); await page.waitForTimeout(400); }
  assert.ok(said.size > 20, `${said.size} söz`); const all = [...said].join(' '); assert.deepEqual(turkishIn(all).filter(w => /[çğışöü]/.test(w)), []); assert.match(all, /Mira/); assert.doesNotMatch(all, /\{[A-Z]+\}/);
  assert.equal(await page.locator('.fate').count(), 4, 'dört final kartı'); assert.match((await page.locator('.scenario').innerText()).toUpperCase(), /FORGIVE[^]*EXECUTE[^]*SEAL[^]*REJECT/); for (const size of Object.values(SIZES)) { await page.setViewportSize(size); await page.waitForTimeout(250); if (SHOTS) await page.screenshot({ path: join(SHOTS, `final-en-${size.width}.png`) }); assert.deepEqual(await spills(page), [], `final kartları ${size.width}`); }
  await b.close('İngilizce sahneler'); console.log(`ok: cihaz dili, elle seçim, canlı geçiş, İngilizce Admin ve 500/1000 sahneleri (${said.size} söz)`);
}
/* İkinci Şans: boss kaldığı canla durur, kahraman yarım canla ve kısa süre dokunulmaz kalkar. Sonra savaştan çıkınca tehlikenin adı kalmaz. */
async function secondChance() {
  const s = fresh('alaz'); s.enBolum = 49; advanceStory(s); for (const id of Object.keys(SCENES)) seeScene(s, id); const run = await open(s, '.camp .btn.primary', 'en-US'), { page } = run, h = hand(page), wait = ms => page.waitForTimeout(ms), foe = async () => { await h.open('savas'); return +(/Now (\d+)%/.exec(await page.locator('.adm-body').innerText()) || [])[1]; };
  await h.open('yol'); await h.k('oda').fill('50'); await page.locator('.adm button', { hasText: 'Enter Battle' }).first().click(); await page.waitForSelector('.fight .field'); await wait(700); if (await page.locator('.sheet .btn').count()) await page.locator('.sheet .btn').first().click(); await wait(900);
  await h.open('savas'); await h.k('boss-1').click(); await wait(500); const left = await foe(); assert.ok(left > 10 && left <= 30, `boss %${left}`); await h.k('oda-1').click(); await page.waitForSelector('.sheet .stats'); assert.match(await h.k('odul-sans').innerText(), /where you fell/i);
  await h.k('odul-sans').click(); await page.locator('.ask.ad').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {}); await h.until(async () => !await page.locator('.sheet .stats').count(), 'ayağa kalkmadı'); const life = () => page.locator('.hud .bar .num').innerText().then(t => t.match(/\d[\d.,]*/g).map(x => +x.replace(/[.,]/g, '')));
  await wait(150); const [hp, max] = await life(); assert.ok(max ? Math.abs(hp / max - 0.5) < 0.03 : hp > 0, `can ${hp}/${max}`); await wait(1000); assert.equal((await life())[0], hp, 'dokunulmazken can düştü'); const now = await foe(); assert.ok(Math.abs(now - left) <= 1, `boss %${left} → %${now}`);
  await h.open('sonsuz'); await h.k('tehlike-lav').click(); await h.until(async () => /Lava Fissure/.test(await named(page)), 'tehlike adını söylemedi'); if (await page.locator('.adm').isVisible()) await page.keyboard.press('Escape'); await page.locator('.pause').click(); await page.waitForSelector('.sheet .btn'); await page.locator('.sheet .btn', { hasText: 'Back to Menu' }).click(); await h.until(async () => { if (await page.locator('.ask[open]').count()) await page.locator('.ask[open] button').last().click(); return !!await page.locator('.camp .btn.primary').count(); }, 'lobiye dönülmedi'); assert.doesNotMatch(await page.locator('body').innerText(), /Lava Fissure/);
  await run.close('İkinci Şans'); console.log(`ok: İkinci Şans boss'u %${left} canda bıraktı; çıkışta tehlikenin adı silindi`);
}
/* iPad yatay ve telefon dikey: Motor Odası'nın biçimi indikten sonra da Mağaza'nın sağ sütunu dikey akar; sayfa gizlenip yeniden görününce ve ekran dönünce bozulmaz. */
const PADS = { ipad: { width: 1180, height: 820 }, telefon: { width: 390, height: 844 } };
async function layout() {
  const s = fresh('alaz', 'Işıl'); s.enBolum = 120; s.altin = 50000; advanceStory(s); for (const id of Object.keys(SCENES)) seeScene(s, id);
  for (const [name, size] of Object.entries(PADS)) {
    const run = await open(s, '.camp .btn.primary', 'tr-TR', size), { page } = run, h = hand(page), home = async () => { await page.keyboard.press('Escape'); await page.waitForSelector('.camp .btn.primary'); };
    await h.k('ayar').click(); await page.locator('.engine .btn').click(); await page.waitForSelector('.room'); await page.locator('.room-bar .btn').last().click(); await page.waitForSelector('.camp .btn.primary');
    await h.k('magaza').click(); const column = async why => { const gaps = await page.locator('.shelf').evaluate(n => { const r = [...n.children].map(c => c.getBoundingClientRect()), w = n.getBoundingClientRect().width; return { dik: r.every((b, i) => !i || b.top >= r[i - 1].bottom - 1), dolu: r.every(b => b.width > w * 0.98), en: w }; }); assert.ok(gaps.dik && gaps.dolu && gaps.en > 300, `Mağaza ${name} ${why}: ${JSON.stringify(gaps)}`); assert.deepEqual(await spills(page), [], `Mağaza ${name} ${why}`); };
    await column('açılış'); await page.evaluate(async () => { const n = document.querySelector('.page'); n.style.display = 'none'; await new Promise(r => setTimeout(r, 120)); n.style.display = ''; }); await column('gizlenip açılınca'); await page.setViewportSize({ width: size.height, height: size.width }); await page.waitForTimeout(200); await column('dönünce'); await page.setViewportSize(size); await page.waitForTimeout(200); await column('geri dönünce');
    /* Altta kalan katman: sayfanın zemini ekranın dört köşesinde de en üsttedir, menüden ve odadan hiçbir öğe kalmamıştır */
    const sealed = async id => { const left = await page.evaluate(() => { const out = [...document.querySelectorAll('.home, .room, .gate, .talk')].map(n => n.className); for (const [x, y] of [[3, 3], [innerWidth - 3, 3], [3, innerHeight - 3], [innerWidth - 3, innerHeight - 3]]) { const n = document.elementsFromPoint(x, y).find(n => !n.closest('#band, #toast')); if (n && !n.closest('.page') && !/^(HTML|BODY|MAIN)$/.test(n.tagName)) out.push(`${n.tagName}.${n.className}`); } return out; }); assert.deepEqual(left, [], `${id} ${name}: alttaki katman`); };
    await sealed('magaza'); for (const id of ['demirci', 'runler', 'kostumler', 'vitrin', 'profil']) { await home(); await h.k(id).click(); await page.waitForSelector('.page'); await sealed(id); assert.deepEqual(await spills(page), [], `${id} ${name}`); }
    await home(); await run.close(`düzen ${name}`);
  }
  console.log('ok: Mağaza iPad yatayda ve telefonda dikey akar; gizlenip açılınca ve dönünce bozulmaz');
}

/* Kesedeki +: her sayfada, telefonda dik ve yan, iPad'de basılır; penceresi taşmaz ve her satırı kendi ekranını açar. */
const EARNS = { telefon: { width: 390, height: 844 }, yatay: { width: 844, height: 390 }, ipad: { width: 1180, height: 820 } };
const WAYS = [['altin', 'perde', '.road'], ['altin', 'gorev', '.duel'], ['altin', 'ocak', '.duel'], ['altin', 'altinZinciri', '.store'], ['kirik', 'ayna', '.duel'], ['kirik', 'kivilcim', '.forge'], ['kirik', 'kirikZinciri', '.store']];
async function purses() {
  const make = n => { const s = fresh('alaz', 'Işıl'); s.enBolum = n; s.altin = 1900000; s.kirik = 900; advanceStory(s); if (n === 1000) { chooseEnding(s, 'muhurle'); s.hikaye.finalSecimi = 'muhurle'; } for (const id of Object.keys(SCENES)) seeScene(s, id); s.hikaye.acilanAnilar = Object.keys(MEMORIES); return s; };
  await Promise.all(Object.entries(EARNS).map(async ([name, size]) => {
    const run = await open(make(700), '.camp .btn.primary', name === 'yatay' ? 'en-GB' : 'tr-TR', size), { page } = run, h = hand(page), home = async () => { if (!await page.locator('.camp').count()) await page.keyboard.press('Escape'); await page.waitForSelector('.camp .btn.primary'); };
    for (const id of ['', 'bolumler', 'demirci', 'ustalik', 'runler', 'tilsimlar', 'kostumler', 'ayna', 'vitrin', 'magaza']) {
      if (id) { await h.k(id).click(); await page.waitForSelector('.page'); } const list = await page.locator('.stock').evaluateAll(l => l.map(b => ({ k: b.dataset.k, big: b.getBoundingClientRect().height >= 44 }))); assert.ok(list.length && list.every(b => b.big), `${id} ${name}: ${JSON.stringify(list)}`); assert.deepEqual(await spills(page), [], `${id} ${name}`);
      for (const { k } of list) { await h.k(k).click(); await page.waitForSelector('.ask .route'); assert.deepEqual(await spills(page), [], `${id}/${k} ${name}`); await page.keyboard.press('Escape'); await page.waitForSelector('.ask', { state: 'detached' }); } await home();
    }
    for (const [para, yol, sayfa] of WAYS) { await h.k(`kazan-${para}`).click(); await h.k(`yol-${yol}`).click(); await page.waitForSelector(`.page${sayfa}${sayfa === '.store' ? ` [data-k=odul-${yol}].beckon` : ''}`); await home(); } await run.close(`kese ${name}`);
    const ring = await open(make(1000), '.camp .btn.primary', 'tr-TR', size), r = hand(ring.page); await r.k('sonsuz').click(); for (const para of ['oz', 'kul']) { await r.k(`kazan-${para}`).click(); await ring.page.locator('.ask .route').click(); await ring.page.waitForSelector('.endless [data-k=savas].beckon'); } assert.deepEqual(await spills(ring.page), [], `cember ${name}`); await ring.close(`kese ${name} çember`);
  }));
  console.log('ok: kesedeki her + kaynaklarını gösterdi, her satır kendi ekranını açtı');
}

try {
  const only = process.argv[2], run = (list) => Promise.all(Object.entries(list).filter(([id]) => !only || id === only).map(([, go]) => go()));
  /* Önce oyunun kendi yolu; sonra Admin Modu'yla hikâyenin üç kapısı ve canlı Sığınak ayrı bağlamlarda birlikte yürür. */
  await run({ ilk: firstRoom }); await run({ duello: apprentice }); await run({ ihanet: betrayal, kacis: escape, taht: throne, siginak: sanctuary }); await run({ sonsuz: endless, caglar: epochs, profil: record }); await run({ dil: tongue, sans: secondChance, duzen: layout, kese: purses }); await run({ tasma: fits });
} finally { await browser.close(); server.close(); }
