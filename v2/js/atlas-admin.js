/* ============================================================================
 * atlas-admin.js — v2 Admin Modu: her ekrandan açılan çekmece. Kaydı yedekler ve geri döner; kahramanı, yolu, bayrakları ve bütün yükseltmeleri değiştirir; süren savaşa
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
import { KANON } from '../data/story/kanon.js';
import { createShow } from './atlas-show.js';
import { AMBIENCES } from './shell/ambience.js';
import { SCENE_SFX } from './shell/scene-sfx.js';
import { ask, line, switcher, toast, keyed } from './shell/ui.js';
import { FEATS, FEAT_IDS, GROUPS, hasFeat, scoreOf, setFeat } from './core/feats.js';
import { ADS, adLeft, resetAds } from './core/ads.js';
import { readWrist } from './core/wrist.js';
import { titleOf } from './core/showcase.js';
import { keeping, setKeeping } from './fitting.js';
import { createBanner } from './shell/speech.js';
import { acts, block, codeBox, copyText, createAir, createDrawer, entry, fold, keys, picks, purse, rows, saveFile, slider, stepper, tale } from './shell/atlas-admin.js';

const TABS = [['kayit', 'Kayıt'], ['kahraman', 'Kahraman'], ['yol', 'Yol'], ['guc', 'Güç'], ['savas', 'Savaş'], ['sonsuz', 'Çağ ve Çember'], ['sicil', 'Sicil ve Mağaza'], ['sahne', 'Sahne'], ['gorsel', 'Görsel'], ['hikaye', 'Hikâye']];
/* Sahne düğmeleri: [ad, art arda oynayacak sahneler, sahnenin sorulduğu bölüm] */
const REELS = [['500 • İhanet', ['ihanet500'], 500], ['501 • Sığınağın sönüşü', ['lobi501'], 501], ['750 • Giriş', ['yuzlesme750'], 750], ['750 • Kaçış', ['kacis750'], 750], ['1000 • Giriş', ['giris1000'], 1000], ['1000 • İkinci yüz', ['faz1000'], 1000], ['1000 • Karar', ['final1000'], 1000], ['1000 • Baştan sona', ['giris1000', 'faz1000', 'final1000'], 1000]];
const at = ms => new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), tr = n => n.toLocaleString('tr-TR');

/* getSave(): oynanan kayıt • own(): asıl kayıt; Test Modu açıkken ondan ayrıdır • testing(): Test Modu açık mı • amend(kayıt): yerine koyar ve yazar • restore(kayıt): Test Modu'nu da kapatarak yerine koyar
 * store: { read, write } yedeğin durduğu anahtar • probe: savaşa ve sayfalara giden müdahaleler (lobby.js) • onShift(açık): çekmece açıldı veya kapandı; geri tuşu önce onu kapatır • get, ready: müzik dosyası sorma yolu (music.js ile aynı) */
