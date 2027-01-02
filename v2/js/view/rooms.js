/* ============================================================================
 * rooms.js — Sığınağın duran eşyası: duvar, zemin, ocak, kapı, örs, sergi platformu, ayna salonu, anı boşluğu, görev taşı. Hepsi bir kez
 * boyanır (geçişli renk serbesttir), karede yalnızca kopyalanır; hareket eden her şey sanctuary.js'tedir.
 * Yerel birim: zemin çizgisi y = 0, bir insan 150 birimdir. box: [x, y, en, boy] görünen alan
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';
import { chain } from './ages.js';
import { horizon } from './horizons.js';
import { EDGE, dark, disc, form, ink, mix, oval, pale, seam, vein } from './kit.js';

export const noise = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/* Altı hâl (story.js → LOBBIES). duvar, zemin: taşın rengi • isik: ortamın parıltısı • alev: ocağın renkleri • ates: 0 sönük, 1 közlü, 2 yanan, −1 yok • gok: duvarın arkası açık mı
 * hava: canlı katman (sanctuary.js → WEATHER) • ortak: ortak burada mı (yalnızca 500'den önce) • kara: ocak ve örs soğuk mu • sargi: sağ kolu sarılı mı • bez: yerde bıraktığı sargı mı var */
export const MOODS = Object.freeze({
  sicak: { duvar: '#5a4048', zemin: '#4a343a', isik: '255,150,62', alev: ['#c8321b', '#ff8a2a', '#ffe08a'], ates: 2, hava: 'kor', ortak: true, sargi: 1 },
  bos: { duvar: '#31333d', zemin: '#26272f', isik: '120,140,176', alev: ['#3a1512', '#8a3322', '#d9692e'], ates: 1, hava: 'soguk', ortak: false, kara: true, sargi: 0, bez: true },
  final_affet: { duvar: '#6b5148', zemin: '#584038', isik: '255,190,96', alev: ['#d9581c', '#ffa63a', '#fff0a8'], ates: 2, hava: 'gun', ortak: false, sargi: 0, gun: true },
  final_infaz: { duvar: '#282c3a', zemin: '#1f222d', isik: '92,112,160', alev: ['#1c2438', '#33456e', '#6f8fc8'], ates: 0, hava: 'gece', ortak: false, kara: true, sargi: 0, gok: 'gece', yarim: true },
  final_muhurle: { duvar: '#2a2530', zemin: '#201c26', isik: '190,92,66', alev: ['#4a1a16', '#a8432a', '#ff9a5a'], ates: 1, hava: 'zincir', ortak: false, kara: true, sargi: 0, taht: true },
  final_reddet: { duvar: '#1d2029', zemin: '#1a1c24', isik: '150,160,184', alev: ['#2c2e38', '#5a5d6a', '#a9adba'], ates: -1, hava: 'kul', ortak: false, kara: true, sargi: 0, gok: 'ruzgar' }
});

