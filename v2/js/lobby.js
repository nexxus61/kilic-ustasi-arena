/* ============================================================================
 * lobby.js — Savaş dışındaki oyun: yol, Demirci ve antrenman. Kuralların sayılarını ekran metnine çevirir, savaşı açar ve
 * sonucunu kayda işler. Kaydın kendisini, kapıyı ve ayarları main.js getirir.
 * ==========================================================================*/
import { HERO, LEVELS, TICK, TRIALS } from './core/tuning.js';
import { createBattle, step } from './core/battle.js';
import { ACT, ACTS, OPEN, actGold, actOf, actPlan, goldAt, lastAct } from './core/road.js';
import { MAX_LEVEL, PARTS, STAMP_AT, WEIGHTS, blocked, capOf, kitOf, opensAt, priceOf, setStamp, setWeight, spentOn, takeApart, upgrade } from './core/forge.js';
import { clearRoom, earn, leaveRoom, recordKey, recordResult } from './core/save.js';
import { drawHero, drawSlash } from './view/figures.js';
import { ask, toast } from './shell/screens.js';
import { controlsCard, createRoadCard, createTrialCard, showForge } from './shell/lobby-screen.js';
import { startFight } from './fight.js';

const LESSONS = {
  1: 'VUR\'a basılı tut, uyarının içinden çık. Hamleci ıskalayınca açık kalır.',
  2: 'ATIL: darbeden hemen önce atılırsan rakipler yavaşlar ve ATIL geri gelir.',
  3: 'DÖN: çevreni saran rakiplerin hepsini keser ve iter.'
};
const known = (list, id, fallback) => (Object.hasOwn(list, id ?? '') ? id : fallback);
const names = list => Object.fromEntries(Object.entries(list).map(([id, v]) => [id, v.ad]));

