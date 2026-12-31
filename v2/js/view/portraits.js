/* ============================================================================
 * portraits.js — Alaz ile Sera'nın seçim kartındaki duruşu: kılıcı yere saplı, iki eli kabzada. Savaştaki bedenin aynısıdır, bir kez boyanır.
 * ==========================================================================*/
import { play } from './actor.js';
import { bladeOf, lookOf } from './heroes.js';
import { sharpen, zoom } from './kit.js';
import { rise } from './wisps.js';

/* Resmin kapladığı alan, bedenin biriminde: [x, y, en, boy]; ayaklar y = 0 */
export const FIGURE = Object.freeze([-31, -71, 62, 78]);
/* px: bir birimin kaç piksel olduğu */
export function bakePortrait(who, px = 6) {
  const img = document.createElement('canvas'), [x, y, w, h] = FIGURE; img.width = Math.ceil(w * px); img.height = Math.ceil(h * px); const g = img.getContext('2d'), pal = lookOf(who, 'kizil'); g.lineJoin = 'round'; g.setTransform(px, 0, 0, px, -x * px, -y * px); sharpen(px / 1.3); zoom(false);
  play(g, {}, { pal, blade: bladeOf(who, { tier: 1, long: false }, 'celik'), act: 'sapla', idle: false }, 0.6); rise(g, 0, 2, 12, 56, 62, 0.4, pal.glow, 1); return img;
}
