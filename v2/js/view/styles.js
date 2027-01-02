/* ============================================================================
 * styles.js — Vitrin'in renkleri, süslerinin gücü ve amblemleri. Kuralları bilmez; savaş da burayı bilmez. Uyarının kırmızısı ve Ayna'nın moru
 * kılıcına verilmez, amblemler zeminden yalnızca bir ton koyudur: hiçbir görünüş savaşı okumayı zorlaştırmaz. Çağların renkleri de buradadır.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';

/* On çağın kimliği. ton, doy: zeminin rengi (soluk kalır, uyarının kırmızısına yaklaşmaz) • duvar: duvar taşının tonu • kenar: çerçeve • lamba: [alev, öz, ışıma]
 * boss: [post, gövde, metal, dikiş, boynuz] */
const age = (ton, doy, duvar, kenar, lamba, boss) => Object.freeze({ ton, doy, duvar, kenar, lamba, boss });
export const AGES = Object.freeze([
  age(284, 8, 270, '#8a6f3c', ['#ffb347', '#fff0c0', '255,178,84'], ['#4a3550', '#5d3f4d', '#8d93a6', '#f5c451', '#efe2c6']),
  age(196, 13, 200, '#7fa9b8', ['#8fe3ff', '#f0fdff', '143,227,255'], ['#2f5a66', '#3f7482', '#c4e6ee', '#aef0ff', '#dff8ff']),
  age(24, 13, 18, '#a8652f', ['#ff8a3c', '#ffe6b0', '255,138,60'], ['#4a2a1c', '#6b3a22', '#8a7466', '#ffab4a', '#d9b48c']),
  age(212, 12, 216, '#93a8c4', ['#cfe4ff', '#ffffff', '190,214,255'], ['#5c6b84', '#7588a6', '#d9e6f5', '#cfe4ff', '#f4f9ff']),
  age(338, 7, 330, '#a88a4e', ['#ffc15c', '#fff2cc', '255,193,92'], ['#4d2436', '#7a2f45', '#b9a27a', '#ffd166', '#f0dcb0']),
  age(260, 5, 255, '#6e6a78', ['#b8a8d8', '#f2ecff', '184,168,216'], ['#38343f', '#524d5c', '#8b8696', '#c9b8ee', '#bdb6c8']),
  age(42, 13, 38, '#b0975a', ['#ffe08a', '#fffbe0', '255,224,138'], ['#5a4a28', '#7d6838', '#c2ab74', '#ffe9a0', '#efe0b4']),
  age(312, 10, 320, '#8f5a72', ['#ff9ab8', '#ffe8f0', '255,154,184'], ['#45203a', '#642c50', '#a48a9c', '#ffb0cc', '#e8c8d8']),
  age(236, 9, 240, '#4f5688', ['#7f8cff', '#e4e8ff', '127,140,255'], ['#1f2238', '#30345a', '#6d739c', '#9fb0ff', '#aab2d8']),
  age(152, 9, 160, '#c0a95e', ['#ffe6a0', '#ffffff', '255,230,160'], ['#26403a', '#38605a', '#d5cfae', '#ffe9a8', '#fff6d6'])
]);
export const ageOf = cag => AGES[(cag || 1) - 1];

