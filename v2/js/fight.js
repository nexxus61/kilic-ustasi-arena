/* ============================================================================
 * fight.js — Savaş oturumu: motoru (core/), çizimi (view/) ve kabuğun ekranını, girdisini, sesini birbirine bağlayan kare döngüsü.
 * Motor sabit adımla yürür; ekran 60, 90 veya 120 Hz olsa da savaş aynı hızdadır. Kaydı bilmez, olanı çağırana bildirir.
 * ==========================================================================*/
import { ROLES, TICK } from './core/tuning.js';
import { createBattle, isOver, step } from './core/battle.js';
import { createScene } from './view/scene.js';
import { showFight } from './shell/fight-screen.js';

/* Vuruş ağırlığı: isabette savaş çok kısa donar (ms). */
const FREEZE = { olum: 48, kalkan_kir: 60, yara: 55, kusursuz: 40, duvar: 40, yere_vur: 24, cakil: 40, siper: 45, carpti: 24 };
const START = { hamle: 'hamle', atla: 'hamle', halka: 'halka' };
const SOUND = { isabet: e => (e.crit ? 'kritik' : e.heavy ? 'agir' : 'vurus'), blok: () => 'blok', kalkan_kir: () => 'kalkan_kir', savurus: e => (e.step === 2 ? 'savurus_agir' : 'savurus'), atil: () => 'atil', kusursuz: () => 'kusursuz', don: () => 'don',
  kilit: e => (e.kind === 'ok' ? 'kilit_ok' : 'kilit'), saldiri: e => START[e.kind] || '', yere_vur: () => 'yere_vur', cakil: () => 'cakil', yarik: () => 'cakil', ok_at: () => 'ok_at', ok_kes: () => 'blok', yara: () => 'yara', sersem: () => 'sersem', duvar: () => 'yere_vur', carpti: () => 'yere_vur', siper: () => 'savustur',
  olum: e => (e.boss ? 'boss_olum' : 'olum'), ofke: () => 'ofke', cagri: () => 'cagri', temiz: e => (e.gold ? 'altin' : 'temiz'), yenilgi: () => 'yenilgi' };
const TIPS = {
  hamleci: 'Uyarı kilitlenip beyaz kenar alınca yana çekil. Iskalayınca kısa süre açık kalır.',
  okcu: 'Çizgi kalınlaşınca yana kay. DÖN okları düşürür, araya giren rakip oku yer.',
  kalkanli: 'Önden vurma: arkasına ATIL, DÖN ile kalkanını kır ya da o vurduktan sonra saldır.',
  bekci: 'Kızıl alanın dışına çık, baltası yere inince vur.'
};
/* Boss her perdede yeni bir hamleyle gelir. */
const BOSS_TIPS = { 1: 'Savurur ve üstüne atlar. Kızıl alandan çık, baltası yere inince vur.', 2: 'Yeni hamlesi: büyüyen halka. Sana değmeden ATIL ile içinden geç.', 3: 'Yeni hamlesi: üç yarık. Çizgilerin arasına gir.' };
const MAX_LAG = 0.1; // sn; sekme takılırsa savaş ileri sarmaz

/* setup(): createBattle ayarları, her başlangıçta yeniden okunur • gold(): eldeki altın (yoksa sayaç çizilmez) • lessons: { bölüm: ipucu }
 * known(rol), onMeet(rol): daha önce görüldü mü • onRoom(w, bölüm), onPause(w), onLost(w): kaydın işleneceği anlar
 * onResult(w, { again, leave }): { heading, record, rows, note, actions } • onLeave(): ekran kapandı */
