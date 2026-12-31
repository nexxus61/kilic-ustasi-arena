/* ============================================================================
 * scene.js — Bir karenin çizimi. Dünyayı yalnızca okur; iki adım arasını yumuşatır ki 120 Hz ekranda da akıcı görünsün.
 * Kalite seviyesi yalnızca buradaki süsleri değiştirir: yakınlık, uyarılar ve karakterler her seviyede aynıdır.
 * ==========================================================================*/
import { TAU, clamp } from '../core/geometry.js';
import { RULES } from '../core/mastery.js';
import { GUISE } from '../core/costumes.js';
import { createCamera } from './camera.js';
import { sharpen } from './kit.js';
import { WHOLE, floorScale, paintArena } from './arena.js';
import { drawArrow, drawBars, drawEcho, drawShell, drawEnemy, drawHero, drawSlash } from './figures.js';
import { drawSpawn, drawWarning } from './warnings.js';
import { drawSeals, drawTraps } from './snares.js';
import { drawFields, drawSign, drawTags } from './auras.js';
import { drawTrait } from './badges.js';
import { drawOmen, drawReady, drawSurge } from './surges.js';
import { createEffects } from './effects.js';
import { shakeOf } from './reactions.js';

const GHOSTS = 5, PLAIN = Object.freeze({});

