/* ============================================================================
 * effects.js — Kıvılcım, toz, halka ve kısa yazılar. Hepsi sabit boyutlu havuzdan gelir: savaşta yeni nesne üretilmez.
 * Olayları yalnızca burası efekte çevirir; kurallara geri dönen bir şey yoktur.
 * ==========================================================================*/
import { TAU } from '../core/geometry.js';

const MAX = 260, RINGS = 16, WORDS = 8;
const WARM = ['#fff3c4', '#ffd166', '#ff9d3c'], COLD = ['#ffffff', '#bfe4ff', '#7cc4ff'], DUST = ['#8d8290', '#a89ba6', '#6f6672'], WOUND = ['#ffffff', '#ff8a75', '#ff4b3a'];
const SKIN = { hamleci: ['#c9774a', '#b4562a', '#efe2c6'], okcu: ['#3c8557', '#2f6b45', '#d8ffcf'], kalkanli: ['#5b6f99', '#4d7fc4', '#dbe8ff'] };

export function createEffects() {
  const bits = Array.from({ length: MAX }, () => ({ life: 0 })), rings = Array.from({ length: RINGS }, () => ({ life: 0 })), words = Array.from({ length: WORDS }, () => ({ life: 0 }));
  let nb = 0, nr = 0, nw = 0, limit = MAX, dense = 1;

  function burst(n, x, y, { a = 0, spread = TAU, speed = 240, size = 3, life = 0.35, colors = WARM, line = false, drag = 5 }) {
    for (let i = Math.round(n * dense); i > 0; i--) {
      const p = bits[nb = (nb + 1) % limit], d = a + (Math.random() - 0.5) * spread, v = speed * (0.35 + Math.random() * 0.9);
      p.x = x; p.y = y; p.vx = Math.cos(d) * v; p.vy = Math.sin(d) * v; p.size = size * (0.6 + Math.random() * 0.8); p.life = p.full = life * (0.6 + Math.random() * 0.7); p.color = colors[Math.random() * colors.length | 0]; p.line = line; p.drag = drag;
    }
  }
  function ring(x, y, from, to, life, color, width = 5) { Object.assign(rings[nr = (nr + 1) % RINGS], { x, y, from, to, life, full: life, color, width }); }
  function word(x, y, text, color, size = 20) { Object.assign(words[nw = (nw + 1) % WORDS], { x, y, text, color, size, life: 0.85, full: 0.85 }); }

  const ON = {
    isabet(e) { burst(e.heavy ? 14 : 8, e.x, e.y, { a: e.a + Math.PI, spread: 1.5, speed: e.heavy ? 420 : 300, line: true, size: 2.6, colors: e.kind === 'rakip' ? WOUND : WARM }); if (e.heavy) ring(e.x, e.y, 8, 46, 0.2, '255,232,170'); },
    blok(e) { burst(9, e.x + Math.cos(e.a) * 24, e.y + Math.sin(e.a) * 24, { a: e.a, spread: 1.9, speed: 340, line: true, size: 2.4, colors: COLD }); ring(e.x + Math.cos(e.a) * 22, e.y + Math.sin(e.a) * 22, 4, 26, 0.16, '191,228,255', 4); },
    kalkan_kir(e) { burst(26, e.x + Math.cos(e.a) * 20, e.y + Math.sin(e.a) * 20, { a: e.a, spread: 3, speed: 380, size: 5, life: 0.6, colors: SKIN.kalkanli }); ring(e.x, e.y, 14, 90, 0.35, '191,228,255', 8); word(e.x, e.y - 46, 'KALKAN KIRILDI', '#bfe4ff', 19); },
    sersem(e) { ring(e.x, e.y, 10, 54, 0.28, '255,228,92'); },
    duvar(e) { burst(18, e.x, e.y, { speed: 260, size: 5, life: 0.5, colors: DUST }); word(e.x, e.y - 42, 'DUVARA ÇARPTI', '#ffe45c', 17); },
    olum(e) { burst(24, e.x, e.y, { speed: 330, size: 5, life: 0.6, colors: SKIN[e.role] }); ring(e.x, e.y, 10, 78, 0.32, '255,220,170', 6); },
    yara(e) { burst(16, e.x, e.y, { a: e.a, spread: 2.4, speed: 340, size: 3.4, colors: WOUND }); ring(e.x, e.y, 10, 60, 0.25, '255,90,70', 7); },
    atil(e) { burst(10, e.x, e.y, { a: e.a + Math.PI, spread: 1.4, speed: 190, size: 5, life: 0.4, colors: DUST }); },
    kusursuz(e) { ring(e.x, e.y, 16, 130, 0.45, '124,196,255', 8); burst(16, e.x, e.y, { speed: 300, line: true, size: 2.6, life: 0.45, colors: COLD }); word(e.x, e.y - 44, 'KUSURSUZ', '#bfe4ff', 22); },
    don(e) { ring(e.x, e.y, 40, 132, 0.26, '150,220,255', 6); burst(12, e.x, e.y, { speed: 420, size: 4, life: 0.35, colors: DUST }); },
    ok_kes(e) { burst(7, e.x, e.y, { speed: 260, line: true, size: 2.2, colors: COLD }); },
    ok_sap(e) { burst(5, e.x, e.y, { a: e.a + Math.PI, spread: 1.6, speed: 160, colors: DUST }); },
    yere_vur(e) { const x = e.x + Math.cos(e.a) * e.reach * 0.6, y = e.y + Math.sin(e.a) * e.reach * 0.6; burst(20, x, y, { speed: 300, size: 5, life: 0.5, colors: DUST }); ring(x, y, 10, 70, 0.28, '255,190,150', 7); }
  };
  return {
    setQuality(p) { limit = Math.min(MAX, p.maxParticles); dense = p.pMult; for (let i = limit; i < MAX; i++) bits[i].life = 0; nb %= limit; },
    react(e) { ON[e.type]?.(e); },
    step(dt) {
      for (const p of bits) if (p.life > 0) { p.life -= dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (const r of rings) r.life -= dt;
      for (const t of words) if (t.life > 0) { t.life -= dt; t.y -= 34 * dt; }
    },
    draw(g, light) {
      if (light) g.globalCompositeOperation = 'lighter';
      for (const r of rings) if (r.life > 0) { const k = 1 - r.life / r.full; g.strokeStyle = `rgba(${r.color},${(1 - k) * 0.85})`; g.lineWidth = r.width * (1 - k) + 0.5; g.beginPath(); g.arc(r.x, r.y, r.from + (r.to - r.from) * (1 - (1 - k) ** 3), 0, TAU); g.stroke(); }
      g.globalCompositeOperation = 'source-over';
      for (const p of bits) if (p.life > 0) {
        const k = p.life / p.full;
        g.globalAlpha = Math.min(1, k * 1.6);
        if (p.line) { g.strokeStyle = p.color; g.lineWidth = p.size; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); g.stroke(); }
        else { const s = p.size * (0.4 + 0.6 * k); g.fillStyle = p.color; g.fillRect(p.x - s, p.y - s, s * 2, s * 2); }
      }
      g.globalAlpha = 1;
    },
    drawWords(g) {
      g.textAlign = 'center'; g.lineJoin = 'round';
      for (const t of words) if (t.life > 0) { const k = 1 - t.life / t.full, s = k < 0.12 ? 0.6 + k * 4 : 1; g.globalAlpha = Math.min(1, t.life / t.full * 2.4); g.font = `800 ${t.size * s}px -apple-system, "Segoe UI", Roboto, sans-serif`; g.lineWidth = 5; g.strokeStyle = '#141017'; g.strokeText(t.text, t.x, t.y); g.fillStyle = t.color; g.fillText(t.text, t.x, t.y); }
      g.globalAlpha = 1;
    }
  };
}
