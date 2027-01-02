/* ============================================================================
 * fight.js — Savaş oturumu: motoru (core/), çizimi (view/) ve kabuğun ekranını, girdisini, sesini birbirine bağlayan kare döngüsü.
 * Motor sabit adımla yürür; ekran 60, 90 veya 120 Hz olsa da savaş aynı hızdadır. Kaydı bilmez, olanı çağırana bildirir.
 * ==========================================================================*/
import { ROLES, TICK, TRAPS } from './core/tuning.js';
import { HAZARDS, clearHazards } from './core/hazards.js';
import { formatBig } from './core/big.js';
import { createBattle, isOver, revive, step } from './core/battle.js';
import { openMoment } from './core/moment.js';
import { ULTIS } from './core/ulti.js';
import { TRAITS } from './core/traits.js';
import { createScene } from './view/scene.js';
import { freezeOf, slowOf, soundOf } from './view/reactions.js';
import { showFight } from './shell/fight-screen.js';
import { runMeeting } from './practice.js';
import { NO_AMBIENCE, epochSound } from './shell/ambience.js';
import { AGE_NAMES, FOES, TIPS, bossTip, habitLine, moveTexts } from './lore.js';
import { percent, txt } from './core/i18n.js';

const nameOf = id => (ROLES[id] || TRAPS[id] || HAZARDS[id]).ad, GRAND = [500, 750, 1000]; // rakip, tuzak veya çağ tehlikesi • sahnesi olan bölümler
const MAX_LAG = 0.1; // sn; sekme takılırsa savaş ileri sarmaz
const BREATH = 1.6, KEEP = 5; // sn; yarıda kalan dalgaya dönünce savaş bu kadar durur ki eller yerini bulsun • uygulama haber vermeden ölürse en çok bu kadarı kaybolur

/* setup(): createBattle ayarları, her başlangıçta yeniden okunur; an: yarıda kalan savaşın kopyası (moment.js), varsa oradan sürülür • gold(): eldeki altın (yoksa sayaç çizilmez) • lessons: { bölüm: ipucu }
 * known(ad), onMeet(ad): rakip veya tuzak daha önce tanıtıldı mı, tanıtıldı • onBegin(w): savaş kuruldu, haberleri dinlenebilir • onRoom(w, bölüm, iz), onPause(w), onLost(w): kaydın işleneceği anlar • keeps: savaş sürerken de arada bir onPause çağrılır • extra(w, yenile): duraklatma kartının ek düğmesi { text, ico, off, run } veya null
 * interlude(an, bölüm): 'oda', 'esik', 'temiz' veya 'ara' (sıradaki oda gelmeden) anının sahnesi; işlev verirse savaş durur, bitince çağrılan sürdürür. İşlev (sürdür, ekran, w) alır • hushed(bölüm): bu zafer sessizdir • onEnter(bölüm): odaya girildi • stance(): tanıtım kartında dövüşen kahramanın takımı • bossOf(boss): bossun ekrandaki adı
 * wordsOf(bölüm, 'entry' | 'defeat'): bossun bandı { ad, text, ms } veya null • oathOf(ulti, basıldı mı): ultinin yemini, söylenmeyecekse null
 * onResult(w, { again, leave, rise }): { heading, record, gains, rows, news, whisper, note, actions } • onLeave(): ekran kapandı
 * probe: { before(w), after(w) } v2 Admin'in deneme müdahalesi, her adımın iki yanında; boşken savaş kendi başınadır • probe.open(): paneli açar, varsa duraklatma kartında düğmesi durur */