/* getSave(): canlı kayıt • persist(): kaydı yazar • frozen(): kayıt salt okunur mu • home(kartlar): menüyü kurar • onAway(): menüden çıkılıyor */
export function createLobby({ getSave, persist, frozen = () => false, settings, input, audio, quality, log = () => {}, home, onAway = () => {} }) {
  const road = createRoadCard(), touch = window.matchMedia('(any-pointer: coarse)').matches;
  const picked = { trial: known(TRIALS, settings.get('deneme'), 'karma'), level: known(LEVELS, settings.get('zorluk'), 'kolay') };
  let fight = null, forge = null, trial = null, chosen = 0, stopAnvil = null; // chosen: elle seçilen perde, 0: kaldığın yer

  /* ==================== MENÜ ==================== */
  function open() {
    fight = null; closeForge();
    trial = createTrialCard({
      trials: names(TRIALS), levels: names(LEVELS), picked, record: best,
      onPick(p) { settings.set('deneme', p.trial); settings.set('zorluk', p.level); }, onPlay: playTrial
    });
    home([road.root, trial.root, controlsCard(touch
      ? ['Yürü: ekranın sol tarafına dokunup sürükle.', 'VUR: basılı tut. Üçüncü savuruş en sertidir.', 'ATIL: darbeden hemen önce atılırsan rakipler yavaşlar ve ATIL geri gelir.', 'DÖN: çevreni keser, kalkanı kırar, okları düşürür.']
      : ['Yürü: WASD veya oklar.', 'VUR: Boşluk veya sol tık, basılı tut. Üçüncü savuruş en sertidir.', 'ATIL: Shift. Darbeden hemen önce atılırsan rakipler yavaşlar.', 'DÖN: E. Çevreni keser, kalkanı kırar, okları düşürür.'])]);
    showRoad();
  }
  function showRoad() {
    const s = getSave(), last = lastAct(s.enBolum), wait = s.kosu, at = wait ? actOf(wait.bolum) : last, act = chosen && chosen <= last ? chosen : at;
    const done = actOf(s.enBolum + 1) - 1, left = Math.max(0, act * ACT - Math.max(s.enBolum, (act - 1) * ACT)), resume = wait && at === act;
    road.show({
      gold: s.altin, title: s.enBolum >= OPEN ? 'Yolun açık kısmı bitti' : wait ? `Bölüm ${wait.bolum}` : `Bölüm ${(last - 1) * ACT + 1}`, picked: act,
      acts: Array.from({ length: ACTS }, (_, i) => { const n = i + 1, state = n <= done ? 'gecti' : n <= last ? 'acik' : 'kilit'; return { n, state, text: state === 'gecti' ? 'geçildi' : state === 'kilit' ? 'kilitli' : s.enBolum >= (n - 1) * ACT + 1 ? `${s.enBolum - (n - 1) * ACT} / ${ACT}` : 'sırada' }; }),
      note: `Bölüm ${(act - 1) * ACT + 1}–${act * ACT}. Sonunda Zindan Bekçisi bekler. ${left === ACT ? `${actGold(act)} altın.` : left ? 'Geçtiğin bölümler yarım altın verir.' : `Yeniden geçmek ${Math.round(actGold(act) / 2)} altın verir.`}`,
      main: resume ? { text: `Devam Et • Bölüm ${wait.bolum} (can %${Math.max(1, Math.round(wait.can * 100))})`, run: () => playRoad(act, wait.bolum, wait.can) } : { text: `Savaşa Gir • Perde ${act}`, run: () => fresh(act) },
      extra: resume ? { text: 'Perdeye Baştan Başla', run: () => fresh(act) } : null,
      forge: { note: forgeNote(s), run: openForge }, pick(n) { chosen = n; showRoad(); }
    });
  }
  const ready = s => Object.keys(PARTS).filter(p => !blocked(s, p)).length;
  const forgeNote = s => { const n = ready(s); return n ? `${n} parçayı dövebilirsin` : 'Kılıcını ve zırhını güçlendir'; };
  const best = (id, level) => {
    const r = getSave().deneme[recordKey(id, level)], rooms = TRIALS[id].rooms.length;
    return !r?.oda ? `${rooms} oda` : r.sure ? `Bitti • ${(r.sure / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sn` : `En iyi: ${r.oda} / ${rooms} oda`;
  };
  async function fresh(act) {
    const { kosu } = getSave();
    if (kosu && kosu.bolum > (actOf(kosu.bolum) - 1) * ACT + 1 && !await ask('Kaldığın yer silinsin mi?', `Bölüm ${kosu.bolum} seni bekliyor. Perde ${act} baştan başlarsa oraya bu canla dönemezsin. Altının ve Demirci'n kalır.`, 'Evet, baştan başla')) return;
    playRoad(act, (act - 1) * ACT + 1, 1);
  }

  /* ==================== SAVAŞ ==================== */
  const away = () => { closeForge(); onAway(); window.scrollTo(0, 0); chosen = 0; };
  const spare = { input, audio, quality };
  function playRoad(act, first, life) {
    away();
    let paid = 0;
    const settle = () => { log(`yol: bölüm ${getSave().enBolum}, ${getSave().altin} altın`); persist(); };
    fight = startFight({
      ...spare, title: () => `Perde ${act}`, gold: () => getSave().altin, lessons: LESSONS,
      setup() { const s = getSave(); paid = 0; return { plan: actPlan(act, s.enBolum, first), kit: kitOf(s.demirci), life }; },
      known: role => getSave().tanidik.includes(role), onMeet(role) { getSave().tanidik.push(role); },
      onRoom(w, n) {
        const s = getSave(), won = goldAt(n, n <= s.enBolum);
        earn(s, won); paid += won; clearRoom(s, n, Math.min(1, w.hero.hp / w.hero.hpMax + w.plan.heal)); settle();
      },
      /* Can, çıkış anındaki candır: çıkıp girmek iyileştirmez. Oda temizlendiyse sıradaki oda zaten yazılmıştır. */
      onPause(w) { if (w.phase === 'intro' || w.phase === 'fight') { leaveRoom(getSave(), w.plan.rooms[w.room].bolum, w.hero.hp / w.hero.hpMax); persist(); } },
      onLost() { getSave().kosu = null; first = (act - 1) * ACT + 1; life = 1; settle(); },
      onResult(w, { again, leave }) {
        const s = getSave(), won = w.phase === 'won', n = w.plan.rooms[w.room].bolum, more = won && act < ACTS, can = ready(s);
        const next = [more ? `Sonraki Perde • ${act + 1}` : `Perdeyi Tekrarla`, () => { if (more) act++; first = (act - 1) * ACT + 1; life = 1; again(); }], retry = ['Perde Başından Dene', again], smith = [can ? `Demirci • ${forgeNote(s)}` : 'Demirci', () => leave(openForge)];
        return {
          heading: won ? `Perde ${act} bitti` : 'Yenildin', record: won && act === ACTS ? 'Açık olan yolun sonuna geldin. Devamı sonraki parçalarda gelecek.' : '',
          rows: [won ? ['Geçtiğin bölüm', String(n)] : ['Düştüğün bölüm', String(n)], ['Kazandığın altın', String(paid)]],
          note: won || !can ? '' : 'Altının sende kaldı. Demirci\'de güçlenip yeniden dene.', actions: won ? [next, smith] : can ? [smith, retry] : [retry, smith]
        };
      },
      onLeave: open
    });
  }
  function playTrial({ trial: id, level }) {
    away();
    log(`antrenman: ${id} ${level}`);
    fight = startFight({
      ...spare, title: () => `${TRIALS[id].ad} • ${LEVELS[level].ad}`, setup: () => ({ trial: id, level }),
      onResult(w, { again }) {
        const better = recordResult(getSave(), w); persist();
        log(`antrenman ${id} ${level} ${w.phase === 'won' ? 'bitti' : `oda ${w.room + 1}`} • ${Math.round(w.time)} sn • darbe ${JSON.stringify(w.tally.by)} • kusursuz ${w.tally.perfect}`);
        return { record: better && !frozen() ? 'Yeni en iyi sonucun!' : '', rows: [['Oda', `${w.phase === 'won' ? w.rooms.length : w.room + 1} / ${w.rooms.length}`]], actions: [['Tekrar Oyna', again]] };
      },
      onLeave: open
    });
  }

  /* ==================== DEMİRCİ ==================== */
  function openForge() {
    fight = null; onAway();
    forge = showForge({ onBack: open });
    stopAnvil = runAnvil(forge.canvas, () => getSave().demirci);
    showParts();
  }
  function closeForge() { stopAnvil?.(); stopAnvil = forge = null; }
  function showParts() {
    const s = getSave(), d = s.demirci, kit = kitOf(d), cap = capOf(s.enBolum), wait = s.kosu, act = wait ? actOf(wait.bolum) : lastAct(s.enBolum), back = spentOn(d);
    const change = (ok, sound) => { if (!ok) return; persist(); audio.play(sound); showParts(); };
    forge.show({
      gold: s.altin, stats: `Can\u00a0${kit.hp} • Vuruş\u00a0${kit.swing.map(c => Math.round(c.dmg)).join('\u00a0/\u00a0')} • Kritik\u00a0%${Math.round(kit.crit * 100)} • Üç\u00a0savuruş\u00a0${kit.swing.reduce((t, c) => t + c.windup + c.active + c.recover, 0).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}\u00a0sn`,
      fight: wait ? { text: `Devam Et • Bölüm ${wait.bolum}`, run: () => playRoad(act, wait.bolum, wait.can) } : { text: `Savaşa Gir • Perde ${act}`, run: () => fresh(act) },
      weights: Object.entries(WEIGHTS).map(([id, w]) => ({ id, ad: w.ad, ne: w.ne, on: d.agirlik === id, run: () => change(setWeight(s, id), 'blok') })),
      refund: back ? { text: `Parçaları Sök (${back.toLocaleString('tr-TR')} altın geri gelir)`, run: refund } : null,
      parts: Object.entries(PARTS).map(([id, p]) => {
        const level = d.seviye[id], stop = blocked(s, id), price = stop === 'son' || stop === 'kilit' ? 0 : priceOf(level);
        return {
          id, ad: p.ad, ne: p.ne, level, max: MAX_LEVEL, cap, now: p.etki(level), next: level < MAX_LEVEL ? p.etki(level + 1) : '', price, blocked: stop,
          why: stop === 'son' ? 'En üst seviye' : stop === 'kilit' ? `Seviye ${level + 1}, Bölüm ${opensAt(level + 1)} açılınca gelir` : stop === 'altin' ? `${(price - s.altin).toLocaleString('tr-TR')} altın daha gerekiyor.` : '',
          run: () => change(upgrade(s, id), 'dovme'),
          stamps: { open: level >= STAMP_AT, text: `Seviye ${STAMP_AT} olunca iki damgadan birini seçersin: ${p.damga.map(x => x.ad).join(' veya ')}.`, list: p.damga.map(x => ({ id: x.id, ad: x.ad, ne: x.ne, on: d.damga[id] === x.id, run: () => change(setStamp(s, id, x.id), 'kritik') })) }
        };
      })
    });
  }
  async function refund() {
    if (!await ask('Parçalar sökülsün mü?', 'Bütün seviyeler ve damgalar sıfırlanır, harcadığın altının tamamı geri gelir.', 'Evet, sök') || !forge) return;
    const back = takeApart(getSave()); persist(); toast(`${back.toLocaleString('tr-TR')} altın geri geldi.`); showParts();
  }

  return {
    open, fight: () => fight,
    /* Kayıt dışarıdan değişti (başka sekme, baştan başlatma): açık ekran yeni kayıtla çizilir. */
    refresh() { if (forge) showParts(); else if (!fight && trial) { chosen = 0; showRoad(); trial.show(); } },
    stop() { fight?.stop(); closeForge(); fight = trial = null; }
  };
}

