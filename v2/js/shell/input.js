/* ============================================================================
 * input.js — Klavye, dokunmatik ve fare girişi tek modelde: hamle basışları, basılı tutma ve yön.
 * Kuralı bilmez: "vur" ne yapar, sırası gelmiş mi, çekirdek karar verir. Erken basış 120 ms saklanır ki bekleme
 * bitmeden gelen dokunuş yutulmasın; çekirdek bir hamle için daha uzun isteyebilir. Süre savaşın saatiyle sayılır (tick):
 * vuruş donması ve ağır çekim basışı eskitmez.
 * ==========================================================================*/
export const BUFFER_MS = 120;
/* Yalnızca fiziksel tuş konumu: harfe bakılsaydı F klavyede hareket tuşları yer değiştirirdi. */
const KEY_ACTION = { Space: 'vur', ShiftLeft: 'atil', ShiftRight: 'atil', KeyE: 'don', KeyQ: 'ulti' };
const KEY_MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

export function createInput() {
  let clock = 0;               // savaşın saati (ms); adım atıldıkça ilerler
  const pressedAt = new Map(); // hamle → son basış anı (savaşın saatiyle)
  const holds = new Map();     // kaynak (tuş kodu veya 'p' + pointerId) → hamle
  const keys = new Set();      // basılı yön tuşları
  const stick = { x: 0, y: 0 };

  function press(action, source) { pressedAt.set(action, clock); if (source) holds.set(source, action); }
  function release(source) { holds.delete(source); }
  /* Ekran değişirken yürüme tuşu korunur; keepMove = false yalnızca bırakışı kaçırdığımız durumlarda (odak gitti). */
  function clear(keepMove = false) {
    pressedAt.clear(); holds.clear(); stick.x = stick.y = 0;
    if (!keepMove) keys.clear();
  }
  const api = {
    press, release, clear,
    /* Savaşın her adımından önce çağrılır. */
    tick(ms) { clock += ms; },
    /* within: bu hamlenin erken basışı ne kadar saklanır; savuruş zinciri daha uzun ister. */
    consume(action, within = BUFFER_MS) {
      const t = pressedAt.get(action);
      if (t === undefined) return false;
      pressedAt.delete(action);
      return clock - t <= within;
    },
    held(action) { for (const a of holds.values()) if (a === action) return true; return false; },
    move() {
      let { x, y } = stick;
      for (const code of keys) { x += KEY_MOVE[code][0]; y += KEY_MOVE[code][1]; }
      const len = Math.hypot(x, y);
      return len > 1 ? { x: x / len, y: y / len } : { x, y };
    },
    setStick(x, y) { stick.x = x; stick.y = y; },
    /* active: savaş sürüyor mu. Menüdeyken Boşluk ve oklar sayfanındır. */
    listen(target, active) {
      target.addEventListener('keydown', e => {
        if (KEY_MOVE[e.code]) keys.add(e.code);
        if (!active()) return;
        if (KEY_MOVE[e.code] || KEY_ACTION[e.code]) e.preventDefault();
        if (KEY_ACTION[e.code] && !e.repeat) press(KEY_ACTION[e.code], e.code);
      });
      target.addEventListener('keyup', e => {
        keys.delete(e.code); release(e.code);
        if (e.key === 'Meta') clear(); // macOS, Cmd basılıyken bırakılan tuşların keyup'ını göndermez
      });
      /* Bırakma pencereden dinlenir: parmak düğmenin dışına kaymış olabilir. */
      for (const type of ['pointerup', 'pointercancel']) target.addEventListener(type, e => release(`p${e.pointerId}`));
      target.addEventListener('blur', () => clear());
    },
    /* Dokunmatik hamle düğmesi: her basış tam bir kez, parmak kalkana dek basılı sayılır. */
    bindButton(el, action) {
      el.addEventListener('pointerdown', e => { if (e.button === 0) press(action, `p${e.pointerId}`); });
      /* Sahte tıklamayı, çift dokunuş yakınlaştırmasını ve uzun basış menüsünü engeller. */
      el.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
      el.addEventListener('contextmenu', e => e.preventDefault());
    },
    /* Yön çubuğu: parmağın değdiği yerde doğar, parmak uzaklaşınca peşinden gelir ki yön değiştirmek hep kısa sürsün.
     * zone: dinlenen yüzey • accepts(e): bu dokunuş çubuğun mu • show({ x, y, dx, dy } | null): çizim. Fare sol tuşu VUR'dur. */
    bindStick(zone, { reach = 52, accepts = () => true, show = () => {} } = {}) {
      let id = null, x = 0, y = 0;
      const end = e => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; show(null); };
      zone.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse') { if (e.button === 0) press('vur', `p${e.pointerId}`); return; }
        if (id !== null || !accepts(e)) return;
        id = e.pointerId; x = e.clientX; y = e.clientY; stick.x = stick.y = 0;
        try { zone.setPointerCapture(id); } catch { /* parmak çoktan kalkmış */ }
        show({ x, y, dx: 0, dy: 0 });
      });
      zone.addEventListener('pointermove', e => {
        if (e.pointerId !== id) return;
        let dx = e.clientX - x, dy = e.clientY - y; const d = Math.hypot(dx, dy);
        if (d > reach) { x += dx - dx / d * reach; y += dy - dy / d * reach; dx = dx / d * reach; dy = dy / d * reach; }
        const k = Math.min(1, d / reach), push = k < 0.16 ? 0 : Math.min(1, (k - 0.16) / 0.5); // ölü bölge • yarı yolda tam hız
        stick.x = d ? dx / Math.hypot(dx, dy) * push : 0; stick.y = d ? dy / Math.hypot(dx, dy) * push : 0;
        show({ x, y, dx, dy });
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(type, end);
      zone.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
      zone.addEventListener('contextmenu', e => e.preventDefault());
    }
  };
  return api;
}
