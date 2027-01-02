/* ============================================================================
 * actor.js — Savaşın dışında oynayan kişi: hikâye sahneleri, Sığınak, vitrin ve portreler. Beden, giysi ve kılıç savaştakinin aynısıdır;
 * burada yalnızca o anki tavrı yazılır (bekler, ateşe bakar, demir döver, kılıç çevirir, diz çöker).
 * ==========================================================================*/
import { TAU, clamp } from '../core/geometry.js';
import { EDGE, ease, fine, form, ink, mix, seam, shadow, stamp } from './kit.js';
import { BODY, person, rigOf } from './heroes.js';
import { M, over, pose, reset } from './motion.js';
import { GROUND, figure } from './rig.js';
import { SWORD } from './blades.js';
import { BLOW } from './hammer.js';
import { crescent } from './trails.js';
import { air, woken } from './wisps.js';

/* ==================== EL ALETLERİ ==================== */
/* Demircinin çekici: sapı eldedir, başı +x yönünde. */
const HAMMER = fine([-14, -22, 56, 44], c => {
  form(c, 'M-9,-2.6 L24,-2.2 L24,2.2 L-9,2.6 Z', '#6b4a30', 'deri', EDGE, 1.9); for (const x of [-5, -1, 3]) seam(c, `M${x},-2.6 L${x + 2},2.6`, '#3c2818', 1.4);
  form(c, 'M19,-13 L31,-13 L33,-9 L33,9 L31,13 L19,13 L17,8 L17,-8 Z', '#8b8a9a', 'celik', EDGE, 2.3); form(c, 'M18,8 L32,8 L32,14 L30,16 L20,16 L18,14 Z', '#c3c4d2', 'celik', EDGE, 1.9); seam(c, 'M20,-10 L30,-10 M20,4 L31,4', '#5a5868', 1.5);
});
/* Sağ koldaki sargı: üst üste dolanan ak bez, ucu sarkar. */
const WRAP = fine([-10, -5, 21, 24], c => { form(c, 'M-4.6,-1.6 L4.8,-1.2 L4.4,10.6 L-4,10.8 Z', '#efe8dc', 'bez', EDGE, 1.6); seam(c, 'M-4.6,1.4 L4.7,3.4 M-4.4,4.6 L4.6,6.4 M-4.2,7.8 L4.4,9.4', '#b0a596', 1.2); seam(c, 'M-3.8,0 L3.6,1.6 M-3.8,3.2 L3.6,4.8', '#ffffff', 0.9); ink(c, 'M3.4,8 L8.6,12.6 L6.4,14.6 L7,17.4 L2,12 Z', '#efe8dc', EDGE, 1.2); });
const TOOL = { cekic: HAMMER };
/* Yere saplı kılıcın ucu taşın içindedir. */
function planted(g, a, flash, p) { const s = Math.sin(p.ang), cut = s > 0.3 ? (GROUND - p.hy) / s : 200; g.save(); g.beginPath(); g.rect(-60, -60, 60 + cut, 120); g.clip(); stamp(g, SWORD, a, flash); g.restore(); }
/* Sırtta asılı kılıç: kabzası omzun üstünde, ucu öteki yanda. */
const slung = { blade: null, at: null, a: 0, heavy: true, draw(g, p) { const [, x, y] = slung.at; g.save(); g.translate(slung.heavy ? x : x * 0.7, y); g.rotate(slung.a); g.scale(SHORT, -SHORT); stamp(g, SWORD, slung.blade, p.flash); g.restore(); } };
const swing = (g, a, flash) => stamp(g, a.part, a.pal, flash), tool = {};

