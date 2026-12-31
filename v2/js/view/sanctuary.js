/* ============================================================================
 * sanctuary.js — Sığınak: ocağın başı, örs, duvardaki mühür ve orada duranlar. Altı hâli vardır (story.js → LOBBIES); hâl yalnızca ışığı, eşyayı
 * ve kimin orada olduğunu değiştirir. Duvar ve bedenler bir kez boyanır, karede yalnızca ateş, kıvılcım ve nefes çizilir.
 * Yerel birim: zemin çizgisi y = 0, ocak x = 0, bir insan 200 birimdir.
 * ==========================================================================*/
import { TAU, clamp } from '../core/geometry.js';
import { EDGE, dark, disc, ink, pale, seam } from './kit.js';
import { FIGURE, bakeFigure, restingBlade } from './portraits.js';

/* duvar, zemin: taşın rengi • isik: ortamın parıltısı • ates: 0 sönük, 1 közlü, 2 yanan • ortak: '' yok, 'sargi' | 'serbest' • sen: oyuncunun kolu • gok: duvarın arkası açık mı */
const MOODS = Object.freeze({
  sicak: { duvar: '#5a4048', zemin: '#4a343a', isik: '255,150,62', ates: 2, ortak: 'sargi', sen: 'kilic' },
  bos: { duvar: '#31333d', zemin: '#26272f', isik: '120,140,176', ates: 1, ortak: '', sen: 'serbest', sargi: true, ors: 'kirik' },
  final_affet: { duvar: '#6b5148', zemin: '#584038', isik: '255,190,96', ates: 2, ortak: 'serbest', sen: 'kilic', gun: true },
  final_infaz: { duvar: '#282c3a', zemin: '#1f222d', isik: '92,112,160', ates: 0, ortak: '', sen: 'kirik', gok: 'gece', yarim: true },
  final_muhurle: { duvar: '#2a2530', zemin: '#201c26', isik: '150,96,72', ates: 1, ortak: '', sen: 'serbest', taht: true, ors: 'eski' },
  final_reddet: { duvar: '#15171f', zemin: '#1a1c24', isik: '120,130,150', ates: -1, ortak: '', sen: 'serbest', gok: 'ruzgar' }
});
const SPOT = 112; // iki kişinin ocağa uzaklığı
const noise = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/* ==================== DURAN EŞYA ==================== */
function wall(c, m, [x, y, w, h]) {
  const g = c.createLinearGradient(0, y, 0, 0); g.addColorStop(0, dark(m.duvar, 0.72)); g.addColorStop(0.55, dark(m.duvar, 0.3)); g.addColorStop(1, m.duvar); c.fillStyle = g; c.fillRect(x, y, w, -y);
  c.lineWidth = 1.6; let n = 0;
  for (let row = 0; row * 26 < -y + 26; row++) for (let bx = Math.floor(x / 58) * 58 - (row % 2 ? 29 : 0); bx < x + w; bx += 58) { // taş sıraları
    const by = -26 * (row + 1), k = noise(++n); c.fillStyle = k > 0.62 ? 'rgba(255,240,220,0.035)' : k < 0.3 ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0)'; c.fillRect(bx + 1, by + 1, 56, 24); c.strokeStyle = 'rgba(10,6,14,0.36)'; c.strokeRect(bx, by, 58, 26); c.strokeStyle = 'rgba(255,240,225,0.045)'; c.beginPath(); c.moveTo(bx + 2, by + 2); c.lineTo(bx + 55, by + 2); c.stroke();
    if (k > 0.86) seam(c, `M${bx + 12},${by + 2} l6,8 l-3,6 l7,8`, 'rgba(8,4,12,0.5)', 1.2);
  }
}
function floor(c, m, [x, y, w, h]) {
  const g = c.createLinearGradient(0, 0, 0, y + h); g.addColorStop(0, pale(m.zemin, 0.08)); g.addColorStop(0.3, m.zemin); g.addColorStop(1, dark(m.zemin, 0.6)); c.fillStyle = g; c.fillRect(x, 0, w, y + h);
  c.strokeStyle = 'rgba(8,4,12,0.4)'; c.lineWidth = 1.8; for (const d of [16, 42, 82, 140, 220]) { c.beginPath(); c.moveTo(x, d); c.lineTo(x + w, d); c.stroke(); } for (let i = -14; i <= 14; i++) { c.beginPath(); c.moveTo(i * 36, 0); c.lineTo(i * 118, 260); c.stroke(); }
  c.fillStyle = 'rgba(8,4,12,0.55)'; c.fillRect(x, -3, w, 5);
}
function sky(c, m, [x, y, w]) {
  const night = m.gok === 'gece', g = c.createLinearGradient(0, y, 0, 0); g.addColorStop(0, night ? '#070a16' : '#0b0d13'); g.addColorStop(1, night ? '#1b2440' : '#262a35'); c.fillStyle = g; c.fillRect(x, y, w, -y);
  if (night) for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(210,222,255,${0.25 + noise(i + 400) * 0.6})`; const r = 0.6 + noise(i + 90) * 1.1; c.beginPath(); c.arc(x + noise(i) * w, y + noise(i + 200) * -y, r, 0, TAU); c.fill(); }
  else { ink(c, `M${x},0 L${x},-26 L-150,-44 L-96,-20 L-30,-58 L34,-24 L92,-50 L160,-18 L${x + w},-34 L${x + w},0 Z`, '#12141b', null); ink(c, `M${x},0 L${x},-10 L-90,-22 L-20,-8 L70,-26 L${x + w},-8 L${x + w},0 Z`, '#0d0f15', null); }
}
/* İnfazdan sonra duvarın üstü çökmüştür: arkasında karanlık gök. */
function ruin(c, m, box) { const [x, , w] = box; sky(c, m, box); c.save(); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -190); for (const [px, py] of [[-190, -196], [-168, -150], [-140, -162], [-120, -128], [-84, -140], [-62, -118], [60, -116], [84, -146], [112, -138], [136, -176], [170, -168], [196, -214]]) c.lineTo(px, py); c.lineTo(x + w, -230); c.lineTo(x + w, 0); c.closePath(); c.save(); c.clip(); wall(c, m, box); c.restore(); c.strokeStyle = EDGE; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#5a6480'; c.lineWidth = 1.6; c.stroke(); c.restore(); }
function hearth(c, m) {
  const stone = pale(m.duvar, 0.14), g = c.createLinearGradient(-60, -120, 60, 0); g.addColorStop(0, pale(stone, 0.14)); g.addColorStop(1, dark(stone, 0.3));
  ink(c, 'M-62,0 L-62,-92 L-54,-104 L54,-104 L62,-92 L62,0 Z', g, EDGE, 2.6); ink(c, 'M-40,0 L-40,-52 Q-38,-82 0,-84 Q38,-82 40,-52 L40,0 Z', '#120a10', EDGE, 2.6);
  for (let i = -3; i <= 3; i++) { const a = i * 0.36, x = Math.sin(a) * 47, y = -46 - Math.cos(a) * 42; c.save(); c.translate(x, y); c.rotate(a); ink(c, 'M-8,-7 L8,-7 L6.4,8 L-6.4,8 Z', i ? pale(stone, 0.06) : pale(stone, 0.2), EDGE, 1.8); c.restore(); }
  for (const s of [-1, 1]) for (const [y, h] of [[-26, 24], [-52, 24]]) ink(c, `M${s * 42},${y} L${s * 60},${y} L${s * 60},${y + h} L${s * 42},${y + h} Z`, y < -30 ? stone : dark(stone, 0.08), 'rgba(10,6,14,0.7)', 1.5);
  ink(c, 'M-72,-104 L72,-104 L68,-114 L-68,-114 Z', pale(stone, 0.16), EDGE, 2.4); seam(c, 'M-66,-111 L66,-111', 'rgba(255,240,220,0.25)', 1.4); ink(c, 'M-48,0 L48,0 L54,9 L-54,9 Z', dark(stone, 0.2), EDGE, 2.2);
  ink(c, 'M-30,-1 L-22,-10 L24,-13 L31,-5 L28,0 Z', '#2c1a16', EDGE, 1.8); ink(c, 'M-27,-2 L-20,-16 L-12,-18 L22,-4 L18,0 Z', '#3d251c', EDGE, 1.8); disc(c, -17, -15, 4, '#6b4630', EDGE, 1.5);
  if (m.ates === 1) for (let i = 0; i < 7; i++) disc(c, -20 + i * 6.6, -3 - noise(i + 5) * 9, 1.6 + noise(i + 9) * 1.6, i % 2 ? '#a5381f' : '#d9692e', null);
  if (m.ates === 0) for (let i = 0; i < 9; i++) disc(c, -26 + i * 6.4, -1, 2.6 + noise(i) * 2.4, '#4a4a55', null);
}
function anvil(c, m, who, tarz) {
  const alone = !m.ortak; c.save(); if (alone) { c.translate(-104, 12); c.scale(1.24, 1.24); } else c.translate(72, 6); // tek kalınca örs, ortağın yerindedir
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0, 2, 30, 6, 0, 0, TAU); c.fill();
  ink(c, 'M-15,0 L-17,-24 L17,-24 L15,0 Z', '#4b3226', EDGE, 2.2); seam(c, 'M-16,-17 L16,-17 M-15.4,-7 L15.4,-7', '#2a1b16', 2); const g = c.createLinearGradient(-20, -52, 20, -24); g.addColorStop(0, '#8b8c9a'); g.addColorStop(0.5, '#565764'); g.addColorStop(1, '#2f303a');
  ink(c, 'M-36,-47 Q-24,-51 -14,-51 L24,-51 L24,-43 Q12,-41 10,-33 L15,-24 L-15,-24 L-10,-33 Q-12,-41 -22,-42 Q-31,-42 -36,-47 Z', g, EDGE, 2.4); seam(c, 'M-29,-47.6 L22,-49', 'rgba(255,255,255,0.45)', 1.6);
  if (m.ors) { c.translate(-31, -56); c.rotate(-Math.PI / 2 + 0.03); c.scale(0.66, 0.66); restingBlade(c, who, tarz, m.ors === 'kirik'); } c.restore();
}
function throne(c) {
  c.save(); c.translate(-122, 0); c.globalAlpha = 0.62; ink(c, 'M-44,0 L-44,-60 L-34,-66 L-40,-196 L-24,-172 L-12,-214 L0,-182 L12,-214 L24,-172 L40,-196 L34,-66 L44,-60 L44,0 Z', '#0f0c14', '#4a3a40', 2.4); ink(c, 'M-24,-66 L-26,-150 L0,-168 L26,-150 L24,-66 Z', '#1b151f', '#4a3a40', 1.6); ink(c, 'M-34,-46 L34,-46 L34,-62 L-34,-62 Z', '#241b26', '#4a3a40', 1.6);
  for (const [x1, y1, x2, y2] of [[-96, -210, 40, -40], [92, -220, -42, -66], [-90, -96, 46, -128]]) { const n = 15, a = Math.atan2(y2 - y1, x2 - x1); for (let i = 0; i <= n; i++) { const k = i / n; c.save(); c.translate(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k + Math.sin(k * Math.PI) * 14); c.rotate(a + (i % 2 ? 0.5 : -0.2)); c.beginPath(); c.ellipse(0, 0, 7, i % 2 ? 2 : 4, 0, 0, TAU); c.strokeStyle = EDGE; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = '#8b7f86'; c.lineWidth = 2; c.stroke(); c.restore(); } } c.restore();
}
/* Çatlaklardan giren gün ışığı */
function daylight(c, [x, y, w]) {
  for (const [px, py, k] of [[-86, -150, 1], [96, -162, -1], [-150, -108, 1]]) { c.save(); c.translate(px, py); const g = c.createLinearGradient(0, 0, 60 * k, 170); g.addColorStop(0, 'rgba(255,236,176,0.42)'); g.addColorStop(1, 'rgba(255,220,140,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-4, -26); c.lineTo(8, 22); c.lineTo(84 * k + 24, 190); c.lineTo(84 * k - 46, 190); c.closePath(); c.fill(); seam(c, 'M-6,-34 L4,-20 L-3,-6 L7,8 L1,24 M4,-20 L16,-26 M7,8 L-8,14', '#c98a2c', 5.4); seam(c, 'M-6,-34 L4,-20 L-3,-6 L7,8 L1,24 M4,-20 L16,-26 M7,8 L-8,14', '#fff3c4', 2.6); c.restore(); }
}
/* Ortağın bıraktığı sargı */
function bandage(c) { c.save(); c.translate(-30, 26); c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(4, 3, 40, 6, 0, 0, TAU); c.fill(); ink(c, 'M-34,2 Q-22,-9 -8,-2 Q6,6 18,-3 Q30,-10 40,0 L36,5 Q28,-3 19,3 Q6,12 -10,4 Q-22,-2 -30,7 Z', '#efe9de', EDGE, 1.8); ink(c, 'M-12,-3 Q-16,-13 -4,-14 Q9,-13 6,-4 Q3,3 -4,1 Z', '#f7f3ea', EDGE, 1.8); seam(c, 'M-7,-10 Q0,-12 2,-7 Q1,-2 -5,-4 M20,-2 L24,2 M28,-6 L31,0 M-22,-4 L-20,2', '#b5a998', 1.2); ink(c, 'M10,2 l5,-1.6 l2,2.6 l-5,1.8 Z', '#8f3a34', null); c.restore(); }
/* Yere düşmüş, ikiye bölünmüş mühür */
function broken(c, art) { if (!art) return; for (const s of [-1, 1]) { c.save(); c.translate(-16 + s * 17, 24 + s * 3); c.scale(1, 0.38); c.rotate(s * 0.34); c.globalAlpha = 0.8; c.beginPath(); c.rect(s < 0 ? -34 : 0, -34, 34, 68); c.clip(); c.drawImage(art, -32, -32, 64, 64); c.restore(); } }

/* ==================== SAHNE ==================== */
const glowOf = (r, color) => { const img = document.createElement('canvas'); img.width = img.height = r * 2; const c = img.getContext('2d'), g = c.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, `rgba(${color},0.8)`); g.addColorStop(0.4, `rgba(${color},0.26)`); g.addColorStop(1, `rgba(${color},0)`); c.fillStyle = g; c.fillRect(0, 0, r * 2, r * 2); return img; };
/* Ateşin dilleri: [x, boy, en, hız]. Üç kat: dış kızıl, orta turuncu, iç sarı. */
const TONGUES = [[-20, 30, 9, 5.1], [-9, 46, 12, 4.2], [3, 58, 13, 3.6], [14, 42, 11, 4.8], [23, 26, 8, 5.7]], FLAME = [['#c8321b', 1], ['#ff8a2a', 0.72], ['#ffe08a', 0.42]];
function fire(g, t, power) {
  for (const [color, k] of FLAME) { g.fillStyle = color; g.beginPath(); for (let i = 0; i < TONGUES.length; i++) { const [x, h, w, v] = TONGUES[i], top = h * k * power * (0.84 + 0.16 * Math.sin(t * v + i * 2)), lean = Math.sin(t * v * 0.6 + i) * 4, half = w * (0.4 + k * 0.6); g.moveTo(x - half, -4); g.quadraticCurveTo(x - half * 0.9, -4 - top * 0.55, x + lean, -6 - top); g.quadraticCurveTo(x + half * 0.9, -4 - top * 0.55, x + half, -4); } g.fill(); }
}

export function createSanctuary(canvas) {
  const g = canvas.getContext('2d'); let key = '', back = null, me = null, mate = null, warm = null, view = null, m = MOODS.sicak;
  const drop = img => { if (img) img.width = img.height = 1; };
  function build(look, art, W, H, v) {
    [back, me, mate, warm].forEach(drop); mate = null; m = MOODS[look.state] || MOODS.sicak; if (look.fark) m = { ...m, ...look.fark }; view = v;
    back = document.createElement('canvas'); back.width = W; back.height = H; const c = back.getContext('2d'), { z, x, y } = v, box = [-x / z, -y / z, W / z, H / z]; c.lineJoin = c.lineCap = 'round'; c.setTransform(z, 0, 0, z, x, y);
    if (m.gok === 'ruzgar') sky(c, m, box); else if (m.gok) ruin(c, m, box); else wall(c, m, box); floor(c, m, box);
    if (m.gun) daylight(c, box); if (m.taht) throne(c); if (m.ates >= 0) hearth(c, m); if (art && m.ates > 0) { c.save(); c.globalAlpha = 0.96; c.drawImage(art, -33, -184, 66, 66); c.restore(); }
    if (m.yarim) broken(c, art); if (m.ates >= 0) anvil(c, m, look.who, look.tarz); if (m.sargi) bandage(c);
    const px = Math.min(6, z); me = bakeFigure(look.who, { tarz: look.tarz, kol: m.sen }, px); if (m.ortak) mate = bakeFigure(look.es, { kol: m.ortak }, px); warm = glowOf(128, m.isik);
  }
  const spot = side => (m.gok === 'ruzgar' ? 0 : side * SPOT * (m.gun ? 0.92 : 1));
  function body(img, side, t, flip) { const [fx, fy, fw, fh] = FIGURE, x = spot(side), k = 1 + Math.sin(t * 1.7 + side) * 0.006; g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(x, 9, 42, 8, 0, 0, TAU); g.fill(); const { z, x: ox, y: oy } = view; g.setTransform(flip ? -z : z, 0, 0, z * k, ox + x * z, oy + 10 * z); g.drawImage(img, fx, fy, fw, fh); g.setTransform(z, 0, 0, z, ox, oy); }
  return {
    /* look: { state, who, es, tarz, fark } • fark: hâlden ayrılan yanlar, adı `ad` (sahneler sığınağı adım adım değiştirir) • art: mührün görüntüsü, inene kadar null • cw, ch: CSS pikseli • inset: başlığın ve menünün örttüğü pay */
    draw(look, art, cw, ch, inset, ratio, t, calm) {
      const W = Math.round(cw * ratio), H = Math.round(ch * ratio), w = cw - inset.left - inset.right, h = Math.max(60, ch - inset.top - inset.bottom), z = Math.min(clamp(h / 232, 0.36, 1.9), w / 340) * ratio, v = { z, x: (inset.left + w / 2) * ratio, y: (inset.top + h) * ratio - 16 * z };
      const now = [W, H, Math.round(v.z * 100), Math.round(v.x), Math.round(v.y), look.state, look.fark?.ad, look.who, look.tarz, !!art].join(); if (now !== key) { key = now; if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } build(look, art, W, H, v); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(back, 0, 0); g.setTransform(view.z, 0, 0, view.z, view.x, view.y);
      const beat = calm ? 0.9 : 0.86 + 0.08 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 11.9);
      if (m.ates === 2) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * beat; g.drawImage(warm, -170, -210, 340, 340); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; fire(g, calm ? 1 : t, 1); }
      else if (m.ates === 1) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.28 * beat; g.drawImage(warm, -90, -100, 180, 180); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      if (mate) body(mate, -1, calm ? 0 : t, false); body(me, 1, calm ? 0 : t, true);
      if (!calm && m.ates > 0) for (let i = 0; i < 12; i++) { const life = (t * (0.16 + noise(i) * 0.14) + noise(i + 30)) % 1, x = (noise(i + 60) - 0.5) * 60 + Math.sin(t * 1.3 + i) * 9, y = -14 - life * (m.ates === 2 ? 190 : 80); g.fillStyle = m.ates === 2 ? '#ffc065' : '#a8543a'; g.globalAlpha = (1 - life) * (m.ates === 2 ? 0.9 : 0.5); g.fillRect(x, y, 2.2, 2.2); }
      if (!calm && m.gok === 'ruzgar') { g.strokeStyle = 'rgba(190,200,220,0.2)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 9; i++) { const x = ((t * (70 + i * 9) + i * 97) % 560) - 280, y = -20 - i * 23; g.moveTo(x, y); g.quadraticCurveTo(x + 34, y - 5, x + 70 + i * 4, y + 1); } g.stroke(); } g.globalAlpha = 1;
    },
    /* Konuşanın başının ekrandaki yeri (CSS pikseli) */
    head(kim, ratio) { const x = kim === 'ortak' ? spot(-1) : kim === 'oyuncu' ? spot(1) : 0; return view ? { x: (view.x + x * view.z) / ratio, y: (view.y - 196 * view.z) / ratio } : null; },
    release() { [back, me, mate, warm].forEach(drop); back = me = mate = warm = null; key = ''; canvas.width = canvas.height = 1; }
  };
}
