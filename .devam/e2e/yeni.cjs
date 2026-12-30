/* Yeni arayüzün ortak yardımcıları */
const { sunucu, ac, chromium } = require('./ortak.cjs');
const ok = (c, m) => console.log((c ? 'ok  ' : 'KÖTÜ ') + m), bekle = ms => new Promise(r => setTimeout(r, ms));
const HEP = ['hamleci', 'okcu', 'kalkanli', 'bekci'];
const V = (n, x = {}) => ({ v: 4, basladi: 1, kurucu: false, altin: 40, enBolum: n, kosu: null, demirci: { seviye: { namlu: 5, agiz: 0, kabza: 0, balcak: 0, zirh: 3 }, damga: { namlu: '', agiz: '', kabza: '', balcak: '', zirh: '' }, agirlik: 'denge' }, ustalik: { puan: { vur: 0, atil: 0, don: 0 }, secim: { vur: ['', '', ''], atil: ['', '', ''], don: ['', '', ''] } }, tanidik: HEP, deneme: {}, ...x });
const TEL = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
async function kosu(...isler) {
  const s = await sunucu('/home/user'), url = `http://localhost:${s.address().port}/kilic-ustasi-arena/v2/`, b = await chromium.launch();
  const kur = async (opt, v, ek) => { const x = await ac(b, 'about:blank', opt); await x.c.route('**/js/fight.js', async r => { const y = await r.fetch(); let t = (await y.text()).replace('return { pause, stop,', 'window.__w = () => w; return { pause, stop,'); if (ek) t = ek(t); r.fulfill({ response: y, body: t }); }); x.p.setDefaultTimeout(12000); await x.p.goto(url); await x.p.waitForSelector('.home'); if (v) { await koy(x.p, v); await x.p.reload(); await x.p.waitForSelector('.home'); } return x; };
  await Promise.all(isler.map(f => f({ kur, url, b }).catch(e => console.log(`KÖTÜ ${f.name} ${e.message.slice(0, 500)}`)))); await b.close(); s.close();
}
const kayit = p => p.evaluate(() => JSON.parse(localStorage.getItem('kua2_save'))?.veri);
const koy = (p, v) => p.evaluate(v => localStorage.setItem('kua2_save', JSON.stringify({ damga: Date.now() + 1000, veri: v })), v);
const yaz = (p, k) => p.locator(k).first().innerText();
const menu = async p => { if (await p.$('[data-k=menu]')) await p.click('[data-k=menu]'); await p.waitForSelector('.home'); };
const bitir = p => p.evaluate(() => { clearInterval(window.__k); window.__k = setInterval(() => { const go = document.querySelector('.meet .choices:not([inert]) .btn'); if (go) { (window.__m ||= []).push(document.querySelector('.meet h2').textContent); go.click(); } const w = __w(); if (w.phase !== 'fight') return; for (const e of w.enemies) if (e.state === 'roam') { e.bleed = 1; e.bleedBy = 1e6; } }, 40); });
const dur = p => p.evaluate(() => clearInterval(__k));
const dov = p => p.waitForFunction(() => window.__w && __w().phase === 'fight' && __w().enemies.some(e => e.state === 'roam'));
module.exports = { ok, bekle, V, TEL, kosu, kayit, koy, yaz, menu, bitir, dur, dov, HEP };
