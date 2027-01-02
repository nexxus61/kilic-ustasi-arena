/* ============================================================================
 * effects.js — Kıvılcım, toz, halka ve kısa yazılar. Hepsi sabit boyutlu havuzdan gelir: savaşta yeni nesne üretilmez.
 * Olayları yalnızca burası efekte çevirir; kurallara geri dönen bir şey yoktur.
 * ==========================================================================*/
import { ROLES } from '../core/tuning.js';
import { formatBig } from '../core/big.js';
import { TAU } from '../core/geometry.js';
import { REACTIONS } from '../core/runes.js';
import { GUISE } from '../core/costumes.js';
import { INK } from './auras.js';
import { GLOW } from './surges.js';
import { SHEEN, sparkBy, traceBy } from './styles.js';
import { glint } from './trails.js';
import { live, locale, txt } from '../core/i18n.js';

const MAX = 260, RINGS = 16, WORDS = 16, COINS = 24, CUTS = 10, STARS = 10, HAZE = 26, SCARS = 10;
const WARM = ['#fff3c4', '#ffd166', '#ff9d3c'], COLD = ['#ffffff', '#bfe4ff', '#7cc4ff'], DUST = ['#8d8290', '#a89ba6', '#6f6672'], WOUND = ['#ffffff', '#ff8a75', '#ff4b3a'], SILVER = ['#ffffff', '#e6f2ff', '#a9d8f0'];
const SKIN = { hamleci: ['#c9774a', '#b4562a', '#efe2c6'], okcu: ['#3c8557', '#2f6b45', '#d8ffcf'], kalkanli: ['#5b6f99', '#4d7fc4', '#dbe8ff'], bekci: ['#8d93a6', '#5d3f4d', '#f5c451'], mizrakci: ['#3f7f94', '#2c5a6b', '#e6f3f5'], davulcu: ['#b98a3e', '#7a4a86', '#f3e3bb'], akinci: ['#8e8f9a', '#4a4652', '#ded6c4'], kancaci: ['#8a7a4a', '#5a4a2c', '#dfe6ee'], havanci: ['#8a5668', '#4c5466', '#ffb347'], ayna: ['#d9c8ff', '#8a63d2', '#4a3a78'] }, GOLD = ['#fff3c4', '#ffd166', '#f5a524'], HEAL = ['#e2ffe9', '#86e3a6', '#4fb877'], VOLT = ['#ffffff', '#fff3b0', '#ffe478'], FIRE = ['#fff0b8', '#ffb347', '#ff6a2a'], CRIMSON = ['#ffd9d0', '#ff5a4a', '#d3202b'];

const LAYERS = [[1.6, null], [0.6, '#ffffff']], ASH = ['#4a4050', '#6a5f70', '#2c2632'], BLAZE = ['#fff6d0', '#ffc64a', '#ff7a2a'], QUIET = new Set(['koz', 'firtina', 'kostum', 'kirilim', 'uyanis', 'pasif', 'tuzak', 'rakip', 'tehlike', 'yanki']); // kendi vuruşun olmayan darbeler
const VOIDS = ['#ffffff', '#c8b4ff', '#7a5cff'];
const RUNE = Object.fromEntries(Object.entries(INK).map(([id, c]) => [id, ['#ffffff', `rgb(${c})`, `rgb(${c})`]])), UPPER = live(() => Object.fromEntries(Object.entries(REACTIONS).map(([id, r]) => [id, r.ad.toLocaleUpperCase(locale())])));

/* Sonsuz Çember'in sayıları kısalır; yolun hasarı olduğu gibi yazılır. */
const tag = n => (n < 1e4 ? String(Math.round(n)) : formatBig(n));
const SHAPED = { cam: 'cam', yaprak: 'yaprak', alev: 'alev', koz: 'alev' }; // izin süsü ile tanesinin biçimi; ötekiler yıldızdır
/* Biçimli tane: yıldız, yaprak, kırık ve alev. Döner, ama tuval döndürülmez. */
function grainAt(g, shape, x, y, s, a) {
  if (shape === 'yildiz') { glint(g, x, y, s * 2, a); return; } const c = Math.cos(a) * s * 1.7, n = Math.sin(a) * s * 1.7; g.beginPath();
  if (shape === 'alev') { g.moveTo(x, y - s * 2.5); g.quadraticCurveTo(x + s * 1.5, y - s * 0.2, x, y + s * 1.2); g.quadraticCurveTo(x - s * 1.5, y - s * 0.2, x, y - s * 2.5); }
  else if (shape === 'cam') { g.moveTo(x + c, y + n); g.lineTo(x - n * 0.7 - c * 0.5, y + c * 0.7 - n * 0.5); g.lineTo(x + n * 0.4 - c * 0.3, y - c * 0.4 - n * 0.3); }
  else { g.moveTo(x - c, y - n); g.quadraticCurveTo(x - n * 0.8, y + c * 0.8, x + c, y + n); g.quadraticCurveTo(x + n * 0.8, y - c * 0.8, x - c, y - n); } g.fill();
}
const PERIL = { zincir: [DUST, '255,190,130'], sirca: [COLD, '200,240,255'], lav: [BLAZE, '255,140,60'], nabiz: [BLAZE, '255,206,120'], catlak: [RUNE.kul || SILVER, '206,176,255'], kiliclar: [ASH, '238,206,124'] };

