/* ============================================================================
 * lobby.js — Savaş dışındaki oyun: yol, Demirci, Ustalık ve antrenman. Kuralların sayılarını ekran metnine çevirir, savaşı açar ve
 * sonucunu kayda işler. Kaydın kendisini, kapıyı ve ayarları main.js getirir.
 * ==========================================================================*/
import { LEVELS, TRIALS } from './core/tuning.js';
import { ACT, ACTS, OPEN, actGold, actOf, actPlan, goldAt, lastAct } from './core/road.js';
import { MAX_LEVEL, PARTS, STAMP_AT, WEIGHTS, blocked, capOf, kitOf, opensAt, priceOf, setStamp, setWeight, spentOn, takeApart, upgrade } from './core/forge.js';
import { BRANCHES, BRANCH_MAX, GATES, MASTERY, gateOpen, givePoint, pointsLeft, pointsOf, setRule, spentPoints, takeBack, trained, unchosen } from './core/mastery.js';
import { clearRoom, earn, leaveRoom, recordKey, recordResult } from './core/save.js';
import { ask, toast } from './shell/screens.js';
import { controlsCard, createRoadCard, createTrialCard, showForge, showMastery } from './shell/lobby-screen.js';
import { runAnvil, runDemo } from './practice.js';
import { startFight } from './fight.js';

const LESSONS = {
  1: 'VUR\'a basılı tut, uyarının içinden çık. Hamleci ıskalayınca açık kalır.',
  2: 'ATIL: darbeden hemen önce atılırsan rakipler yavaşlar ve ATIL geri gelir.',
  3: 'DÖN: çevreni saran rakiplerin hepsini keser ve iter.'
};
const known = (list, id, fallback) => (Object.hasOwn(list, id ?? '') ? id : fallback);
/* Savaşa götürülen takım: Demirci'nin kılıcı, Ustalık'ın kuralları. */
const gear = s => trained(kitOf(s.demirci), s.ustalik);
const names = list => Object.fromEntries(Object.entries(list).map(([id, v]) => [id, v.ad]));

