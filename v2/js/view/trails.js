/* ============================================================================
 * trails.js — Silahın havada bıraktığı iz. İzin dış kenarı kurallardaki menzildir, açısı kurallardaki yaydır; süs hep içeride kalır.
 * Alaz'ın izi kor ve duman gibi arkadan yalar, Sera'nınki iki ince ay çizgisidir. Vitrin'den seçilen iz rengi ikisinin de üstüne geçer.
 * ==========================================================================*/
import { TAU, clamp } from '../core/geometry.js';
import { isComboFinisher } from '../core/forge.js';
import { FOE, TRACE, traceOf } from './styles.js';
import { ease, mix } from './kit.js';

/* [öz, ana renk, kuyruk] • son: zincirin son vuruşu, don: DÖN */
const ink = (core, main, tail) => Object.freeze([`rgb(${core})`, `rgb(${main})`, `rgb(${tail})`]);
const OWN = {
  alaz: { vur: ink('255,246,214', '255,176,72', '150,32,24'), son: ink('255,252,232', '255,196,84', '176,36,22'), don: ink('255,248,220', '255,160,56', '138,22,26') },
  sera: { vur: ink('255,255,255', '206,230,250', '96,164,222'), son: ink('255,255,255', '176,240,255', '84,150,226'), don: ink('255,255,255', '190,236,252', '92,176,230') }
};
const dyed = new Map();
/* Varsayılan izde kahramanın kendi rengi konuşur; satın alınan iz seçilince onun rengi. */
export function trailOf(kit) {
  const own = OWN[kit.kahraman], list = traceOf(kit); if (own && list === TRACE.gumus) return own;
  let d = dyed.get(list); if (!d) dyed.set(list, d = { vur: ink('255,255,255', list[0], list[0]), son: ink('255,255,255', list[1], list[1]), don: ink('255,255,255', list[2], list[2]) }); return d;
}
const MIRROR = ink('255,255,255', FOE, '120,84,214');

