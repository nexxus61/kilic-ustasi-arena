/* ============================================================================
 * actor.js — Savaşın dışında oynayan kişi: hikâye sahneleri, Sığınak, vitrin ve portreler. Beden, giysi ve kılıç savaştakinin aynısıdır;
 * burada yalnızca o anki tavrı yazılır (bekler, ateşe bakar, demir döver, kılıç çevirir, diz çöker).
 * ==========================================================================*/
import { TAU, clamp } from '../core/geometry.js';
import { EDGE, ease, fine, form, ink, mix, seam, shadow, stamp } from './kit.js';
import { person, rigOf } from './heroes.js';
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
const swing = (g, a, flash) => stamp(g, a.part, a.pal, flash), tool = {};

/* ==================== TAVIRLAR ==================== */
export const FLOURISH = 1.15; // kılıç çevirme gösterisinin süresi (sn)
/* Her tavır M'yi doldurur. t: tavrın başından beri geçen süre • h: Alaz mı • c: saat • o: istekler */
const ACTS = {
  dur(t, h) { M.a = h ? 0.3 : 0.36; M.out = h ? 12 : 13; },
  omuz(t, h) { M.a = h ? -2.5 : -2.2; M.out = h ? -3 : 3; M.high = h ? 9 : 7; M.wide = 1.15; }, // kılıç omuzda, yola bakar
  sirt(t, h) { M.a = 2.86; M.out = h ? 9 : 10; M.high = 1; }, // kılıç arkasında alçakta
  gard(t, h) { M.a = h ? -0.92 : -0.7; M.out = 14; M.high = 4; M.sink = 0.5; M.wide = 1.35; M.lean = 0.05; }, // savaşa hazır
  sapla(t, h) { M.a = 1.42; M.out = 9; M.high = h ? 15 : 14; M.wide = 1.2; M.nod = 0.05; }, // kılıç yere saplı, iki el kabzada
  /* Ateşe eğilir, serbest elini sıcağa uzatır; arada başını kaldırır. */
  ates(t, h, c) { const up = ease(clamp(Math.sin(c * 0.5) * 3 - 1.6, 0, 1)); M.a = 1.9; M.out = 5; M.off = true; M.ox = 14 + Math.sin(c * 1.1) * 1.2; M.oy = -9 + Math.cos(c * 1.7) * 1.1; M.lean = 0.1 - 0.06 * up; M.nod = 0.16 - 0.24 * up; M.sink = 0.3; },
  /* Sargılı kolunu göğsünde tutar. */
  sarili(t, h, c) { const up = ease(clamp(Math.sin(c * 0.5) * 3 - 1.6, 0, 1)); M.a = 0.6; M.out = 11 + Math.sin(c * 1.1); M.high = 1.6; M.off = true; M.ox = 5.4; M.oy = -10.4; M.lean = 0.08 - 0.05 * up; M.nod = 0.14 - 0.24 * up; M.sink = 0.3; },
  /* Çekiç: kalkar, iner, örsten seker. Uzayan `t` bekleyiştir: çekiç omuzda durur. */
  dov(t, h, c, o) {
    const { lift, hit, end } = BLOW, up = ease(clamp(t / lift, 0, 1)), down = clamp((t - lift) / (hit - lift), 0, 1) ** 2, back = over(clamp((t - hit - 0.05) / (end - hit - 0.05), 0, 1)); M.snap = t < end; M.off = !o.two; M.ox = o.two ? 0 : 5.4; M.oy = -10.4;
    if (t >= end) { M.a = -0.9 + Math.sin(c * 1.6) * 0.04; M.out = 15; M.high = 3; M.lean = 0.06; M.wide = 1.3; M.nod = 0.12; return; }
    if (t < hit) { M.a = mix(mix(-0.9, -2.3, up), 0.12, down); M.out = mix(mix(15, 2, up), 18, down); M.high = mix(mix(3, 26, up), 17.5, down); M.lean = mix(mix(0.06, -0.16, up), 0.34, down); M.sink = mix(-0.2 * up, 1.3, down); M.push = mix(-2.6 * up, 3, down); M.wide = 1.3 + 0.2 * down; M.nod = mix(-0.1 * up, 0.2, down); return; }
    M.a = mix(0.12, -0.9, back); M.out = mix(18, 15, back); M.high = mix(17.5, 3, back); M.lean = mix(0.34, 0.06, back); M.sink = 1.3 * (1 - back); M.push = 3 * (1 - back); M.wide = 1.5 - 0.2 * back; M.nod = 0.14;
  },
  /* Gösteri: kılıcı çevresinde bir tur çevirir, öne keser, omzuna alır. */
  savur(t, h) {
    const u = clamp(t / FLOURISH, 0, 1), rest = h ? -2.5 : 0.36; M.snap = u < 0.98; if (u < 0.16) { const k = ease(u / 0.16); M.a = mix(0.3, 1.4, k); M.out = 11; M.sink = 0.8 * k; M.lean = -0.12 * k; M.wide = 1 + 0.3 * k; return; }
    if (u < 0.5) { const k = ease((u - 0.16) / 0.34); M.a = 1.4 - TAU * k; M.out = 15; M.high = 7 * Math.sin(k * Math.PI); M.sink = 0.4; M.whirl = Math.sin(k * Math.PI); M.wide = 1.3; return; }
    if (u < 0.68) { const k = ease((u - 0.5) / 0.18); M.a = mix(1.4 - TAU, -1.9 - TAU + 0.6, k) + Math.sin(k * Math.PI) * 0.2; M.out = mix(15, 18, k); M.high = 13 * k; M.lean = 0.14 * k; M.wide = 1.5; M.whirl = 0.5; return; }
    const k = over((u - 0.68) / 0.32); M.a = mix(-1.3 - TAU, rest - TAU, k); M.out = mix(18, h ? -3 : 13, k); M.high = mix(13, h ? 9 : 0, k); M.lean = 0.14 * (1 - k); M.wide = mix(1.5, 1.1, k);
  },
  /* Odaklanır: kılıç önünde dik durur, serbest eli üstünde gezinir. */
  odak(t, h, c) { M.a = -1.5 + Math.sin(c * 0.9) * 0.03; M.out = 12; M.high = 1.6; M.off = true; M.ox = 9 + Math.sin(c * 1.2) * 1.6; M.oy = -17 + Math.cos(c * 1.2) * 1.6; M.nod = 0.17; M.sink = 0.35; M.wide = 1.15; },
  /* Güç toplar: alçalır, kılıcı arkasına gerer, titrer. */
  guc(t, h, c) { const k = ease(clamp(t / 0.5, 0, 1)); M.a = mix(0.4, 2.45, k); M.out = 12; M.high = 5 * k; M.sink = 1.5 * k + Math.sin(c * 2.2) * 0.1; M.lean = 0.12 * k; M.push = Math.sin(c * 34) * 0.22 * k; M.wide = 1 + 0.8 * k; M.whirl = 0.5 * k; M.nod = 0.06; },
  bakis(t, h, c) { M.a = 0.12 + Math.sin(c * 0.8) * 0.04; M.out = 16; M.high = 1; M.sink = 0.7; M.lean = 0.1; M.wide = 1.45; }, // karşısındakine kılıç doğrultur
  /* Düşünür: eli çenesinde, başı hafifçe yukarıda. */
  dusun(t, h, c) { M.a = 2.7; M.out = 9; M.high = 1; M.off = true; M.ox = 6.4; M.oy = -22 + Math.sin(c * 1.3) * 0.4; M.nod = -0.1 + Math.sin(c * 0.6) * 0.06; M.lean = -0.04; },
  /* Haritayı gösterir: serbest eli ileride gezinir. */
  harita(t, h, c) { M.a = 2.7; M.out = 9; M.off = true; M.ox = 18 + Math.sin(c * 0.9) * 2; M.oy = -19 + Math.sin(c * 1.3) * 3; M.lean = 0.07; M.nod = -0.08; M.wide = 1.1; },
  /* Süzer ve başıyla onaylar; o.onay: onayın üstünden geçen süre */
  onay(t, h, c, o) { const n = clamp(((o.onay ?? c % 4.6) - 0.2) / 0.9, 0, 1), dip = Math.sin(n * Math.PI * 2) ** 2 * (n < 1 ? 1 : 0); M.a = 0.9; M.out = 8; M.high = 3.4; M.off = true; M.ox = 5.4; M.oy = -10.6; M.lean = -0.03 + 0.05 * dip; M.nod = 0.02 + 0.28 * dip; },
  otur(t, h, c) { M.kneel = 1; M.sink = 2.1; M.a = 0.1; M.out = 11; M.high = -3; M.off = true; M.ox = 10; M.oy = -1; M.nod = 0.2 + Math.sin(c * 0.7) * 0.04; M.lean = 0.12; }, // dizinin üstünde dinlenir
  diz(t, h, c, o) { const k = o.kneel ?? 1; M.kneel = k; M.sink = 2.1 * k; M.lean = 0.2 * k; M.nod = 0.34 * k; M.a = 0.5; M.out = 10; M.high = -4 * k; if (!o.blade) { M.off = true; M.ox = mix(-9, 6, k); M.oy = mix(-5, 3, k); } }, // yenik ya da saygıyla
  uzat(t, h, c, o) { const k = o.reach ?? 1; M.a = 0.05; M.out = mix(10, 25, k); M.high = mix(0, 5, k); M.lean = 0.12 * k; M.push = 1.5 * k; }, // elini uzatır
  tut(t, h, c, o) { M.a = o.a ?? 0; M.out = o.out ?? 15; M.high = o.high ?? 0; M.lean = o.lean ?? 0; M.wide = o.wide ?? 1.2; M.sink = o.sink ?? 0.3; } // sahnenin istediği açı
};
export const TAVIRLAR = Object.freeze(Object.keys(ACTS));

