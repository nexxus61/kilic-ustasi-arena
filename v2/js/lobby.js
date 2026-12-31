/* ============================================================================
 * lobby.js — Savaş dışındaki oyun: ana menü, Bölümler, Antrenman ve Nasıl Oynanır. Hangi ekranın açık olduğunu tutar, savaşı açar
 * ve sonucunu kayda işler. Hikâyenin sahnelerini scenes.js oynatır. Demirci ile Ustalık workshop.js'te, rünler, tılsımlar ve ulti arsenal.js'te, Ayna Düellosu duel-room.js'te, Sonsuz Çember endless-room.js'te, kostümler wardrobe.js'te, günlük görevler quests.js'te, Vitrin showroom.js'tedir; kapıyı, kaydın yazılmasını ve ayarları main.js getirir.
 * ==========================================================================*/
import { LEVELS, ROLES, TRAPS, TRIALS } from './core/tuning.js';
import { ACT, ACTS, OPEN, actGold, actOf, actPlan, goldAt, lastAct } from './core/road.js';
import { chiefAt } from './core/bosses.js';
import { pointsLeft, pointsOf } from './core/mastery.js';
import { clearRoom, leaveRoom, recordKey, recordResult } from './core/save.js';
import { ask, asking, murmur, toast } from './shell/ui.js';
import { showHome } from './shell/home-screen.js';
import { showRoad } from './shell/road-screen.js';
import { showGuide, showTraining } from './shell/side-screens.js';
import { likeness, portrait, runMeeting, sealOf } from './practice.js';
import { refugeOf, runSanctuary, runTab } from './refuge.js';
import { createLoops } from './loops.js';
import { startFight } from './fight.js';
import { createWorkshop } from './workshop.js';
import { createArsenal } from './arsenal.js';
import { createDuelRoom, today } from './duel-room.js';
import { createEndlessRoom } from './endless-room.js';
import { createWardrobe } from './wardrobe.js';
import { createQuests } from './quests.js';
import { createShowroom } from './showroom.js';
import { createMarket } from './market.js';
import { createAds } from './ads-room.js';
import { createProfileRoom } from './profile-room.js';
import { kitLook, worn } from './fitting.js';
import { freshChance } from './core/ads.js';
import { isGrand, recordLoss, recordRoom } from './core/record.js';
import { frameOf } from './core/goods.js';
import { garbOf, styleOf, titleOf } from './core/showcase.js';
import { earn } from './core/unlock.js';
import { createScenes, bossName } from './scenes.js';
import { kitOf } from './core/forge.js';
import { fighterOf, gearOf } from './core/gear.js';
import { TRAITS } from './core/traits.js';
import { forgeName, shardsOf } from './core/embers.js';
import { bladeOf, endingDue, getVisibleProgressionCap, lobbyOf, oathState } from './core/story.js';
import { withHazards } from './core/hazards.js';
import { NO_AMBIENCE, refugeSound } from './shell/ambience.js';
import { LOOPS, bossLine, lobbyText, oathText, speak, whisperOf } from './lines.js';
import { AGE_NAMES, FOES, LESSONS, RULES, bossTip, moveTexts } from './lore.js';

const known = (list, id, fallback) => (Object.hasOwn(list, id ?? '') ? id : fallback);

/* getSave(): canlı kayıt • persist(): kaydı yazar • notice(): menüde gösterilecek uyarı • onSettings(): Ayarlar'ı açar
 * onScreen(derin): ekran değişti; derin: ana menünün dışındayız • probe: v2 Admin'in geçici müdahaleleri { before, after, kirik }; boşken oyun kendi başınadır • playAd(ödülün sözü): ödüllü reklamı gösteren işlev */
