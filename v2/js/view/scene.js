/* ============================================================================
 * scene.js — Bir karenin çizimi. Dünyayı yalnızca okur; iki adım arasını yumuşatır ki 120 Hz ekranda da akıcı görünsün.
 * Kalite seviyesi yalnızca buradaki süsleri değiştirir: yakınlık, uyarılar ve karakterler her seviyede aynıdır.
 * ==========================================================================*/
import { TAU, clamp } from '../core/geometry.js';
import { RULES } from '../core/mastery.js';
import { GUISE } from '../core/costumes.js';
import { createCamera } from './camera.js';
import { sharpen } from './kit.js';
import { castGhost, createGhosts, drawGhosts, oathSpirit } from './ghosts.js';
import { createThrift } from './thrift.js';
import { WHOLE, floorScale, paintArena } from './arena.js';
import { drawArrow, drawBars, drawEcho, drawShell, drawEnemy, drawHero, drawSlash } from './figures.js';
import { drawSpawn, drawWarning } from './warnings.js';
import { drawSeals, drawTraps } from './snares.js';
import { drawOrbs, drawPeril, drawPerilSky } from './perils.js';
import { airOf, drawAir, drawGlow } from './weather.js';
import { drawCircle } from './circle.js';
import { drawFields, drawSign, drawTags } from './auras.js';
import { drawTrait } from './badges.js';
import { drawOmen, drawReady, drawSurge } from './surges.js';
import { createEffects } from './effects.js';
import { HAIL, drawCrest, drawSigil, drawTitle } from './crest.js';
import { drawLustre } from './lustre.js';
import { shakeOf } from './reactions.js';

const PLAIN = Object.freeze({}), FALL = 1.1; // yenilen kahraman bu kadar saniyede yere çöker ve silinir

