/* ============================================================================
 * systems.js — Bağlar haritası: oyunun parçaları, hangisi hangisini etkiler, bir adımda ne olur ve olaylar neye dönüşür.
 * Her bağın kanıtı çekirdekten o anda hesaplanır: bir yanı değiştir, öteki yan değişsin.
 * ==========================================================================*/
import { FAIR, HERO, ROLES, STAGGER, axesAt } from '../core/tuning.js';
import { ACT, CURVES, actPlan, budgetAt, goldAt, growthAt, helpersAt, pressureAt, roomPlan } from '../core/road.js';
import { PARTS, STAMPS, blocked, capOf, kitOf, freshForge, upgrade, priceOf } from '../core/forge.js';
import { freshMastery, pointsOf, trained } from '../core/mastery.js';
import { clearRoom, freshSave, leaveRoom, openSave } from '../core/save.js';
import { COST, emberOpen, forgeName, shardsOf } from '../core/embers.js';
import { crossGate } from '../core/story.js';
import { ELEMENTS, REACTIONS, SLOTS, TRAP_RUNE, reactionOf, setRune, slotOpen } from '../core/runes.js';
import { CHARM, CHARMS, setCharm } from '../core/charms.js';
import { ULTIS, activeUlti, raiseUlti, setUlti } from '../core/ulti.js';
import { raiseCostume } from '../core/costumes.js';
import { buy } from '../core/unlock.js';
import { gearOf } from '../core/gear.js';
import { TIERS, mirrorGrowth, tierOpensAt, winDuel } from '../core/duel.js';
import { FIELDS } from '../core/fields.js';
import { TRAITS } from '../core/traits.js';
import { freezeOf, shakeOf, soundOf } from '../view/reactions.js';
import { pieceLock } from '../core/showcase.js';
import * as lab from './lab.js';

/* yer: haritadaki sütun ve satır • islev: parçayı yürüten işlevler • hesap: machines.js'teki makineler */
export const NODES = Object.freeze([
  { id: 'girdi', ad: 'Girdi', ico: 'yon', yer: [0, 0], ne: 'Parmağın ve tuşların. Yalnızca "bastı" ve "basılı" der; ne olacağına savaş karar verir.', islev: ['input.press', 'input.consume', 'input.held', 'input.move'], hesap: [] },
  { id: 'demirci', ad: 'Demirci', ico: 'ors', yer: [1, 0], ne: 'Altını güce çevirir: kılıcın dört parçası, zırh, damgalar ve kılıcın ağırlığı.', islev: ['forge.upgrade', 'forge.setStamp', 'forge.setWeight', 'forge.takeApart'], hesap: ['bedel', 'sinir'] },
  { id: 'ustalik', ad: 'Ustalık', ico: 'usta', yer: [2, 0], ne: 'Boss puanlarını kurala çevirir. Aynı düğme, yeni davranış.', islev: ['mastery.givePoint', 'mastery.setRule', 'mastery.activeRules'], hesap: ['sinir'] },
  { id: 'altin', ad: 'Altın', ico: 'altin', yer: [3, 0], ne: 'Düşen rakip bırakır, oda temizlenince sana akar. Yenilsen de sende kalır.', islev: ['road.goldAt', 'road.share', 'unlock.earn'], hesap: ['altin'] },
  { id: 'vur', ad: 'VUR', ico: 'kilic', yer: [0, 1], ne: 'Üç savuruşluk zincir. Kılıç hedefini kendi seçer, üçüncü savuruş en serttir.', islev: ['hero.startSwing', 'hero.pickTarget', 'hero.sweep'], hesap: ['darbe', 'hiz', 'hedef', 'kritik'] },
  { id: 'atil', ad: 'ATIL', ico: 'atil', yer: [1, 1], ne: 'Darbe işlemeyen kısa sıçrama. Tam vaktinde atılmak zamanı yavaşlatır.', islev: ['hero.startDash', 'hero.dashed', 'combat.perfect'], hesap: ['atil', 'kacinma'] },
  { id: 'don', ad: 'DÖN', ico: 'don', yer: [2, 1], ne: 'Çevreyi tarar: iter, kalkanı kırar, okları düşürür.', islev: ['hero.startSpin', 'hero.spinning', 'hero.pullIn'], hesap: ['don', 'itme'] },
  { id: 'takim', ad: 'Takım', ico: 'zirh', yer: [3, 1], ne: 'Demirci, Ustalık, rün, tılsım ve ultinin tek özeti. Savaş kaydı bilmez, yalnızca bunu okur.', islev: ['gear.gearOf', 'forge.kitOf', 'mastery.trained', 'mastery.withRules'], hesap: ['darbe', 'can'] },
  { id: 'tilsim', ad: 'Tılsım', ico: 'tilsim', yer: [0, 2], ne: 'Güç değil dayanma verir: kalkan ve can. Hepsi odanın iki tavanından geçer.', islev: ['charms.setCharm', 'charms.activeCharms', 'charms.joinCharms'], hesap: ['iyiles', 'kalkan'] },
  { id: 'run', ad: 'Rün', ico: 'run', yer: [1, 2], ne: 'Savuruşun bıraktığı iz. İki ayrı element değince tepkime olur.', islev: ['runes.setRune', 'runes.imbue', 'runes.react', 'status.wear'], hesap: ['tepkime'] },
  { id: 'tuzak', ad: 'Tuzak', ico: 'dag', yer: [2, 2], ne: 'Zemin iki tarafa da aynı kuralla işler: seni de rakibini de vurur.', islev: ['traps.stepTraps', 'traps.burn', 'traps.shun', 'ground.layTraps'], hesap: ['tuzak'] },
  { id: 'ulti', ad: 'Ulti', ico: 'ulti', yer: [3, 2], ne: 'Vurdukça, en çok da kusursuz kaçındıkça dolar. Üç ultinin hazırlığı aynıdır.', islev: ['hero.startUlti', 'ulti.stepUlti', 'ulti.joinUlti', 'ulti.raiseUlti'], hesap: ['ulti', 'dolum'] },
  { id: 'can', ad: 'Can', ico: 'can', yer: [0, 3], ne: 'On oda boyunca taşınır. Kalkan canından önce kırılır.', islev: ['combat.strikeHero', 'combat.soften', 'combat.heal', 'combat.guardUp', 'hero.createHero'], hesap: ['can', 'yara', 'iyiles', 'kalkan'] },
  { id: 'denge', ad: 'Denge', ico: 'balcak', yer: [1, 3], ne: 'Her rakibin gizli ikinci canı. Bitince sersemler, sonra daha sert kurulur.', islev: ['combat.hitEnemy', 'combat.stagger'], hesap: ['denge'] },
  { id: 'rakipler', ad: 'Rakipler', ico: 'uyari', yer: [2, 3], ne: 'İzle, kilitlen, vur, açık kal: her saldırı bu dört adımdan geçer. Darbeleri birbirine de değer.', islev: ['enemies.stepEnemy', 'enemies.giveTurns', 'enemies.roam', 'enemies.stalk', 'enemies.hurtFriends'], hesap: ['uyari', 'alan', 'onu', 'dost'] },
  { id: 'boss', ad: 'Boss', ico: 'kafa', yer: [3, 3], ne: 'Her onuncu bölüm; her ellincisi adı olan bir büyük boss. Yarı canında öfkelenir, azaldıkça yardım çağırır.', islev: ['battle.watchBoss', 'enemies.movesFor', 'road.helpersAt'], hesap: ['boss'] },
  { id: 'bolum', ad: 'Bölüm', ico: 'yol', yer: [0, 4], ne: 'Yolun tek sayısı. Zorluk, oda, altın ve sınırların hepsi bundan türer.', islev: ['road.roomPlan', 'road.actPlan', 'save.clearRoom'], hesap: ['oda', 'sinir'] },
  { id: 'baski', ad: 'Baskı', ico: 'hedef', yer: [1, 4], ne: 'Zorluğun tek düğmesi. Sekiz ayarı birlikte sıkıştırır.', islev: ['road.pressureAt', 'tuning.axesAt', 'tuning.mix'], hesap: ['baski'] },
  { id: 'guc', ad: 'Rakip gücü', ico: 'agiz', yer: [2, 4], ne: 'Rakibin canı, dengesi ve darbesi, senden beklenen güç kadar büyür.', islev: ['road.growthAt', 'enemies.createEnemy'], hesap: ['guc'] },
  { id: 'oda', ad: 'Oda', ico: 'tam', yer: [3, 4], ne: 'Kimler, kaç dalgada gelir? Aynı bölüm herkese aynı odayı verir.', islev: ['road.wavesAt', 'road.budgetAt', 'battle.direct', 'battle.sendWave'], hesap: ['oda'] },
  { id: 'kayit', ad: 'Kayıt', ico: 'kitap', yer: [0, 5], ne: 'İlerlemen yalnızca bu cihazda durur. Bozuk alan tek başına onarılır.', islev: ['save.openSave', 'main.persist', 'store.save', 'store.load'], hesap: [] },
  { id: 'kapi', ad: 'Kapı', ico: 'kilit', yer: [1, 5], ne: 'v2\'yi yalnızca admin açar. Yetki her girişte sunucudan sorulur.', islev: ['gate.checkAdmin', 'gate.sameUser', 'main.enter'], hesap: [] },
  { id: 'goruntu', ad: 'Görüntü', ico: 'oyna', yer: [2, 5], ne: 'Savaşı yalnızca okur ve çizer. Yavaşlarsa efektler azalır, kurallar değişmez.', islev: ['scene.draw', 'camera.follow', 'effects.createEffects', 'quality.frame'], hesap: [] },
  { id: 'ses', ad: 'Ses ve his', ico: 'ses', yer: [3, 5], ne: 'Her olayın sesi, donması ve sarsıntısı. Kurallara dokunmaz.', islev: ['fight.react', 'reactions.soundOf', 'audio.play', 'feel.buzz'], hesap: [] },
  { id: 'ayna', ad: 'Ayna', ico: 'ayna', yer: [0, 6], ne: 'Senin kılıcınla gelen rakip. Seni gecikmeyle görür, uzaklığını ayarlar, sayılı hakla kaçar.', islev: ['mirror.stepMirror', 'mirror.look', 'mirror.decide', 'mirror.react', 'duel.duelPlan'], hesap: ['duello', 'goz'] },
  { id: 'kirik', ad: 'Kırık', ico: 'kirik', yer: [1, 6], ne: 'İkinci para. Yalnızca Ayna Düellosu\'ndan kazanılır, altına çevrilmez.', islev: ['duel.winDuel', 'duel.shardsFor', 'duel.rollDuel'], hesap: ['kirik'] },
  { id: 'kostum', ad: 'Kostüm', ico: 'kostum', yer: [2, 6], ne: 'Altı oynayış, eşit güç. Her biri tek bir hamleyi ödüllendirir.', islev: ['costumes.joinCostume', 'costumes.dressed', 'costumes.raiseCostume', 'costumes.wearCostume'], hesap: ['kostum'] },
  { id: 'gorev', ad: 'Günlük Görev', ico: 'gorev', yer: [3, 6], ne: 'Her gün üç iş. Savaşın haberlerini dinler, savaşa hiçbir şey eklemez.', islev: ['daily.rollDaily', 'daily.tasksOf', 'daily.joinDaily', 'daily.collectDaily'], hesap: ['gorev'] },
  { id: 'vitrin', ad: 'Vitrin', ico: 'vitrin', yer: [0, 7], ne: 'İz, parıltı, amblem ve unvan. Yalnızca görünür; hiçbir hesap onu okumaz.', islev: ['showcase.pieceLock', 'showcase.buyPiece', 'showcase.wearPiece', 'showcase.styleOf'], hesap: ['vitrin'] },
  { id: 'ocak', ad: 'Yasak Ocak', ico: 'oz', yer: [1, 7], ne: 'Kalıcı güç 550\'de biter. Sonrası beş parçanın kırılımlarıdır: düz güç değil, yeni bir davranış.', islev: ['embers.forgeEmber', 'embers.setEmber', 'embers.activeEmbers', 'embers.joinEmbers'], hesap: ['ocak'] },
  { id: 'hikaye', ad: 'Hikâye', ico: 'kitap', yer: [3, 7], ne: 'İki kitap, on çağ, sahnelerin sırası ve dört final. Metin tutmaz, güce dokunmaz.', islev: ['story.epochOf', 'story.crossGate', 'story.dueScene', 'story.seeScene', 'story.chooseEnding', 'story.cleanStory'], hesap: [] },
  { id: 'nitelik', ad: 'Nitelik', ico: 'kafa', yer: [2, 7], ne: 'İlk çağdan sonra bazı rakipler bir huyla gelir. Huyu başındaki mühürden okunur; uyarısı kısalmaz.', islev: ['traits.traitsAt', 'traits.markWaves', 'traits.wearTrait', 'traits.paceOf'], hesap: ['huy'] }
]);
export const nodeOf = id => NODES.find(n => n.id === id);

