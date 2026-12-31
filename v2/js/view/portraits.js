/* ============================================================================
 * portraits.js — Seçim kartındaki canlı önizleme: Alaz ile Sera tam boy, kendi duruşu, zırhı, pelerini ve kılıcıyla; ardında simgesi hafifçe parlar.
 * Beden, saç, giysi ve kılıç savaştakinin aynısıdır (actor.js); burada yalnızca kadraj ve ışık vardır.
 * ==========================================================================*/
import { clamp } from '../core/geometry.js';
import { extentOf, play } from './actor.js';
import { bladeOf, lookOf } from './heroes.js';
import { sharpen, zoom } from './kit.js';
import { glow } from './sanctuary.js';
import { rise } from './wisps.js';

/* Kendi duruşları: Alaz ağır kılıcını omzunda taşır, Sera uzun kılıcını yanında dik tutar. isik: simgenin ve ortamın rengi • x: kadrajın ortasındaki kayma */
const STANCE = { alaz: { act: 'omuz', isik: '255,140,66', x: 9 }, sera: { act: 'dik', isik: '159,214,255', x: -2 } };
/* Kadrajın sığdırdığı alan, bedenin biriminde: [sol, üst, sağ, alt]; ayaklar y = 0. Kılıcın ucu ve pelerin de içindedir. */
export const FRAME = Object.freeze([-41, -96, 41, 7]);

export function createPortrait(who) {
  const key = {}, pal = lookOf(who, 'kizil'), blade = bladeOf(who, { tier: 1 }, 'celik'), { act, isik, x } = STANCE[who] || STANCE.alaz; let flare = 0, last = 0;
  return {
    /* art: simgesinin görüntüsü, inene kadar null • W, H: tuval pikseli • picked: kart seçili mi • Dönen: kişinin kapladığı alan, bedenin biriminde */
    draw(canvas, art, W, H, t, calm, picked) {
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
      const g = canvas.getContext('2d'), [l, top, r, low] = FRAME, z = Math.min(W / (r - l), H / (low - top)), dt = clamp(t - last, 0, 0.1), beat = calm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.3); last = t; flare += ((picked ? 1 : 0) - flare) * (calm ? 1 : Math.min(1, dt * 5));
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.setTransform(z, 0, 0, z, W / 2, H - low * z); g.lineJoin = 'round';
      glow(g, isik, 0, -46, 58, 0.3 + 0.1 * beat + 0.3 * flare); if (art) { g.globalAlpha = 0.3 + 0.08 * beat + 0.24 * flare; g.drawImage(art, -36, -88, 72, 72); g.globalAlpha = 1; } glow(g, isik, 0, 0, 40, 0.5 + 0.3 * flare, 8);
      sharpen(z / 1.3); zoom(false); const role = { pal, blade, act, x, y: 0, k: 1, idle: !calm, aura: false }, p = play(g, key, role, t); rise(g, 0, 2, picked ? 12 : 7, 60, 78, calm ? 0.4 : t, pal.glow, 0.8, 0, 0.16); return extentOf(p, role);
    }
  };
}
