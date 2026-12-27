/* ============================================================================
 * renderer.js — Tüm Canvas çizimleri. Durumu yalnızca okur, değiştirmez.
 * ==========================================================================*/
import { ARENA_W, ARENA_H, SKINS, AI_TUNING, lungeLength } from './data.js';
import { game, player, camera, embers, skin, gfxProfile } from './state.js';

const TAU = Math.PI * 2;
const FROZEN_COL = '#74efff'; // Zaman Dondurma sürerken düşman, mermi ve tuzakların rengi

export const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let viewW = 1280, viewH = 720, dpr = 1;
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
}

function circle(x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0, r), 0, TAU); }

/* ==================== ZEMİN ==================== */
const TORCHES = [
  [180, 62], [680, 62], [1100, 62], [1520, 62], [2020, 62],
  [180, ARENA_H - 62], [1100, ARENA_H - 62], [2020, ARENA_H - 62]
];

function drawBackdrop() {
  const g = ctx.createRadialGradient(viewW * 0.5, viewH * 0.35, 40, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.85);
  g.addColorStop(0, '#3a2924'); g.addColorStop(0.6, '#1f1622'); g.addColorStop(1, '#0e0a12');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, viewW, viewH);
}

function drawGrid(from, step, inset) {
  for (let x = from; x < ARENA_W - inset; x += step) {
    ctx.beginPath(); ctx.moveTo(x, inset); ctx.lineTo(x, ARENA_H - inset); ctx.stroke();
  }
  for (let y = from; y < ARENA_H - inset; y += step) {
    ctx.beginPath(); ctx.moveTo(inset, y); ctx.lineTo(ARENA_W - inset, y); ctx.stroke();
  }
}