export function createLobby({ getSave, persist, notice = () => '', settings, input, audio, ambience = NO_AMBIENCE, quality, feel, director, log = () => {}, onSettings, onScreen = () => {}, probe = {}, playAd = async () => false }) {
  const touch = window.matchMedia('(any-pointer: coarse)').matches;
  const picked = { trial: known(TRIALS, settings.get('deneme'), 'karma'), level: known(LEVELS, settings.get('zorluk'), 'kolay') };
  let fight = null, view = null, moment = '', sworn = true; // view: açık menü sayfası { refresh, stop, deep, up } • moment: sığınağa dönünce ortağın söz edeceği an • sworn: kahraman seçilmiş mi; değilse açılış ekranındayız
  const faces = {}, face = n => (faces[n] ||= portrait('bekci', 56, chiefAt(n))), firstOf = act => (act - 1) * ACT + 1;

  /* Ekran değişimi tek yerdendir: öncekinin sahnesi durur, geri tuşu haberdar olur. */
  function shut() { view?.stop?.(); view = null; }
  /* up(): geri tuşu ve Esc nereye çıkar */
  function visit(refresh, stop, deep = true, up = open) { shut(); fight = null; tales.tune(0); ambience.play(refugeSound(lobbyOf(getSave()))); view = { refresh, stop, deep, up }; onScreen(deep); }
  const mark = an => { moment = an; };
  const ads = createAds({ getSave, persist, audio, today, play: playAd, log });
  const shop = createWorkshop({ ads, mark, getSave, persist, audio, quality, visit, onward, onBack: open }), arms = createArsenal({ getSave, persist, audio, quality, visit, onward, onBack: open });
  const vitrine = createShowroom({ getSave, persist, audio, quality, visit, onward, onBack: open });
  const market = createMarket({ visit, onBack: open, getSave, quality });
  const profile = createProfileRoom({ getSave, persist, audio, quality, visit, onBack: open });
  const closet = createWardrobe({ mark, getSave, persist, audio, quality, visit, onward, onBack: open });
  const mirror = createDuelRoom({ mark, geared, getSave, persist, quality, visit, fight(set) { away(); fight = startFight({ ...spare, ...set, onBegin: quests.join, onPause: () => persist(), onLeave: mirror.open }); }, onBack: open, log });
  const circle = createEndlessRoom({ geared, getSave, persist, quality, visit, fight(set) { away(); fight = startFight({ ...spare, ...set, onLeave: circle.open }); return fight; }, onBack: open, log }); // görev, altın ve DNA bağlanmaz: Çember yola hiçbir şey yazmaz
  const quests = createQuests({ getSave, persist, audio, quality, visit, onBack: open, today: mirror.today, ads, log });

  const past = createLoops({ getSave, quality, visit, onBack: open, probe, replay: id => tales.replay(id) });
  const tales = createScenes({ getSave, persist, audio, director, visit, quality, log });

  /* Savaşa giriş: yarıda kalan oda, yoksa açık olan son perde. Görünmeyen yarının perdesi hiç sayılmaz. */
  const reach = s => Math.min(getVisibleProgressionCap(s).perde, lastAct(s.enBolum));
  const place = s => { const wait = s.kosu, act = wait ? actOf(wait.bolum) : reach(s); return { wait, act, at: wait ? wait.bolum : firstOf(act), life: wait ? Math.max(1, Math.round(wait.can * 100)) : 100 }; };
  function onward(s) {
    const { wait, act } = place(s);
    return wait ? { text: `Devam Et • Bölüm ${wait.bolum}`, run: () => playRoad(act, wait.bolum, wait.can) } : { text: `Savaşa Gir • Perde ${act}`, run: () => fresh(act) };
  }

  /* ==================== ANA MENÜ ==================== */
  /* Yemin edilmeden sığınak yoktur: önce açılış. */
  function open() {
    shut(); sworn = !!getSave().hikaye.seciliKarakter; if (!sworn) { moment = ''; tales.choose(open); return; }
    let timer = 0, hall = null;
    const home = showHome({ onProfile: () => profile.open(), loops: LOOPS.title, onLoops: past.open, onGuide: openGuide, onSound() { feel.set('ses', !feel.on('ses')); home.sound(feel.on('ses')); }, onSettings, headOf: kim => hall.head(kim) });
    visit(show, null, false); show(); home.sound(feel.on('ses')); hall = runSanctuary(home.canvas, quality, () => refugeOf(getSave()), { inset: home.inset }); // menü kurulmadan başlasaydı sahnenin payı yanlış ölçülürdü
    view.say = lines => { clearTimeout(timer); home.talk.say(lines); }; view.stop = () => { clearTimeout(timer); home.talk.stop(); hall.stop(); };
    tales.menu(seen => { show(); if (seen !== 'lobi501') chat(); }); chat(); // sönen ocağın başında oyuncunun tek cümlesi vardır, üstüne konuşulmaz

    /* Önce varsa hikâye sahnesi oynar, konuşma ondan sonra başlar. */
    function chat() { clearTimeout(timer); timer = setTimeout(() => { if (tales.active()) return; const x = speak(getSave(), moment); moment = ''; if (x) { persist(); home.talk.say(x.lines); } }, 700); }
    function show() {
      const s = getSave(), { wait, act, at, life } = place(s), cap = getVisibleProgressionCap(s), over = s.enBolum >= OPEN && !wait, fresh = cap.sonsuz && !!circle.mark(s);
      home.refuge(lobbyText(s)); home.show({
        face: badge(s), frame: worn()?.cerceve || frameOf(s), gold: s.altin, shards: s.kirik, title: worn()?.unvan || titleOf(s), founder: s.kurucu, act: `Perde ${act}`, range: `${s.enBolum} / ${cap.bolum}`, onRoad: openRoad,
        rooms: Array.from({ length: ACT }, (_, i) => { const n = firstOf(act) + i; return n < at ? 'done' : n === at ? 'now' : n <= s.enBolum ? 'seen' : ''; }),
        quests: quests.strip(show),
        notice: notice() || (fresh ? 'Yolun bittiği yerde bir çember açıldı: Sonsuz Çember seni bekliyor.' : over ? 'Yolun sonuna vardın. İstediğin perdeyi yeniden oynayabilirsin.' : ''),
        main: wait ? { text: 'Devam Et', note: `Bölüm ${wait.bolum} • canın %${life}`, run: onward(s).run } : { text: 'Savaşa Gir', note: s.enBolum ? `Perde ${act} baştan` : 'İlk savaşın seni bekliyor', run: onward(s).run },
        doors: [
          { k: 'bolumler', ico: 'yol', ad: 'Bölümler', note: `${s.enBolum} / ${cap.bolum} bölüm geçildi`, run: openRoad },
          { k: 'demirci', ico: 'ors', ad: forgeName(s), note: shop.forgeNote(s), badge: shop.ready(s) || '', run: shop.openForge },
          { k: 'ustalik', ico: 'usta', ad: 'Ustalık', note: shop.masteryNote(s), badge: shop.masteryMark(s), run: shop.openMastery },
          { k: 'runler', ico: 'run', ad: 'Rünler', note: arms.runeNote(s), badge: arms.runeMark(s), run: arms.openRunes },
          { k: 'tilsimlar', ico: 'tilsim', ad: 'Tılsım ve Ulti', note: arms.boonNote(s), badge: arms.boonMark(s), run: arms.openBoons },
          { k: 'kostumler', ico: 'kostum', ad: 'Kostümler', note: closet.note(s), badge: closet.mark(s), run: closet.open },
          { k: 'ayna', ico: 'ayna', ad: 'Ayna Düellosu', note: mirror.note(s), badge: mirror.mark(s), run: mirror.open },
          { k: 'vitrin', ico: 'vitrin', ad: 'Vitrin', note: vitrine.note(s), run: vitrine.open },
          ...(cap.sonsuz ? [{ k: 'sonsuz', ico: 'sonsuz', ad: 'Sonsuz Çember', note: circle.note(s), badge: circle.mark(s), run: circle.open }] : []),
          ...(endingDue(s) ? [{ k: 'muhur', ico: 'kirik', ad: 'Son Mühür', note: 'Seçimin bekliyor', badge: '!', run: openSeal }] : []),
          { k: 'antrenman', ico: 'hedef', ad: 'Antrenman', note: 'Elini dene', run: openTraining }
        ],
        shop: market.door(), online: market.online(s)
      });
    }
  }

  /* ==================== BÖLÜMLER ==================== */
  function openRoad() {
    let chosen = place(getSave()).act; const road = showRoad({ onBack: open }), tab = runTab(road.canvas, quality, { getSave, more: () => ({ yer: 'yol', cag: Math.ceil(chosen / 10) }) }); visit(show, tab.stop); show(); murmur(whisperOf(getSave(), 'perde_yol'));

    function show() {
      const s = getSave(), last = reach(s), cap = getVisibleProgressionCap(s), { wait } = place(s); if (chosen > last) chosen = last;
      const cleared = n => Math.min(ACT, Math.max(0, s.enBolum - firstOf(n) + 1)), done = cleared(chosen), age = Math.ceil(chosen / 10), top = Math.min(cap.cag, Math.ceil(last / 10)), from = (age - 1) * 10, chief = chiefAt(chosen * ACT), resume = wait && actOf(wait.bolum) === chosen, full = actGold(chosen);
      tab.renew(); road.show({
        gold: s.altin, picked: chosen, total: { at: s.enBolum, of: cap.bolum, text: `${s.enBolum} / ${cap.bolum}` },
        age: { no: age, ad: AGE_NAMES[age - 1], range: `Bölüm ${from * ACT + 1}–${(from + 10) * ACT}`, back: age > 1 ? () => { chosen = from; show(); } : null, next: age < top ? () => { chosen = from + 11; show(); } : null },
        acts: Array.from({ length: 10 }, (_, i) => {
          const n = from + i + 1, c = cleared(n), state = c === ACT ? 'gecti' : n <= last ? 'acik' : 'kilit';
          return { n, state, range: `${firstOf(n)}–${n * ACT}`, text: state === 'gecti' ? 'Geçildi' : state === 'kilit' ? 'Kilitli' : c ? `${c} / ${ACT}` : 'Sırada', rooms: Array.from({ length: ACT }, (_, k) => (k < c ? 'done' : k === c && state === 'acik' ? 'now' : '')), run() { chosen = n; show(); } };
        }),
        detail: {
          title: `Perde ${chosen}`, gold: done === ACT ? Math.round(full / 2) : full, goldNote: done === ACT ? 'tekrar geçince' : 'perdenin altını',
          lines: [
            { face: face(chosen * ACT), title: `Bölüm ${chosen * ACT} • ${bossName(s, chief)}`, text: bossTip(chosen, chief) },
            ...(done < ACT && pointsOf(chosen * ACT) > pointsOf((chosen - 1) * ACT) ? [{ face: null, title: 'İlk zaferin ödülü', text: 'Boss bir ustalık puanı verir.' }] : [])
          ],
          main: resume ? { text: `Devam Et • Bölüm ${wait.bolum}`, run: () => playRoad(chosen, wait.bolum, wait.can) } : { text: 'Savaşa Gir', run: () => fresh(chosen) },
          extra: resume && wait.bolum > firstOf(chosen) ? { text: 'Perdeye Baştan Başla', run: () => fresh(chosen) } : null
        }
      });
    }
  }
  async function fresh(act) {
    const { kosu } = getSave();
    if (kosu && kosu.bolum > firstOf(actOf(kosu.bolum)) && !await ask('Kaldığın yer silinsin mi?', `Bölüm ${kosu.bolum} seni bekliyor. Perde ${act} baştan başlarsa oraya bu canla dönemezsin. Altının, Demirci'n ve ustalığın kalır.`, 'Evet, baştan başla')) return;
    tales.gate(() => playRoad(act, firstOf(act), 1)); // kahraman perdenin başında sorulur: yarıda kalan savaşın stili değişmez
  }

  /* ==================== SON MÜHÜR ==================== */
  /* Seçim sahnede bir kez yapılır; sonra dört yolun rafı Vitrin'dedir. */
  function openSeal() {
    if (!endingDue(getSave())) { vitrine.open(); return; }
    open(); if (!tales.active()) tales.finale(() => { if (endingDue(getSave())) view?.refresh?.(); else open(); });
  }

  /* ==================== ANTRENMAN VE NASIL OYNANIR ==================== */
  const best = (id, level) => {
    const r = getSave().deneme[recordKey(id, level)], rooms = TRIALS[id].rooms.length;
    return !r?.oda ? `${rooms} oda` : r.sure ? `Bitti • ${(r.sure / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sn` : `En iyi: ${r.oda} / ${rooms} oda`;
  };
  function openTraining() {
    const screen = showTraining({
      trials: Object.entries(TRIALS).map(([id, t]) => ({ id, ad: t.ad, faces: [...new Set((t.show ? t[t.show] : t.rooms).flat(2))].map(r => portrait(r, 40)) })), levels: Object.entries(LEVELS).map(([id, l]) => [id, l.ad]), picked, record: best,
      onPick(p) { settings.set('deneme', p.trial); settings.set('zorluk', p.level); }, onPlay: playTrial, onBack: open
    });
    visit(screen.show, runTab(screen.canvas, quality, { getSave, more: () => ({ yer: 'antrenman' }) }).stop);
  }
  function openGuide() {
    const met = getSave().tanidik; let watched = met.findLast(id => FOES[id]) || '';
    const { canvas, view: hall } = showGuide({
      moves: moveTexts(touch, false, !!getSave().ulti.secili), rules: RULES, watched, onWatch(role) { watched = role; }, onBack: open,
      foes: Object.keys(FOES).map(role => ({ role, ad: (ROLES[role] || TRAPS[role]).ad, ne: FOES[role], face: portrait(role, 48), known: met.includes(role) })),
      traits: Object.entries(TRAITS).filter(([id]) => met.includes(id)).map(([id, t]) => ({ ad: t.ad, ne: t.ne, face: sealOf(id) }))
    });
    const room = runTab(hall, quality, { getSave, more: () => ({ yer: 'rehber' }) }), stop = canvas && runMeeting(canvas, quality, () => watched, stance); visit(null, () => { room.stop(); stop?.(); });
  }

  /* ==================== SAVAŞ ==================== */
  const stance = () => kitOf(undefined, fighterOf(getSave())), spare = { input, audio, quality, feel, stance, probe, oathOf: oathCall, known: role => getSave().tanidik.includes(role), onMeet(role) { const s = getSave(); if (!s.tanidik.includes(role)) s.tanidik.push(role); persist(); } };
  /* Ultinin adı ve simgesi. Kırık Yemin'in ilk ultisi sessizdir: gölgenin neden gelmediğini oyuncu kendisi görür. */
  function oathCall(ulti, used) {
    const s = getSave(), { hikaye } = s; if (!hikaye.seciliKarakter) return null;
    if (used && oathState(s) !== 'tam' && !hikaye.yalnizUlti) { hikaye.yalnizUlti = true; persist(); return null; }
    return oathText(s, ulti);
  }
  /* Başlıktaki karakter rozeti; üstündeki giysiyle çizilir, değişmedikçe yeniden çizilmez. */
  let badgeKey = '', badgeArt = null;
  function badge(s) { const who = s.hikaye.seciliKarakter || 'alaz', giysi = worn()?.giysi || garbOf(s), key = `${who}|${s.kostum.secili}|${giysi}`; if (key !== badgeKey) { badgeKey = key; badgeArt = likeness(s.kostum.secili, 40, who, { giysi }); } return badgeArt; }
  function away() { shut(); audio.unlock(); onScreen(true); window.scrollTo(0, 0); }
  function playRoad(act, first, life) {
    away();
    let paid = 0, learned = 0, dug = 0, news = '', still = false, grand = false; // grand: bu perdede bir büyük boss ilk kez yenildi
    const settle = () => { log(`yol: bölüm ${getSave().enBolum}, ${getSave().altin} altın`); persist(); };
    fight = startFight({
      ...spare, title: () => `Perde ${act}`, gold: () => getSave().altin, lessons: LESSONS, onBegin: quests.join, interlude: tales.interlude, hushed: tales.hushed, onEnter: tales.tune, bossOf: chief => bossName(getSave(), chief), wordsOf: (n, an) => bossLine(getSave(), n, an),
      setup() { const s = getSave(); paid = learned = dug = 0; news = ''; still = grand = false; if (first === firstOf(act) && life === 1) freshChance(s); return { plan: { ...withHazards(actPlan(act, s.enBolum, first)), dna: s.hikaye.dna }, kit: geared(), life }; },
      /* Bölüm, hikâye bayrakları ve Savaş DNA'sı tek yazmada kayda girer. */
      onRoom(w, n, iz) {
        const s = getSave(), was = { ...s.hikaye }, won = goldAt(n, n <= s.enBolum), points = pointsOf(s.enBolum), shards = shardsOf(s.enBolum);
        earn(s, won); paid += won; if (n > s.enBolum && isGrand(n)) grand = true; recordRoom(s, w, n); clearRoom(s, n, Math.min(1, w.hero.hp / w.hero.hpMax + w.plan.heal), iz); learned += pointsOf(s.enBolum) - points; dug += shardsOf(s.enBolum) - shards; settle();
        if (!was.ihanetGecildi && s.hikaye.ihanetGecildi) { still = true; news = 'İkinci Kitap açıldı: yol 500 değil, 1000 bölümmüş. Altının, seviyelerin ve bütün takımın olduğu gibi duruyor.'; }
        else if (!was.ilkYuzlesmeGecildi && s.hikaye.ilkYuzlesmeGecildi) news = 'Zafer senin: Bölüm 751 açıldı.';
      },
      /* Can, çıkış anındaki candır: çıkıp girmek iyileştirmez. Oda temizlendiyse sıradaki oda zaten yazılmıştır. */
      /* entry: oda içinde dönen can kapıda kalır, çıkıp girmek iyileştirmez */
      onPause(w) { if (w.phase === 'intro' || w.phase === 'fight') { leaveRoom(getSave(), w.plan.rooms[w.room].bolum, Math.min(w.entry, w.hero.hp / w.hero.hpMax)); persist(); } },
      onLost(w) { mark('yenilgi'); recordLoss(getSave(), w); getSave().kosu = null; first = firstOf(act); life = 1; settle(); },
      onResult(w, { again, leave }) {
        const s = getSave(), won = w.phase === 'won', n = w.plan.rooms[w.room].bolum, more = won && act < getVisibleProgressionCap(s).perde, can = shop.ready(s), left = pointsLeft(s);
        const next = [more ? `Sonraki Perde • ${act + 1}` : 'Perdeyi Tekrarla', () => { if (more) act++; first = firstOf(act); life = 1; again(); }, 'kilic'], retry = ['Yeniden Dene', again, 'yenile'];
        const seal = won && endingDue(s) ? ['Son Mühür', () => leave(openSeal), 'kirik'] : null, smith = [forgeName(s), () => leave(shop.openForge), 'ors'], learn = left ? ['Ustalık', () => leave(shop.openMastery), 'usta'] : null;
        return {
          heading: still ? 'Büyük Kapı kapandı' : won ? `Perde ${act} bitti` : 'Yenildin', still, record: won && act === ACTS ? 'Bin bölümü geçtin. Yolun sonundasın.' : '',
          gains: [...(paid ? [{ ico: 'altin', value: paid, label: 'kazandın' }] : []), ...(learned ? [{ ico: 'usta', value: learned, label: 'ustalık puanı' }] : []), ...(dug ? [{ ico: 'oz', value: dug, label: 'Çatlak Özü' }] : [])],
          offer: won ? !still && ads.victory(paid, n, grand) : ads.chance(w.plan, n, share => { first = n; life = share; again(); }),
          whisper: won ? '' : whisperOf(s, 'siginak_yenilgi'), news: won ? news : tales.fallen(), rows: [[won ? 'Geçtiğin bölüm' : 'Düştüğün bölüm', String(n)]],
          note: learned ? `Yeni puanınla VUR, ATIL veya DÖN'e bir kural ekle.${arms.opened(act).length ? ` Açılanlar: ${arms.opened(act).join(', ')}.` : ''}` : won ? '' : can ? `${paid ? 'Altının sende kaldı. ' : ''}Kılıcını güçlendirip yeniden dene.` : `Bölüm ${firstOf(act)}'den yeniden başlarsın.`,
          actions: (seal ? [seal, smith] : won ? learned ? [learn, next, smith] : [next, learn, smith] : can ? [smith, learn, retry] : [learn, retry, smith]).filter(Boolean)
        };
      },
      onLeave: open
    });
  }
  /* Antrenmanda herkes aynı güçtedir: kostümün ve Vitrin'in yalnızca görünüşü gelir. */
  /* İkinci Kitap'ta kılıç obsidyen kırığıdır: takıma hiçbir güç eklemez, yalnızca çizim okur. */
  /* golge: ultide yanında beliren ortak; yemin kırıkken yoktur, o da yalnızca görüntüdür. */
  function geared() { const s = getSave(), oath = s.ulti.secili && s.hikaye.seciliKarakter ? oathText(s, s.ulti.secili) : null; return kitLook({ ...gearOf(s), kitap: s.hikaye.kitap, kilic: bladeOf(s), golge: oath?.golge || '' }); }
  function plainKit() { const kit = stance(); return kitLook({ kitap: getSave().hikaye.kitap, kilic: bladeOf(getSave()), ...kit, style: styleOf(getSave()), look: { ...kit.look, costume: getSave().kostum.secili } }); }
  function playTrial({ trial: id, level }) {
    away();
    log(`antrenman: ${id} ${level}`);
    fight = startFight({
      ...spare, title: () => `${TRIALS[id].ad} • ${LEVELS[level].ad}`, setup: () => ({ trial: id, level, kit: plainKit() }),
      onResult(w, { again, leave }) {
        const better = recordResult(getSave(), w); persist();
        log(`antrenman ${id} ${level} ${w.phase === 'won' ? 'bitti' : `oda ${w.room + 1}`} • ${Math.round(w.time)} sn • darbe ${JSON.stringify(w.tally.by)} • kusursuz ${w.tally.perfect}`);
        return { record: better && !notice() ? 'Yeni en iyi sonucun!' : '', rows: [['Oda', `${w.phase === 'won' ? w.rooms.length : w.room + 1} / ${w.rooms.length}`]], actions: [['Tekrar Oyna', again, 'yenile'], ['Antrenmanı Değiştir', () => leave(openTraining), 'hedef']] };
      },
      onLeave: open
    });
  }

  /* Ne açıksa kapatır: sahne, savaş veya sayfa. */
  function quit() { tales.stop(); fight?.stop(); fight = null; }
  function homeward() { quit(); open(); }
  /* Klavyede Esc bir geri çıkarır; savaşın Esc'i fight.js'tedir. */
  const onKey = e => { if (e.code !== 'Escape' || asking()) return; if (tales.active()) tales.skip(); else if (view?.deep) view.up(); };
  window.addEventListener('keydown', onKey);
  return {
    open, visit, fight: () => fight,
    /* Geri tuşu. Hâlâ menünün dışındaysak true. */
    back() { if (asking()) { document.querySelector('.ask[open]').close(''); return true; } if (tales.active()) { tales.skip(); return true; } if (fight) return fight.back(); if (view?.deep) view.up(); return !!view?.deep; },
    /* Kayıt dışarıdan değişti (başka sekme, sıfırlama): açık sayfa yeni kayıtla çizilir. Yeni kayıtta yemin yoksa savaş da sürmez: oynanan oda kahramansız kayda yazılırdı. */
    refresh() { if (sworn && !getSave().hikaye.seciliKarakter) homeward(); else view?.refresh?.(); },
    home: homeward,
    /* Doğrudan bir odaya girer (Admin). Kahramanı ve yolu çağıran hazırlamıştır. */
    enter(n) { quit(); playRoad(actOf(n), n, 1); },
    /* Sonsuz Çember'in koşusu, sayfasına uğramadan (Admin) */
    circle() { quit(); circle.play(); },
    /* Sığınakta konuşma balonu; menü açık değilse false */
    say(lines) { if (!view?.say) return false; view.say(lines); return true; },
    busy: tales.active, quiet: () => tales.active() || !!fight?.quiet(), profile: at => profile.open(at), market: market.open, skip: () => tales.skip(true),
    stop() { window.removeEventListener('keydown', onKey); tales.stop(); fight?.stop(); shut(); fight = null; }
  };
}
