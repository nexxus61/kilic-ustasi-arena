/* ============================================================================
 * draw-arena.js — Beş arena teması ve Ayna arenası: zemin, ızgara, duvar ve çevre süsleri. Zemin renkleri bilerek
 * nötrdür; kimliği ızgara, sınır ve kenar süsleri verir, uyarılar ve mermiler her temada aynı netlikte okunur.
 * Zemin bir kez, ekranın gerçek çözünürlüğünde (zoom × dpr) hazırlanır ve ölçeklenmeden kopyalanır; yalnızca
 * önbellek MAX_BYTES'ı aşacaksa (büyük retina) daha düşük çözünürlükte hazırlanıp büyütülerek çizilir.
 * Yalnızca data.js ve draw-kit.js'i import eder.
 * ==========================================================================*/
import { ARENA_W as W, ARENA_H as H } from './data.js';
import { TAU, disc, halo, ink } from './draw-kit.js';

const MAX_BYTES = 32 * 1024 * 1024, MAX_K = Math.sqrt(MAX_BYTES / (W * H * 4)); // önbelleğin bellek tavanı ve karşılığı olan ölçek
const EDGE = 52;                    // sınır çizgisinin yeri; dışı duvardır
const hash = n => { const s = Math.sin(n * 91.7) * 43758.5453; return s - Math.floor(s); };

/* ==================== IZGARALAR ==================== */
function squares(from, step, inset) {
  const p = new Path2D();
  for (let x = from; x < W - inset; x += step) { p.moveTo(x, inset); p.lineTo(x, H - inset); }
  for (let y = from; y < H - inset; y += step) { p.moveTo(inset, y); p.lineTo(W - inset, y); }
  return p;
}
function hexagons(r) { // buz karoları
  const p = new Path2D(), dx = r * Math.sqrt(3), dy = r * 1.5;
  for (let row = 0, y = EDGE; y < H; row++, y += dy) for (let x = EDGE + (row % 2 ? dx / 2 : 0); x < W; x += dx) {
    p.moveTo(x - dx / 2, y - r / 2); p.lineTo(x, y - r); p.lineTo(x + dx / 2, y - r / 2); p.lineTo(x + dx / 2, y + r / 2);
  }
  return p;
}
function bricks(h, w) { // şaşırtmalı tuğla
  const p = new Path2D();
  for (let row = 0, y = EDGE; y < H - EDGE; row++, y += h) {
    p.moveTo(EDGE, y); p.lineTo(W - EDGE, y);
    for (let x = EDGE + (row % 2 ? w / 2 : 0); x < W - EDGE; x += w) { p.moveTo(x, y); p.lineTo(x, Math.min(H - EDGE, y + h)); }
  }
  return p;
}
function flagstones(h) { // düzensiz mahzen taşları
  const p = new Path2D();
  for (let row = 0, y = EDGE; y < H - EDGE; row++, y += h) {
    p.moveTo(EDGE, y); p.lineTo(W - EDGE, y);
    for (let i = 0, x = EDGE + 40 + hash(row) * 90; x < W - EDGE; i++, x += 90 + hash(row * 31 + i) * 120) { p.moveTo(x, y); p.lineTo(x + (hash(row + i * 7) - 0.5) * 26, Math.min(H - EDGE, y + h)); }
  }
  return p;
}
function sunMosaic() { // baklava dilimi + merkezden açılan halkalar
  const p = new Path2D(), s = 156;
  for (let x = -H; x < W + H; x += s) { p.moveTo(x, 0); p.lineTo(x + H, H); p.moveTo(x, H); p.lineTo(x + H, 0); }
  for (const r of [150, 330, 520]) { p.moveTo(W / 2 + r, H / 2); p.arc(W / 2, H / 2, r, 0, TAU); }
  return p;
}
function mirrorGrid() { // kare ızgara + yansıma halkaları
  const p = squares(80, 120, 0);
  for (const r of [120, 260, 420]) { p.moveTo(W / 2 + r, H / 2); p.arc(W / 2, H / 2, r, 0, TAU); }
  return p;
}

