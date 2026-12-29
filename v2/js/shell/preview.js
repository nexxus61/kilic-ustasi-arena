/* ============================================================================
 * preview.js — Durum ekranındaki canlı kalite sahnesi. Seçilen seviyenin çözünürlüğünü, parçacık yoğunluğunu ve ışımasını
 * gösterir, gerçek kare sürelerini Otomatik Kalite Koruması'na verir. Oyun içeriği değildir; Faz B'de arena onun yerini alır.
 * ==========================================================================*/
const EMBER = ['#ffb347', '#ff7b2e', '#ffe08a'];
const TAU = Math.PI * 2;

/* Işıma bir kez çizilip kopyalanır: kare başına gradient üretilmez. */
function glowSprite(size = 64) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = c.height = size;
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,190,90,0.85)'); grad.addColorStop(1, 'rgba(255,120,30,0)');
  g.fillStyle = grad; g.fillRect(0, 0, size, size);
  return c;
}

/* onStats({ fps, ratio, count }) saniyede iki kez çağrılır. */
export function createPreview(canvas, quality, onStats) {
  const ctx = canvas.getContext('2d', { alpha: false }), glow = glowSprite();
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const embers = Array.from({ length: 90 }, (_, i) => ({ x: Math.random(), y: Math.random(), v: 0.05 + Math.random() * 0.12, s: 1 + Math.random() * 2, w: Math.random() * TAU, col: EMBER[i % 3] }));
  let w = 0, h = 0, ratio = 1, last = 0, clock = 0, frames = 0, since = 0, raf = 0, stopped = false;

  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight;
    quality.settle();
    ratio = quality.pixelRatio(w, h, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(w * ratio)); canvas.height = Math.max(1, Math.round(h * ratio));
  }
  function draw(dt) {
    const p = quality.profile(), count = Math.min(embers.length, Math.round(p.maxParticles * 0.34)), cx = w / 2, cy = h / 2;
    clock += dt;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#17111d'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#221829'; ctx.beginPath(); ctx.ellipse(cx, h * 0.86, w * 0.42, h * 0.13, 0, 0, TAU); ctx.fill();
    if (p.halo) ctx.drawImage(glow, cx - h * 0.75, cy - h * 0.75, h * 1.5, h * 1.5);
    if (p.light) ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const e = embers[i];
      e.y -= e.v * dt; if (e.y < -0.05) { e.y = 1.05; e.x = Math.random(); }
      const x = (e.x + Math.sin(clock * 1.4 + e.w) * 0.015) * w, y = e.y * h;
      if (p.halo) ctx.drawImage(glow, x - e.s * 5, y - e.s * 5, e.s * 10, e.s * 10);
      ctx.fillStyle = e.col; ctx.beginPath(); ctx.arc(x, y, e.s, 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    drawSword(cx, cy, h * 0.40, Math.sin(clock * 0.9) * 0.35, p.trim);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function drawSword(x, y, len, tilt, trim) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt + 0.5);
    if (trim) { ctx.strokeStyle = 'rgba(255,224,138,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, len * 0.98, -2.4, -0.9); ctx.stroke(); }
    ctx.fillStyle = '#e9e4ef'; ctx.beginPath(); ctx.moveTo(-len * 0.055, len * 0.42); ctx.lineTo(-len * 0.055, -len * 0.82); ctx.lineTo(0, -len); ctx.lineTo(len * 0.055, -len * 0.82); ctx.lineTo(len * 0.055, len * 0.42); ctx.fill();
    ctx.fillStyle = '#f5c451'; ctx.fillRect(-len * 0.24, len * 0.42, len * 0.48, len * 0.08);
    ctx.fillStyle = '#8a5a2c'; ctx.fillRect(-len * 0.045, len * 0.50, len * 0.09, len * 0.30);
    ctx.restore();
  }
  function report(fps) { onStats({ fps, ratio, count: Math.min(embers.length, Math.round(quality.profile().maxParticles * 0.34)) }); }

  function tick(t) {
    if (stopped) return;
    raf = requestAnimationFrame(tick);
    const ms = last ? t - last : 0;
    last = t;
    quality.frame(ms);
    draw(Math.min(0.05, ms / 1000));
    frames++; since += ms;
    if (since >= 500) { report(Math.round(frames * 1000 / since)); frames = 0; since = 0; }
  }
  /* Seviye veya ekran değişti. Hareketi azalt tercihinde sahne tek kare olarak durur. */
  function refresh() { if (stopped) return; resize(); draw(0); if (calm) report(null); }
  const observer = window.ResizeObserver ? new ResizeObserver(refresh) : null; // iOS 13.3 ve öncesi: ilk boyutla kalır
  observer?.observe(canvas);
  refresh();
  if (!calm) raf = requestAnimationFrame(tick);
  return { refresh, stop() { stopped = true; cancelAnimationFrame(raf); observer?.disconnect(); } };
}
