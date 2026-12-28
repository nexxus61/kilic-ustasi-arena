/* ============================================================================
 * renderer.js — Savaş sahnesinin çizimi: kamera, katman sırası, yazılar.
 * Arena, karakter, rakip, tuzak ve efekt çizimleri draw-*.js ile fx.js'tedir. Durumu yalnızca okur.
 * ==========================================================================*/
import { ARENA_W, ARENA_H, arenaAt, clashWindow } from './data.js';
import { KITS } from './costumes.js';
import { game, player, camera, embers, save, skin, skinLevel, gfxProfile } from './state.js';
import { INK, TINT, WARN_EDGE, glow, disc, ink, dropSprites } from './draw-kit.js';
import { drawBolt } from './fx.js';
import { MIRROR_THEME, themeOf, prepareFloor, floorCovers, drawFloor, drawLamps, drawMotes } from './draw-arena.js';
import { drawHero, drawSlash, GHOST } from './draw-hero.js';
import { drawEnemy, drawTelegraph, FLASH_FLOOR } from './draw-enemy.js';
import { drawDuelGround, drawDuelOver, drawDuelPlate } from './draw-mirror.js';
import { drawHazard, drawProjectile } from './draw-hazard.js';

export const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let viewW = 1280, viewH = 720, dpr = 1, zoom = 1, backdrop = null;
let sizeDirty = true, screenDpr = 0, theme = -1;

/* Boyut bir sonraki çizimin başında uygulanır: tuval boşaldığı kare ekrana yansımaz. */
export function resize() { sizeDirty = true; }
/* CSS kutusunu izler: döndürme ve adres çubuğu değişimi 'resize' olayının zamanlamasına bağlı kalmaz. */
new ResizeObserver(resize).observe(canvas);

function applySize() {
  sizeDirty = false;
  screenDpr = window.devicePixelRatio || 1;
  dpr = Math.min(screenDpr, gfxProfile().maxDpr);
  /* Pencere değil tuvalin gerçek kutusu ölçülür; aksi hâlde görüntü esner. */
  viewW = canvas.clientWidth || window.innerWidth || 800;
  viewH = canvas.clientHeight || window.innerHeight || 500;
  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);
  zoom = Math.max(0.52, Math.min(1.12, Math.min(viewW / 1380, viewH / 780)));
  dropSprites();
  dressArena();
}
/* Temaya bağlı hazırlık: arenanın dışındaki fon ve zemin önbelleği. Yalnızca boyut veya tema değişince çalışır. */
function dressArena() {
  theme = currentTheme();
  const [inner, mid, outer] = themeOf(theme).back;
  backdrop = ctx.createRadialGradient(viewW * 0.5, viewH * 0.35, 40, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.85);
  backdrop.addColorStop(0, inner); backdrop.addColorStop(0.6, mid); backdrop.addColorStop(1, outer);
  prepareFloor(theme, zoom * dpr);
}
const currentTheme = () => (game.isMirror ? MIRROR_THEME : arenaAt(game.stage));

/* Çizim modüllerine verilen ortak bağlam; her karede aynı nesne doldurulur.
 * res: karakter parçasının hazır görüntüsü ekrandaki boyutuna en yakın tam çözünürlükten alınır.
 * edge: ekrandaki 1 pikselin oyun birimi karşılığı (uyarı kenarları her ekranda aynı kalınlıkta görünsün). */
const view = {
  t: 0, px: 0, py: 0, frozen: false, rich: true, edge: 1, zoom: 1, clash: 0, span: [0, ARENA_W], top: 0, bottom: ARENA_H,
  res: scale => Math.max(2, Math.min(7, Math.ceil(scale * zoom * dpr)))
};
const onScreen = (o, pad) => o.x > view.span[0] - pad && o.x < view.span[1] + pad && o.y > view.top - pad && o.y < view.bottom + pad;

/* Nokta, ekranda görünen alanın içinde mi? pad eksiyse kenardan o kadar içeride olmalı. game.js atış kararında kullanır. */
export function inView(o, pad = 0) {
  return Math.abs(o.x - camera.x) <= viewW / 2 / zoom + pad && Math.abs(o.y - camera.y) <= viewH / 2 / zoom + pad;
}