/* ==================== SÜSLER (yalnızca önbelleğe çizilir) ==================== */
/* Zemine dağılan küçük, düşük karşıtlıklı izler. fn(x, y, i) */
function scatter(n, seed, fn) {
  for (let i = 0; i < n; i++) fn(EDGE + 40 + hash(seed + i) * (W - EDGE * 2 - 80), EDGE + 40 + hash(seed + i + 500) * (H - EDGE * 2 - 80), i);
}
/* Dört duvar boyunca eşit aralıkla. fn, duvarın iç yüzü (0,0) ve arena +y yönünde olacak biçimde çağrılır. */
function alongWalls(c, step, fn) {
  const put = (x, y, a, i) => { c.save(); c.translate(x, y); c.rotate(a); fn(i); c.restore(); };
  let i = 0;
  for (let x = EDGE + step / 2; x < W - EDGE; x += step) { put(x, EDGE, 0, i++); put(x, H - EDGE, Math.PI, i++); }
  for (let y = EDGE + step / 2; y < H - EDGE; y += step) { put(EDGE, y, -Math.PI / 2, i++); put(W - EDGE, y, Math.PI / 2, i++); }
}
function crack(c, x, y, seed, len, n = 4) {
  c.beginPath(); c.moveTo(x, y);
  for (let i = 0, a = hash(seed) * TAU; i < n; i++) { a += (hash(seed + i) - 0.5) * 1.5; x += Math.cos(a) * len; y += Math.sin(a) * len; c.lineTo(x, y); if (i === 1) { c.lineTo(x + Math.cos(a + 1.1) * len * 0.7, y + Math.sin(a + 1.1) * len * 0.7); c.moveTo(x, y); } }
  c.stroke();
}
function corners(c, fn) { for (const [x, y, a] of [[EDGE, EDGE, 0], [W - EDGE, EDGE, 1], [W - EDGE, H - EDGE, 2], [EDGE, H - EDGE, 3]]) { c.save(); c.translate(x, y); c.rotate(a * Math.PI / 2); fn(c); c.restore(); } }

/* floor: zemin • wall: duvar • grid/line: ızgara ve rengi • edge: sınır çizgisi • lamp: [ışıma, alev] • mote: havada süzülen toz
 * back: arenanın dışı • paint: süsler */
