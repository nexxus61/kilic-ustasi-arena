/* ============================================================================
 * draw-hazard.js — 12 arena tuzağının ve mermilerin çizimi. Savaş ile tanıtım kartı aynı
 * çizimi kullanır; görünen alan her zaman hasar veren alandır.
 * Yalnızca data.js ve draw-kit.js'i import eder.
 * ==========================================================================*/
import { ARENA_W } from './data.js';
import { TAU, INK, TINT, WARN_EDGE, ink, disc, oval, glow, halo, part, stamp, warnDisc } from './draw-kit.js';

const ICE = '#74efff'; // Zaman Dondurma sürerken tuzak ve mermi rengi
const BAND = 32;       // yatay hatların (alev, lazer) hasar veren yarı yüksekliği
const hash = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const easeOut = u => 1 - (1 - u) * (1 - u);

/* ==================== ORTAK UYARI ==================== */
/* Dolan daire: kenara ulaştığı an tuzak tetiklenir. */
function warnCircle(c, r, w, col, t, px) {
  warnDisc(c, 0, 0, r, null, px);
  c.globalAlpha = 0.34; disc(c, 0, 0, r * w, col); c.globalAlpha = 1;
  const lw = 3 + w * 2; c.lineWidth = lw; c.strokeStyle = col; c.setLineDash([14, 9]); c.lineDashOffset = -t * 40;
  c.beginPath(); c.arc(0, 0, r - px - lw / 2, 0, TAU); c.stroke(); c.setLineDash([]);
}
function sign(c, w) { // ünlem: tuzağın türü ne olursa olsun aynı "kaç" işareti
  c.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(w * 14));
  ink(c, 'M0,-15 L15,11 L-15,11 Z', '#ffd43b', INK, 2.4); ink(c, 'M-1.8,-6 L1.8,-6 L1,4 L-1,4 Z M-1.6,6 L1.6,6 L1.6,8.8 L-1.6,8.8 Z', INK, null);
  c.globalAlpha = 1;
}

/* ==================== HAZIR PARÇALAR ==================== */
const SPIKE = part([-12, -52, 24, 58], c => { ink(c, 'M-9,3 L0,-49 L9,3 Q0,7 -9,3 Z', '#c4ccd6', INK, 2.2); ink(c, 'M1,-46 L9,3 Q5,5 2,5 Z', 'rgba(20,10,30,0.34)', null); ink(c, 'M-3,-32 L0,-49 L3,-32 Z', '#d94848', null); });
const ICICLE = part([-12, -46, 24, 52], c => { ink(c, 'M-9,3 L-5,-22 L0,-43 L6,-18 L9,3 Q0,7 -9,3 Z', '#a9ecff', INK, 2); ink(c, 'M-3,0 L-2,-22 L0,-36', null, '#ffffff', 2); ink(c, 'M2,4 L4,-20 L0,-43 L6,-18 L9,3 Z', 'rgba(20,80,140,0.35)', null); });
const SAW = part([-42, -42, 84, 84], c => {
  c.beginPath(); for (let i = 0; i < 14; i++) { const a = i * TAU / 14; c.lineTo(Math.cos(a) * 30, Math.sin(a) * 30); c.lineTo(Math.cos(a + 0.34) * 40, Math.sin(a + 0.34) * 40); } c.closePath();
  c.fillStyle = '#d6dde4'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();
  disc(c, 0, 0, 24, '#aab4bf', '#7f8a96', 2); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; disc(c, Math.cos(a) * 16, Math.sin(a) * 16, 4, '#5d6670', INK, 1.4); }
  disc(c, 0, 0, 8, '#ff4b4b', INK, 2); disc(c, 0, 0, 3, '#ffd0c8');
});
const ROCK = part([-34, -34, 68, 68], c => { ink(c, 'M-26,-10 L-14,-27 L8,-29 L26,-15 L29,8 L14,27 L-10,28 L-28,12 Z', '#5c3a2a', INK, 2.6); ink(c, 'M-14,-27 L-6,-8 L-28,12 M-6,-8 L14,-4 L26,-15 M14,-4 L8,16 L14,27 M8,16 L-10,28', null, '#ff922b', 3); ink(c, 'M-6,-8 L14,-4 L8,16', null, '#ffe066', 1.6); });

