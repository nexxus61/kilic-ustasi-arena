/* ============================================================================
 * renderer.js — Savaş sahnesinin çizimi: kamera, zemin, katman sırası, yazılar.
 * Karakter, rakip, tuzak ve efekt çizimleri draw-*.js ile fx.js'tedir. Durumu yalnızca okur.
 * ==========================================================================*/
import { ARENA_W, ARENA_H } from './data.js';
import { KITS } from './costumes.js';
import { game, player, camera, embers, save, skin, skinLevel, gfxProfile } from './state.js';
import { TAU, INK, TINT, glow, disc, dropSprites } from './draw-kit.js';
import { drawBolt } from './fx.js';
import { drawHero, drawSlash, GHOST } from './draw-hero.js';
import { drawEnemy, drawTelegraph, bar, FLASH_FLOOR } from './draw-enemy.js';
import { drawHazard, drawProjectile } from './draw-hazard.js';

export const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let viewW = 1280, viewH = 720, dpr = 1, zoom = 1, backdrop = null;
let sizeDirty = true, screenDpr = 0;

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
  backdrop = ctx.createRadialGradient(viewW * 0.5, viewH * 0.35, 40, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.85);
  backdrop.addColorStop(0, '#3a2924'); backdrop.addColorStop(0.6, '#1f1622'); backdrop.addColorStop(1, '#0e0a12');
  dropSprites();
}

/* Çizim modüllerine verilen ortak bağlam; her karede aynı nesne doldurulur.
 * res: karakter parçasının hazır görüntüsü ekrandaki boyutuna en yakın tam çözünürlükten alınır. */
const view = {
  t: 0, px: 0, py: 0, frozen: false, rich: true, span: [0, ARENA_W], top: 0, bottom: ARENA_H,
  res: scale => Math.max(2, Math.min(7, Math.ceil(scale * zoom * dpr)))
};
const onScreen = (o, pad) => o.x > view.span[0] - pad && o.x < view.span[1] + pad && o.y > view.top - pad && o.y < view.bottom + pad;

/* ==================== ZEMİN ==================== */
const TORCHES = [
  [180, 62], [680, 62], [1100, 62], [1520, 62], [2020, 62],
  [180, ARENA_H - 62], [1100, ARENA_H - 62], [2020, ARENA_H - 62]
].map(([x, y]) => ({ x, y }));
function gridPath(from, step, inset) {
  const p = new Path2D();
  for (let x = from; x < ARENA_W - inset; x += step) { p.moveTo(x, inset); p.lineTo(x, ARENA_H - inset); }
  for (let y = from; y < ARENA_H - inset; y += step) { p.moveTo(inset, y); p.lineTo(ARENA_W - inset, y); }
  return p;
}
const STONE_GRID = gridPath(60, 110, 50), MIRROR_GRID = gridPath(80, 120, 0);