export function startFight({ title, setup, gold = null, lessons = {}, known = null, onMeet = () => {}, onRoom = () => {}, onPause = () => {}, onLost = () => {}, onResult, onLeave, input, audio, quality }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const screen = showFight({ input, onPause: pause, gold: !!gold });
  const scene = createScene(screen.canvas, { calm });
  let w, met, seed = Date.now() % 2147483647, raf = 0, last = 0, debt = 0, freeze = 0, slow = 0, over = 0, running = false, ended = false, stopped = false;

  function begin() {
    seed = (seed * 16807 + 11) % 2147483647;
    w = createBattle({ ...setup(), seed }); met = new Set();
    debt = freeze = slow = over = 0; ended = false;
    input.clear(true); screen.close(); if (gold) screen.gold(gold()); layout(); run();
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
    const h = w.hero, { dash, spin } = h.kit;
    screen.life(h.hp, h.hpMax, h.shield);
    screen.cool('atil', h.kit.has.cift && h.spare ? 0 : Math.min(1, h.dashRest / dash.rest)); if (h.kit.has.cift) screen.steps(h.dashRest <= 0 ? 2 : h.spare); screen.cool('don', Math.min(1, h.spinRest / spin.rest));
    showBoss();
    if (isOver(w) && !ended && (over += dt) > (w.phase === 'lost' ? 1.1 : 0.4)) finish();
  }
  function showBoss() {
    if (!w.plan.rooms[w.room].boss) return;
    const b = w.enemies.find(e => ROLES[e.role].boss);
    if (b) screen.boss(ROLES[b.role].ad, Math.max(0, b.hp / b.hpMax), b.state === 'stagger' ? 0 : b.poise / b.poiseMax, b.rage);
  }
  function react() {
    for (const e of w.events) {
      scene.react(e);
      const sound = SOUND[e.type]?.(e); if (sound) audio.play(sound);
      const ms = e.type === 'isabet' ? (e.crit ? 50 : e.heavy ? 42 : 20) : e.boss && e.type === 'olum' ? 140 : FREEZE[e.type]; if (ms && !calm) freeze = Math.max(freeze, ms);
      if (e.type === 'yenilgi' || e.type === 'temiz') slow = e.type === 'yenilgi' ? 0.8 : e.boss ? 1.1 : 0.4;
      if (e.type === 'oda') enter(e.room);
      if (e.type === 'yenilgi') onLost(w); // hemen: sonuç ekranını beklemeden kapatan yenilgiden kaçamasın
      if (e.type === 'temiz') {
        if (e.bolum) onRoom(w, e.bolum);
        if (gold) screen.gold(gold());
        if (quality.settle()) layout(); // çözünürlük yalnızca iki oda arasında değişir
      }
    }
    w.events.length = 0;
  }
  function enter(room) {
    const { bolum, boss } = w.plan.rooms[room], first = w.act ? (w.plan.rooms[0].bolum - 1) % 10 : 0;
    screen.rooms(room + first, w.rooms.length + first, boss);
    const fresh = w.rooms[room].flat().find(role => !met.has(role) && !known?.(role));
    if (fresh) { met.add(fresh); onMeet(fresh); }
    const tip = boss ? BOSS_TIPS[w.act] || TIPS.bekci : lessons[bolum] || (fresh ? `${ROLES[fresh].ad}: ${TIPS[fresh]}` : '');
    screen.say(boss ? ROLES.bekci.ad : bolum ? `Bölüm ${bolum}` : `Oda ${room + 1}`, tip, tip ? 5200 : 1400);
  }

  function pause() {
    if (!running || isOver(w)) return;
    halt(); input.clear(true); onPause(w);
    const road = !!w.act;
    screen.paused({ title: title(), note: road ? 'Çıkarsan bu odaya şimdiki canınla dönersin.' : '', onResume() { screen.close(); input.clear(true); run(); }, onRestart: road ? null : again, onLeave: () => leave() });
    layout();
  }
  function again() { halt(); begin(); }
  function leave(next = onLeave) { stop(); next(); }
  function finish() {
    ended = true; halt(); input.clear();
    const { tally: s } = w, won = w.phase === 'won', worst = Object.entries(s.by).sort((a, b) => b[1] - a[1]), out = onResult(w, { again, leave });
    const time = `${Math.floor(w.time / 60) ? `${Math.floor(w.time / 60)} dk ` : ''}${Math.floor(w.time % 60)} sn`;
    screen.result({
      heading: out.heading || (won ? 'Kazandın' : 'Yenildin'), record: out.record,
      rows: [...out.rows, ['Süre', time], ['Yediğin darbe', worst.length ? worst.map(([role, n]) => `${ROLES[role].ad} ${n}`).join(' • ') : 'Hiç'], ['Kusursuz kaçınma', String(s.perfect)], ['Boşa savuruş', `${s.missed} / ${s.swings}`]],
      notes: [out.note, !won && worst.length ? `${ROLES[worst[0][0]].ad}: ${TIPS[worst[0][0]]}` : ''], actions: [...out.actions, ['Menüye Dön', () => leave()]]
    });
  }
  function stop() { if (stopped) return; halt(); stopped = true; observer?.disconnect(); window.removeEventListener('keydown', onKey); input.clear(); screen.leave(); }
  function onKey(e) { if (e.code === 'Escape' || e.code === 'KeyP') { if (running) pause(); else if (!ended) screen.resume(); } }

  const observer = window.ResizeObserver ? new ResizeObserver(layout) : null;
  observer?.observe(screen.canvas);
  window.addEventListener('keydown', onKey);
  begin();
  if (!screen.touch && w.plan.rooms[0].bolum <= 1) setTimeout(() => { if (running && w.room === 0) screen.say('WASD ile yürü', 'Boşluk veya sol tık: VUR • Shift: ATIL • E:\u00a0DÖN • Esc: duraklat', 5200); }, 5400);
  return { pause, stop, active: () => running, restyle: () => scene.restyle(quality.profile()), battle: () => w };
}
