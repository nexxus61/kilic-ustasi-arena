/* ============================================================================
 * motion.js — Hareketin dili. Her beden o karedeki hareketini M'ye yazar (gerilme, atılma, savrulma, toparlanma); pose() onu yumuşatıp
 * iskeletin duruşuna çevirir. Evreleri kuralların süresi belirler, burada yalnızca aralarındaki geçiş işlenir.
 * ==========================================================================*/
import { clamp } from '../core/geometry.js';
import { ease, mix } from './kit.js';
import { soulOf, still } from './rig.js';

/* a: silahın bakılan yöne göre açısı • out: elin uzaklığı • high: elin yüksekliği • own: silah bakış yönünü değil bedeni izler (bekleme, koşu) • snap: geçiş yumuşatılmaz
   off: serbest el ox, oy'dadır, taşıdığının açısı oang • pull: yayın, zincirin ve ışığın gücü (0–1) • kneel: diz çöküş (0–1)
   grip: el hx, hy'dedir (açıdan ve uzaklıktan hesaplanmaz); savaşın dışındaki tavırlar kolu böyle gövdenin yanına koyar • len: silahın görünen boyu */
export const M = { a: 0, out: 13, high: 0, own: false, snap: false, lean: 0, sink: 0, push: 0, wide: 1, nod: 0, whirl: 0, aim: 0, off: false, ox: 0, oy: 0, oang: 0, pull: 0, kneel: 0, grip: false, hx: 0, hy: 0, len: 1 };
export const reset = aim => { M.a = 0; M.out = 13; M.high = 0; M.own = M.snap = M.off = false; M.lean = M.sink = M.push = M.nod = M.whirl = M.ox = M.oy = M.oang = M.pull = M.kneel = M.hx = M.hy = 0; M.wide = M.len = 1; M.grip = false; M.aim = aim; return M; };
export const over = k => 1 + 2.7 * (clamp(k, 0, 1) - 1) ** 3 + 1.7 * (clamp(k, 0, 1) - 1) ** 2; // sonunu aşıp geri oturan eğri: savrulmanın ağırlığı
export const strain = e => (e.state === 'windup' ? ease(e.t / Math.max(0.01, e.time)) : 0); // saldırıya gerilme
export const phase = e => clamp(e.t / Math.max(0.01, e.time), 0, 1);
export const breath = t => Math.sin(t * 2.4);
const near = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)); // b'nin a'ya en yakın turu
const stance = still(); // tek duruş nesnesi her çizimde yeniden doldurulur

/* Hareketi iskeletin duruşuna çevirir. key: bedenin nesnesi • k: ölçek • clock: çizim saati • grip: öteki elin kabzadaki uzaklığı (0: serbest) • idle: bekleyen beden nefes alır • stride: adım sıklığı • base: elin durduğu yükseklik */
export function pose(key, x, y, k, clock, grip, idle, stride = 0.072, base = -6.6) {
  const p = stance, s = soulOf(key), dt = s.t < 0 ? 1 : clamp(clock - s.t, 0, 0.05), { aim } = M, speed = Math.hypot(key.vx || 0, key.vy || 0), side = Math.cos(aim) < -0.06 ? -1 : 1, soft = q => 1 - Math.exp(-dt * q); // kumaş s.t'yi birazdan bu ana getirir
  p.side = side; p.rear = Math.sin(aim) < -0.52; p.x = x / k; p.y = y / k; p.soul = s; p.clock = clock; p.walk = (key.walked || 0) * stride; p.move = speed > 25 && !M.push ? Math.min(1, speed / 90) : 0; p.gust = 0;
  const ang = M.own ? p.rear && M.a > 0 && M.a < 1 ? 0.3 : M.a : side > 0 ? aim + M.a : Math.PI - aim - M.a, run = (key.vx || 0) * side >= 0 ? 1 : -0.6;
  const fresh = s.t < 0 || clock < s.t; if (fresh || M.snap) { s.ang = ang; s.out = M.out; s.high = M.high; s.lean = fresh ? M.lean * (M.own ? run : 1) : mix(s.lean, M.lean, soft(34)); s.sink = M.sink; s.push = M.push; } else { s.ang = near(ang, s.ang); s.ang += (ang - s.ang) * soft(M.own ? 15 : 34); const q = soft(M.own ? 13 : 30); s.out += (M.out - s.out) * q; s.high += (M.high - s.high) * q; s.lean += (M.lean * (M.own ? run : 1) - s.lean) * q; s.sink += (M.sink - s.sink) * q; s.push += (M.push - s.push) * q; }
  const cos = Math.cos(s.ang), sin = Math.sin(s.ang), hop = p.move ? Math.abs(Math.sin(p.walk)) * 1.9 * p.move : 0, air = idle && !p.move ? breath(clock) : 0;
  p.ang = s.ang; p.lean = s.lean + air * 0.012; p.sink = s.sink + (air + 1) * 0.1; p.push = s.push; p.bob = -hop; p.nod = M.nod - air * 0.015 + (p.move ? Math.sin(p.walk * 2) * 0.04 : 0); p.wide = M.wide; p.whirl = M.whirl; p.kneel = M.kneel; p.wrapped = 0; p.front = false; p.armed = true;
  p.hx = s.push * 0.75 + cos * s.out * 0.92; p.hy = base - s.high + sin * s.out * 0.56 + s.sink * 2.6 - hop * 0.8 - air * 0.5; p.two = grip && !M.off && Math.abs(cos) * s.out < 24 && !(M.own && p.move && grip < 9) ? grip : 0; p.up = p.rear ? sin < 0.75 || M.own : sin < -0.35 || M.own && cos < -0.3;
  p.kol = false; p.sling = null; p.len = M.len; if (M.grip) { const q = fresh || M.snap || !s.grip ? 1 : soft(13); s.gx += (M.hx - s.gx) * q; s.gy += (M.hy - s.gy) * q; p.hx = s.push * 0.75 + s.gx; p.hy = s.gy + s.sink * 2.6 - hop * 0.8 - air * 0.5; } s.grip = M.grip;
  /* Boştaki el koşarken ayağın tersine sallanır, savururken bedeni dengeler. */
  p.pull = M.pull; p.oang = M.oang; if (M.off) { p.ox = M.ox + s.push * 0.6; p.oy = M.oy - hop * 0.7; return p; }
  if (p.move) { p.ox = s.push - 8 - Math.sin(p.walk) * 5; p.oy = -5 - Math.abs(Math.sin(p.walk)) * 2.6 - hop; } else { p.ox = M.own ? -10.4 : s.push - 6 - Math.abs(cos) * 9; p.oy = M.own ? -5.6 - air * 0.4 : -9 - s.lean * 10; } return p;
}