function drawArena(gp) {
  ctx.lineWidth = 2;
  if (game.isMirror) {
    ctx.fillStyle = '#12162b'; ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.strokeStyle = 'rgba(120,210,255,0.16)'; ctx.stroke(MIRROR_GRID);
  } else {
    ctx.fillStyle = '#3a2e28'; ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.strokeStyle = 'rgba(0,0,0,0.24)'; ctx.stroke(STONE_GRID);
    for (const torch of TORCHES) {
      if (!onScreen(torch, 170)) continue;
      const { x, y } = torch;
      ctx.globalAlpha = 0.34 + 0.05 * Math.sin(game.ambient * 7 + x);
      glow(ctx, x, y, 170, '#ff9a3c');
      ctx.globalAlpha = 1; disc(ctx, x, y, 7, '#ffb84d');
    }
  }
  ctx.strokeStyle = 'rgba(245,196,81,0.45)'; ctx.lineWidth = 8;
  ctx.strokeRect(52, 52, ARENA_W - 104, ARENA_H - 104);

  ctx.fillStyle = 'rgba(255,195,90,0.55)'; ctx.beginPath();
  for (let i = 0; i < gp.embers; i++) { const em = embers[i]; ctx.moveTo(em.x + em.r, em.y); ctx.arc(em.x, em.y, em.r, 0, TAU); }
  ctx.fill();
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
  setPose(player, player.angle, player.walk, player.move, save.skinId, skinLevel(), alpha);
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

function drawMirrorBot(bot) {
  const x = bot.x + bot.kx, y = bot.y + bot.ky, tint = bot.flash > FLASH_FLOOR ? TINT.flash : view.frozen ? TINT.frozen : TINT.none;
  if (view.rich) { ctx.globalAlpha = 0.45; glow(ctx, x, y, 66, '#8b5cf6'); ctx.globalAlpha = 1; } // ayna olduğu her kostümde belli olsun
  setPose(bot, bot.angle, bot.walk, bot.move, bot.skinId, bot.skinLv, 1); pose.x = x; pose.y = y;
  if (bot.swing > 0) { pose.swinging = true; pose.swing = bot.swingDir * (0.75 - bot.swing / 0.2 * 1.5); }
  drawHero(ctx, pose, view.res(1.22), view.rich, tint);
  bar(ctx, bot.x, bot.y - 66, 64, 7, bot.hp / bot.maxHp, '#b06cff');
}

/* Aşağıdaki karakter öndedir: rakipler ve oyuncu ayak hizasına göre çizilir. Dizi yeniden kullanılır. */
const order = [], byFeet = (a, b) => a.y + a.r - b.y - b.r;
function drawFighters() {
  order.length = 0;
  for (const en of game.enemies) if (onScreen(en, 150)) order.push(en);
  if (game.mirrorBot) order.push(game.mirrorBot);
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
  const gp = gfxProfile();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = backdrop; ctx.fillRect(0, 0, viewW, viewH);

  /* Sarsıntı süresi bittikçe söner; ani kesilmez. */
  const k = game.shakeT > 0 && save.shakeOn ? game.shakeMag * game.shakeT / game.shakeDur * 1.3 : 0;
  const halfW = viewW / 2 / zoom, halfH = viewH / 2 / zoom;
  view.t = game.ambient; view.px = player.x; view.py = player.y; view.frozen = game.freezeTimer > 0; view.rich = gp.glow;
  view.span[0] = camera.x - halfW - 20; view.span[1] = camera.x + halfW + 20;
  view.top = camera.y - halfH; view.bottom = camera.y + halfH;

  ctx.save();
  ctx.translate(viewW / 2 + (Math.random() - 0.5) * k * 2, viewH / 2 + (Math.random() - 0.5) * k * 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camera.x, -camera.y);

  drawArena(gp);
  for (const h of game.hazards) drawHazard(ctx, h, view);
  for (const q of game.spawnQueue) { // doğacağı yer: kapanan halka
    const u = Math.max(0, Math.min(1, q.t / 1.4));
    disc(ctx, q.x, q.y, 10 + u * 22, null, 'rgba(255,110,85,0.8)', 3); disc(ctx, q.x, q.y, 8 * (1 - u) + 2, 'rgba(255,110,85,0.5)');
  }
  for (const en of game.enemies) drawTelegraph(ctx, en, view);
  for (const cl of game.clones) drawHero(ctx, setPose(cl, cl.angle, view.t * 13, 1, save.skinId, 1, 0.55), view.res(1.22), false, TINT.none, true);
  drawFighters();
  for (const s of game.slashes) drawSlash(ctx, s, view.t, view.rich);
  for (const b of game.bolts) drawBolt(ctx, b, view.rich);
  for (const p of game.projectiles) if (onScreen(p, 60)) drawProjectile(ctx, p, view);
  game.fx.draw(ctx, view.rich);
  drawFloats();
  ctx.restore();
}