/* ==================== TAVIRLAR ==================== */
export const FLOURISH = 1.15; // kılıç çevirme gösterisinin süresi (sn)
/* Silahlı elin ve boştaki elin yeri. Gövdenin yarı eni Alaz'da 10, Sera'da 7'dir: el onun dışında ya da önünde durur ki iki kol da görünsün. */
const grip = (a, x, y) => { M.a = a; M.grip = true; M.hx = x; M.hy = y; }, free = (x, y) => { M.off = true; M.ox = x; M.oy = y; };
/* Kılıcın kabzadan ucuna boyu, bedenin biriminde */
const bladeLen = b => (b.who === 'sera' ? 71 : 66) * b.n;
/* Bu tavırlarda iki el de boştur: kılıç sırtta asılıdır, eğik durduğu için kısa görünür. [en dik açı, kabzanın yeri]; uzun kılıç yatar ki ucu yere girmesin. */
const SLUNG = { rahat: [2.05, 6, -31], ates: [2.05, 6, -31], sarili: [2.05, 6, -31], dusun: [2.05, 6, -31], harita: [2.05, 6, -31], onay: [2.05, 6, -31], dov: [2.05, 6, -31], otur: [2.3, 7, -24] }, SHORT = 0.84;
const slant = (blade, act, drop = 0) => { const [a, , y] = SLUNG[act]; return Math.max(a, Math.PI - Math.asin(clamp((GROUND - 1 - y + BODY[blade.who].hip * -1 - drop) / (bladeLen(blade) * SHORT), 0.2, 1))); };
/* Çevrilen kılıcın görünen boy payı: ucu yatık bir çemberde yürür, ne tepeye ne yere taşar. */
const wheel = (a, n) => 1 / Math.hypot(Math.cos(a) / 0.66, Math.sin(a) * n / (Math.sin(a) > 0 ? 27 : 48));
const REST = { omuz: h => [h ? -2.5 : -2.55, h ? 13 : 10.6, -16], gard: h => [h ? -0.9 : -0.88, h ? 16.6 : 13.6, -10.6] };
/* Her tavır M'yi doldurur. t: tavrın başından beri geçen süre • h: Alaz mı • c: saat • o: istekler */
const ACTS = {
  rahat(t, h) { grip(0.9, h ? 14.4 : 11.4, -4.6); free(h ? -14.6 : -11.4, -4.4); }, // iki kolu yanında, kılıcı sırtında
  dur(t, h) { grip(h ? 0.32 : 0.38, h ? 16 : 13, -5); free(h ? -14.6 : -11.4, -4.4); },
  omuz(t, h) { grip(...REST.omuz(h)); free(h ? -14.6 : -11.4, -4.4); M.wide = 1.15; }, // kılıç omuzda, yola bakar
  sirt(t, h) { grip(2.84, h ? -15 : -12, -5); free(h ? 14.4 : 11, -4.4); }, // kılıç arkasında alçakta
  gard(t, h) { grip(...REST.gard(h)); free(h ? -14.4 : -11.6, -6); M.sink = 0.5; M.wide = 1.35; M.lean = 0.05; }, // savaşa hazır
  sapla(t, h) { grip(1.5, h ? 1.4 : 1, -7); M.wide = 1.2; M.nod = 0.05; }, // kılıç yere saplı, iki el kabzada
  /* Ateşe eğilir, serbest elini sıcağa uzatır; arada başını kaldırır. */
  ates(t, h, c) { const up = ease(clamp(Math.sin(c * 0.5) * 3 - 1.6, 0, 1)); grip(0.9, h ? 14.4 : 11.4, -4.6); free(15 + Math.sin(c * 1.1) * 1.2, -14 + Math.cos(c * 1.7) * 1.1); M.lean = 0.1 - 0.06 * up; M.nod = 0.16 - 0.24 * up; M.sink = 0.3; },
  /* Sargılı kolunu göğsünde tutar; öteki kolu yanındadır. */
  sarili(t, h, c) { const up = ease(clamp(Math.sin(c * 0.5) * 3 - 1.6, 0, 1)); grip(0.6, (h ? 15 : 12) + Math.sin(c * 1.1) * 0.4, -4.4); free(h ? 5 : 4.4, -10.8); M.lean = 0.06 - 0.04 * up; M.nod = 0.14 - 0.24 * up; M.sink = 0.3; },
  /* Çekiç: yüzün önünden değil yanından kalkar, iner, örsten seker. Uzayan `t` bekleyiştir: çekiç omuzda durur. */
  dov(t, h, c, o) {
    const { lift, hit, end } = BLOW, up = ease(clamp(t / lift, 0, 1)), down = clamp((t - lift) / (hit - lift), 0, 1) ** 2, back = over(clamp((t - hit - 0.05) / (end - hit - 0.05), 0, 1)); M.snap = t < end; M.off = !o.two; M.ox = o.two ? 0 : 5.4; M.oy = -10.4;
    if (t >= end) { M.a = -0.9 + Math.sin(c * 1.6) * 0.04; M.out = 15; M.high = 3; M.lean = 0.06; M.wide = 1.3; M.nod = 0.12; return; }
    if (t < hit) { M.grip = true; M.a = mix(mix(-0.9, -1.75, up), 0.12, down); M.hx = mix(mix(8.6, 17, up), 16.4, down); M.hy = mix(mix(-16.2, -29, up), -22.9, down); M.lean = mix(mix(0.06, -0.16, up), 0.34, down); M.sink = mix(-0.2 * up, 1.3, down); M.push = mix(-2.6 * up, 3, down); M.wide = 1.3 + 0.2 * down; M.nod = mix(-0.1 * up, 0.2, down); return; }
    M.a = mix(0.12, -0.9, back); M.out = mix(18, 15, back); M.high = mix(17.5, 3, back); M.lean = mix(0.34, 0.06, back); M.sink = 1.3 * (1 - back); M.push = 3 * (1 - back); M.wide = 1.5 - 0.2 * back; M.nod = 0.14;
  },
  /* Gösteri: kılıcı önünde bir tur çevirir, öne keser, bekleyiş tavrına döner (o.son: 'omuz' ya da 'gard'). */
  savur(t, h, c, o) {
    const u = clamp(t / FLOURISH, 0, 1), far = h ? 16 : 13.4, n = o.blade ? bladeLen(o.blade) : 66, [ra, rx, ry] = REST[o.son || 'omuz'](h); M.snap = u < 0.98; free(h ? -14.6 : -11.6, -6);
    if (u < 0.18) { const k = ease(u / 0.18), a = mix(ra, 1.1, k); grip(a, mix(rx, far, k), mix(ry, -7, k)); M.sink = 0.8 * k; M.lean = -0.1 * k; M.wide = 1 + 0.3 * k; M.len = mix(1, wheel(a, n), clamp(k * 3, 0, 1)); return; }
    if (u < 0.5) { const k = ease((u - 0.18) / 0.32), a = 1.1 - TAU * k; grip(a, far + Math.cos(a) * 1.4, -9 + Math.sin(a) * 2); M.sink = 0.4; M.whirl = Math.sin(k * Math.PI); M.wide = 1.3; M.len = wheel(a, n); return; }
    if (u < 0.68) { const k = ease((u - 0.5) / 0.18), a = mix(1.1, -0.7, k); grip(a - TAU, far + 1.5 * k, mix(-7.2, -14, k)); M.lean = 0.12 * k; M.wide = 1.5; M.whirl = 0.5; M.len = wheel(a, n); return; }
    const k = ease(clamp((u - 0.68) / 0.32, 0, 1)), a = mix(-0.7, ra, k); grip(a - TAU, mix(far + 1.5, rx, k), mix(-14, ry, k)); M.lean = 0.12 * (1 - k); M.wide = mix(1.5, 1.1, k); M.len = mix(wheel(a, n), 1, clamp(k * 3 - 2, 0, 1));
  },
  /* Odaklanır: kılıç yanında dik, öteki eli önünde havada. */
  odak(t, h, c) { grip(-2.24 + Math.sin(c * 0.9) * 0.02, h ? -15 : -12, -7); free((h ? 15 : 12.4) + Math.sin(c * 1.2) * 0.8, -19 + Math.cos(c * 1.2) * 1.2); M.nod = 0.1; M.sink = 0.35; M.wide = 1.15; },
  /* Güç toplar: alçalır, kılıcı ardına kaldırır, titrer. */
  guc(t, h, c) { const k = ease(clamp(t / 0.5, 0, 1)); grip(-2.32, h ? -14.4 : -11.6, -14); free(h ? 15 : 12, -7); M.sink = 1.3 * k + Math.sin(c * 2.2) * 0.1; M.lean = 0.06 * k; M.push = Math.sin(c * 34) * 0.22 * k; M.wide = 1 + 0.7 * k; M.whirl = 0.5 * k; M.nod = 0.04; },
  bakis(t, h, c) { grip(-1.06 + Math.sin(c * 0.8) * 0.03, h ? 16.4 : 13.6, -10); free(h ? -14.6 : -11.8, -7); M.sink = 0.7; M.lean = 0.07; M.wide = 1.45; }, // karşısındakine kılıç kaldırır
  dik(t, h, c) { grip(-1.3 + Math.sin(c * 0.8) * 0.02, h ? 16 : 13.4, -7); free(h ? -14.6 : -12, -6.4); M.sink = 0.2; M.wide = 1.1; M.nod = -0.02; }, // kılıcını yanında dik tutar
  /* Düşünür: bir eli çenesinde, öteki dirseğinin altında. */
  dusun(t, h, c) { grip(0.3, h ? 9.4 : 7.4, -21.6 + Math.sin(c * 1.3) * 0.3); free(h ? 7 : 6, -10); M.nod = -0.06 + Math.sin(c * 0.6) * 0.05; M.lean = -0.03; },
  /* Haritayı gösterir: bir eli ileride gezinir, öteki belindedir. */
  harita(t, h, c) { grip(0, (h ? 24 : 21) + Math.sin(c * 0.9) * 1.6, -20 + Math.sin(c * 1.3) * 2.4); free(h ? -13.4 : -11, -8.4); M.lean = 0.05; M.nod = -0.06; M.wide = 1.1; },
  /* Kollarını kavuşturur, süzer ve başıyla onaylar; o.onay: onayın üstünden geçen süre */
  onay(t, h, c, o) { const n = clamp(((o.onay ?? c % 4.6) - 0.2) / 0.9, 0, 1), dip = Math.sin(n * Math.PI * 2) ** 2 * (n < 1 ? 1 : 0); if (o.sargi) { grip(0.6, h ? 15 : 12, -4.4); free(h ? 5 : 4.4, -10.8); } else { grip(0.9, -2, -13.4); free(h ? 5.4 : 4.4, -10.4); } M.lean = -0.03 + 0.05 * dip; M.nod = 0.02 + 0.28 * dip; },
  otur(t, h, c) { M.kneel = 1; M.sink = 2.1; grip(0.1, h ? 14 : 11.4, -9); free(h ? -13 : -10.6, -3); M.nod = 0.14 + Math.sin(c * 0.7) * 0.04; M.lean = 0.08; }, // dizinin üstünde dinlenir
  diz(t, h, c, o) { const k = o.kneel ?? 1; M.kneel = k; M.sink = 2.1 * k; M.lean = 0.2 * k; M.nod = 0.34 * k; M.a = 0.5; M.out = 10; M.high = -4 * k; if (!o.blade) { M.off = true; M.ox = mix(-9, 6, k); M.oy = mix(-5, 3, k); } }, // yenik ya da saygıyla
  uzat(t, h, c, o) { const k = o.reach ?? 1; M.a = 0.05; M.out = mix(10, 25, k); M.high = mix(0, 5, k); M.lean = 0.12 * k; M.push = 1.5 * k; }, // elini uzatır
  tut(t, h, c, o) { M.a = o.a ?? 0; M.out = o.out ?? 15; M.high = o.high ?? 0; M.lean = o.lean ?? 0; M.wide = o.wide ?? 1.2; M.sink = o.sink ?? 0.3; } // sahnenin istediği açı
};
export const TAVIRLAR = Object.freeze(Object.keys(ACTS));