/* ==================== DUVAR VE ZEMİN ==================== */
export function wall(c, m, [x, y, w]) {
  const g = c.createLinearGradient(0, y, 0, 0); g.addColorStop(0, dark(m.duvar, 0.76)); g.addColorStop(0.5, dark(m.duvar, 0.34)); g.addColorStop(1, m.duvar); c.fillStyle = g; c.fillRect(x, y, w, -y); let n = 0;
  for (let row = 0; row * 26 < -y + 26; row++) for (let bx = Math.floor(x / 58) * 58 - (row % 2 ? 29 : 0); bx < x + w; bx += 58) { // taş sıraları
    const by = -26 * (row + 1), k = noise(++n); c.fillStyle = k > 0.62 ? 'rgba(255,240,220,0.045)' : k < 0.3 ? 'rgba(0,0,0,0.14)' : 'rgba(0,0,0,0)'; c.fillRect(bx + 1, by + 1, 56, 24); c.lineWidth = 1.8; c.strokeStyle = 'rgba(8,4,12,0.42)'; c.strokeRect(bx, by, 58, 26); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,240,225,0.075)'; c.beginPath(); c.moveTo(bx + 2, by + 24); c.lineTo(bx + 2, by + 2); c.lineTo(bx + 55, by + 2); c.stroke(); c.strokeStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.moveTo(bx + 4, by + 24); c.lineTo(bx + 56, by + 24); c.stroke();
    if (k > 0.86) seam(c, `M${bx + 12},${by + 2} l6,8 l-3,6 l7,8`, 'rgba(8,4,12,0.55)', 1.2);
  }
}
export function floor(c, m, [x, y, w, h]) {
  const g = c.createLinearGradient(0, 0, 0, y + h); g.addColorStop(0, pale(m.zemin, 0.1)); g.addColorStop(0.3, m.zemin); g.addColorStop(1, dark(m.zemin, 0.62)); c.fillStyle = g; c.fillRect(x, 0, w, y + h);
  c.strokeStyle = 'rgba(8,4,12,0.42)'; c.lineWidth = 1.8; for (const d of [11, 28, 54, 96, 160]) { c.beginPath(); c.moveTo(x, d); c.lineTo(x + w, d); c.stroke(); } for (let i = -16; i <= 16; i++) { c.beginPath(); c.moveTo(i * 34, 0); c.lineTo(i * 112, 260); c.stroke(); }
  c.fillStyle = 'rgba(8,4,12,0.6)'; c.fillRect(x, -3.4, w, 5.4); c.fillStyle = 'rgba(255,240,220,0.06)'; c.fillRect(x, -5, w, 1.6);
}
/* Kenarları karartır: göz ortadaki kişiye gider. */
export function vignette(c, [x, y, w, h], power = 0.55) { const cx = x + w / 2, cy = y + h * 0.55, g = c.createRadialGradient(cx, cy, Math.min(w, h) * 0.32, cx, cy, Math.hypot(w, h) * 0.56); g.addColorStop(0, 'rgba(4,2,8,0)'); g.addColorStop(1, `rgba(4,2,8,${power})`); c.fillStyle = g; c.fillRect(x, y, w, h); }
function sky(c, m, [x, y, w]) {
  const night = m.gok === 'gece', g = c.createLinearGradient(0, y, 0, 0); g.addColorStop(0, night ? '#070a16' : '#0d1018'); g.addColorStop(1, night ? '#1f2a4a' : '#343a48'); c.fillStyle = g; c.fillRect(x, y, w, -y);
  if (night) { for (let i = 0; i < 80; i++) { c.fillStyle = `rgba(210,222,255,${0.25 + noise(i + 400) * 0.6})`; c.beginPath(); c.arc(x + noise(i) * w, y + noise(i + 200) * -y, 0.6 + noise(i + 90) * 1.1, 0, TAU); c.fill(); } disc(c, x + w * 0.1, y * 0.86, 13, '#dfe7ff', null); disc(c, x + w * 0.1 + 5, y * 0.86 - 3, 11, '#0f1528', null); }
  else { ink(c, `M${x},0 L${x},-30 L-150,-52 L-96,-26 L-30,-70 L34,-30 L92,-60 L160,-24 L${x + w},-42 L${x + w},0 Z`, '#1c202b', null); ink(c, `M${x},0 L${x},-12 L-90,-26 L-20,-10 L70,-32 L${x + w},-10 L${x + w},0 Z`, '#12141c', null); }
}
/* İnfazdan sonra duvarın üstü çökmüştür: arkasında karanlık gök. */
function ruin(c, m, box) { const [x, , w] = box; sky(c, m, box); c.save(); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -176); for (const [px, py] of [[-190, -182], [-168, -140], [-140, -152], [-120, -120], [-84, -134], [-62, -116], [60, -114], [84, -140], [112, -130], [136, -164], [170, -156], [196, -196]]) c.lineTo(px, py); c.lineTo(x + w, -210); c.lineTo(x + w, 0); c.closePath(); c.save(); c.clip(); wall(c, m, box); c.restore(); c.strokeStyle = EDGE; c.lineWidth = 5; c.stroke(); c.strokeStyle = '#5a6480'; c.lineWidth = 1.6; c.stroke(); c.restore(); }
/* Ortamın kabuğu: açık gök, çökmüş duvar ya da duvar; altında zemin. */
export function shell(c, m, box) { if (m.gok === 'ruzgar') sky(c, m, box); else if (m.gok) ruin(c, m, box); else wall(c, m, box); floor(c, m, box); }