const THEMES = [
  { // Taş Avlu
    floor: '#3a2e28', wall: '#2a201b', line: 'rgba(0,0,0,0.24)', edge: 'rgba(245,196,81,0.45)', lamp: ['#ff9a3c', '#ffb84d'],
    mote: 'rgba(255,195,90,0.55)', back: ['#3a2924', '#1f1622', '#0e0a12'], grid: squares(60, 110, 50),
    paint(c) {
      scatter(60, 3, (x, y, i) => { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.07)' : 'rgba(255,235,210,0.035)'; c.fillRect(60 + Math.floor((x - 60) / 110) * 110 + 1, 60 + Math.floor((y - 60) / 110) * 110 + 1, 108, 108); });
      c.strokeStyle = 'rgba(0,0,0,0.26)'; c.lineWidth = 2; scatter(26, 40, (x, y, i) => crack(c, x, y, i, 17));
      scatter(70, 90, (x, y, i) => disc(c, x, y, 1.5 + hash(i) * 2.5, i % 3 ? 'rgba(0,0,0,0.2)' : 'rgba(214,196,170,0.14)'));
      alongWalls(c, 132, i => { ink(c, 'M-60,-50 L60,-50 L60,-8 L-60,-8 Z', i % 2 ? '#352820' : '#3d2f26', '#1b1410', 2); ink(c, 'M-60,-29 L60,-29 M0,-50 L0,-29 M-30,-29 L-30,-8 M30,-29 L30,-8', null, '#1b1410', 2); if (i % 5 === 2) ink(c, 'M-34,4 Q-20,-9 -6,3 Q8,-8 24,4 Q30,12 12,11 Q-10,15 -34,4 Z', 'rgba(104,132,74,0.4)', null); });
    }
  },
  { // Buzul Tapınak
    floor: '#1f2a33', wall: '#17222c', line: 'rgba(143,216,255,0.15)', edge: 'rgba(143,216,255,0.6)', lamp: ['#6fc8ff', '#e2f7ff'],
    mote: 'rgba(214,241,255,0.6)', back: ['#22333f', '#131d29', '#080d14'], grid: hexagons(76),
    paint(c) {
      scatter(34, 11, (x, y, i) => { c.fillStyle = 'rgba(226,244,255,0.035)'; c.beginPath(); c.ellipse(x, y, 34 + hash(i) * 60, 14 + hash(i + 9) * 22, hash(i) * 3, 0, TAU); c.fill(); });
      c.strokeStyle = 'rgba(190,232,255,0.17)'; c.lineWidth = 1.8; scatter(22, 60, (x, y, i) => crack(c, x, y, i + 20, 30, 5));
      alongWalls(c, 118, i => {
        ink(c, 'M-59,-50 L59,-50 L59,-8 L-59,-8 Z', i % 2 ? '#22323f' : '#1d2b37', '#0e161d', 2); ink(c, 'M-52,-44 L44,-44', null, 'rgba(190,232,255,0.2)', 2);
        ink(c, 'M-59,-4 Q-44,7 -28,1 Q-10,12 8,2 Q26,10 40,1 Q52,6 59,-4 Z', 'rgba(220,241,252,0.34)', null); // rüzgârla birikmiş kar
        if (i % 4 === 1) { ink(c, 'M-15,-2 L-10,-34 L-3,-2 Z M-5,-2 L4,-46 L13,-2 Z M11,-2 L18,-28 L24,-2 Z', '#4f88a6', '#0e161d', 2); ink(c, 'M-10,-28 L-9,-6 M4,-38 L5,-6 M18,-23 L18,-6', null, 'rgba(226,247,255,0.7)', 2); }
      });
    }
  },
  { // Kızıl Hisar: kırmızı yalnızca duvardaki sancaklardadır
    floor: '#2b2324', wall: '#211a1b', line: 'rgba(201,133,90,0.17)', edge: 'rgba(201,133,90,0.7)', lamp: ['#ff8a3c', '#ffcf8a'],
    mote: 'rgba(233,168,120,0.5)', back: ['#33262a', '#1a1218', '#0c080c'], grid: bricks(100, 200),
    paint(c) {
      scatter(46, 21, (x, y, i) => { const row = Math.floor((y - EDGE) / 100), off = row % 2 ? 100 : 0; c.fillStyle = i % 2 ? 'rgba(0,0,0,0.10)' : 'rgba(255,225,205,0.03)'; c.fillRect(EDGE + off + Math.floor((x - EDGE - off) / 200) * 200 + 1, EDGE + row * 100 + 1, 198, 98); });
      for (let y = EDGE + 100; y < H - EDGE; y += 200) for (let x = EDGE + 100; x < W - EDGE; x += 400) { disc(c, x, y, 5, '#3b302f', 'rgba(201,133,90,0.45)', 1.6); disc(c, x - 1.4, y - 1.4, 1.4, 'rgba(255,220,190,0.4)'); } // demir perçinler
      c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2; scatter(16, 70, (x, y, i) => crack(c, x, y, i + 50, 20));
      alongWalls(c, 150, i => {
        ink(c, 'M-75,-50 L75,-50 L75,-8 L-75,-8 Z', i % 2 ? '#2d2424' : '#342a29', '#130e0f', 2); ink(c, 'M-60,-8 L-60,-20 L-36,-20 L-36,-8 M36,-8 L36,-20 L60,-20 L60,-8', '#3b302f', '#130e0f', 2);
        if (i % 3 === 0) { ink(c, 'M-17,-47 L17,-47 L17,-6 L0,-15 L-17,-6 Z', '#7d3a33', '#130e0f', 2.2); ink(c, 'M-17,-42 L17,-42 M0,-37 L7,-28 L0,-19 L-7,-28 Z', null, '#c9855a', 2); }
      });
    }
  },
  { // Gölge Mahzen
    floor: '#23262b', wall: '#1a1c21', line: 'rgba(143,123,208,0.19)', edge: 'rgba(143,123,208,0.7)', lamp: ['#8f7bd0', '#e0d6ff'],
    mote: 'rgba(188,172,240,0.5)', back: ['#262433', '#14121d', '#08070d'], grid: flagstones(92),
    paint(c) {
      scatter(40, 31, (x, y, i) => { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.13)' : 'rgba(220,215,255,0.022)'; c.beginPath(); c.ellipse(x, y, 40 + hash(i) * 70, 20 + hash(i + 3) * 30, hash(i) * 3, 0, TAU); c.fill(); });
      c.strokeStyle = 'rgba(0,0,0,0.34)'; c.lineWidth = 2; scatter(26, 80, (x, y, i) => crack(c, x, y, i + 80, 19, 5));
      alongWalls(c, 140, i => {
        ink(c, 'M-70,-50 L70,-50 L70,-8 L-70,-8 Z', i % 2 ? '#24262d' : '#292b33', '#0c0d11', 2);
        if (i % 2) { c.strokeStyle = '#565b6b'; c.lineWidth = 2.4; for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(-40 + k * 16, -34 + Math.sin(k / 5 * Math.PI) * 18, 7, 4, k % 2 ? 0.3 : -0.3, 0, TAU); c.stroke(); } } // sarkan zincir
        else if (i % 4 === 0) { ink(c, 'M-14,-3 L-9,-30 L-1,-3 Z M-3,-3 L6,-42 L14,-3 Z', '#5b4a99', '#0c0d11', 2); ink(c, 'M-9,-24 L-7,-7 M6,-34 L7,-7', null, 'rgba(224,214,255,0.6)', 1.8); }
      });
      corners(c, k => { k.strokeStyle = 'rgba(214,208,240,0.2)'; k.lineWidth = 1.6; k.beginPath(); for (let i = 0; i <= 4; i++) { const a = i * Math.PI / 8; k.moveTo(0, 0); k.lineTo(Math.cos(a) * 96, Math.sin(a) * 96); } for (const r of [30, 56, 84]) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 8, b = a + Math.PI / 8; k.moveTo(Math.cos(a) * r, Math.sin(a) * r); k.quadraticCurveTo(Math.cos((a + b) / 2) * r * 0.84, Math.sin((a + b) / 2) * r * 0.84, Math.cos(b) * r, Math.sin(b) * r); } k.stroke(); }); // örümcek ağı
    }
  },
  { // Altın Zirve
    floor: '#2e2b24', wall: '#24211b', line: 'rgba(232,207,138,0.15)', edge: 'rgba(232,207,138,0.8)', lamp: ['#ffe08a', '#fff7d6'],
    mote: 'rgba(255,236,180,0.6)', back: ['#38332a', '#1c1920', '#0c0a10'], grid: sunMosaic(),
    paint(c) {
      c.save(); c.translate(W / 2, H / 2); // merkez güneş mozaiği
      for (let i = 0; i < 24; i++) { c.save(); c.rotate(i * TAU / 24); ink(c, i % 2 ? 'M154,-9 L226,0 L154,9 Z' : 'M154,-13 L316,0 L154,13 Z', 'rgba(232,207,138,0.07)', 'rgba(232,207,138,0.16)', 1.6); c.restore(); }
      disc(c, 0, 0, 96, 'rgba(232,207,138,0.05)', 'rgba(232,207,138,0.22)', 2); c.restore();
      c.strokeStyle = 'rgba(255,248,226,0.055)'; c.lineWidth = 3; scatter(24, 50, (x, y, i) => crack(c, x, y, i + 120, 44, 5)); // mermer damarı
      alongWalls(c, 136, i => {
        ink(c, 'M-68,-50 L68,-50 L68,-8 L-68,-8 Z', i % 2 ? '#37332a' : '#3e392e', '#15120d', 2); ink(c, 'M-60,-43 L60,-43 M-60,-15 L60,-15', null, 'rgba(232,207,138,0.42)', 2);
        if (i % 2 === 0) { ink(c, 'M-17,-50 L17,-50 L13,-42 L13,-12 L17,-4 L-17,-4 L-13,-12 L-13,-42 Z', '#a98f52', '#15120d', 2); ink(c, 'M-6,-41 L-6,-12 M0,-41 L0,-12 M6,-41 L6,-12', null, 'rgba(255,244,208,0.5)', 1.8); } // sütun
        else ink(c, 'M0,-39 L4,-31 L13,-29 L4,-26 L0,-18 L-4,-26 L-13,-29 L-4,-31 Z', '#cdb06a', '#15120d', 1.6);
      });
    }
  },
  { // Ayna arenası
    floor: '#151a30', wall: '#0f1326', line: 'rgba(120,210,255,0.15)', edge: 'rgba(168,190,255,0.65)', lamp: ['#7f9dff', '#eaf2ff'],
    mote: 'rgba(190,214,255,0.5)', back: ['#1c2344', '#10122a', '#06070f'], grid: mirrorGrid(),
    paint(c) {
      c.save(); c.beginPath(); c.rect(EDGE, EDGE, W - EDGE * 2, H - EDGE * 2); c.clip(); // cam üstünden geçen ışık bantları
      for (const [x, w, a] of [[180, 90, 0.030], [330, 26, 0.045], [900, 150, 0.024], [1120, 34, 0.040], [1640, 110, 0.030], [1800, 22, 0.045]]) { c.fillStyle = `rgba(210,226,255,${a})`; c.beginPath(); c.moveTo(x + 420, 0); c.lineTo(x + 420 + w, 0); c.lineTo(x + w - 280, H); c.lineTo(x - 280, H); c.closePath(); c.fill(); }
      c.restore();
      c.save(); c.translate(W / 2, H / 2); // iki yarıya bölünmüş ayna: karşılıklı iki kılıç
      ink(c, 'M0,-250 L0,250', null, 'rgba(200,220,255,0.16)', 2);
      for (const s of [1, -1]) { c.save(); c.scale(s, 1); c.rotate(0.62); ink(c, 'M-7,58 L7,58 L7,-84 L0,-104 L-7,-84 Z M-24,58 L24,58 L24,66 L-24,66 Z M-5,66 L5,66 L5,92 L-5,92 Z', s > 0 ? 'rgba(127,216,255,0.07)' : 'rgba(160,123,240,0.09)', s > 0 ? 'rgba(127,216,255,0.24)' : 'rgba(160,123,240,0.28)', 2); c.restore(); }
      c.restore();
      alongWalls(c, 124, i => {
        ink(c, 'M-62,-50 L62,-50 L62,-8 L-62,-8 Z', i % 2 ? '#171d38' : '#1b2242', '#080a16', 2);
        ink(c, 'M-20,-46 L0,-48 L20,-46 L26,-28 L20,-11 L0,-9 L-20,-11 L-26,-28 Z', '#2b3666', '#8b9be0', 2); ink(c, 'M-13,-16 L6,-42 M-3,-14 L14,-37', null, 'rgba(226,236,255,0.5)', 2.2); // çerçeveli ayna
        if (i % 3 === 1) ink(c, 'M-30,1 L-22,14 L-12,3 Z M16,2 L30,12 L34,1 Z M-2,3 L4,18 L10,4 Z', 'rgba(150,180,255,0.3)', 'rgba(220,232,255,0.4)', 1.2); // düşmüş cam kırıkları
      });
    }
  }
];
export const MIRROR_THEME = THEMES.length - 1;
export const themeOf = id => THEMES[id];

