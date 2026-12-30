/* ============================================================================
 * ground.js — Zemin: odadaki tuzakların yeri. Tür listesinden ve tohumdan türer: aynı bölüm herkese aynı zemindir, ezberlenebilir.
 * İlk tuzak hep duvar dibindedir (kenardan sonsuz koşuyu keser); aralarında her zaman geçilecek yol kalır.
 * ==========================================================================*/
import { ARENA, TRAPS } from './tuning.js';
import { createRandom, lineDistance } from './geometry.js';

export const LAY = Object.freeze({ gap: 64, home: 150, wall: 14, corner: 70 }); // iki tuzak arası • başlangıç noktasının boş çevresi • duvarla arası • köşe payı
const HOME = Object.freeze({ x: ARENA.w / 2, y: ARENA.h * 0.62 });

/* Tuzağın yaktığı alan: çizim, uyarı ve vuruş aynı nesneyi okur. */
export const areaOf = (kind, s) => { const c = TRAPS[kind]; return c.len ? { kind: 'lane', x: s.x, y: s.y, x2: s.x + Math.cos(s.a) * c.len, y2: s.y + Math.sin(s.a) * c.len, a: s.a, half: c.half } : { kind: 'disc', x: s.x, y: s.y, r: c.blast || c.r }; };
/* Bir noktanın alana uzaklığı; içindeyse eksi. */
export const reachOf = (s, x, y) => (s.kind === 'lane' ? lineDistance(s.x, s.y, s.x2, s.y2, x, y) - s.half : Math.hypot(x - s.x, y - s.y) - s.r);
const pointsOf = s => (s.kind === 'lane' ? [0, 0.25, 0.5, 0.75, 1].map(k => [s.x + (s.x2 - s.x) * k, s.y + (s.y2 - s.y) * k]) : [[s.x, s.y]]);
export const gapOf = (a, b) => Math.min(...pointsOf(a).map(([x, y]) => reachOf(b, x, y))) - (a.half || a.r);

/* Duvarın dibinde bir yer. deep: duvardan uzaklık • a: arenanın içine bakan yön */
function byWall(R, deep, pad) {
  const side = R() * 4 | 0, flat = side % 2 === 0, len = flat ? ARENA.w : ARENA.h, k = pad + R() * (len - pad * 2);
  return flat ? { x: k, y: side ? ARENA.h - deep : deep, a: side ? -Math.PI / 2 : Math.PI / 2 } : { x: side === 1 ? ARENA.w - deep : deep, y: k, a: side === 1 ? Math.PI : 0 };
}
/* kinds: tuzak türleri, sırayla yerleşir. Dönen: [{ kind, x, y, area }] */
export function layTraps(kinds, seed) {
  const R = createRandom(seed), out = [];
  kinds.forEach((kind, i) => {
    const c = TRAPS[kind], size = c.blast || c.r;
    for (let n = 0; n < 200; n++) {
      const s = c.len ? byWall(R, 0, LAY.corner + c.half) : i === 0 || R() < 0.3 ? byWall(R, size + LAY.wall, size + LAY.corner) : { x: size + LAY.wall + R() * (ARENA.w - (size + LAY.wall) * 2), y: size + LAY.wall + R() * (ARENA.h - (size + LAY.wall) * 2) };
      const area = areaOf(kind, s);
      if (reachOf(area, HOME.x, HOME.y) < LAY.home || out.some(t => gapOf(t.area, area) < LAY.gap)) continue;
      out.push({ kind, x: s.x, y: s.y, area }); return;
    }
  });
  return out;
}
/* Yere mühür koyar; patlatan seals.js'tir. c: { r, warn, live, dmg, role } • foe: yoldaşlarını da vurur */
export function laySeal(w, x, y, { r, warn, live, dmg, role, foe = false }) { w.seals.push({ x, y, r, warn, live, dmg, role, foe, t: 0, state: 'warn', shape: { kind: 'disc', x, y, r } }); }