/* ==================== ALANLAR ==================== */
/* Tuzağın yarıçapı kadar büyüyen, boyu sabit ışıma. */
function spot(c, h, v, k, col) { if (!v.k) { glow(c, 0, 0, h.r * k, col); return; } c.save(); halo(c, v, h.x, h.y, h.r * k, col); c.restore(); }
/* Etkinken çizilen kısım. a: 0→1 etkin sürenin geçen oranı. */
const ACTIVE = {
  spike(c, h, t, a, v) {
    disc(c, 0, 0, h.r, 'rgba(40,12,16,0.55)', '#d94848', 4);
    const up = easeOut(Math.min(1, a * 6)) * (a > 0.75 ? 1 - (a - 0.75) * 3 : 1);
    for (let i = 0; i < 13; i++) { // arkadan öne: üst üste binen dikenler doğru görünsün
      const row = i < 4 ? -0.55 : i < 9 ? 0 : 0.55, n = i < 4 ? 4 : i < 9 ? 5 : 4, k = i < 4 ? i : i < 9 ? i - 4 : i - 9;
      c.save(); c.translate((k - (n - 1) / 2) * h.r * 0.38, row * h.r + 14); c.scale(1, up * (0.85 + hash(i) * 0.3)); stamp(c, SPIKE, v.res(1)); c.restore();
    }
  },
  frost(c, h, t, a, v) {
    disc(c, 0, 0, h.r, 'rgba(90,205,255,0.38)', '#e6fbff', 4);
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + 0.3; c.moveTo(0, 0); c.lineTo(Math.cos(q) * h.r * 0.9, Math.sin(q) * h.r * 0.9); c.moveTo(Math.cos(q) * h.r * 0.5, Math.sin(q) * h.r * 0.5); c.lineTo(Math.cos(q + 0.3) * h.r * 0.72, Math.sin(q + 0.3) * h.r * 0.72); }
    c.stroke();
    const up = easeOut(Math.min(1, a * 9));
    for (let i = 0; i < 9; i++) { const q = i * TAU / 9 - 1.2, r = h.r * (i % 2 ? 0.8 : 0.62); c.save(); c.translate(Math.cos(q) * r, Math.sin(q) * r + 8); c.scale(0.7, up * (0.6 + hash(i) * 0.5)); stamp(c, ICICLE, v.res(1)); c.restore(); }
  },
  meteor(c, h, t, a, v) {
    const f = 1 - a; disc(c, 0, 0, h.r, 'rgba(60,20,8,0.6)', '#ff922b', 5);
    if (v.light) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = f; spot(c, h, v, 1.5, '#ff922b'); spot(c, h, v, 0.9, '#ffe066'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    c.globalAlpha = f; c.strokeStyle = '#ffbe5a'; c.lineWidth = 7; c.beginPath();
    for (let i = 0; i < 9; i++) { const q = i * TAU / 9; c.moveTo(Math.cos(q) * h.r * 0.4, Math.sin(q) * h.r * 0.4); c.lineTo(Math.cos(q) * h.r * (0.6 + a * 0.4), Math.sin(q) * h.r * (0.6 + a * 0.4)); }
    c.stroke(); c.globalAlpha = 1; stamp(c, ROCK, v.res(1));
  },
  storm(c, h, t, a, v) {
    disc(c, 0, 0, h.r, 'rgba(255,224,102,0.34)', '#fff6c2', 4);
    const step = Math.floor(t * 24); c.lineJoin = 'round';
    c.beginPath(); c.moveTo((hash(step) - 0.5) * 60, -430); for (let i = 1; i < 8; i++) c.lineTo((hash(step + i * 3) - 0.5) * 60 * (1 - i / 8), -430 + i * 54); c.lineTo(0, 0);
    c.strokeStyle = '#ffd43b'; c.lineWidth = 13; c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.stroke();
    c.strokeStyle = '#fff6c2'; c.lineWidth = 3; c.beginPath();
    for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + step, r = h.r * 0.9; c.moveTo(0, 0); c.lineTo(Math.cos(q) * r * 0.5 + 8, Math.sin(q) * r * 0.5 - 6); c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.stroke();
    if (v.light) { c.globalCompositeOperation = 'lighter'; spot(c, h, v, 1.2, '#ffe066'); c.globalCompositeOperation = 'source-over'; }
  },
  poison(c, h, t, a) {
    disc(c, 0, 0, h.r, 'rgba(30,90,30,0.55)', '#8ce99a', 3);
    for (let i = 0; i < 9; i++) { const q = i * TAU / 9 + t * (i % 2 ? 0.5 : -0.4), r = h.r * (0.32 + hash(i) * 0.4); c.globalAlpha = 0.42; disc(c, Math.cos(q) * r, Math.sin(q) * r, h.r * (0.26 + 0.05 * Math.sin(t * 3 + i)), i % 2 ? '#51cf66' : '#2b8a3e'); }
    c.globalAlpha = 1; for (let i = 0; i < 7; i++) { const u = (t * 0.8 + hash(i)) % 1; disc(c, (hash(i + 3) - 0.5) * h.r * 1.3, h.r * 0.4 - u * h.r * 1.1, 3 + (1 - u) * 5, 'rgba(178,242,187,0.85)', '#2b8a3e', 1.5); }
  },
  vortex(c, h, t) {
    disc(c, 0, 0, h.r, 'rgba(24,8,52,0.72)', '#9775fa', 4);
    c.strokeStyle = '#b197fc'; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) { c.beginPath(); for (let k = 0; k <= 12; k++) { const u = k / 12, q = i * TAU / 5 - t * 4.5 + u * 3.4, r = h.r * 0.98 * (1 - u * 0.86); if (k) c.lineTo(Math.cos(q) * r, Math.sin(q) * r); else c.moveTo(Math.cos(q) * r, Math.sin(q) * r); } c.lineWidth = 5; c.stroke(); }
    disc(c, 0, 0, h.r * 0.2, '#05020f', '#e5dbff', 3); pullRing(c, h, t);
  },
  solar(c, h, t, a, v) {
    const f = 1 - a * 0.6; c.save(); c.rotate(t * 2); c.beginPath();
    for (let i = 0; i < 24; i++) { const q = i * TAU / 24, r = h.r * (i % 2 ? 1 : 0.76); c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); c.fillStyle = '#ff922b'; c.fill(); c.restore();
    disc(c, 0, 0, h.r * 0.72, '#ffd43b'); disc(c, 0, 0, h.r * 0.42 * f, '#fffbe0'); c.strokeStyle = '#ffe89e'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, h.r, 0, TAU); c.stroke();
    if (v.light) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = f; spot(c, h, v, 1.5, '#ffb52e'); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  }
};
/* Girdabın çekmeye başladığı sınır: hasar alanından geniştir. */
function pullRing(c, h, t) {
  c.strokeStyle = 'rgba(177,151,252,0.5)'; c.lineWidth = 2; c.setLineDash([6, 12]); c.lineDashOffset = t * 50;
  c.beginPath(); c.arc(0, 0, h.r * 1.45, 0, TAU); c.stroke(); c.setLineDash([]);
}

