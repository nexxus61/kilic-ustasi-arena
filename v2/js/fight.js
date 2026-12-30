/* ============================================================================
 * fight.js — Savaş oturumu: motoru (core/), çizimi (view/) ve kabuğun ekranını, girdisini, sesini birbirine bağlayan kare döngüsü.
 * Motor sabit adımla yürür; ekran 60, 90 veya 120 Hz olsa da savaş aynı hızdadır.
 * ==========================================================================*/
import { HERO, LEVELS, ROLES, TICK, TRIALS } from './core/tuning.js';
import { createBattle, isOver, step } from './core/battle.js';
import { createScene } from './view/scene.js';
import { showFight } from './shell/fight-screen.js';

/* Vuruş ağırlığı: isabette savaş çok kısa donar (ms). */
const FREEZE = { olum: 48, kalkan_kir: 60, yara: 55, kusursuz: 40, duvar: 40, yere_vur: 24 };
const SOUND = { isabet: e => (e.heavy ? 'agir' : 'vurus'), blok: () => 'blok', kalkan_kir: () => 'kalkan_kir', savurus: e => (e.step === 2 ? 'savurus_agir' : 'savurus'), atil: () => 'atil', kusursuz: () => 'kusursuz', don: () => 'don',
  kilit: e => (e.role === 'okcu' ? 'kilit_ok' : 'kilit'), saldiri: e => (e.role === 'hamleci' ? 'hamle' : ''), yere_vur: () => 'yere_vur', ok_at: () => 'ok_at', ok_kes: () => 'blok', yara: () => 'yara', sersem: () => 'sersem', duvar: () => 'yere_vur', olum: () => 'olum', temiz: () => 'temiz', yenilgi: () => 'yenilgi' };
const TIPS = {
  hamleci: 'Uyarı kilitlenip beyaz kenar alınca yana çekil. Iskalayınca kısa süre açık kalır.',
  okcu: 'Çizgi kalınlaşınca yana kay. DÖN okları düşürür, araya giren rakip oku yer.',
  kalkanli: 'Önden vurma: arkasına ATIL, DÖN ile kalkanını kır ya da o vurduktan sonra saldır.'
};
const MAX_LAG = 0.1; // sn; sekme takılırsa savaş ileri sarmaz

export function startFight({ trial, level, seed, input, audio, quality, onResult, onLeave }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const screen = showFight({ title: `${TRIALS[trial].ad} • ${LEVELS[level].ad}`, input, onPause: pause });
  const scene = createScene(screen.canvas, { calm });
  let w, met, raf = 0, last = 0, debt = 0, freeze = 0, slow = 0, over = 0, running = false, ended = false, stopped = false;

  function begin(nextSeed) {
    w = createBattle({ trial, level, seed: nextSeed }); met = new Set();
    debt = freeze = slow = over = 0; ended = false;
    input.clear(true); screen.close(); layout(); run();
  }
  function layout() {
    if (stopped) return;
    const { clientWidth: cw, clientHeight: ch } = screen.canvas;
    if (!cw || !ch) return;
    quality.settle();
    scene.resize(cw, ch, screen.insets(), quality.pixelRatio(cw, ch, window.devicePixelRatio || 1), quality.profile());
    if (w && !running) scene.draw(w, 1, 0);
  }
  function run() { if (running || stopped) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function halt() { running = false; cancelAnimationFrame(raf); }

  function frame(t) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    const ms = last ? t - last : 0; last = t;
    quality.frame(ms);
    const dt = Math.min(MAX_LAG, ms / 1000);
    if (freeze > 0) freeze -= ms;
    else { slow = Math.max(0, slow - dt); debt += dt * (slow > 0 ? 0.35 : 1); }
    while (debt >= TICK && freeze <= 0) { debt -= TICK; step(w, input); react(); }
    scene.draw(w, Math.min(1, debt / TICK), dt);
    screen.life(w.hero.hp, w.hero.hpMax);
    screen.cool('atil', Math.min(1, w.hero.dashRest / HERO.dash.rest)); screen.cool('don', w.hero.spinRest / HERO.spin.rest);
    if (isOver(w) && !ended && (over += dt) > (w.phase === 'lost' ? 1.1 : 0.4)) finish();
  }
  function react() {
    for (const e of w.events) {
      scene.react(e);
      const sound = SOUND[e.type]?.(e); if (sound) audio.play(sound);
      const ms = e.type === 'isabet' ? (e.heavy ? 42 : 20) : FREEZE[e.type]; if (ms && !calm) freeze = Math.max(freeze, ms);
      if (e.type === 'yenilgi' || e.type === 'temiz') slow = e.type === 'yenilgi' ? 0.8 : 0.4;
      if (e.type === 'oda') enter(e.room);
      if (e.type === 'temiz' && quality.settle()) layout(); // çözünürlük yalnızca iki oda arasında değişir
    }
    w.events.length = 0;
  }
  function enter(room) {
    screen.rooms(room, w.rooms.length);
    const fresh = w.rooms[room].flat().find(role => !met.has(role));
    if (fresh) met.add(fresh);
    screen.say(`Oda ${room + 1}`, fresh ? `${ROLES[fresh].ad}: ${TIPS[fresh]}` : '', fresh ? 5200 : 1400);
  }

  function pause() {
    if (!running || isOver(w)) return;
    halt(); input.clear(true);
    screen.paused({ onResume() { screen.close(); input.clear(true); run(); }, onRestart: again, onLeave: leave });
    layout();
  }
  const again = () => { halt(); begin((seed = (seed * 16807 + 11) % 2147483647)); };
  function leave() { stop(); onLeave(); }
  function finish() {
    ended = true; halt(); input.clear();
    const { tally: s } = w, won = w.phase === 'won', worst = Object.entries(s.by).sort((a, b) => b[1] - a[1]);
    const time = `${Math.floor(w.time / 60) ? `${Math.floor(w.time / 60)} dk ` : ''}${Math.round(w.time % 60)} sn`;
    screen.result({
      won, record: onResult(w),
      rows: [['Oda', `${won ? w.rooms.length : w.room + 1} / ${w.rooms.length}`], ['Süre', time], ['Yediğin darbe', worst.length ? worst.map(([role, n]) => `${ROLES[role].ad} ${n}`).join(' • ') : 'Hiç'],
        ['Kusursuz kaçınma', String(s.perfect)], ['Boşa savuruş', `${s.missed} / ${s.swings}`]],
      tip: worst.length ? `${ROLES[worst[0][0]].ad}: ${TIPS[worst[0][0]]}` : '', onRestart: again, onLeave: leave
    });
  }
  function stop() { if (stopped) return; halt(); stopped = true; observer?.disconnect(); window.removeEventListener('keydown', onKey); input.clear(); screen.leave(); }
  function onKey(e) { if (e.code === 'Escape' || e.code === 'KeyP') { if (running) pause(); else if (!ended) screen.canvas.parentElement.querySelector('.sheet .btn')?.click(); } }

  const observer = window.ResizeObserver ? new ResizeObserver(layout) : null;
  observer?.observe(screen.canvas);
  window.addEventListener('keydown', onKey);
  begin(seed);
  if (!screen.touch) setTimeout(() => { if (running && w.room === 0) screen.say('WASD ile yürü', 'Boşluk veya sol tık: VUR • Shift: ATIL • E:\u00a0DÖN • Esc: duraklat', 5200); }, 5400);
  return { pause, stop, active: () => running, restyle: () => scene.restyle(quality.profile()), battle: () => w };
}
