/* g.cjs <ekranlar> <cihazlar> [kayıt]: yeni arayüzün fotoğrafları. */
const { sunucu, ac, chromium } = require('./ortak.cjs'), fs = require('fs'); const bekle = ms => new Promise(r => setTimeout(r, ms));
const K = { yeni: null,
 orta: { v: 4, basladi: 1, kurucu: false, altin: 1340, enBolum: 26, kosu: { bolum: 27, can: 0.64 }, demirci: { seviye: { namlu: 5, agiz: 3, kabza: 2, balcak: 1, zirh: 4 }, damga: { namlu: '', agiz: '', kabza: '', balcak: '', zirh: '' }, agirlik: 'denge' }, ustalik: { puan: { vur: 1, atil: 0, don: 0 }, secim: { vur: ['saplama', '', ''], atil: ['', '', ''], don: ['', '', ''] } }, tanidik: ['hamleci', 'okcu', 'kalkanli', 'bekci'], deneme: { karma_kolay: { oda: 8, sure: 93400, kac: 3 }, okcu_kolay: { oda: 2, sure: 0, kac: 1 } } } };
const C = { tel: [390, 844, 1], dar: [320, 568, 1], yat: [844, 390, 1], yatdar: [568, 320, 1], tab: [820, 1180, 1], tabyat: [1180, 820, 1], masa: [1280, 800, 0] };
const [, , ekran, cihaz, kayit = 'orta'] = process.argv;
(async () => { const s = await sunucu('/home/user'), url = `http://localhost:${s.address().port}/kilic-ustasi-arena/v2/`, b = await chromium.launch();
 const bak = async (ad) => { const [w, h, m] = C[ad], { c, p, hata } = await ac(b, url, { viewport: { width: w, height: h }, hasTouch: !!m, isMobile: !!m });
  await p.waitForSelector('.home'); if (K[kayit]) { await p.evaluate(v => localStorage.setItem('kua2_save', JSON.stringify({ damga: Date.now() + 1000, veri: v })), K[kayit]); await p.reload(); await p.waitForSelector('.home'); }
  const cek = async (n, full) => { await p.screenshot({ path: `g_${n}_${ad}${kayit === 'yeni' ? '0' : ''}.png`, fullPage: !!full }); const t = await p.evaluate(() => { const W = innerWidth, kotu = []; for (const e of document.querySelectorAll('button, a, h1, h2, h3, p, b, small, span:not(.sr), dd')) { const r = e.getBoundingClientRect(); if (!r.width || e.closest('.sr, [hidden]')) continue; if (r.left < -1 || r.right > W + 1) kotu.push('TAŞMA ' + (e.className || e.tagName) + ' ' + e.textContent.slice(0, 24)); if (e.matches('button, a.btn') && (r.height < 43.5 || r.width < 43.5)) kotu.push(`KÜÇÜK ${e.className} ${r.width | 0}×${r.height | 0}`); if (e.scrollWidth > e.clientWidth + 1 && e.matches('button, h1, h2')) kotu.push('SIĞMAZ ' + e.className + ' ' + e.textContent.slice(0, 24)); } return [document.documentElement.scrollWidth, document.documentElement.scrollHeight, ...kotu.slice(0, 6)]; }); console.log(ad, n, t.join(' | ')); };
  const menu = async () => { if (await p.$('[data-k=menu]')) { await p.click('[data-k=menu]'); await p.waitForSelector('.home'); } };
  for (const e of ekran.split(',')) { try {
   if (e === 'ev') { await menu(); await bekle(1300); await cek('ev'); }
   if (e === 'yol') { await menu(); await p.click('[data-k=bolumler]'); await bekle(300); await cek('yol'); }
   if (e === 'demirci' || e === 'ustalik') { await menu(); await p.click(`[data-k=${e}]`); await bekle(900); await cek(e); await cek(e + 'T', true); }
   if (e === 'antrenman') { await menu(); await p.click('[data-k=antrenman]'); await bekle(300); await cek(e); }
   if (e === 'rehber') { await menu(); await p.click('[data-k=rehber]'); await bekle(1100); await cek(e, true); }
   if (e === 'ayar') { await menu(); await p.click('[data-k=ayar]'); await bekle(1500); await cek(e, true); }
   if (e === 'savas') { await menu(); await p.click('[data-k=gir]'); await bekle(1500); await cek('tanitim'); if (await p.$('.meet .btn')) { await p.click('.meet .btn.primary'); } await bekle(1500); await cek('savas'); await p.keyboard.press('Escape'); await bekle(300); await cek('dur'); await p.click('.rest .btn:last-child'); await p.waitForSelector('.home'); }
  } catch (x) { console.log(ad, e, 'KÖTÜ', x.message.slice(0, 200)); } }
  console.log(ad, hata.length ? hata.slice(0, 4) : 'temiz'); await c.close(); };
 await Promise.all(cihaz.split(',').map(x => bak(x).catch(e => console.log(x, 'KÖTÜ', e.message.slice(0, 300))))); await b.close(); s.close(); })();