function drawArena(gp) {
  ctx.lineWidth = 2;
  if (game.isMirror) {
    ctx.fillStyle = '#12162b'; ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.strokeStyle = 'rgba(120,210,255,0.16)';
    drawGrid(80, 120, 0);
  } else {
    ctx.fillStyle = '#3a2e28'; ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.strokeStyle = 'rgba(0,0,0,0.24)';
    drawGrid(60, 110, 50);
    for (const [tx, ty] of TORCHES) {
      const g = ctx.createRadialGradient(tx, ty, 6, tx, ty, 135);
      g.addColorStop(0, 'rgba(255,175,65,0.36)'); g.addColorStop(1, 'rgba(255,110,20,0)');
      ctx.fillStyle = g; circle(tx, ty, 135); ctx.fill();
      ctx.fillStyle = '#ffb84d'; circle(tx, ty, 7); ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(245,196,81,0.45)'; ctx.lineWidth = 8;
  ctx.strokeRect(52, 52, ARENA_W - 104, ARENA_H - 104);

  ctx.fillStyle = 'rgba(255,195,90,0.55)';
  for (let i = 0; i < gp.embers; i++) { const em = embers[i]; circle(em.x, em.y, em.r); ctx.fill(); }
}

/* ==================== TUZAKLAR ==================== */
function drawHazards() {
  const frozen = game.freezeTimer > 0; // donmuş tuzak zararsızdır, buz rengi çizilir
  for (const h of game.hazards) {
    const col = frozen ? FROZEN_COL : h.col;
    if (h.kind === 'flame' || h.kind === 'laser') {
      ctx.fillStyle = h.warn > 0 && !frozen ? '#ff4646' : col;
      ctx.globalAlpha = h.warn > 0 ? 0.18 : 0.68;
      ctx.fillRect(54, h.y - 26, ARENA_W - 108, 52);
      ctx.globalAlpha = 1;
    } else if (h.kind === 'saw') {
      ctx.save();
      ctx.translate(h.x, h.y); ctx.rotate(h.rot);
      ctx.fillStyle = '#d0d7de'; ctx.strokeStyle = frozen ? FROZEN_COL : '#ff4b4b'; ctx.lineWidth = 3;
      circle(0, 0, h.r); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else {
      ctx.strokeStyle = col; ctx.lineWidth = h.kind === 'quake' ? 6 : 3;
      circle(h.x, h.y, h.r); ctx.stroke();
      if (h.warn <= 0 && h.kind !== 'quake') {
        ctx.fillStyle = col; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
      }
    }
  }
}

/* ==================== KARAKTERLER ==================== */
function drawWarrior(x, y, ang, walk, sk, swingOff = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha; ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath(); ctx.ellipse(0, 14, 18, 9, 0, 0, TAU); ctx.fill();
  if (sk.glow >= 7) {
    for (let i = 0; i < 3; i++) {
      const a = game.ambient * 3 + (i / 3) * TAU;
      ctx.fillStyle = i % 2 ? sk.fx2 : sk.fx;
      circle(Math.cos(a) * 28, Math.sin(a) * 28, 3.2); ctx.fill();
    }
  }
  const ca = ang + Math.PI, fl = Math.sin(game.ambient * 8 + walk) * 0.15;
  ctx.fillStyle = sk.cape;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(ca - 0.35 + fl) * 26, Math.sin(ca - 0.35 + fl) * 26);
  ctx.lineTo(Math.cos(ca + 0.35 + fl) * 26, Math.sin(ca + 0.35 + fl) * 26);
  ctx.closePath(); ctx.fill();
  const st = Math.sin(walk) * 5;
  ctx.fillStyle = '#241c1a';
  ctx.beginPath(); ctx.arc(-6, 10 + st, 5, 0, TAU); ctx.arc(6, 10 - st, 5, 0, TAU); ctx.fill();
  ctx.fillStyle = sk.body; circle(0, 0, 16); ctx.fill();
  ctx.strokeStyle = sk.trim; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#e8c4a2'; circle(0, -4, 8.5); ctx.fill();

  ctx.rotate(ang + swingOff);
  if (gfxProfile().glow && sk.glow >= 2) { ctx.shadowColor = sk.fx; ctx.shadowBlur = 8 + sk.glow * 2; }
  ctx.fillStyle = '#5c4028'; ctx.fillRect(10, -2.5, 8, 5);
  ctx.fillStyle = sk.blade;
  ctx.beginPath(); ctx.moveTo(18, -3.5); ctx.lineTo(54 + sk.glow * 1.5, 0); ctx.lineTo(18, 3.5);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawHpBar(x, y, w, ratio, col) {
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(x - w / 2, y, w, 5);
  ctx.fillStyle = col; ctx.fillRect(x - w / 2, y, w * Math.max(0, ratio), 5);
}

/* Atılgan nişan çizgisi ve boss sarsıntı alanı: vuruştan önce kaçış uyarısı. */
function drawTelegraph(en) {
  if (en.ai === 'dasher' && en.phase === 'windup') {
    const len = lungeLength(en) + en.r;
    ctx.save();
    ctx.translate(en.x, en.y); ctx.rotate(en.aim);
    ctx.fillStyle = en.phaseT <= AI_TUNING.dasher.lockAt ? 'rgba(255,90,70,0.42)' : 'rgba(255,90,70,0.20)';
    ctx.beginPath(); ctx.moveTo(0, -en.r * 0.7); ctx.lineTo(len, 0); ctx.lineTo(0, en.r * 0.7);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  } else if (en.ai === 'boss' && en.slamT > 0) {
    const t = AI_TUNING.boss, R = en.r + t.slamReach;
    ctx.fillStyle = 'rgba(255,120,40,0.16)'; circle(en.x, en.y, R); ctx.fill();
    ctx.strokeStyle = '#ff8c42'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,90,40,0.26)'; circle(en.x, en.y, R * (1 - en.slamT / t.slamWindup)); ctx.fill();
  }
}

function drawEnemy(en) {
  const lunging = en.ai === 'dasher' && en.phase === 'lunge';
  if (lunging) {
    ctx.fillStyle = en.col;
    for (let k = 1; k <= 3; k++) {
      ctx.globalAlpha = 0.34 - k * 0.08;
      circle(en.x - Math.cos(en.aim) * k * 16, en.y - Math.sin(en.aim) * k * 16, en.r - k * 1.5); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (en.ai === 'dasher' && en.phase === 'recover') ctx.globalAlpha = 0.72;
  ctx.fillStyle = en.flash > 0 ? '#fff' : (game.freezeTimer > 0 ? FROZEN_COL : en.col);
  circle(en.x, en.y, en.r); ctx.fill();
  ctx.strokeStyle = en.ai === 'boss' ? '#ffe89e' : 'rgba(0,0,0,0.5)';
  ctx.lineWidth = en.ai === 'boss' ? 4 : 2;
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (en.ai === 'tank') {
    /* Zırh plakası: oyuncuya dönük kalın yay */
    const a = Math.atan2(player.y - en.y, player.x - en.x);
    ctx.strokeStyle = 'rgba(214,226,240,0.85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(en.x, en.y, en.r + 3, a - 0.85, a + 0.85); ctx.stroke();
    ctx.lineCap = 'butt';
  }
  if (en.hp < en.maxHp || en.ai === 'boss') {
    drawHpBar(en.x, en.y - en.r - 12, Math.max(34, en.r * 2), en.hp / en.maxHp, '#e04848');
  }
}

/* ==================== EFEKTLER ==================== */
function drawBolts(gp) {
  if (!game.bolts.length) return;
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const b of game.bolts) {
    ctx.globalAlpha = Math.max(0, b.life / b.maxLife);
    ctx.beginPath();
    ctx.moveTo(b.pts[0][0], b.pts[0][1]);
    for (let i = 1; i < b.pts.length; i++) ctx.lineTo(b.pts[i][0], b.pts[i][1]);
    if (gp.glow) { ctx.shadowColor = b.col; ctx.shadowBlur = 14; }
    ctx.strokeStyle = b.col; ctx.lineWidth = 6; ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();
}

/* Kılıç kesiği: ana renkte kalın yay, ortasında kostümün ikinci renginde ince yay. */
function strokeSlash(c, x, y, r, from, to, width, col, col2) {
  c.beginPath(); c.arc(x, y, r, from, to);
  c.strokeStyle = col; c.lineWidth = width; c.stroke();
  if (!col2) return;
  c.shadowBlur = 0;
  c.strokeStyle = col2; c.lineWidth = width * 0.38; c.stroke();
}

function drawSlashes(gp) {
  for (const s of game.slashes) {
    ctx.save();
    ctx.translate(s.x, s.y);
    if (gp.glow && s.glow >= 2) { ctx.shadowColor = s.col; ctx.shadowBlur = 10 + s.glow * 2; }
    ctx.globalAlpha = (s.life / s.maxLife) * 0.88; ctx.lineCap = 'round';
    strokeSlash(ctx, 0, 0, s.reach * 0.82, s.angle - s.arc / 2, s.angle + s.arc / 2, 10 + s.glow * 1.5, s.col, s.col2);
    ctx.restore();
  }
}

function playerSwing() {
  if (player.spinT > 0) return game.ambient * 28;
  if (player.swingDur > 0) {
    const t = 1 - player.swingDur / 0.2;
    return (player.swingStart - player.angle) + (player.swingEnd - player.swingStart) * t;
  }
  return 0;
}

/* ==================== ANA ÇİZİM ==================== */
export function render() {
  if (sizeDirty || window.devicePixelRatio !== screenDpr) applySize();
  const gp = gfxProfile();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, viewW, viewH);
  drawBackdrop();

  const sc = Math.max(0.52, Math.min(1.12, Math.min(viewW / 1380, viewH / 780)));
  const sx = game.shakeT > 0 ? (Math.random() - 0.5) * game.shakeMag * 2 : 0;
  const sy = game.shakeT > 0 ? (Math.random() - 0.5) * game.shakeMag * 2 : 0;
  ctx.save();
  ctx.translate(viewW / 2 + sx, viewH / 2 + sy);
  ctx.scale(sc, sc);
  ctx.translate(-camera.x, -camera.y);

  drawArena(gp);
  drawHazards();

  ctx.strokeStyle = 'rgba(255,110,85,0.75)'; ctx.lineWidth = 2.5;
  for (const q of game.spawnQueue) { circle(q.x, q.y, 26); ctx.stroke(); }
  for (const en of game.enemies) drawTelegraph(en);
  for (const cl of game.clones) drawWarrior(cl.x, cl.y, game.ambient * 4, game.ambient * 10, skin(), 0, 0.52);
  for (const en of game.enemies) drawEnemy(en);

  const bot = game.mirrorBot;
  if (bot) {
    drawWarrior(bot.x, bot.y, bot.angle, bot.walk, SKINS[bot.skinId], 0, bot.flash > 0 ? 0.5 : 1);
    drawHpBar(bot.x, bot.y - 30, 56, bot.hp / bot.maxHp, '#b06cff');
  }
  if (game.mode === 'playing' || game.mode === 'mirror' || game.mode === 'paused') {
    drawWarrior(player.x, player.y, player.angle, player.walk, skin(), playerSwing(), player.invuln > 0 ? 0.65 : 1);
  }

  drawSlashes(gp);
  drawBolts(gp);
  const frozen = game.freezeTimer > 0;
  for (const p of game.projectiles) { ctx.fillStyle = frozen && !p.fromPlayer ? FROZEN_COL : p.col; circle(p.x, p.y, p.r); ctx.fill(); }
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.col; circle(p.x, p.y, p.r); ctx.fill();
  }
  ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center';
  for (const f of game.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.6));
    ctx.fillStyle = f.col; ctx.fillText(f.txt, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

/* Kostüm kartındaki küçük önizleme */
export function drawSkinPreview(cvs, sk) {
  cvs.width = 240; cvs.height = 86;
  const c = cvs.getContext('2d');
  c.fillStyle = '#140e1c'; c.fillRect(0, 0, 240, 86);
  strokeSlash(c, 120, 46, 32, -1.1, 1.1, 6 + sk.glow * 0.5, sk.fx, sk.fx2);
}