/* getSave(): canlı kayıt • persist(): kaydı yazar • frozen(): kayıt salt okunur mu • home(kartlar): menüyü kurar • onAway(): menüden çıkılıyor */
export function createLobby({ getSave, persist, frozen = () => false, settings, input, audio, quality, log = () => {}, home, onAway = () => {} }) {
  const road = createRoadCard(), touch = window.matchMedia('(any-pointer: coarse)').matches;
  const picked = { trial: known(TRIALS, settings.get('deneme'), 'karma'), level: known(LEVELS, settings.get('zorluk'), 'kolay') };
  let fight = null, forge = null, mastery = null, trial = null, chosen = 0, watched = '', stopStage = null; // chosen: elle seçilen perde, 0: kaldığın yer • watched: gösterimi oynayan kural

  /* ==================== MENÜ ==================== */
  function open() {
    fight = null; closeRoom();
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
      doors: [{ k: 'demirci', ad: 'Demirci', note: forgeNote(s), run: openForge }, { k: 'ustalik', ad: 'Ustalık', note: masteryNote(s), hot: pointsLeft(s) > 0 || unchosen(s.ustalik) > 0, run: openMastery }],
      pick(n) { chosen = n; showRoad(); }
    });
  }
  const ready = s => Object.keys(PARTS).filter(p => !blocked(s, p)).length;
  const forgeNote = s => { const n = ready(s); return n ? `${n} parçayı dövebilirsin` : 'Kılıcını ve zırhını güçlendir'; };
  const masteryNote = s => { const n = pointsLeft(s); return n ? `${n} puanın var` : unchosen(s.ustalik) ? 'Seçilmemiş kuralın var' : pointsOf(s.enBolum) ? 'Kurallarını değiştir' : 'İlk puanı Perde 1 bossu verir'; };
  const best = (id, level) => {
    const r = getSave().deneme[recordKey(id, level)], rooms = TRIALS[id].rooms.length;
    return !r?.oda ? `${rooms} oda` : r.sure ? `Bitti • ${(r.sure / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sn` : `En iyi: ${r.oda} / ${rooms} oda`;
  };
  async function fresh(act) {
    const { kosu } = getSave();
    if (kosu && kosu.bolum > (actOf(kosu.bolum) - 1) * ACT + 1 && !await ask('Kaldığın yer silinsin mi?', `Bölüm ${kosu.bolum} seni bekliyor. Perde ${act} baştan başlarsa oraya bu canla dönemezsin. Altının, Demirci'n ve ustalığın kalır.`, 'Evet, baştan başla')) return;
    playRoad(act, (act - 1) * ACT + 1, 1);
  }

  /* ==================== SAVAŞ ==================== */
  const away = () => { closeRoom(); onAway(); window.scrollTo(0, 0); chosen = 0; };
  const spare = { input, audio, quality };
  function playRoad(act, first, life) {
    away();
    let paid = 0, learned = 0;
    const settle = () => { log(`yol: bölüm ${getSave().enBolum}, ${getSave().altin} altın`); persist(); };
    fight = startFight({
      ...spare, title: () => `Perde ${act}`, gold: () => getSave().altin, lessons: LESSONS,
      setup() { const s = getSave(); paid = learned = 0; return { plan: actPlan(act, s.enBolum, first), kit: gear(s), life }; },
      known: role => getSave().tanidik.includes(role), onMeet(role) { getSave().tanidik.push(role); },
      onRoom(w, n) {
        const s = getSave(), won = goldAt(n, n <= s.enBolum), points = pointsOf(s.enBolum);
        earn(s, won); paid += won; clearRoom(s, n, Math.min(1, w.hero.hp / w.hero.hpMax + w.plan.heal)); learned += pointsOf(s.enBolum) - points; settle();
      },
      /* Can, çıkış anındaki candır: çıkıp girmek iyileştirmez. Oda temizlendiyse sıradaki oda zaten yazılmıştır. */
      onPause(w) { if (w.phase === 'intro' || w.phase === 'fight') { leaveRoom(getSave(), w.plan.rooms[w.room].bolum, w.hero.hp / w.hero.hpMax); persist(); } },
      onLost() { getSave().kosu = null; first = (act - 1) * ACT + 1; life = 1; settle(); },
      onResult(w, { again, leave }) {
        const s = getSave(), won = w.phase === 'won', n = w.plan.rooms[w.room].bolum, more = won && act < ACTS, can = ready(s);
        const next = [more ? `Sonraki Perde • ${act + 1}` : `Perdeyi Tekrarla`, () => { if (more) act++; first = (act - 1) * ACT + 1; life = 1; again(); }], retry = ['Perde Başından Dene', again], smith = [can ? `Demirci • ${forgeNote(s)}` : 'Demirci', () => leave(openForge)], left = pointsLeft(s), learn = left ? [`Ustalık • ${left} puan`, () => leave(openMastery)] : null;
        return {
          heading: won ? `Perde ${act} bitti` : 'Yenildin', record: won && act === ACTS ? 'Açık olan yolun sonuna geldin. Devamı sonraki parçalarda gelecek.' : '',
          rows: [won ? ['Geçtiğin bölüm', String(n)] : ['Düştüğün bölüm', String(n)], ['Kazandığın altın', String(paid)], ...(learned ? [['Ustalık puanı', `+${learned}`]] : [])],
          note: learned ? 'Boss sana bir ustalık puanı verdi. VUR, ATIL veya DÖN\'e yeni bir kural ekle.' : won || !can ? '' : 'Altının sende kaldı. Demirci\'de güçlenip yeniden dene.',
          actions: (won ? learned ? [learn, next, smith] : [next, learn, smith] : can ? [smith, learn, retry] : [learn, retry, smith]).filter(Boolean)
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

  /* Demirci'den ve Ustalık'tan doğrudan savaşa: yarıda kalan oda, yoksa açık olan son perde. */
  function onward(s) {
    const wait = s.kosu, act = wait ? actOf(wait.bolum) : lastAct(s.enBolum);
    return wait ? { text: `Devam Et • Bölüm ${wait.bolum}`, run: () => playRoad(act, wait.bolum, wait.can) } : { text: `Savaşa Gir • Perde ${act}`, run: () => fresh(act) };
  }

  /* ==================== DEMİRCİ ==================== */
  function openForge() {
    fight = null; closeRoom(); onAway();
    forge = showForge({ onBack: open });
    stopStage = runAnvil(forge.canvas, () => gear(getSave()));
    showParts();
  }
  function closeRoom() { stopStage?.(); stopStage = forge = mastery = null; }
  function showParts() {
    const s = getSave(), d = s.demirci, kit = gear(s), cap = capOf(s.enBolum), back = spentOn(d);
    const change = (ok, sound) => { if (!ok) return; persist(); audio.play(sound); showParts(); };
    forge.show({
      gold: s.altin, stats: `Can\u00a0${kit.hp} • Vuruş\u00a0${kit.swing.map(c => Math.round(c.dmg)).join('\u00a0/\u00a0')} • Kritik\u00a0%${Math.round(kit.crit * 100)} • Üç\u00a0savuruş\u00a0${kit.swing.reduce((t, c) => t + c.windup + c.active + c.recover, 0).toLocaleString('tr-TR', { maximumFractionDigits: 2 })}\u00a0sn`,
      fight: onward(s),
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

  /* ==================== USTALIK ==================== */
  const RULE = Object.fromEntries(BRANCHES.flatMap(b => MASTERY[b].kat.flat().map(r => [r.id, { ...r, branch: b }])));
  function openMastery() {
    fight = null; closeRoom(); onAway();
    const { secim } = getSave().ustalik;
    watched = BRANCHES.flatMap(b => secim[b]).find(Boolean) || MASTERY.vur.kat[0][0].id;
    mastery = showMastery({ onBack: open });
    stopStage = runDemo(mastery.canvas, quality, () => ({ id: watched, kit: kitOf(getSave().demirci) }), on => mastery?.pass(on ? RULE[watched].ad : 'Kuralsız', on));
    showRules();
  }
  function showRules() {
    const s = getSave(), m = s.ustalik, left = pointsLeft(s), all = pointsOf(s.enBolum), { ad, ne, branch } = RULE[watched];
    const change = (ok, sound) => { if (ok) { persist(); audio.play(sound); } showRules(); };
    mastery.show({
      points: left, fight: onward(s), watch: { ad: `${MASTERY[branch].ad} • ${ad}`, ne },
      note: left ? 'Puanını bir hamleye ver. 1, 3 ve 5. puanda iki kuraldan birini seçersin.' : all < ACTS ? `Sıradaki puanı Perde ${all + 1} bossu verir.` : 'Açık olan yoldaki bütün puanları aldın.',
      refund: spentPoints(m) ? { text: 'Puanları Geri Al', run() { takeBack(s); persist(); toast('Puanların geri geldi. Seçtiğin kurallar unutulmadı.'); showRules(); } } : null,
      branches: BRANCHES.map(b => {
        const { ad: name, etki, kat } = MASTERY[b], n = m.puan[b], full = n >= BRANCH_MAX;
        return {
          id: b, ad: name, points: n, max: BRANCH_MAX, gates: GATES, now: n ? etki(n) : 'Puan verilmedi', next: full ? '' : etki(n + 1),
          buy: { text: full ? 'Bu hamlede ustasın' : left ? 'Puan Ver' : 'Puanın yok', off: full || !left, run: () => change(givePoint(s, b), 'ustalik') },
          tiers: kat.map((list, i) => {
            const open = gateOpen(m, b, i), pick = m.secim[b][i];
            return {
              open, text: !open ? `${GATES[i]}. puanda açılır` : pick ? `${i + 1}. kural` : `${i + 1}. kural: birini seç`, wait: open && !pick,
              list: list.map(r => ({ id: r.id, ad: r.ad, ne: r.ne, on: open && pick === r.id, watched: watched === r.id, run() { watched = r.id; change(open && pick !== r.id && setRule(s, b, i, r.id), 'kritik'); } }))
            };
          })
        };
      })
    });
  }

  return {
    open, fight: () => fight,
    /* Kayıt dışarıdan değişti (başka sekme, baştan başlatma): açık ekran yeni kayıtla çizilir. */
    refresh() { if (forge) showParts(); else if (mastery) showRules(); else if (!fight && trial) { chosen = 0; showRoad(); trial.show(); } },
    stop() { fight?.stop(); closeRoom(); fight = trial = null; }
  };
}