/* calm: hareketi azalt • steady(): sarsıntı kapalı mı • view: kısa kenarda görünen uzaklık • focus: kamera kahramanı değil bu noktayı gösterir • floor(): zeminin giysisi (arena.js → paintArena) */
export function createScene(canvas, { calm = false, steady = () => calm, view, focus = null, floor: dressOf = () => PLAIN } = {}) {
  const g = canvas.getContext('2d', { alpha: false }), camera = createCamera(view), fx = createEffects();
  const ghosts = createGhosts(), thrift = createThrift();
  let floor = null, floorKey = '', stretch = 1, area = WHOLE, ratio = 1, profile = null, edge = null, clock = 0, order = [], hurt = 0, snap = true, air = null, oda = 0, hail = 99;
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
      const scale = camera.scale * ratio, dress = dressOf(), key = `${scale.toFixed(4)}${profile.trim}${dress.ayna ? 'ayna' : ''}${dress.amblem || ''}${dress.cag || 1}/${dress.oda || 0}${focus ? [area.x, area.y, area.w, area.h] : ''}`;
      if (key !== floorKey) { if (floor) floor.width = floor.height = 1; stretch = scale / floorScale(scale, area); floor = paintArena(scale / stretch, profile.trim, area, dress); floorKey = key; } // eskisi önce bırakılır
      air = dress.cag || dress.ayna ? airOf(dress.cag, dress.ayna) : null; oda = dress.oda || 0; edge ||= paintEdge(); // antrenman ve tanıtım kartında hava yoktur
    },
    restyle(quality) { profile = quality; fx.setQuality(quality); }, // savaş sırasında yalnızca efektler iner
    release() { canvas.width = canvas.height = 1; ghosts.drop(); thrift.drop(); if (floor) floor.width = floor.height = 1; }, // iOS bırakılan tuvalin belleğini geç verir
    hail(on = true) { hail = on ? 0 : 99; }, // unvan kuşağı: savaşın ve boss odasının girişinde, zaferde açılır
    snap() { snap = true; }, // kamera sonraki karede yumuşatmadan yerine geçer
    react(e) { fx.react(e); if (!steady()) camera.shake = Math.min(1, camera.shake + shakeOf(e)); if (e.type === 'yara') hurt = 1; },
    /* k: son iki adım arasındaki yer (0–1) • dt: ekranda geçen süre */
    draw(w, k, dt) {
      const h = w.hero, scale = camera.scale * ratio;
      clock += dt; sharpen(scale); hurt = Math.max(0, hurt - dt * 2.2);
      at(h, k); fx.wear(h.kit.style, h.kit.kahraman); fx.step(dt, h.dx_, h.dy_); for (const e of w.enemies) at(e, k); for (const a of w.arrows) at(a, k);
      if (!focus) camera.follow(h.dx_, h.dy_, h.vx, h.vy, snap ? -1 : dt); snap = false;
      const ox = Math.round(camera.left() * ratio), oy = Math.round(camera.top() * ratio); // tam piksel: zemin bulanıklaşmaz
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#0d0a11'; g.fillRect(0, 0, canvas.width, canvas.height);
      const left = ox + Math.round(area.x * scale), top = oy + Math.round(area.y * scale); if (stretch === 1) g.drawImage(floor, left, top); else g.drawImage(floor, left, top, floor.width * stretch, floor.height * stretch);
      g.setTransform(scale, 0, 0, scale, ox, oy);

      const see = camera.sight(), look = h.kit.style; if (look) drawCrest(g, look.amblem, profile, clock, see, calm); if (air) drawGlow(g, air, oda, profile, clock, see); if (w.plan?.sonsuz) drawCircle(g, w, profile, clock, calm);
      drawTraps(g, w, profile, clock); drawPeril(g, w, profile, clock); drawFields(g, w, profile, clock); drawSeals(g, w, clock); drawOrbs(g, w, clock);
      drawOmen(g, h, h.dx_, h.dy_);
      for (const e of w.enemies) { drawSpawn(g, e, clock); drawWarning(g, w, e); drawSign(g, e, e.dx_, e.dy_); }
      fx.drawFloor(g); fx.drawCoins(g); if (look && h.hp > 0) drawSigil(g, look.amblem, h.dx_, h.dy_, profile, clock, calm); if (h.act === 'dash') castGhost(ghosts, h, h.dx_, h.dy_, clock, scale, dt); drawGhosts(g, ghosts, dt);
      if (h.act === 'spin' && h.t < h.kit.spin.windup) { g.strokeStyle = h.kit.kahraman === 'sera' ? 'rgba(180,228,255,0.6)' : 'rgba(255,196,110,0.6)'; g.lineWidth = 2.5; g.beginPath(); g.arc(h.dx_, h.dy_, h.kit.has.girdap ? RULES.pull.range + (h.kit.spin.reach - RULES.pull.range) * h.t / h.kit.spin.windup : h.kit.spin.reach * (0.5 + 0.5 * h.t / h.kit.spin.windup), 0, TAU); g.stroke(); }
      order.length = 0; for (const e of w.enemies) order.push(e); order.push(h);
      order.sort((a, b) => a.dy_ - b.dy_);
      if (h.act === 'ulti' && h.kit.golge) oathSpirit(g, h, h.dx_, h.dy_, clock);
      thrift.next(); for (const o of order) if (o !== h) { if (profile.body) drawEnemy(g, o, o.dx_, o.dy_, profile.trim, clock, h.kit, w.plan?.cag); else thrift.draw(g, o, o.dx_, o.dy_, scale, ox, oy, clock, h.kit, w.plan?.cag); } else if (h.hp > 0 || w.phaseT < FALL) { const down = h.hp <= 0 ? w.phaseT / FALL : 0; g.globalAlpha = down ? Math.min(1, (1 - down) * 2) : h.safe > 0 && h.act !== 'dash' && Math.floor(clock * 16) % 2 ? 0.62 : 1; drawHero(g, h, h.dx_, h.dy_, profile.trim, clock, !calm, Math.min(1, down * 2.4)); g.globalAlpha = 1; }
      if (h.shield > 0.5 && h.hp > 0) { const s = Math.min(1, h.shield / (h.hpMax * 0.12)); g.beginPath(); g.arc(h.dx_, h.dy_, 34, -Math.PI / 2, -Math.PI / 2 + TAU * s); g.strokeStyle = 'rgba(124,196,255,0.9)'; g.lineWidth = 3.5; g.stroke(); }
      if (h.rhythm > 0 && h.hp > 0) { const s = h.rhythm / RULES.rhythm.max * 1.25; g.beginPath(); g.arc(h.dx_, h.dy_, 34, Math.PI / 2 - s, Math.PI / 2 + s); g.strokeStyle = 'rgba(255,209,102,0.85)'; g.lineWidth = 3.5; g.stroke(); }
      if (h.riposte > 0) { g.beginPath(); g.arc(h.dx_, h.dy_, 27 + 2 * Math.sin(clock * 14), 0, TAU); g.strokeStyle = 'rgba(255,240,190,0.8)'; g.lineWidth = 2; g.stroke(); }
      if (h.guise > 0 && h.kit.costume?.id === 'gece') { g.beginPath(); g.arc(h.dx_, h.dy_, 30, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, h.guise / GUISE.gece.time)); g.strokeStyle = 'rgba(127,212,255,0.8)'; g.lineWidth = 2.5; g.stroke(); }
      drawReady(g, h, h.dx_, h.dy_, clock); drawSlash(g, h, h.dx_, h.dy_, clock); drawLustre(g, h, h.dx_, h.dy_, clock, profile); drawSurge(g, h, h.dx_, h.dy_, profile, clock); for (const e of w.enemies) { drawEcho(g, e, e.dx_, e.dy_, clock); drawShell(g, e, e.dx_, e.dy_); }
      for (const a of w.arrows) drawArrow(g, a, a.dx_, a.dy_);
      drawPerilSky(g, w, profile, clock); if (h.kure > 0) { g.beginPath(); g.arc(h.dx_, h.dy_, 38, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, h.kure / 8)); g.strokeStyle = 'rgba(190,160,255,0.9)'; g.lineWidth = 3; g.stroke(); }
      fx.draw(g, profile.light); if (air) drawAir(g, air, profile, clock, see, calm);
      for (const e of w.enemies) { drawTags(g, e, e.dx_, e.dy_, profile, clock); drawTrait(g, e, e.dx_, e.dy_); drawBars(g, e, e.dx_, e.dy_); }
      fx.drawWords(g); if (hail < HAIL) { if (look && h.hp > 0) drawTitle(g, look.unvan, h.dx_, h.dy_ - 96, hail, calm); hail += dt; }

      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      pointers(w);
      if (w.slow > 0) { g.fillStyle = `rgba(60,130,220,${Math.min(0.16, w.slow * 0.5)})`; g.fillRect(0, 0, camera.w, camera.h); }
      const low = h.hp > 0 && h.hp < h.hpMax * 0.3 ? 0.22 + (calm ? 0 : 0.1 * Math.sin(clock * 5)) : 0, red = Math.max(low, hurt * 0.36);
      if (red > 0) { g.globalAlpha = red; g.drawImage(edge, 0, 0, camera.w, camera.h); g.globalAlpha = 1; }
    }
  };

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
