/* ============================================================================
 * fight-screen.js — Savaşın ekranı: tuval, can çubuğu, düğmeler, duraklatma ve sonuç. Kuralları bilmez; verilen sayıyı gösterir.
 * Her öğe yalnızca değeri değişince güncellenir.
 * ==========================================================================*/
import { app, button, el, line } from './screens.js';

/* title: denemenin adı • input: girdi modülü • onPause: duraklatma düğmesi */
export function showFight({ title, input, onPause }) {
  const touch = window.matchMedia('(any-pointer: coarse)').matches;
  const canvas = el('canvas', { className: 'field', role: 'img', 'aria-label': 'Savaş alanı' });
  const life = el('i', { className: 'life' }), lost = el('i', { className: 'lost' }), lifeText = el('b', { className: 'val' }), pips = el('div', { className: 'pips' });
  const bar = el('div', { className: 'bar', role: 'img', 'aria-label': 'Can' }, lost, life, lifeText);
  const pauseBtn = button('Ⅱ', onPause, 'pause'); pauseBtn.setAttribute('aria-label', 'Duraklat');
  const say = el('div', { className: 'say', role: 'status', 'aria-live': 'polite' }), knob = el('i'), stick = el('div', { className: 'stick' }, knob);
  const keys = Object.fromEntries([['vur', 'VUR'], ['atil', 'ATIL'], ['don', 'DÖN']].map(([id, name]) => {
    const fill = el('i'), b = el('button', { type: 'button', className: `act ${id}`, tabIndex: -1 }, fill, el('span', { textContent: name }));
    input.bindButton(b, id);
    return [id, { b, fill, left: -1 }];
  }));
  const pad = el('div', { className: 'pad' }, stick, ...Object.values(keys).map(k => k.b)); pad.hidden = !touch;
  const root = el('div', { className: 'fight' }, canvas, el('div', { className: 'hud' }, el('div', { className: 'top' }, bar, pauseBtn), pips), say, pad);
  let sheet = null, sayTimer = 0, last = {};
  input.bindStick(canvas, {
    accepts: e => e.clientX < root.clientWidth * 0.55,
    show(s) {
      stick.classList.toggle('on', !!s);
      stick.style.transform = s ? `translate(${s.x - stick.offsetLeft - stick.offsetWidth / 2}px, ${s.y - stick.offsetTop - stick.offsetHeight / 2}px)` : '';
      knob.style.transform = s ? `translate(${s.dx}px, ${s.dy}px)` : '';
    }
  });
  app.replaceChildren(root);
  document.documentElement.classList.add('fighting');

  function close() { sheet?.remove(); sheet = null; }
  function open(heading, body, ...buttons) {
    close();
    sheet = el('div', { className: 'sheet' }, el('section', { className: 'card', role: 'dialog', 'aria-label': heading }, el('h2', { textContent: heading }), ...body, el('div', { className: 'row' }, ...buttons)));
    root.append(sheet); sheet.querySelector('.btn').focus({ preventScroll: true });
  }
  return {
    canvas, touch,
    /* Düğmelerin payı arenadan ayrılır: dikeyde altta, yatayda iki yanda. Kahraman parmağın altında kalmaz. */
    insets() {
      const w = root.clientWidth, h = root.clientHeight, tall = h > w, top = root.querySelector('.hud').offsetHeight;
      return { top, left: touch && !tall ? w * 0.17 : 0, right: touch && !tall ? Math.min(w * 0.26, pad.offsetHeight + 8) : 0, bottom: touch && tall ? Math.min(h * 0.3, pad.offsetHeight) : 0 };
    },
    life(hp, max) {
      const n = Math.ceil(hp); if (last.hp === n) return; last.hp = n;
      life.style.transform = lost.style.transform = `scaleX(${hp / max})`; lifeText.textContent = n; life.classList.toggle('low', hp < max * 0.3);
    },
    rooms(i, n) { pips.replaceChildren(...Array.from({ length: n }, (_, k) => el('i', { className: k < i ? 'done' : k === i ? 'now' : '' }))); pips.setAttribute('aria-label', `Oda ${i + 1} / ${n}`); },
    /* left: 0 hazır … 1 yeni kullanıldı */
    cool(id, left) { const k = keys[id], v = Math.round(left * 50) / 50; if (k.left === v) return; k.left = v; k.fill.style.transform = `scaleY(${v})`; k.b.classList.toggle('ready', v === 0); },
    say(big, small = '', ms = 1600) { say.replaceChildren(el('strong', { textContent: big }), ...(small ? [el('span', { textContent: small })] : [])); say.classList.add('on'); clearTimeout(sayTimer); sayTimer = setTimeout(() => say.classList.remove('on'), ms); },
    paused({ onResume, onRestart, onLeave }) { open('Duraklatıldı', [line(title)], button('Devam Et', onResume, 'btn primary'), button('Baştan Başla', onRestart), button('Çık', onLeave)); },
    result({ won, record, rows, tip, onRestart, onLeave }) {
      open(won ? 'Kazandın' : 'Yenildin', [record ? line(record, 'ver') : null, el('dl', { className: 'stats' }, ...rows.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])), tip ? line(tip) : null].filter(Boolean),
        button('Tekrar Oyna', onRestart, 'btn primary'), button('Menüye Dön', onLeave));
    },
    close,
    leave() { clearTimeout(sayTimer); close(); document.documentElement.classList.remove('fighting'); root.remove(); }
  };
}
