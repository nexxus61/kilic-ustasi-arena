/* izgara.cjs <çıktı> <genişlik> <png...> */
const { chromium } = require('playwright'), fs = require('fs'); const [, , out, W, ...f] = process.argv;
(async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1700, height: 900 } }); await p.setContent(`<body style="margin:0;background:#777;display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start">${f.map(x => `<img width="${W}" src="data:image/png;base64,${fs.readFileSync(x).toString('base64')}">`).join('')}`); await p.screenshot({ path: out, fullPage: true }); await b.close(); })();