export const FOE = '205,176,255'; // Ayna'nın kılıcı
/* [ilk iki savuruş, üçüncüsü, DÖN]. Üçüncüsü hep daha parlaktır. */
export const TRACE = Object.freeze({
  gumus: ['236,243,255', '255,214,120', '150,220,255'], kor: ['255,176,120', '255,206,92', '255,158,92'], zumrut: ['150,240,180', '226,255,150', '110,226,170'],
  firtina: ['168,214,255', '255,255,255', '120,180,255'], ayna: ['255,196,236', '255,234,250', '240,158,224'], gunes: ['255,232,150', '255,250,214', '255,206,120'], kanliay: ['196,78,124', '236,140,170', '168,58,104'],
  koryagmuru: ['255,160,90', '255,220,130', '255,176,72'], kintsugi: ['255,210,110', '255,244,196', '232,184,84'], hiclik: ['104,132,150', '214,240,240', '78,104,124'], tutulma: ['150,178,240', '255,226,150', '120,150,220']
});
/* İzin süsü (lustre.js): [biçim, tane, kat]. kat: nadirlik arttıkça çoğalan hilal katmanı ve ışık; 3 ve üstü savuruştan sonra da bir an havada asılı kalır. */
export const SHEEN = Object.freeze({
  gumus: null, kor: ['koz', 7, 1], zumrut: ['yaprak', 7, 1], firtina: ['simsek', 3, 1], ayna: ['cam', 8, 2], gunes: ['isin', 9, 2], kanliay: ['hilal', 7, 3],
  koryagmuru: ['koz', 18, 4], kintsugi: ['damar', 6, 4], hiclik: ['alev', 11, 4], tutulma: ['hilal', 12, 4]
});
export const traceBy = id => TRACE[id] || TRACE.gumus, traceOf = kit => traceBy(kit.style?.iz);
/* [kıvılcımların renkleri, halkanın rengi, tanenin biçimi, gücü]; "sade"de her olay kendi rengini kullanır. Güç arttıkça tane, halka ve çizgi çoğalır. */
export const SPARK = Object.freeze({
  sade: null, kiraz: [['#ffffff', '#ffc4d8', '#f58fb4'], '255,176,204', 'yaprak', 1], yildiz: [['#ffffff', '#fff0b0', '#ffd166'], '255,226,140', 'yildiz', 2],
  kiragi: [['#ffffff', '#d6f6ff', '#9fe3f0'], '190,240,248', 'cam', 1], golge: [['#d9c8ff', '#8a63d2', '#4a3a78'], '163,123,255', 'cam', 2], bayram: [['#ffd166', '#86e3a6', '#7cc4ff', '#f58fb4', '#ffffff'], '255,255,255', 'yaprak', 3],
  supernova: [['#ffffff', '#fff2c0', '#ffc247', '#8fe3ff'], '255,232,160', 'yildiz', 4], ejder: [['#eafff2', '#7df0b8', '#22c488', '#ffe08a'], '110,240,180', 'alev', 4], gokkirigi: [['#ffffff', '#b8f2ff', '#58c8ff', '#2f7fe0'], '130,214,255', 'cam', 4]
});
/* Mağaza'nın "Son Vuruş" ışıkları: rafta yoktur, yalnızca odayı bitiren vuruşta açılır. */
export const STORE_SPARK = Object.freeze({
  kintsugi: [['#ffffff', '#ffe49a', '#d99a2b'], '255,214,120', 'yildiz', 3], kiragiPatlama: [['#ffffff', '#c8f0ff', '#7cc4ff'], '180,226,255', 'cam', 3], kulCicegi: [['#e8e2ee', '#a8a3ae', '#ff9a5a'], '214,206,224', 'yaprak', 3]
});
export const sparkBy = id => SPARK[id] || STORE_SPARK[id] || null;
/* Amblemin ışığı (crest.js): [rengi, gücü]. 1: zeminde soluk bir ton • 2: nefes alan ışık • 3: dönen halka ve taneler • 4: bunlara ek olarak kahramanın ayağının altında taşıdığı mühür */
export const CREST = Object.freeze({ kilic: null, ay: ['176,208,255', 1], gunes: ['255,214,120', 2], zirve: ['170,232,214', 1], kirik: ['190,222,244', 2], cark: ['240,200,120', 3], anka: ['255,178,92', 4], tac: ['255,222,130', 4], goz: ['120,236,190', 4] });
/* Nadirliğin rengi: kartın çerçevesi, unvanın kuşağı (menu.css → --rar ile aynı) */
export const RARITY = Object.freeze(['168,155,166', '111,182,255', '224,138,206', '255,194,74', '255,232,160']);
const path = (g, pts) => { g.beginPath(); pts.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };
const spin = (g, n, draw) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i * TAU / n); draw(i); g.restore(); } };
/* Ortası (0, 0), yarıçapı 120 birim. Rengi çağıran verir. */
export const EMBLEM = Object.freeze({
  kilic(g) { for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.72); path(g, [[0, -118], [10, -98], [8, 52], [30, 56], [30, 66], [7, 66], [7, 104], [-7, 104], [-7, 66], [-30, 66], [-30, 56], [-8, 52], [-10, -98]]); g.restore(); } },
  ay(g) { g.beginPath(); g.arc(0, 0, 104, 0.7, TAU - 0.7); g.arc(46, 0, 76, TAU - 1.07, 1.07, true); g.closePath(); g.fill(); g.save(); g.translate(62, 0); spin(g, 4, () => path(g, [[0, -30], [6, 0], [-6, 0]])); g.restore(); },
  gunes(g) { g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill(); spin(g, 12, i => path(g, [[-11, -56], [11, -56], [0, i % 2 ? -92 : -118]])); },
  zirve(g) { path(g, [[-116, 74], [-34, -66], [-8, -22], [-24, 2], [-46, 40], [-66, 74]]); path(g, [[-44, 74], [28, -98], [116, 74], [62, 74], [40, 20], [26, -36], [8, 22], [-12, 74]]); g.fillRect(-116, 84, 232, 10); },
  kirik(g) { spin(g, 7, i => { const r = [112, 92, 118, 84, 104, 96, 110][i]; path(g, [[8, -14], [r * 0.36, -r * 0.62], [r * 0.2, -r], [-r * 0.26, -r * 0.86], [-6, -18]]); }); },
  cark(g) { g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.arc(0, 0, 58, 0, TAU, true); g.fill(); g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.fill(); spin(g, 8, () => { path(g, [[-13, -80], [-9, -112], [9, -112], [13, -80]]); }); spin(g, 4, () => path(g, [[-6, -62], [6, -62], [6, -14], [-6, -14]])); },
  anka(g) {
    for (const s of [-1, 1]) { g.save(); g.scale(s, 1); path(g, [[7, -12], [26, -58], [58, -92], [112, -106], [98, -78], [112, -66], [90, -50], [98, -34], [72, -24], [76, -8], [48, 0], [20, 20]]); path(g, [[9, 32], [22, 50], [38, 104], [14, 74]]); g.restore(); }
    path(g, [[0, -88], [11, -70], [8, -50], [15, -18], [12, 24], [0, 52], [-12, 24], [-15, -18], [-8, -50], [-11, -70]]); path(g, [[0, -116], [7, -92], [-7, -92]]); path(g, [[-5, 46], [5, 46], [5, 86], [0, 118], [-5, 86]]);
  },
  tac(g) { path(g, [[-90, 54], [-110, -44], [-58, 4], [-38, -82], [0, -14], [38, -82], [58, 4], [110, -44], [90, 54]]); g.fillRect(-92, 64, 184, 20); for (const [x, y, r] of [[-110, -56, 9], [-38, -95, 10], [0, -30, 9], [38, -95, 10], [110, -56, 9]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } },
  goz(g) {
    g.beginPath(); g.moveTo(-116, 8); g.quadraticCurveTo(0, -92, 116, 8); g.quadraticCurveTo(0, 98, -116, 8); g.closePath(); g.moveTo(42, 4); g.arc(0, 4, 42, 0, TAU, true); g.fill(); path(g, [[0, -34], [10, 4], [0, 42], [-10, 4]]);
    for (const [x, y, a] of [[-72, -56, -0.5], [-38, -76, -0.24], [0, -84, 0], [38, -76, 0.24], [72, -56, 0.5]]) { g.save(); g.translate(x, y); g.rotate(a); path(g, [[-8, 8], [0, -30], [8, 8]]); g.restore(); }
  }
});
/* Vitrin kartındaki küçük resim. size: tuvalin kenarı. Nadir olan kartta da gösterişlidir: izin katmanı, parıltının tanesi, amblemin ışığı artar. */
export function drawPiece(g, kind, id, size) {
  const c = size / 2; g.save(); g.translate(c, c);
  if (kind === 'iz') {
    const rank = SHEEN[id]?.[2] || 0; traceBy(id).forEach((color, i) => { const r = size * (0.44 - i * 0.12), a = -2.5 + i * 0.35, b = 0.5 + i * 0.35; if (rank > 2) { g.strokeStyle = `rgba(${color},0.3)`; g.lineWidth = size * 0.15; g.beginPath(); g.arc(0, 0, r - size * 0.01, a, b); g.stroke(); } g.strokeStyle = `rgb(${color})`; g.lineWidth = size * 0.075; g.beginPath(); g.arc(0, 0, r, a, b); g.stroke(); if (rank > 1) { g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = size * 0.02; g.beginPath(); g.arc(0, 0, r, a + 0.5, b); g.stroke(); } });
    for (let i = 0; i < rank * 2; i++) { const a = 1 + i * 0.52, r = size * (0.2 + (i * 37 % 23) / 100), k = size * (0.018 + rank * 0.006) * (i % 2 ? 1 : 1.5); g.fillStyle = `rgb(${traceBy(id)[i % 3]})`; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); path(g, [[0, -k * 1.7], [k, 0], [0, k * 1.7], [-k, 0]]); g.restore(); }
  } else if (kind === 'parilti') {
    const look = sparkBy(id), rank = look?.[3] || 0, list = look?.[0] || ['#ffffff', '#ffd166', '#bfe4ff'], n = 10 + rank * 2;
    if (rank > 2) { g.fillStyle = `rgba(${look[1]},0.24)`; g.beginPath(); g.arc(0, 0, size * 0.4, 0, TAU); g.fill(); g.strokeStyle = `rgba(${look[1]},0.8)`; g.lineWidth = size * 0.02; g.beginPath(); g.arc(0, 0, size * 0.46, 0, TAU); g.stroke(); }
    spin(g, n, i => { g.fillStyle = list[i % list.length]; const r = size * (i % 2 ? 0.44 : 0.3); path(g, [[-size * 0.045, -r * 0.5], [size * 0.045, -r * 0.5], [0, -r]]); }); if (rank > 1) { g.fillStyle = '#ffffff'; spin(g, 4, () => path(g, [[-size * 0.03, 0], [0, -size * 0.2], [size * 0.03, 0]])); }
  } else {
    const [rgb, rank] = CREST[id] || ['201,180,138', 0]; if (rank > 1) { const light = g.createRadialGradient(0, 0, 0, 0, 0, c); light.addColorStop(0, `rgba(${rgb},${0.16 + rank * 0.07})`); light.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = light; g.fillRect(-c, -c, size, size); } // kart bir kez boyanır, geçiş burada pahalı değildir
    g.scale(size / 262, size / 262); g.fillStyle = `rgb(${rgb})`; EMBLEM[id](g);
  }
  g.restore();
}