const LAMPS = [
  [180, 62], [680, 62], [1100, 62], [1520, 62], [2020, 62], [180, H - 62], [1100, H - 62], [2020, H - 62]
].map(([x, y]) => ({ x, y }));

/* ==================== ZEMİN ÖNBELLEĞİ ==================== */
let floor = null, active = THEMES[0], built = ''; // built: önbellekteki tema ve çözünürlük
let grown = false, rx = 1, ry = 1;                 // grown: önbellek küçük tutuldu; bir pikseli ekranda rx × ry piksel

function plain(c, t) {
  c.fillStyle = t.floor; c.fillRect(0, 0, W, H);
  c.strokeStyle = t.line; c.lineWidth = 2; c.stroke(t.grid);
  c.strokeStyle = t.edge; c.lineWidth = 8; c.strokeRect(EDGE, EDGE, W - EDGE * 2, H - EDGE * 2);
}
/* Yalnızca ekran boyutu/çözünürlüğü veya tema değişince çağrılır. screenK: oyun birimi başına ekran pikseli. */
export function prepareFloor(id, screenK) {
  active = THEMES[id];
  grown = screenK > MAX_K;
  /* Tavandaki ölçekte aşağı yuvarlanır: bir piksel fazlası da bellek sınırını aşardı. */
  const k = Math.min(screenK, MAX_K), key = `${id}@${k}`, whole = grown ? Math.floor : Math.ceil, w = whole(W * k), h = whole(H * k);
  rx = W * screenK / w; ry = H * screenK / h;
  if (floor && built === key) return; // yalnızca pencere değişti (adres çubuğu): zemin aynı
  built = key;
  if (!floor) floor = document.createElement('canvas');
  floor.width = w; floor.height = h;
  const c = floor.getContext('2d', { alpha: false });
  if (!c) { floor = null; return; }
  c.setTransform(k, 0, 0, k, 0, 0); c.lineJoin = c.lineCap = 'round';
  const t = active;
  c.fillStyle = t.wall; c.fillRect(0, 0, W, H);
  c.fillStyle = t.floor; c.fillRect(EDGE, EDGE, W - EDGE * 2, H - EDGE * 2);
  c.save(); c.beginPath(); c.rect(EDGE, EDGE, W - EDGE * 2, H - EDGE * 2); c.clip();
  c.strokeStyle = t.line; c.lineWidth = 2; c.stroke(t.grid); c.restore();
  t.paint(c);
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 16; c.strokeRect(EDGE, EDGE, W - EDGE * 2, H - EDGE * 2);
  c.strokeStyle = t.edge; c.lineWidth = 7; c.strokeRect(EDGE, EDGE, W - EDGE * 2, H - EDGE * 2);
  for (const { x, y } of LAMPS) { ink(c, `M${x - 11},${y - 12} L${x + 11},${y - 12} L${x + 7},${y + 8} L${x - 7},${y + 8} Z`, '#14100f', t.edge, 2); }
}