/* ==================== EŞYA ==================== */
export function hearth(c, m, x = 0, k = 1) {
  if (m.ates < 0) return; const stone = pale(m.duvar, 0.16); c.save(); c.translate(x, 0); c.scale(k, k);
  form(c, 'M-62,0 L-62,-92 L-54,-104 L54,-104 L62,-92 L62,0 Z', stone, 'tas', EDGE, 2.6); ink(c, 'M-40,0 L-40,-52 Q-38,-82 0,-84 Q38,-82 40,-52 L40,0 Z', '#120a10', EDGE, 2.6);
  for (let i = -3; i <= 3; i++) { const a = i * 0.36; c.save(); c.translate(Math.sin(a) * 47, -46 - Math.cos(a) * 42); c.rotate(a); form(c, 'M-8,-7 L8,-7 L6.4,8 L-6.4,8 Z', i ? pale(stone, 0.06) : pale(stone, 0.24), 'tas', EDGE, 1.8); c.restore(); }
  for (const s of [-1, 1]) for (const [y, h] of [[-26, 24], [-52, 24]]) form(c, `M${s * 42},${y} L${s * 60},${y} L${s * 60},${y + h} L${s * 42},${y + h} Z`, y < -30 ? stone : dark(stone, 0.1), 'tas', 'rgba(10,6,14,0.7)', 1.5);
  form(c, 'M-74,-104 L74,-104 L70,-116 L-70,-116 Z', pale(stone, 0.18), 'tas', EDGE, 2.4); form(c, 'M-48,0 L48,0 L54,9 L-54,9 Z', dark(stone, 0.2), 'tas', EDGE, 2.2);
  ink(c, 'M-30,-1 L-22,-10 L24,-13 L31,-5 L28,0 Z', '#2c1a16', EDGE, 1.8); ink(c, 'M-27,-2 L-20,-16 L-12,-18 L22,-4 L18,0 Z', '#3d251c', EDGE, 1.8); disc(c, -17, -15, 4, '#6b4630', EDGE, 1.5);
  if (m.ates === 1) for (let i = 0; i < 7; i++) disc(c, -20 + i * 6.6, -3 - noise(i + 5) * 9, 1.6 + noise(i + 9) * 1.6, i % 2 ? dark(m.alev[1], 0.1) : m.alev[2], null);
  if (m.ates === 0) for (let i = 0; i < 9; i++) disc(c, -26 + i * 6.4, -1, 2.6 + noise(i) * 2.4, '#4a4a55', null); c.restore();
}
/* Kemerli kapı; ardında çağın silüeti durur. */
export function gate(c, m, x, cag, k = 1, shut = false) {
  const stone = pale(m.duvar, 0.2), d = 'M-46,0 L-46,-92 Q-46,-138 0,-140 Q46,-138 46,-92 L46,0 Z'; c.save(); c.translate(x, 0); c.scale(k, k); c.save(); c.beginPath(); c.moveTo(-46, 0); c.lineTo(-46, -92); c.quadraticCurveTo(-46, -138, 0, -140); c.quadraticCurveTo(46, -138, 46, -92); c.lineTo(46, 0); c.closePath(); c.clip(); horizon(c, cag, 0, 0, 0.94); c.restore(); seam(c, d, EDGE, 5);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) form(c, `M${s * 45},${-i * 23} L${s * (60 + i % 2 * 5)},${-i * 23} L${s * (60 + i % 2 * 5)},${-i * 23 - 23} L${s * 45},${-i * 23 - 23} Z`, i % 2 ? stone : dark(stone, 0.12), 'tas', EDGE, 2);
  for (let i = -4; i <= 4; i++) { const a = i * 0.35; c.save(); c.translate(Math.sin(a) * 53, -92 - Math.cos(a) * 54); c.rotate(a); form(c, 'M-9.6,-8 L9.6,-8 L7.8,8 L-7.8,8 Z', i ? i % 2 ? stone : dark(stone, 0.1) : pale(stone, 0.2), 'tas', EDGE, 2); c.restore(); }
  form(c, 'M-68,0 L68,0 L76,8 L-76,8 Z', dark(stone, 0.14), 'tas', EDGE, 2.2); if (shut) { seam(c, 'M-26,0 L-26,-128 M0,0 L0,-138 M26,0 L26,-128 M-46,-40 L46,-40 M-46,-84 L46,-84', EDGE, 5); seam(c, 'M-26,0 L-26,-128 M0,0 L0,-138 M26,0 L26,-128 M-46,-40 L46,-40 M-46,-84 L46,-84', '#6c7488', 2.4); } c.restore();
}
/* Örs; tepesi (0, 0)'dadır ki kılıç ve çekiç aynı noktada buluşsun. */
export function anvil(c, m, x, y, k = 1, black = false) {
  const iron = black ? '#3a3645' : '#727384'; c.save(); c.translate(x, y); c.scale(k, k); oval(c, 0, 53, 38, 7, 'rgba(0,0,0,0.42)');
  form(c, 'M-19,51 L-22,26 L22,26 L19,51 Z', '#5a3c2c', 'deri', EDGE, 2.4); seam(c, 'M-21,33 L21,33 M-20,44 L20,44', EDGE, 4); seam(c, 'M-21,33 L21,33 M-20,44 L20,44', black ? '#5a5668' : '#8b8d9c', 2); seam(c, 'M-8,36 L-9,42 M6,28 L7,32 M12,46 L11,50', '#33201a', 1.4);
  form(c, 'M-50,3 Q-34,0 -22,0 L34,0 L34,9 Q18,11 14,19 L21,27 L-21,27 L-14,19 Q-17,11 -30,10 Q-42,9 -50,3 Z', iron, 'celik', EDGE, 2.6); form(c, 'M-22,0 L34,0 L34,4 L-24,4 Z', pale(iron, 0.35), 'celik', EDGE, 1.5); disc(c, 27, 2, 1.7, EDGE, null);
  if (black) vein(c, 'M-34,5 L-20,7 L-12,14 L-6,24 M12,8 L6,16 L10,25', '#c8442c', '#ffd0a0', 1.1); c.restore();
}
/* Duvarda asılı demirci takımı */
export function rack(c, m, x, y) {
  c.save(); c.translate(x, y); form(c, 'M-40,-4 L40,-4 L40,3 L-40,3 Z', '#5a3c2c', 'deri', EDGE, 2); const iron = '#8a8b9a';
  for (const [px, d] of [[-30, 'M-1.8,2 L-1.8,34 L1.8,34 L1.8,2 Z M-9,34 L9,34 L9,46 L-9,46 Z'], [-10, 'M-1.6,2 L-3,24 L-7,44 L-4,45 L0,27 L4,45 L7,44 L3,24 L1.6,2 Z'], [10, 'M-1.6,2 L-1.6,30 L-6,34 L-6,50 L6,50 L6,34 L1.6,30 L1.6,2 Z'], [30, 'M-1.6,2 L-1.6,42 Q-10,46 -9,54 Q2,54 4,46 L1.6,42 L1.6,2 Z']]) { c.save(); c.translate(px, 0); form(c, d, iron, 'celik', EDGE, 1.8); disc(c, 0, 0, 2.6, '#c9a05a', EDGE, 1.2); c.restore(); } c.restore();
}
export function barrel(c, x, y, k = 1, water = '120,180,220') { c.save(); c.translate(x, y); c.scale(k, k); oval(c, 0, 1, 24, 5, 'rgba(0,0,0,0.4)'); form(c, 'M-17,0 Q-24,-20 -18,-40 L18,-40 Q24,-20 17,0 Z', '#6b4630', 'deri', EDGE, 2.3); seam(c, 'M-8,-39 Q-11,-20 -7,-1 M4,-39 Q6,-20 4,-1', '#3f281c', 1.5); seam(c, 'M-20.4,-30 L20.4,-30 M-20.4,-11 L20.4,-11', EDGE, 4.4); seam(c, 'M-20.4,-30 L20.4,-30 M-20.4,-11 L20.4,-11', '#9a9bab', 2.2); oval(c, 0, -40, 18, 4.6, '#20161a', EDGE, 1.8); oval(c, 0, -39.4, 14, 3, `rgba(${water},0.7)`); c.restore(); }
/* Taht'ın duvardaki gölgesi ve onu bağlayan zincirler */
export function throne(c, x, k = 1) {
  c.save(); c.translate(x, 0); c.scale(k, k); c.globalAlpha = 0.78; form(c, 'M-44,0 L-44,-56 L-34,-62 L-40,-176 L-24,-154 L-12,-192 L0,-164 L12,-192 L24,-154 L40,-176 L34,-62 L44,-56 L44,0 Z', '#1b1622', 'tas', '#4a3a40', 2.2); ink(c, 'M-24,-62 L-26,-136 L0,-152 L26,-136 L24,-62 Z', '#120e17', '#4a3a40', 1.6); form(c, 'M-34,-42 L34,-42 L34,-58 L-34,-58 Z', '#2a2130', 'tas', '#4a3a40', 1.6); c.globalAlpha = 1;
  chain(c, -72, -170, 40, -30, 16, 26, '#8f86a0'); chain(c, 72, -176, -42, -52, 16, 26, '#8f86a0'); c.restore();
}
/* Çatlakların kendisi; içinden süzülen ışık canlıdır (sanctuary.js). */
export const RIFTS = Object.freeze([[-88, -150, 1], [96, -158, -1], [-150, -104, 1]]);
export function rifts(c) { for (const [x, y] of RIFTS) { c.save(); c.translate(x, y); vein(c, 'M-6,-34 L4,-20 L-3,-6 L7,8 L1,24 M4,-20 L16,-26 M7,8 L-8,14', '#ffb93c', '#fff6d0', 3); c.restore(); } }
/* Altın çatlaklı, ikiye bölünmüş ya da bütün mühür. art inene kadar çizilmez. */
export function crest(c, art, x, y, r, { split = 0, gold = false, flat = 1, alpha = 1 } = {}) {
  if (!art) return; c.save(); c.translate(x, y); c.scale(1, flat); c.globalAlpha *= alpha;
  if (!split) c.drawImage(art, -r, -r, r * 2, r * 2); else for (const s of [-1, 1]) { c.save(); c.translate(s * split, s * 3); c.rotate(s * 0.22); c.beginPath(); c.rect(s < 0 ? -r : 0, -r, r, r * 2); c.clip(); c.drawImage(art, -r, -r, r * 2, r * 2); c.restore(); }
  if (gold) { c.scale(r / 33, r / 33); vein(c, 'M-4,-32 L2,-20 L-3,-8 L5,4 L-1,16 L3,32 M2,-20 L16,-26 M5,4 L24,9 M-3,-8 L-22,-14 M-1,16 L-17,23', '#ffb93c', '#fff6d0', 1.7); } c.restore();
}