/* Hazırlık sırasında türe özgü ipucu. w: 0→1 */
const OMEN = {
  spike(c, h, t, w) { for (let i = 0; i < 7; i++) { const q = i * TAU / 7; ink(c, 'M-5,3 L0,-9 L5,3 Z', 'rgba(255,190,180,0.8)', null); c.translate(Math.cos(q) * h.r * 0.62, Math.sin(q) * h.r * 0.62); ink(c, 'M-5,3 L0,-9 L5,3 Z', 'rgba(255,190,180,0.8)', null); c.translate(-Math.cos(q) * h.r * 0.62, -Math.sin(q) * h.r * 0.62); } },
  meteor(c, h, t, w, v) { // yaklaşan kaya ve büyüyen gölgesi
    oval(c, 0, 0, h.r * w * 0.8, h.r * w * 0.6, 'rgba(0,0,0,0.5)');
    if (w > 0.45) { const u = (w - 0.45) / 0.55, y = -520 * (1 - u); if (v.light) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) glow(c, i * 13, y - i * 30, 46 - i * 8, i % 2 ? '#ffe066' : '#ff922b'); c.globalCompositeOperation = 'source-over'; } c.save(); c.translate(0, y); c.rotate(t * 5); stamp(c, ROCK, v.res(1)); c.restore(); }
  },
  storm(c, h, t) { const s = Math.floor(t * 12); c.strokeStyle = '#fff6c2'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 4; i++) { const q = hash(s + i) * TAU, r = h.r * 0.8; c.moveTo(Math.cos(q) * r, Math.sin(q) * r); c.lineTo(Math.cos(q + 0.3) * r * 0.75, Math.sin(q + 0.3) * r * 0.75); c.lineTo(Math.cos(q + 0.2) * r * 0.5, Math.sin(q + 0.2) * r * 0.5); } c.stroke(); },
  vortex(c, h, t) { pullRing(c, h, t); },
  solar(c, h, t, w) { c.strokeStyle = '#ffd43b'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 12; i++) { const q = i * TAU / 12 + t; c.moveTo(Math.cos(q) * h.r * w * 0.5, Math.sin(q) * h.r * w * 0.5); c.lineTo(Math.cos(q) * h.r * w * 0.9, Math.sin(q) * h.r * w * 0.9); } c.stroke(); }
};

