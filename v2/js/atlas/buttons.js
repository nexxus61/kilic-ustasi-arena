/* ============================================================================
 * buttons.js — Oyundaki her düğme: nerede durur, basınca hangi işlevler hangi sırayla çalışır, ne değişir.
 * Zincirin halkaları gerçek çağrılardır; tests/v2.motor.test.mjs kaynak kodla karşılaştırır. Denemeler kaydın kopyasında yapılır.
 * ==========================================================================*/
import { ACT, OPEN, actOf, lastAct } from '../core/road.js';
import { PARTS, STAMP_AT, WEIGHTS, priceOf, setStamp, setWeight, spentOn, takeApart, upgrade } from '../core/forge.js';
import { COST, forgeEmber, setEmber } from '../core/embers.js';
import { THRONE, chooseEnding, chooseHero, crossGate, freshStory, namesOf } from '../core/story.js';
import { awaken } from '../core/awaken.js';
import { GATES, MASTERY, givePoint, pointsLeft, setRule, spentPoints, takeBack } from '../core/mastery.js';
import { ELEMENTS, setRune } from '../core/runes.js';
import { CHARMS, setCharm } from '../core/charms.js';
import { RANK, ULTIS, raiseUlti, setUlti } from '../core/ulti.js';
import { buy } from '../core/unlock.js';
import { gearOf } from '../core/gear.js';
import { resetSave } from '../core/save.js';
import { TIERS, shardsFor, winDuel } from '../core/duel.js';
import { TASKS, collectDaily, rollDaily } from '../core/daily.js';
import { SHELVES, buyPiece, titleOf, wearPiece } from '../core/showcase.js';
import { COSTUMES, raiseCostume, wearCostume } from '../core/costumes.js';

const copy = s => JSON.parse(JSON.stringify(s)), firstOf = act => (act - 1) * ACT + 1;
/* Denemenin yapılabildiği bir kopya: gereken altın, bölüm veya puan yoksa eklenir. */
const rich = (s, bolum = 20) => { const c = copy(s); c.enBolum = Math.max(c.enBolum, bolum); c.altin = Math.max(c.altin, 500); return c; };
/* Güç sayfaları: yolu bitmiş, altını olan, hiçbir şeyi takılı olmayan kopya. Kırığı her basamağa yeter. */
const bare = s => { const c = rich(s, OPEN), empty = resetSave(c); return Object.assign(c, { runler: empty.runler, tilsim: empty.tilsim, ulti: empty.ulti, kostum: empty.kostum, vitrin: empty.vitrin, kirik: Math.max(c.kirik, 60) }); };
/* Yasak Ocak: bütün yolu bitmiş, hiçbir parçası kırılmamış kopya. */
const smithy = s => { const c = rich(s, OPEN); c.kirilim = resetSave(c).kirilim; c.altin = Math.max(c.altin, COST.altin[0]); crossGate(c); return c; };
/* Uyanış: 500'ü geçmiş, bedeli yeten, istenen şeyi açılmış kopya. */
const woken = s => { const c = bare(s); c.enBolum = OPEN; crossGate(c); Object.assign(c, { altin: 1e5, kirik: 200 }); raiseCostume(c, 'gece'); wearCostume(c, 'gece'); buy(c, ELEMENTS.kor, 'kor', c.runler.acik); setRune(c, 0, 'kor'); setUlti(c, 'firtina'); return c; };
const go = (from, to) => () => ({ ad: 'Ekran', once: from, sonra: to });
const flip = (ad, once = 'Açık', sonra = 'Kapalı') => () => ({ ad, once, sonra });

/* zincir: ilk bölüm düğmeyi kuran ve çizen, sonrası basınca çalışan işlevler. Savaşta basış saklanır, savaş kendi adımında okur.
 * tur: düğmenin görünüşü • yer: ekranda kaçıncı sırada • dene(kayıt): ne değişir • an: savaştaki canlı düğme */