/* ==================== BAĞLAR ==================== */
const forge = levels => { const f = freshForge(); Object.assign(f.seviye, levels); return f; }, stamped = (part, id) => { const f = forge({ [part]: 5 }); f.damga[part] = id; return f; };
const mastery = points => { const m = freshMastery(); Object.assign(m.puan, points); return m; };
const base = kitOf(), cut = kit => kit.swing[0].dmg, at = n => axesAt(pressureAt(n)), H = ROLES.hamleci;
const owned = n => Object.assign(freshSave(), { enBolum: n, altin: 1000 }); // owned: o bölüme gelmiş, altını olan kayıt
const openOf = (kind, id, { bolum = 0, ayna = 0, gorev = 0 }) => { const s = owned(bolum); s.ayna.gecti = ayna; s.gunluk.toplam = gorev; return pieceLock(s, kind, id) ? 'Kilitli' : 'Senin'; };
const foes = n => roomPlan(n).waves.flat().length;
/* kanit(): { yap: ne değişti, ad: neyin sayısı, once, sonra, d: ondalık } — metin de olabilir */
export const LINKS = Object.freeze([
  { a: 'girdi', b: 'vur', ne: `Basılı tutunca durmadan savurur. Erken basış ${HERO.tapBuffer} ms saklanır.`, kanit: () => ({ yap: 'VUR\'a 2 sn basılı tut', ad: 'Savuruş', once: lab.measureSwings(false, 2), sonra: lab.measureSwings(true, 2) }) },
  { a: 'girdi', b: 'atil', ne: 'Yön çubuğu nereye bakıyorsa oraya. Çubuk boşsa geriye sıçrar.', kanit: () => ({ yap: 'Çubuğu ileri it', ad: 'Atıldığın yol', once: -Math.round(base.dash.dist), sonra: Math.round(base.dash.dist) }) },
  { a: 'girdi', b: 'don', ne: 'Tek basış yeter; hazır değilse 120 ms bekletilir.', kanit: () => ({ yap: 'DÖN\'e bas', ad: 'Kesilen çember', once: 0, sonra: lab.measureSpin(base, 1).reach }) },
  { a: 'demirci', b: 'takim', ne: 'Beş parçanın seviyesi, damgalar ve ağırlık tek takıma iner.', kanit: () => ({ yap: 'Namlu 0 → 10', ad: '1. savuruş', once: cut(base), sonra: cut(kitOf(forge({ namlu: 10 }))) }) },
  { a: 'ustalik', b: 'takim', ne: 'Puanlar sayıları, kurallar davranışı değiştirir.', kanit: () => ({ yap: 'VUR\'a 5 puan', ad: '1. savuruş', once: cut(base), sonra: cut(trained(base, mastery({ vur: 5 }))) }) },
  { a: 'takim', b: 'vur', ne: 'Darbe, hız, yay ve menzil takımdan okunur.', kanit: () => ({ yap: 'Kabza 0 → 20', ad: 'Üç savuruş (sn)', once: lab.measureChain(base), sonra: lab.measureChain(kitOf(forge({ kabza: 20 }))) }) },
  { a: 'takim', b: 'atil', ne: `${PARTS.zirh.damga[1].ad} ve Ustalık beklemeyi kısaltır.`, kanit: () => ({ yap: `${PARTS.zirh.damga[1].ad} damgası`, ad: 'Dolması (sn)', once: lab.measureDash(base).ready, sonra: lab.measureDash(kitOf(stamped('zirh', 'dokuma'))).ready }) },
  { a: 'takim', b: 'don', ne: 'Namlu dönüşü de keskinleştirir, Balçak daha çok sarsar.', kanit: () => ({ yap: 'Namlu 0 → 10', ad: 'Dönüş darbesi', once: base.spin.dmg, sonra: kitOf(forge({ namlu: 10 })).spin.dmg }) },
  { a: 'takim', b: 'can', ne: 'Zırhın her seviyesi can ekler.', kanit: () => ({ yap: 'Zırh 0 → 10', ad: 'Canın', once: base.hp, sonra: kitOf(forge({ zirh: 10 })).hp }) },
  { a: 'vur', b: 'denge', ne: 'Her savuruş dengeyi de yer; üçüncüsü iki katından fazla.', kanit: () => ({ yap: '1. yerine 3. savuruş', ad: 'Bozduğu denge', once: base.swing[0].poise, sonra: base.swing[2].poise }) },
  { a: 'vur', b: 'rakipler', ne: 'Kılıcın değdiği can verir ve geri itilir.', kanit: () => ({ yap: 'Hamleci\'ye bir savuruş', ad: 'Kalan canı', once: H.hp, sonra: H.hp - lab.measureHit(base).dmg }) },
  { a: 'vur', b: 'don', ne: `${PARTS.kabza.damga[1].ad} damgası varsa her isabet dönüşü doldurur.`, kanit: () => ({ yap: 'Üç isabet', ad: 'DÖN\'ün beklemesi (sn)', once: HERO.spin.rest, sonra: HERO.spin.rest - 3 * STAMPS.wire }) },
  { a: 'don', b: 'denge', ne: 'Kalkanlının dengesini tek vuruşta bitirir.', kanit: () => ({ yap: 'Kalkanlıya DÖN', ad: 'Kalan dengesi', once: ROLES.kalkanli.poise, sonra: 0 }) },
  { a: 'don', b: 'rakipler', ne: 'Çevrendeki herkes geri savrulur.', kanit: () => ({ yap: 'Hamleci\'ye DÖN', ad: 'Kaydığı yol', once: 0, sonra: lab.measurePush('hamleci', HERO.spin.push) }) },
  { a: 'atil', b: 'can', ne: 'Atılışın başında darbe işlemez.', kanit: () => { const hit = lab.measureWound(base, { dmg: H.attack.dmg, pressure: 0 }).life; return { yap: 'Darbe anında ATIL', ad: 'Yitirdiğin can', once: hit, sonra: 0 }; } },
  { a: 'atil', b: 'rakipler', ne: 'Kusursuz kaçınma rakiplerin zamanını yavaşlatır, seninkini değil.', kanit: () => ({ yap: 'Kusursuz kaçın', ad: 'Rakibin hızı', once: 1, sonra: HERO.perfect.slow }) },
  { a: 'denge', b: 'vur', ne: 'Sersem rakip daha çok can verir.', kanit: () => ({ yap: 'Rakibi sersemlet', ad: '1. savuruş', once: lab.measureHit(base).dmg, sonra: lab.measureHit(base, { state: 'stagger' }).dmg }) },
  { a: 'denge', b: 'rakipler', ne: 'Sersemleyen saldıramaz; bir dahaki sefere daha zor sersemler.', kanit: () => ({ yap: 'Bir kez sersemlet', ad: 'Hamleci\'nin dengesi', once: H.poise, sonra: H.poise * STAGGER.harden }) },
  { a: 'rakipler', b: 'can', ne: 'Uyarı alanından çıkmazsan can gider.', kanit: () => ({ yap: 'Hamleye yakalan', ad: 'Canın', once: base.hp, sonra: base.hp - lab.measureWound(base, { dmg: H.attack.dmg, pressure: 0 }).life }) },
  { a: 'rakipler', b: 'altin', ne: 'Altını düşen rakip bırakır; oda bitmeden senin olmaz.', kanit: () => ({ yap: '1. bölümün rakibini düşür', ad: 'Yerdeki altın', once: 0, sonra: roomPlan(1).coins[0][0] }) },
  { a: 'boss', b: 'rakipler', ne: 'Canı azaldıkça yardımcı çağırır.', kanit: () => ({ yap: 'Son bossun canını yarıla', ad: 'Gelen yardımcı', once: 0, sonra: helpersAt(10).filter(h => h.at >= 0.5).flatMap(h => h.list).length }) },
  { a: 'boss', b: 'can', ne: 'En ağır darbeler onundur.', kanit: () => ({ yap: 'Hamleci yerine Bekçi', ad: 'Ham darbe', once: H.attack.dmg, sonra: ROLES.bekci.moves.atla.dmg }) },
  { a: 'boss', b: 'ustalik', ne: 'Bir perdenin bossu ilk kez düşünce bir puan verir.', kanit: () => { const s = freshSave(); s.enBolum = ACT - 1; const once = pointsOf(s.enBolum); clearRoom(s, ACT, 1); return { yap: 'İlk bossu yen', ad: 'Ustalık puanı', once, sonra: pointsOf(s.enBolum) }; } },
  { a: 'bolum', b: 'demirci', ne: 'Seviye sınırını yol açar: altın biriktirip öne geçilmez.', kanit: () => ({ yap: '1. perdeden 5. perdeye geç', ad: 'Seviye sınırı', once: capOf(0), sonra: capOf(40) }) },
  { a: 'bolum', b: 'baski', ne: 'Baskı yol boyunca artar, her yeni perdede azıcık iner.', kanit: () => ({ yap: 'Bölüm 1 → 50', ad: 'Baskı (yüzde)', once: pressureAt(1) * 100, sonra: pressureAt(50) * 100, d: 0 }) },
  { a: 'bolum', b: 'guc', ne: 'Rakip gücü bölümle büyür; 500 ile 600 arası en dik yeridir.', kanit: () => ({ yap: 'Bölüm 1 → 50', ad: 'Rakip canı (kat)', once: growthAt(1).hp, sonra: growthAt(50).hp }) },
  { a: 'bolum', b: 'oda', ne: 'Bütçe büyür, yeni kurgular açılır.', kanit: () => ({ yap: 'Bölüm 11 → 99', ad: 'Odanın bütçesi', once: budgetAt(11), sonra: budgetAt(99) }) },
  { a: 'bolum', b: 'boss', ne: 'İlk çağın bossları her perdede yeni hamle öğrenir; sonra her bossun takımı ayrıdır.', kanit: () => { const n = act => Object.values(ROLES.bekci.moves).filter(m => m.from <= act).length; return { yap: 'Perde 1 → 3', ad: 'Bildiği hamle', once: n(1), sonra: n(3) }; } },
  { a: 'bolum', b: 'altin', ne: `Her perde öncekinden ${CURVES.gold.act} altın fazla verir. Tekrar oynanan yarısını.`, kanit: () => ({ yap: 'Bölüm 1 → 91', ad: 'Odanın altını', once: goldAt(1), sonra: goldAt(91) }) },
  { a: 'bolum', b: 'kayit', ne: 'Oda biter bitmez yazılır; sonuç ekranını beklemez.', kanit: () => { const s = freshSave(); clearRoom(s, 1, 1); return { yap: '1. bölümü bitir', ad: 'Kaldığın yer', once: 'Yok', sonra: `Bölüm ${s.kosu.bolum}` }; } },
  { a: 'baski', b: 'rakipler', ne: 'Daha sık, daha kalabalık ve daha kısa uyarıyla saldırırlar.', kanit: () => ({ yap: 'Bölüm 1 → 100', ad: 'Kaçış süren (sn)', once: H.attack.lock * at(1).lock, sonra: H.attack.lock * at(100).lock }) },
  { a: 'baski', b: 'can', ne: 'Aynı darbe daha çok can götürür.', kanit: () => ({ yap: 'Bölüm 1 → 100', ad: 'Hamleci\'nin darbesi', once: H.attack.dmg * at(1).dmg, sonra: H.attack.dmg * at(100).dmg }) },
  { a: 'guc', b: 'rakipler', ne: 'Güçlenmediysen aynı rakibi daha uzun kesersin.', kanit: () => ({ yap: 'Bölüm 1 → 100', ad: 'Hamleci\'nin canı', once: H.hp, sonra: H.hp * growthAt(100).hp }) },
  { a: 'guc', b: 'denge', ne: 'Balçak yükselmezse sersemletmek zorlaşır.', kanit: () => ({ yap: 'Bölüm 1 → 100', ad: 'Hamleci\'nin dengesi', once: H.poise, sonra: H.poise * growthAt(100).poise }) },
  { a: 'guc', b: 'can', ne: 'Zırh yükselmezse daha az darbeye dayanırsın.', kanit: () => ({ yap: 'Bölüm 1 → 100', ad: 'Darbe katı', once: growthAt(1).dmg, sonra: growthAt(100).dmg }) },
  { a: 'guc', b: 'boss', ne: 'Boss da aynı oranda dayanıklılaşır.', kanit: () => ({ yap: 'Bölüm 10 → 100', ad: 'Bekçi\'nin canı', once: ROLES.bekci.hp * growthAt(10).hp, sonra: ROLES.bekci.hp * growthAt(100).hp }) },
  { a: 'oda', b: 'rakipler', ne: `Dalgalar gelir; kimse ${FAIR} birimden uzaktan vuramaz.`, kanit: () => ({ yap: 'Bölüm 1 → 99', ad: 'Rakip sayısı', once: foes(1), sonra: foes(99) }) },
  { a: 'altin', b: 'demirci', ne: 'Döv düğmesi ancak altının yetince yanar.', kanit: () => { const s = freshSave(), once = blocked(s, 'namlu'); s.altin = priceOf(0); return { yap: `${priceOf(0)} altın kazan`, ad: 'Namlu', once: once === 'altin' ? 'Kapalı' : 'Açık', sonra: upgrade(s, 'namlu') ? 'Dövüldü' : 'Kapalı' }; } },
  { a: 'can', b: 'bolum', ne: 'Bitince perdenin başına dönersin.', kanit: () => ({ yap: '17. bölümde düş', ad: 'Başladığın bölüm', once: 17, sonra: ACT + 1 }) },
  { a: 'can', b: 'kayit', ne: 'Çıkarsan aynı canla dönersin: çıkıp girmek iyileştirmez.', kanit: () => { const s = freshSave(); leaveRoom(s, 1, 0.4); return { yap: 'Canın %40 iken çık', ad: 'Dönüş canın', once: '%100', sonra: `%${s.kosu.can * 100}` }; } },
  { a: 'kayit', b: 'demirci', ne: 'Her dövme hemen yazılır, açılışta denetlenir.', kanit: () => { const s = freshSave(); s.demirci.seviye.namlu = 999; return { yap: 'Kayda 999 yazılsa', ad: 'Açılan seviye', once: 999, sonra: openSave(s).save.demirci.seviye.namlu }; } },
  { a: 'kapi', b: 'kayit', ne: 'Kapı açılmadan v2 kaydı okunmaz, hiçbir şey yazılmaz.', kanit: () => ({ yap: 'Admin girişi', ad: 'v2 kaydı', once: 'Kapalı', sonra: 'Açık' }) },
  { a: 'rakipler', b: 'goruntu', ne: 'Darbe yiyince ekran sarsılır ve kızarır.', kanit: () => ({ yap: 'Darbe ye', ad: 'Sarsıntı', once: 0, sonra: shakeOf({ type: 'yara' }) }) },
  { a: 'vur', b: 'ses', ne: 'Kritik daha tok duyulur ve savaşı daha uzun dondurur.', kanit: () => ({ yap: 'Vuruşun kritik olsun', ad: 'Donma (ms)', once: freezeOf({ type: 'isabet' }), sonra: freezeOf({ type: 'isabet', crit: true }) }) },
  { a: 'girdi', b: 'ulti', ne: 'Dolmadan veya rakip yokken basış harcanmaz.', kanit: () => ({ yap: 'Dolu ultiye bas', ad: 'Dolum (yüzde)', once: 100, sonra: lab.measureUlti(base, 'yargi').left * 100, d: 0 }) },
  { a: 'altin', b: 'run', ne: 'Element bir kez alınır, sonra istediğin yuvaya takılır.', kanit: () => { const s = owned(ACT * ELEMENTS.ayaz.perde), once = s.altin; buy(s, ELEMENTS.ayaz, 'ayaz', s.runler.acik); return { yap: 'Ayaz\'ı al', ad: 'Altının', once, sonra: s.altin }; } },
  { a: 'altin', b: 'tilsim', ne: 'Kale Muskası bedavadır, ötekiler altınla alınır.', kanit: () => { const s = owned(ACT * CHARMS.tuy.perde), once = s.altin; buy(s, CHARMS.tuy, 'tuy', s.tilsim.acik); return { yap: 'Ak Tüy\'ü al', ad: 'Altının', once, sonra: s.altin }; } },
  { a: 'altin', b: 'ulti', ne: 'Altın ultiyi açar ve üç basamak güçlendirir.', kanit: () => { const s = owned(ACT * ULTIS.firtina.perde); setUlti(s, 'firtina'); const once = activeUlti(s).power; raiseUlti(s, 'firtina'); return { yap: 'Bir basamak güçlendir', ad: 'Fırtınanın gücü (kat)', once, sonra: activeUlti(s).power }; } },
  { a: 'bolum', b: 'run', ne: 'Yuvaları ve elementleri geçilen perde açar.', kanit: () => { const n = at => SLOTS.filter((_, i) => slotOpen(owned(at), i)).length; return { yap: '1. perdeden 5. perdeye geç', ad: 'Açık yuva', once: n(0), sonra: n(40) }; } },
  { a: 'bolum', b: 'tuzak', ne: 'İlk tuzak 5. bölümdedir; sayısı ve türü yol boyunca artar.', kanit: () => ({ yap: 'Bölüm 1 → 99', ad: 'Odadaki tuzak', once: roomPlan(1).traps.length, sonra: roomPlan(99).traps.length }) },
  { a: 'run', b: 'takim', ne: 'Üç yuva üç savuruşundur; üçüncüsü DÖN\'e de işler.', kanit: () => { const s = owned(ACT), read = () => ELEMENTS[gearOf(s).runes[0]]?.ad || 'Yok', once = read(); setRune(s, 0, 'kor'); return { yap: 'İlk yuvaya Kor tak', ad: '1. savuruşun elementi', once, sonra: read() }; } },
  { a: 'tilsim', b: 'takim', ne: 'İki yuva. Aynı tılsım ikinci kez takılmaz.', kanit: () => { const s = owned(ACT * 2), read = () => gearOf(s).charms.filter(Boolean).length, once = read(); setCharm(s, 0, 'muska'); return { yap: 'Kale Muskası\'nı tak', ad: 'Takılı tılsım', once, sonra: read() }; } },
  { a: 'takim', b: 'ulti', ne: 'Darbesi ilk savuruşun katıdır: Demirci büyüdükçe o da büyür.', kanit: () => ({ yap: 'Namlu 0 → 10', ad: 'Yargı\'nın darbesi', once: lab.measureUlti(base, 'yargi').dmg, sonra: lab.measureUlti(kitOf(forge({ namlu: 10 })), 'yargi').dmg }) },
  { a: 'vur', b: 'run', ne: 'Değen kılıç rakipte iz bırakır; iz 4 saniye durur.', kanit: () => ({ yap: 'Kor takılıyken vur', ad: 'Rakipteki iz', once: 'Yok', sonra: ELEMENTS[lab.measureReaction(base, 'kor', 'kor').mark].ad }) },
  { a: 'run', b: 'denge', ne: 'Kırılma (Ayaz ile Şimşek) dengeyi bir anda bozar.', kanit: () => ({ yap: 'Ayaz izine Şimşek değdir', ad: 'Bozduğu denge', once: base.swing[1].poise, sonra: lab.measureReaction(base, 'ayaz', 'simsek').poise }) },
  { a: 'run', b: 'rakipler', ne: 'Kırağı (Ayaz ile Pas) rakibi bir an dondurur.', kanit: () => ({ yap: 'Ayaz izine Pas değdir', ad: 'Rakibin hızı', once: 1, sonra: lab.measureReaction(base, 'ayaz', 'pas').haste }) },
  { a: 'tuzak', b: 'run', ne: 'Tuzaklar da element taşır: izli rakip üstünde tepkimeye girer.', kanit: () => ({ yap: 'Kor izli rakibi Buz\'a çek', ad: 'Tepkime', once: 'Yok', sonra: REACTIONS[reactionOf('kor', TRAP_RUNE.buz)].ad }) },
  { a: 'tuzak', b: 'rakipler', ne: 'Rakibini üstüne çek veya it: senin silahındır.', kanit: () => ({ yap: 'Hamleci\'yi Diken\'e it', ad: 'Kalan canı', once: H.hp, sonra: Math.max(0, H.hp - lab.measureTrap('diken', 'hamleci', 1).dmg) }) },
  { a: 'tuzak', b: 'can', ne: 'Uyarısı hiçbir zorlukta kısalmaz; üstünde durursan can gider.', kanit: () => ({ yap: 'Diken\'in üstünde dur', ad: 'Canın', once: base.hp, sonra: base.hp - lab.measureTrap('diken', 'sen', 1).dmg }) },
  { a: 'atil', b: 'ulti', ne: 'Kusursuz kaçınma on vuruş kadar doldurur; aynı atılışta geçilen sonraki darbeler az doldurur.', kanit: () => ({ yap: 'Bir vuruş yerine bir kusursuz', ad: 'Dolum (yüzde)', once: lab.measureCharge({ vur: 1 }) * 100, sonra: lab.measureCharge({ kusursuz: 1 }) * 100, d: 1 }) },
  { a: 'atil', b: 'tilsim', ne: 'Ak Tüy kusursuz kaçınmayı bekler.', kanit: () => ({ yap: 'Ak Tüy ile kusursuz kaçın', ad: 'Dönen can', once: 0, sonra: lab.measureMend(base, { perfects: 1 }) }) },
  { a: 'vur', b: 'ulti', ne: 'Her isabet azar azar doldurur; ulti kendi kendini doldurmaz.', kanit: () => ({ yap: 'On isabet', ad: 'Dolum (yüzde)', once: 0, sonra: lab.measureCharge({ vur: 10 }) * 100, d: 0 }) },
  { a: 'don', b: 'tilsim', ne: 'Demir Çark, dönüşün kestiği her rakip için kalkan verir.', kanit: () => ({ yap: 'Üç rakibi dönüşle kes', ad: 'Kalkanın', once: 0, sonra: lab.measureGuard(base, { cut: 3 }) }) },
  { a: 'tilsim', b: 'can', ne: `Odadaki bütün iyileşme canının %${HERO.heal * 100}'inde, kalkan %${HERO.shield * 100}'sinde durur.`, kanit: () => ({ yap: 'Kan Taşı ile dört rakip düşür', ad: 'Dönen can', once: 0, sonra: lab.measureMend(base, { kills: 4 }) }) },
  { a: 'can', b: 'tilsim', ne: `Son Nefes canın %${CHARM.last.at * 100}'in altına inince uyanır, odada bir kez.`, kanit: () => ({ yap: 'Canın azalsın', ad: 'Son Nefes', once: 'Uyuyor', sonra: `%${CHARM.last.shield * 100} kalkan` }) },
  { a: 'ulti', b: 'rakipler', ne: 'Yargı önündeki sırayı tek darbede biçer.', kanit: () => ({ yap: 'Hamleci\'ye Yargı', ad: 'Kalan canı', once: H.hp, sonra: Math.max(0, H.hp - lab.measureUlti(base, 'yargi').dmg) }) },
  { a: 'ulti', b: 'can', ne: `Sığınak kalkan verir, ${FIELDS.siginak.time} saniye içinde duranı azar azar iyileştirir.`, kanit: () => ({ yap: 'Sığınak ser', ad: 'Kalkanın', once: 0, sonra: lab.measureUlti(base, 'siginak').shield }) },
  { a: 'takim', b: 'ayna', ne: 'Ayna senin takımından doğar: sen güçlendikçe o da güçlenir, ama biraz geriden.', kanit: () => ({ yap: 'Namlu 0 → 20', ad: 'Acemi\'nin canı', once: lab.measureMirror(base, 0).hp, sonra: lab.measureMirror(kitOf(forge({ namlu: 20 })), 0).hp }) },
  { a: 'don', b: 'ayna', ne: 'Dönüşünü görünce atılır; her atılış bir hakkını yer.', kanit: () => { const { once, sonra } = lab.measureEvade(); return { yap: 'Gerçek Ayna\'nın dibinde dön', ad: 'Atılış hakkı', once, sonra }; } },
  { a: 'ulti', b: 'ayna', ne: 'Ultinin hazırlığını da görür: alt kademeler geç, üst kademeler vaktinde.', kanit: () => ({ yap: 'Acemi yerine Gerçek Ayna', ad: 'Ultini görmesi (sn)', once: lab.measureSight(0, 'ulti'), sonra: lab.measureSight(5, 'ulti') }) },
  { a: 'bolum', b: 'ayna', ne: `Kademeleri yol açar: ilki 1. perdenin, sonuncusu ${tierOpensAt(TIERS.length - 1)}. perdenin bossuyla.`, kanit: () => { const n = acts => TIERS.filter((_, i) => tierOpensAt(i) <= acts).length; return { yap: '1. perdeden 10. perdeye geç', ad: 'Yolu açılan kademe', once: n(0), sonra: n(10) }; } },
  { a: 'ayna', b: 'can', ne: 'Darbesi senin canından türer: Zırh büyüse de kaç darbeye dayandığın pek değişmez.', kanit: () => { const t = TIERS[0], dmg = ROLES.ayna.moves.savur.dmg; return { yap: 'Acemi\'nin kesiğini ye', ad: 'Canın', once: base.hp, sonra: base.hp - lab.measureWound(base, { dmg, pressure: t.baski, growth: mirrorGrowth(base, 0) }).life }; } },
  { a: 'ayna', b: 'kirik', ne: 'Her kademe öder. İlk zafer iki kat, sonra günde bir kez ve günün payı bitene kadar.', kanit: () => { const s = owned(ACT); winDuel(s, 0, 1); return { yap: 'Acemi\'yi ilk kez yen', ad: 'Kırık', once: 0, sonra: s.kirik }; } },
  { a: 'kirik', b: 'kostum', ne: 'Kırık kostümü açar ve güçlendirir. Altısının bedeli aynıdır.', kanit: () => { const s = Object.assign(owned(ACT), { kirik: 9 }), once = gearOf(s).costume.power; raiseCostume(s, 'kizil'); return { yap: 'Kızıl Pelerin\'i güçlendir', ad: 'Kostümün gücü (kat)', once, sonra: gearOf(s).costume.power }; } },
  { a: 'kirik', b: 'ulti', ne: 'Kırık, ultiye altından ayrı beş basamak daha verir.', kanit: () => { const s = Object.assign(owned(ACT * ULTIS.firtina.perde), { kirik: 9 }); setUlti(s, 'firtina'); const once = activeUlti(s).power; raiseUlti(s, 'firtina', 'kirik'); return { yap: 'Kırık ile bir basamak', ad: 'Fırtınanın gücü (kat)', once, sonra: activeUlti(s).power }; } },
  { a: 'kostum', b: 'takim', ne: 'Hazır sayıların yerinde kalır; kostüm yalnızca kendi kuralını getirir.', kanit: () => ({ yap: 'Gece Kuşağı giy', ad: 'Kusursuz aralığı (sn)', once: lab.measureWindow(base, 'kizil'), sonra: lab.measureWindow(base, 'gece') }) },
  { a: 'kostum', b: 'don', ne: 'Yel Kaftanı DÖN\'e ikinci bir kesik ekler.', kanit: () => ({ yap: 'Kaftanla dön', ad: 'İkinci kesiğin götürdüğü', once: 0, sonra: lab.measureGuise(base, 'kaftan') }) },
  { a: 'don', b: 'gorev', ne: 'Sayaçlar savaşın kendi haberlerinden artar; ayrıca bir şey yapman gerekmez.', kanit: () => ({ yap: 'Dönüşle üç isabet yap', ad: 'Dönüş talimi', once: 0, sonra: lab.measureTask(3) }) },
  { a: 'gorev', b: 'altin', ne: 'Biten görevler altın öder, üçü birlikte prim getirir.', kanit: () => ({ yap: 'Üçüncü görevi de bitir', ad: 'Günün altını', once: lab.measureDaily(1, 2), sonra: lab.measureDaily(1, 3) }) },
  { a: 'bolum', b: 'gorev', ne: 'Ödül, ulaştığın en ileri perdeyle büyür.', kanit: () => ({ yap: '1. perdeden 10. perdeye geç', ad: 'Günün altını', once: lab.measureDaily(1, 3), sonra: lab.measureDaily(10, 3) }) },
  { a: 'altin', b: 'vitrin', ne: 'Artan altın görünüşe gider. Parça bir kez alınır, hep senindir.', kanit: () => ({ yap: 'Kor izini al', ad: 'Keseden çıkan altın', once: 0, sonra: lab.measurePiece('iz', 'kor') }) },
  { a: 'bolum', b: 'vitrin', ne: 'Geçtiğin perdeler bazı parçaları kendiliğinden açar.', kanit: () => ({ yap: '3. perdeyi geç', ad: 'Fırtına izi', once: openOf('iz', 'firtina', {}), sonra: openOf('iz', 'firtina', { bolum: ACT * 3 }) }) },
  { a: 'ayna', b: 'vitrin', ne: 'Yendiğin kademeler ayna işlemeli parçaları açar.', kanit: () => ({ yap: '3. kademeyi yen', ad: 'Ayna izi', once: openOf('iz', 'ayna', {}), sonra: openOf('iz', 'ayna', { ayna: 3 }) }) },
  { a: 'gorev', b: 'vitrin', ne: 'Biten görevlerin toplamı da parça açar.', kanit: () => ({ yap: 'On beşinci görevi bitir', ad: 'Gün Doğumu izi', once: openOf('iz', 'gunes', { gorev: 14 }), sonra: openOf('iz', 'gunes', { gorev: 15 }) }) },
  { a: 'bolum', b: 'ocak', ne: '500\'ü geçince ocak yanar; sonraki her boss Çatlak Özü bırakır, büyük bosslar iki tane.', kanit: () => ({ yap: 'Bölüm 500 → 550', ad: 'Çatlak Özü', once: shardsOf(500), sonra: shardsOf(550) }) },
  { a: 'altin', b: 'ocak', ne: 'Demirci dolunca altının işi kırılımlardır.', kanit: () => { const s = owned(500), say = () => (emberOpen(s) ? 'Yanıyor' : 'Sönük'), once = say(); crossGate(s); return { yap: 'Büyük Kapı\'dan geç', ad: 'Ocak', once, sonra: say() }; } },
  { a: 'ocak', b: 'takim', ne: 'Seçtiğin kırılımlar takımla savaşa girer; hazır sayıların değişmez.', kanit: () => ({ yap: 'Çelik Yankısı\'nı üçüncü kademeye çıkar', ad: '3. savuruşun götürdüğü', once: lab.measureFracture(base, 0), sonra: lab.measureFracture(base, 3) }) },
  { a: 'bolum', b: 'hikaye', ne: 'Yüz bölüm bir çağdır. İkinci Kitap, 500\'den sonra Büyük Kapı\'dan geçilince açılır.', kanit: () => { const s = owned(500), once = s.hikaye.kitap; crossGate(s); return { yap: '500\'ü geç, Büyük Kapı\'dan yürü', ad: 'Kitap', once, sonra: s.hikaye.kitap }; } },
  { a: 'hikaye', b: 'ocak', ne: 'İkinci Kitap Demirci\'yi Yasak Ocak yapar. Seviyelerin, damgaların ve altının aynen kalır.', kanit: () => { const s = owned(500), once = forgeName(s); crossGate(s); return { yap: 'İkinci Kitap\'ı aç', ad: 'Örsün başında', once, sonra: forgeName(s) }; } },
  { a: 'bolum', b: 'nitelik', ne: `Altı nitelik ${TRAITS.cevik.from} ile ${TRAITS.kindar.from} arasında açılır, payları yol boyunca artar.`, kanit: () => { const n = act => actPlan(act).rooms.reduce((s, r) => s + (r.marks || []).flat().filter(Boolean).length, 0); return { yap: 'Perde 10 → 100', ad: 'Perdedeki nitelikli', once: n(10), sonra: n(100) }; } },
  { a: 'nitelik', b: 'rakipler', ne: 'Rakibin sayısını değil davranışını değiştirir: hızlanır, direnir, yineler veya öç alır.', kanit: () => { const { once, sonra } = lab.measureWard(); return { yap: 'Siperli Hamleci\'ye iki savuruş', ad: 'İşleyen hasar', once, sonra }; } },
  { a: 'kirik', b: 'ocak', ne: 'İkinci ve üçüncü kademe altınla birlikte Kırık da ister.', kanit: () => ({ yap: 'Birinci yerine üçüncü kademeyi kır', ad: 'İstediği Kırık', once: COST.kirik[0], sonra: COST.kirik[2] }) },
  { a: 'vitrin', b: 'goruntu', ne: 'Seçtiğin görünüş takımla savaşa gider; onu yalnızca çizim okur.', kanit: () => ({ yap: 'Zümrüt izini tak', ad: 'Çizilen iz', once: lab.measureTrace('gumus'), sonra: lab.measureTrace('zumrut') }) }
]);
export const linksOf = id => ({ gelen: LINKS.filter(l => l.b === id), giden: LINKS.filter(l => l.a === id) });
/* Etkinin yayılması: bu parçadan başlayınca hangi parçaya kaçıncı adımda varılır. */
export function spread(id) {
  const depth = { [id]: 0 }; let edge = [id];
  while (edge.length) { const next = []; for (const a of edge) for (const l of LINKS) if (l.a === a && !(l.b in depth)) { depth[l.b] = depth[a] + 1; next.push(l.b); } edge = next; }
  return depth;
}