/* calm: hareketi azalt • steady(): sarsıntı kapalı mı • view: kısa kenarda görünen uzaklık • focus: kamera kahramanı değil bu noktayı gösterir • floor(): zeminin giysisi (arena.js → paintArena) */
export function createScene(canvas, { calm = false, steady = () => calm, view, focus = null, floor: dressOf = () => PLAIN } = {}) {
  const g = canvas.getContext('2d', { alpha: false }), camera = createCamera(view), fx = createEffects();
  const ghosts = Array.from({ length: GHOSTS }, () => ({ life: 0, x: 0, y: 0, face: 0 }));
  let floor = null, floorKey = '', stretch = 1, area = WHOLE, ratio = 1, profile = null, edge = null, clock = 0, order = [], ghostT = 0, ng = 0, hurt = 0, snap = true;
  const echo = {}, echoKit = {};
  const at = (o, k) => { o.dx_ = o.px + (o.x - o.px) * k; o.dy_ = o.py + (o.y - o.py) * k; };

  /* Ekran kenarı kararması: bir kez çizilir, renge göre saydamlığı değişir. */
  function paintEdge() {
    const c = document.createElement('canvas'), e = c.getContext('2d'); c.width = c.height = 128;
    const v = e.createRadialGradient(64, 64, 34, 64, 64, 88); v.addColorStop(0, 'rgba(255,30,20,0)'); v.addColorStop(1, 'rgba(255,30,20,1)'); e.fillStyle = v; e.fillRect(0, 0, 128, 128);
    return c;
  }
  return {
    camera,
    /* w, h: CSS pikseli • inset: HUD ve düğmelerin payı • next: tuval pikseli / CSS pikseli */
    resize(w, h, inset, next, quality) {
      ratio = next; profile = quality; snap = true;
      canvas.width = Math.max(1, Math.round(w * ratio)); canvas.height = Math.max(1, Math.round(h * ratio));
      camera.resize(w, h, inset); fx.setQuality(profile);
      if (focus) { camera.follow(focus.x, focus.y, 0, 0, -1); area = camera.sight(); }
      const scale = camera.scale * ratio, dress = dressOf(), key = `${scale.toFixed(4)}${profile.trim}${dress.ayna ? 'ayna' : ''}${dress.amblem || ''}${dress.cag || 1}${focus ? [area.x, area.y, area.w, area.h] : ''}`;
      if (key !== floorKey) { if (floor) floor.width = floor.height = 1; stretch = scale / floorScale(scale, area); floor = paintArena(scale / stretch, profile.trim, area, dress); floorKey = key; } // eskisi önce bırakılır
      edge ||= paintEdge();
    },
    restyle(quality) { profile = quality; fx.setQuality(quality); }, // savaş sırasında yalnızca efektler iner
    release() { canvas.width = canvas.height = 1; if (floor) floor.width = floor.height = 1; }, // iOS bırakılan tuvalin belleğini geç verir
    snap() { snap = true; }, // kamera sonraki karede yumuşatmadan yerine geçer
    react(e) { fx.react(e); if (!steady()) camera.shake = Math.min(1, camera.shake + shakeOf(e)); if (e.type === 'yara') hurt = 1; },
    /* k: son iki adım arasındaki yer (0–1) • dt: ekranda geçen süre */
    draw(w, k, dt) {
      const h = w.hero, scale = camera.scale * ratio;
      clock += dt; sharpen(scale); hurt = Math.max(0, hurt - dt * 2.2);
      at(h, k); fx.wear(h.kit.style); fx.step(dt, h.dx_, h.dy_); for (const e of w.enemies) at(e, k); for (const a of w.arrows) at(a, k);
      if (!focus) camera.follow(h.dx_, h.dy_, h.vx, h.vy, snap ? -1 : dt); snap = false;
      const ox = Math.round(camera.left() * ratio), oy = Math.round(camera.top() * ratio); // tam piksel: zemin bulanıklaşmaz
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#0d0a11'; g.fillRect(0, 0, canvas.width, canvas.height);
      const left = ox + Math.round(area.x * scale), top = oy + Math.round(area.y * scale); if (stretch === 1) g.drawImage(floor, left, top); else g.drawImage(floor, left, top, floor.width * stretch, floor.height * stretch);
      g.setTransform(scale, 0, 0, scale, ox, oy);

      drawTraps(g, w, profile, clock); drawFields(g, w, profile, clock); drawSeals(g, w);
      drawOmen(g, h, h.dx_, h.dy_);
      for (const e of w.enemies) { drawSpawn(g, e); drawWarning(g, w, e); drawSign(g, e, e.dx_, e.dy_); }
      fx.drawCoins(g); trail(h, dt);
      if (h.act === 'spin' && h.t < h.kit.spin.windup) { g.strokeStyle = 'rgba(150,220,255,0.55)'; g.lineWidth = 2.5; g.beginPath(); g.arc(h.dx_, h.dy_, h.kit.has.girdap ? RULES.pull.range + (h.kit.spin.reach - RULES.pull.range) * h.t / h.kit.spin.windup : h.kit.spin.reach * (0.5 + 0.5 * h.t / h.kit.spin.windup), 0, TAU); g.stroke(); }
      order.length = 0; for (const e of w.enemies) order.push(e); order.push(h);
      order.sort((a, b) => a.dy_ - b.dy_);
      if (h.act === 'ulti' && h.kit.golge) partner(h);
      for (const o of order) if (o !== h) drawEnemy(g, o, o.dx_, o.dy_, profile.trim, clock, h.kit); else if (h.hp > 0 || w.phaseT < 0.9) { if (h.hp <= 0) g.globalAlpha = 1 - w.phaseT / 0.9; else if (h.safe > 0 && h.act !== 'dash' && Math.floor(clock * 16) % 2) g.globalAlpha = 0.55; drawHero(g, h, h.dx_, h.dy_, profile.trim, w.phase === 'resim' && !calm ? clock : 0); g.globalAlpha = 1; }
      if (h.shield > 0.5 && h.hp > 0) { const s = Math.min(1, h.shield / (h.hpMax * 0.12)); g.beginPath(); g.arc(h.dx_, h.dy_, 34, -Math.PI / 2, -Math.PI / 2 + TAU * s); g.strokeStyle = 'rgba(124,196,255,0.9)'; g.lineWidth = 3.5; g.stroke(); }
      if (h.rhythm > 0 && h.hp > 0) { const s = h.rhythm / RULES.rhythm.max * 1.25; g.beginPath(); g.arc(h.dx_, h.dy_, 34, Math.PI / 2 - s, Math.PI / 2 + s); g.strokeStyle = 'rgba(255,209,102,0.85)'; g.lineWidth = 3.5; g.stroke(); }
      if (h.riposte > 0) { g.beginPath(); g.arc(h.dx_, h.dy_, 27 + 2 * Math.sin(clock * 14), 0, TAU); g.strokeStyle = 'rgba(255,240,190,0.8)'; g.lineWidth = 2; g.stroke(); }
      if (h.guise > 0 && h.kit.costume?.id === 'gece') { g.beginPath(); g.arc(h.dx_, h.dy_, 30, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, h.guise / GUISE.gece.time)); g.strokeStyle = 'rgba(127,212,255,0.8)'; g.lineWidth = 2.5; g.stroke(); }
      drawReady(g, h, h.dx_, h.dy_, clock); drawSlash(g, h, h.dx_, h.dy_); drawSurge(g, h, h.dx_, h.dy_, profile); for (const e of w.enemies) { drawEcho(g, e, e.dx_, e.dy_); drawShell(g, e, e.dx_, e.dy_); }
      for (const a of w.arrows) drawArrow(g, a, a.dx_, a.dy_);
      fx.draw(g, profile.light);
      for (const e of w.enemies) { drawTags(g, e, e.dx_, e.dy_, profile, clock); drawTrait(g, e, e.dx_, e.dy_); drawBars(g, e, e.dx_, e.dy_); }
      fx.drawWords(g);

      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      pointers(w);
      if (w.slow > 0) { g.fillStyle = `rgba(60,130,220,${Math.min(0.16, w.slow * 0.5)})`; g.fillRect(0, 0, camera.w, camera.h); }
      const low = h.hp > 0 && h.hp < h.hpMax * 0.3 ? 0.22 + (calm ? 0 : 0.1 * Math.sin(clock * 5)) : 0, red = Math.max(low, hurt * 0.36);
      if (red > 0) { g.globalAlpha = red; g.drawImage(edge, 0, 0, camera.w, camera.h); g.globalAlpha = 1; }
    }
  };

  /* Yemin'in gölgesi: ulti sürerken ortak yanında aynı hamleyi yapar. Yalnızca görüntüdür. */
  function partner(h) {
    Object.assign(echo, h); Object.assign(echo.kit = echoKit, h.kit); echoKit.kahraman = h.kit.golge; echoKit.kitap = 1; const side = Math.min(1, h.t * 6) * 52;
    g.globalAlpha = 0.5; drawHero(g, echo, h.dx_ - Math.sin(h.aim) * side, h.dy_ + Math.cos(h.aim) * side, false, 0); g.globalAlpha = 1;
  }
  /* ATIL'ın ardında kalan gölgeler. */
  function trail(h, dt) {
    ghostT -= dt;
    if (h.act === 'dash' && ghostT <= 0) { ghostT = 0.035; Object.assign(ghosts[ng = (ng + 1) % GHOSTS], { life: 0.2, x: h.dx_, y: h.dy_, face: h.face }); }
    for (const s of ghosts) if (s.life > 0) { s.life -= dt; g.globalAlpha = Math.max(0, s.life / 0.2 * 0.4); g.fillStyle = '#9fd0ff'; g.beginPath(); g.ellipse(s.x, s.y + 1, 12, 18, 0, 0, TAU); g.moveTo(s.x + 12, s.y - 24); g.arc(s.x, s.y - 24, 12, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }
  /* Ekran dışındaki rakibin yönü. Saldırıya hazırlanan kırmızı yanar. */
  function pointers(w) {
    const s = camera.scale, l = camera.left(), t = camera.top(), x0 = camera.midX - camera.freeW * s / 2 + 20, x1 = camera.midX + camera.freeW * s / 2 - 20, y0 = camera.midY - camera.freeH * s / 2 + 20, y1 = camera.midY + camera.freeH * s / 2 - 20;
    for (const e of w.enemies) {
      if (e.state === 'dead') continue;
      const x = l + e.dx_ * s, y = t + e.dy_ * s;
      if (x > x0 - 14 && x < x1 + 14 && y > y0 - 14 && y < y1 + 14) continue;
      const px = clamp(x, x0, x1), py = clamp(y, y0, y1);
      g.save(); g.translate(px, py); g.rotate(Math.atan2(y - py, x - px)); g.beginPath(); g.moveTo(11, 0); g.lineTo(-7, -9); g.lineTo(-3, 0); g.lineTo(-7, 9); g.closePath();
      g.fillStyle = e.state === 'windup' ? '#ff4b3a' : '#f5c451'; g.fill(); g.strokeStyle = '#141017'; g.lineWidth = 2; g.stroke(); g.restore();
    }
  }
}
