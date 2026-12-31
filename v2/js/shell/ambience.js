/* ============================================================================
 * ambience.js — Ortam sesleri: sığınağın ocağı veya soğuk taşı ve on çağın havası. Dosya yoktur: süzülmüş gürültü, alçak sesler ve seyrek taneler.
 * Kendi AudioContext'ini açmaz, audio.js'inkine bağlanır; bu yüzden sahnenin tam sessizliği, sekme gizlemek ve sessize almak onu da susturur.
 * ==========================================================================*/
const own = o => Object.freeze(o);
/* bed: sürekli katlar [tür, frekans, Q, yükseklik, dalga hızı (Hz), dalganın payı]; türü 'noise' ise frekans süzgecindir
 * grain: { every: [en az, en çok sn], of: [[parça, …], …] } seçilen her biri bir tanedir; parça: [tür, baştaki, sondaki frekans, süre, yükseklik, gecikme, yükseliş] */
export const AMBIENCES = own({
  /* Sığınak */
  ocak: own({ bed: [['noise', 190, 0.6, 0.030, 0.13, 0.35], ['sine', 73, 0, 0.022, 0.09, 0.3], ['noise', 620, 0.8, 0.007, 0.7, 0.6]], grain: { every: [0.12, 0.7], of: [[['noise', 3600, 1500, 0.035, 0.022, 0, 0.001]], [['noise', 2400, 900, 0.05, 0.028, 0, 0.001]], [['noise', 5200, 2600, 0.025, 0.014, 0, 0.001], ['noise', 3000, 1400, 0.04, 0.016, 0.06, 0.001]]] } }),
  tas: own({ bed: [['noise', 240, 1.6, 0.024, 0.07, 0.6], ['noise', 980, 5, 0.006, 0.11, 0.7], ['sine', 55, 0, 0.012, 0.05, 0.4]], grain: { every: [5, 11], of: [[['sine', 392, 370, 1.3, 0.008, 0, 0.1], ['sine', 392, 370, 1.1, 0.004, 0.45, 0.1]], [['noise', 1500, 700, 0.09, 0.012, 0, 0.002], ['noise', 1300, 600, 0.09, 0.006, 0.3, 0.002], ['noise', 1100, 500, 0.09, 0.003, 0.6, 0.002]]] } }),
  /* I–V */
  cag1: own({ bed: [['noise', 105, 0.7, 0.042, 0.06, 0.4], ['sine', 49, 0, 0.024, 0.08, 0.35]], grain: { every: [4, 9], of: [[['noise', 1900, 1100, 0.16, 0.014, 0, 0.03], ['noise', 2300, 1500, 0.12, 0.012, 0.2, 0.02], ['sine', 830, 815, 0.5, 0.006, 0.24, 0.002]], [['noise', 1400, 2100, 0.3, 0.012, 0, 0.1], ['sine', 610, 600, 0.6, 0.006, 0.3, 0.002]]] } }), // zincir sürtünmesi
  cag2: own({ bed: [['sine', 196, 0, 0.007, 0.11, 0.7], ['sine', 293.7, 0, 0.005, 0.07, 0.8], ['noise', 3200, 6, 0.004, 0.09, 0.7]], grain: { every: [2.6, 6], of: [[['sine', 1568, 1565, 2.2, 0.009, 0, 0.004], ['sine', 3951, 3940, 1.0, 0.003, 0, 0.002]], [['sine', 1175, 1172, 2.4, 0.009, 0, 0.004]], [['sine', 2093, 2090, 1.8, 0.007, 0, 0.004], ['sine', 1760, 1757, 2.0, 0.005, 0.32, 0.004]]] } }),
  cag3: own({ bed: [['noise', 150, 0.7, 0.050, 0.28, 0.75], ['noise', 520, 0.9, 0.011, 0.28, 0.8], ['sine', 58, 0, 0.022, 0.14, 0.3]], grain: { every: [0.3, 1.4], of: [[['noise', 3000, 1200, 0.05, 0.020, 0, 0.001]], [['noise', 4200, 2000, 0.03, 0.014, 0, 0.001]]] } }), // körük soluk alır gibi iner çıkar
  cag4: own({ bed: [['noise', 420, 2.4, 0.026, 0.08, 0.7], ['noise', 1150, 7, 0.009, 0.13, 0.85], ['noise', 170, 0.8, 0.018, 0.05, 0.5]], grain: { every: [6, 13], of: [[['noise', 700, 1500, 2.2, 0.012, 0, 1]], [['noise', 1300, 600, 2.6, 0.010, 0, 0.9]]] } }),
  cag5: own({ bed: [['sine', 65.4, 0, 0.034, 0.5, 0.85], ['triangle', 98, 0, 0.010, 0.5, 0.8], ['noise', 260, 1, 0.010, 0.1, 0.5]], grain: { every: [5, 9], of: [[['sine', 131, 130.4, 2.6, 0.013, 0, 0.5], ['sine', 196, 195.4, 2.2, 0.006, 0.2, 0.5]]] } }), // mühür nabız gibi atar
  /* VI–X */
  cag6: own({ bed: [['noise', 300, 1.8, 0.026, 0.07, 0.75], ['noise', 760, 4, 0.007, 0.12, 0.8], ['sine', 46, 0, 0.018, 0.06, 0.4]], grain: { every: [5, 11], of: [[['noise', 900, 320, 0.2, 0.020, 0, 0.004], ['noise', 700, 260, 0.16, 0.012, 0.28, 0.004], ['noise', 560, 220, 0.14, 0.007, 0.5, 0.004]]] } }),
  cag7: own({ bed: [['noise', 4600, 1.1, 0.006, 0.17, 0.55], ['noise', 210, 0.9, 0.014, 0.06, 0.5], ['sine', 82.4, 0, 0.010, 0.05, 0.5]], grain: { every: [1, 1], of: [[['square', 1900, 1500, 0.018, 0.008, 0, 0.001], ['square', 1900, 1500, 0.018, 0.003, 0.26, 0.001]], [['square', 1450, 1150, 0.018, 0.008, 0, 0.001], ['square', 1450, 1150, 0.018, 0.003, 0.26, 0.001]]] } }), // tik-tak ve yankısı
  cag8: own({ bed: [['sine', 43, 0, 0.026, 0.09, 0.4], ['noise', 180, 1, 0.016, 0.07, 0.6]], grain: { every: [1.9, 2.3], of: [[['sine', 62, 38, 0.3, 0.052, 0, 0.012], ['sine', 54, 34, 0.34, 0.034, 0.3, 0.012]]] } }),
  cag9: own({ bed: [['sine', 110, 0, 0.011, 0.05, 0.8], ['sine', 110.7, 0, 0.011, 0.04, 0.8], ['noise', 1600, 12, 0.005, 0.06, 0.8]], grain: { every: [7, 14], of: [[['sine', 440, 415, 3.6, 0.007, 0, 1.4]], [['sine', 329.6, 311, 4, 0.007, 0, 1.6]]] } }),
  cag10: own({ bed: [['sine', 41.2, 0, 0.032, 0.05, 0.4], ['triangle', 61.7, 0, 0.010, 0.07, 0.6], ['noise', 135, 0.8, 0.028, 0.04, 0.5]], grain: { every: [6, 12], of: [[['sine', 987, 980, 2.2, 0.006, 0, 0.003], ['sine', 2724, 2710, 0.9, 0.003, 0, 0.002]], [['sine', 82.4, 80, 3, 0.016, 0, 1]]] } }),
  ayna: own({ bed: [['sine', 146.8, 0, 0.010, 0.09, 0.8], ['sine', 147.5, 0, 0.010, 0.07, 0.8], ['noise', 2600, 9, 0.004, 0.08, 0.8]], grain: { every: [4, 8], of: [[['sine', 1318, 1314, 2.2, 0.007, 0, 0.3]], [['sine', 987, 984, 2.4, 0.007, 0, 0.3]]] } })
});
/* Sığınağın hâli (story.js → lobbyOf) → ortamı: ocak yalnızca iki kişilik evde yanar */
export const refugeSound = state => (state === 'sicak' || state === 'final_affet' ? 'ocak' : 'tas');
export const epochSound = (cag, ayna) => (ayna ? 'ayna' : cag ? `cag${cag}` : '');