/* Örsün başındaki deneme: kahraman kuşandığı kılıcı savurur. Hız, boy ve renk savaştakinin aynısıdır. */
const SWING = { move: () => ({ x: 0, y: 0 }), held: () => true, consume: () => false };
function runAnvil(canvas, forge) {
  const g = canvas.getContext('2d'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, last = 0, debt = 0, seen = '', w = null;
  function frame(t) {
    raf = requestAnimationFrame(frame);
    const now = JSON.stringify(forge());
    if (now !== seen || !w) { seen = now; w = createBattle({ kit: kitOf(forge()) }); w.phase = 'resim'; w.hero.face = 0; }
    const cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return;
    const ratio = Math.min(2, window.devicePixelRatio || 1), W = Math.round(cw * ratio), H = Math.round(ch * ratio), h = w.hero;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    debt = calm ? 0 : Math.min(0.1, debt + (last ? (t - last) / 1000 : 0)); last = t;
    while (debt >= TICK) { debt -= TICK; const { x, y } = h; step(w, SWING); h.x = x; h.y = y; h.vx = h.vy = 0; h.face = h.aim = 0; w.events.length = 0; }
    const z = ch / 210 * ratio;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#231d29'; g.fillRect(0, 0, W, H);
    g.setTransform(z, 0, 0, z, W / 2 - 34 * z, H / 2);
    g.strokeStyle = 'rgba(255,255,255,0.07)'; g.lineWidth = 2; for (const r of [HERO.swing[0].reach, HERO.swing[0].reach * 1.35]) { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
    drawHero(g, h, 0, 0, true); drawSlash(g, h, 0, 0);
  }
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
