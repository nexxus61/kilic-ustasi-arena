/* ============================================================================
 * atlas-admin.js — v2 Admin Modu: Ayarlar'dan ve duraklatma kartından açılan çekmece. Kaydı yedekler ve geri döner; kahramanı, yolu, bayrakları ve bütün yükseltmeleri değiştirir; süren savaşa
 * karışır; sahneleri, bantları, konuşmaları ve sesleri tek dokunuşla oynatır. Hesap atlas/admin.js'te, görünüş shell/atlas-admin.js'tedir.
 * Yalnızca bu cihazdaki kayda dokunur: v2'nin sunucuya yazdığı hiçbir şey yoktur. İlk değişiklikten önce asıl kaydın yedeği kendiliğinden alınır.
 * ==========================================================================*/
import { ENDING_IDS, GOLD_CAP, HABIT_IDS, HAZARD_LIST, LEVERS, PROFILES, SPOTS, WAVES, after, before, bossIn, bottom, ceiling, chargePassive, clearHabits, createShelf, createVault, dropRun, exportText, fillUlti, flagsOf, freshMeddling, grant, healUp, jump, maxAll, plantStone, profile, pull, readImport, rename, retrain, setBossLife, setCap, setEnding, setGate, setHabit, setLobby, setPurse, setSeen, smashStone, strip, swapHero, toWave, tweak } from './atlas/admin.js';
import { HABITS, habitsOf } from './core/dna.js';
import { formatBig } from './core/big.js';
import { endlessOpen } from './core/endless.js';
import { capOf } from './core/forge.js';
import { OPEN } from './core/road.js';
import { resetSave } from './core/save.js';
import { ENDINGS, HEROES, NAME, getVisibleProgressionCap, namesOf } from './core/story.js';
import { POWERS, POWER_IDS } from './core/void.js';
import { BANNER_AT, LOBBY_LIST, SCORE, bossLine, scriptOf, shardsOf, speak } from './lines.js';
import { AGE_NAMES, habitLine } from './lore.js';
import { CUES, STAGES, film } from './atlas-story.js';
import { KANON as KANON_EN } from '../data/story/en/kanon.js';
import { KANON as KANON_TR } from '../data/story/kanon.js';
import { createShow } from './atlas-show.js';
import { AMBIENCES } from './shell/ambience.js';
import { SCENE_SFX } from './shell/scene-sfx.js';
import { ask, line, switcher, toast, keyed } from './shell/ui.js';
import { FEATS, FEAT_IDS, GROUPS, hasFeat, scoreOf, setFeat } from './core/feats.js';
import { ADS, DAILY, adLeft, resetAds } from './core/ads.js';
import { readWrist } from './core/wrist.js';
import { titleOf } from './core/showcase.js';
import { GOODS, giveGood } from './core/goods.js';
import { keeping, setKeeping } from './fitting.js';
import { createBanner } from './shell/speech.js';
import { acts, block, codeBox, copyText, createAir, createDrawer, entry, fold, keys, picks, purse, rows, saveFile, slider, stepper, tale } from './shell/atlas-admin.js';
import { lang, live, locale, txt } from './atlas/words.js';

const KANON = live(() => (lang() === 'tr' ? KANON_TR : KANON_EN));
const TABS = live(() => [['kayit', txt('atlasAdmin.0.1')], ['kahraman', txt('atlasAdmin.1.1')], ['yol', txt('atlasAdmin.2.1')], ['guc', txt('atlasAdmin.3.1')], ['savas', txt('atlasAdmin.4.1')], ['sonsuz', txt('atlasAdmin.5.1')], ['sicil', txt('atlasAdmin.6.1')], ['sahne', txt('atlasAdmin.7.1')], ['gorsel', txt('atlasAdmin.8.1')], ['hikaye', txt('atlasAdmin.9.1')]]);
/* Sahne düğmeleri: [ad, art arda oynayacak sahneler, sahnenin sorulduğu bölüm] */
const REELS = live(() => [[txt('atlasAdmin.0.0'), ['ihanet500'], 500], [txt('atlasAdmin.1.0'), ['lobi501'], 501], [txt('atlasAdmin.2.0'), ['yuzlesme750'], 750], [txt('atlasAdmin.3.0'), ['kacis750'], 750], [txt('atlasAdmin.4.0'), ['giris1000'], 1000], [txt('atlasAdmin.5.0'), ['faz1000'], 1000], [txt('atlasAdmin.6.0'), ['final1000'], 1000], [txt('atlasAdmin.7.0'), ['giris1000', 'faz1000', 'final1000'], 1000]]);
const at = ms => new Date(ms).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), tr = n => n.toLocaleString(locale());

/* getSave(): oynanan kayıt • own(): asıl kayıt; Test Modu açıkken ondan ayrıdır • testing(): Test Modu açık mı • amend(kayıt): yerine koyar ve yazar • restore(kayıt): Test Modu'nu da kapatarak yerine koyar
 * store: { read, write } yedeğin durduğu anahtar • probe: savaşa ve sayfalara giden müdahaleler (lobby.js) • onShift(açık): çekmece açıldı veya kapandı; geri tuşu önce onu kapatır • get, ready: müzik dosyası sorma yolu (music.js ile aynı) */