/* Zemin ekranı tümüyle kaplıyorsa arkadaki fon hiç çizilmez. ox, oy: arenanın sol üst köşesi (tam piksel). */
export function floorCovers(ox, oy, k, vw, vh) { return ox <= 0 && oy <= 0 && ox + W * k >= vw && oy + H * k >= vh; }

/* Zemini kopyalar. v: { k, ox, oy }: sahnenin ekran dönüşümü; çağıran, ardından onu kurar. */
export function drawFloor(c, v, vw, vh) {
  const { ox, oy } = v;
  if (!floor) { c.setTransform(v.k, 0, 0, v.k, ox, oy); plain(c, active); return; }
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (grown) { // yalnızca görünen parça büyütülür
    const x0 = Math.max(0, -ox / rx), y0 = Math.max(0, -oy / ry), x1 = Math.min(floor.width, (vw - ox) / rx), y1 = Math.min(floor.height, (vh - oy) / ry);
    if (x1 > x0 && y1 > y0) c.drawImage(floor, x0, y0, x1 - x0, y1 - y0, ox + x0 * rx, oy + y0 * ry, (x1 - x0) * rx, (y1 - y0) * ry);
    return;
  }
  const sx = Math.max(0, -ox), sy = Math.max(0, -oy), w = Math.min(floor.width - sx, vw - Math.max(0, ox)), h = Math.min(floor.height - sy, vh - Math.max(0, oy));
  if (w > 0 && h > 0) c.drawImage(floor, sx, sy, w, h, Math.max(0, ox), Math.max(0, oy), w, h); // bire bir kopya: ölçekleme yok
}
/* Titreyen lambalar ve süzülen tozlar: her karede çizilen tek arena parçaları. v.halo kapalıyken lambanın yalnızca alevi kalır. */
export function drawLamps(c, v, seen) {
  const [light, flame] = active.lamp;
  for (const l of LAMPS) {
    if (!seen(l, 170)) continue;
    if (v.halo) { c.globalAlpha = 0.34 + 0.05 * Math.sin(v.t * 7 + l.x); halo(c, v, l.x, l.y, 170, light); c.globalAlpha = 1; }
    disc(c, l.x, l.y, 7, flame);
  }
}
export function drawMotes(c, motes, n) {
  if (!n) return;
  c.fillStyle = active.mote; c.beginPath();
  for (let i = 0; i < n; i++) { const m = motes[i]; c.moveTo(m.x + m.r, m.y); c.arc(m.x, m.y, m.r, 0, TAU); }
  c.fill();
}