const HUSHES = new Set(['tehlike_sondu', 'temiz', 'oda', 'yenilgi', 'kacis', 'faz']); // tehlikenin adı bunlardan sonrasına kalmaz
export function startFight({ title, setup, gold = null, lessons = {}, known, onMeet, onBegin = () => {}, onRoom = () => {}, onPause = () => {}, keeps = false, extra = () => null, onLost = () => {}, onEnter = () => {}, interlude = () => null, hushed = () => false, stance, bossOf = chief => chief?.ad || '', wordsOf = () => null, oathOf = () => null, probe = {}, onResult, onLeave, input, audio, ambience = NO_AMBIENCE, quality, feel }) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const screen = showFight({ input, onPause: pause, gold: !!gold, short: n => (n < 1e4 ? String(n) : formatBig(n)) });
  const scene = createScene(screen.canvas, { calm, steady: () => !feel.on('sarsinti'), floor: () => dressOf(w) });
  let dressed = '';
  const ageOf = w => w?.plan.rooms[w.room]?.cag ?? w?.plan.cag, dressOf = w => ({ ayna: !!w?.plan.duel, cag: ageOf(w), oda: w?.act && GRAND.includes(w.plan.rooms[w.room].bolum) ? w.plan.rooms[w.room].bolum : 0, amblem: w?.hero.kit.style?.amblem });
  let w, met, paused = false, seed = Date.now() % 2147483647, raf = 0, last = 0, debt = 0, freeze = 0, slow = 0, over = 0, running = false, ended = false, stopped = false, breath = 0, beat = 0, hush = false, words = false, cut = null, card = null; // card: açık tanıtım kartının "Savaşa Başla"sı • words: bossun son sözü akıyor, sonuç kartı onu bekler • cut: { wait, tale, then } savaşı kesecek sahne; oyuncunun elini hemen bırakır

  function begin() {
    seed = (seed * 16807 + 11) % 2147483647;
    const set = setup(); w = createBattle({ ...set, seed }); onBegin(w); met = new Set(); beat = 0; breath = set.an && openMoment(w, set.an) ? BREATH : 0; if (breath) { w.events = w.events.filter(e => e.type === 'oda'); for (const e of [w.hero, ...w.enemies]) e.flash = 0; } // darbe parıltısı nefes boyunca donup kalmasın
    debt = freeze = slow = over = 0; ended = hush = words = false; cut = card = null;
    input.clear(true); screen.close(); screen.unsay(); if (gold) screen.gold(gold()); const own = w.hero.kit.ulti; screen.ulti(own?.id, own && ULTIS[own.id].ad, own && oathOf(own.id, false)?.emblem); layout(); run();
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
    if (keeps && breath <= 0 && (beat += dt) > KEEP && !cut && !isOver(w)) { beat = 0; onPause(w); }
    if (breath > 0) breath -= dt; // dönüş nefesi: her şey yerinde, zaman durur
    else if (freeze > 0) freeze -= ms;
    else { slow = Math.max(0, slow - dt); debt += dt * (slow > 0 ? 0.35 : 1); }
    while (running && debt >= TICK && freeze <= 0) { debt -= TICK; input.tick(TICK * 1000); probe.before?.(w); step(w, cut ? undefined : input); probe.after?.(w); react(); } // sahneye giden savaşta kontroller kilitlidir
    if (breath > 0 && w.events.length) react();
    scene.draw(w, Math.min(1, debt / TICK), dt);
    show();
    if (cut) { if (running && (cut.wait -= dt) <= 0) { const { tale, then } = cut; cut = null; if (tale) aside(tale, then); else then(); } return; }
    if (running && isOver(w) && !ended && (over += dt) > (w.phase === 'lost' ? 1.1 : words ? 2 : 0.4)) finish();
  }
  function show() {
    const h = w.hero, { dash, spin, has } = h.kit;
    screen.life(h.hp, h.hpMax, h.shield);
    screen.cool('atil', has.cift && h.spare ? 0 : Math.min(1, h.dashRest / dash.rest)); if (has.cift) screen.steps(h.dashRest <= 0 ? 2 : h.spare);
    screen.cool('don', Math.min(1, h.spinRest / spin.rest));
    if (h.kit.ulti) screen.cool('ulti', 1 - h.ult);
    showBoss();
  }
  function showBoss() {
    if (!w.plan.rooms[w.room].boss) return;
    const b = w.enemies.find(e => e.cfg.boss);
    if (b) screen.boss(bossName(), Math.max(0, b.hp / b.hpMax), b.state === 'stagger' ? 0 : b.poise / b.poiseMax, b.rage);
  }
  const bossName = () => w.plan.duel?.ad || bossOf(w.plan.rooms[w.room].chief); // düelloda rakibin adı kademesidir
  const calledOf = role => (ROLES[role]?.boss && bossName() || nameOf(role));
  function react() {
    for (const e of w.events) {
      if (HUSHES.has(e.type)) screen.unsay('tehlike');
      if (e.type === 'tehlike_uyari' && !known(e.hazard) && !screen.banner.busy()) { onMeet(e.hazard); screen.say(HAZARDS[e.hazard].ad, HAZARDS[e.hazard].ne, 4200, 'tehlike'); } // çağın tehlikesi ilk uyarısında adını söyler
      if (e.type === 'temiz' && e.bolum) { onRoom(w, e.bolum, e.iz); if (hushed(e.bolum)) { hush = true; screen.hush(); cut = { wait: 1, then: settle }; } } // kayıt her sahneden ve sesten önce
      if ((e.type === 'kacis' || e.type === 'faz') && !cut) { const tale = interlude('esik', w.plan.rooms[w.room].bolum); if (tale) cut = { wait: 0.35, tale, then: e.type === 'kacis' ? settle : run }; } // boss eşiğinde; aynı karedeki zafer sahneyi görülmüş saymadan sorulur
      if (hush) { if (!calm) slow = 1.2; continue; }
      scene.react(e);
      const sound = soundOf(e); if (sound) audio.play(sound);
      if (!calm) freeze = Math.max(freeze, freezeOf(e));
      slow = slowOf(e) || slow;
      if (e.type === 'zafer') scene.hail();
      if (e.type === 'yara') feel.buzz(35); if (e.type === 'ulti_hazir') feel.buzz(20);
      if (e.type === 'oda') enter(e.room);
      if (e.type === 'ulti') { const vow = oathOf(e.id, true); if (vow && !screen.banner.busy()) screen.banner.show({ emblem: vow.emblem, ad: `${vow.yemin}: ${vow.ad}`, text: vow.soz }, 2200); }
      if (e.type === 'yenilgi') { feel.buzz([60, 50, 120]); onLost(w); } // hemen: sonuç ekranını beklemeden kapatan yenilgiden kaçamasın
      if (e.type === 'temiz' && !cut && !isOver(w)) { const tale = interlude('ara', e.bolum); if (tale) cut = { wait: 0.7, tale, then: run }; }
      if (e.type === 'temiz') {
        const bye = !cut && !w.plan.sonsuz && wordsOf(e.bolum, 'defeat'); if (bye) { words = true; screen.banner.show(bye, bye.ms); }
        if (gold) screen.gold(gold());
        if (quality.settle()) layout(); // çözünürlük yalnızca iki oda arasında değişir
      }
    }
    w.events.length = 0;
  }
  function enter(room) {
    const look = `${dressOf(w).cag}/${dressOf(w).oda}`; if (dressed !== look) { dressed = look; layout(); } ambience.play(epochSound(ageOf(w), w.plan.duel)); // zemin yalnızca çağ değişince yeniden kurulur
    const { bolum, boss, sonsuz } = w.plan.rooms[room], chief = boss && w.rooms[room][0][0], first = w.act ? (w.plan.rooms[0].bolum - 1) % 10 : 0, name = sonsuz ? boss ? txt('fight.startFight.enter.name', { bolum }) : txt('fight.startFight.enter.name.2', { bolum }) : bolum ? txt('fight.startFight.enter.name.3', { bolum }) : txt('fight.startFight.enter.name.4', { a: room + 1 });
    onEnter(bolum); if (!room || boss) scene.hail(); if (sonsuz) screen.rooms(name, (bolum - 1) % 10, 10, boss); else screen.rooms(name, room + first, w.rooms.length + first, boss);
    const here = [...new Set([...w.rooms[room].flat(), ...w.traps.map(t => t.kind)])], stranger = here.find(id => !known(id)), fresh = here.find(id => !met.has(id));
    here.forEach(id => met.add(id));
    const opening = sonsuz ? room > 0 && w.plan.rooms[room - 1].cag !== ageOf(w) : bolum > 100 && bolum % 100 === 1; // yeni çağın ilk odası
    const trait = w.plan.rooms[room].marks?.flat().find(id => id && !known(id)); // yeni nitelik kart açmaz, odanın başında bir satırla tanıtılır
    const greet = () => { if (breath > 0) { screen.say(name, txt('fight.startFight.enter.back'), BREATH * 1000); return; } if (trait) onMeet(trait); const tip = trait ? `${TRAITS[trait].ad}: ${TRAITS[trait].ne}` : stranger ? '' : boss ? habitLine(w.enemies.find(e => e.cfg.sevgili)?.cfg.aliskanlik) || bossTip(w.act, w.plan.rooms[room].chief) || TIPS[chief] : lessons[bolum] || (!w.act && fresh ? `${nameOf(fresh)}: ${TIPS[fresh]}` : ''); const hail = boss && !sonsuz && wordsOf(bolum, 'entry'); if (hail) screen.banner.show(hail, hail.ms); screen.say(hail ? '' : boss ? bossName() : opening ? AGE_NAMES[ageOf(w) - 1] : name, tip, tip ? 5200 : 1400); }; // bant bossun adını zaten söyler
    const meet = () => { if (stranger) introduce(stranger, greet); else greet(); }, tale = bolum && !sonsuz && interlude('oda', bolum); // odada en çok bir kart: ötekini sonraki oda tanıtır
    if (tale) aside(tale, () => { run(); meet(); }); else meet();
  }
  /* Tehlikenin kendisi, bekleyen haberi ve ekrandaki adı birlikte kalkar. Savaşın üstüne açılan her sahnenin başında ve sonunda çağrılır. */
  function hushPeril() { clearHazards(w); w.events = w.events.filter(e => !e.type.startsWith('tehlike')); screen.unsay(); }
  /* Hikâye sahnesi araya girer: savaş durur, sahne bitince (veya atlanınca) kaldığı yerden sürer. */
  function aside(tale, then) { halt(); hushPeril(); input.clear(true); show(); tale(() => { if (!stopped) { hushPeril(); input.clear(true); then(); } }, screen, w); }
  /* Yeni rakip veya tuzak: savaş durur, ne yaptığı ve cevabı canlı gösterilir. "Tanıtıldı" ancak karta basılınca yazılır. */
  function introduce(role, then) {
    halt(); screen.unsay(); input.clear(true); show();
    const first = !Object.keys(ROLES).some(known);
    const meeting = {
      tag: TRAPS[role] ? txt('fight.introduce.meeting.tag') : ROLES[role].duel ? txt('fight.introduce.meeting.tag.2') : ROLES[role].boss ? txt('fight.introduce.meeting.tag.3') : txt('fight.introduce.meeting.tag.4'), ad: nameOf(role), scene: TRAPS[role] ? txt('fight.introduce.meeting.scene', { a: nameOf(role) }) : txt('fight.introduce.meeting.scene.2', { a: nameOf(role) }), about: FOES[role], moves: first ? moveTexts(screen.touch, true) : null, play: canvas => runMeeting(canvas, quality, () => role, stance),
      onStart() { card = null; onMeet(role); screen.close(); input.clear(true); then(); run(); }
    };
    card = meeting.onStart; screen.meet(meeting);
    layout();
  }

  function pause() {
    if (!running || cut || isOver(w)) return; // sahneye kesilen savaştan çıkılamaz: kaçışı kaçıran oyuncu onu bir daha göremezdi
    halt(); paused = true; ambience.hold(true); input.clear(true); onPause(w);
    layout(); board();
  }
  function board() {
    const road = !!w.act || !!w.plan.sonsuz;
    screen.paused({
      title: title(), note: w.plan.sonsuz ? txt('fight.startFight.pause.note.2') : road ? txt('fight.startFight.pause.note', { a: 'odaya' }) : '', extra: extra(w, board), onResume: resume, onRestart: road ? null : again, onLeave: () => leave(), onAdmin: probe.open,
      feel: [{ k: 'ses', on: feel.on('ses'), icons: ['ses', 'sessiz'], label: txt('fight.feel.0.label'), flip: on => feel.set('ses', on) }, { k: 'ortam', on: feel.on('ortam'), icons: ['ortam', 'ortamsiz'], label: txt('fight.feel.1.label'), flip: on => feel.set('ortam', on) }, { k: 'sarsinti', on: feel.on('sarsinti'), icons: ['sarsinti', 'duragan'], label: txt('fight.feel.2.label'), flip: on => feel.set('sarsinti', on) }]
    });
  }
  function resume() { if (card) card(); if (!paused) return; paused = false; ambience.hold(false); screen.close(); input.clear(true); run(); }
  function again() { halt(); paused = false; ambience.hold(false); begin(); }
  /* İkinci Şans: savaş yeniden kurulmaz, düştüğü andan sürer. */
  function rise(share, safe) { if (stopped || !revive(w, share, safe)) return; ended = false; over = freeze = slow = 0; screen.close(); input.clear(true); hushPeril(); layout(); run(); }
  function leave(next = onLeave) { stop(); next(); }
  /* Sahneye kesilen zafer: odanın kapanışı görünmeden tamamlanır, zafer kartı sahneden sonra gelir. */
  function settle() { for (let i = 0; i < 600 && !isOver(w); i++) step(w); w.events.length = 0; finish(); }
  function finish() {
    ended = true; const tale = w.phase === 'won' && interlude('temiz', w.plan.rooms[w.room].bolum);
    if (tale) aside(tale, verdict); else { halt(); screen.unsay(); input.clear(); verdict(); }
  }
  function verdict() {
    if (gold) screen.gold(gold());
    const { tally: s } = w, won = w.phase === 'won', worst = Object.entries(s.by).sort((a, b) => b[1] - a[1]), out = onResult(w, { again, leave, rise });
    const time = txt('fight.startFight.verdict.time', { a: Math.floor(w.time / 60) ? txt('fight.startFight.verdict.time.2', { a: Math.floor(w.time / 60) }) : '', b: Math.floor(w.time % 60) });
    screen.result({
      heading: out.heading || (won ? txt('fight.startFight.verdict.heading') : txt('fight.startFight.verdict.heading.2')), record: out.record, still: out.still,
      won, whisper: out.whisper || '', gains: out.gains || [], rows: [...out.rows, [txt('fight.rows.1.0'), time], [txt('fight.rows.2.0'), worst.length ? worst.map(([role, n]) => `${calledOf(role)} × ${n}`).join(', ') : txt('fight.rows.2.1')], [txt('fight.rows.3.0'), String(s.perfect)], [txt('fight.rows.4.0'), s.swings ? percent(Math.round((s.swings - s.missed) / s.swings * 100)) : '–']],
      offer: out.offer && { ...out.offer, async run() { const got = await out.offer.run(); if (got && !stopped && gold) screen.gold(gold()); return got; } }, notes: [out.news, out.note, !won && worst.length ? `${calledOf(worst[0][0])}: ${worst[0][0] === 'bekci' && bossTip(w.act, w.plan.rooms[w.room].chief) || TIPS[worst[0][0]] || HAZARDS[worst[0][0]]?.ne}` : ''], actions: [...out.actions, [txt('fight.actions.1.0'), () => leave()]]
    });
  }
  function stop() { if (stopped) return; halt(); hushPeril(); stopped = true; ambience.stop(); ambience.hold(false); observer?.disconnect(); window.removeEventListener('keydown', onKey); input.clear(); screen.leave(); }
  function onKey(e) { if (e.code === 'Escape' || e.code === 'KeyP') { if (running) pause(); else if (paused) screen.resume(); } }

  const observer = window.ResizeObserver ? new ResizeObserver(layout) : null;
  observer?.observe(screen.canvas);
  window.addEventListener('keydown', onKey);
  begin();
  /* Sayfa kapanıyor: savaşın o ânı yazılsın. Açık kartta da işler; biten veya sahneye kesilen savaşın yazılacak ânı yoktur. */
  function keep() { if (!stopped && !ended && !cut && !isOver(w)) onPause(w); }
  /* Geri tuşu: savaşırken duraklatır, açık pencerede menüye döner. Hâlâ savaştaysak true. */
  function back() { if (running) { pause(); return true; } if (!paused && !ended) onPause(w); leave(); return false; }
  const quiet = () => !!cut || (hush && !ended); // sahneye kesiliyor ya da son darbenin sessizliği: başarım bandı bekler
  return { quiet, hushPeril, keep, pause, resume, stop, back, leave: () => leave(), active: () => running, paused: () => paused, restyle: () => scene.restyle(quality.profile()), battle: () => w };
}