/* ==================== HİLAL ==================== */
/* Uçları incelen hilal: dış kenarı tam R'dedir, kalınlığı başa yakın en çoktur. Köşe sayısı yayın boyuna uyar. */
export function moon(g, x, y, R, thick, from, to) {
  const n = Math.max(8, Math.ceil(Math.abs(to - from) * 9)); g.beginPath(); g.arc(x, y, R, from, to, to < from);
  for (let i = n - 1; i > 0; i--) { const u = i / n, a = mix(from, to, u), r = R - thick * Math.sin(u * Math.PI) ** 0.75 * (0.3 + 0.7 * u); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath();
}
const arc = (g, x, y, r, from, to, w) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, from, to, to < from); g.stroke(); };
/* Dört uçlu parıltı: kılıcın ucunda ve isabette. */
export function glint(g, x, y, r, turn = 0) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = turn + i * TAU / 8, d = i % 2 ? r * 0.16 : i % 4 ? r * 0.62 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); }
/* İzin iç kenarından yalayan alev dilleri; savuruşun gerisine doğru kıvrılırlar. */
export function tongues(g, x, y, R, from, to, n, clock) {
  const lag = to > from ? -1 : 1, span = Math.abs(to - from), w = Math.min(0.24, span / n * 0.8); g.beginPath();
  for (let i = 0; i < n; i++) {
    const u = (i + 0.7) / n, a = mix(from, to, u), long = R * (0.13 + 0.09 * Math.sin(clock * 26 + i * 2.3)) * (0.45 + u * 0.8), r = R * 0.9, low = r - long * 0.4, end = r - long * 1.7, q = a + lag * (0.16 + long / R * 0.9);
    g.moveTo(x + Math.cos(a - lag * w * 0.4) * r, y + Math.sin(a - lag * w * 0.4) * r); g.quadraticCurveTo(x + Math.cos(a - lag * w * 0.3) * (end + long * 0.2), y + Math.sin(a - lag * w * 0.3) * (end + long * 0.2), x + Math.cos(q) * end, y + Math.sin(q) * end); g.quadraticCurveTo(x + Math.cos(a + lag * w * 0.7) * low, y + Math.sin(a + lag * w * 0.7) * low, x + Math.cos(a + lag * w) * r, y + Math.sin(a + lag * w) * r); g.closePath();
  } g.fill();
}
/* style: 'kor' ağır ve alevli • 'ay' ince ve çift çizgili • 'duz' rakiplerin • bare: DÖN'ün yan hilali; yalnızca gövdesi ve ağzı. Üst üste: koyu kuyruk, renkli gövde, akış çizgileri, ışıyan ağız. */
const LINES = { kor: [[0.9, 0.1, 1.6, 0.5], [0.8, 0.34, 1.2, 0.34], [0.66, 0.52, 1, 0.24]], ay: [[0.88, 0.12, 2.2, 0.8], [0.76, 0.3, 1.5, 0.55], [0.64, 0.46, 1, 0.36]], duz: [[0.86, 0.2, 1.8, 0.5]] };
export function crescent(g, x, y, from, to, R, colors, fade, style, clock = 0, heavy = false, slim = 1, bare = false) {
  if (fade <= 0 || Math.abs(to - from) < 0.03) return; const [core, main, tail] = colors, a = g.globalAlpha, was = g.globalCompositeOperation, thick = R * (style === 'ay' ? 0.24 : heavy ? 0.46 : 0.36) * slim * (0.55 + 0.45 * fade), tip = mix(from, to, 0.985);
  g.lineCap = 'round'; if (!bare) { g.globalAlpha = a * fade * 0.42; g.fillStyle = tail; moon(g, x, y, R, thick * 1.5, from, to); g.fill(); }
  if (style === 'kor' && !bare) { const n = Math.max(3, Math.round(Math.abs(to - from) * 4.4)); g.globalAlpha = a * fade * 0.62; tongues(g, x, y, R, from, to, n, clock); g.fillStyle = main; g.globalAlpha = a * fade * 0.5; tongues(g, x, y, R * 1.03, from, to, n, clock + 1.3); }
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * fade * 0.55; g.fillStyle = main; moon(g, x, y, R, thick * 0.72, from, to); g.fill();
  if (!bare) { g.strokeStyle = main; for (const [r, late, w, lit] of LINES[style]) { g.globalAlpha = a * fade * lit; arc(g, x, y, R * r, mix(from, to, late), mix(from, to, 0.97), w); } }
  g.globalAlpha = a * fade * 0.8; g.fillStyle = core; moon(g, x, y, R, thick * 0.26, mix(from, to, 0.25), to); g.fill(); g.globalCompositeOperation = was || 'source-over';
  g.globalAlpha = a * fade * 0.9; g.strokeStyle = core; arc(g, x, y, R - 0.7, mix(from, to, 0.1), to, 1.5); g.fillStyle = core; glint(g, x + Math.cos(tip) * R * 0.97, y + Math.sin(tip) * R * 0.97, (heavy ? 22 : 15) * fade, clock * 3); g.globalAlpha = a; g.lineCap = 'butt';
}
/* Saplama: ışıktan bir mızrak; uçta parıltı. far: ucun uzaklığı */
function lance(g, x, y, a, far, half, colors, fade) {
  if (far < 30) return;
  const [core, main, tail] = colors, c = Math.cos(a), s = Math.sin(a), k = g.globalAlpha, back = Math.min(26, far * 0.3); g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const w = half * (i ? i === 1 ? 0.5 : 0.17 : 1), mid = far * (i ? 0.66 : 0.52); g.fillStyle = i ? i === 1 ? main : core : tail; g.globalAlpha = k * fade * (i ? i === 1 ? 0.6 : 0.96 : 0.32); g.beginPath(); g.moveTo(x + c * back, y + s * back); g.quadraticCurveTo(x + c * mid * 0.7 - s * w * 1.5, y + s * mid * 0.7 + c * w * 1.5, x + c * far, y + s * far); g.quadraticCurveTo(x + c * mid * 0.7 + s * w * 1.5, y + s * mid * 0.7 - c * w * 1.5, x + c * back, y + s * back); g.fill(); }
  g.fillStyle = core; g.globalAlpha = k * fade; glint(g, x + c * far * 0.98, y + s * far * 0.98, 24 * fade, a); g.globalAlpha = k; g.lineCap = 'butt';
}
/* Ağır yarığın yerde açtığı kor çatlak. k: ne kadar açıldığı */
function rift(g, x, y, a, len, k, colors, fade) {
  const c = Math.cos(a), s = Math.sin(a), n = 7, q = g.globalAlpha;
  for (let pass = 0; pass < 2; pass++) { g.beginPath(); for (let i = 0; i <= n; i++) { const d = 24 + (len - 24) * k * i / n, off = (i % 2 ? 1 : -1) * (i && i < n ? 4.5 : 0); g.lineTo(x + c * d - s * off, y + s * d + c * off); } g.strokeStyle = pass ? colors[1] : '#1a0a0c'; g.globalAlpha = q * fade * (pass ? 0.95 : 0.7); g.lineWidth = pass ? 3 : 9; g.stroke(); } g.globalAlpha = q;
}