export function createEffects() {
  const bits = Array.from({ length: MAX }, () => ({ life: 0 })), rings = Array.from({ length: RINGS }, () => ({ life: 0 })), words = Array.from({ length: WORDS }, () => ({ life: 0 })), coins = Array.from({ length: COINS }, () => ({ on: false }));
  const cuts = Array.from({ length: CUTS }, () => ({ life: 0 })), stars = Array.from({ length: STARS }, () => ({ life: 0 })), haze = Array.from({ length: HAZE }, () => ({ life: 0 })), scars = Array.from({ length: SCARS }, () => ({ life: 0 }));
  let hot = true, dust = null, grain = '', worn = '', cn = 0, sn = 0, hn = 0, ln = 0, spark = null, last = false, fell = null, nb = 0, nr = 0, nw = 0, nc = 0, limit = MAX, dense = 1;

  function burst(n, x, y, { a = 0, spread = TAU, speed = 240, size = 3, life = 0.35, colors = WARM, line = false, drag = 5, shape = '' }) {
    for (let i = Math.round(n * dense); i > 0; i--) {
      const p = bits[nb = (nb + 1) % limit], d = a + (Math.random() - 0.5) * spread, v = speed * (0.35 + Math.random() * 0.9);
      p.x = x; p.y = y; p.vx = Math.cos(d) * v; p.vy = Math.sin(d) * v; p.size = size * (0.6 + Math.random() * 0.8); p.life = p.full = life * (0.6 + Math.random() * 0.7); p.color = colors[Math.random() * colors.length | 0]; p.line = line; p.drag = drag; p.shape = shape; p.turn = Math.random() * TAU; p.whirl = (Math.random() - 0.5) * 9;
    }
  }
  function ring(x, y, from, to, life, color, width = 5) { Object.assign(rings[nr = (nr + 1) % RINGS], { x, y, from, to, life, full: life, color, width }); }
  function word(x, y, text, color, size = 20, life = 0.85) { Object.assign(words[nw = (nw + 1) % WORDS], { x, y, text, color, size, life, full: life }); }
  /* Kesik: kılıcın geçtiği yönde bir an parlayan ince ışık. Yıldız: çarpma noktası. Duman: yavaş büyüyen toz. Yarık: yerde kalan iz. */
  function cut(x, y, a, len, wide, color, life = 0.16) { Object.assign(cuts[cn = (cn + 1) % CUTS], { x, y, a, len, wide, color, life, full: life }); }
  function star(x, y, r, color, life = 0.14) { Object.assign(stars[sn = (sn + 1) % STARS], { x, y, r, color, life, full: life, a: Math.random() * TAU }); }
  function puff(n, x, y, size, spread, colors = DUST, life = 0.6) { if (dense < 0.5) return; for (let i = Math.round(n * dense); i > 0; i--) { const a = Math.random() * TAU, v = spread * (0.4 + Math.random()), full = life * (0.7 + Math.random() * 0.6); Object.assign(haze[hn = (hn + 1) % HAZE], { x: x + Math.cos(a) * size * 0.4, y: y + Math.sin(a) * size * 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 16, size: size * (0.7 + Math.random() * 0.6), color: colors[Math.random() * colors.length | 0], life: full, full }); } }
  function scar(x, y, r, color, life = 1.6) { const s = scars[ln = (ln + 1) % SCARS]; Object.assign(s, { x, y, r, color, life, full: life }); s.n = 6; for (let i = 0; i < 6; i++) { s[i] = i * TAU / 6 + (Math.random() - 0.5) * 0.7; s[i + 6] = 0.6 + Math.random() * 0.5; s[i + 12] = (Math.random() - 0.5) * 0.6; } }
  /* Altın yerde bekler, oda temizlenince kahramana akar: temizlemeden çıkan toplayamaz. */
  function drop(n, x, y) { for (let i = Math.min(8, Math.ceil(n / 3)); i > 0; i--) { const a = Math.random() * TAU, v = 60 + Math.random() * 130; Object.assign(coins[nc = (nc + 1) % COINS], { on: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, home: false, t: Math.random() * 6 }); } }

  /* Vitrin'in parıltısı: kritiğin ve kusursuz kaçınmanın üstüne saçılır. */
  function finale(e) { glitter(e, 250); ring(e.x, e.y, 30, 330, 0.7, spark[1], 10); ring(e.x, e.y, 6, 150, 0.5, '255,255,255', 4); burst(40, e.x, e.y, { speed: 520, size: 4.4, life: 1, drag: 2.4, colors: spark[0] }); }
  /* Nadirlik arttıkça: biçimli taneler, ikinci halka, çarpan yıldız ve ışın, en sonda geri kapanan halka. */
  function glitter(e, r) {
    const [colors, rgb, shape = '', rank = 1] = spark; burst(14, e.x, e.y, { speed: 300, size: 3.6, life: 0.6, colors }); burst(8, e.x, e.y, { speed: 430, line: true, size: 2.6, life: 0.4, colors }); ring(e.x, e.y, 10, r, 0.34, rgb, 6);
    burst(4 + rank * 5, e.x, e.y, { speed: 190 + rank * 45, size: 4 + rank * 0.9, life: 0.6 + rank * 0.14, drag: 3, colors, shape }); if (rank > 1) ring(e.x, e.y, 4, r * 0.62, 0.44, rgb, 3);
    if (rank > 2) { star(e.x, e.y - 8, 20 + rank * 7, colors[0], 0.24); for (let i = 0; i < rank; i++) cut(e.x, e.y - 8, i * Math.PI / rank + 0.3, r * 0.5, 3.6, colors[i % colors.length], 0.26); }
    if (rank > 3) { ring(e.x, e.y, r * 1.15, r * 0.2, 0.55, rgb, 4); puff(4, e.x, e.y, 16, 90, colors, 0.55); burst(10, e.x, e.y, { a: -Math.PI / 2, spread: 1.5, speed: 250, size: 5.4, life: 1.15, drag: 1.8, colors, shape }); }
  }
  const GUISED = {
    kizil(e) { for (let d = 40; d <= e.len; d += 42) { const x = e.x + Math.cos(e.a) * d, y = e.y + Math.sin(e.a) * d; burst(4, x, y, { a: e.a, spread: 0.7, speed: 420, line: true, size: 3.2, life: 0.32, colors: CRIMSON }); for (const s of [-1, 1]) burst(2, x - Math.sin(e.a) * GUISE.kizil.half * s, y + Math.cos(e.a) * GUISE.kizil.half * s, { a: e.a, spread: 0.3, speed: 380, line: true, size: 2.4, life: 0.26, colors: CRIMSON }); } },
    gece(e) { ring(e.x, e.y, 60, 26, 0.4, '127,212,255', 5); word(e.x, e.y - 68, txt('effects.createEffects.GUISED.gece'), '#7fd4ff', 18, 0.9); },
    dag(e) { ring(e.x, e.y, 20, e.r, 0.34, '199,154,98', 11); burst(26, e.x, e.y, { speed: 380, size: 6, life: 0.55, colors: DUST }); },
    simya(e) { burst(10, e.x, e.y - 8, { speed: 240, size: 3.4, life: 0.45, colors: RUNE[e.el] }); ring(e.x, e.y, 4, 34, 0.24, INK[e.el], 5); },
    kaftan(e) { ring(e.x, e.y, 30, 58, 0.3, '239,230,210', 5); },
    sur(e) { ring(e.x, e.y, 26, e.r, 0.32, '158,200,255', 11); burst(20, e.x, e.y, { speed: 460, line: true, size: 3, life: 0.4, colors: COLD }); word(e.x, e.y - 84, txt('effects.createEffects.GUISED.sur'), '#bfe4ff', 18, 0.9); }
  };
  const ON = {
    isabet(e) {
      const mine = !QUIET.has(e.kind), pal = mine ? (hot ? BLAZE : SILVER) : e.kind === 'koz' || e.kind === 'kirilim' ? FIRE : e.kind === 'rakip' || e.kind === 'tuzak' || e.kind === 'tehlike' ? WOUND : COLD, y = e.y - 10, big = e.crit ? 1.5 : e.heavy ? 1.25 : 1;
      if (mine) { cut(e.x, y, e.a + Math.PI / 2 + (Math.random() - 0.5) * 0.7, 40 * big, (hot ? 6 : 3.6) * big, pal[1]); if (e.crit || e.heavy) cut(e.x, y, e.a + Math.PI / 2 + (hot ? 1.1 : -1), 34 * big, 3.4 * big, pal[0], 0.2); star(e.x, y, 15 * big, pal[0], 0.13); burst(e.heavy ? 7 : 4, e.x, y, { a: e.a, spread: 1.1, speed: e.heavy ? 560 : 430, line: true, size: 3, life: 0.26, colors: pal }); if (e.heavy) puff(4, e.x, e.y + 8, 9, 60); if (dust) burst(e.heavy ? 9 : 5, e.x, y, { a: e.a, spread: 2.2, speed: 270, size: 4.6, life: 0.55, drag: 3.4, colors: dust, shape: grain }); }
      burst(e.heavy ? 14 : 8, e.x, e.y, { a: e.a + Math.PI, spread: 1.5, speed: e.heavy ? 420 : 300, line: true, size: 2.6, colors: e.kind === 'rakip' || e.kind === 'tuzak' || e.kind === 'tehlike' ? WOUND : e.kind === 'koz' || e.kind === 'kirilim' ? FIRE : e.kind === 'kostum' ? COLD : mine ? pal : WARM }); if (e.heavy || e.crit) ring(e.x, e.y, 8, e.crit ? 62 : 46, 0.2, '255,232,170'); if (e.crit && spark) glitter(e, 74);
      word(e.x + (Math.random() - 0.5) * 26, e.y - 30 - Math.random() * 10, e.crit ? `${tag(e.dmg)}!` : tag(e.dmg), e.crit ? '#ffd166' : '#f3ece2', e.crit ? 24 : 15, e.crit ? 0.8 : 0.5); },
    blok(e) { star(e.x + Math.cos(e.a) * 24, e.y - 8 + Math.sin(e.a) * 24, 20, '#e8f4ff', 0.16); burst(9, e.x + Math.cos(e.a) * 24, e.y + Math.sin(e.a) * 24, { a: e.a, spread: 1.9, speed: 340, line: true, size: 2.4, colors: COLD }); ring(e.x + Math.cos(e.a) * 22, e.y + Math.sin(e.a) * 22, 4, 26, 0.16, '191,228,255', 4); },
    kalkan_kir(e) { star(e.x, e.y - 8, 34, '#e8f4ff', 0.2); puff(6, e.x, e.y, 13, 90); burst(26, e.x + Math.cos(e.a) * 20, e.y + Math.sin(e.a) * 20, { a: e.a, spread: 3, speed: 380, size: 5, life: 0.6, colors: SKIN.kalkanli }); ring(e.x, e.y, 14, 90, 0.35, '191,228,255', 8); word(e.x, e.y - 46, txt('effects.createEffects.ON.kalkan_kir'), '#bfe4ff', 19); },
    sersem(e) { ring(e.x, e.y, 10, 54, 0.28, '255,228,92'); },
    duvar(e) { puff(7, e.x, e.y, 14, 90); scar(e.x, e.y, 30, '40,32,44'); burst(18, e.x, e.y, { speed: 260, size: 5, life: 0.5, colors: DUST }); word(e.x, e.y - 42, txt('effects.createEffects.ON.duvar'), '#ffe45c', 17); },
    /* Mağaza'nın son vuruşu: odayı bitiren rakibin düştüğü yerde açılır. 'hep': önizlemede her düşüşte */
    temiz() { if (last && fell) finale(fell); },
    olum(e) {
      if (last === 'hep') finale(e); else if (last) fell = { x: e.x, y: e.y };
      star(e.x, e.y - 8, e.boss ? 90 : 26, '#fff6dc', e.boss ? 0.4 : 0.18); puff(e.boss ? 16 : 6, e.x, e.y, e.boss ? 30 : 14, e.boss ? 150 : 80, ASH, e.boss ? 1.3 : 0.75); if (e.boss) { scar(e.x, e.y, 120, '30,22,34', 3); for (let i = 0; i < 5; i++) cut(e.x, e.y - 14, i * 1.26 + 0.4, 130, 5, '#fff0c8', 0.36); }
      burst(e.boss ? 70 : 24, e.x, e.y, { speed: e.boss ? 520 : 330, size: e.boss ? 7 : 5, life: e.boss ? 1 : 0.6, colors: SKIN[ROLES[e.role].soy || e.role] }); ring(e.x, e.y, 10, e.boss ? 240 : 78, e.boss ? 0.6 : 0.32, '255,220,170', e.boss ? 12 : 6);
      if (e.gold) drop(e.gold, e.x, e.y);
    },
    temiz(e) { for (const c of coins) c.home = c.on; if (e.gold) word(e.x, e.y - 52, txt('effects.createEffects.ON.temiz', { a: e.gold }), '#ffd166', 22, 1.3); },
    oda() { for (const c of coins) c.on = false; },
    cakil(e) { puff(10, e.x, e.y, 20, 150); scar(e.x, e.y, e.r * 0.8, '24,16,26', 2); burst(34, e.x, e.y, { speed: 400, size: 6, life: 0.6, colors: DUST }); ring(e.x, e.y, 20, e.r + 14, 0.3, '255,190,150', 10); },
    halka(e) { puff(8, e.x, e.y, 18, 160); scar(e.x, e.y, 46, '24,16,26', 1.8); burst(24, e.x, e.y, { speed: 380, size: 5, life: 0.5, colors: DUST }); },
    /* Çekiş: zincirin gerildiği yön boyunca kısa çizgiler. */
    cekti(e) { burst(12, e.x, e.y, { a: e.a, spread: 0.7, speed: 460, line: true, size: 2.8, life: 0.35, colors: COLD }); word(e.x, e.y - 44, txt('effects.createEffects.ON.cekti'), '#ffd2a8', 18, 0.8); },
    yarik(e) { for (let d = 60; d <= e.len; d += 148) puff(2, e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, 13, 50); for (let d = 60; d <= e.len; d += 74) burst(4, e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, { speed: 210, size: 5, life: 0.5, colors: DUST }); },
    ofke(e) { ring(e.x, e.y, 30, 210, 0.55, '255,90,54', 12); burst(40, e.x, e.y, { speed: 420, size: 5, life: 0.7, colors: WOUND }); word(e.x, e.y - 74, txt('effects.createEffects.ON.ofke'), '#ff8a5c', 24, 1.4); },
    davul(e) { ring(e.x, e.y, 26, e.r, 0.7, '233,196,120', 3); ring(e.x, e.y, 14, 60, 0.3, '255,226,160', 5); },
    kizdi(e) { ring(e.x, e.y, 16, 74, 0.35, '255,170,92', 6); word(e.x, e.y - 44, txt('effects.createEffects.ON.kizdi'), '#ffb07a', 16, 0.9); },
    siper_dustu(e) { ring(e.x, e.y, 34, 62, 0.3, '191,228,255', 5); word(e.x, e.y - 44, txt('effects.createEffects.ON.siper_dustu'), '#bfe4ff', 16, 0.8); },
    cagri(e) { ring(e.x, e.y, 30, 150, 0.45, '255,214,120', 8); word(e.x, e.y - 98, txt('effects.createEffects.ON.cagri'), '#ffd166', 18, 1.2); },
    yara(e) { cut(e.x, e.y - 10, e.a + Math.PI / 2, 46, 5, '#ff8a75', 0.2); star(e.x, e.y - 10, 20, '#ffe0d6', 0.15); burst(16, e.x, e.y, { a: e.a, spread: 2.4, speed: 340, size: 3.4, colors: WOUND }); ring(e.x, e.y, 10, 60, 0.25, '255,90,70', 7); },
    atil(e) { puff(4, e.x, e.y + 12, 9, 40, DUST, 0.45); burst(10, e.x, e.y, { a: e.a + Math.PI, spread: 1.4, speed: 190, size: 5, life: 0.4, colors: DUST }); },
    tuzak(e) {
      if (e.trap === 'diken') { burst(18, e.x, e.y, { speed: 320, size: 4, life: 0.45, colors: DUST }); ring(e.x, e.y, 12, e.r + 6, 0.24, '255,220,170', 7); }
      else if (e.trap === 'yildirim') { burst(26, e.x, e.y, { speed: 520, line: true, size: 2.8, life: 0.4, colors: VOLT }); ring(e.x, e.y, 14, e.r + 10, 0.3, '255,236,150', 9); }
      else for (let d = 30; d <= e.r; d += 65) burst(5, e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, { a: e.a, spread: 2.2, speed: 230, size: 4, life: 0.6, colors: FIRE });
    },
    /* Tepkime iki elementin renginde patlar ve adını söyler; sıçradığı yere çizgi çeker. */
    tepkime(e) {
      const [a, b] = REACTIONS[e.id].of; burst(12, e.x, e.y, { speed: 360, size: 4, life: 0.5, colors: RUNE[a] }); burst(12, e.x, e.y, { speed: 440, line: true, size: 2.8, life: 0.45, colors: RUNE[b] });
      ring(e.x, e.y, 10, e.r || 64, 0.34, INK[a], 7); ring(e.x, e.y, 4, (e.r || 64) * 0.7, 0.26, INK[b], 5); word(e.x, e.y - 70, UPPER[e.id], `rgb(${INK[b]})`, 19, 0.95);
      for (const [x, y] of e.to || []) { const d = Math.hypot(x - e.x, y - e.y), t = Math.atan2(y - e.y, x - e.x); for (let k = 12; k < d; k += 15) burst(2, e.x + Math.cos(t) * k, e.y + Math.sin(t) * k, { speed: 60, size: 3, life: 0.35, colors: RUNE[b] }); }
    },
    kalkan(e) { ring(e.x, e.y, 44, 30, 0.3, '124,196,255', 5); burst(5, e.x, e.y, { speed: 150, size: 2.6, life: 0.4, colors: COLD }); if (e.amount >= 6) word(e.x, e.y - 84, txt('effects.createEffects.ON.kalkan', { a: tag(e.amount) }), '#bfe4ff', 17, 0.9); },
    ulti_hazir(e) { ring(e.x, e.y, 20, 92, 0.45, '255,214,120', 6); word(e.x, e.y - 104, txt('effects.createEffects.ON.ulti_hazir'), '#ffd166', 20, 1.1); },
    ulti_basla(e) { ring(e.x, e.y, 70, 16, 0.4, GLOW[e.id], 5); },
    ulti(e) {
      if (e.id === 'yargi') for (let d = 40; d <= 340; d += 50) burst(5, e.x + Math.cos(e.a) * d, e.y + Math.sin(e.a) * d, { a: e.a, spread: 2.6, speed: 300, line: true, size: 3, life: 0.5, colors: GOLD });
      else { burst(26, e.x, e.y, { speed: 460, line: true, size: 2.8, life: 0.5, colors: e.id === 'siginak' ? COLD : GOLD }); ring(e.x, e.y, 20, 150, 0.4, GLOW[e.id], 9); }
    },
    sicra(e) { burst(8, e.x, e.y, { a: e.a + Math.PI, spread: 1.6, speed: 200, size: 4.5, life: 0.4, colors: DUST }); },
    iyiles(e) { burst(6, e.x, e.y, { speed: 120, size: 3, life: 0.6, colors: HEAL }); word(e.x, e.y - 64, txt('effects.createEffects.ON.iyiles', { a: tag(Math.max(1, e.amount)) }), '#a8f0bf', 17, 0.9); },
    kusursuz(e) { if (spark) glitter(e, 150); ring(e.x, e.y, 16, 130, 0.45, '124,196,255', 8); burst(16, e.x, e.y, { speed: 300, line: true, size: 2.6, life: 0.45, colors: COLD }); word(e.x, e.y - 44, txt('effects.createEffects.ON.kusursuz'), '#bfe4ff', 22); },
    /* Kostümün işi kendi renginde görünür; sayısı ve alanı kurallardan gelir. */
    kostum(e) { GUISED[e.id](e); },
    /* Yasak Ocak'ın işi hep aynı kor rengindedir: alanı varsa halka, sıçradığı yere çizgi, sende kalıyorsa küçük kıvılcım. */
    kirilim(e) {
      burst(e.r ? 20 : 8, e.x, e.y, { speed: e.r ? 380 : 240, line: true, size: 2.6, life: 0.4, colors: FIRE }); ring(e.x, e.y, 10, e.r || 42, e.r ? 0.32 : 0.22, '255,138,60', e.r ? 9 : 5);
      if (e.to) { const [x, y] = e.to, d = Math.hypot(x - e.x, y - e.y), a = Math.atan2(y - e.y, x - e.x); for (let k = 12; k < d; k += 18) burst(2, e.x + Math.cos(a) * k, e.y + Math.sin(a) * k, { speed: 60, size: 3, life: 0.3, colors: FIRE }); }
      if (e.id === 'infaz') word(e.x, e.y - 58, txt('effects.createEffects.ON.kirilim'), '#ffab4a', 20, 0.9);
    },
    /* Pasif kahramanın renginde konuşur: kor altını veya ay gümüşü. */
    pasif(e) {
      if (e.id === 'isindi') ring(e.x, e.y, 34, 20, 0.3, '255,170,80', 5);
      else if (e.id === 'yuk') ring(e.x, e.y, 24, 30 + e.n * 6, 0.24, '214,226,240', 3);
      else if (e.id === 'kanama') { star(e.x, e.y - 10, 34, '#ffffff', 0.22); for (let i = 0; i < 3; i++) cut(e.x, e.y - 10, 0.5 + i * 1.05, 58, 3.2, '#dff0ff', 0.26); ring(e.x, e.y, 10, 58, 0.3, '214,236,250', 6); burst(22, e.x, e.y - 8, { speed: 330, size: 3, life: 0.7, drag: 3, colors: SILVER }); burst(12, e.x, e.y - 8, { speed: 480, line: true, size: 2.4, life: 0.34, colors: SILVER }); }
      else { const hot = e.id === 'kor'; ring(e.x, e.y, 12, hot ? 66 : 92, 0.3, hot ? '255,150,60' : '214,226,240', 8); burst(14, e.x, e.y, { speed: 400, line: true, size: 3, life: 0.4, colors: hot ? FIRE : COLD }); }
    },
    uyanis(e) {
      const ink = INK[e.id] || (e.id === 'yemin' ? '178,120,255' : '255,120,110'); ring(e.x, e.y, 10, e.r || 46, e.r ? 0.34 : 0.22, ink, e.r ? 7 : 5); burst(e.r ? 14 : 7, e.x, e.y, { speed: 300, line: true, size: 2.6, life: 0.36, colors: RUNE[e.id] || WOUND });
      if (e.to) { const [x, y] = e.to, d = Math.hypot(x - e.x, y - e.y), a = Math.atan2(y - e.y, x - e.x); for (let k = 12; k < d; k += 18) burst(2, e.x + Math.cos(a) * k, e.y + Math.sin(a) * k, { speed: 60, size: 3, life: 0.3, colors: RUNE.simsek }); }
    },
    kacis(e) { burst(60, e.x, e.y, { speed: 420, size: 6, life: 0.9, colors: DUST }); ring(e.x, e.y, 10, 220, 0.6, '214,150,255', 10); if (e.gold) drop(e.gold, e.x, e.y); word(e.x, e.y - 74, txt('effects.createEffects.ON.kacis'), '#e2c6ff', 24, 1.4); },
    faz(e) { ring(e.x, e.y, 30, 300, 0.7, '196,90,255', 14); burst(50, e.x, e.y, { speed: 460, size: 5, life: 0.8, colors: WOUND }); word(e.x, e.y - 74, txt('effects.createEffects.ON.faz'), '#e2a6ff', 24, 1.5); },
    /* Çağ tehlikesi: her vurduğu yere tozu ve kıvılcımı; sürekli olanların görüntüsü perils.js'tedir. */
    tehlike(e) {
      const look = PERIL[e.hazard]; if (!look) return; const [colors, rgb] = look;
      for (const s of e.shapes) { if (s.kind === 'lane') { for (let k = 0.1; k < 1; k += 0.16) burst(5, s.x + (s.x2 - s.x) * k, s.y + (s.y2 - s.y) * k, { speed: 230, size: 4.5, life: 0.6, colors }); continue; } const x = s.x ?? e.x, y = s.y ?? e.y; burst(e.shapes.length > 1 ? 12 : 24, x, y, { speed: 360, size: 5, life: 0.55, colors }); if (s.r) ring(x, y, 14, s.r + 10, 0.3, rgb, 9); if (e.hazard === 'zincir' || e.hazard === 'kiliclar') { scar(x, y, s.r * 0.6, '24,16,26', 1.8); puff(6, x, y, 18, 120); } }
    },
    tehlike_patla(e) { burst(30, e.x, e.y, { speed: 460, line: true, size: 3, life: 0.5, colors: COLD }); ring(e.x, e.y, 14, e.r + 12, 0.34, '190,200,255', 11); },
    hazardDodged(e) { word(e.x, e.y - 58, e.perfect ? txt('effects.createEffects.ON.hazardDodged') : txt('effects.createEffects.ON.hazardDodged.2'), e.perfect ? '#ffe9b0' : '#d6e6f2', e.perfect ? 18 : 15, 0.9); if (e.perfect) ring(e.x, e.y, 16, 84, 0.34, '255,226,150', 5); },
    /* Sonsuz Çember */
    sok(e) { ring(e.x, e.y, 16, e.r, 0.32, '190,150,255', 9); burst(14, e.x, e.y, { speed: 420, line: true, size: 2.8, life: 0.36, colors: VOIDS }); },
    kure(e) { ring(e.x, e.y, 6, 34, 0.4, '190,150,255', 4); },
    kure_al(e) { ring(e.x, e.y, 60, 20, 0.4, '190,150,255', 7); burst(16, e.x, e.y, { speed: 300, size: 3.4, life: 0.5, colors: VOIDS }); word(e.x, e.y - 62, txt('effects.createEffects.ON.kure_al'), '#d9c8ff', 17, 1); },
    muhur_uyari(e) { ring(e.x, e.y, e.r + 30, e.r, 0.4, '214,150,255', 4); },
    muhur(e) { burst(22, e.x, e.y, { speed: 380, size: 5, life: 0.5, colors: WOUND }); ring(e.x, e.y, 14, e.r + 6, 0.28, '255,120,130', 9); },
    siper(e) { star(e.x + Math.cos(e.a) * 26, e.y - 8 + Math.sin(e.a) * 26, 38, '#ffffff', 0.22); burst(12, e.x + Math.cos(e.a) * 26, e.y + Math.sin(e.a) * 26, { a: e.a, spread: 1.6, speed: 380, line: true, size: 2.6, colors: COLD }); ring(e.x, e.y, 14, 74, 0.24, '191,228,255', 6); word(e.x, e.y - 44, txt('effects.createEffects.ON.siper'), '#bfe4ff', 18); },
    doldu(e) { burst(4, e.x, e.y, { speed: 160, size: 2.6, life: 0.4, colors: COLD }); },
    carpti(e) { burst(14, e.x, e.y, { speed: 280, size: 4.5, life: 0.45, colors: DUST }); ring(e.x, e.y, 8, 48, 0.2, '255,220,170', 6); },
    don(e) { puff(6, e.x, e.y + 10, 11, 120, DUST, 0.45); ring(e.x, e.y, 40, e.reach + 2, 0.26, hot ? '255,186,96' : '176,228,255', 6); burst(12, e.x, e.y, { speed: 420, size: 4, life: 0.35, colors: DUST }); },
    ok_kes(e) { burst(7, e.x, e.y, { speed: 260, line: true, size: 2.2, colors: COLD }); },
    ok_sap(e) { burst(5, e.x, e.y, { a: e.a + Math.PI, spread: 1.6, speed: 160, colors: DUST }); },
    yere_vur(e) { const x = e.x + Math.cos(e.a) * e.reach * 0.6, y = e.y + Math.sin(e.a) * e.reach * 0.6; puff(7, x, y, 15, 110); scar(x, y, 40, '24,16,26'); burst(20, x, y, { speed: 300, size: 5, life: 0.5, colors: DUST }); ring(x, y, 10, 70, 0.28, '255,190,150', 7); }
  };
  return {
    setQuality(p) { limit = Math.min(MAX, p.maxParticles); dense = p.pMult; for (let i = limit; i < MAX; i++) bits[i].life = 0; nb %= limit; },
    /* hero: vuruşun rengi kahramanındır (kor altını veya ay gümüşü) */
    wear(style, hero) { hot = hero !== 'sera'; spark = sparkBy(style?.parilti); last = spark ? style.vurus : false; if (worn === style?.iz) return; worn = style?.iz; const sheen = SHEEN[worn]; grain = SHAPED[sheen?.[0]] || 'yildiz'; dust = sheen?.[2] > 1 ? traceBy(worn).map(c => `rgb(${c})`) : null; },
    react(e) { ON[e.type]?.(e); },
    /* hx, hy: kahramanın yeri; toplanan altın oraya akar */
    step(dt, hx, hy) {
      for (const c of coins) if (c.on) {
        c.t += dt;
        if (!c.home) { const k = Math.exp(-6 * dt); c.vx *= k; c.vy *= k; }
        else { const dx = hx - c.x, dy = hy - c.y, d = Math.hypot(dx, dy) || 1, v = 260 + 900 * Math.max(0, 1 - d / 700); if (d < 26) { c.on = false; burst(2, c.x, c.y, { speed: 120, size: 2.4, life: 0.25, colors: GOLD }); continue; } c.vx = dx / d * v; c.vy = dy / d * v; }
        c.x += c.vx * dt; c.y += c.vy * dt;
      }
      for (const p of bits) if (p.life > 0) { p.life -= dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (const r of rings) r.life -= dt; for (const s of cuts) s.life -= dt; for (const s of stars) s.life -= dt; for (const s of scars) s.life -= dt;
      for (const s of haze) if (s.life > 0) { s.life -= dt; const k = Math.exp(-3 * dt); s.vx *= k; s.vy *= k; s.x += s.vx * dt; s.y += s.vy * dt; }
      for (const t of words) if (t.life > 0) { t.life -= dt; t.y -= 34 * dt; }
    },
    drawCoins(g) {
      for (const c of coins) if (c.on) { const w = 2 + 3.6 * Math.abs(Math.cos(c.t * 4)); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(c.x + 2, c.y + 5, 6, 3, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(c.x, c.y, w, 5.6, 0, 0, TAU); g.fillStyle = '#ffd166'; g.fill(); g.strokeStyle = '#7a4d10'; g.lineWidth = 1.6; g.stroke(); }
    },
    /* Karakterlerin altında: yerdeki yarıklar ve toz. */
    drawFloor(g) {
      for (const s of scars) if (s.life > 0) { const k = Math.min(1, s.life / s.full * 2); g.strokeStyle = `rgba(${s.color},${0.6 * k})`; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < s.n; i++) { const a = s[i], d = s.r * s[i + 6], b = a + s[i + 12]; g.moveTo(s.x + Math.cos(a) * 6, s.y + Math.sin(a) * 4); g.lineTo(s.x + Math.cos(b) * d * 0.5, s.y + Math.sin(b) * d * 0.42); g.lineTo(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.8); } g.stroke(); }
      for (const s of haze) if (s.life > 0) { const k = s.life / s.full; g.globalAlpha = 0.34 * k; g.fillStyle = s.color; g.beginPath(); g.arc(s.x, s.y, s.size * (1.7 - 0.7 * k), 0, TAU); g.fill(); } g.globalAlpha = 1;
    },
    draw(g, light) {
      if (light) g.globalCompositeOperation = 'lighter';
      for (const r of rings) if (r.life > 0) { const k = 1 - r.life / r.full; g.strokeStyle = `rgba(${r.color},${(1 - k) * 0.85})`; g.lineWidth = r.width * (1 - k) + 0.5; g.beginPath(); g.arc(r.x, r.y, r.from + (r.to - r.from) * (1 - (1 - k) ** 3), 0, TAU); g.stroke(); }
      for (const s of cuts) if (s.life > 0) { const k = s.life / s.full, q = 1 - k, len = s.len * (0.5 + 0.9 * q), w = s.wide * k, c = Math.cos(s.a), n = Math.sin(s.a); g.globalAlpha = Math.min(1, k * 1.8); for (const [f, col] of LAYERS) { g.fillStyle = col || s.color; g.beginPath(); g.moveTo(s.x - c * len, s.y - n * len); g.lineTo(s.x - n * w * f, s.y + c * w * f); g.lineTo(s.x + c * len, s.y + n * len); g.lineTo(s.x + n * w * f, s.y - c * w * f); g.closePath(); g.fill(); } }
      for (const s of stars) if (s.life > 0) { const k = s.life / s.full; g.globalAlpha = Math.min(1, k * 1.6); g.fillStyle = s.color; glint(g, s.x, s.y, s.r * (1.5 - 0.5 * k), s.a); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      for (const p of bits) if (p.life > 0) {
        const k = p.life / p.full;
        g.globalAlpha = Math.min(1, k * 1.6);
        if (p.line) { g.strokeStyle = p.color; g.lineWidth = p.size; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); g.stroke(); }
        else if (p.shape) { g.fillStyle = p.color; grainAt(g, p.shape, p.x, p.y, p.size * (0.45 + 0.55 * k), p.turn + p.whirl * (p.full - p.life)); }
        else { const s = p.size * (0.4 + 0.6 * k); g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, s, 0, TAU); g.fill(); }
      }
      g.globalAlpha = 1;
    },
    drawWords(g) {
      g.textAlign = 'center'; g.lineJoin = 'round';
      for (const t of words) if (t.life > 0) { const k = 1 - t.life / t.full, s = k < 0.12 ? 0.6 + k * 4 : 1; g.globalAlpha = Math.min(1, t.life / t.full * 2.4); g.font = `700 ${t.size * s}px Grenze, -apple-system, "Segoe UI", Roboto, sans-serif`; g.lineWidth = 5; g.strokeStyle = '#141017'; g.strokeText(t.text, t.x, t.y); g.fillStyle = t.color; g.fillText(t.text, t.x, t.y); }
      g.globalAlpha = 1;
    }
  };
}