/* Kişiyi oynatır ve o karedeki duruşunu döndürür (ellerin yeri: handOf). key: kişinin kalıcı nesnesi; kumaşı onda yaşar.
   o: { pal, blade, x, y: ayak çizgisinin ortası, k: boy, aim: baktığı yön, act: tavır, t: tavrın süresi, walk: yürüyüş, alpha, tilt, flash, sargi: 0–1, tool: 'cekic', saplı: kılıcı yere saplı, idle } */
export function play(g, key, o, clock) {
  const { pal, blade = null, x = 0, y = 0, k = 1, aim = 0, act = 'dur', t = clock, walk = 0, alpha = 1, tilt = 0, flash = false, sargi = 0, idle = true, dim = true } = o, heavy = pal.who === 'alaz'; if (alpha <= 0) return null;
  reset(aim); M.own = act !== 'tut' && act !== 'uzat'; if (walk) { M.a = blade ? heavy ? -2.62 : 2.78 : 0.9; M.out = blade ? heavy ? -6 : 10 : 8; M.high = blade && heavy ? 9 : 0; M.lean = 0.1; } else ACTS[act](t, heavy, clock, { ...o });
  if (M.grip && blade && act !== 'sapla' && act !== 'savur' && !SLUNG[act]) { const q = (GROUND - 0.6 - M.hy) / bladeLen(blade), sin = Math.sin(M.a); if (sin > q) M.a = Math.cos(M.a) > 0 ? Math.asin(q) : Math.PI - Math.asin(q); } // uzun kılıcın ucu yere girmez
  const side = Math.cos(aim) < -0.06 ? -1 : 1; key.vx = walk ? side * 110 : 0; key.vy = 0; key.walked = walk / 0.072; const cy = y - (GROUND + 0.6) * k, p = pose(key, x, cy, k, clock, act === 'sapla' ? 6.6 : blade && heavy ? 7.6 : 0, idle), strap = blade && !walk && SLUNG[act];
  p.flash = flash; p.armed = !!blade; p.front = M.off && M.ox > 2; p.kol = true; p.tool = !!o.tool; if (act === 'dov' || (act === 'sapla' || strap || !blade && M.grip) && !p.rear) p.up = false; if (strap) { slung.blade = blade; slung.a = slant(blade, act, p.bob); slung.at = strap; slung.heavy = heavy; p.sling = slung.draw; } p.wrap = WRAP; p.wrapped = sargi; const a = g.globalAlpha; g.save(); g.globalAlpha = a * alpha; if (dim) shadow(g, x, cy, k, 1); g.translate(x, cy); if (tilt) { g.translate(0, GROUND * k); g.rotate(tilt); g.translate(0, -GROUND * k); } g.scale(k, k);
  if (o.aura !== false) { woken(g, pal.uyanis, pal.rune, clock, false); air(g, p, pal, clock, false); }
  if (o.tool) { tool.part = TOOL[o.tool]; tool.pal = pal; figure(g, rigOf(pal), pal, p, swing, tool); } else if (strap) person(g, p, pal, null); else if (blade && act === 'sapla') figure(g, rigOf(pal), pal, p, planted, blade); else person(g, p, pal, blade);
  if (act === 'savur' && t < FLOURISH && blade) arcs(g, p, pal, t, clock); if (o.aura !== false) { air(g, p, pal, clock, true); woken(g, pal.uyanis, pal.rune, clock, true); } g.restore(); return p;
}
/* Çevrilen kılıcın ardında kalan ışık */
const inks = new Map(), inkOf = pal => { let v = inks.get(pal); if (!v) inks.set(pal, v = ['#ffffff', pal.uyanis ? pal.rune : pal.glow, pal.glow]); return v; };
function arcs(g, p, pal, t, clock) {
  const u = t / FLOURISH, style = pal.who === 'alaz' ? 'kor' : 'ay'; if (u < 0.16 || u > 0.8) return; g.save(); g.scale(p.side, 1); g.translate(p.hx * 0.4, p.hy);
  if (u < 0.6) crescent(g, 0, 0, p.ang + 1.9, p.ang, 64, inkOf(pal), u < 0.5 ? 0.9 : (0.6 - u) * 9, style, clock, false, 0.7); if (u > 0.5) crescent(g, 0, 0, 0.9, Math.max(-1.5, 0.9 - (u - 0.5) * 16), 66, inkOf(pal), Math.max(0, 1 - Math.max(0, u - 0.64) / 0.16), style, clock, true, 0.8); g.restore();
}
/* Kişinin o karede kapladığı alan: baş, iki el, pelerin ve kılıcın iki ucu. [sol, üst, sağ, alt], sahnenin biriminde; kadraj buna göre seçilir (sanctuary.js → PLACES). */
export function extentOf(p, o) {
  const { x = 0, y = 0, k = 1, blade = null, act = 'dur' } = o, foot = GROUND + 0.6, box = p.side > 0 ? [-25, -44.6 - foot, 17, 1.5] : [-17, -44.6 - foot, 25, 1.5], add = (px, py) => { box[0] = Math.min(box[0], px); box[1] = Math.min(box[1], py - foot); box[2] = Math.max(box[2], px); box[3] = Math.max(box[3], py - foot); };
  add(p.side * p.hx, p.hy); add(p.side * p.ox, p.oy); if (blade) { const strap = !o.walk && SLUNG[act], n = bladeLen(blade) * (strap ? SHORT : p.len), [a, hx, hy] = strap ? [slant(blade, act, p.bob), strap[1] * (blade.who === 'sera' ? 0.7 : 1), strap[2] + p.bob + BODY[blade.who].hip] : [p.ang, p.hx, p.hy], put = (d, e = 0) => { const px = hx + Math.cos(a) * d - Math.sin(a) * e, py = hy + Math.sin(a) * d + Math.cos(a) * e; add(p.side * px, act === 'sapla' ? Math.min(py, GROUND) : py); }; put(n, -5); put(n, 1); put(-19); put(6, 12); put(6, -12); }
  return [x + box[0] * k, y + box[1] * k, x + box[2] * k, y + box[3] * k];
}
/* Elin sahnedeki yeri. off: serbest el */
export const handOf = (p, o, off = false) => { const { x = 0, y = 0, k = 1 } = o; return [x + p.side * (off ? p.ox : p.hx) * k, y - (GROUND + 0.6) * k + (off ? p.oy : p.hy) * k]; };