export function createAdmin({ getSave, own, testing, amend, restore, store, lobby, band, director, audio, ambience, music, feel, quality, probe, onShift, get, ready, log = () => {} }) {
  const vault = createVault({ ...store, now: Date.now }), shelf = createShelf(), set = freshMeddling(), banner = createBanner(), air = createAir(banner.node), open = new Set();
  const view = { tab: 'kayit', ilk: true, tam: false, oda: 0, atla: true, evre: 50, tracks: null, guclu: true };
  const gallery = createShow({ getSave, quality, audio, onDraw: () => draw() });
  let duyulan = null; // Admin'in çaldığı ortamdan önceki; çekmece kapanınca geri gelir
  let held = false; // savaşı çekmece durdurdu; kapanınca o sürdürür
  probe.before = w => before(w, set); probe.after = w => after(w, set); probe.open = () => show();
  const drawer = createDrawer({ tabs: TABS, onShut: () => hide(), onTab(id) { if (id !== 'gorsel') gallery.stop(); view.tab = id; draw(); } });

  /* stay: sahneden dönülüyor, bölüm değişmesin; yoksa savaşta doğrudan Savaş açılır */
  function show(stay = false) {
    const f = lobby.fight(); if (!held && f?.active()) { f.pause(); held = f.paused(); } if (!stay && inFight()) view.tab = 'savas';
    director.hold(true); drawer.open(); onShift(true); draw();
  }
  /* go: çekmecenin durdurduğu savaş sürsün mü */
  function hide(go = true) { gallery.stop(); mute(); if (drawer.isOpen()) { drawer.close(); onShift(false); } director.hold(false); if (go && held) { held = false; lobby.fight()?.resume(); } }
  const inFight = () => { const w = lobby.fight()?.battle(); return w && w.phase !== 'won' && w.phase !== 'lost' ? w : null; };

  /* ==================== KAYDI DEĞİŞTİRMEK ==================== */
  /* home: yol veya kahraman değişti; açık savaş eski kayda göre kurulmuştur, sığınağa dönülür */
  function apply(next, text, home = false, quiet = false) {
    if (!testing()) vault.guard(getSave(), next);
    amend(next); log(text); if (home) { held = false; lobby.home(); } else lobby.refresh();
    if (drawer.isOpen()) draw(); if (!quiet) toast(!home && inFight() ? txt('atlasAdmin.createAdmin.apply', { text }) : text);
  }
  const move = (change, text) => apply(shelf(getSave(), change), text, true);
  function travel(n, fight) {
    const { ilk, tam } = view, base = shelf(getSave(), s => jump(s, n, { ilk })), next = tam ? maxAll(base) : base; view.oda = 0; log(txt('atlasAdmin.createAdmin.travel', { n }));
    apply(next, txt('atlasAdmin.createAdmin.travel.2', { n, b: ilk ? txt('atlasAdmin.createAdmin.travel.3') : txt('atlasAdmin.createAdmin.travel.4') }), !fight, fight); if (fight) { held = false; hide(false); lobby.enter(n); }
  }
  async function wipe() { if (!await ask(txt('atlasAdmin.createAdmin.wipe'), txt('atlasAdmin.createAdmin.wipe.2'), txt('atlasAdmin.createAdmin.wipe.3'))) return; hide(false); held = false; apply(resetSave(getSave(), Date.now()), txt('atlasAdmin.createAdmin.wipe.4'), true); }
  function rewind(which) { const s = vault.open(which); if (!s) return; held = false; restore(s); log(txt('atlasAdmin.createAdmin.rewind', { which })); lobby.home(); draw(); toast(txt('atlasAdmin.createAdmin.rewind.2', { a: s.enBolum, b: tr(s.altin) })); }
  function load(text) { const x = readImport(text, Date.now()); if (x.hata) { toast(x.hata); return; } apply(x.save, x.onarildi ? txt('atlasAdmin.createAdmin.load') : txt('atlasAdmin.createAdmin.load.2'), true); }

  /* ==================== SAVAŞA KARIŞMAK ==================== */
  /* run(w): '' dönerse iş yapılamamıştır, çekmece açık kalır • true: sonucu savaşın kendisi gösterir • metin: kısa bir bildirim */
  function meddle(run) { const w = inFight(); if (!w) { toast(txt('atlasAdmin.createAdmin.meddle')); return; } const said = run(w); if (!said) return; if (said !== true) toast(said); held = false; hide(false); lobby.fight().resume(); }
  const boss = share => meddle(w => { const left = setBossLife(w, share); if (left < 0) { toast(txt('atlasAdmin.createAdmin.boss')); return ''; } return true; });
  function cheat(k, on) { set[k] = on; log(`${k}: ${on}`); }

  /* Bir çağın arenası: savaş o çağdaysa sürer, değilse çağın bir odasına girilir. id: hemen doğacak tehlike */
  function visitAge(cag, id = '') { const w = inFight(); set.tehlike = id; if (id && w && !w.plan.duel) { held = false; hide(false); lobby.fight().resume(); return; } travel((cag - 1) * 100 + 14, true); }
  function mute() { if (!duyulan) return; const was = duyulan; duyulan = null; ambience.play(was.istenen); ambience.hold(was.duruyor); }
  /* Çekmece savaşı durdurunca ortam da susar; deneme çalarken durdurma kalkar, kapanınca geri gelir. */
  async function breeze(id) { if (!feel.on('ses') || !feel.on('ortam')) { toast(txt('atlasAdmin.createAdmin.breeze')); return; } if (!await audio.unlock()) { toast(txt('atlasAdmin.createAdmin.breeze.2')); return; } duyulan ||= ambience.state(); ambience.hold(false); ambience.play(id); toast(txt('atlasAdmin.createAdmin.breeze.3', { id })); }
  /* Çember: savaş sürüyorsa eski koşuyla bitmesin diye kapanır. */
  const ring = (next, text) => { if (!next) { toast(txt('atlasAdmin.createAdmin.ring')); return; } apply(next, text, true); };
  function toRing(n) { apply(toWave(getSave(), n, view.guclu), txt('atlasAdmin.createAdmin.toRing', { n }), false, true); held = false; hide(false); lobby.circle(); }

  /* ==================== SAHNE, BANT, SÖZ, SES ==================== */
  function reel(roll, n) {
    if (lobby.busy()) { toast(txt('atlasAdmin.createAdmin.reel')); return; }
    hide(false); film({ save: getSave(), hero: getSave().hikaye.seciliKarakter || 'alaz', director, roll, n, preview: view.atla, then: () => show(true) });
  }
  function cry(n, an) { hide(); const x = bossLine(getSave(), n, an); banner.show(x, x.ms); }
  /* Balon yalnızca sığınakta durur: başka sayfadaysak oraya dönülür. */
  function talk(cue) {
    const s = String(view.evre).startsWith('son-') ? setEnding(getSave(), view.evre.slice(4)) : jump(getSave(), view.evre); s.hikaye.sohbet.kalan = 0; const x = speak(s, cue); if (!x) { toast(txt('atlasAdmin.createAdmin.talk')); return; }
    if (lobby.busy()) { toast(txt('atlasAdmin.createAdmin.talk.2')); return; } held = false; hide(false); if (!lobby.say(x.lines)) { lobby.home(); setTimeout(() => lobby.say(x.lines), 300); }
  }
  async function hear(id) { if (!feel.on('ses')) { toast(txt('atlasAdmin.createAdmin.hear')); return; } if (!await audio.unlock()) { toast(txt('atlasAdmin.createAdmin.hear.2')); return; } audio.play(id); }
  /* Dosya var mı? Olmayan dosyayı service worker sessizce karşılar; o yokken sormak konsola hata yazardı. */
  async function sound() {
    if (!ready()) { view.tracks = []; draw(); return; } const list = [];
    for (const id of [SCORE.betrayal, SCORE.throne]) { let found = ''; for (const type of SCORE.types) { try { const r = await get(`${SCORE.dir}${id}${type}`); if (r.ok && r.status !== 204) { found = txt('atlasAdmin.createAdmin.sound', { a: type.slice(1), b: tr(Math.round((await r.arrayBuffer()).byteLength / 1024)) }); break; } } catch { /* ağ yok */ } } list.push([id, found]); }
    view.tracks = list; if (drawer.isOpen()) draw();
  }

  /* ==================== SAYFALAR ==================== */
  const next = s => s.kosu?.bolum || Math.min(OPEN, s.enBolum + 1);
  const state = s => txt('atlasAdmin.createAdmin.state', { a: namesOf(s).sen || txt('atlasAdmin.createAdmin.state.2'), b: next(s), c: s.hikaye.kitap, d: LOBBY_LIST.find(([id]) => id === s.hikaye.lobiDurumu)[1], e: testing() ? txt('atlasAdmin.createAdmin.state.3') : '' });
  const PAGES = {
    kayit(s) {
      const { elle, oto } = vault.list(), code = codeBox('', load), slot = x => (x ? txt('atlasAdmin.PAGES.kayit.slot', { a: at(x.an), b: x.bolum, c: tr(x.altin) }) : txt('motor.ya.yok'));
      return [
        block(txt('atlasAdmin.PAGES.kayit.0'), txt('atlasAdmin.PAGES.kayit.0.2'), rows([[txt('atlasAdmin.0.0.0'), slot(elle), !!elle], [txt('atlasAdmin.0.1.0'), slot(oto), !!oto]]),
          acts('yedek', [txt('atlasAdmin.kayit.0.0'), () => { const kept = vault.take(own()); draw(); toast(kept ? txt('atlasAdmin.kayit.0.1') : txt('atlasAdmin.kayit.0.1.2')); }, 'primary'], [txt('atlasAdmin.kayit.0.0.2'), () => rewind('elle'), 'primary', !elle], [txt('atlasAdmin.kayit.0.0.3'), () => rewind('oto'), '', !oto])),
        block(txt('atlasAdmin.PAGES.kayit.1'), txt('atlasAdmin.PAGES.kayit.1.2'), code.node,
          acts('metin', [txt('atlasAdmin.kayit.1.0'), async () => { const t = exportText(own()); code.put(t); toast(await copyText(t) ? txt('atlasAdmin.kayit.1.1') : txt('atlasAdmin.kayit.1.1.2')); }], [txt('atlasAdmin.kayit.1.0.2'), () => saveFile(`kua2-kayit-bolum${own().enBolum}.json`, exportText(own()))], [txt('atlasAdmin.kayit.1.0.3'), () => load(code.text()), 'primary'])),
        block(txt('atlasAdmin.PAGES.kayit.2'), txt('atlasAdmin.PAGES.kayit.2.2'), acts('sifir', [txt('atlasAdmin.kayit.2.0'), wipe, 'danger'])),
        line(txt('atlasAdmin.PAGES.kayit.3'))
      ];
    },
    kahraman(s) {
      const { seciliKarakter: hero, oyuncuAdi, dna } = s.hikaye, w = inFight(), learn = next => { const live = w && retrain(w, next.hikaye.dna); apply(next, live ? txt('atlasAdmin.PAGES.kahraman.learn') : txt('atlasAdmin.PAGES.kahraman.learn.2')); };
      return [
        block(txt('atlasAdmin.PAGES.kahraman.0'), txt('atlasAdmin.PAGES.kahraman.0.2'), picks('kim', txt('atlasAdmin.PAGES.kahraman.0.3'), Object.entries(HEROES).map(([id, h]) => [id, h.ad]), hero, id => id !== hero && apply(swapHero(getSave(), id), txt('atlasAdmin.PAGES.kahraman.0.4', { a: HEROES[id].ad }), true))),
        block(txt('atlasAdmin.PAGES.kahraman.1'), txt('atlasAdmin.PAGES.kahraman.1.2', { a: namesOf(s).sen || '–' }), entry('ad', txt('atlasAdmin.PAGES.kahraman.1.3'), { value: oyuncuAdi, most: NAME.max, yes: txt('atlasAdmin.kahraman.1.yes') }, t => { const x = rename(getSave(), t); if (x.hata) toast(x.hata); else apply(x.save, txt('atlasAdmin.PAGES.kahraman.1.4', { a: namesOf(x.save).sen })); }), acts('ad-sil', [txt('atlasAdmin.kahraman.1.0'), () => apply(rename(getSave(), '').save, txt('atlasAdmin.kahraman.1.1')), '', !oyuncuAdi])),
        block(txt('atlasAdmin.PAGES.kahraman.2'), dna.ornek ? txt('atlasAdmin.PAGES.kahraman.2.2', { a: tr(dna.ornek) }) : txt('atlasAdmin.PAGES.kahraman.2.3'), ...HABIT_IDS.map(id => slider(`dna-${id}`, HABITS[id].ad, [HABITS[id].az, HABITS[id].cok], Math.round(dna[id] * 100), v => learn(setHabit(getSave(), id, v / 100)))),
          rows([[750, 1], [1000, 2]].map(([n, k]) => { const list = habitsOf(dna, k); return [`${n}`, list.map(h => HABITS[h.id].ad + (h.yon > 0 ? txt('atlasAdmin.kahraman.2.1') : txt('atlasAdmin.kahraman.2.1.2'))).join(', ') || 'uyarlanmaz', !!list.length]; })), habitLine(habitsOf(dna, 1)) && line(habitLine(habitsOf(dna, 1)), 'note'), acts('dna', [txt('atlasAdmin.kahraman.2.0'), () => learn(clearHabits(getSave()))]))
      ];
    },
    yol(s) {
      const f = flagsOf(s), flag = (k, ad, ne, on, run) => keyed(switcher(ad, ne, on, run), k), gate = n => picks(`gecit-${n}`, txt('atlasAdmin.PAGES.yol.gate', { n }), [['ilk', txt('atlasAdmin.gate.0.1')], ['tekrar', txt('atlasAdmin.gate.1.1')]], f.gecildi[n] ? 'tekrar' : 'ilk', id => move(x => setGate(x, n, id === 'tekrar'), id === 'tekrar' ? txt('atlasAdmin.PAGES.yol.gate.2', { n }) : txt('atlasAdmin.PAGES.yol.gate.3', { n })));
      return [
        block(txt('atlasAdmin.PAGES.yol.0'), '', entry('oda', txt('atlasAdmin.PAGES.yol.0.2'), { type: 'number', value: view.oda || next(s), most: OPEN, yes: txt('atlasAdmin.yol.0.yes') }, n => travel(Math.max(1, n), true)),
          keys('git', txt('atlasAdmin.PAGES.yol.0.3'), SPOTS.map(n => [n, String(n)]), n => travel(n, true)),
          picks('kip', txt('atlasAdmin.PAGES.yol.0.4'), [[true, txt('atlasAdmin.0.0.1')], [false, txt('atlasAdmin.0.1.1')]], view.ilk, v => { view.ilk = v; draw(); }), line(view.ilk ? txt('atlasAdmin.PAGES.yol.0.5') : txt('atlasAdmin.PAGES.yol.0.6')),
          flag('tam', txt('atlasAdmin.PAGES.yol.0.7'), txt('atlasAdmin.PAGES.yol.0.8'), view.tam, on => { view.tam = on; }), acts('yola', [txt('atlasAdmin.yol.0.0'), () => { const n = +document.querySelector('[data-k="oda"]').value; travel(Math.max(1, Math.min(OPEN, Math.floor(n) || next(s))), false); }])),
        block(txt('atlasAdmin.PAGES.yol.kapilar'), txt('atlasAdmin.PAGES.yol.1'), gate(500), gate(750), gate(1000)),
        block(txt('atlasAdmin.PAGES.yol.2'), txt('atlasAdmin.PAGES.yol.2.2'),
          picks('kitap', txt('atlasAdmin.PAGES.yol.kitap'), [[1, '1'], [2, '2']], f.kitap, n => move(x => setGate(x, 500, n === 2), txt('atlasAdmin.PAGES.yol.2.3', { n }))),
          flag('b-ihanet', 'ihanetGecildi', txt('atlasAdmin.PAGES.yol.2.4'), f.ihanetGecildi, on => move(x => setGate(x, 500, on), txt('atlasAdmin.PAGES.yol.2.5'))),
          f.kitap === 2 && flag('b-izlendi', txt('atlasAdmin.PAGES.yol.2.6'), txt('atlasAdmin.PAGES.yol.2.7'), f.ihanetIzlendi, on => apply(setSeen(getSave(), 'ihanet500', on), txt('atlasAdmin.PAGES.yol.2.8'), true)),
          f.kitap === 2 && flag('b-lobi', 'lobiDonusumuGoruldu', txt('atlasAdmin.PAGES.yol.2.9'), f.lobiDonusumuGoruldu, on => apply(setSeen(getSave(), 'lobi501', on), txt('atlasAdmin.PAGES.yol.2.10'), true)),
          flag('b-yuz', 'ilkYuzlesmeGecildi', txt('atlasAdmin.PAGES.yol.2.11'), f.ilkYuzlesmeGecildi, on => move(x => setGate(x, 750, on), txt('atlasAdmin.PAGES.yol.2.12'))),
          picks('final', 'finalSecimi', [[null, txt('atlasAdmin.2.0.1')], ...ENDING_IDS.map(id => [id, ENDINGS[id].ad])], f.finalSecimi, id => move(x => setEnding(x, id), id ? txt('atlasAdmin.PAGES.yol.2.13', { a: ENDINGS[id].ad }) : txt('atlasAdmin.PAGES.yol.2.14'))),
          picks('lobi', 'lobiDurumu', LOBBY_LIST, f.lobiDurumu, id => move(x => setLobby(x, id), txt('atlasAdmin.PAGES.yol.2.15', { a: LOBBY_LIST.find(([x]) => x === id)[1] }))))
      ];
    },
    guc(s) {
      const money = (para, ad) => { const put = n => apply(setPurse(getSave(), para, n), `${ad}: ${tr(Math.min(GOLD_CAP, n))}.`), have = () => getSave()[para]; return [purse(`para-${para}`, ad, s[para], [['+10.000', () => put(have() + 1e4)], ['+1.000.000', () => put(have() + 1e6)], [txt('atlasAdmin.0.2.0'), () => put(GOLD_CAP)], [txt('atlasAdmin.0.3.0'), () => put(0)]]), entry(`yaz-${para}`, txt('atlasAdmin.guc.money.1'), { type: 'number', value: s[para], most: GOLD_CAP, yes: txt('atlasAdmin.money.1.yes') }, put)]; };
      return [
        block(txt('atlasAdmin.PAGES.guc.0'), txt('atlasAdmin.PAGES.guc.0.2'), acts('profil', ...Object.entries(PROFILES).map(([id, p]) => [txt('atlasAdmin.guc.0.0', { a: p.ad, b: p.bolum }), () => apply(profile(getSave(), id), txt('atlasAdmin.guc.0.1', { a: p.ad }), true), 'primary'])), acts('hepsi', [txt('atlasAdmin.guc.0.0.2'), () => apply(maxAll(getSave()), txt('atlasAdmin.guc.0.1.2'))], [txt('atlasAdmin.guc.0.0.3'), () => apply(strip(getSave()), txt('atlasAdmin.guc.0.1.3'))])),
        block(txt('atlasAdmin.PAGES.guc.1'), '', ...money('altin', txt('atlasAdmin.PAGES.guc.1.2')), ...money('kirik', txt('atlasAdmin.PAGES.guc.1.3'))),
        block(txt('atlasAdmin.PAGES.guc.2'), txt('atlasAdmin.PAGES.guc.2.2'), ...LEVERS.map(g => fold(`kume-${g.id}`, g.ad, open.has(g.id), on => { if (on) open.add(g.id); else open.delete(g.id); draw(); }, () => [
          g.id === 'demirci' && acts('ocak', [txt('atlasAdmin.2.0.0', { a: capOf(s.enBolum) }), () => apply(g.rows.reduce((x, r) => pull(x, r.id, capOf(x.enBolum)), getSave()), txt('atlasAdmin.2.0.1.2'))], [txt('atlasAdmin.2.0.0.2'), () => apply(g.rows.reduce((x, r) => pull(x, r.id, r.top), getSave()), txt('atlasAdmin.2.0.1.3'))]),
          ...g.rows.map(r => stepper(r.id, r.ad, r.get(s), [bottom(s, r.id), ceiling(s, r.id), r.top], n => apply(pull(getSave(), r.id, n), `${r.ad}: ${Math.max(0, Math.min(r.top, n))}.`)))].filter(Boolean))))
      ];
    },
    savas(s) {
      const w = inFight(), no = !w, foe = w && bossIn(w), room = w?.plan.rooms[w.room].bolum;
      return [
        block(txt('atlasAdmin.PAGES.savas.0'), w ? txt('atlasAdmin.PAGES.savas.0.2', { a: room ? txt('atlasAdmin.PAGES.savas.0.3', { room }) : txt('atlasAdmin.PAGES.savas.0.4', { a: w.room + 1 }) }) : txt('atlasAdmin.PAGES.savas.0.5'), no ? acts('gir', [txt('atlasAdmin.savas.0.0', { a: next(s) }), () => { hide(false); lobby.enter(next(getSave())); }, 'primary']) : room ? acts('bastan', [txt('atlasAdmin.savas.0.0.2'), () => { held = false; hide(false); lobby.enter(room); }]) : null),
        block(txt('atlasAdmin.PAGES.savas.1'), '', keyed(switcher(txt('atlasAdmin.PAGES.savas.1.2'), txt('atlasAdmin.PAGES.savas.1.3'), set.olumsuz, on => cheat('olumsuz', on)), 'h-olum'), keyed(switcher(txt('atlasAdmin.PAGES.savas.1.4'), txt('atlasAdmin.PAGES.savas.1.5'), set.tek, on => cheat('tek', on)), 'h-tek')),
        block(txt('atlasAdmin.PAGES.savas.2'), w ? foe ? txt('atlasAdmin.PAGES.savas.2.2', { a: Math.round(foe.hp / foe.hpMax * 100), b: foe.floor > 0 ? txt('atlasAdmin.PAGES.savas.2.3', { a: Math.round(foe.floor / foe.hpMax * 100) }) : '' }) : txt('atlasAdmin.PAGES.savas.2.4') : '', acts('boss', [txt('atlasAdmin.savas.2.0'), () => boss(0.5), '', no], [txt('atlasAdmin.savas.2.0.2'), () => boss(0.3), '', no], [txt('atlasAdmin.savas.2.0.3'), () => boss(0.01), '', no])),
        block(txt('atlasAdmin.PAGES.savas.3'), '', acts('dolum', [txt('atlasAdmin.savas.3.0'), () => meddle(x => (fillUlti(x) || (toast(txt('atlasAdmin.savas.3.1')), ''))), '', no], [txt('atlasAdmin.savas.3.0.2'), () => meddle(x => { const ad = chargePassive(x); if (!ad) toast(txt('atlasAdmin.savas.3.1.2')); return ad && txt('atlasAdmin.savas.3.1.3', { ad }); }), '', no], [txt('atlasAdmin.savas.3.0.3'), () => meddle(x => { healUp(x); return txt('atlasAdmin.savas.3.1.4'); }), '', no])),
        block(txt('atlasAdmin.PAGES.savas.4'), txt('atlasAdmin.PAGES.savas.4.2'), acts('oda', [txt('atlasAdmin.savas.4.0'), () => meddle(x => { set.kazan = { w: x, room: x.room }; return true; }), 'primary', no], [txt('atlasAdmin.savas.4.0.2'), () => meddle(() => { set.kaybet = true; return true; }), 'danger', no]))
      ];
    },
    /* Görünen tavan, çağ arenaları ve Sonsuz Çember */
    sonsuz(s) {
      const cap = getVisibleProgressionCap(s), { kosu, tas, ...best } = s.sonsuz, w = inFight(), inRing = !!w?.plan.sonsuz;
      const tell = r => (r ? txt('atlasAdmin.PAGES.sonsuz.tell', { a: r.dalga, b: formatBig(r.oz), c: formatBig(r.kul), d: POWER_IDS.map(id => r.guc[id]).join('/') }) : txt('motor.ya.yok'));
      return [
        block(txt('atlasAdmin.PAGES.sonsuz.0'), txt('atlasAdmin.PAGES.sonsuz.0.2'), keys('tavan', '', [[1, txt('atlasAdmin.0.0.1.2')], [2, txt('atlasAdmin.0.1.1.2')], [3, txt('atlasAdmin.0.2.1')]], n => move(x => setCap(x, n), [txt('atlasAdmin.sonsuz.0.0'), txt('atlasAdmin.sonsuz.0.1'), txt('atlasAdmin.sonsuz.0.2')][n - 1]), n => n === cap.kademe), rows([[txt('atlasAdmin.0.0.0.2'), String(cap.bolum), true], [txt('atlasAdmin.0.1.0.2'), `1–${cap.cag}`, true], [txt('atlasAdmin.0.2.0.2'), cap.sonsuz ? txt('atlasAdmin.0.2.1.2') : txt('atlasAdmin.0.2.1.3'), cap.sonsuz]])),
        block(txt('atlasAdmin.PAGES.sonsuz.1'), txt('atlasAdmin.PAGES.sonsuz.1.2'), keys('cag', txt('atlasAdmin.PAGES.sonsuz.1.3'), AGE_NAMES.map((ad, i) => [i + 1, `${i + 1}. ${ad}`]), n => visitAge(n)), keys('ozel', txt('atlasAdmin.PAGES.sonsuz.1.4'), [[500, txt('atlasAdmin.1.0.1')], [750, txt('atlasAdmin.1.1.1')], [1000, txt('atlasAdmin.1.2.1')]], n => { view.ilk = false; travel(n, true); }),
          keys('tehlike', txt('atlasAdmin.PAGES.sonsuz.1.5'), HAZARD_LIST, id => visitAge(HAZARD_LIST.find(x => x[0] === id)[2], id)), keys('ortam', txt('atlasAdmin.PAGES.sonsuz.1.6'), Object.keys(AMBIENCES).map(id => [id, id === 'ocak' ? txt('atlasAdmin.sonsuz.1.1') : id === 'tas' ? txt('atlasAdmin.sonsuz.1.1.2') : id === 'ayna' ? txt('atlasAdmin.sonsuz.1.1.3') : AGE_NAMES[id.slice(3) - 1]]), breeze), acts('ortam-dur', [txt('atlasAdmin.sonsuz.1.0'), () => { mute(); if (!w) ambience.stop(); }])),
        block(txt('atlasAdmin.PAGES.sonsuz.2'), endlessOpen(s) ? txt('atlasAdmin.PAGES.sonsuz.2.2') : txt('atlasAdmin.PAGES.sonsuz.2.3'), picks('yeten', txt('atlasAdmin.PAGES.sonsuz.2.4'), [[true, txt('atlasAdmin.2.0.1.4')], [false, txt('atlasAdmin.2.1.1')]], view.guclu, v => { view.guclu = v; draw(); }), keys('dalga', txt('atlasAdmin.PAGES.sonsuz.2.5'), WAVES.map(n => [n, String(n)]), toRing), entry('dalga-no', txt('atlasAdmin.PAGES.sonsuz.2.6'), { type: 'number', value: (kosu?.dalga || 0) + 1, most: 1e5, yes: txt('atlasAdmin.sonsuz.2.yes') }, n => toRing(Math.max(1, n))),
          acts('oz', [txt('atlasAdmin.sonsuz.2.0'), () => ring(grant(getSave(), 1e3, 0), txt('atlasAdmin.sonsuz.2.1'))], [txt('atlasAdmin.sonsuz.2.0.2'), () => ring(grant(getSave(), 1e9, 0), txt('atlasAdmin.sonsuz.2.1.2'))], [txt('atlasAdmin.sonsuz.2.0.3'), () => ring(grant(getSave(), 0, 10), txt('atlasAdmin.sonsuz.2.1.3'))])),
        block(txt('atlasAdmin.PAGES.sonsuz.3'), txt('atlasAdmin.PAGES.sonsuz.3.2', { a: POWER_IDS.map(id => POWERS[id].ad).join(' / ') }), rows([[txt('atlasAdmin.3.0.0'), tell(kosu), !!kosu], [txt('atlasAdmin.3.1.0'), tell(tas), !!tas], [txt('atlasAdmin.3.2.0'), formatBig(best.sonsuzEnYuksekDalga), true], [txt('atlasAdmin.3.3.0'), formatBig(best.sonsuzBoss), true], [txt('atlasAdmin.3.4.0'), formatBig(best.muhurTasiCakmadanEnYuksekDalga), true]]),
          acts('tas', [txt('atlasAdmin.sonsuz.3.0'), () => ring(plantStone(getSave()), txt('atlasAdmin.sonsuz.3.1'))], [tas ? txt('atlasAdmin.sonsuz.3.0.2') : txt('atlasAdmin.sonsuz.3.0.3'), () => { if (inRing) { meddle(() => { set.kaybet = true; return true; }); return; } const next = dropRun(getSave()); ring(next, next.sonsuz.kosu ? txt('atlasAdmin.sonsuz.3.1.2', { a: next.sonsuz.kosu.dalga }) : txt('atlasAdmin.sonsuz.3.1.3')); }, 'danger'], [txt('atlasAdmin.sonsuz.3.0.4'), () => ring(smashStone(getSave()), txt('atlasAdmin.sonsuz.3.1.4')), '', !tas && !kosu]))
      ];
    },
    /* Karne, başarımlar, ödüllü reklam ve Mağaza provası */
    sicil(s) {
      const w = readWrist(s), feat = (id, on) => tweak(getSave(), x => setFeat(x, id, on)), many = on => tweak(getSave(), x => FEAT_IDS.forEach(id => setFeat(x, id, on))), band1 = id => { hide(); band.push([{ ad: FEATS[id].ad, puan: FEATS[id].puan, unvan: FEATS[id].unvan?.[1] || '' }]); }, left = DAILY;
      return [
        block(txt('atlasAdmin.PAGES.sicil.0'), w.hazir ? txt('atlasAdmin.PAGES.sicil.0.2', { a: w.ad }) : w.soz, acts('karne', [txt('atlasAdmin.sicil.0.0'), () => { hide(false); held = false; lobby.profile('karne'); }, 'primary'], [txt('atlasAdmin.sicil.0.0.2'), () => { hide(false); held = false; lobby.profile('kart'); }])),
        block(txt('atlasAdmin.PAGES.sicil.1'), txt('atlasAdmin.PAGES.sicil.1.2', { a: s.sicil.acik.length, b: FEAT_IDS.length, c: scoreOf(s), d: titleOf(s) }),
          acts('basarim', [txt('atlasAdmin.sicil.1.0'), () => apply(many(true), txt('atlasAdmin.sicil.1.1'))], [txt('atlasAdmin.sicil.1.0.2'), () => apply(many(false), txt('atlasAdmin.sicil.1.1.2'))]),
          ...Object.entries(GROUPS).map(([g, x]) => fold(`grup-${g}`, x.ad, open.has(`grup-${g}`), on => { if (on) open.add(`grup-${g}`); else open.delete(`grup-${g}`); draw(); }, () => [keys(`b-${g}`, txt('atlasAdmin.sicil.1.0.3'), FEAT_IDS.filter(id => FEATS[id].grup === g).map(id => [id, `${FEATS[id].ad}${FEATS[id].unvan ? ` (${FEATS[id].unvan[1]})` : ''}`]), id => { const on = !hasFeat(getSave(), id); apply(feat(id, on), `${FEATS[id].ad} ${on ? txt('atlasAdmin.sicil.1.0.4') : txt('atlasAdmin.sicil.1.0.5')}.`); }, id => hasFeat(getSave(), id))]))),
        block(txt('atlasAdmin.PAGES.sicil.2'), txt('atlasAdmin.PAGES.sicil.2.2'), acts('bant', [txt('atlasAdmin.sicil.2.0'), () => band1('lekesiz1'), 'primary'], [txt('atlasAdmin.sicil.2.0.2'), () => band1(FEAT_IDS.find(id => FEATS[id].unvan))], [txt('atlasAdmin.sicil.2.0.3'), () => { hide(); band.push(FEAT_IDS.slice(0, 3).map(id => ({ ad: FEATS[id].ad, puan: FEATS[id].puan, unvan: '' }))); }])),
        block(txt('atlasAdmin.PAGES.sicil.3'), txt('atlasAdmin.PAGES.sicil.3.2'), keyed(switcher(txt('atlasAdmin.PAGES.sicil.3.3'), txt('atlasAdmin.PAGES.sicil.3.4'), s.reklam.kaldir, on => apply(tweak(getSave(), x => { x.reklam.kaldir = on; }), on ? txt('atlasAdmin.PAGES.sicil.3.5') : txt('atlasAdmin.PAGES.sicil.3.6'))), 'r-kaldir'),
          rows(left.map(id => [ADS[id].ad, txt('atlasAdmin.sicil.3.1', { a: adLeft(s, id), b: ADS[id].gunde }), adLeft(s, id) > 0])), acts('reklam', [txt('atlasAdmin.sicil.3.0'), () => apply(tweak(getSave(), resetAds), txt('atlasAdmin.sicil.3.1.2'))])),
        block(txt('atlasAdmin.PAGES.sicil.4'), txt('atlasAdmin.PAGES.sicil.4.2'), keyed(switcher(txt('atlasAdmin.PAGES.sicil.4.3'), txt('atlasAdmin.PAGES.sicil.4.4'), keeping(), on => { setKeeping(on); lobby.refresh(); }), 'm-prova'), keyed(switcher(txt('atlasAdmin.PAGES.sicil.4.5'), txt('atlasAdmin.PAGES.sicil.4.6'), s.magaza.length > 0, on => apply(tweak(getSave(), x => { x.magaza = []; if (on) for (const g of GOODS) giveGood(x, g.id); }), on ? txt('atlasAdmin.PAGES.sicil.4.7') : txt('atlasAdmin.PAGES.sicil.4.8'))), 'm-sahip'), acts('magaza', [txt('atlasAdmin.sicil.4.0'), () => { hide(false); held = false; lobby.market(); }, 'primary']))
      ];
    },
    sahne(s) {
      const forced = probe.kirik ||= {}, shards = shardsOf(s, forced), put = on => { for (const x of shards) forced[x.id] = on; lobby.refresh(); draw(); }, spots = BANNER_AT.map(n => [n, String(n)]);
      if (view.tracks === null) { view.tracks = undefined; sound(); }
      return [
        block(txt('atlasAdmin.PAGES.sahne.1'), txt('atlasAdmin.PAGES.sahne.1.2'), picks('izle', txt('atlasAdmin.PAGES.sahne.1.3'), [[true, txt('atlasAdmin.1.0.1.2')], [false, txt('atlasAdmin.1.1.1.2')]], view.atla, v => { view.atla = v; draw(); }),
          keys('film', '', REELS.map(([ad], i) => [i, ad]), i => reel(REELS[i][1], REELS[i][2])), keys('son', txt('atlasAdmin.PAGES.sahne.1.4'), ENDING_IDS.map(id => [id, scriptOf(s, `son-${id}`).title || ENDINGS[id].ad]), id => reel([`son-${id}`], OPEN))),
        block(txt('atlasAdmin.PAGES.sahne.2'), txt('atlasAdmin.PAGES.sahne.2.2'), keys('kirik', '', shards.map(x => [x.id, txt('atlasAdmin.sahne.2.1', { a: x.bolum })]), id => { forced[id] = !shards.find(x => x.id === id).open; lobby.refresh(); draw(); }, id => shards.find(x => x.id === id).open), acts('kirik', [txt('atlasAdmin.sahne.2.0'), () => put(true)], [txt('atlasAdmin.sahne.2.0.2'), () => put(false)], [txt('atlasAdmin.sahne.2.0.3'), () => { for (const k of Object.keys(forced)) delete forced[k]; lobby.refresh(); draw(); }])),
        block(txt('atlasAdmin.PAGES.sahne.3'), txt('atlasAdmin.PAGES.sahne.3.2'), keys('bant-g', txt('atlasAdmin.PAGES.sahne.3.3'), spots, n => cry(n, 'entry')), keys('bant-s', txt('atlasAdmin.PAGES.sahne.3.4'), spots, n => cry(n, 'defeat'))),
        block(txt('atlasAdmin.PAGES.sahne.4'), txt('atlasAdmin.PAGES.sahne.4.2'), picks('evre', txt('atlasAdmin.PAGES.sahne.4.3'), [...STAGES, ...ENDING_IDS.map(id => [`son-${id}`, txt('atlasAdmin.4.1.1', { a: ENDINGS[id].ad })])], view.evre, v => { view.evre = v; draw(); }), keys('soz', txt('atlasAdmin.PAGES.sahne.4.4'), CUES, talk)),
        block(txt('atlasAdmin.PAGES.sahne.5'), '', keyed(switcher(txt('atlasAdmin.PAGES.sahne.5.2'), '', feel.on('ses'), on => { feel.set('ses', on); }), 'ses'), keys('sfx', '', Object.keys(SCENE_SFX).map(id => [id, id.replaceAll('_', ' ')]), hear)),
        block(txt('atlasAdmin.PAGES.sahne.6'), view.tracks?.length === 0 ? txt('atlasAdmin.PAGES.sahne.6.2') : txt('atlasAdmin.PAGES.sahne.6.3', { a: SCORE.dir.replace('./', 'v2/'), b: SCORE.types.join(', ') }), view.tracks?.length ? rows(view.tracks.map(([id, found]) => [id, found ? txt('atlasAdmin.sahne.6.1', { found }) : txt('atlasAdmin.sahne.6.1.2'), !!found])) : null,
          acts('muzik', [txt('atlasAdmin.sahne.6.0'), () => { view.tracks = null; draw(); }], ...(view.tracks || []).filter(x => x[1]).map(([id]) => [txt('atlasAdmin.sahne.6.0.2', { id }), async () => { await audio.unlock(); music.play(id, 0.6); }]), [txt('atlasAdmin.sahne.6.0.3'), () => music.stop(0.3)]))
      ].filter(Boolean);
    },
    /* Görsel & Sahne Testi */
    gorsel: () => gallery.page(),
    /* Kanon özeti: baştan sona tek sayfa. Kayda bakmaz; üstteki düğme o bölüme kaydırır. */
    hikaye: () => [
      block(txt('atlasAdmin.PAGES.hikaye.0'), txt('atlasAdmin.PAGES.hikaye.0.2'), keys('h-bolum', txt('atlasAdmin.PAGES.hikaye.0.3'), KANON.map((c, i) => [i, c.ad]), i => drawer.reveal(`kanon-${KANON[i].id}`))), tale(KANON), acts('h-git', [txt('atlasAdmin.hikaye.2.0'), () => drawer.reveal()])
    ]
  };
  function draw() { const s = getSave(); drawer.show(view.tab, state(s), PAGES[view.tab](s), { wide: view.tab === 'hikaye' }); }

  return {
    open: () => show(),
    /* Geri tuşu: çekmece açıksa yalnızca o kapanır. */
    shut() { if (!drawer.isOpen()) return false; hide(); return true; },
    stop() { hide(); delete probe.before; delete probe.after; delete probe.kirik; delete probe.open; banner.hide(); air.remove(); drawer.remove(); }
  };
}