/* ==================== HATLAR ==================== */
const FLAMES = [['#d9480f', 1, 0], ['#ff922b', 0.74, 17], ['#ffe066', 0.42, 31]];
/* v.span: görünen yatay aralık [sol, sağ]; hat arena boyunca uzansa da yalnızca görünen kısmı çizilir. */
function drawBand(c, h, t, w, a, v, frozen) {
  const x0 = Math.max(54, v.span[0]), x1 = Math.min(ARENA_W - 54, v.span[1]), len = x1 - x0, laser = h.kind === 'laser';
  if (len <= 0) return;
  c.save(); c.translate(0, h.y);
  if (w < 1 || frozen) {
    if (!frozen) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x0, -BAND, len, BAND * 2); }
    c.fillStyle = frozen ? 'rgba(116,239,255,0.3)' : 'rgba(255,70,60,0.40)'; c.fillRect(x0, -BAND, len, BAND * 2);
    c.fillStyle = frozen ? ICE : '#ff6a55'; c.fillRect(x0, -BAND, len, 3); c.fillRect(x0, BAND - 3, len, 3);
    if (!frozen) { const e = 2 * v.edge; c.fillStyle = WARN_EDGE; c.fillRect(x0, -BAND - e, len, e); c.fillRect(x0, BAND, len, e); }
    if (!frozen) { // hattın kaçış yönlerini gösteren oklar
      c.strokeStyle = 'rgba(255,220,200,0.75)'; c.lineWidth = 3; c.beginPath(); const s = (t * 26) % 14;
      for (let x = Math.ceil(x0 / 130) * 130; x < x1; x += 130) { c.moveTo(x - 9, -9 - s); c.lineTo(x, -17 - s); c.lineTo(x + 9, -9 - s); c.moveTo(x - 9, 9 + s); c.lineTo(x, 17 + s); c.lineTo(x + 9, 9 + s); } c.stroke();
      if (laser) { c.globalAlpha = w; c.fillStyle = '#ff3864'; c.fillRect(x0, -1.5 - w * 2, len, 3 + w * 4); c.globalAlpha = 1; }
    }
  } else if (laser) {
    const f = Math.min(1, (1 - a) * 5), q = 0.9 + 0.1 * Math.sin(t * 60);
    c.fillStyle = 'rgba(255,56,100,0.35)'; c.fillRect(x0, -BAND * f, len, BAND * 2 * f); c.fillStyle = '#ff3864'; c.fillRect(x0, -18 * f * q, len, 36 * f * q); c.fillStyle = '#ffffff'; c.fillRect(x0, -7 * f, len, 14 * f);
    c.fillStyle = '#ffb3c6'; for (let x = Math.ceil(x0 / 90) * 90 + ((t * 900) % 90); x < x1; x += 90) c.fillRect(x, -13 * f, 26, 26 * f);
  } else {
    const f = Math.min(1, (1 - a) * 4); c.fillStyle = 'rgba(120,30,6,0.6)'; c.fillRect(x0, -BAND, len, BAND * 2);
    for (const [col, hgt, off] of FLAMES) { // üç katlı alev dilleri
      c.fillStyle = col; c.beginPath(); c.moveTo(x0, BAND);
      for (let x = Math.floor(x0 / 34) * 34; x <= x1 + 34; x += 34) { const y = BAND - BAND * 2.1 * hgt * f * (0.72 + 0.28 * Math.sin(t * 19 + x * 0.37 + off)); c.lineTo(Math.min(x1, Math.max(x0, x)), BAND - 16 * hgt * f); c.lineTo(Math.min(x1, Math.max(x0, x + 17)), y); } c.lineTo(x1, BAND); c.closePath(); c.fill();
    }
  }
  c.restore();
}