export const SCREENS = Object.freeze([
  {
    id: 'savas', ad: 'Savaş', ico: 'kilic', canli: true, dugme: [
      { id: 'yuru', ad: 'Yürü', ico: 'yon', tur: 'stick', ne: 'Parmağın değdiği yerde yön çubuğu doğar.', zincir: 'fight.startFight fight-screen.showFight input.bindStick | fight.frame battle.step hero.stepHero input.move | scene.draw camera.follow' },
      { id: 'vur', ad: 'VUR', ico: 'kilic', tur: 'act', ne: 'Basış saklanır, kılıç boşa çıkınca savrulur.', zincir: 'input.bindButton input.press | fight.frame battle.step hero.stepHero input.consume hero.startSwing hero.pickTarget | hero.sweep combat.hitEnemy combat.tell | fight.react reactions.soundOf audio.play' },
      { id: 'atil', ad: 'ATIL', ico: 'atil', tur: 'act', ne: 'Yönün neresiyse oraya; darbe anındaysa kusursuz sayılır.', zincir: 'input.bindButton input.press | fight.frame battle.step hero.stepHero input.consume hero.startDash | hero.dashed | combat.strikeHero combat.perfect combat.tell | fight.react scene.react' },
      { id: 'don', ad: 'DÖN', ico: 'don', tur: 'act', ne: 'Kısa bir hazırlıktan sonra kılıç tam tur döner.', zincir: 'input.bindButton input.press | fight.frame battle.step hero.stepHero input.consume hero.startSpin | hero.spinning | hero.sweep combat.hitEnemy combat.stagger | fight.react scene.react reactions.shakeOf' },
      { id: 'ulti', ad: 'ULTİ', ico: 'ulti', tur: 'act', ne: 'Dolunca parlar. Kısa ve okunur bir hazırlıktan sonra işini yapar.', zincir: 'input.bindButton input.press | fight.frame battle.step hero.stepHero input.consume hero.startUlti hero.pickTarget | ulti.stepUlti ulti.yargi ulti.strike combat.hitEnemy combat.tell | fight.react scene.react reactions.soundOf audio.play' },
      { id: 'dur', ad: 'Duraklat', ico: 'dur', tur: 'tool', ne: 'Savaş durur, canın ve yerin yazılır.', zincir: 'fight.startFight fight-screen.showFight | fight.pause fight.halt lobby.onPause save.leaveRoom main.persist store.save | fight-screen.paused', dene: flip('Savaş', 'Sürüyor', 'Durdu') }
    ]
  },
  {
    id: 'pencere', ad: 'Pencereler', ico: 'dur', dugme: [
      { id: 'basla', ad: 'Savaşa Başla', ico: 'kilic', tur: 'primary', yer: 0, ne: 'Yeni rakibin kartı. Rakip "tanıtıldı" sayılır.', zincir: 'fight.introduce fight-screen.meet | fight.onStart lobby.onMeet main.persist fight.run fight.frame', dene: () => ({ ad: 'Bu rakibin kartı', once: 'Yeni', sonra: 'Tanıtıldı' }) },
      { id: 'devam', ad: 'Devam Et', ico: 'oyna', tur: 'primary', yer: 1, ne: 'Kaldığı adımdan sürer; biriken basışlar silinir.', zincir: 'fight.pause fight-screen.paused | fight.resume fight-screen.close input.clear fight.run fight.frame', dene: flip('Savaş', 'Durdu', 'Sürüyor') },
      { id: 'bastan', ad: 'Baştan Başla', ico: 'yenile', tur: 'btn', yer: 2, ne: 'Yalnızca antrenmanda: aynı odalar yeni tohumla kurulur.', zincir: 'fight.pause fight-screen.paused | fight.again fight.begin battle.createBattle battle.enterRoom', dene: flip('Oda', '3', '1') },
      { id: 'cik', ad: 'Menüye Dön', ico: '', tur: 'btn', yer: 2, ne: 'Yolda çıkarsan aynı odaya şimdiki canınla dönersin.', zincir: 'lobby.playRoad fight.startFight | fight.pause fight-screen.paused | fight.leave fight.stop fight-screen.leave | lobby.open home-screen.showHome', dene: go('Savaş', 'Ana menü') },
      { id: 'sonraki', ad: 'Sonraki Perde', ico: 'kilic', tur: 'primary', yer: 3, ne: 'Zaferden sonra, takımın yeniden okunarak. 500\'ün ardında önce Büyük Kapı sorulur.', zincir: 'fight.finish fight.verdict lobby.playRoad.onResult fight-screen.result | fight.again fight.begin lobby.setup road.actPlan lobby.geared gear.gearOf', dene: s => { const a = Math.min(OPEN / ACT - 1, lastAct(s.enBolum)); return { ad: 'Perde', once: a, sonra: a + 1 }; } },
      { id: 'yeniden', ad: 'Yeniden Dene', ico: 'yenile', tur: 'btn', yer: 4, ne: 'Yenilgiden sonra perdenin ilk odasından, tam canla.', zincir: 'fight.finish fight.verdict lobby.playRoad.onResult fight-screen.result | fight.again fight.begin lobby.setup | fight.begin battle.createBattle hero.createHero', dene: () => ({ ad: 'Canın', once: '%0', sonra: '%100' }) },
      { id: 'sonuc-demirci', ad: 'Demirci', ico: 'ors', tur: 'btn', yer: 4, ne: 'Sonuç ekranından doğruca örse.', zincir: 'fight.finish fight.verdict lobby.playRoad.onResult fight-screen.result | fight.leave fight.stop | workshop.openForge workshop.openForge.show', dene: go('Sonuç', 'Demirci') }
    ]
  },
  {
    id: 'menu', ad: 'Ana menü', ico: 'yol', dugme: [
      { id: 'rehber', ad: 'Nasıl Oynanır', ico: 'kitap', tur: 'tool', yer: 0, ne: 'Karşılaştığın rakipler canlı sahnede durur.', zincir: 'lobby.open home-screen.showHome | lobby.openGuide side-screens.showGuide lore.moveTexts practice.portrait lobby.visit practice.runMeeting', dene: go('Ana menü', 'Nasıl Oynanır') },
      { id: 'donguler', ad: 'Kayıp Döngüler', ico: 'dongu', tur: 'tool', yer: 0, ne: 'Anı kırıkları ve izlenmiş sahneler. Yalnızca okur, kayda yazmaz.', zincir: 'lobby.open home-screen.showHome | loops.open loops-screen.showLoops loops.show loops-screen.show lines.shardsOf lines.replaysOf', dene: go('Ana menü', 'Kayıp Döngüler') },
      { id: 'ses', ad: 'Ses', ico: 'ses', tur: 'tool', yer: 0, ne: 'Bu cihazın tercihidir, kayda girmez.', zincir: 'lobby.open home-screen.showHome | feel.set store.set audio.mute | home-screen.sound', dene: flip('Ses') },
      { id: 'ayar', ad: 'Ayarlar', ico: 'ayar', tur: 'tool', yer: 0, ne: 'Ayar sayfası kendi canlı sahnesiyle açılır.', zincir: 'main.startShell lobby.createLobby lobby.open home-screen.showHome | main.openSettingsPage settings.openSettings side-screens.showSettings practice.runHall', dene: go('Ana menü', 'Ayarlar') },
      { id: 'yer', ad: 'Perde levhası', ico: 'yol', tur: 'where', yer: 1, ne: 'Yolun neresinde olduğun; dokununca Bölümler açılır.', zincir: 'lobby.open.show home-screen.show | lobby.openRoad lobby.place road-screen.showRoad lobby.openRoad.show', dene: go('Ana menü', 'Bölümler') },
      { id: 'gir', ad: 'Savaşa Gir', ico: 'kilic', tur: 'enter', yer: 2, ne: 'Yarıda kalan oda varsa oradan, yoksa perdenin başından.', zincir: 'lobby.open.show home-screen.show | lobby.onward lobby.playRoad lobby.away fight.startFight fight.begin lobby.setup road.actPlan | battle.createBattle | fight.run fight.frame', dene: s => ({ ad: 'Gireceğin bölüm', once: 'Menü', sonra: `Bölüm ${s.kosu ? s.kosu.bolum : firstOf(lastAct(s.enBolum))}` }) },
      { id: 'bolumler', ad: 'Bölümler', ico: 'yol', tur: 'door', yer: 3, ne: 'On perdenin listesi.', zincir: 'lobby.open.show home-screen.show | lobby.openRoad road-screen.showRoad lobby.visit lobby.openRoad.show', dene: go('Ana menü', 'Bölümler') },
      { id: 'demirci', ad: 'Demirci', ico: 'ors', tur: 'door', yer: 3, ne: 'Kaç parçayı dövebileceğin düğmenin köşesinde yazar.', zincir: 'lobby.open.show home-screen.show | workshop.openForge forge-screen.showForge practice.runAnvil workshop.openForge.show', dene: go('Ana menü', 'Demirci') },
      { id: 'ustalik', ad: 'Ustalık', ico: 'usta', tur: 'door', yer: 3, ne: 'Seçim bekleyen hamle öne gelir.', zincir: 'lobby.open.show home-screen.show | workshop.openMastery workshop.waits mastery-screen.showMastery practice.runDemo workshop.openMastery.show', dene: go('Ana menü', 'Ustalık') },
      { id: 'runler', ad: 'Rünler', ico: 'run', tur: 'door', yer: 3, ne: 'Boş yuvan veya alabileceğin element varsa işaret durur.', zincir: 'lobby.open.show home-screen.show | arsenal.openRunes rune-screen.showRunes practice.runRune arsenal.show', dene: go('Ana menü', 'Rünler') },
      { id: 'tilsimlar', ad: 'Tılsım ve Ulti', ico: 'tilsim', tur: 'door', yer: 3, ne: 'Dayanma ve ulti tek sayfadadır, iki sekmeyle ayrılır.', zincir: 'lobby.open.show home-screen.show | arsenal.openBoons boon-screen.showBoons practice.runBoon arsenal.draw', dene: go('Ana menü', 'Tılsım ve Ulti') },
      { id: 'yemin', ad: 'Yemini Mühürle ve Başla', ico: 'kilic', tur: 'primary', yer: 1, ne: 'Oyunun ilk ekranında bir kez: kahramanın ve adın yazılır, dövüş stilin ona döner.', zincir: 'lobby.open scenes.choose refuge.heroFace scene-screen.showOpening | scene-screen.start scene-screen.judge scenes.check story.nameClash | scenes.onStart story.chooseHero scenes.seen story.seeScene', dene(s) { const c = bare(s); c.hikaye = freshStory(); const read = () => namesOf(c).sen || 'Seçilmedi', once = read(); chooseHero(c, 'sera'); return { ad: 'Kahramanın', once, sonra: read() }; } },
      { id: 'sahne-atla', ad: 'Atla', ico: '', tur: 'btn', yer: 1, ne: 'Büyük sahnelerde yalnızca yeniden izlerken çıkar: ilk izleyişte yanlışlıkla kaçırılmaz.', zincir: 'loops.open loops.show | scenes.replay director.play stage-screen.showStage | director.skip timeline.skip timeline.finish director.onEnd director.close stage-screen.close', dene: go('Sahne', 'Kayıp Döngüler') },
      { id: 'gorevler', ad: 'Günlük Görevler', ico: 'gorev', tur: 'where', yer: 1, ne: 'Şerit günün üç görevini gösterir; dokununca sayfası açılır.', zincir: 'lobby.open.show quests.strip quest-screen.questStrip home-screen.show | quests.open quest-screen.showQuests quests.show quests.turn', dene: go('Ana menü', 'Günlük Görevler') },
      { id: 'kostumler', ad: 'Kostümler', ico: 'kostum', tur: 'door', yer: 3, ne: 'Kırığın bir kostüme yetiyorsa işaret durur.', zincir: 'lobby.open.show home-screen.show | wardrobe.open wardrobe-screen.showWardrobe practice.runGuise wardrobe.show', dene: go('Ana menü', 'Kostümler') },
      { id: 'duello', ad: 'Ayna Düellosu', ico: 'ayna', tur: 'door', yer: 3, ne: 'Dövüşebileceğin yeni kademe varsa işaret durur.', zincir: 'lobby.open.show home-screen.show | duel-room.open duel.rollDuel duel-screen.showDuel practice.runMeeting duel-room.show', dene: go('Ana menü', 'Ayna Düellosu') },
      { id: 'vitrin', ad: 'Vitrin', ico: 'vitrin', tur: 'door', yer: 3, ne: 'Yalnızca görünüştür; bu yüzden işaretle çağırmaz.', zincir: 'lobby.open.show home-screen.show | showroom.open showcase-screen.showShowcase practice.runStyle showroom.show', dene: go('Ana menü', 'Vitrin') },
      { id: 'antrenman', ad: 'Antrenman', ico: 'hedef', tur: 'door', yer: 3, ne: 'Takımın işlemez, altın verilmez.', zincir: 'lobby.open.show home-screen.show | lobby.openTraining side-screens.showTraining practice.portrait lobby.visit', dene: go('Ana menü', 'Antrenman') }
    ]
  },
  {
    id: 'yol', ad: 'Bölümler', ico: 'yol', dugme: [
      { id: 'geri', ad: 'Menüye Dön', ico: 'geri', tur: 'tool', yer: 0, ne: 'Her alt sayfada aynıdır. Esc ve telefonun geri tuşu da buraya çıkar.', zincir: 'lobby.openRoad road-screen.showRoad ui.page | lobby.open home-screen.showHome lobby.visit refuge.runSanctuary | lobby.chat lines.speak', dene: go('Bölümler', 'Ana menü') },
      { id: 'perde', ad: 'Perde 1', ico: 'yol', tur: 'where', yer: 1, ne: 'Dokunulan perdenin ayrıntısı açılır.', zincir: 'lobby.openRoad.show road-screen.show | lobby.openRoad.show road.lastAct road.actGold | road-screen.show road-screen.detail', dene: () => ({ ad: 'Açık ayrıntı', once: 'Perde 2', sonra: 'Perde 1' }) },
      { id: 'perde-gir', ad: 'Savaşa Gir', ico: 'kilic', tur: 'primary', yer: 2, ne: 'Yarıda kalan koşu varsa önce sorar.', zincir: 'lobby.openRoad.show road-screen.show road-screen.detail | lobby.fresh ui.ask lobby.playRoad fight.startFight', dene: s => ({ ad: 'Yarıda kalan yer', once: s.kosu ? `Bölüm ${s.kosu.bolum}` : 'Yok', sonra: 'Perdenin başı' }) },
      { id: 'perde-devam', ad: 'Devam Et', ico: 'kilic', tur: 'primary', yer: 3, ne: 'Aynı odaya, çıktığın canla.', zincir: 'lobby.openRoad.show road-screen.show road-screen.detail | lobby.playRoad fight.startFight fight.begin lobby.setup road.actPlan road.roomPlan', dene: s => ({ ad: 'Başladığın can', once: 'Menü', sonra: `%${Math.round((s.kosu?.can ?? 1) * 100)}` }) },
      { id: 'son-muhur', ad: 'Son Mühür', ico: 'kirik', tur: 'primary', yer: 3, ne: 'Taht\'tan sonra çıkar: dört yoldan biri bir kez seçilir ve kalıcı yazılır.', zincir: 'lobby.openSeal scenes.finale director.play stage-screen.showStage | director.onEnd stage-screen.choose | scenes.seal ui.ask | scenes.seal story.chooseEnding main.persist | showroom.open showroom.show lines.sealShelf', dene(s) { const c = bare(s); c.enBolum = THRONE; crossGate(c); c.hikaye.finalSecimi = null; const read = () => c.hikaye.finalSecimi || 'Bekliyor', once = read(); chooseEnding(c, 'reddet'); return { ad: 'Final', once, sonra: read() }; } },
      { id: 'perde-bastan', ad: 'Perdeye Baştan Başla', ico: '', tur: 'btn', yer: 4, ne: 'Kaldığın yeri siler; altın, Demirci ve ustalık kalır.', zincir: 'lobby.openRoad.show road-screen.show road-screen.detail | lobby.fresh ui.ask lobby.playRoad', dene: s => { const n = s.kosu?.bolum || 5; return { ad: 'Başladığın bölüm', once: n, sonra: n === firstOf(actOf(n)) ? 'Baştan' : firstOf(actOf(n)) }; } }
    ]
  },
  {
    id: 'ors', ad: 'Demirci', ico: 'ors', dugme: [
      ...Object.entries(PARTS).map(([p, x]) => ({
        id: `dov-${p}`, ad: `Döv: ${x.ad}`, ico: p, tur: 'primary', yer: 0, ne: x.ne, zincir: 'workshop.openForge.show forge-screen.show forge-screen.part | forge.upgrade forge.blocked forge.priceOf | workshop.openForge.show.change main.persist audio.play',
        dene(s) { const c = rich(s); c.demirci.seviye[p] = Math.min(4, c.demirci.seviye[p]); const n = c.demirci.seviye[p], price = priceOf(n); upgrade(c, p); return { ad: `${x.ad} (${price} altın)`, once: x.etki(n), sonra: x.etki(c.demirci.seviye[p]) }; }
      })),
      { id: 'damga', ad: 'Damga seç', ico: 'agiz', tur: 'seg', yer: 1, ne: `Parça ${STAMP_AT}. seviyeye gelince iki damgadan biri. Bedava değişir.`, zincir: 'workshop.openForge.show forge-screen.show forge-screen.part | forge.setStamp | workshop.openForge.show.change main.persist store.save', dene(s) { const c = rich(s); c.demirci.seviye.namlu = STAMP_AT; c.demirci.damga.namlu = ''; const once = gearOf(c).swing[0].reach; setStamp(c, 'namlu', 'uzun'); return { ad: 'Uzun Namlu: menzil', once, sonra: gearOf(c).swing[0].reach }; } },
      ...Object.entries(WEIGHTS).map(([id, x]) => ({
        id: `agirlik-${id}`, ad: x.ad, ico: 'terazi', tur: 'seg', yer: 2, ne: x.ne, zincir: 'workshop.openForge.show forge-screen.show | forge.setWeight | workshop.openForge.show.change main.persist | workshop.openForge.show gear.gearOf gear.plainOf forge.kitOf',
        dene(s) { const c = copy(s); c.demirci.agirlik = id === 'denge' ? 'agir' : 'denge'; const once = gearOf(c).swing[0].dmg; setWeight(c, id); return { ad: '1. savuruş', once, sonra: gearOf(c).swing[0].dmg }; }
      })),
      { id: 'kir', ad: 'Kır', ico: 'oz', tur: 'primary', yer: 3, ne: 'Büyük Kapı\'dan sonra her parçanın altında durur. Çatlak Özü, altın ve ileride Kırık harcar; kademe geri alınmaz.', zincir: 'workshop.openForge.show workshop.fracture embers.emberBlocked | workshop.openForge.show forge-screen.show forge-screen.part forge-screen.fracture | workshop.fracture embers.forgeEmber | workshop.openForge.show.change main.persist audio.play', dene(s) { const c = smithy(s), once = c.altin; forgeEmber(c, 'namlu'); return { ad: 'Altının', once, sonra: c.altin }; } },
      { id: 'kirilim', ad: 'Kırılım seç', ico: 'namlu', tur: 'seg', yer: 4, ne: 'Kırılmış parçada iki kuraldan biri. Bedava değişir, savaşa seçili olan girer.', zincir: 'workshop.openForge.show forge-screen.show forge-screen.part forge-screen.fracture forge-screen.pair | workshop.fracture embers.setEmber | workshop.openForge.show.change main.persist store.save | workshop.openForge.show gear.gearOf embers.activeEmbers', dene(s) { const c = smithy(s), read = () => Object.keys(gearOf(c).embers).length; forgeEmber(c, 'namlu'); const once = read(); setEmber(c, 'namlu', 'infaz'); return { ad: 'Savaşa giren kırılım', once, sonra: read() }; } },
      { id: 'sok', ad: 'Parçaları Sök', ico: 'yenile', tur: 'btn', yer: 5, ne: 'Önce sorar, sonra harcanan altının tamamını geri verir.', zincir: 'workshop.openForge.show forge-screen.show | workshop.refund ui.ask forge.takeApart forge.spentOn forge.freshForge | main.persist | ui.toast', dene(s) { const c = rich(s); if (!spentOn(c.demirci)) for (let i = 0; i < 4; i++) upgrade(c, 'namlu'); const once = c.altin; takeApart(c); return { ad: 'Altının', once, sonra: c.altin }; } },
      { id: 'ors-savas', ad: 'Savaşa Gir', ico: 'kilic', tur: 'primary', yer: 6, ne: 'Yeni takımla kaldığın yere.', zincir: 'workshop.openForge.show forge-screen.show | lobby.onward lobby.playRoad fight.startFight fight.begin lobby.setup lobby.geared gear.gearOf', dene: go('Demirci', 'Savaş') }
    ]
  },
  {
    id: 'defter', ad: 'Ustalık', ico: 'usta', dugme: [
      ...Object.entries(MASTERY).map(([b, x]) => ({ id: `dal-${b}`, ad: x.ad, ico: { vur: 'kilic', atil: 'atil', don: 'don' }[b], tur: 'seg', yer: 0, ne: 'Hamlenin kurallarını açar, sahnede birini oynatır.', zincir: 'workshop.openMastery workshop.openMastery.show mastery-screen.show | workshop.openMastery.show mastery-screen.show | practice.runDemo practice.runShow practice.rehearse', dene: () => ({ ad: 'Açık hamle', once: b === 'vur' ? 'ATIL' : 'VUR', sonra: x.ad }) })),
      { id: 'puan', ad: 'Puan Ver', ico: 'usta', tur: 'primary', yer: 1, ne: 'Bir puan bu hamleye gider.', zincir: 'workshop.openMastery.show mastery-screen.show | mastery.givePoint mastery.pointsLeft | workshop.openMastery.show.change main.persist audio.play', dene(s) { const c = rich(s); takeBack(c); const once = pointsLeft(c); givePoint(c, 'vur'); return { ad: 'Elindeki puan', once, sonra: pointsLeft(c) }; } },
      ...MASTERY.don.kat[0].map(r => ({ id: `kural-${r.id}`, ad: r.ad, ico: 'don', tur: 'seg', yer: 2, ne: r.ne, zincir: 'workshop.openMastery.show mastery-screen.show | mastery.setRule mastery.isRule mastery.gateOpen | workshop.openMastery.show.change main.persist', dene(s) { const c = rich(s); takeBack(c); c.ustalik.puan.don = GATES[0]; c.ustalik.secim.don = ['', '', '']; const read = () => (r.id === 'cember' ? gearOf(c).spin.reach : gearOf(c).spin.windup), once = read(); setRule(c, 'don', 0, r.id); return { ad: r.id === 'cember' ? 'Dönüşün menzili' : 'Hazırlığı (sn)', once, sonra: read() }; } })),
      { id: 'geri-al', ad: 'Puanları Geri Al', ico: 'yenile', tur: 'btn', yer: 3, ne: 'Bedavadır; seçtiğin kurallar unutulmaz.', zincir: 'workshop.openMastery.show mastery-screen.show | mastery.takeBack | main.persist | ui.toast', dene(s) { const c = rich(s); if (!spentPoints(c.ustalik)) givePoint(c, 'vur'); const once = pointsLeft(c); takeBack(c); return { ad: 'Elindeki puan', once, sonra: pointsLeft(c) }; } }
    ]
  },
  {
    id: 'runler', ad: 'Rünler', ico: 'run', dugme: [
      { id: 'r-yuva', ad: '2. savuruş', ico: 'usta', tur: 'seg', yer: 0, ne: 'Önce yuva seçilir. Üçüncü yuva DÖN\'e de işler.', zincir: 'arsenal.show rune-screen.show rune-screen.socket | arsenal.show rune-screen.show', dene: () => ({ ad: 'Seçili yuva', once: '1. savuruş', sonra: '2. savuruş' }) },
      { id: 'r-kor', ad: 'Kor', ico: 'kor', tur: 'seg', yer: 1, ne: 'Senin olan element dokununca takılır, takılıysa çıkar. Olmayana yalnızca bakılır.', zincir: 'arsenal.show rune-screen.show rune-screen.gem | arsenal.look arsenal.show.put runes.setRune runes.slotOpen runes.runeLock | arsenal.show.put runes.reactionOf | arsenal.change main.persist audio.play', dene(s) { const c = bare(s), read = () => ELEMENTS[gearOf(c).runes[0]]?.ad || 'Boş', once = read(); setRune(c, 0, 'kor'); return { ad: '1. savuruşun elementi', once, sonra: read() }; } },
      { id: 'r-al', ad: 'Al ve Tak', ico: 'altin', tur: 'primary', yer: 2, ne: `Ayaz ${ELEMENTS.ayaz.altin} altındır. Alınan element geri gitmez, sökülmez.`, zincir: 'arsenal.show rune-screen.show rune-screen.deal | arsenal.take unlock.buy unlock.lockOf unlock.passed | arsenal.show.put runes.setRune | arsenal.change main.persist store.save', dene(s) { const c = bare(s), once = c.altin; buy(c, ELEMENTS.ayaz, 'ayaz', c.runler.acik); return { ad: 'Altının', once, sonra: c.altin }; } },
      { id: 'r-izle', ad: 'Buhar', ico: 'oyna', tur: 'seg', yer: 3, ne: 'On tepkimenin her biri yukarıdaki sahnede gerçek motorla oynar.', zincir: 'arsenal.openRunes arsenal.show rune-screen.show rune-screen.meld | arsenal.show rune-screen.show | practice.runRune practice.runShow practice.showing', dene: () => ({ ad: 'Sahnedeki tepkime', once: 'Kırılma', sonra: 'Buhar' }) },
      { id: 'r-asim', ad: 'Rün Aşımı', ico: 'kirik', tur: 'primary', yer: 2, ne: '500 geçilince çıkar. İzi derinleştirir, ikinci kademede koşullu bir tetik açar.', zincir: 'arsenal.show arsenal.wakeRow awaken.awakeBlocked | rune-screen.show rune-screen.stepRow rune-screen.deal | arsenal.show awaken.awaken | arsenal.change main.persist audio.play', dene(s) { const c = woken(s), read = () => gearOf(c).asim?.kor || 1, once = read(); awaken(c, 'run', 'kor'); return { ad: 'Kor izinin gücü (kat)', once, sonra: read() }; } }
    ]
  },
  {
    id: 'tilsimlar', ad: 'Tılsım ve Ulti', ico: 'tilsim', dugme: [
      { id: 't-sekme', ad: 'Ulti', ico: 'ulti', tur: 'seg', yer: 0, ne: 'Tılsımlar ile Ulti arasında geçer; sahne de değişir.', zincir: 'arsenal.openBoons arsenal.draw boon-screen.show | arsenal.draw arsenal.ultiPage | practice.runBoon practice.runShow practice.boasting', dene: () => ({ ad: 'Açık sekme', once: 'Tılsımlar', sonra: 'Ulti' }) },
      { id: 't-muska', ad: 'Kale Muskası', ico: 'muska', tur: 'seg', yer: 1, ne: 'Dokununca seçili yuvaya takılır; öteki yuvadaysa buraya taşınır.', zincir: 'arsenal.draw arsenal.charmPage boon-screen.show boon-screen.boon | arsenal.touch arsenal.charmPage.put charms.setCharm charms.charmLock charms.charmSlotOpen | arsenal.settle main.persist audio.play', dene(s) { const c = bare(s), read = () => CHARMS[gearOf(c).charms[0]]?.ad || 'Boş', once = read(); setCharm(c, 0, 'muska'); return { ad: '1. yuva', once, sonra: read() }; } },
      { id: 't-ulti', ad: 'Kılıç Fırtınası', ico: 'firtina', tur: 'seg', yer: 1, ne: 'Aynı anda tek ulti takılır. Takılı değilse savaşta düğmesi de olmaz.', zincir: 'arsenal.draw arsenal.ultiPage boon-screen.show boon-screen.boon | arsenal.ultiPage.put ulti.setUlti ulti.ultiLock | arsenal.settle main.persist audio.play', dene(s) { const c = bare(s), read = () => ULTIS[gearOf(c).ulti?.id]?.ad || 'Yok', once = read(); setUlti(c, 'firtina'); return { ad: 'Takılı ulti', once, sonra: read() }; } },
      { id: 't-guc', ad: 'Güçlendir', ico: 'ulti', tur: 'primary', yer: 2, ne: `Altınla ${RANK.altin.max} basamak. Kırık basamaklarından ayrı yürür.`, zincir: 'arsenal.draw arsenal.ultiPage boon-screen.show rune-screen.deal | ulti.raiseUlti ulti.rankBlocked | arsenal.settle main.persist audio.play', dene(s) { const c = bare(s); setUlti(c, 'firtina'); const once = gearOf(c).ulti.power; raiseUlti(c, 'firtina'); return { ad: 'Gücü (kat)', once, sonra: gearOf(c).ulti.power }; } },
      { id: 't-guc-kirik', ad: 'Kırık ile Güçlendir', ico: 'kirik', tur: 'primary', yer: 2, ne: `Kırık ile ${RANK.kirik.max} basamak; ikisi birbirini beklemez.`, zincir: 'arsenal.draw arsenal.ultiPage boon-screen.show rune-screen.deal | ulti.raiseUlti ulti.rankBlocked | arsenal.settle main.persist audio.play', dene(s) { const c = bare(s); setUlti(c, 'firtina'); const once = gearOf(c).ulti.power; raiseUlti(c, 'firtina', 'kirik'); return { ad: 'Gücü (kat)', once, sonra: gearOf(c).ulti.power }; } },
      { id: 't-yemin', ad: 'Kırık Yemin', ico: 'kirik', tur: 'primary', yer: 2, ne: '500 geçilince çıkar. Üç kademe: dolum temposu, zırh parçalama, sonrasında kalan etki.', zincir: 'arsenal.draw arsenal.ultiPage arsenal.wakeRow | awaken.awaken awaken.awakeBlocked | arsenal.settle main.persist audio.play', dene(s) { const c = woken(s), read = () => gearOf(c).ulti.tempo || 1, once = read(); awaken(c, 'yemin', 'firtina'); return { ad: 'Dolma hızı (kat)', once, sonra: read() }; } }
    ]
  },
  {
    id: 'ayna', ad: 'Ayna Düellosu', ico: 'ayna', dugme: [
      { id: 'd-kademe', ad: 'Acemi', ico: 'ayna', tur: 'seg', yer: 0, ne: 'Kademeyi seçer. Kilitliyse büyük düğme neyi beklediğini yazar.', zincir: 'duel-room.show duel-screen.show duel-screen.tier | duel-room.show duel.tierOpen duel.shardsFor duel-screen.show', dene: () => ({ ad: 'Seçili kademe', once: TIERS[1].ad, sonra: TIERS[0].ad }) },
      { id: 'd-gir', ad: 'Düelloya Gir', ico: 'kilic', tur: 'primary', yer: 1, ne: 'Ayna o anki takımından kurulur; tek oda, tuzaksız.', zincir: 'duel-room.show duel-screen.show | duel-room.play lobby.fight lobby.away fight.startFight fight.begin duel-room.setup lobby.geared gear.gearOf duel.duelPlan duel.mirrorGrowth | battle.createBattle | fight.run fight.frame', dene: go('Ayna Düellosu', 'Düello') },
      { id: 'd-zafer', ad: 'Sonraki Kademe', ico: 'kilic', tur: 'primary', yer: 2, ne: 'Zafer Kırık verir ve sıradaki kademeyi açar. Yenilgi hiçbir şey götürmez.', zincir: 'fight.finish fight.verdict duel-room.onResult fight-screen.result | duel-room.onResult duel.winDuel duel.shardsFor main.persist | fight.again fight.begin duel-room.setup', dene(s) { const c = bare(s); c.ayna.gecti = 0; c.ayna.bugun = []; const once = c.kirik; winDuel(c, 0, 1); return { ad: 'Kırık', once, sonra: c.kirik }; } },
      { id: 'd-yine', ad: 'Yeniden Dövüş', ico: 'yenile', tur: 'btn', yer: 2, ne: 'Geçtiğin kademe günde bir kez öder; aynı gün ikincisi yalnızca alıştırmadır.', zincir: 'fight.finish fight.verdict duel-room.onResult fight-screen.result | fight.again fight.begin duel-room.setup duel.duelPlan', dene(s) { const c = bare(s); c.ayna.gecti = 1; c.ayna.gun = 1; c.ayna.bugun = []; const once = shardsFor(c, 0); winDuel(c, 0, 1); return { ad: 'Bu kademenin bugünkü ödülü', once, sonra: shardsFor(c, 0) }; } }
    ]
  },
  {
    id: 'kostumler', ad: 'Kostümler', ico: 'kostum', dugme: [
      { id: 'k-giy', ad: COSTUMES.gece.ad, ico: 'kostum', tur: 'seg', yer: 0, ne: 'Senin olan kostüme dokunmak giydirir, olmayana dokunmak yalnızca sahnede gösterir.', zincir: 'wardrobe.open wardrobe.show wardrobe-screen.show wardrobe-screen.robe | wardrobe.look costumes.wearCostume main.persist audio.play | practice.runGuise practice.posing practice.perform', dene(s) { const c = bare(s), read = () => COSTUMES[gearOf(c).costume.id].ad, once = read(); raiseCostume(c, 'gece'); wearCostume(c, 'gece'); return { ad: 'Giydiğin', once, sonra: read() }; } },
      { id: 'k-ac', ad: 'Aç ve Giy', ico: 'kirik', tur: 'primary', yer: 1, ne: 'Kostümler ikişer perde arayla sırayla açılır; bedelleri aynıdır, çünkü güçleri eşittir.', zincir: 'wardrobe.show wardrobe-screen.show rune-screen.deal | wardrobe.raise costumes.raiseCostume costumes.costumeBlocked | wardrobe.raise costumes.wearCostume main.persist store.save', dene(s) { const c = bare(s), once = c.kirik; raiseCostume(c, 'sur'); return { ad: 'Kırığın', once, sonra: c.kirik }; } },
      { id: 'k-guc', ad: 'Güçlendir', ico: 'kostum', tur: 'primary', yer: 2, ne: 'Basamak yalnızca kostümün kendi darbesini büyütür; hızına, canına ve tavanlara dokunmaz.', zincir: 'wardrobe.show wardrobe-screen.show rune-screen.bar rune-screen.deal | wardrobe.raise costumes.raiseCostume main.persist | wardrobe.show costumes.costumePower', dene(s) { const c = bare(s), once = gearOf(c).costume.power; raiseCostume(c, 'kizil'); return { ad: 'Kostümün gücü (kat)', once, sonra: gearOf(c).costume.power }; } },
      { id: 'k-uyanis', ad: 'Kostüm Uyanışı', ico: 'kirik', tur: 'primary', yer: 2, ne: '500 geçilince çıkar. Kostümün ikinci özelliğini açar; can ve saldırı vermez.', zincir: 'wardrobe.show arsenal.wakeRow awaken.awakeBlocked | wardrobe-screen.show rune-screen.stepRow rune-screen.deal | wardrobe.show awaken.awaken main.persist audio.play', dene(s) { const c = woken(s), read = () => gearOf(c).dash.rest, once = read(); awaken(c, 'kostum', 'gece'); return { ad: 'ATIL beklemesi (sn)', once, sonra: read() }; } }
    ]
  },
  {
    id: 'gorevler', ad: 'Günlük Görevler', ico: 'gorev', dugme: [
      { id: 'g-topla', ad: 'Ödülü Topla', ico: 'altin', tur: 'primary', yer: 0, ne: 'Biten görevlerin hepsi tek dokunuşla ödenir; üçü de bittiyse prim eklenir.', zincir: 'quests.open quests.show quest-screen.showQuests quest-screen.show | quests.collect daily.collectDaily daily.readyGold unlock.earn | quests.collect main.persist store.save audio.play ui.toast', dene(s) { const c = copy(s); rollDaily(c, 20000); c.gunluk.sayac = c.gunluk.gorev.map(id => TASKS[id].hedef); const once = c.altin; collectDaily(c); return { ad: 'Altının', once, sonra: c.altin }; } }
    ]
  },
  {
    id: 'vitrin', ad: 'Vitrin', ico: 'vitrin', dugme: [
      { id: 'v-bak', ad: SHELVES.unvan.liste.yolacan.ad, ico: 'unvan', tur: 'seg', yer: 0, ne: 'Senin olan parçaya dokunmak takar, olmayana dokunmak yalnızca gösterir.', zincir: 'showroom.open showroom.show showcase-screen.show showcase-screen.piece | showroom.look showcase.wearPiece showcase.pieceLock | showroom.look main.persist audio.play | practice.runStyle practice.modelling practice.perform', dene(s) { const c = bare(s), once = titleOf(c); wearPiece(c, 'unvan', 'yolacan'); return { ad: 'Unvanın', once, sonra: titleOf(c) }; } },
      { id: 'v-al', ad: 'Al ve Tak', ico: 'altin', tur: 'primary', yer: 1, ne: 'Altın keseden çıkar, parça hep senin olur. Savaş gücün aynı kalır.', zincir: 'showroom.show showcase-screen.show rune-screen.deal | showroom.buy showcase.buyPiece showcase.pieceLock | showroom.buy showcase.wearPiece main.persist store.save', dene(s) { const c = bare(s), once = c.altin; buyPiece(c, 'iz', 'kor'); return { ad: 'Altının', once, sonra: c.altin }; } }
    ]
  },
  {
    id: 'talim', ad: 'Antrenman', ico: 'hedef', dugme: [
      { id: 'deneme', ad: 'Karma Deneme', ico: 'hedef', tur: 'seg', yer: 0, ne: 'Hangi odalar oynanacak. Seçimin hatırlanır.', zincir: 'lobby.openTraining side-screens.showTraining | side-screens.showTraining.choose side-screens.showTraining.show | lobby.best save.recordKey', dene: () => ({ ad: 'Oda sayısı', once: 4, sonra: 8 }) },
      { id: 'zorluk', ad: 'Zor', ico: 'uyari', tur: 'seg', yer: 0, ne: 'Odaların başlangıç baskısını seçer.', zincir: 'lobby.openTraining side-screens.showTraining | side-screens.showTraining.choose | store.set store.writeLocal', dene: () => ({ ad: 'Baskı', once: '%0', sonra: '%65' }) },
      { id: 'talim-gir', ad: 'Antrenmana Gir', ico: 'hedef', tur: 'primary', yer: 1, ne: 'Herkes aynı güçle oynar: Demirci, Ustalık, rün, tılsım ve ulti işlemez.', zincir: 'lobby.openTraining side-screens.showTraining | lobby.playTrial lobby.away fight.startFight fight.begin battle.createBattle battle.trialPlan battle.pressureOf', dene: go('Antrenman', 'Savaş') },
      { id: 'izle', ad: 'Rakibi izle', ico: 'kafa', tur: 'seg', yer: 2, ne: 'Nasıl Oynanır\'daki portreler: saldırıyı ve cevabını oynatır.', zincir: 'lobby.openGuide side-screens.showGuide | side-screens.showGuide.choose | practice.runMeeting practice.meeting practice.perform', dene: () => ({ ad: 'Sahnedeki rakip', once: 'Hamleci', sonra: 'Okçu' }) }
    ]
  },
  {
    id: 'ayarlar', ad: 'Ayarlar', ico: 'ayar', dugme: [
      { id: 'a-ses', ad: 'Ses', ico: 'ses', tur: 'switch', yer: 0, ne: 'Kapanınca çalan bütün sesler söner.', zincir: 'settings.openSettings side-screens.showSettings ui.switcher | settings.set feel.set store.set audio.mute', dene: flip('Ses') },
      { id: 'a-sarsinti', ad: 'Ekran sarsıntısı', ico: 'sarsinti', tur: 'switch', yer: 0, ne: 'Yalnızca kamera durulur; savaş aynıdır.', zincir: 'settings.openSettings side-screens.showSettings ui.switcher | settings.set feel.set store.set | scene.react reactions.shakeOf', dene: flip('Sarsıntı') },
      { id: 'a-titresim', ad: 'Titreşim', ico: 'uyari', tur: 'switch', yer: 0, ne: 'Yalnızca destekleyen telefonlarda görünür.', zincir: 'settings.openSettings side-screens.showSettings ui.switcher | settings.set feel.set | feel.buzz feel.on', dene: flip('Titreşim') },
      { id: 'a-dene', ad: 'Sesi Dene', ico: 'ses', tur: 'btn', yer: 1, ne: 'Üç örnek ses çalar.', zincir: 'settings.openSettings side-screens.showSettings | settings.testAudio audio.unlock audio.play audio.voice', dene: flip('Hoparlör', 'Sessiz', 'Üç vuruş') },
      { id: 'a-tam', ad: 'Tam Ekran', ico: 'tam', tur: 'btn', yer: 1, ne: 'Yüklü uygulamada ve iPhone\'da gerekmez, çizilmez.', zincir: 'main.startShell feel.createFeel main.openSettingsPage settings.openSettings side-screens.showSettings', dene: flip('Tam ekran', 'Kapalı', 'Açık') },
      { id: 'a-kalite', ad: 'Yüksek', ico: 'oyna', tur: 'seg', yer: 2, ne: 'Işıma, parçacık ve çözünürlük değişir; kurallar değişmez.', zincir: 'main.startShell quality.createQuality main.openSettingsPage settings.openSettings side-screens.showSettings | settings.choose quality.choose quality.reset | main.onChange | scene.restyle effects.setQuality', dene: () => ({ ad: 'Grafik', once: 'Otomatik', sonra: 'Yüksek' }) },
      { id: 'a-sifirla', ad: 'İlerlemeyi Sıfırla', ico: 'yenile', tur: 'danger', yer: 3, ne: 'İki kez sorar. Yalnızca v2 kaydını siler; ardından açılış gelir.', zincir: 'main.openSettingsPage settings.openSettings side-screens.showSettings | main.restart ui.ask save.resetSave save.freshSave | main.persist | lobby.open', dene(s) { const c = rich(s); return { ad: 'Geçtiğin bölüm', once: c.enBolum, sonra: resetSave(c).enBolum }; } },
      { id: 'a-admin', ad: 'ADMIN düğmesi', ico: 'dugme', tur: 'switch', yer: 4, ne: 'Yalnızca test sürümünde: her ekranın kenarındaki Admin düğmesini gösterir.', zincir: 'main.openSettingsPage settings.openSettings side-screens.showSettings ui.switcher | main.flipAdmin store.set main.startAdmin', dene: flip('ADMIN düğmesi') },
      { id: 'a-motor', ad: 'Motor Odasına Geç', ico: 'motor', tur: 'btn', yer: 4, ne: 'Şu an içinde olduğun oda. Kaydına dokunmaz.', zincir: 'main.openSettingsPage settings.openSettings side-screens.showSettings | main.openAtlas', dene: go('Ayarlar', 'Motor Odası') },
      { id: 'a-donus', ad: 'v1.3.4\'e Dön', ico: 'geri', tur: 'btn', yer: 4, ne: 'Düz bir bağlantıdır; v2 v1\'e hiçbir şey yazmaz.', zincir: 'main.openSettingsPage settings.openSettings side-screens.showSettings', dene: go('v2', 'v1.3.4') },
      { id: 'a-kaldir', ad: 'v2\'yi Kaldır', ico: 'kapat', tur: 'danger', yer: 5, ne: 'Sorun giderme\'nin içinde: v2\'nin bu cihazdaki izlerini siler.', zincir: 'main.openSettingsPage settings.openSettings side-screens.showSettings screens.removeSection | main.startShell.remove main.askRemove ui.ask | traces.wipeTraces | screens.showRemoved', dene: flip('v2 izleri', 'Var', 'Yok') }
    ]
  },
  {
    id: 'kapi', ad: 'Kapı', ico: 'kilit', dugme: [
      { id: 'kapi-tekrar', ad: 'Tekrar Dene', ico: 'yenile', tur: 'primary', yer: 0, ne: 'Yetki yeniden sunucudan sorulur. Admin değilsen kapı kapalı kalır.', zincir: 'main.enter main.lock screens.showLocked | main.enter gate.checkAdmin gate.readSession gate.get', dene: flip('Kapı', 'Kapalı', 'Soruluyor') },
      { id: 'kapi-donus', ad: 'v1.3.4\'e Dön', ico: 'geri', tur: 'btn', yer: 1, ne: 'Düz bir bağlantıdır, hiçbir şey yazmaz.', zincir: 'main.lock screens.showLocked screens.back', dene: go('v2', 'v1.3.4') },
      { id: 'kapi-kaldir', ad: 'v2\'yi Kaldır', ico: 'kapat', tur: 'danger', yer: 1, ne: 'Yalnızca bu cihazda v2 izi varsa görünür.', zincir: 'main.lock screens.showLocked screens.removeSection | main.lock.remove main.askRemove ui.ask | traces.wipeTraces | screens.showRemoved', dene: flip('v2 izleri', 'Var', 'Yok') },
      { id: 'kapi-yeniden', ad: 'v2\'yi Yeniden Aç', ico: 'kilit', tur: 'btn', yer: 2, ne: 'Kaldırdıktan sonra çıkar, sayfayı baştan yükler.', zincir: 'main.lock.remove screens.showRemoved | main.reload', dene: go('Kaldırıldı', 'Kapı') }
    ]
  },
  {
    id: 'klavye', ad: 'Klavye', ico: 'dugme', dugme: [
      { id: 'k-yuru', ad: 'W A S D', ico: 'yon', tur: 'key', yer: 0, ne: 'Ok tuşları da olur. F klavyede de aynı yerdedir.', zincir: 'main.startShell input.listen | hero.stepHero input.move', dene: () => ({ ad: 'Yön', once: 'Boş', sonra: 'Yukarı' }) },
      { id: 'k-vur', ad: 'Boşluk', ico: 'kilic', tur: 'key', yer: 1, ne: 'Farenin sol tuşu da VUR\'dur.', zincir: 'main.startShell input.listen input.press | hero.stepHero input.consume hero.startSwing', dene: () => ({ ad: 'Hamle', once: 'Yok', sonra: 'VUR' }) },
      { id: 'k-atil', ad: 'Shift', ico: 'atil', tur: 'key', yer: 1, ne: 'Sağdaki ve soldaki aynıdır.', zincir: 'main.startShell input.listen input.press | hero.stepHero input.consume hero.startDash', dene: () => ({ ad: 'Hamle', once: 'Yok', sonra: 'ATIL' }) },
      { id: 'k-don', ad: 'E', ico: 'don', tur: 'key', yer: 1, ne: 'Hazır değilse 120 ms bekletilir.', zincir: 'main.startShell input.listen input.press | hero.stepHero input.consume hero.startSpin', dene: () => ({ ad: 'Hamle', once: 'Yok', sonra: 'DÖN' }) },
      { id: 'k-ulti', ad: 'Q', ico: 'ulti', tur: 'key', yer: 1, ne: 'Köşedeki düğme ne kadar dolduğunu gösterir.', zincir: 'main.startShell input.listen input.press | hero.stepHero input.consume hero.startUlti', dene: () => ({ ad: 'Hamle', once: 'Yok', sonra: 'ULTİ' }) },
      { id: 'k-dur', ad: 'Esc • P', ico: 'dur', tur: 'key', yer: 2, ne: 'Savaşta duraklatır, durmuşken sürdürür; menüde bir geri çıkar.', zincir: 'lobby.createLobby lobby.onward lobby.playRoad fight.startFight | fight.onKey fight.pause fight.halt | lobby.onKey | lobby.open', dene: flip('Savaş', 'Sürüyor', 'Durdu') }
    ]
  }
]);
export const chainOf = b => b.zincir.split(' | ').map(part => part.split(' '));
export const usedBy = id => SCREENS.flatMap(s => s.dugme.filter(b => chainOf(b).flat().includes(id)).map(b => ({ ekran: s, dugme: b })));