/* ==================== BİR ADIM ==================== */
/* Saniyede 60 kez, hep bu sırayla. simdi(w): o adımda dünyada ne var. */
const ACTS = { free: 'Yürüyor', swing: 'Savuruyor', dash: 'Atılıyor', spin: 'Dönüyor', ulti: 'Ulti kullanıyor', hurt: 'Sarsıldı' }, STATES = { spawn: 'doğuyor', roam: 'yaklaşıyor', windup: 'uyarıyor', strike: 'vuruyor', recover: 'açık kaldı', stagger: 'sersem', hop: 'geri sıçradı', dead: 'düştü' };
const busy = w => w.enemies.filter(e => e.state === 'windup' || e.state === 'strike').length;
export const STEPS = Object.freeze([
  { fn: 'traps.stepTraps', ad: 'Tuzaklar', ico: 'dag', ne: 'Her tuzağın saatini ilerletir: bekler, uyarır, yakar. Buz üstündekini ağırlaştırır.', simdi: w => (w.traps.length ? `${w.traps.length} tuzak, ${w.traps.filter(t => t.state === 'warn').length} uyarıyor` : 'Bu odada tuzak yok') },
  { fn: 'status.wear', ad: 'İzler', ico: 'run', ne: 'Rünün izlerini ve tepkimelerin hâllerini eskitir; yakan iz can götürür.', simdi: w => `${w.enemies.filter(e => Object.keys(e.tags).length).length} rakip etkide` },
  { fn: 'fields.stepFields', ad: 'Alanlar', ico: 'siginak', ne: 'Yere serilen köz yakar, sığınak korur; süresi dolan söner.', simdi: w => (w.fields.length ? `${w.fields.length} alan yerde` : 'Yerde alan yok') },
  { fn: 'hero.stepHero', ad: 'Kahraman', ico: 'kilic', ne: 'Girdiyi okur, hamlesini ilerletir, yürür; kılıç döndüyse keser.', simdi: w => ACTS[w.hero.act] },
  { fn: 'enemies.stalk', ad: 'Av', ico: 'yon', ne: 'Kılıcı değmeden koşup duranı sayar; uzarsa rakipler hızlanır ve önünü keser.', simdi: w => (w.hunt > 0 ? `Baskı %${Math.round(w.hunt * 100)}` : 'Av yok') },
  { fn: 'enemies.giveTurns', ad: 'Sıra', ico: 'hedef', ne: 'Kimin saldıracağına karar verir: izin verilen kadarı, aralıkla.', simdi: w => `${busy(w)} rakip saldırıda` },
  { fn: 'enemies.stepEnemy', ad: 'Rakipler', ico: 'uyari', ne: 'Her rakip yürür, uyarır, kilitlenir, vurur veya açık kalır.', simdi: w => (w.enemies[0] ? `İlk rakip ${STATES[w.enemies[0].state]}` : 'Rakip yok') },
  { fn: 'enemies.stepArrows', ad: 'Oklar', ico: 'atil', ne: 'Uçan oklar ilerler, değdiğini vurur.', simdi: w => `${w.arrows.length} ok havada` },
  { fn: 'enemies.separate', ad: 'Ayırma', ico: 'yon', ne: 'İç içe geçen gövdeleri ayırır; ağır olan az kayar.', simdi: w => `${w.enemies.length + 1} gövde` },
  { fn: 'hooks.hear', ad: 'Kancalar', ico: 'bag', ne: 'Bu adımın haberlerini bekleyen kurallara dağıtır: rün, tılsım ve ulti dolumu.', simdi: w => `${Object.keys(w.hooks).length} olay dinleniyor` },
  { fn: 'battle.direct', ad: 'Yönetmen', ico: 'yol', ne: 'Dalga, boss, oda bitişi, zafer ve yenilgiye bakar.', simdi: w => `Dalga ${w.wave} / ${w.rooms[w.room].length}` },
  { fn: 'fight.react', ad: 'Tepki', ico: 'ses', ne: 'Bu adımın olaylarını sese, donmaya ve sarsıntıya çevirir.', simdi: (w, last) => `Son olay: ${EVENTS.find(e => e.tip === last)?.ad || 'yok'}` },
  { fn: 'scene.draw', ad: 'Çizim', ico: 'oyna', ne: 'Dünyayı okur ve ekrana çizer. Hiçbir şeyi değiştirmez.', simdi: w => `Savaş ${tr(w.time)} sn sürdü` }
]);
const tr = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 });