const IN = 1.6, OUT = 0.9, LOW = 0.35;

/* audio: audio.js → { host(), onRun(fn) } • on(): Ortam Sesleri açık mı • timer: { set, clear }; testte elle yürür */
export function createAmbience({ audio, on, timer = { set: (fn, ms) => setTimeout(fn, ms), clear: id => clearTimeout(id) } }) {
  let want = '', now = null, held = false, low = false, noise = null, tick = 0; // want: ekranın istediği • now: çalan { id, ctx, gain, nodes }
  const level = () => (low ? LOW : 1);
  function buffer(ctx) { if (noise?.ctx === ctx) return noise.data; const data = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 3), ctx.sampleRate), c = data.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; noise = { ctx, data }; return data; }
  function ramp(p, v, sec, ctx) { const t = ctx.currentTime, was = p.value; p.cancelScheduledValues(t); p.setValueAtTime(was, t); p.linearRampToValueAtTime(v, t + sec); }
  const free = nodes => { for (const n of nodes) n.disconnect(); };

  function lay({ ctx, out }, [type, freq, q, vol, pace, deep]) {
    const g = ctx.createGain(), wave = ctx.createOscillator(), depth = ctx.createGain(), nodes = [g, wave, depth]; let src;
    if (type === 'noise') { src = ctx.createBufferSource(); src.buffer = buffer(ctx); src.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; src.connect(f); f.connect(g); nodes.push(f); }
    else { src = ctx.createOscillator(); src.type = type; src.frequency.value = freq; src.connect(g); }
    g.gain.value = vol * (1 - deep / 2); wave.frequency.value = pace; depth.gain.value = vol * deep / 2; wave.connect(depth); depth.connect(g.gain); g.connect(out); src.start(); wave.start(); nodes.push(src);
    return { nodes, stop(t) { src.onended = () => free(nodes); src.stop(t); wave.stop(t); } };
  }
  function drop({ ctx, out }, [type, from, to, dur, vol, delay, attack]) {
    const t = ctx.currentTime + delay, g = ctx.createGain(), nodes = [g]; let src, pitch;
    if (type === 'noise') { src = ctx.createBufferSource(); src.buffer = buffer(ctx); src.loop = true; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; pitch = f.frequency; src.connect(f); f.connect(g); nodes.push(f); } else { src = ctx.createOscillator(); src.type = type; pitch = src.frequency; src.connect(g); }
    nodes.push(src); pitch.setValueAtTime(from, t); pitch.exponentialRampToValueAtTime(Math.max(30, to), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * (0.7 + Math.random() * 0.3), t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(out); src.onended = () => free(nodes); src.start(t); src.stop(t + dur + 0.02);
  }
  /* Tane saati: bağlam uyuyorsa tane kurulmaz, yoksa hepsi dönüşte aynı anda çalardı. */
  function sprinkle() {
    const { grain } = AMBIENCES[now.id], [a, b] = grain.every; let turn = 0;
    const next = () => { tick = timer.set(() => { const h = audio.host(); if (!now) return; if (h?.ctx === now.ctx) for (const p of grain.of[a === b ? turn++ % grain.of.length : Math.random() * grain.of.length | 0]) drop({ ctx: h.ctx, out: now.gain }, p); next(); }, (a + Math.random() * (b - a)) * 1000); }; next();
  }
  function end(sec = OUT) {
    if (!now) return; const { ctx, gain, beds } = now, t = ctx.currentTime + sec; now = null; timer.clear(tick);
    try { ramp(gain.gain, 0, sec, ctx); let left = beds.length; for (const b of beds) { b.stop(t + 0.05); const last = b.nodes.at(-1), done = last.onended; last.onended = () => { done(); if (!--left) gain.disconnect(); }; } } catch { /* bağlam kapanmış */ }
  }
  /* İstenen ile çalan burada eşlenir; her değişiklik buradan geçer. */
  function sync() {
    const h = audio.host(), id = !held && on() && Object.hasOwn(AMBIENCES, want) ? want : ''; if (now && (now.id !== id || h && h.ctx !== now.ctx)) end();
    if (!id || now || !h) return;
    try { const gain = h.ctx.createGain(); gain.gain.value = 0; gain.connect(h.out); now = { id, ctx: h.ctx, gain, beds: AMBIENCES[id].bed.map(b => lay({ ctx: h.ctx, out: gain }, b)) }; ramp(gain.gain, level(), IN, h.ctx); sprinkle(); } catch { now = null; }
  }
  audio.onRun(sync);
  return {
    play(id) { want = id; sync(); }, stop() { want = ''; sync(); }, sync,
    /* Duraklatma: susar, sürdürünce aynı ortam geri gelir. */
    hold(v) { held = v; sync(); },
    /* Sahne: konuşmanın altında kısılır. */
    soften(v) { low = v; if (now) try { ramp(now.gain.gain, level(), 0.5, now.ctx); } catch { /* bağlam kapanmış */ } },
    state: () => ({ istenen: want, calan: now?.id || '', duruyor: held, kisik: low })
  };
}
export const NO_AMBIENCE = own({ play() {}, stop() {}, sync() {}, hold() {}, soften() {}, state: () => ({ istenen: '', calan: '', duruyor: false, kisik: false }) });