/* Kişiyi oynatır ve o karedeki duruşunu döndürür (ellerin yeri: handOf). key: kişinin kalıcı nesnesi; kumaşı onda yaşar.
   o: { pal, blade, x, y: ayak çizgisinin ortası, k: boy, aim: baktığı yön, act: tavır, t: tavrın süresi, walk: yürüyüş, alpha, tilt, flash, sargi: 0–1, tool: 'cekic', saplı: kılıcı yere saplı, idle } */
export function play(g, key, o, clock) {
  const { pal, blade = null, x = 0, y = 0, k = 1, aim = 0, act = 'dur', t = clock, walk = 0, alpha = 1, tilt = 0, flash = false, sargi = 0, idle = true, dim = true } = o, heavy = pal.who === 'alaz'; if (alpha <= 0) return null;
  reset(aim); M.own = act !== 'tut' && act !== 'bakis' && act !== 'uzat'; if (walk) { M.a = blade ? heavy ? -2.62 : 2.78 : 0.9; M.out = blade ? heavy ? -6 : 10 : 8; M.high = blade && heavy ? 9 : 0; M.lean = 0.1; } else ACTS[act](t, heavy, clock, { ...o });
  const side = Math.cos(aim) < -0.06 ? -1 : 1; key.vx = walk ? side * 110 : 0; key.vy = 0; key.walked = walk / 0.072; const cy = y - (GROUND + 0.6) * k, p = pose(key, x, cy, k, clock, blade && heavy && act !== 'odak' ? 7.6 : act === 'sapla' || act === 'guc' ? 6 : 0, idle);
  p.flash = flash; p.armed = !!blade; p.front = M.off && M.ox > 2; if (act === 'dov' || act === 'sapla' && !p.rear) p.up = false; p.wrap = WRAP; p.wrapped = sargi; const a = g.globalAlpha; g.save(); g.globalAlpha = a * alpha; if (dim) shadow(g, x, cy, k, 1); g.translate(x, cy); if (tilt) { g.translate(0, GROUND * k); g.rotate(tilt); g.translate(0, -GROUND * k); } g.scale(k, k);
  if (o.aura !== false) { woken(g, pal.uyanis, pal.rune, clock, false); air(g, p, pal, clock, false); }
  if (o.tool) { tool.part = TOOL[o.tool]; tool.pal = pal; figure(g, rigOf(pal), pal, p, swing, tool); } else if (blade && act === 'sapla') figure(g, rigOf(pal), pal, p, planted, blade); else person(g, p, pal, blade);
  if (act === 'savur' && t < FLOURISH && blade) arcs(g, p, pal, t, clock); if (o.aura !== false) { air(g, p, pal, clock, true); woken(g, pal.uyanis, pal.rune, clock, true); } g.restore(); return p;
}
/* Çevrilen kılıcın ardında kalan ışık */
const inks = new Map(), inkOf = pal => { let v = inks.get(pal); if (!v) inks.set(pal, v = ['#ffffff', pal.uyanis ? pal.rune : pal.glow, pal.glow]); return v; };
function arcs(g, p, pal, t, clock) {
  const u = t / FLOURISH, style = pal.who === 'alaz' ? 'kor' : 'ay'; if (u < 0.16 || u > 0.8) return; g.save(); g.scale(p.side, 1); g.translate(p.hx * 0.4, p.hy);
  if (u < 0.6) crescent(g, 0, 0, p.ang + 1.9, p.ang, 64, inkOf(pal), u < 0.5 ? 0.9 : (0.6 - u) * 9, style, clock, false, 0.7); if (u > 0.5) crescent(g, 0, 0, 0.9, Math.max(-1.5, 0.9 - (u - 0.5) * 16), 66, inkOf(pal), Math.max(0, 1 - Math.max(0, u - 0.64) / 0.16), style, clock, true, 0.8); g.restore();
}
/* Elin sahnedeki yeri. off: serbest el */
export const handOf = (p, o, off = false) => { const { x = 0, y = 0, k = 1 } = o; return [x + p.side * (off ? p.ox : p.hx) * k, y - (GROUND + 0.6) * k + (off ? p.oy : p.hy) * k]; };
