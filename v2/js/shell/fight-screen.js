/* ============================================================================
 * fight-screen.js — Savaşın ekranı: tuval, can çubuğu, düğmeler, duraklatma ve sonuç. Kuralları bilmez; verilen sayıyı gösterir.
 * Her öğe yalnızca değeri değişince güncellenir.
 * ==========================================================================*/
import { app, button, el, line } from './screens.js';

/* input: girdi modülü • onPause: duraklatma düğmesi • gold: altın sayacı görünsün mü */
export function showFight({ input, onPause, gold }) {
  const touch = window.matchMedia('(any-pointer: coarse)').matches;
  const canvas = el('canvas', { className: 'field', role: 'img', 'aria-label': 'Savaş alanı' });
  const life = el('i', { className: 'life' }), lost = el('i', { className: 'lost' }), shield = el('i', { className: 'guard' }), lifeText = el('b', { className: 'val' }), pips = el('div', { className: 'pips' });
  const bar = el('div', { className: 'bar', role: 'img', 'aria-label': 'Can' }, lost, life, shield, lifeText);
  const purse = el('b', { className: 'val', textContent: '0' }), coin = el('div', { className: 'coin purse', 'aria-label': 'Altın', role: 'img' }, el('i'), purse); coin.hidden = !gold;
  const bossName = el('b'), bossLife = el('i', { className: 'life' }), bossPoise = el('i', { className: 'poise' }), bossBar = el('div', { className: 'boss', role: 'img', 'aria-label': 'Boss canı', hidden: true }, el('div', { className: 'gauge' }, bossLife, bossPoise), bossName);
  const pauseBtn = button('Ⅱ', onPause, 'pause'); pauseBtn.setAttribute('aria-label', 'Duraklat');
  const say = el('div', { className: 'say', role: 'status', 'aria-live': 'polite' }), knob = el('i'), stick = el('div', { className: 'stick' }, knob);
  const keys = Object.fromEntries([['vur', 'VUR'], ['atil', 'ATIL'], ['don', 'DÖN']].map(([id, name]) => {
    const fill = el('i'), b = el('button', { type: 'button', className: `act ${id}`, tabIndex: -1 }, fill, el('span', { textContent: name }));
    input.bindButton(b, id);
    return [id, { b, fill, left: -1 }];
  }));
  const pad = el('div', { className: 'pad' }, stick, ...Object.values(keys).map(k => k.b)); pad.hidden = !touch;
  const root = el('div', { className: 'fight' }, canvas, el('div', { className: 'hud' }, el('div', { className: 'top' }, bar, coin, pauseBtn), el('div', { className: 'under' }, pips, bossBar)), say, pad);
  let sheet = null, resume = null, sayTimer = 0, last = {};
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
  /* guard: savaş biterken basılı kalan VUR sonucu atlatmasın; düğmeler kısa süre kapalıdır ve odak kartın kendisindedir. */
  function open(heading, body, buttons, guard = false) {
    close();
    sheet = el('div', { className: 'sheet' }, el('section', { className: 'card', role: 'dialog', 'aria-label': heading }, el('h2', { textContent: heading }), ...body.filter(Boolean), el('div', { className: 'row' }, ...buttons.filter(Boolean))));
    root.append(sheet);
    if (!guard) { sheet.querySelector('.btn').focus({ preventScroll: true }); return; }
    const box = sheet.firstChild, row = box.lastChild; row.inert = true; setTimeout(() => { row.inert = false; }, 450);
    box.tabIndex = -1; box.focus({ preventScroll: true });
  }
  return {
    canvas, touch,
    /* Düğmelerin payı arenadan ayrılır: dikeyde altta, yatayda iki yanda. Kahraman parmağın altında kalmaz. */
    insets() {
      const w = root.clientWidth, h = root.clientHeight, tall = h > w, top = root.querySelector('.hud').offsetHeight;
      return { top, left: touch && !tall ? w * 0.17 : 0, right: touch && !tall ? Math.min(w * 0.26, pad.offsetHeight + 8) : 0, bottom: touch && tall ? Math.min(h * 0.3, pad.offsetHeight) : 0 };
    },
    life(hp, max, guard) {
      const n = Math.ceil(hp), s = Math.ceil(guard);
      if (last.hp !== n || last.max !== max) { last.hp = n; last.max = max; life.style.transform = lost.style.transform = `scaleX(${hp / max})`; lifeText.textContent = n; life.classList.toggle('low', hp < max * 0.3); }
      if (last.guard !== s) { last.guard = s; shield.style.transform = `scaleX(${guard / max})`; }
    },
    gold(n) { if (last.gold === n) return; last.gold = n; purse.textContent = n.toLocaleString('tr-TR'); },
    /* boss: son oda. Bossun çubuğu aynı satıra gelir ki arena kaymasın. */
    rooms(i, n, boss = false) {
      pips.replaceChildren(...Array.from({ length: n }, (_, k) => el('i', { className: k < i ? 'done' : k === i ? 'now' : '' }))); pips.setAttribute('aria-label', `Oda ${i + 1} / ${n}`);
      pips.hidden = boss; bossBar.hidden = !boss; last.boss = last.poise = -1;
      if (boss) { bossName.textContent = ''; bossLife.style.transform = bossPoise.style.transform = 'scaleX(0)'; }
    },
    boss(name, hp, poise, rage) {
      const a = Math.round(hp * 200), b = Math.round(poise * 100);
      if (last.boss !== a) { last.boss = a; bossLife.style.transform = `scaleX(${hp})`; bossName.textContent = name; bossBar.classList.toggle('rage', rage); }
      if (last.poise !== b) { last.poise = b; bossPoise.style.transform = `scaleX(${poise})`; }
    },
    /* left: 0 hazır … 1 yeni kullanıldı */
    cool(id, left) { const k = keys[id], v = Math.round(left * 50) / 50; if (k.left === v) return; k.left = v; k.fill.style.transform = `scaleY(${v})`; k.b.classList.toggle('ready', v === 0); },
    /* Çift Adım: kaç atılış hazır */
    steps(n) { if (last.steps === n) return; last.steps = n; keys.atil.b.dataset.n = n || ''; },
    say(big, small = '', ms = 1600) { say.replaceChildren(el('strong', { textContent: big }), ...(small ? [el('span', { textContent: small })] : [])); say.classList.add('on'); clearTimeout(sayTimer); sayTimer = setTimeout(() => say.classList.remove('on'), ms); },
    paused({ title, note, onResume, onRestart, onLeave }) { resume = onResume; open('Duraklatıldı', [line(title), note && line(note)], [button('Devam Et', onResume, 'btn primary'), onRestart && button('Baştan Başla', onRestart), button('Çık', onLeave)]); },
    resume() { if (sheet) resume?.(); },
    /* actions: [metin, işlev]; ilki öne çıkar */
    result({ heading, record, rows, notes, actions }) {
      open(heading, [record && line(record, 'ver'), el('dl', { className: 'stats' }, ...rows.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])), ...notes.map(n => n && line(n))], actions.map(([text, run], i) => button(text, run, i ? 'btn' : 'btn primary')), true);
    },
    close,
    leave() { clearTimeout(sayTimer); close(); document.documentElement.classList.remove('fighting'); root.remove(); }
  };
}