/* ==================== KAHRAMANIN VURUŞU ==================== */
const LINGER = 0.17;
/* Savuruşun ekrandaki yönü: ağır yarık hangi yana bakarsa baksın yukarıdan iner. Kurallar yayın tamamını keser, yön yalnızca görüntüdür. */
export const turnOf = (step, aim) => (step === 1 ? -1 : 1) * (Math.cos(aim) < -0.06 ? -1 : 1);
/* Savuruşun ne kadarı kesildi: kılıç ve izi aynı eğriyi izler. */
export const sweepOf = k => 1 - (1 - clamp(k, 0, 1)) ** 1.6;
export const stabs = (kit, step) => kit.kahraman === 'sera' && step === 2; // Sera'nın üçüncüsü ileri uzanan bir saplamadır; kestiği yay aynıdır
/* Süren kesiğin yeri: izin süsü (lustre.js) buradan okur. after: kesikten sonra kaç saniye daha görünür. Tek nesne yeniden kullanılır.
 * from, to: kesilmiş yay • R: dış kenar • near: tanelerin başladığı pay • gone: kesikten sonra geçen pay (0–1) */
const CUT = { on: false, from: 0, to: 0, R: 0, near: 0, gone: 0, fade: 0 };
export function cutOf(h, after) {
  const { kit } = h; CUT.on = false;
  if (h.act === 'swing') {
    const cut = kit.swing[h.step], live = cut.windup + cut.active; if (h.t < cut.windup || h.t > live + after) return CUT;
    const k = Math.min(1, (h.t - cut.windup) / cut.active), side = turnOf(h.step, h.aim), stab = cut.thrust || stabs(kit, h.step), arc = stab ? 0.34 : cut.arc;
    CUT.from = h.aim + side * arc / 2; CUT.to = CUT.from - side * arc * sweepOf(k); CUT.R = cut.reach * (stab ? ease(k) : 1); CUT.near = stab ? 0.22 : 0.58; CUT.gone = Math.max(0, (h.t - live) / after);
  } else {
    const s = kit.spin, k = (h.t - s.windup) / s.active; if (k < 0 || k > 1.6) return CUT; const n = s.tur || 1, i = Math.min(n - 1, Math.floor(k * n)), part = Math.min(1, k * n - i);
    CUT.to = h.face + 2.3 - TAU * 1.3 * part; CUT.from = h.face + 2.3 - TAU * 1.3 * Math.max(0, part - 0.72); CUT.R = s.reach; CUT.near = 0.6; CUT.gone = Math.max(0, (k - 1) / 0.6);
  }
  CUT.fade = 1 - CUT.gone; CUT.on = true; return CUT;
}
export function drawSlash(g, h, x, y, clock = 0) {
  const { kit } = h, own = trailOf(kit), style = kit.kahraman === 'sera' ? 'ay' : 'kor';
  if (h.act === 'swing') {
    const cut = kit.swing[h.step], live = cut.windup + cut.active, half = cut.arc / 2, end = isComboFinisher(kit, h.step), colors = end ? own.son : own.vur; if (h.t < cut.windup || h.t > live + (end ? 0.3 : LINGER)) return;
    const k = Math.min(1, (h.t - cut.windup) / cut.active), gone = Math.max(0, (h.t - live) / LINGER), fade = Math.max(0, 1 - gone) ** 0.8;
    if (cut.thrust) { lance(g, x, y, h.aim, cut.reach * ease(k), 26, colors, fade); return; }
    if (stabs(kit, h.step)) { // yayın sınırı ince çizgiyle, hamlenin kendisi ışıkla okunur
      crescent(g, x, y, h.aim - half * k, h.aim, cut.reach, colors, fade * 0.6, 'ay', clock); crescent(g, x, y, h.aim + half * k, h.aim, cut.reach, colors, fade * 0.6, 'ay', clock); lance(g, x, y, h.aim, cut.reach * ease(k), 24, colors, fade); return;
    }
    const side = turnOf(h.step, h.aim), from = h.aim + side * half, to = from - side * cut.arc * sweepOf(k), late = Math.max(0, k - 0.7) * 0.5 + gone * 0.75; crescent(g, x, y, mix(from, to, Math.min(0.9, late)), to, cut.reach, colors, fade, style, clock, end);
    if (end && style === 'kor') rift(g, x, y, h.aim, cut.reach, k, colors, Math.max(0, 1 - Math.max(0, h.t - live) / 0.3)); return;
  }
  if (h.act !== 'spin') return; const s = kit.spin, k = (h.t - s.windup) / s.active; if (k < 0 || k > 1.6) return;
  /* Motor her turu ayrı keser (hero.js): her turun kendi hilali vardır. */
  const n = s.tur || 1, i = Math.min(n - 1, Math.floor(k * n)), part = k * n - i, fade = k < 1 ? 1 : 1 - (k - 1) / 0.6, at = q => h.face + 2.3 - TAU * 1.3 * q, q = g.globalAlpha, colors = own.don;
  g.strokeStyle = colors[1]; g.globalAlpha = q * fade * 0.55; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, s.reach, 0, TAU); g.stroke(); g.globalAlpha = q;
  if (i && part < 0.6) crescent(g, x, y, at(0.3), at(1), s.reach * 0.93, own.vur, 0.6 * (1 - part / 0.6), style, clock, false, 0.8, true); // önceki kesik sönerken yenisi açılır
  crescent(g, x, y, at(Math.max(0, part - (style === 'ay' ? 0.62 : 0.72))), at(Math.min(1, part)), s.reach, colors, fade, style, clock, style === 'kor', 0.72); if (style === 'ay') crescent(g, x, y, at(Math.max(0, part - 0.5)) + Math.PI, at(Math.min(1, part)) + Math.PI, s.reach * 0.86, own.vur, fade * 0.7, 'ay', clock, false, 1, true);
}

/* ==================== RAKİBİN VURUŞU ==================== */
/* Ayna'nın ve eski ortağın savuruşu: seninkiyle aynı hilal, mor. */
export function drawEcho(g, e, x, y, clock = 0) {
  const cut = (e.role === 'ayna' || e.cfg.sevgili) && (e.state === 'strike' || e.state === 'recover') && e.move; if (!cut || cut.kind !== 'darbe' && cut.kind !== 'cark') return;
  const live = e.state === 'strike', k = live ? clamp(e.t / Math.max(0.01, e.time), 0, 1) : 1, fade = live ? 1 : 1 - e.t / LINGER; if (fade <= 0) return;
  if (cut.kind === 'darbe') crescent(g, x, y, e.face + cut.half, e.face + cut.half - 2 * cut.half * k, cut.reach, MIRROR, fade, 'duz', clock, true);
  else crescent(g, x, y, e.face + 2.3 - TAU * 1.3 * Math.max(0, k - 0.75), e.face + 2.3 - TAU * 1.3 * k, cut.r, MIRROR, fade, 'duz', clock, true);
}