export function createAdmin({ getSave, own, testing, amend, restore, store, lobby, band, director, audio, ambience, music, feel, quality, probe, onShift, get, ready, log = () => {} }) {
  const vault = createVault({ ...store, now: Date.now }), shelf = createShelf(), set = freshMeddling(), banner = createBanner(), air = createAir(banner.node), open = new Set();
  const view = { tab: 'kayit', ilk: true, tam: false, oda: 0, atla: true, evre: 50, tracks: null, guclu: true };
  const gallery = createShow({ getSave, quality, audio, onDraw: () => draw() });
  let duyulan = null; // Admin'in çaldığı ortamdan önceki; çekmece kapanınca geri gelir
  let held = false; // savaşı çekmece durdurdu; kapanınca o sürdürür
  probe.before = w => before(w, set); probe.after = w => after(w, set);
  const drawer = createDrawer({ tabs: TABS, onOpen: () => show(), onShut: () => hide(), onTab(id) { if (id !== 'gorsel') gallery.stop(); view.tab = id; draw(); } });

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
    if (drawer.isOpen()) draw(); if (!quiet) toast(!home && inFight() ? `${text} Süren savaş eski takımla biter.` : text);
  }
  const move = (change, text) => apply(shelf(getSave(), change), text, true);
  function travel(n, fight) {
    const { ilk, tam } = view, base = shelf(getSave(), s => jump(s, n, { ilk })), next = tam ? maxAll(base) : base; view.oda = 0; log(`ışınlan: ${n}`);
    apply(next, `Bölüm ${n}, ${ilk ? 'ilk oynanış' : 'tekrar oynanış'}.`, !fight, fight); if (fight) { held = false; hide(false); lobby.enter(n); }
  }
  async function wipe() { if (!await ask('Kayıt temiz sıfırlansın mı?', 'Yol, takım, adın ve hikâye silinir, karakter seçimine dönülür. Önceki kaydın yedekte durur.', 'Evet, sıfırla')) return; hide(false); held = false; apply(resetSave(getSave(), Date.now()), 'Kayıt sıfırlandı.', true); }
  function rewind(which) { const s = vault.open(which); if (!s) return; held = false; restore(s); log(`yedeğe dönüldü: ${which}`); lobby.home(); draw(); toast(`Yedeğe dönüldü: bölüm ${s.enBolum}, ${tr(s.altin)} altın.`); }
  function load(text) { const x = readImport(text, Date.now()); if (x.hata) { toast(x.hata); return; } apply(x.save, x.onarildi ? 'Kayıt yüklendi, uymayan alanları onarıldı.' : 'Kayıt yüklendi.', true); }

  /* ==================== SAVAŞA KARIŞMAK ==================== */
  /* run(w): '' dönerse iş yapılamamıştır, çekmece açık kalır • true: sonucu savaşın kendisi gösterir • metin: kısa bir bildirim */
  function meddle(run) { const w = inFight(); if (!w) { toast('Önce bir savaşa gir.'); return; } const said = run(w); if (!said) return; if (said !== true) toast(said); held = false; hide(false); lobby.fight().resume(); }
  const boss = share => meddle(w => { const left = setBossLife(w, share); if (left < 0) { toast('Bu odada boss yok ya da henüz gelmedi.'); return ''; } return true; });
  function cheat(k, on) { set[k] = on; drawer.hot(set.olumsuz || set.tek); log(`${k}: ${on}`); }

  /* Bir çağın arenası: savaş o çağdaysa sürer, değilse çağın bir odasına girilir. id: hemen doğacak tehlike */
  function visitAge(cag, id = '') { const w = inFight(); set.tehlike = id; if (id && w && !w.plan.duel) { held = false; hide(false); lobby.fight().resume(); return; } travel((cag - 1) * 100 + 14, true); }
  function mute() { if (!duyulan) return; const was = duyulan; duyulan = null; ambience.play(was.istenen); ambience.hold(was.duruyor); }
  /* Çekmece savaşı durdurunca ortam da susar; deneme çalarken durdurma kalkar, kapanınca geri gelir. */
  async function breeze(id) { if (!feel.on('ses') || !feel.on('ortam')) { toast('Ses veya Ortam Sesleri kapalı.'); return; } if (!await audio.unlock()) { toast('Ses açılamadı, yeniden dokun.'); return; } duyulan ||= ambience.state(); ambience.hold(false); ambience.play(id); toast(`Ortam: ${id}`); }
  /* Çember: savaş sürüyorsa eski koşuyla bitmesin diye kapanır. */
  const ring = (next, text) => { if (!next) { toast('Taş zaten bu eşikte ya da Kül Mührün yetmiyor.'); return; } apply(next, text, true); };
  function toRing(n) { apply(toWave(getSave(), n, view.guclu), `Dalga ${n}.`, false, true); held = false; hide(false); lobby.circle(); }

  /* ==================== SAHNE, BANT, SÖZ, SES ==================== */
  function reel(roll, n) {
    if (lobby.busy()) { toast('Önce süren sahneyi bitir.'); return; }
    hide(false); film({ save: getSave(), hero: getSave().hikaye.seciliKarakter || 'alaz', director, roll, n, preview: view.atla, then: () => show(true) });
  }
  function cry(n, an) { hide(); const x = bossLine(getSave(), n, an); banner.show(x, x.ms); }
  /* Balon yalnızca sığınakta durur: başka sayfadaysak oraya dönülür. */
  function talk(cue) {
    const s = String(view.evre).startsWith('son-') ? setEnding(getSave(), view.evre.slice(4)) : jump(getSave(), view.evre); s.hikaye.sohbet.kalan = 0; const x = speak(s, cue); if (!x) { toast('Bu anda söz yok.'); return; }
    if (lobby.busy()) { toast('Önce süren sahneyi bitir.'); return; } held = false; hide(false); if (!lobby.say(x.lines)) { lobby.home(); setTimeout(() => lobby.say(x.lines), 300); }
  }
  async function hear(id) { if (!feel.on('ses')) { toast('Ses kapalı.'); return; } if (!await audio.unlock()) { toast('Ses açılamadı, yeniden dokun.'); return; } audio.play(id); }
  /* Dosya var mı? Olmayan dosyayı service worker sessizce karşılar; o yokken sormak konsola hata yazardı. */
  async function sound() {
    if (!ready()) { view.tracks = []; draw(); return; } const list = [];
    for (const id of [SCORE.betrayal, SCORE.throne]) { let found = ''; for (const type of SCORE.types) { try { const r = await get(`${SCORE.dir}${id}${type}`); if (r.ok && r.status !== 204) { found = `${type.slice(1)}, ${tr(Math.round((await r.arrayBuffer()).byteLength / 1024))} KB`; break; } } catch { /* ağ yok */ } } list.push([id, found]); }
    view.tracks = list; if (drawer.isOpen()) draw();
  }

  /* ==================== SAYFALAR ==================== */
  const next = s => s.kosu?.bolum || Math.min(OPEN, s.enBolum + 1);
  const state = s => `${namesOf(s).sen || 'Kahraman seçilmedi'} • sıradaki bölüm ${next(s)} • ${s.hikaye.kitap}. Kitap • ${LOBBY_LIST.find(([id]) => id === s.hikaye.lobiDurumu)[1]}${testing() ? ' • Test Modu: kaydedilmez' : ''}`;
  const PAGES = {
    kayit(s) {
      const { elle, oto } = vault.list(), code = codeBox('', load), slot = x => (x ? `${at(x.an)}, bölüm ${x.bolum}, ${tr(x.altin)} altın` : 'yok');
      return [
        block('Yedek', 'Admin\'in ilk değişikliğinden hemen önce asıl kaydın kendiliğinden yedeklenir. Dönülen yedek yerinde kalır.', rows([['Senin yedeğin', slot(elle), !!elle], ['Otomatik yedek', slot(oto), !!oto]]),
          acts('yedek', ['Mevcut Kaydı Yedekle', () => { const kept = vault.take(own()); draw(); toast(kept ? 'Kaydın yedeklendi.' : 'Cihaz yazdırmadı: yedek yalnızca bu sayfa açıkken durur.'); }, 'primary'], ['Yedeğe Geri Dön', () => rewind('elle'), 'primary', !elle], ['Otomatik Yedeğe Dön', () => rewind('oto'), '', !oto])),
        block('Kayıt metni', 'Metni sakla veya başka cihazda aç. Yüklenen kayıt oyunun onarımından geçer.', code.node,
          acts('metin', ['Dışa Aktar', async () => { const t = exportText(own()); code.put(t); toast(await copyText(t) ? 'Kayıt metni kopyalandı.' : 'Metin kutuda, elle kopyala.'); }], ['Dosya Olarak İndir', () => saveFile(`kua2-kayit-bolum${own().enBolum}.json`, exportText(own()))], ['Kutudakini İçe Aktar', () => load(code.text()), 'primary'])),
        block('Temiz sıfırla', 'Karakter seçimine döner. Önce otomatik yedek alınır.', acts('sifir', ['Temiz Sıfırla (Karakter Seçimine Dön)', wipe, 'danger'])),
        line('Admin yalnızca bu cihazdaki v2 kaydını değiştirir. v2 sunucuya, buluta veya sıralamaya hiçbir şey yazmaz.')
      ];
    },
    kahraman(s) {
      const { seciliKarakter: hero, oyuncuAdi, dna } = s.hikaye, w = inFight(), learn = next => { const live = w && retrain(w, next.hikaye.dna); apply(next, live ? 'Karşındaki Sevgili hemen uyarlandı.' : 'Savaş DNA\'sı değişti.'); };
      return [
        block('Kahraman', 'Kilidi yalnızca burası aşar. Yolun ve takımın aynı kalır.', picks('kim', 'Oynanan kahraman', Object.entries(HEROES).map(([id, h]) => [id, h.ad]), hero, id => id !== hero && apply(swapHero(getSave(), id), `Artık ${HEROES[id].ad} olarak oynuyorsun.`, true))),
        block('Oyuncunun adı', `Şimdi: ${namesOf(s).sen || '–'}`, entry('ad', 'Yeni ad', { value: oyuncuAdi, most: NAME.max, yes: 'Değiştir' }, t => { const x = rename(getSave(), t); if (x.hata) toast(x.hata); else apply(x.save, `Adın artık ${namesOf(x.save).sen}.`); }), acts('ad-sil', ['Adı Sıfırla', () => apply(rename(getSave(), '').save, 'Ad varsayılana döndü.'), '', !oyuncuAdi])),
        block('Savaş DNA\'sı', dna.ornek ? `${tr(dna.ornek)} bölümden öğrenildi. 750 en baskın alışkanlığa, 1000 en baskın ikisine göre hamle seçer.` : 'Henüz hiçbir şey öğrenilmedi.', ...HABIT_IDS.map(id => slider(`dna-${id}`, HABITS[id].ad, [HABITS[id].az, HABITS[id].cok], Math.round(dna[id] * 100), v => learn(setHabit(getSave(), id, v / 100)))),
          rows([[750, 1], [1000, 2]].map(([n, k]) => { const list = habitsOf(dna, k); return [`${n}`, list.map(h => HABITS[h.id].ad + (h.yon > 0 ? ' yüksek' : ' düşük')).join(', ') || 'uyarlanmaz', !!list.length]; })), habitLine(habitsOf(dna, 1)) && line(habitLine(habitsOf(dna, 1)), 'note'), acts('dna', ['DNA\'yı Sıfırla', () => learn(clearHabits(getSave()))]))
      ];
    },
    yol(s) {
      const f = flagsOf(s), flag = (k, ad, ne, on, run) => keyed(switcher(ad, ne, on, run), k), gate = n => picks(`gecit-${n}`, `Bölüm ${n}`, [['ilk', 'İlk kez oynanacak'], ['tekrar', 'Geçildi, tekrar']], f.gecildi[n] ? 'tekrar' : 'ilk', id => move(x => setGate(x, n, id === 'tekrar'), id === 'tekrar' ? `Bölüm ${n} geçilmiş sayılır.` : `Bölüm ${n} ilk kezmiş gibi oynanacak.`));
      return [
        block('Işınlan', '', entry('oda', 'Bölüm (1–1000)', { type: 'number', value: view.oda || next(s), most: OPEN, yes: 'Savaşa Gir' }, n => travel(Math.max(1, n), true)),
          keys('git', 'Hemen gir', SPOTS.map(n => [n, String(n)]), n => travel(n, true)),
          picks('kip', 'Nasıl', [[true, 'İlk oynanış'], [false, 'Tekrar oynanış']], view.ilk, v => { view.ilk = v; draw(); }), line(view.ilk ? 'Yol o bölümün kapısına kurulur; sahneleri ve finali yeniden yaşanır.' : 'Bölüm geçilmiş sayılır; sahne ve karar açılmaz.'),
          flag('tam', 'Takımı da tavanla', 'Güçler o bölümün izin verdiği en yükseğe çıkar.', view.tam, on => { view.tam = on; }), acts('yola', ['Yalnızca Yolu Ayarla, Sığınağa Dön', () => { const n = +document.querySelector('[data-k="oda"]').value; travel(Math.max(1, Math.min(OPEN, Math.floor(n) || next(s))), false); }])),
        block('500, 750 ve 1000', 'İlk kez seçilince yol o bölümün önüne döner. Kırpılan takım, yol ilerleyince geri gelir.', gate(500), gate(750), gate(1000)),
        block('Hikâye bayrakları', 'Bayraklar yolla birlikte yazılır: biri dönünce ona bağlı olanlar da döner.',
          picks('kitap', 'kitap', [[1, '1'], [2, '2']], f.kitap, n => move(x => setGate(x, 500, n === 2), `${n}. Kitap.`)),
          flag('b-ihanet', 'ihanetGecildi', 'Bölüm 500 geçildi.', f.ihanetGecildi, on => move(x => setGate(x, 500, on), 'ihanetGecildi değişti.')),
          f.kitap === 2 && flag('b-izlendi', 'İhanet sahnesi izlendi', 'Kapatınca sığınağa dönerken yeniden oynar.', f.ihanetIzlendi, on => apply(setSeen(getSave(), 'ihanet500', on), 'İhanet sahnesi değişti.', true)),
          f.kitap === 2 && flag('b-lobi', 'lobiDonusumuGoruldu', 'Kapatınca sığınağın sönüşü yeniden oynar.', f.lobiDonusumuGoruldu, on => apply(setSeen(getSave(), 'lobi501', on), 'lobiDonusumuGoruldu değişti.', true)),
          flag('b-yuz', 'ilkYuzlesmeGecildi', 'Bölüm 750 geçildi.', f.ilkYuzlesmeGecildi, on => move(x => setGate(x, 750, on), 'ilkYuzlesmeGecildi değişti.')),
          picks('final', 'finalSecimi', [[null, 'Yok'], ...ENDING_IDS.map(id => [id, ENDINGS[id].ad])], f.finalSecimi, id => move(x => setEnding(x, id), id ? `Final: ${ENDINGS[id].ad}.` : 'Final kaldırıldı.')),
          picks('lobi', 'lobiDurumu', LOBBY_LIST, f.lobiDurumu, id => move(x => setLobby(x, id), `Sığınak: ${LOBBY_LIST.find(([x]) => x === id)[1]}.`)))
      ];
    },
    guc(s) {
      const money = (para, ad) => { const put = n => apply(setPurse(getSave(), para, n), `${ad}: ${tr(Math.min(GOLD_CAP, n))}.`), have = () => getSave()[para]; return [purse(`para-${para}`, ad, s[para], [['+10.000', () => put(have() + 1e4)], ['+1.000.000', () => put(have() + 1e6)], ['Max', () => put(GOLD_CAP)], ['Sıfırla', () => put(0)]]), entry(`yaz-${para}`, 'Kesin değer', { type: 'number', value: s[para], most: GOLD_CAP, yes: 'Yaz' }, put)]; };
      return [
        block('Hazır profiller', 'Her şeyi o bölümün tavanına getirir; altın ve Kırık dolar.', acts('profil', ...Object.entries(PROFILES).map(([id, p]) => [`${p.ad} (Bölüm ${p.bolum})`, () => apply(profile(getSave(), id), `${p.ad} kuruldu.`, true), 'primary'])), acts('hepsi', ['Hepsini Aç ve Maxla', () => apply(maxAll(getSave()), 'Yolun izin verdiği her şey tavanda.')], ['Bütün Gücü Sıfırla', () => apply(strip(getSave()), 'Takım baştan başladı.')])),
        block('Altın ve Kırık', '', ...money('altin', 'Altın'), ...money('kirik', 'Kırık')),
        block('Yükseltmeler', 'Kademeler yolun izin verdiği yere kadar çıkar; Uyanış, Aşım ve Kırılım 2. Kitap ister.', ...LEVERS.map(g => fold(`kume-${g.id}`, g.ad, open.has(g.id), on => { if (on) open.add(g.id); else open.delete(g.id); draw(); }, () => [
          g.id === 'demirci' && acts('ocak', [`Bölümün Tavanı (${capOf(s.enBolum)})`, () => apply(g.rows.reduce((x, r) => pull(x, r.id, capOf(x.enBolum)), getSave()), 'Demirci bölümün tavanında.')], ['Son Seviye (110)', () => apply(g.rows.reduce((x, r) => pull(x, r.id, r.top), getSave()), 'Demirci son seviyede.')]),
          ...g.rows.map(r => stepper(r.id, r.ad, r.get(s), [bottom(s, r.id), ceiling(s, r.id), r.top], n => apply(pull(getSave(), r.id, n), `${r.ad}: ${Math.max(0, Math.min(r.top, n))}.`)))].filter(Boolean))))
      ];
    },
    savas(s) {
      const w = inFight(), no = !w, foe = w && bossIn(w), room = w?.plan.rooms[w.room].bolum;
      return [
        block('Süren savaş', w ? `${room ? `Bölüm ${room}` : `Oda ${w.room + 1}`}. Bir düğmeye basınca çekmece kapanır, savaş sürer.` : 'Açık savaş yok. Hileler şimdi açılabilir, sıradaki savaşta işler.', no ? acts('gir', [`Sıradaki Odaya Gir (Bölüm ${next(s)})`, () => { hide(false); lobby.enter(next(getSave())); }, 'primary']) : room ? acts('bastan', ['Odaya Yeni Takımla Baştan Gir', () => { held = false; hide(false); lobby.enter(room); }]) : null),
        block('Hileler', '', keyed(switcher('Ölümsüzlük', 'Darbe ve tuzak işlemez.', set.olumsuz, on => cheat('olumsuz', on)), 'h-olum'), keyed(switcher('Tek Vuruşta Öldür', 'Vurduğun rakip düşer; eşiği olan boss eşiğine iner.', set.tek, on => cheat('tek', on)), 'h-tek')),
        block('Bossun canı', w ? foe ? `Şimdi %${Math.round(foe.hp / foe.hpMax * 100)}${foe.floor > 0 ? `, eşiği %${Math.round(foe.floor / foe.hpMax * 100)}` : ''}.` : 'Bu odada boss yok ya da henüz gelmedi.' : '', acts('boss', ['%50 (1000: ikinci yüz)', () => boss(0.5), '', no], ['%30 (750: kaçış)', () => boss(0.3), '', no], ['%1 (son vuruş)', () => boss(0.01), '', no])),
        block('Kahraman', '', acts('dolum', ['Ultiyi Doldur', () => meddle(x => (fillUlti(x) || (toast('Ulti takılı değil: Güç sekmesinden aç ve tak.'), ''))), '', no], ['Pasifi Yükle', () => meddle(x => { const ad = chargePassive(x); if (!ad) toast('Bu savaşta kahramanın pasifi yok.'); return ad && `${ad} yüklü.`; }), '', no], ['Canı Doldur', () => meddle(x => { healUp(x); return 'Can dolu.'; }), '', no])),
        block('Oda', 'Yenilgi 1–499\'da ortağın kurtarışını, 501\'den sonra soğuk taşta uyanışı gösterir.', acts('oda', ['Odayı Anında Kazan', () => meddle(x => { set.kazan = { w: x, room: x.room }; return true; }), 'primary', no], ['Odayı Anında Kaybet', () => meddle(() => { set.kaybet = true; return true; }), 'danger', no]))
      ];
    },
    /* Görünen tavan, çağ arenaları ve Sonsuz Çember */
    sonsuz(s) {
      const cap = getVisibleProgressionCap(s), { kosu, tas, ...best } = s.sonsuz, w = inFight(), inRing = !!w?.plan.sonsuz;
      const tell = r => (r ? `${r.dalga}. dalga • ${formatBig(r.oz)} öz • ${formatBig(r.kul)} mühür • güç ${POWER_IDS.map(id => r.guc[id]).join('/')}` : 'yok');
      return [
        block('Aşamalı Görünürlük Önizleme', 'Oyunun görünen sonu. Tavanı doğuran yol kurulur, sığınağa dönülür.', keys('tavan', '', [[1, '500 tavanı'], [2, '1000 tavanı'], [3, 'Sonsuz Çember açık']], n => move(x => setCap(x, n), ['Görünen yol 500 bölüm.', 'Görünen yol 1000 bölüm.', 'Sonsuz Çember lobide.'][n - 1]), n => n === cap.kademe), rows([['Görünen son bölüm', String(cap.bolum), true], ['Görünen çağ', `1–${cap.cag}`, true], ['Sonsuz Çember', cap.sonsuz ? 'Görünür' : 'Gizli', cap.sonsuz]])),
        block('10 Çağ Arenası & Tehlike Testi', 'Arena: o çağın bir odasına girer. Tehlike: süren savaşta, savaş yoksa kendi çağında hemen doğar.', keys('cag', 'Arena', AGE_NAMES.map((ad, i) => [i + 1, `${i + 1}. ${ad}`]), n => visitAge(n)), keys('ozel', 'Özel odalar', [[500, '500 • Mühür'], [750, '750 • Kanlı Ay'], [1000, '1000 • Taht']], n => { view.ilk = false; travel(n, true); }),
          keys('tehlike', 'Tehlike', HAZARD_LIST, id => visitAge(HAZARD_LIST.find(x => x[0] === id)[2], id)), keys('ortam', 'Ortam sesi', Object.keys(AMBIENCES).map(id => [id, id === 'ocak' ? 'Sığınak: ocak' : id === 'tas' ? 'Sığınak: taş' : id === 'ayna' ? 'Ayna' : AGE_NAMES[id.slice(3) - 1]]), breeze), acts('ortam-dur', ['Ortamı Durdur', () => { mute(); if (!w) ambience.stop(); }])),
        block('Sonsuz Çember Testi', endlessOpen(s) ? 'Sonsuz Çember açık.' : 'Kapalı: herhangi bir düğme 1000\'in kilidini aşar.', picks('yeten', 'Işınlanınca', [[true, 'Dalgaya yeten güçle'], [false, 'Sıfır güçle']], view.guclu, v => { view.guclu = v; draw(); }), keys('dalga', 'Dalgaya git', WAVES.map(n => [n, String(n)]), toRing), entry('dalga-no', 'Başka bir dalga', { type: 'number', value: (kosu?.dalga || 0) + 1, most: 1e5, yes: 'Çembere Gir' }, n => toRing(Math.max(1, n))),
          acts('oz', ['+1.000 Öz', () => ring(grant(getSave(), 1e3, 0), 'Öz eklendi.')], ['+1 Milyar Öz', () => ring(grant(getSave(), 1e9, 0), 'Öz eklendi.')], ['+10 Kül Mührü', () => ring(grant(getSave(), 0, 10), 'Mühür eklendi.')])),
        block('Mühür Taşı', `Güç sırası: ${POWER_IDS.map(id => POWERS[id].ad).join(' / ')}`, rows([['Süren koşu', tell(kosu), !!kosu], ['Mühür Taşı', tell(tas), !!tas], ['En yüksek dalga', formatBig(best.sonsuzEnYuksekDalga), true], ['Sonsuz Boss', formatBig(best.sonsuzBoss), true], ['Taş çakmadan', formatBig(best.muhurTasiCakmadanEnYuksekDalga), true]]),
          acts('tas', ['Taşı Son Eşiğe Çak', () => ring(plantStone(getSave()), 'Mühür Taşı çakıldı.')], [tas ? 'Öl: Taşa Dön' : 'Öl: Sıfıra Düş', () => { if (inRing) { meddle(() => { set.kaybet = true; return true; }); return; } const next = dropRun(getSave()); ring(next, next.sonsuz.kosu ? `Taştaki ana dönüldü: ${next.sonsuz.kosu.dalga}. dalga.` : 'Taş yoktu: 1. dalga, sıfır güç.'); }, 'danger'], ['Taşı Kır', () => ring(smashStone(getSave()), 'Taş kırıldı.'), '', !tas && !kosu]))
      ];
    },
    /* Karne, başarımlar, ödüllü reklam ve Mağaza provası */
    sicil(s) {
      const w = readWrist(s), feat = (id, on) => tweak(getSave(), x => setFeat(x, id, on)), many = on => tweak(getSave(), x => FEAT_IDS.forEach(id => setFeat(x, id, on))), band1 = id => { hide(); band.push([{ ad: FEATS[id].ad, puan: FEATS[id].puan, unvan: FEATS[id].unvan?.[1] || '' }]); }, left = ['gorev', 'ocak', 'kivilcim'];
      return [
        block('Bilek Karnesi', w.hazir ? `Tarz: ${w.ad}. Kaydırıcılar Kahraman sekmesinde.` : w.soz, acts('karne', ['Karneyi Aç', () => { hide(false); held = false; lobby.profile('karne'); }, 'primary'], ['Profili Aç', () => { hide(false); held = false; lobby.profile('kart'); }])),
        block('Başarımlar ve unvanlar', `${s.sicil.acik.length} / ${FEAT_IDS.length} açık, ${scoreOf(s)} puan. Takılı unvan: ${titleOf(s)}. Açılan başarım unvanını da verir. Koşulu zaten dolmuş olan, kapatılsa da sıradaki kayıtta yeniden açılır.`,
          acts('basarim', ['Hepsini Aç', () => apply(many(true), 'Bütün başarımlar açık.')], ['Hepsini Kapat', () => apply(many(false), 'Başarımlar kapandı.')]),
          ...Object.entries(GROUPS).map(([g, x]) => fold(`grup-${g}`, x.ad, open.has(`grup-${g}`), on => { if (on) open.add(`grup-${g}`); else open.delete(`grup-${g}`); draw(); }, () => [keys(`b-${g}`, 'Dokun: aç veya kapat', FEAT_IDS.filter(id => FEATS[id].grup === g).map(id => [id, `${FEATS[id].ad}${FEATS[id].unvan ? ` (${FEATS[id].unvan[1]})` : ''}`]), id => { const on = !hasFeat(getSave(), id); apply(feat(id, on), `${FEATS[id].ad} ${on ? 'açıldı' : 'kapandı'}.`); }, id => hasFeat(getSave(), id))]))),
        block('Bildirim bandı', 'Çekmece kapanır, bant 2,8 saniye görünür. Kayda bir şey yazılmaz.', acts('bant', ['Bandı Göster', () => band1('lekesiz1'), 'primary'], ['Unvanlı Bant', () => band1(FEAT_IDS.find(id => FEATS[id].unvan))], ['Üç Bant Art Arda', () => { hide(); band.push(FEAT_IDS.slice(0, 3).map(id => ({ ad: FEATS[id].ad, puan: FEATS[id].puan, unvan: '' }))); }])),
        block('Ödüllü reklam', 'Test Modu: gerçek reklam ağı bağlı değildir.', keyed(switcher('Reklamları Kaldır Simülasyonu', 'Ödüllü düğmeler beklemeden verir; günlük haklar aynı kalır.', s.reklam.kaldir, on => apply(tweak(getSave(), x => { x.reklam.kaldir = on; }), on ? 'Reklamlar kaldırılmış sayılıyor.' : 'Reklam önizlemesi yeniden açık.')), 'r-kaldir'),
          rows(left.map(id => [ADS[id].ad, `${adLeft(s, id)} / ${ADS[id].gunde} hak`, adLeft(s, id) > 0])), acts('reklam', ['Günlük Limitleri Sıfırla', () => apply(tweak(getSave(), resetAds), 'Günlük haklar ve ikinci şans yenilendi.')])),
        block('Mağaza provası', 'Açıkken Canlı Önizle ile denenen iz, zırh, kılıç, tema ve çerçeve sığınakta, savaşta ve profilde de kalır. Kayda yazılmaz.', keyed(switcher('Denediğim üstümde kalsın', 'Kapatınca kendi görünüşüne dönersin.', keeping(), on => { setKeeping(on); lobby.refresh(); }), 'm-prova'), acts('magaza', ['Mağazayı Aç', () => { hide(false); held = false; lobby.market(); }, 'primary']))
      ];
    },
    sahne(s) {
      const forced = probe.kirik ||= {}, shards = shardsOf(s, forced), put = on => { for (const x of shards) forced[x.id] = on; lobby.refresh(); draw(); }, spots = BANNER_AT.map(n => [n, String(n)]);
      if (view.tracks === null) { view.tracks = undefined; sound(); }
      return [
        lobby.busy() && block('Süren sahne', 'Çekmece açıkken bekler.', acts('atla', ['Sahneyi Atla', () => { hide(false); lobby.skip(); }, 'primary'])),
        block('Sahneler', 'Kaydın bir kopyasıyla oynar: hiçbir şey görülmüş veya seçilmiş sayılmaz.', picks('izle', 'İzleyiş', [[true, 'Önizleme / Tekrar (Atla açık)'], [false, 'İlk izleyiş (Atla gizli)']], view.atla, v => { view.atla = v; draw(); }),
          keys('film', '', REELS.map(([ad], i) => [i, ad]), i => reel(REELS[i][1], REELS[i][2])), keys('son', 'Final kapanışları', ENDING_IDS.map(id => [id, scriptOf(s, `son-${id}`).title || ENDINGS[id].ad]), id => reel([`son-${id}`], OPEN))),
        block('Anı Kırıkları', 'Yalnızca bu oturumda açılır veya kilitlenir; kayıt yoldan okumayı sürdürür.', keys('kirik', '', shards.map(x => [x.id, `Bölüm ${x.bolum}`]), id => { forced[id] = !shards.find(x => x.id === id).open; lobby.refresh(); draw(); }, id => shards.find(x => x.id === id).open), acts('kirik', ['Hepsini Aç', () => put(true)], ['Hepsini Kilitle', () => put(false)], ['Yola Bırak', () => { for (const k of Object.keys(forced)) delete forced[k]; lobby.refresh(); draw(); }])),
        block('Boss bantları', 'Açık ekranın üstünde akar, savaşı durdurmaz.', keys('bant-g', 'Giriş', spots, n => cry(n, 'entry')), keys('bant-s', 'Son söz', spots, n => cry(n, 'defeat'))),
        block('Sığınak sözleri', 'Balon sığınakta çıkar.', picks('evre', 'Evre', [...STAGES, ...ENDING_IDS.map(id => [`son-${id}`, `Final: ${ENDINGS[id].ad}`])], view.evre, v => { view.evre = v; draw(); }), keys('soz', 'An', CUES, talk)),
        block('Sahne sesleri', '', keyed(switcher('Ses', '', feel.on('ses'), on => { feel.set('ses', on); }), 'ses'), keys('sfx', '', Object.keys(SCENE_SFX).map(id => [id, id.replaceAll('_', ' ')]), hear)),
        block('Müzik dosyaları', view.tracks?.length === 0 ? 'Sorulamadı: sayfayı bir kez yenile, önbellek görevlisi devreye girince yeniden bak.' : `${SCORE.dir.replace('./', 'v2/')} klasöründe ${SCORE.types.join(', ')} aranır. Eksikse yerini üretilen sesler tutar.`, view.tracks?.length ? rows(view.tracks.map(([id, found]) => [id, found ? `Var: ${found}` : 'Eksik', !!found])) : null,
          acts('muzik', ['Yeniden Bak', () => { view.tracks = null; draw(); }], ...(view.tracks || []).filter(x => x[1]).map(([id]) => [`Dinle: ${id}`, async () => { await audio.unlock(); music.play(id, 0.6); }]), ['Durdur', () => music.stop(0.3)]))
      ].filter(Boolean);
    },
    /* Görsel & Sahne Testi */
    gorsel: () => gallery.page(),
    /* Kanon özeti: baştan sona tek sayfa. Kayda bakmaz; üstteki düğme o bölüme kaydırır. */
    hikaye: () => [
      block('Kanon Hikâye Özeti', 'Bütün hikâye, yaşanış sırasıyla. Okumak hiçbir şeyi açmaz.', keys('h-bolum', 'Bölümler', KANON.map((c, i) => [i, c.ad]), i => drawer.reveal(`kanon-${KANON[i].id}`))), tale(KANON), acts('h-git', ['Başa Dön', () => drawer.reveal()])
    ]
  };
  function draw() { const s = getSave(); drawer.show(view.tab, state(s), PAGES[view.tab](s), { wide: view.tab === 'hikaye' }); }

  return {
    /* Geri tuşu: çekmece açıksa yalnızca o kapanır. */
    shut() { if (!drawer.isOpen()) return false; hide(); return true; },
    stop() { hide(); delete probe.before; delete probe.after; delete probe.kirik; banner.hide(); air.remove(); drawer.remove(); }
  };
}