/* ==================== KARAKTERLER ==================== */
/* drawHero'ya verilen nesne yeniden kullanılır. */
const pose = { x: 0, y: 0, angle: 0, swing: 0, swinging: false, walk: 0, move: 0, id: 0, lv: 1, alpha: 1, t: 0 };
function setPose(o, angle, walk, move, id, lv, alpha) {
  pose.x = o.x; pose.y = o.y; pose.angle = angle; pose.walk = walk; pose.move = move; pose.id = id; pose.lv = lv; pose.alpha = alpha;
  pose.swing = 0; pose.swinging = false; pose.t = view.t;
  return pose;
}

function poseSwing(alpha) {
  setPose(player, player.angle, player.walk, player.move, skin().id, skinLevel(), alpha);
  if (player.spinT > 0) { pose.swinging = true; pose.swing = view.t * 28; }
  else if (player.swingDur > 0) {
    const t = 1 - player.swingDur / 0.2;
    pose.swinging = true; pose.swing = (player.swingStart - player.angle) + (player.swingEnd - player.swingStart) * t;
  }
}
function drawPlayer() {
  const lv = skinLevel(), sk = skin(), res = view.res(1.22);
  for (const g of game.ghosts) if (g.life > 0) drawHero(ctx, setPose(g, g.angle, g.walk, 1, sk.id, lv, g.life / 0.3 * 0.55), res, false, GHOST, true);
  poseSwing(player.invuln > 0 ? 0.65 : 1);
  if (player.shadowT > 0 && view.rich) { ctx.globalAlpha = 0.5 + 0.3 * Math.sin(view.t * 16); glow(ctx, player.x, player.y, 62, '#ff4fd8'); ctx.globalAlpha = 1; }
  drawHero(ctx, pose, res, view.rich);
  drawCharge(sk);
}
/* Ayakların altındaki noktalar: yeteneğin dolmasına kaç isabet kaldı. */
function drawCharge(sk) {
  const need = KITS[sk.id].every;
  if (!need) return;
  for (let i = 0; i < need; i++) disc(ctx, player.x + (i - (need - 1) / 2) * 9, player.y + 34, 3, i < player.charge ? sk.fx : 'rgba(0,0,0,0.5)', INK, 1.2);
}

function poseMirror(bot) {
  setPose(bot, bot.angle, bot.walk, bot.move, bot.skinId, bot.skinLv, 1); pose.x += bot.kx; pose.y += bot.ky;
  const side = bot.swingDir;
  if (bot.spinT > 0) { pose.swinging = true; pose.swing = view.t * 28; }
  else if (bot.swing > 0) { pose.angle = bot.aim; pose.swinging = true; pose.swing = side * (0.95 - bot.swing / 0.2 * 1.9); }
  else if (bot.st === 'wind' && !view.frozen) { // hazırlık: kılıç geriye gerilir, son anda titrer
    const w = 1 - Math.max(0, bot.t) / bot.warn;
    pose.swinging = true; pose.swing = bot.kind === 'spin' ? view.t * (6 + w * 16) : side * (1.1 + w * 0.9 + (w > 0.75 ? Math.sin(view.t * 60) * 0.06 : 0));
  }
}
const fading = () => Math.min(1, game.victoryT * 1.4);
function drawMirrorBot(bot) {
  const tint = bot.flash > FLASH_FLOOR ? TINT.flash : view.frozen ? TINT.frozen : TINT.shadow, res = view.res(1.22);
  poseMirror(bot);
  const { x, y } = pose, charged = bot.shadowT > 0;
  if (view.rich) { ctx.globalAlpha = (charged ? 0.8 : 0.5) * (bot.hp > 0 ? 1 : fading()); glow(ctx, x, y, charged ? 78 : 66, charged ? '#ff4fd8' : '#8b5cf6'); ctx.globalAlpha = 1; } // ayna olduğu her kostümde belli olsun
  if (bot.inv > 0) pose.alpha = 0.55; // atılırken dokunulmaz
  if (bot.hp <= 0) pose.alpha = fading(); // zafer nefesinde dağılır
  drawHero(ctx, pose, res, view.rich, tint);
  if (bot.st === 'stag') for (let i = 0; i < 3; i++) { const a = view.t * 6 + i * 2.1; disc(ctx, x + Math.cos(a) * 15, y - 44 + Math.sin(a) * 4.5, 2.6, '#ffe066', INK, 1.1); }
}
/* Ayna arenasının cam zemini: iki dövüşçünün soluk yansıması. */
function drawReflections() {
  for (const o of [game.mirrorBot, player]) {
    const bot = o !== player;
    if (bot && o.hp <= 0) continue;
    if (bot) poseMirror(o); else poseSwing(1);
    pose.alpha = 0.16;
    ctx.save(); ctx.translate(0, 2 * (pose.y + 24)); ctx.scale(1, -1);
    drawHero(ctx, pose, view.res(1.22), false, bot ? TINT.shadow : TINT.none, true);
    ctx.restore();
  }
}

