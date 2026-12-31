/* ============================================================================
 * blades.js — Kahramanların kılıçları: dövme çelik, Yasak Ocak'ın obsidyeni, altınla onarılan ve mühürle dönen kılıç; Ayna'nın sırçası.
 * Demirci'de değişen her şey burada görünür: çeliğin rengi, boyu ve eni. Yerel birim: kabza (0, 0), uç sağda.
 * ==========================================================================*/
import { EDGE, dark, disc, fine, form, ink, pale, seam, stamp, vein } from './kit.js';

const STEEL = [['#cfd6e2', '#8d99ac'], ['#c2dcf2', '#5f95c4'], ['#f2d894', '#b9852c'], ['#f0ae8c', '#b8512f'], ['#d6b8f0', '#7f4cc0'], ['#aee6d4', '#2a8672'], ['#f0bccd', '#a83f66'], ['#fff0c4', '#b07c1c']]; // [ağız, sırt]
/* Kişinin kılıcındaki maden ve ışık: Alaz'da kor, Sera'da ay. */
const OWN = {
  alaz: { guard: '#c98f3c', plate: '#4a4450', grip: '#5a3022', gem: '#ff7a2c', glow: '#ff8a34', core: '#ffe2a8', stone: '#2a2230' },
  sera: { guard: '#cfdbe8', plate: '#7d8fae', grip: '#2b3a62', gem: '#5cc8e5', glow: '#7fd8ff', core: '#f2fcff', stone: '#232c44' }
};
/* kind: 'celik' 1–500 • 'obsidyen' 501+ • 'altin' affedişten sonra, çatlakları altınla dikili • 'muhur' mühürle dönen eski kılıç • 'calinti' 750'de karşındaki • 'ayna' • 'karanlik' taçlının elindeki • 'muhurlu' Mağaza'nın obsidyeni, içinde mor mühür */
export const BLADES = ['celik', 'obsidyen', 'altin', 'muhur', 'calinti', 'ayna', 'karanlik', 'muhurlu'];
const blades = new Map();
/* look: takımın görünüşü (forge.js → kitOf) • hot: Kızgın Uç dolu, ağız akkor. Aynı istek aynı nesneyi döndürür. */
export function bladeOf(who, look, kind = 'celik', hot = false) {
  const tier = Math.min(STEEL.length - 1, look.tier || 0), key = `${who}${tier}${look.long ? 'u' : ''}${look.wide ? 'e' : ''}${kind}${hot ? 'h' : ''}`; let b = blades.get(key);
  if (!b) {
    const own = OWN[who] || OWN.alaz, [face, back] = STEEL[tier], over = kind === 'muhurlu' ? { guard: '#6d5a96', plate: '#2e2740', grip: '#1d1728', gem: '#c9a4ff', glow: '#8f5cff', core: '#e9dcff', stone: '#15101e' } : kind === 'ayna' ? { guard: '#b9a4f0', plate: '#6a56a8', grip: '#2f2456', gem: '#ffffff', glow: '#b48cff', core: '#ffffff', stone: '#4a3a86' } : kind === 'altin' ? { glow: '#ffc64a', core: '#fff6cf', guard: '#e2b450' } : kind === 'karanlik' ? { guard: '#8a6a2c', plate: '#1d1826', glow: '#ff5a6e', core: '#ffd9c0', stone: '#17121f' } : {};
    blades.set(key, b = Object.freeze({ who: OWN[who] ? who : 'alaz', kind, hot, face, back, n: look.long ? 1.17 : 1, m: look.wide ? 1.36 : 1, rim: '#ffffff', ...own, ...over }));
  }
  return b;
}
const STONE = new Set(['obsidyen', 'altin', 'ayna', 'karanlik', 'muhurlu']);
/* Alaz: geniş, iki ağızlı, ağır uzun kılıç. Ortasındaki olukta kor damarı yürür. */
function broad(c, b, X, Y) {
  if (STONE.has(b.kind)) {
    const top = `M14,${Y(-10)} L${X(36)},${Y(-13)} L${X(48)},${Y(-10)} L${X(76)},${Y(-15)} L${X(94)},${Y(-11)} L${X(118)},${Y(-9)} L${X(132)},0 L14,1 Z`, low = `M14,1 L${X(132)},0 L${X(116)},${Y(7)} L${X(106)},${Y(13)} L${X(82)},${Y(9)} L${X(60)},${Y(14)} L${X(38)},${Y(10)} L14,${Y(11)} Z`;
    form(c, top, pale(b.stone, 0.16), 'tas'); form(c, low, dark(b.stone, 0.2), 'tas'); ink(c, `M${X(36)},${Y(-13)} L${X(44)},0 L${X(60)},${Y(14)} M${X(76)},${Y(-15)} L${X(72)},0 L${X(82)},${Y(9)} M${X(94)},${Y(-11)} L${X(100)},0 L${X(106)},${Y(13)}`, null, 'rgba(255,255,255,0.16)', 1.2);
    vein(c, `M18,0 L${X(34)},-3 L${X(46)},3 L${X(64)},-4 L${X(80)},3 L${X(98)},-2 L${X(122)},0`, b.glow, b.core, 2); vein(c, `M${X(34)},-3 L${X(42)},${Y(-9)} M${X(46)},3 L${X(54)},${Y(9)} M${X(64)},-4 L${X(70)},${Y(-11)} M${X(80)},3 L${X(88)},${Y(7)} M${X(98)},-2 L${X(106)},${Y(-8)}`, b.glow, b.core, 1.1); if (b.kind === 'altin') mend(c, b, [[40, 0], [70, -1], [104, 0]], X, Y); return;
  }
  form(c, `M14,${Y(-9.6)} L${X(108)},${Y(-10.6)} L${X(132)},0.6 L14,0.6 Z`, b.hot ? '#ffb45c' : b.face, 'celik'); form(c, `M14,0.6 L${X(132)},0.6 L${X(110)},${Y(11.6)} L14,${Y(10.6)} Z`, b.hot ? '#ff7a2c' : b.back, 'celik');
  ink(c, `M30,-3.4 L${X(96)},-3 L${X(104)},0.6 L${X(96)},4.2 L30,4.6 Z`, b.hot ? '#8a2410' : dark(b.back, 0.5), EDGE, 1.2); vein(c, `M34,0.8 L${X(46)},-0.8 L${X(58)},2 L${X(72)},-0.6 L${X(84)},1.8 L${X(97)},0.6`, b.glow, b.core, b.hot ? 2.6 : 1.3);
  seam(c, `M18,${Y(-8)} L${X(107)},${Y(-9)} L${X(126)},-0.6`, b.hot ? '#fff6c8' : '#ffffff', 1.5); seam(c, `M18,${Y(9)} L${X(108)},${Y(9.8)}`, 'rgba(255,255,255,0.5)', 1);
  if (b.hot) { vein(c, `M${X(60)},${Y(-10)} L${X(108)},${Y(-10.6)} L${X(132)},0.6 L${X(110)},${Y(11.6)} L${X(66)},${Y(11)}`, '#ffb02c', '#fffbe0', 2.6); return; }
  mark(c, b, 21);
}
/* Sera: ince, uzun, hafif kavisli. Tek ağzı ayın kenarı gibi parlar. */
function slender(c, b, X, Y) {
  if (STONE.has(b.kind)) {
    form(c, `M12,${Y(-5)} L${X(34)},${Y(-8)} L${X(52)},${Y(-6)} L${X(80)},${Y(-11)} L${X(104)},${Y(-9)} L${X(142)},-11 L${X(112)},0 L${X(88)},${Y(2)} L${X(66)},${Y(6)} L${X(42)},${Y(4)} L12,${Y(6)} Z`, pale(b.stone, 0.12), 'tas'); ink(c, `M12,0.6 L${X(42)},-1 L${X(66)},0 L${X(88)},-4 L${X(142)},-11 L${X(112)},0 L${X(88)},${Y(2)} L${X(66)},${Y(6)} L${X(42)},${Y(4)} L12,${Y(6)} Z`, 'rgba(0,0,0,0.3)', null);
    vein(c, `M16,0 L${X(38)},-3 L${X(54)},0 L${X(80)},-6 L${X(100)},-4.6 L${X(130)},-9`, b.glow, b.core, 1.7); vein(c, `M${X(38)},-3 L${X(46)},${Y(-6)} M${X(54)},0 L${X(62)},${Y(4)} M${X(80)},-6 L${X(88)},-1`, b.glow, b.core, 1); if (b.kind === 'altin') mend(c, b, [[46, -1.6], [72, -3.4], [98, -5]], X, Y); return;
  }
  form(c, `M12,${Y(-4.8)} Q${X(66)},${Y(-13)} ${X(142)},-12 Q${X(100)},${Y(2.6)} 12,${Y(5.6)} Z`, b.face, 'celik'); ink(c, `M12,0.8 Q${X(74)},-3 ${X(142)},-12 Q${X(100)},${Y(2.6)} 12,${Y(5.6)} Z`, dark(b.back, 0.12), null); vein(c, `M20,-1 Q${X(70)},-6 ${X(118)},-9`, b.glow, b.core, 1);
  seam(c, `M16,${Y(4.6)} Q${X(98)},${Y(1.4)} ${X(136)},-10`, '#ffffff', 1.5); seam(c, `M16,${Y(-4)} Q${X(66)},${Y(-11.4)} ${X(130)},-11.4`, 'rgba(255,255,255,0.65)', 1); mark(c, b, 18);
}
/* Affedişin kılıcı: kırık parçalar altın kenetlerle birbirine tutturulmuştur. */
function mend(c, b, spots, X, Y) {
  for (const [x, y] of spots) { const u = X(x), h = Y(5.4); vein(c, `M${u},${y - h} L${u + 2.4},${y} L${u},${y + h}`, b.glow, b.core, 1.6); seam(c, `M${u - 5},${y - h * 0.5} L${u + 6},${y - h * 0.5} M${u - 4},${y + h * 0.5} L${u + 7},${y + h * 0.5}`, b.core, 1.8); disc(c, u + 1.2, y, 1.7, b.core, b.glow, 1); }
}
/* Aktarım damgası: ustasının eli çeliğe geçmiştir. Mühürle dönen kılıçta damganın çevresi zincirlenir, çalınanda ortadan yarılır. */
function mark(c, b, at) {
  disc(c, at, 0.4, 4.4, null, dark(b.back, 0.6), 1.5); seam(c, `M${at - 2.6},0.4 L${at + 2.6},0.4 M${at},-2.4 L${at},3.2`, dark(b.back, 0.6), 1.3);
  if (b.kind === 'muhur') { vein(c, `M${at + 10},-6 L${at + 16},6 M${at + 16},-6 L${at + 10},6 M${at + 24},-6 L${at + 30},6 M${at + 30},-6 L${at + 24},6`, '#6f8fc0', '#eaf2ff', 1.4); disc(c, at, 0.4, 6.6, null, '#9fb8dc', 1.4); }
  if (b.kind === 'calinti') vein(c, `M${at},-8 L${at + 2.4},-1 L${at - 1.6},3 L${at + 1},9`, '#ff4a5c', '#ffe0d0', 1.3);
}
export const SWORD = fine([-44, -36, 214, 72], (c, b) => {
  const X = v => +(v * b.n).toFixed(1), Y = v => +(v * b.m).toFixed(1);
  if (b.who === 'sera') {
    slender(c, b, X, Y);
    form(c, 'M-25,-3.6 Q-8,-5 10,-3.8 L10,3.8 Q-8,3.4 -25,4 Z', b.grip, 'deri'); seam(c, 'M-21,-3.4 L-17,3.6 M-14,-3.8 L-10,3.4 M-7,-4 L-3,3.4 M0,-4 L4,3.4 M-17,-3.6 L-21,3.6 M-10,-3.8 L-14,3.4 M-3,-4 L-7,3.4 M4,-4 L0,3.4', b.guard, 1.1);
    form(c, 'M-25,-5 Q-34,-6 -34,0 Q-34,6 -25,5 L-28,0 Z', b.guard, 'celik'); disc(c, -26.4, 0, 2, b.gem, EDGE, 1.2);
    form(c, 'M7,0 Q0,-17 17,-22 Q11,-10 13,0 Q11,10 17,22 Q0,17 7,0 Z', b.guard, 'celik'); seam(c, 'M8.6,-8 Q8,-14 12.6,-18', '#ffffff', 1.3); disc(c, 10, 0, 3.6, b.gem, EDGE, 1.4); disc(c, 9, -1.2, 1.2, '#ffffff', null); return;
  }
  broad(c, b, X, Y);
  form(c, 'M-30,-4.8 L10,-4.8 L10,4.8 L-30,4.8 Z', b.grip, 'deri'); seam(c, 'M-26,-4.4 L-21,4.4 M-18,-4.4 L-13,4.4 M-10,-4.4 L-5,4.4 M-2,-4.4 L3,4.4', dark(b.grip, 0.55), 2); seam(c, 'M-24,-4.4 L-19,4.4 M-16,-4.4 L-11,4.4 M-8,-4.4 L-3,4.4', pale(b.grip, 0.25), 0.8);
  form(c, 'M-40,0 L-35,-7 L-28,-6 L-28,6 L-35,7 Z', b.guard, 'celik'); disc(c, -34, 0, 2.4, b.gem, EDGE, 1.2);
  form(c, 'M6,-7 L2,-22 L10,-25 L14,-16 L20,-12 L20,12 L14,16 L10,25 L2,22 L6,7 Z', b.plate, 'celik'); form(c, 'M4,-20 L10,-25 L13,-17 L8,-12 Z', b.guard, 'celik', EDGE, 1.5); form(c, 'M4,20 L10,25 L13,17 L8,12 Z', b.guard, 'celik', EDGE, 1.5); ink(c, 'M12,-6.6 L17,0 L12,6.6 L7,0 Z', b.gem, EDGE, 1.7); ink(c, 'M12,-4.4 L14.6,-1 L12,0 L9.4,-1 Z', b.core, null);
});
/* Elde olmayan kılıç: yere saplı, örste veya havada. */
export const sword = (g, blade, flash = false) => stamp(g, SWORD, blade, flash);