/* ==================== SEKMELERİN KENDİ YERLERİ ==================== */
/* Sergi platformu: iki basamak, altın kenar; ortasının tepesi (x, y). */
export function podium(c, m, x, y, w, color) {
  const stone = pale(m.duvar, 0.24), ry = w * 0.17; for (const [k, d] of [[1.28, 15], [1, 0]]) { const rx = w * k, r = ry * k; oval(c, x, y + d + 14, rx + 3, r + 3, 'rgba(0,0,0,0.35)'); c.beginPath(); c.moveTo(x - rx, y + d); c.lineTo(x - rx, y + d + 12); c.ellipse(x, y + d + 12, rx, r, 0, Math.PI, 0, true); c.lineTo(x + rx, y + d); c.closePath(); const g = c.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, dark(stone, 0.5)); g.addColorStop(0.35, stone); g.addColorStop(1, dark(stone, 0.6)); c.fillStyle = g; c.fill(); c.strokeStyle = EDGE; c.lineWidth = 2.4; c.stroke(); oval(c, x, y + d, rx, r, pale(stone, 0.1), EDGE, 2.4); oval(c, x, y + d, rx - 5, r - 2.4, dark(stone, 0.12), color, 1.8); }
  oval(c, x, y, w * 0.62, ry * 0.62, dark(stone, 0.3), color, 1.3); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.strokeStyle = color; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + Math.cos(a) * w * 0.66, y + Math.sin(a) * ry * 0.66); c.lineTo(x + Math.cos(a) * w * 0.82, y + Math.sin(a) * ry * 0.82); c.stroke(); }
}
/* Tavandan inen kadife perde; s: −1 sol, 1 sağ */
export function curtain(c, x, top, s, color, trim) { c.save(); c.translate(x, 0); c.scale(s, 1); const d = `M-20,${top} L46,${top} Q40,${top * 0.62} 24,${top * 0.4} Q8,${top * 0.3} 6,${top * 0.22} Q18,-14 22,2 L-20,2 Z`; form(c, d, color, 'bez', EDGE, 2.4); seam(c, `M-6,${top} Q-4,${top * 0.5} -8,0 M8,${top} Q10,${top * 0.5} 0,${top * 0.24} Q6,-20 8,0 M24,${top} Q24,${top * 0.62} 12,${top * 0.34}`, dark(color, 0.5), 2); seam(c, `M46,${top} Q40,${top * 0.62} 24,${top * 0.4} Q8,${top * 0.3} 6,${top * 0.22} Q18,-14 22,2`, trim, 2); form(c, `M-20,${top * 0.26} L8,${top * 0.21} L8,${top * 0.27} L-20,${top * 0.32} Z`, trim, 'bez', EDGE, 1.6); c.restore(); }
export function pillar(c, m, x, top, w = 13) { const s = pale(m.duvar, 0.16); form(c, `M${x - w},0 L${x - w * 0.86},${top} L${x + w * 0.86},${top} L${x + w},0 Z`, s, 'tas', EDGE, 2.4); seam(c, `M${x - w * 0.4},-8 L${x - w * 0.34},${top + 6} M${x + w * 0.4},-8 L${x + w * 0.34},${top + 6}`, dark(s, 0.45), 1.8); form(c, `M${x - w * 1.5},2 L${x + w * 1.5},2 L${x + w * 1.3},-9 L${x - w * 1.3},-9 Z`, pale(s, 0.08), 'tas', EDGE, 2.2); }
/* Ayna salonu: uzun sırça levhalar, aralarında çatlak. Zemin parlak ve karadır. */
export function mirrors(c, [x, y, w, h]) {
  const g = c.createLinearGradient(0, y, 0, 0); g.addColorStop(0, '#0d0a1c'); g.addColorStop(1, '#241c42'); c.fillStyle = g; c.fillRect(x, y, w, -y);
  for (let i = -7; i <= 7; i++) { const px = i * 46, tall = 150 + noise(i + 20) * 60; if (px + 24 < x || px - 24 > x + w) continue; const p = c.createLinearGradient(px - 20, -tall, px + 20, 0); p.addColorStop(0, '#6a5aa8'); p.addColorStop(0.35, '#2c2450'); p.addColorStop(0.5, '#7d6cc0'); p.addColorStop(0.56, '#241d44'); p.addColorStop(1, '#3a3068'); ink(c, `M${px - 19},0 L${px - 17},${-tall + 14} L${px},${-tall} L${px + 17},${-tall + 14} L${px + 19},0 Z`, p, EDGE, 3); seam(c, `M${px - 17},-2 L${px - 15},${-tall + 15} L${px},${-tall + 3}`, 'rgba(230,220,255,0.5)', 1.4); if (noise(i + 3) > 0.35) seam(c, `M${px - 14},${-60 - noise(i) * 50} l10,12 l-4,10 l14,16 M${px - 4},${-48 - noise(i) * 50} l12,-8`, 'rgba(226,214,255,0.62)', 1.2); }
  const f = c.createLinearGradient(0, 0, 0, y + h); f.addColorStop(0, '#372d5e'); f.addColorStop(0.25, '#191430'); f.addColorStop(1, '#08060f'); c.fillStyle = f; c.fillRect(x, 0, w, y + h); c.fillStyle = 'rgba(214,200,255,0.4)'; c.fillRect(x, -1, w, 1.6);
  c.lineWidth = 1.1; c.strokeStyle = 'rgba(190,170,255,0.24)'; for (let i = 0; i < 15; i++) { const px = x + noise(i + 70) * w, py = 3 + noise(i + 71) * 34; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 26 - noise(i) * 60, py + 7); c.lineTo(px + 40 - noise(i + 8) * 70, py + 18); c.stroke(); }
}
/* Zamanın dışı: karanlık boşluk ve üstünde durulan tek taş adası */
export function abyss(c, [x, y, w, h], x0, y0) {
  c.fillStyle = '#07060f'; c.fillRect(x, y, w, h); const g = c.createRadialGradient(x0 + 40, -90, 0, x0 + 40, -90, Math.max(w, h) * 0.62); g.addColorStop(0, '#2a2f62'); g.addColorStop(0.45, '#15142f'); g.addColorStop(1, 'rgba(7,6,15,0)'); c.fillStyle = g; c.fillRect(x, y, w, h);
  for (let i = 0; i < 110; i++) { c.fillStyle = `rgba(200,212,255,${0.15 + noise(i + 5) * 0.55})`; c.beginPath(); c.arc(x + noise(i + 11) * w, y + noise(i + 31) * h, 0.5 + noise(i + 51) * 1.1, 0, TAU); c.fill(); }
  form(c, `M${x0 - 66},${y0} L${x0 - 40},${y0 - 7} L${x0 + 46},${y0 - 7} L${x0 + 70},${y0 + 1} L${x0 + 44},${y0 + 16} L${x0 + 20},${y0 + 30} L${x0 - 6},${y0 + 44} L${x0 - 26},${y0 + 26} L${x0 - 50},${y0 + 14} Z`, '#3c3f5c', 'tas', EDGE, 2.6); vein(c, `M${x0 - 30},${y0 + 8} L${x0 - 10},${y0 + 14} L${x0 - 4},${y0 + 30} M${x0 + 30},${y0 + 6} L${x0 + 18},${y0 + 16}`, '#6f8fff', '#e4ecff', 1.2);
}
/* Görev taşı: üstüne yolun haritası kazınmış dikili taş */
export function monolith(c, x, k = 1) {
  c.save(); c.translate(x, 0); c.scale(k, k); oval(c, 0, 4, 52, 8, 'rgba(0,0,0,0.45)'); form(c, 'M-40,4 L-46,-84 L-34,-128 L-6,-144 L28,-134 L44,-96 L42,4 Z', '#5a5364', 'tas', EDGE, 3); ink(c, 'M-32,-10 L-37,-82 L-27,-116 L-4,-129 L22,-121 L35,-92 L33,-10 Z', '#2b2634', EDGE, 1.8);
  form(c, 'M-58,8 L-46,-8 L48,-8 L60,8 Z', '#4a4452', 'tas', EDGE, 2.4); c.restore();
}
/* Saman hedef */
export function dummy(c, x, y, k = 1) {
  c.save(); c.translate(x, y); c.scale(k, k); oval(c, 0, 1, 24, 5, 'rgba(0,0,0,0.42)'); form(c, 'M-3,0 L-3,-70 L3,-70 L3,0 Z', '#5a3c2c', 'deri', EDGE, 2.2); form(c, 'M-16,2 L-3,-8 L3,-8 L16,2 Z', '#4b3226', 'deri', EDGE, 2.2); form(c, 'M-38,-80 L38,-84 L38,-77 L-38,-73 Z', '#6b4630', 'deri', EDGE, 2.2);
  form(c, 'M-17,-34 Q-22,-64 -15,-92 L15,-93 Q22,-64 17,-34 Z', '#c69a4e', 'bez', EDGE, 2.4); seam(c, 'M-18,-48 L18,-49 M-19,-66 L19,-67 M-17,-82 L17,-83', '#6b4630', 3); seam(c, 'M-10,-38 L-11,-46 M2,-37 L3,-46 M10,-52 L9,-62 M-6,-52 L-5,-62 M4,-70 L6,-80', '#8a662c', 1.4); form(c, 'M-12,-96 Q-15,-116 0,-119 Q15,-116 12,-96 Z', '#d8b068', 'bez', EDGE, 2.4); seam(c, 'M-12,-99 L12,-99', '#6b4630', 3); disc(c, 0, -64, 9, null, '#a33a2c', 2.4); disc(c, 0, -64, 3.2, '#a33a2c', null); vein(c, 'M-12,-88 L10,-56', '#6b4630', '#3a2418', 1); c.restore();
}
/* Kürsü ve üstünde açık duran büyük kitap */
export function lectern(c, x, y) {
  c.save(); c.translate(x, y); oval(c, 0, 1, 26, 5, 'rgba(0,0,0,0.42)'); form(c, 'M-18,2 L-10,-8 L-7,-62 L7,-62 L10,-8 L18,2 Z', '#5a3c2c', 'deri', EDGE, 2.4); form(c, 'M-34,-58 L30,-74 L33,-66 L-31,-50 Z', '#6b4630', 'deri', EDGE, 2.4);
  form(c, 'M-33,-62 Q-18,-74 -2,-70 L-1,-60 Q-16,-64 -31,-53 Z', '#efe2c4', 'bez', EDGE, 1.9); form(c, 'M-2,-70 Q10,-82 29,-77 L31,-68 Q14,-72 -1,-60 Z', '#f8efd8', 'bez', EDGE, 1.9); seam(c, 'M-26,-62 Q-16,-69 -6,-67 M-25,-59 Q-15,-66 -6,-64 M4,-70 Q13,-77 25,-74 M5,-67 Q14,-74 26,-71', '#9a7a4c', 1.1); c.restore();
}
/* Yolun mangalı: geniş ekranda ışık, ortağın başında durduğu ateş */
export function brazier(c, x, y, k = 1) { c.save(); c.translate(x, y); c.scale(k, k); oval(c, 0, 1, 20, 4, 'rgba(0,0,0,0.42)'); seam(c, 'M-14,0 L-6,-30 M14,0 L6,-30 M0,2 L0,-28', EDGE, 5.4); seam(c, 'M-14,0 L-6,-30 M14,0 L6,-30 M0,2 L0,-28', '#6c6a7a', 2.8); form(c, 'M-22,-42 L22,-42 L15,-27 L-15,-27 Z', '#56525f', 'celik', EDGE, 2.3); ink(c, 'M-18,-42 L18,-42 L14,-38 L-14,-38 Z', '#d9692e', null); c.restore(); }
export { chain, mix };