/* Aşağıdaki karakter öndedir: rakipler ve oyuncu ayak hizasına göre çizilir. Dizi yeniden kullanılır. */
const order = [], byFeet = (a, b) => a.y + a.r - b.y - b.r;
function drawFighters() {
  order.length = 0;
  for (const en of game.enemies) if (onScreen(en, 150)) order.push(en);
  const bot = game.mirrorBot;
  if (bot && (bot.hp > 0 || game.victoryT > 0)) order.push(bot);
  if (game.mode === 'playing' || game.mode === 'mirror' || game.mode === 'paused' || game.mode === 'intro') order.push(player);
  order.sort(byFeet);
  let drawn = false, covered = false;
  for (const o of order) {
    if (o === player) { drawPlayer(); drawn = true; continue; }
    if (o === game.mirrorBot) drawMirrorBot(o); else drawEnemy(ctx, o, view);
    if (drawn && Math.hypot(o.x - player.x, o.y - player.y) < o.r * 1.7 + player.r) covered = true;
  }
  /* Oyuncu kalabalığın arkasında kaldıysa yarı saydam olarak öne de çizilir: yeri hiç kaybolmaz. */
  if (covered) { poseSwing(0.5); drawHero(ctx, pose, view.res(1.22), false, TINT.none, true); }
}

/* ==================== EKRAN DIŞI UYARISI ==================== */
/* Ekranın dışından oyuncuya gelen mermi: geleceği kenarda kısa kırmızı ok. Yaklaştıkça belirginleşir. */
const INCOMING = { time: 2.6, miss: 90, inset: 26, max: 6 }; // kaç sn önceden, yolun oyuncuya en çok ne kadar uzağı, kenar payı, en çok ok
function drawIncoming() {
  if (view.frozen) return;
  const halfW = viewW / 2 / zoom, halfH = viewH / 2 / zoom, inset = INCOMING.inset / zoom, size = view.edge * 1.15;
  let shown = 0;
  for (const p of game.projectiles) {
    if (p.fromPlayer || inView(p, p.r)) continue;
    const dx = player.x - p.x, dy = player.y - p.y, v2 = p.vx * p.vx + p.vy * p.vy, t = (dx * p.vx + dy * p.vy) / v2;
    if (t <= 0 || t > INCOMING.time || Math.hypot(dx - p.vx * t, dy - p.vy * t) > INCOMING.miss) continue;
    /* Kameradan mermiye giden doğrunun ekran kenarını kestiği yer. */
    const ox = p.x - camera.x, oy = p.y - camera.y, k = Math.min((halfW - inset) / Math.abs(ox || 1), (halfH - inset) / Math.abs(oy || 1));
    ctx.save();
    ctx.translate(camera.x + ox * k, camera.y + oy * k); ctx.rotate(Math.atan2(p.vy, p.vx)); ctx.scale(size, size);
    ctx.globalAlpha = 0.6 + 0.4 * (1 - t / INCOMING.time);
    ink(ctx, 'M-20,-6 L0,-6 L0,-15 L19,0 L0,15 L0,6 L-20,6 Z', '#ff3b2a', WARN_EDGE, 2.4);
    ctx.restore();
    if (++shown >= INCOMING.max) return;
  }
}