const ARROW_OUT = 'M44,-8 L92,-8 L92,-19 L120,0 L92,19 L92,8 L44,8 Z'; // testerenin çıkacağı yön
/* v: { t, frozen, light, span, res, edge } */
export function drawHazard(c, h, v) {
  const { t, frozen } = v, w = h.warn > 0 ? Math.min(1, 1 - h.warn / h.warnMax) : 1, a = h.warn > 0 ? 0 : 1 - Math.max(0, h.active) / h.activeMax;
  if (h.kind === 'flame' || h.kind === 'laser') { drawBand(c, h, t, w, a, v, frozen); return; }
  c.save(); c.translate(h.x, h.y); c.lineCap = c.lineJoin = 'round';
  const col = frozen ? ICE : h.col;
  if (h.kind === 'saw') {
    oval(c, 4, 12, h.r * 1.15, h.r * 0.7, 'rgba(0,0,0,0.4)');
    if (w < 1 && !frozen) { // çıkacağı yön
      warnDisc(c, 0, 0, h.r + 8, null, v.edge);
      c.save(); c.rotate(Math.atan2(h.vy, h.vx)); c.globalAlpha = 0.5 + w * 0.5; ink(c, ARROW_OUT, 'rgba(0,0,0,0.35)', WARN_EDGE, 7); ink(c, ARROW_OUT, '#ff6a55', INK, 2.4); c.restore();
    }
    c.save(); c.rotate(h.rot); c.scale(h.r / 40 * 1.08, h.r / 40 * 1.08); stamp(c, SAW, v.res(1), frozen ? 2 : 0); c.restore();
  } else if (h.kind === 'quake') {
    if (w < 1 && !frozen) warnDisc(c, 0, 0, h.maxR, null, v.edge);
    if (w < 1 || frozen) { c.globalAlpha = 0.6; c.strokeStyle = col; c.lineWidth = 2; c.setLineDash([10, 10]); c.beginPath(); c.arc(0, 0, h.maxR, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    c.strokeStyle = '#2a1a10'; c.lineWidth = 6; const reach = w < 1 ? h.maxR * 0.5 * w : h.r;
    c.beginPath(); for (let i = 0; i < 7; i++) { const q = i * TAU / 7 + 0.4; c.moveTo(0, 0); for (let k = 1; k <= 4; k++) { const b = q + (hash(i * 5 + k) - 0.5) * 0.5; c.lineTo(Math.cos(b) * reach * k / 4, Math.sin(b) * reach * k / 4); } } c.stroke(); c.strokeStyle = col; c.lineWidth = 2; c.stroke();
    if (w >= 1) { c.beginPath(); c.arc(0, 0, h.r, 0, TAU); c.globalAlpha = 0.42; c.strokeStyle = col; c.lineWidth = 44; c.stroke(); c.globalAlpha = 1; c.strokeStyle = '#ffe0b8'; c.lineWidth = 6; c.stroke(); for (let i = 0; i < 14; i++) { const q = i * TAU / 14 + hash(i); disc(c, Math.cos(q) * h.r, Math.sin(q) * h.r - 7 * Math.abs(Math.sin(t * 13 + i)), 5 + hash(i) * 4, '#8d6a48', INK, 1.6); } }
    else if (!frozen) sign(c, w);
  } else if (h.kind === 'soul') {
    if (w < 1 && !frozen) warnCircle(c, h.r, w, col, t, v.edge); else disc(c, 0, 0, h.r, frozen ? 'rgba(116,239,255,0.25)' : 'rgba(10,60,46,0.62)', col, 5);
    for (let i = 0; i < 8; i++) { // halkayı daraltan hayaletler
      const q = i * TAU / 8 + t * 0.9; c.save(); c.translate(Math.cos(q) * h.r, Math.sin(q) * h.r + Math.sin(t * 5 + i) * 3); if (Math.cos(q) > 0) c.scale(-1, 1); c.globalAlpha = w < 1 ? 0.35 + w * 0.6 : 1;
      ink(c, 'M-10,12 Q-13,-14 1,-15 Q14,-14 11,12 L6,7 L1,13 L-4,7 Z', col, INK, 2); disc(c, 0, -5, 2.3, INK); disc(c, 7, -5, 2.3, INK); ink(c, 'M1,1 L6,1', null, INK, 2); c.restore();
    }
  } else if (w < 1 || frozen) {
    if (frozen) disc(c, 0, 0, h.r, 'rgba(116,239,255,0.3)', ICE, 4);
    else { warnCircle(c, h.r, w, col, t, v.edge); if (OMEN[h.look]) OMEN[h.look](c, h, t, w, v); c.globalAlpha = 1; if (h.look !== 'meteor') sign(c, w); }
  } else ACTIVE[h.look](c, h, t, a, v);
  c.restore();
}

/* ==================== MERMİLER ==================== */
const ARROW = 'M-20,-1.6 L6,-1.6 L6,-6 L18,0 L6,6 L6,1.6 L-20,1.6 Z', FLETCH = 'M-20,0 L-27,-6 L-17,-5 L-12,0 L-17,5 L-27,6 Z';
const SHOT_EDGE = '#fff4e6';
/* Biçimler merkezde, sağa bakarak çizilir. spin: kendi çevresinde dönüş hızı; yoksa uçtuğu yöne bakar. */
const SHOTS = {
  arrow: { paint(c, col) { ink(c, FLETCH, col, INK, 1.4); ink(c, ARROW, '#ffe9c9', INK, 1.6); ink(c, 'M6,-6 L18,0 L6,6 Z', col, INK, 1.4); } },
  flask: { spin: 9, paint(c, col) { ink(c, 'M-3,-11 L3,-11 L3,-5 Q10,-2 9,5 Q6,11 0,11 Q-6,11 -9,5 Q-10,-2 -3,-5 Z', '#c8f7d0', INK, 1.8); ink(c, 'M-8,2 L8,2 Q8,10 0,10 Q-8,10 -8,2 Z', col, null); } },
  star: { spin: 7, paint(c, col) { ink(c, 'M0,-13 L4,-4 L13,0 L4,4 L0,13 L-4,4 L-13,0 L-4,-4 Z', col, INK, 1.8); disc(c, 0, 0, 3.6, '#fffbe0'); } },
  rock: { spin: 5, paint(c, col) { ink(c, 'M-11,-3 L-5,-11 L4,-10 L11,-4 L10,5 L3,11 L-7,9 Z', col, INK, 1.8); ink(c, 'M-5,-11 L-1,-2 L10,5 M-1,-2 L-7,9', null, '#565e6e', 1.4); } },
  icicle: { paint(c, col) { ink(c, 'M-16,0 L-6,-6 L20,0 L-6,6 Z', '#dff8ff', INK, 1.6); ink(c, 'M-10,0 L12,0', null, col, 2); } },
  wave: { paint(c, col, r) { c.beginPath(); c.arc(-r * 1.5, 0, r * 2.3, -0.86, 0.86); c.arc(-r * 2.3, 0, r * 2.2, 0.72, -0.72, true); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke(); } },
  leaf: { paint(c, col) { ink(c, 'M-15,0 Q-3,-9 17,0 Q-3,9 -15,0 Z', col, INK, 1.7); ink(c, 'M-12,0 L12,0', null, '#eaffd8', 1.6); } },
  /* Büyücü küresi: arkasında sönen iki kopya; açık çerçeve yalnızca hasar veren topun çevresindedir. */
  orb: { edge(c, r) { disc(c, 0, 0, r + 2.4, SHOT_EDGE); }, paint(c, col, r) { c.globalAlpha = 0.3; disc(c, -16, 0, r * 0.6, col); c.globalAlpha = 0.55; disc(c, -9, 0, r * 0.8, col); c.globalAlpha = 1; disc(c, 0, 0, r, col, INK, 1.8); disc(c, 2, -1.6, r * 0.45, '#ffffff'); } }
};
/* Biçim, renk ve yarıçap başına tek görüntü: mermi her karede yeniden çizilmez, kopyalanır. */
const shots = new Map();
function shotPart(look, col, r) {
  let byLook = shots.get(col);
  if (!byLook) shots.set(col, byLook = {});
  const sizes = byLook[look] || (byLook[look] = []);
  if (sizes[r]) return sizes[r];
  const { paint, edge } = SHOTS[look], box = [-46, -46, 92, 92], art = sizes[r] = part(box, c => paint(c, col, r), undefined, SHOT_EDGE);
  art.edge = edge && part(box, c => edge(c, r));
  return art;
}
/* p.look: arrow | flask | orb | star | rock | icicle | wave | leaf. Yarıçap p.r isabet alanıdır; kuyruk yalnızca süstür. */
export function drawProjectile(c, p, v) {
  const col = v.frozen && !p.fromPlayer ? ICE : p.col, look = SHOTS[p.look] ? p.look : 'orb', { spin } = SHOTS[look], art = shotPart(look, col, p.r), res = v.res(1);
  if (v.halo) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75; halo(c, v, p.x, p.y, p.r * 2.6, col); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  c.save(); c.translate(p.x, p.y); c.rotate(spin ? v.t * spin : Math.atan2(p.vy, p.vx));
  if (!v.halo && !p.fromPlayer) { if (art.edge) stamp(c, art.edge, res); else stamp(c, art, res, TINT.rim); } // ışıması olmayan mermi, açık çerçevesiyle zeminden ayrılır
  stamp(c, art, res);
  c.restore();
}
/* Rakibin mermisinin biçimi. */
const SHOT_OF = { 7: 'flask', 24: 'rock', 25: 'icicle', 27: 'orb' };
export function shotLook(id, ai) { return SHOT_OF[id] || (ai === 'boss' ? 'star' : ai === 'mage' ? 'orb' : 'arrow'); }