/* ==================== OLAYLAR ==================== */
/* Motor "şu oldu" der (combat.tell); ses, efekt ve sarsıntı buna bakar. ek: örnek olayın verisi • kim: söyleyen işlev */
const FOE = { a: 0, kind: 'vur' };
export const EVENTS = Object.freeze([
  { tip: 'savurus', ad: 'Savuruş', kim: 'hero.startSwing', ek: { step: 2, a: 0, son: true }, sen: true }, { tip: 'isabet', ad: 'İsabet', kim: 'combat.hitEnemy', ek: { ...FOE, dmg: 10 } }, { tip: 'isabet', ad: 'Kritik', kim: 'combat.hitEnemy', ek: { ...FOE, dmg: 32, crit: true, heavy: true } },
  { tip: 'blok', ad: 'Kalkana çarptı', kim: 'combat.hitEnemy', ek: { ...FOE, a: Math.PI, dmg: 1 } }, { tip: 'kalkan_kir', ad: 'Kalkan kırıldı', kim: 'combat.breakGuard', ek: { a: Math.PI } }, { tip: 'sersem', ad: 'Sersemledi', kim: 'combat.stagger', ek: {} },
  { tip: 'olum', ad: 'Rakip düştü', kim: 'combat.kill', ek: { role: 'hamleci', gold: 6, kind: 'vur' } }, { tip: 'olum', ad: 'Boss düştü', kim: 'combat.kill', ek: { role: 'bekci', gold: 20, boss: true, kind: 'vur' } },
  { tip: 'atil', ad: 'Atılış', kim: 'hero.startDash', ek: { a: 0 }, sen: true }, { tip: 'kusursuz', ad: 'Kusursuz', kim: 'combat.perfect', ek: {}, sen: true }, { tip: 'don_hazir', ad: 'Dönüş hazırlığı', kim: 'hero.startSpin', ek: {}, sen: true }, { tip: 'don', ad: 'Dönüş', kim: 'hero.stepHero', ek: { reach: HERO.spin.reach }, sen: true },
  { tip: 'doldu', ad: 'DÖN doldu', kim: 'hero.sweep', ek: {} }, { tip: 'siper', ad: 'Savuşturdun', kim: 'combat.strikeHero', ek: { a: 0 }, sen: true }, { tip: 'carpti', ad: 'Savrulup çarptı', kim: 'combat.crash', ek: {} },
  { tip: 'iyiles', ad: 'Can geldi', kim: 'combat.heal', ek: { amount: 6 }, sen: true }, { tip: 'yara', ad: 'Darbe yedin', kim: 'combat.strikeHero', ek: { a: 0, dmg: 14, role: 'hamleci' }, sen: true }, { tip: 'yenilgi', ad: 'Yenildin', kim: 'combat.strikeHero', ek: {}, sen: true },
  { tip: 'uyari', ad: 'Uyarı', kim: 'enemies.startWindup', ek: { role: 'hamleci', kind: 'hamle' } }, { tip: 'kilit', ad: 'Kilitlendi', kim: 'enemies.prepare', ek: { role: 'hamleci', kind: 'hamle' } }, { tip: 'saldiri', ad: 'Saldırdı', kim: 'enemies.prepare', ek: { role: 'hamleci', kind: 'hamle' } },
  { tip: 'yere_vur', ad: 'Yere vurdu', kim: 'enemies.STRIKE.darbe', ek: { a: Math.PI, reach: 122 } }, { tip: 'duvar', ad: 'Duvara çarptı', kim: 'enemies.STRIKE.hamle', ek: {} }, { tip: 'sicra', ad: 'Okçu geri sıçradı', kim: 'enemies.hopAway', ek: { a: 0 } }, { tip: 'sicra', ad: 'Ayna atıldı', kim: 'mirror.hop', ek: { a: 0 } }, { tip: 'ok_at', ad: 'Ok attı', kim: 'enemies.shoot', ek: { a: Math.PI } }, { tip: 'ok_kes', ad: 'Ok kesildi', kim: 'hero.stepHero', ek: {} }, { tip: 'ok_sap', ad: 'Ok saplandı', kim: 'enemies.stepArrows', ek: { a: Math.PI } },
  { tip: 'tuzak_uyari', ad: 'Tuzak uyardı', kim: 'traps.stepTraps', ek: { trap: 'diken' } }, { tip: 'tuzak', ad: 'Diken fırladı', kim: 'traps.stepTraps', ek: { trap: 'diken', a: 0, r: 66 } }, { tip: 'tuzak', ad: 'Yıldırım düştü', kim: 'traps.stepTraps', ek: { trap: 'yildirim', a: 0, r: 98 } }, { tip: 'tuzak', ad: 'Alev çıktı', kim: 'traps.stepTraps', ek: { trap: 'ates', a: 0, r: 290 } },
  { tip: 'tepkime', ad: 'Tepkime', kim: 'runes.react', ek: { id: 'buhar', r: 125 } },
  { tip: 'kostum', ad: 'Yarım ay fırladı', kim: 'costumes.show', ek: { id: 'kizil', a: 0, len: 250 }, sen: true }, { tip: 'kostum', ad: 'Yer sarsıldı', kim: 'costumes.show', ek: { id: 'dag', r: 120 } }, { tip: 'kostum', ad: 'Kalkan geri patladı', kim: 'costumes.show', ek: { id: 'sur', r: 135 }, sen: true },
  { tip: 'pasif', ad: 'Kılıç ısındı', kim: 'instinct.show', ek: { id: 'isindi' }, sen: true }, { tip: 'pasif', ad: 'Kızgın Uç', kim: 'instinct.show', ek: { id: 'kor', a: 0 } }, { tip: 'pasif', ad: 'Gümüş Kanama', kim: 'instinct.show', ek: { id: 'kanama' }, sen: true },
  { tip: 'uyanis', ad: 'Kor Aşımı', kim: 'awaken.show', ek: { id: 'kor', r: 130 } }, { tip: 'uyanis', ad: 'Kırık Yemin', kim: 'awaken.show', ek: { id: 'yemin', r: 128 }, sen: true },
  { tip: 'kacis', ad: 'Sevgili kaçtı', kim: 'lover.flee', ek: { role: 'bekci', gold: 20 } }, { tip: 'faz', ad: 'Tutulma bozuldu', kim: 'lover.crown', ek: { n: 2 } }, { tip: 'muhur_uyari', ad: 'Mühür uyardı', kim: 'lover.laySeals', ek: { r: 84 }, sen: true }, { tip: 'muhur', ad: 'Mühür patladı', kim: 'seals.stepSeals', ek: { r: 84 } },
  { tip: 'davul', ad: 'Davul vurdu', kim: 'enemies.drum', ek: { r: 240 } }, { tip: 'kizdi', ad: 'Nitelikli öfkelendi', kim: 'enemies.stepEnemy', ek: {} }, { tip: 'siper_dustu', ad: 'Siperi düştü', kim: 'combat.hitEnemy', ek: {} },
  { tip: 'kirilim', ad: 'Çatlak Zemin', kim: 'embers.flare', ek: { id: 'deprem', r: 130 } }, { tip: 'kirilim', ad: 'İnfaz', kim: 'embers.flare', ek: { id: 'infaz' } }, { tip: 'kirilim', ad: 'Kor Akışı', kim: 'embers.flare', ek: { id: 'akis' }, sen: true },
  { tip: 'kalkan', ad: 'Kalkan geldi', kim: 'combat.guardUp', ek: { amount: 12 }, sen: true }, { tip: 'ulti_hazir', ad: 'Ulti doldu', kim: 'ulti.add', ek: {}, sen: true }, { tip: 'ulti_basla', ad: 'Ulti hazırlığı', kim: 'hero.startUlti', ek: { id: 'yargi', a: 0 }, sen: true }, { tip: 'ulti', ad: 'Yargı indi', kim: 'ulti.stepUlti', ek: { id: 'yargi', a: 0 }, sen: true }, { tip: 'ulti', ad: 'Fırtına başladı', kim: 'ulti.stepUlti', ek: { id: 'firtina', a: 0 }, sen: true }, { tip: 'ulti', ad: 'Sığınak serildi', kim: 'ulti.stepUlti', ek: { id: 'siginak', a: 0 }, sen: true },
  { tip: 'cakil', ad: 'Yere çakıldı', kim: 'enemies.STRIKE.atla', ek: { r: 94 } }, { tip: 'cekti', ad: 'Zincir çekti', kim: 'enemies.kanca', ek: { a: 0 }, sen: true }, { tip: 'halka', ad: 'Halka', kim: 'enemies.STRIKE.halka', ek: { reach: 430, time: 0.78 } }, { tip: 'yarik', ad: 'Yarık', kim: 'enemies.STRIKE.yarik', ek: { a: Math.PI, len: 430 } }, { tip: 'ofke', ad: 'Öfkelendi', kim: 'enemies.stepEnemy', ek: {} }, { tip: 'cagri', ad: 'Yardım çağırdı', kim: 'battle.watchBoss', ek: {} },
  { tip: 'oda', ad: 'Oda başladı', kim: 'battle.enterRoom', ek: { room: 0, bolum: 1 }, sen: true }, { tip: 'dogus', ad: 'Rakip doğdu', kim: 'battle.place', ek: {} }, { tip: 'temiz', ad: 'Oda temizlendi', kim: 'battle.direct', ek: { room: 0, bolum: 1, gold: 11 }, sen: true }, { tip: 'zafer', ad: 'Perde bitti', kim: 'battle.direct', ek: {}, sen: true }
]);
export const eventOf = (e, x, y) => ({ type: e.tip, x, y, ...e.ek });
export const echoOf = e => { const x = eventOf(e, 0, 0); return { ses: soundOf(x), donma: freezeOf(x), sarsinti: shakeOf(x) }; };