/* ==================== YAZILAR ==================== */
function drawFloats() {
  ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK;
  for (const big of [false, true]) { // yazı tipi karede en çok iki kez değişir
    ctx.font = big ? '900 21px sans-serif' : '900 14px sans-serif'; ctx.lineWidth = big ? 4.5 : 3;
    for (const f of game.floats) {
      if (f.big !== big) continue;
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.8));
      ctx.fillStyle = f.col; ctx.strokeText(f.txt, f.x, f.y); ctx.fillText(f.txt, f.x, f.y);
    }
  }
  ctx.globalAlpha = 1;
}

/* ==================== ANA ÇİZİM ==================== */
export function render() {
  if (sizeDirty || window.devicePixelRatio !== screenDpr) applySize();
  else if (theme !== currentTheme()) dressArena();
  const gp = gfxProfile();
  /* Sarsıntı süresi bittikçe söner; ani kesilmez. */
  const k = game.shakeT > 0 && save.shakeOn ? game.shakeMag * game.shakeT / game.shakeDur * 1.3 : 0;
  const halfW = viewW / 2 / zoom, halfH = viewH / 2 / zoom;
  view.t = game.ambient; view.px = player.x; view.py = player.y; view.frozen = game.freezeTimer > 0; view.rich = gp.glow;
  view.edge = 1 / zoom; view.zoom = zoom; view.clash = clashWindow(player.touch);
  view.span[0] = camera.x - halfW - 20; view.span[1] = camera.x + halfW + 20;
  view.top = camera.y - halfH; view.bottom = camera.y + halfH;

  /* Sahnenin başlangıcı tam piksele oturur: bire bir kopyalanan zemin ile üstündekiler birbirine göre titremez. */
  const s = zoom * dpr, vw = canvas.width, vh = canvas.height;
  const ox = Math.round(vw / 2 + (Math.random() - 0.5) * k * 2 * dpr - camera.x * s), oy = Math.round(vh / 2 + (Math.random() - 0.5) * k * 2 * dpr - camera.y * s);
  ctx.globalAlpha = 1;
  if (!floorCovers(ox, oy, s, vw, vh)) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = backdrop; ctx.fillRect(0, 0, viewW, viewH); }

  ctx.save();
  ctx.setTransform(s, 0, 0, s, ox, oy);
  drawFloor(ctx, ox, oy, vw, vh);
  drawLamps(ctx, game.ambient, onScreen);
  drawMotes(ctx, embers, gp.embers);
  const bot = game.mirrorBot;
  if (bot) { if (view.rich) drawReflections(); drawDuelGround(ctx, bot, view); }
  for (const h of game.hazards) drawHazard(ctx, h, view);
  for (const q of game.spawnQueue) { // doğacağı yer: kapanan halka
    const u = Math.max(0, Math.min(1, q.t / 1.4));
    disc(ctx, q.x, q.y, 10 + u * 22, null, 'rgba(255,110,85,0.8)', 3); disc(ctx, q.x, q.y, 8 * (1 - u) + 2, 'rgba(255,110,85,0.5)');
  }
  for (const en of game.enemies) drawTelegraph(ctx, en, view);
  for (const cl of game.clones) drawHero(ctx, setPose(cl, cl.angle, view.t * 13, 1, skin().id, 1, 0.55), view.res(1.22), false, TINT.none, true);
  drawFighters();
  if (bot) { drawDuelOver(ctx, bot, player, view); if (bot.hp > 0) drawDuelPlate(ctx, bot, view); }
  for (const s of game.slashes) drawSlash(ctx, s, view.t, view.rich);
  for (const b of game.bolts) drawBolt(ctx, b, view.rich);
  for (const p of game.projectiles) if (onScreen(p, 60)) drawProjectile(ctx, p, view);
  game.fx.draw(ctx, view.rich);
  drawIncoming();
  drawFloats();
  ctx.restore();
}
