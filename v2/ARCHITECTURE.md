# Kılıç Ustası: Arena v2 — mimari

v2'nin motoru sıfırdan ve **parça parça** yazılıyor. Bir parça bitince oynanır, onaylanmadan sonrakine geçilmez. Sayılar botlara göre değil,
gerçek oyuncunun oynayışına göre ayarlanır. Bu belge yalnızca **yazılmış olanı** anlatır; gelecek sistemin kuralı, o sistemle birlikte gelir.

| Parça | İçerik | Durum |
|---|---|---|
| 1 | Hareket, VUR, ATIL, Hamleci | Yazıldı |
| 2 | DÖN, Okçu, Kalkanlı | Yazıldı |
| 3 | Bölüm akışı ve ilk boss | Yazıldı |
| 4 | Altın ve Demirci | Yazıldı |
| 5 | Ustalık | Yazıldı |
| – | Arayüz: menü, sayfalar, savaş ekranı, ses ve his ayarları. Yeni kural yok | Yazıldı |
| – | Motor Odası: motorun içini gösteren admin bölümü. Yeni kural yok | Yazıldı |
| 6 | Paket 1: Tuzaklar, Rünler, Tılsımlar, Ulti | Yazıldı |
| 7 | Paket 2: Ayna Düellosu, Kostümler, Günlük Görevler, Vitrin | Yazıldı |
| 8 | Hikâye, Dilim 0: kayıt alanları, dövüş kontratı, metin ve müzik klasörleri. Oyunda görünen değişiklik yok ([STORY.md](STORY.md)) | Yazıldı |
| 9 | Uzun yol: 1000 bölüm, on çağ, yüz boss, 550 güç tavanı, Yasak Ocak, üç rakip, altı nitelik, Ayna'nın yansımaları | Yazıldı |
| 10 | Hikâyenin mekanik iskeleti: Alaz ve Sera kitleri, 500 → 501 kırılımı, Uyanış Katmanı, Savaş DNA'sı, 750 ve 1000 düelloları | Yazıldı |
| 11 | Kalibrasyon: tek parça tırmanış, ekonomi, Ayna, evrimleşmiş rakipler, kahraman seçimi ve sahneler | Yazıldı |
| 12 | Admin Modu: test sürümünün Ayarlar'dan ve duraklatma kartından açılan çekmecesi. Yeni kural yok | Yazıldı |
| 13 | Görünüş: eklemli çizim motoru, bütün bedenler, giysiler ve kılıçlar; her sekmede canlı Sığınak; Admin'de görsel deneme ve kanon hikâye özeti. Yeni kural yok | Yazıldı |
| 14 | Mağaza ve Online kapısı: yalnızca arayüz ve kilit, ikisi de etkin değil. Yeni kural yok | Yazıldı |
| 15 | Faz 5A: aşamalı görünürlük, on çağ arenası ve tehlikesi, ortam sesleri, Sonsuz Çember | Yazıldı |
| 16 | Faz 5B: sekiz ölçütlü Savaş DNA'sı ve Bilek Karnesi, başarımlar ve unvanlar, Oyuncu Profili, isteğe bağlı ödüllü reklam altyapısı (Test Modu), dört raflı Mağaza | Yazıldı |
| 17 | Bakım: yatay Mağaza, tek açıklamalı ekranlar ve üst bardaki `+`, yavaşlatılmış ara sahneler, Sonsuz Çember'in kaldığı andan dönmesi, günlük ödül zincirleri, Vitrin Premium'un pasifleri, görünüşü güçten ayrılan kostümler, rozetli kimlik kartı ve rakip gözü | Yazıldı |

## Kilitli kararlar

| Karar | Kural |
|---|---|
| Bölüm yapısı | Hedef 1000 bölüm = 100 perde × 10 oda. Oda yaklaşık 10–15 sn, her 10. oda boss. Her 50. bölüm büyük boss, her 100 bölüm bir çağdır (`road.js`, `bosses.js`, `story.js`) |
| Yenilgi | Perdenin ilk odasına döndürür. Örnek: 47'de yenilen 41'den başlar. Kazanılan altın kalır |
| Hikâye | İki kitap: 1–500 "Yemin ve Küller", 501–1000 "Kırık Yemin". 500 ihanettir, asıl final 1000'dir ([STORY.md](STORY.md)) |
| Güç tavanı | Güç 1000'e kadar artar ama daralır. 500'e kadar düz büyür; sonra Demirci'nin her seviyesi bir öncekinden az verir (110. seviye, 991. bölüm), Ustalık 550'de 15. puanda durur. Kostüm, rün ve ultinin 501+ kademeleri ham güç değil, davranış verir |
| Ortak ölçü | Savuruş ve DÖN dışındaki her darbe `kit.base` ile büyür, "ilk savuruş" ile değil. "Son savuruş" `isComboFinisher` ile sorulur, sabit sırayla değil |
| Zorluk | Rakip canı şişirilerek veya kaçılamaz tek darbeyle artmaz. Hep aynı yöne koşarak vurmak kazandırmaz |
| Ekran yönü | Dikey ve yatay desteklenir. Denge, görüş alanı ve uyarı mesafesi dikeye göre kurulur |
| Test kapsamı | Yalnızca admin. Veritabanına yeni rol veya tablo eklenmez |
| Kayıt | v2 sıfırdan başlar. v1 kaydı silinmez ve değiştirilmez. Eski oyuncu final geçişinde yalnızca kozmetik "Kurucu" rozetini alır |

## Katmanlar

```
js/core/*     kurallar. Tarayıcıya ait hiçbir ada dokunmaz (document, window, Date, Math.random …)
js/view/*     çizim. Çekirdeği yalnızca okur; hiçbir kuralı değiştirmez, kabuğu tanımaz
js/atlas/*    Motor Odası'nın bilgisi ve ölçüleri. Yalnızca çekirdeği ve olay tablosunu (view/reactions.js) okur; tarayıcıyı tanımaz
js/shell/*    tarayıcı: ses, kalite, girdi, kayıt, kapı, ekran. Çekirdeği ve çizimi tanımaz
js/fight.js   savaş oturumu: kare döngüsü. Çekirdeği, çizimi ve kabuğu birbirine bağlar; kaydı bilmez
js/lobby.js   savaş dışındaki oyun: menü, yol, antrenman. Savaşı açar, sonucunu kayda işler
js/workshop.js Demirci (501'den sonra Yasak Ocak) ve Ustalık sayfaları: kuralı çekirdekten okur, seçimi kayda işler
js/arsenal.js Rünler ile Tılsım ve Ulti sayfaları: aynı görev, öteki güçler için
js/duel-room.js Ayna Düellosu sayfası: kademe seçimi, düelloyu açma, Kırık
js/endless-room.js Sonsuz Çember: sayfası, koşusu, dalga arası, Mühür Taşı ve yarıda kalan savaşın yazılması; ana menünün büyük düğmesinin sözlerini de verir
js/wardrobe.js Kostümler sayfası: güç ve kozmetik rafı, görünümü sabitleme
js/quests.js Günlük Görevler: günü çevirir, savaşa bağlar, ödülü toplar
js/showroom.js Vitrin sayfası
js/purse.js   kesedeki + düğmesi: paranın kaynaklarını listeler, seçilen ekranı açar
js/market.js  Mağaza sayfası (dört raf, Canlı Önizle) ve ana menüdeki Online düğmesi; satın alma yalnızca bilgi verir
js/fitting.js Mağaza provası: denenen görünüşü sığınağa ve savaşa giydirir. Yalnızca bellektedir
js/profile-room.js Oyuncu Profili: kimlik kartı ve düzenlemesi, rakip gözü, istatistikler, Bilek Karnesi, başarımlar
js/ads-room.js ödüllü düğmeler: kuralı çekirdekten okur, reklamı gösterir, ödülü kayda işler
js/settings.js Ayarlar sayfası: ses ve his, grafik, kayıt, sorun giderme
js/lines.js   hikâye paketinin tek okuyucusu: hangi söz, kime, ne zaman
js/refuge.js  canlı Sığınak: kayıttan sahnenin tarifini çıkarır, her sekmenin tuvalini çalıştırır; js/loops.js Kayıp Döngüler penceresi
js/scenes.js  hikâyenin anları: kahraman seçimi, sahneler, anılar, finaller. Neyin sırası geldiğini story.js söyler, görüleni kayda o işler
js/director.js Sahne Yönetmeni: scenes.json'daki sahneyi savaşın veya sığınağın üstünde oynatır. Kayda yazmaz
js/lore.js    oyuncuya anlatılan metinler: rakipler, ipuçları, hamleler
js/practice.js kuralların canlı gösterimi: ustalık, rün, tılsım, kostüm, rakip tanıtımı, Admin'in geçidi. Savaşın kendi motorunu ve çizimini koşturur
js/atlas-room.js Motor Odası: sekmeler ve gezinme; js/atlas/ ile ekranını bağlar. Yalnızca istenince iner
js/atlas-scenes.js Motor Odası'nın canlı sahneleri: gerçek motor, hazır anlar
js/atlas-story.js Motor Odası'nın Hikâye Önizleme bölümü: altı sığınak, sahneler ve dört final, simgeler, sözler, bantlar
js/atlas-admin.js Admin Modu: yedek, ışınlanma, bayraklar, yükseltmeler, savaşa karışma ve sahne merkezi. Oyun açıldıktan sonra arkadan iner
js/atlas-show.js Admin'in görsel denemesi: sekmeler, dövme, kostümler, rakipler, bosslar, hamleler
js/main.js    giriş: kapı, kayıt, sayfanın yaşam döngüsü
data/i18n/*   ekranın sözleri: tr/en.json oyun, motor.tr/en.json Admin ve Motor Odası, islev.en.json işlev defteri. Oyun bunlardan üretilen .js'leri okur
data/story/*  hikâyenin Türkçe metinleri; en/ aynı şemanın İngilizcesidir. Kod taşımaz, hiçbir dosyayı import etmez; paket.js beş JSON'dan üretilir, kanon.js Admin'in okuduğu özettir
assets/audio/ iki özel müziğin yeri (şimdilik boş); dosya konunca kendiliğinden çalar
```

Bu sınırları `tests/v2.isolation.test.mjs` denetler.
Bu belgedeki sayıları `tests/v2.belge.test.mjs` koddan okur. `tests/v2.duman.mjs` v2'yi başsız tarayıcıda açar: Yemin'i eder, bir oda oynar, Çırak düellosunu 20 sn sürdürür, Admin Modu'yla 500, 750 ve 1000'i ilk ve ikinci kez geçer, yedeğe döner ve yeni döngü başlatır; konsola düşen tek hata CI'yı kırar.
Rünler, Tılsım ve Ulti, Kostümler, Vitrin ve Ayna Düellosu sayfalarını `tests/v2.cephanelik.test.mjs` farklı kayıtlarla kurar ve her düğmesine basar.

| Dosya | Görevi |
|---|---|
| `core/tuning.js` | Savaşın **bütün sayıları**. Başka yere ikinci kez sayı yazılmaz; çizim de uyarı boyunu buradan okur |
| `core/road.js` | Bölüm numarasından oda, baskı, rakip gücü ve altın. Bölüm listesi tutulmaz |
| `core/bosses.js` | Yüz boss: ortak hamle dağarcığı, hamle takımları, cüsse, silah ve öfke |
| `core/forge.js` | Demirci: parçalar, damgalar, ağırlık, bedeller ve bunlardan çıkan savaş takımı (`kitOf`) |
| `core/embers.js` | Yasak Ocak: 501'den sonra parçaların kırılımları, Çatlak Özü'nün hesabı ve kuralların savaşa bağlanması |
| `core/mastery.js` | Ustalık: puan, 18 kural, kuralların sayıları ve takıma işlenmesi (`trained`) |
| `core/battle.js` | Dünya, oda ve dalga akışı, tek adım: `createBattle({ plan, kit, life, seed })`, `step(w, input)`, `isOver(w)` |
| `core/hero.js` | Yürüme, VUR zinciri, ATIL, DÖN, hedef seçimi |
| `core/enemies.js` | Yaklaşma, saldırı sırası, uyarı, vuruş, oklar |
| `core/traits.js` | Nitelikler: açıldıkları bölüm, odadaki payları, etkileri ve yürüyüş tavanı |
| `core/seals.js` | Yere serilen mühürler: Mühürlü nitelik ve Sevgili |
| `core/ground.js` | Tuzakların yeri: tohumlu yerleşim ve uzaklıklar |
| `core/hazards.js` | On çağ tehlikesi: bekle, uyar, vur. Yol da Çember de buradan oynar |
| `core/endless.js`, `void.js`, `endless-ending.js`, `big.js` | Sonsuz Çember: dalgalar, kayıt ve Mühür Taşı; Hiçlik Gücü; finalin nötr kancası; büyük sayılar |
| `core/moment.js` | Savaşın anlık kopyası: yazar, denetler, taze savaşın üstüne açar. Yalnızca Sonsuz Çember kullanır |
| `core/traps.js` | Tuzakların saati: bekle, uyar, yak; rakiplerin tuzaktan çekilişi |
| `core/combat.js` | Darbenin sonucu: hasar, denge, kalkan, itilme, sersemleme, kusursuz kaçınma. Kahramanın canı ve kalkanı, rakibin canı (`wound`) yalnızca burada değişir |
| `core/hooks.js` | Kuralın olaya bağlandığı tek yer: `listen` ve her adımın sonunda `hear` |
| `core/runes.js` | Rünler: yuvalar, beş element, on tepkime |
| `core/charms.js` | Tılsımlar: iki yuva, beş tılsım; hepsi `heal` ve `guardUp` üzerinden |
| `core/ulti.js` | Ulti: dolum, ortak hazırlık, üç ultinin işi, güç basamakları |
| `core/status.js`, `core/fields.js` | Rakibin üstündeki geçici hâller; savaşta yere serilen alanlar |
| `core/mirror.js` | Ayna'nın aklı: gecikmeli göz, niyet puanları, ayaklar, atılış hakkı |
| `core/duel.js` | Düello: altı kademe, dokuz yansıma, açılışları, takımdan türeyen güç, Kırık |
| `core/costumes.js` | Kostümler: altı oynayış, sayıları, basamakları ve savaştaki kancaları |
| `core/outfits.js` | Kozmetik kostümler ve görünüm kuralı: kilidi, son giyilen, sabitlenen (`visibleLook`, `garbOf`). Savaş sayısı taşımaz |
| `core/daily.js` | Günlük Görevler: görev listesi, sayaçlar, ödül |
| `core/day.js` | Takvim: gün yalnızca ileri gider. Düello ve görevler aynı kuralı kullanır |
| `core/showcase.js` | Vitrin: raflar, nadirlik, bedel ve eşikler, tavanlı bonus (`PERK_TOP`, `perksOf`, `perked`, `roadGold`). Hiçbir savaş dosyası onu okumaz; bonus takıma yalnızca `gear.js`'te işlenir |
| `core/goods.js` | Mağaza'nın dört rafı, satın alınanların sahipliği (`ownsGood`, `giveGood`, `cleanGoods`), sığınak temaları, profil çerçeveleri ve Online'ın kilidi (`onlineOpen`). Bedel ve bonus alanı taşımaz |
| `core/ads.js` | Ödüllü reklamın kuralları: ödüller, günlük haklar, kapalı olduğu yerler |
| `core/sources.js` | Kaynakların haritası: hangi para nereden, şu an ne kadar gelir. Yalnızca okur |
| `core/record.js` | Sicil: bütün savaşlardan kalan sayaçlar |
| `core/feats.js` | Başarımlar, kazandırdıkları unvanlar ve görünmeyenlerin maskesi |
| `core/wrist.js` | Bilek Karnesi: alışkanlıklardan oyun tarzı ve Sırça'nın yorumu |
| `core/profile.js` | Oyuncu Profili'nin ve Online paketinin tek kaynağı |
| `core/unlock.js` | Ortak açılma yolu: önce perde, sonra altın. Keseye giren altın da buradan geçer (`earn`) |
| `core/gear.js` | Kayıttan savaş takımı (`gearOf`). Savaş kaydı bilmez, yalnızca takımı okur |
| `core/testbed.js` | Test Modu'nun kaydı: gerçek kaydın istenen bölüme gelmiş kopyası. Hiçbir zaman saklanmaz |
| `core/story.js` | Hikâyenin iskeleti: kahramanlar, çağlar, sahne tetikleri, anılar, finaller, `hikaye` alanının onarımı |
| `core/fighter-kits.js` | Alaz ve Sera'nın dövüş kontratı: ortak tavanlar ve stil farkı. `gear.js` okur, savaş yalnızca takımı görür |
| `core/instinct.js` | İki kahramanın pasifi: Kızgın Uç ve Akış |
| `core/awaken.js` | Uyanış Katmanı: Kostüm Uyanışı, Rün Aşımı, Kırık Yemin. Kademeler, bedeller, metin ve savaştaki tetikler |
| `core/dna.js` | Savaş DNA'sı: sekiz alışkanlığın ölçümü, kayan ortalaması ve onarımı |
| `core/lover.js` | Sevgili (750, 1000): karşıt kitten türeyen hamleler, uyarlanma, can eşiği, kaçış, ikinci faz, mühürler |
| `core/i18n.js` | Dil: algılama, seçilen dil, `txt` ile söz, `live` ile dili izleyen tablo |
| `core/save.js` | Kayıt şeması, onarım, yolun ilerlemesi, antrenman sonuçları |
| `core/timeline.js` | Sahnenin zaman çizelgesi: süre dolunca veya dokununca ilerler, "Atla" kuralı |
| `view/scene.js` | Bir kareyi çizer; diğer `view/` dosyaları onun parçalarıdır |
| `view/circle.js` | Sonsuz Çember'in dönen mührü: savaştaki halkalar ve sayfadaki Mühür Taşı |
| `view/kit.js`, `rig.js`, `motion.js` | Çizim motoru: ortak fırçalar ve hazır parçalar; eklemli beden ve çok noktalı kumaş; hareketin dili |
| `view/heroes.js`, `garb.js`, `blades.js` | İki kahramanın bedeni, altı kostüm, altı kozmetik kostüm ve dört Son Mühür zırhı, kılıçlar |
| `view/foes.js`, `chiefs.js`, `ages.js`, `arms.js` | Sekiz rakip, yüz boss, on çağın giyimi, taşıdıkları silahlar |
| `view/figures.js`, `trails.js`, `ghosts.js`, `wisps.js`, `thrift.js` | Savaşan bedenin hamlesi, kılıç izi, gölge ve yeminin ruhu, çevresinde yaşayan süsler, Düşük seviyenin tutumlu çizimi |
| `view/sanctuary.js`, `rooms.js`, `horizons.js` | Canlı Sığınak: her sekmenin sahnesi, duran eşya, kapının ardındaki on çağ |
| `view/actor.js`, `hammer.js`, `veil.js`, `portraits.js` | Savaş dışında oynayan kişi, çekicin ritmi, sekme geçişi, seçim kartındaki canlı duruş |
| `view/stage.js` | Hikâye sahnelerinin görüntüsü. Zemini, kişileri ve sığınağı kendi dosyalarına çizdirir: savaşın çizimi yenilenince sahneler de yenilenir |
| `view/arena.js`, `epochs.js`, `weather.js`, `perils.js` | Arenanın saklanan resmi; on çağın zemini ve kenarı; havası ve canlı ışığı; tehlikelerin uyarısı ve vuruşu |
| `view/badges.js` | Niteliklerin mühürleri: savaşta rakibin başında, rehberde satırın başında |
| `view/styles.js` | Vitrin'in ve Mağaza'nın renkleri, süslerin gücü, amblemler |
| `view/lustre.js` | Nadir kılıç izinin katmanları ve havada kalan taneleri |
| `view/crest.js` | Amblemin zemindeki ışığı, premium mühür ve unvan kuşağı |
| `view/reactions.js` | Olayın karşılığı: ses, donma, ağır çekim, sarsıntı. Savaş ve Motor Odası aynı tabloyu okur |
| `shell/ui.js` | Arayüzün parçaları: sayfa, kart, düğme, anahtar, soru penceresi, bildirim |
| `shell/icons.js` | Oyunun kendi ikonları. Emoji kullanılmaz: eski cihazda boş kutu görünür |
| `shell/home-screen.js`, `road-screen.js`, `forge-screen.js`, `mastery-screen.js`, `rune-screen.js`, `boon-screen.js`, `duel-screen.js`, `wardrobe-screen.js`, `quest-screen.js`, `showcase-screen.js`, `store-screen.js`, `endless-screen.js`, `side-screens.js` | Menü sayfaları. Hazır veriyi basar; kural ve kayıt bilmez |
| `shell/scene-screen.js` | Çağ kapısı ve anı kartı, siyah açılış ve kahraman seçimi. Basılı tutulan tuş sözü atlatmaz |
| `shell/stage-screen.js` | Büyük sahnelerin katmanı: tuval, alt yazı, başlık, dört mühür kartı; "Atla" ilk izleyişte hiç kurulmaz |
| `shell/scene-sfx.js`, `music.js` | Sahnelerin ses tarifleri; klasöre konan iki müziği bulup çalan parça |
| `shell/profile-screen.js`, `radar.js` | Oyuncu Profili'nin sayfası; Bilek Karnesi'nin sekiz eksenli ağı |
| `shell/ad-screen.js` | Ödüllü reklamın Test Modu penceresi ve ödüllü düğme |
| `shell/feat-band.js` | Başarım bandı |
| `shell/emblem.js`, `speech.js` | Beş simge tek yerden; konuşma balonu ve savaşı durdurmayan bant |
| `shell/fight-screen.js` | Savaşın üstündeki her şey: can, altın, bölüm, boss çubuğu, düğmeler, tanıtım, duraklatma ve sonuç kartları |
| `atlas/admin.js`, `shell/atlas-admin.js`, `css/admin.css` | Admin Modu'nun hesabı ve çekmecesi. İkisini `atlas-admin.js` bağlar |
| `shell/ambience.js` | Ortam sesleri: iki sığınak, on çağ ve Ayna. `audio.js`'in tek bağlamına bağlanır |
| `shell/feel.js`, `shell/back.js` | Ses, ortam, sarsıntı ve titreşim tercihi; telefonun geri tuşu |
| `atlas/lab.js` | Ölçüm: küçük bir savaş kurar, motoru koşturur, çıkan sayıyı okur |
| `atlas/journey.js` | Yolcu: yalnızca kazandığını harcayarak istenen bölüme gelen bir oyuncunun kaydı |
| `atlas/machines.js`, `difficulty.js`, `systems.js`, `buttons.js`, `functions.js` | Hesaplar, zorluk, parçalar ve bağları, düğmeler, işlevlerin birer cümlesi |
| `atlas/calls.js` | Kim kimi çağırır. Elle yazılmaz, `tests/v2.source.mjs` kaynak koddan üretir; kural tablolarının (`HOOKS`) satırları da ağdadır |
| `shell/atlas-screen.js`, `atlas-views.js`, `atlas-lab.js`, `atlas-parts.js`, `css/atlas.css` | Motor Odası'nın ekranı. Bilgiyi `atlas-room.js`'ten alır |

## Diller

- **İki dil: `en` (ana dil ve yedek) ve `tr`.** Tek kaynak `core/i18n.js`'tir. Oyuncu seçmediyse cihazın birincil dili okunur: Türkçe ise `tr`, her başka durumda `en`.
- **Elle seçim** Ayarlar'da ve açılışın köşesindedir; `kua2_ayar` → `dil`'e ve kayıtta `dilTercihi`'ne yazılır, sonraki açılışta cihazın dilini ezer. Kendiliğinden bulunan dil yazılmaz.
- **Kodda söz durmaz:** her yazı `txt('anahtar', { değer })` ile gelir. `{ad}` yer tutucudur, `{n|shard|shards}` İngilizce çoğuldur. Anahtar o dilde yoksa sessizce İngilizcesi gelir.
- **Dil sayfa yenilenmeden değişir.** Bu yüzden modül yüklenirken metin saklanmaz: tablo `live(() => …)` ile kurulur veya alan `get ad()` olur. Bir sözü sabite almak, o sözü eski dilde bırakır.
- **Değiştirmek için** `data/i18n/*.json` veya `data/story/**` düzenlenir, sonra `node tests/v2.paket.mjs` üretilen dosyaları yeniler. Yeni işlevin Türkçe cümlesi `atlas/functions.js`'e, İngilizcesi `islev.en.json`'a yazılır.
- `tests/v2.dil.test.mjs` iki dilin anahtarlarını, yer tutucularını, boş sözleri ve kodda kalmış Türkçeyi denetler; `tests/v2.duman.mjs` canlı geçişi ve taşmayı tarayıcıda ölçer.

## Motorun sözleri

- **Sabit adım.** Motor her zaman 1/60 sn'lik adımla yürür. Ekran 60, 90 veya 120 Hz olsa da savaş aynı hızdadır; çizim iki adımın arasını doldurur.
- **Aynı tohum, aynı girdi, aynı savaş.** Rastgelelik yalnızca `w.random()`'dan gelir. Botlar ve birim testleri oyunun kendi kodunu koşturur; bot dosyaları repoya girmez.
- **Girdi kullanılınca tüketilir.** `input`: `move()`, `held(hamle)`, `consume(hamle, ms)`. Erken basış kabukta saklanır, sırası gelince işler; motor basış yutmaz. Saklama süresi savaşın saatiyle sayılır (VUR 260, ATIL 220, ötekiler 120 ms): vuruş donması ve ağır çekim onu eritmez.
- **Olay iki yere gider.** `tell()` her olayı `w.events`'e yazar: ses ve efekt içindir, `fight.js` okuyup boşaltır; hiçbir kural oraya bakmaz. Aynı olayı bekleyen kural varsa `w.news`'e de yazar.
- **Kurallar kancayla konuşur.** Rün, tılsım, ulti, kostüm ve günlük görev `battle.js` veya `combat.js`'e `if` eklemez; `createBattle`'da `listen(w, { olay: fn })` ile bağlanır. `hear(w)` haberleri aynı adımın sonunda, oda kararından önce dağıtır. Takımda o sistem yoksa kanca da yoktur. Kayda bakan kural (günlük görev) savaşa dışarıdan, `fight.js` → `onBegin` ile bağlanır: savaş kaydı bilmez.
- **Kalite kuralı değiştirmez.** Grafik seviyesini yalnızca çizim okur; uyarılar, can çubukları ve görüş alanı her seviyede aynıdır.

## Dövüşün kuralları

**Saldırı düzeni.** Her rakip aynı yolu izler: izle → kilitlen → vur → açık kal. Uyarının çizildiği alan, vurulan alanın kendisidir. Kilitlenince (beyaz kenar) alan artık
seni izlemez; kaçış süren budur ve hiçbir baskıda 0,24 sn'nin altına inmez.

| Rakip | Saldırısı | Cevabı |
|---|---|---|
| Hamleci | Çizgi boyunca atılır. Duvara çarparsa sersemler | Yana çekil; atılınca açık kalır |
| Okçu | Ok atar. Önü kapalıysa bekler ve yer değiştirir. Dibine girilince geri sıçrar, hemen ok kurar; kilitlenmişse atışını bırakmaz | Yana kay, DÖN ile oku düşür veya araya rakip al. ATIL ile yetiş, yeniden sıçrayamadan kes |
| Kalkanlı | Önüne vurur. Önden gelen VUR'un onda biri geçer | Arkasına ATIL, DÖN ile kalkanını kır veya vurduktan sonra saldır |

- **Adil mesafe.** Rakip `FAIR` mesafesinden uzakta saldırıya başlamaz. Bu mesafe her ekranın kısa kenarına sığar: ekran dışından vurulmazsın.
- **Saldırı sırası.** Aynı anda yalnızca izin verilen kadarı saldırır, iki uyarı arasında boşluk olur. En çok bekleyen önce gelir.
- **Önünü kesme.** Bazı saldırılar koştuğun yerin önüne kurulur; daire çizenin yayı da bilinir (`foresee`). Hep aynı yöne koşan vurulur, yön değiştiren kurtulur.
- **Av.** Kılıcı değmeden koşup durana baskı `HUNT` kadar tırmanır: rakipler hızlanır, az bekler, önünü hep keser. İsabet ve durmak düşürür; dövüşen oyuncu görmez, kenardan sonsuz koşu yaşamaz.
- **Dost ateşi.** Hamle, ok ve kalkanlının darbesi yoldaşına da değer. Yerini iyi seçen oyuncu rakipleri birbirine vurdurur.
- **Denge.** Her darbe dengeyi düşürür; bitince rakip sersemler ve daha çok hasar alır. Her sersemlemede denge büyür, sonsuz kilit olmaz.
- **Kusursuz kaçınma.** Darbeden hemen önceki ATIL rakipleri yavaşlatır ve ATIL'ı geri verir.

**Baskı.** Zorluğun tek girdisi 0–1 arası baskıdır (`axesAt`). Saldıran sayısını, bekleme ve boşluğu, izleme ve kilit süresini, darbeyi, hızı ve önünü kesme olasılığını
birlikte sıkıştırır; rakibin canına dokunmaz. Yolda bölüm numarasından türer (`pressureAt`); antrenmanda Kolay, Orta ve Zor verir.
Yeni perde kısa bir nefesle başlar, sonuna doğru tırmanır.

**Hasar alanı.** Yeni saldırı biçimi eklenince `geometry.js` → `touches`, `enemies.js` → `AIM` ve `STRIKE`, `warnings.js` birlikte değişir. Uyarı ile vuruş aynı `shape` nesnesidir.

## Yol ve boss

- **Odalar.** İlk perde elle kuruludur: her rakip önce tek başına öğrenilir. Sonrası `MIXES` kurgularından, bölümün bütçesiyle ve tohumla kurulur: aynı bölüm herkese aynı odadır, arka arkaya aynı kurgu gelmez.
- **Rakip gücü.** `growthAt` can, denge ve darbeyi yolun o yerinde Demirci, Ustalık, rün, tılsım ve ultiden beklenen güç kadar büyütür: yatırım yapan aynı sürede keser, yapmayan geride kalır.
- **Tavanlar.** Bir odadaki bütün iyileşme (`heal`) canın en çok %25'idir, anlık kalkan (`guardUp`) en çok %20'si. İkisi de `combat.js`'te zorlanır: yeni sistem canı veya kalkanı kendi yazamaz, birim testi kaynağı tarar.
- **Can.** Odalar arasında canın onda biri döner (`breathe`, oda bütçesinden düşmez). Duraklatıp çıkan aynı odaya **çıktığı canla** döner, ama odaya girdiği candan fazlasıyla değil; çıkıp girmek iyileştirmez, yenilgiden kurtarmaz (yenilgi, sonuç ekranı beklenmeden yazılır).
- **Uzun yol.** Yol 1000 bölümdür (`OPEN`). İlk yüz bölümün odaları ve sayıları `PILOT`'a bağlıdır: yol uzasa da bir rakam oynamaz (testte özeti durur). 101'den sonra perdenin kurguları karılmış
  bir destedir (`dealt`): bir perdede iki oda aynı kurguyu oynamaz, komşu perdeler ayrı sıra ve ayrı dalga düzeni alır.
- **Yeni rakipler.** Her biri bir alışkanlığı bozar. Mızraklı (101) uzun ve dar bir çizgi vurur, dibine girene mızrağını çeviremez. Davulcu (201) uzakta durur, 240 birim içindekileri hızlandırır ve sık saldırtır;
  sersemleyince susar, yalnız kalınca üstüne yürür. Akıncı (301) olduğun yere atlar, indiği dairenin dışı güvenlidir ve inince açık kalır. Kancacı (401) zinciriyle seni kendine çeker, Havancı (601) uzaktan yere düşen gülle atar. Hepsi ilk çağının ilk odalarında, kartla tanıtılır; `RECENT` desteyi en yeni on beş kurguda tutar.
- **Yeminsizler.** İkinci Kitap'ta tanıdık rakipler evrimleşir: ayrı bir saldırıları, ayrı bir silüetleri ve kendi kartları vardır, uyarıları kısalmaz. Hamleci (501) kesiğini biçişe bağlar, Okçu (551) yaylım atar, Mızraklı (651) yeri yarar,
  Kalkanlı (701) darbesinin ardından atılır, Akıncı (751) iki kez atlar, Davulcu (851) halka salar, Kancacı (901) çektiğini biçer, Havancı (951) art arda iki gülle atar. Aynı rolün Yeminsiz payı ilk çıktığında %34, üç yüz bölüm sonra %85'tir (`road.js` → `OATHLESS`).
- **Nitelikler** (`traits.js`). 101'den sonra perdenin altı odasında bazı rakipler bir huyla gelir: Çevik (101), Demir (151), Öfkeli (251), Siperli (351), İki Vuruşlu (451), Kindar (551), Mühürlü (801). Payları yolun başında üçte bir, sonunda yüzde altmıştır;
  701'den sonra bir odada iki nitelik karışır. Hiçbiri uyarıyı kısaltmaz, sayı kalabalığı eklemez, bosslarda çıkmaz. Nitelik ve davul birlikte yürüyüşü en çok 1,35 kat hızlandırır (`MARKS.most`): geri çekilen rakip her zaman yakalanır.
- **Tırmanış.** Zorluk 1'den 1000'e tek parça eğridir (`CURVES`, `climb`): başta hızlı, sonra gittikçe yatıklaşan ama hiç durmayan bir yatık parabol (`root`), ikinci yarıya ağırlık veren bir dik parabol (`bend`) ve 500 ile 600 arasındaki duvar (`wall`).
  İlk yüz bölüm ikinci yüzden 1,9 kat diktir (önceden 22 kattı). Duvar İkinci Kitap'ın kapısındadır. Can, denge, darbe, baskı ve bütçe aynı biçimi, ayrı payları okur; hiçbir yerde düzlük yoktur (testte her bölüm bir öncekinden ağırdır, perde başındaki kısa nefes dışında).
- **Mihenk.** Eğrinin perde perde özeti `tests/v2.yol.test.mjs` → `PILOT_MARK`'ta kilitlidir. Bilerek değişince özet yeniden yazılır; kazayla değişirse test kırılır.
- **Ölçüm.** Eğri değişince üç botla ölçülür (yeni başlayan, ortalama, iyi; yalnızca kazandığını harcayan takımla, perde başına 40 koşu). 2.12.0'da perdeyi ilk denemede bitirme payı: 500'e kadar üçü de %93–100; ortalama bot rakipler 1,35 kat güçlüyken bile 500'e kadar %100.
  Yeni başlayan bot 641'de %75, 841'de %68, 941'de %57, son perdede %1–5; ortalama bot 891'e kadar %100, 981'de %95, son perdede %41–54; iyi bot 981'e kadar %100, son perdede %77–90 (son perde 200 koşu). Bir oda 7,5 sn'den (1) 20,8 sn'ye (991) uzar.
  Süre endeksi (rakibin canı bölü tavandaki takımın kılıcı): 600'de 1,70, 1000'de 2,06; arada hiç düşmez (`tests/v2.ekonomi.test.mjs`). Yeni ayar 500'e varışı kapatmamalı, 600'den sonrasını düzlememelidir.
- **On çağ.** Her yüz bölüm bir çağdır; adı ve bossları `story.js` → `EPOCHS`, renkleri `view/styles.js` → `AGES`'tedir. Zemin soluk kalır (doygunluk en çok %14): kırmızı yalnızca uyarınındır.
- **Yüz boss** (`bosses.js`). Her 50'de adı hikâyeden gelen bir büyük boss (20), aralarında seksen perde bossu. Hepsi Bekçi'nin gövdesini ve on bir hamlelik ortak dağarcığı (`MOVES`) paylaşır;
  onları ayıran hamle takımı, cüssesi, silahı ve çağının rengidir. İlk çağdan sonra iki bossun takımı aynı olamaz. İlk çağda hamleler perde perde açılır: savurma ve atlama, 2. perdede halka, 3. perdede yarık.
  750 ve 1000'in bossu Sevgili'dir. İhaneti görmemiş kayıtta ekrandaki adı onu ele vermez (`VEILED`); gören, kendi verdiği adı görür.
- **Sevgili** (`lover.js`) ortak dağarcığı değil, oyuncunun seçmediği kahramanın kitini oynar: zincirin toplamı (`LOVER.zincir`) stilden bağımsızdır, vuruşlara kitin paylarıyla bölünür. Rakibin ortak adımını (`stepEnemy`) kullanır,
  üstüne eşik (`e.floor`), kısa dokunulmazlık (`e.iron`) ve zincirin devamı (`sonra`) gelir. 750'de eşik %30'dur ve kaçar (`kacis`); 1000'de %50'dir ve ikinci faz başlar (`faz`), mühürler (`w.seals`) `muhur_uyari` ile çizilip `muhur` ile patlar.
  **Taht'ın karşılama duruşu** (`LOVER.tac`): 1000'de hamlesi çıkana kadar (`parrying`) VUR'un ve ondan doğan darbelerin onda biri geçer; DÖN ve ulti karşılanmaz, sersemken, vururken ve toparlanırken her darbe işler. Çizim bunu çelik halkayla gösterir.
  Dövüşü uzatan budur: hamleleri seyrek ve hafiftir, kazanılan dövüş botlarda 57–73 sn sürer (ortası 65). Yalnız canı büyütmek uzun ama tek düze bir dövüş, darbeyi olduğu gibi bırakmak geçilmez bir duvar olurdu.
  Alışkanlığa uyarlanma yalnızca hamle seçiminin ağırlığıdır (`pickMove`, en çok %50) ve oda başında tek cümleyle söylenir. Aynı hamle en çok iki kez üst üste gelir. Yardımcı çağırmaz.
- **Boss düzeni.** Aynı hamleyi arka arkaya yapmaz. Canı yarıya inince öfkelenir ve bazı hamleleri ardı ardına bağlar; ikincisinden sonra hep açık kalır. Canı eşiklere inince yardım çağırır, düşünce
  yardımcıları da düşer. Hiçbir hamlesi, o bölüme uygun zırhı olanın canının %42'sini aşmaz.

## Tuzaklar

Zemin iki tarafa da aynı kuralla işler: seni de rakibini de vurur. Kalıcı güç vermez; düşürdüğün rakibin altını her zamanki gibi yerde kalır.

| Tuzak | Ne yapar | Nasıl kullanılır |
|---|---|---|
| Diken | Uyarır, dikenler fırlar, dengeyi kırar | Kalabalığı üstüne çek veya it |
| Buz | Vurmaz; yürüyüşü, rakibin ise bütün zamanını ağırlaştırır. ATIL etkilenmez | Rakibi buzda karşıla |
| Yıldırım Plakası | Yalnızca basılınca dolar, sonra geniş alana düşer | Üstünden geç, peşindeki çarpılsın. ATIL basmaz |
| Ateş Ocağı | Duvardaki ağızdan alev yolu çıkar, bir süre yanar | Rakibi alevin yoluna it |

- **Uyarı** en az 0,8 sn'dir, zorlukla kısalmaz ve kehribar rengindedir (kırmızı rakibindir). Yanan alan, çizilen alanın kendisidir; en geniş tuzaktan yürüyerek çıkılır.
- **Rakip** uyaran tuzaktan çekilir ama geç fark eder. Kilitlenmiş, sersem veya itilen rakip çekilemez: silah buradadır. Rakibe verdiği hasar bölümün gücüyle (`growthAt`) büyür.
- **Kaçınma.** Tuzaktan ATIL ile geçilir ama kusursuz kaçınma ve Siper doğmaz: zamanı belli tuzak bedava ödül vermez.
- **Yerleşim** (`layTraps`) tohumludur: başlangıç noktasından uzak, araları geçilir ve ilki her zaman duvar dibindedir; kenardan koşanın yolu kesilir. Av baskısı tuzağın bekleyişini kısaltır, uyarısını değil.
- **Düğmeler.** Dikeyde arena düğmelerin üstünde biter. Kahraman tuzağa yaklaşınca tuzağın serbest alanda kaldığını birim testi on ekran boyunda denetler.
- **Yol.** 5. bölümde Diken ile başlar, ilk dört perdenin her biri birini öğretir, sayı `CURVES.trap` ile artar: en çok 4, 601'den sonra 5. Oda başında ve biterken uykudadırlar. Yeni tuzak metni, tanıtım sahnesi ve çizimiyle gelir.

## Çağ arenaları, tehlikeler ve ortam

- **Görünen tavan** (`story.js` → `getVisibleProgressionCap`): 500'ün ihaneti izlenene kadar oyun 500 bölümdür, sonra 1000; final seçilince Sonsuz Çember görünür. Bütün ekranlar buradan okur;
  görünmeyen yarı kilitli düğme, perde, kademe veya sayı olarak bile söylenmez. Yolun kendisi (`OPEN`) değişmez.
- **Arena** (`epochs.js`) çağ değişince bir kez çizilir ve kopyalanır; 500, 750 ve 1000'in kendi hâli vardır. Her karede yalnızca `weather.js` ve `perils.js` çalışır: gradyan ve gölge üretmez, tane sayısı sabittir. Ayna Düellosu Sırça Galerisi'nin koyu hâlidir.
- **Tehlike** (`hazards.js`) her çağda birdir. Odanın ilk 3 sn'si güvenlidir, sonra 8–14 sn'de bir gelir; uyarısı 1,1–1,4 sn'dir ve hiçbir zorlukta kısalmaz. İlk iki bölümde ve Ayna'da yoktur.
- **Darbe canın payıdır:** en çok %12, Çember'de bile %20'yi aşmaz; iki kahramana aynı ağırlıkta gelir. ATIL ile içinden geçilir. Kendi zarını tutar: tehlikesiz savaş bir adım bile değişmez, planlar da (`road.js`) onsuzdur; `withHazards` yolda ekler.
- **Sıra.** Sahne açılınca, boss yüz değiştirince ve oda bitince `clearHazards` tehlikeyi izsiz kaldırır; `fight.js` → `hushPeril` ekrandaki adını, uyarı şeridini ve sayacını da siler. Sahne bitince ve savaştan çıkınca da böyledir. 1000'in ikinci yüzünde Bozuk Tutulma mühürleri önce gelir: yerde mühür varken tehlike başlamaz.
- **Haber.** İsabet `hazardHit`, tehdit altından hasarsız çıkış `hazardDodged` (`perfect`: üstündeyken ATIL) olur. Rün, görev ve ulti dolumu bunları saymaz.
- **Ortam sesleri** dosyasızdır ve oyunun tek ses bağlamında çalar. Duraklatınca, sekme arkaya geçince ve ses kapanınca söner; sahnede kısılır, sahnenin tam sessizliği onu da susturur. Ayarlar'da kendi anahtarı vardır.

## Sonsuz Çember

Finalden sonra açılır. Yolun altınına, takımına, görevlerine, DNA'sına ve ilerlemesine hiçbir şey yazmaz.

- **Dalga** yalnızca numarasından kurulur (`endlessRoom`), oyuncunun gücüne bakmaz. Can, hasar ve denge katlanarak, tavansız büyür. Ekrandaki gövde sayısı ve kilit süresi sınırlıdır: biri 60 kare, öteki insanın tepkisi içindir.
  Arena 5 dalgada bir değişir, 50'den sonra iki çağın tehlikesi sırayla gelir. Elit mutasyonlar var olan niteliklerdir (`MUTATIONS`).
- **Ana düğme.** Son Mühür'den sonra ana menünün altın düğmesi Çember'dir; üstünde sıradaki dalga, rekor ve taş yazar (`endless-room.js` → `home`). Yol Bölümler'den, süren yol koşusu küçük ikinci düğmeden açılır.
- **Görünüş** (`view/circle.js`): sayfada dönen mühür ve kaidedeki taş, savaşta arenanın ortasında dönen halkalar. On işaret bu on dalganın kaçının geçildiğini gösterir; halka sayısı, hız ve ışık 100. dalgaya kadar artar (`risen`). Renk mor ve altındır, kırmızı uyarılarındır.
- **Eşik Odası** her 10. dalgadır: yirmi büyük boss sırayla, her beşincisi ve ikinci tur Taçlı yankıdır. Geçilince dinlendirir.
- **Hiçlik Gücü** (`void.js`): sonu olmayan beş yükseltme. Takımı büyüten tek yer `voidKit`'tir, onu yalnızca `endlessSetup` çağırır; `gear.js` bilmez. Yol, Ayna ve antrenman bu gücü göremez.
- **Mühür Taşı** tektir ve her dalgada çakılır: sayfada, dalga arasında veya duraklatınca. Koşunun o dalgadaki kopyasını (güç, öz) saklar; ekranda yazan dalga, ölünce sürülecek dalgadır (`tas.dalga + 1`). İlki bedavadır, ileri taşımak Kül Mührü ister; aynı dalgaya ikinci kez çakılmaz. Ölünce taş varsa oraya dönülür, yoksa 1. dalgadan ve sıfırdan başlanır. Rekorlar ikisinde de kalır.
- **Tam anlık devam** (`moment.js`): dalganın ortasında çıkan oyuncu aynı yerde, aynı canla, aynı rakiplerin karşısına döner. Duraklatınca, menüye dönünce, sayfa kapanırken ve savaş sürerken 5 saniyede bir `kosu.an`'a yazılır (`fight.js` → `keeps`). Dönüşte savaş 1,6 sn durur, sonra sürer.
  Yazılan: kahraman (konum, can, kalkan, ulti, beklemeler), her rakip (konum, can, hamle, sersemleme, iz), oklar, tuzaklar, alanlar, mühürler, küreler, çağın tehlikesi ve zar. Aynı andan süren iki savaş bir adım bile ayrılmaz.
  Takım yazılmaz: arada kostüm, ulti veya rün değiştiyse kopya yeni takımla açılır, yalnızca yarım kalan savuruş düşer. Bir kuralın sayacı kendi işlevinin değişkeninde değil `w.memo`'da durur (`hooks.js` → `recall`), yoksa kopyaya girmez.
  Kopya `cleanMoment`'tan geçer; bir alanı bile bozuksa hiç açılmaz ve dalga baştan oynanır. Savaşın alanlarının anlamı değişirse `MOMENT` artırılır.
- **Final kancası** (`endless-ending.js` → `getEndlessEndingProfile`): şimdilik yalnızca rozet ve renk taşır, bütün çarpanları 1'dir. Finale özel kural ileride yalnızca bu dosyaya yazılır.
- **Büyük sayı** `big.js`'ten geçer: `NaN` ve `Infinity` üretilmez, ekranda 12.4K, 3.8M, 1.2B yazar.

## Rünler

Savuruş rakipte **iz** bırakır; ize başka bir element değince iz tükenir ve **tepkime** olur. Sayıları `runes.js` başındaki `ELEMENTS` ve `REACTIONS` tablolarındadır.

- **Yuva.** Savuruşların ve DÖN'ün üç yuvası (Perde 1, 2 ve 4 bitince açılır). DÖN üçüncü yuvanın elementini taşır; iki vuruşluk zincirde o yuva yalnızca DÖN'ündür (`kit.yuva`). Bir element aynı anda tek yuvadadır: başka yuvadaki seçilince taşınır, iki yuva yer değiştirir (`setRune`). Eski kayıttaki ikinci kopya açılırken boşalır (`activeRunes`).
- **Element.** Kor yakar, Ayaz ağırlaştırır, Şimşek dengeyi, Pas savunmayı, Kül darbeyi zayıflatır. İz tek başına küçük bir iştir, 4 sn sürer. Biri bedava, ötekiler perdesi geçilince 60–150 altındır.
- **Tepkime.** Her element çifti ayrı bir iş yapar; hiçbiri düz hasar çarpanı değildir:

| | Ayaz | Şimşek | Pas | Kül |
|---|---|---|---|---|
| Kor | Buhar: patlar, savurur | Kıvılcım: iki rakibe sıçrar | Erime: kalkanı eritir | Köz: yerde yanan alan |
| Ayaz | | Kırılma: dengeyi kırar | Kırağı: dondurur | Sis: başlamış saldırıyı boşa düşürür |
| Şimşek | | | Mıknatıs: çevredekileri toplar | Çakım: ATIL dolar, DÖN yaklaşır |
| Pas | | | | Çürüme: çevredekiler hafif vurur |

- **Tuzak.** Tuzaklar da element taşır (`TRAP_RUNE`): Ateş Ocağı Kor, Buz Ayaz, Yıldırım Şimşek, Diken Pas. İzli rakibi tuzağa çekmek aynı tepkimeyi verir. Rün takılı değilse uyurlar.
- **Sınırlar.** Aynı rakip 1,1 sn'de bir tepkimeye girer. Zamanı yavaşlatan hâl bossa beşte iki işler, kilitlenmiş saldırı bozulmaz. Rün can veya kalkan vermez.
- **Büyüme.** Tepkimenin hasarı ortak ölçünün (`kit.base`), denge kırışı Balçak'ın katıdır: güç tavanı yükselince ayrıca ayar istemez.
- **Ekran.** Rakibin ayağındaki halka izin kalan ömrü, başındaki işaret elementidir; her kalitede aynı çizilir. Yeni tepkime `practice.js` → `SHOWS` sahnesiyle gelir.

## Tılsımlar

Tılsım güç değil dayanma verir. Beşi de `CHARM` sayılarını okur; metin aynı sabitten üretilir.

| Tılsım | Ne zaman | Ne verir | Açılışı |
|---|---|---|---|
| Kale Muskası | Odaya girince | Canının %10'u kadar kalkan | Perde 2, bedava |
| Ak Tüy | Kusursuz kaçınma | Canının %3'ü | Perde 3, 90 altın |
| Kan Taşı | Düşen her rakip | Canının %2,5'i | Perde 4, 120 altın |
| Demir Çark | DÖN'ün kestiği her rakip | %2,5 kalkan | Perde 6, 150 altın |
| Son Nefes | Canın %25'in altına inince, odada bir kez | %15 kalkan, 0,8 sn dokunulmazlık | Perde 7, 170 altın |

- **Yuva.** İki yuva, Perde 2 ve 5 bitince açılır. Bir tılsım tek yuvada durur.
- **Tavan.** Hepsi `heal` ve `guardUp` ile verir: odada en çok %25 can, anda en çok %20 kalkan. Hangi rün ve ulti eşlik ederse etsin birim testi iki sınırı her adımda denetler; en güçlü takım bile yerinde durursa yenilir.

## Ulti

Vurdukça dolar (isabet %1,4, DÖN'ün isabeti %1, düşen rakip %3), kusursuz kaçınma on vuruşa bedeldir (%14); aynı ATIL'daki sonrakiler %5 verir. Dolum odalar arasında kalır, yeni perdeye boş başlanır.

| Ulti | İşi | Açılışı |
|---|---|---|
| Kılıç Fırtınası | 2,2 sn çevrende dönen kılıç: yürürken keser, okları düşürür | Perde 3, bedava |
| Yargı | Önündeki uzun yarıkta herkese tek ağır darbe; kalkanı kırar | Perde 5, 150 altın |
| Sığınak | 4 sn çember: oklar söner, giren rakip ağırlaşır, %10 kalkan ve içinde kaldıkça en çok %8 can (oda bütçesinden) | Perde 7, 180 altın |

- **Hazırlık** üçünde de `WINDUP` = 0,42 sn'dir ve yere çizilir. Nişan başta kilitlenir; hazırlıkta darbe yemek ultiyi bozmaz, ATIL da kurtarmaz. Fırtına başlayınca ATIL yine senindir: atılmak ultiyi bitirir. Sınırı 0,35–0,50 sn'dir ve bütün rakipler (Ayna dahil) aynı süreyi görür.
- **Güç** ortak ölçünün (`kit.base`) katıdır, Demirci büyüdükçe büyür; darbesi beklenen kritiği içinde taşır, bu yüzden 110. seviyede de VUR'dan karlıdır. Altınla üç basamak vardır (her biri %10; 70, 120, 170 altın).
- **Kırık.** Ayna Düellosu'nun parasıdır. Altından ayrı beş basamak verir, her biri %5; bedelleri 2, 3, 4, 5 ve 6 Kırık'tır (`RANK.kirik`). İki para birbirinin yerine geçmez.
- **Düğme.** ULTİ yalnızca takılıysa çizilir, aşağıdan yukarı dolar. Klavyede `Q`; dokunmatik olmayan ekranda düğme köşede tek başına durur. Rakip yokken basış harcanmaz.
- **Ekran.** Tılsım ve ulti tek sayfadadır (`arsenal.js` → `openBoons`). Yenisi `practice.js` → `BOONS` sahnesi ve ikonuyla gelir.

## Ayna Düellosu ve Kırık

Tek odalık, tuzaksız bir savaştır; rakip senin takımından doğar. Yenilgi hiçbir şey götürmez.

| Kademe | Açılışı | Kırık | Gözü | Atılış hakkı | Bildiği |
|---|---|---|---|---|---|
| Acemi | Perde 1 | 1 | 0,45 sn | 1 | Kesik, dönüş |
| Çırak | Perde 2 | 2 | 0,40 sn | 1 | İkinci kesiği bağlar |
| Kalfa | Perde 4 | 3 | 0,35 sn | 1 | Uzaktan hamle, yem |
| Usta | Perde 6 | 4 | 0,30 sn | 2 | Üçüncü kesiği bağlar |
| Üstat | Perde 8 | 5 | 0,25 sn | 2 | Yargı |
| Gerçek Ayna | Perde 10 | 6 | 0,20 sn | 2 | Hepsi |

- **Göz.** Ayna tuşlarını okumaz. Ekranda görünen hâlini `see` kadar geriden okur (`look`); ne yaptığını oradan çıkarır (`read`).
- **Niyet.** Yaklaş, bekle, yemle, cezalandır, kaç: beşini de puanlar (`INTENTS`), en yükseğini seçer. Menziline göre uzaklığını kendi ayarlar.
- **Ayak ile kılıç ayrıdır.** Hazırlanırken de toparlanırken de yürür; yalnızca sersemleyince durur. Beklemesi ile toparlanması aynı saate bağlı değildir, bu yüzden donup kalmaz.
- **Kaçınma.** Üçüncü savuruşu, DÖN'ü ve ulti hazırlığını görünce kademesine göre bir olasılıkla atılır. Hakkı sayılıdır, zamanla dolar; atılış dokunulmazlık vermez. Hakkı bitince vurulur.
- **Ritim.** Araya DÖN, ATIL veya bir boşluk koymadan altı kesik atan okunur (`RHYTHM`): Ayna cezalandırmaya niyetlenir ve bir atılış hakkı daha kazanır. VUR'u basılı tutmak kazandırmaz.
- **Kovalama ve duruş.** Üst kademe geri çekilenin peşinden gelir (`chase`), yansımalar kesikle kolay sersemlemez (`steady`).
- **Güç.** Canı senin kesme gücünden, darbesi canından, dengesi denge kırışından türer (`mirrorGrowth`). `bend` 1'den küçüktür: güçlenen biraz öne geçer.
- **Kırık** yalnızca buradan gelir ve kademe kademe artar: ilk kademe 1, on beşincisi 15. İlk zafer iki kat öder ve günün payından düşmez (on beş ilk zafer 240 Kırık). Sonra her kademe günde bir kez, hepsi birlikte günde en çok 12, İkinci Kitap'ta 18 öder (`DUEL.daily`, `DUEL.dailyLate`). Altına çevrilmez.
  Bütün harcama yerleri 840 Kırık ister: kostüm, ulti, Demirci'nin son eşikleri, kırılım ve Uyanış. İkinci Kitap'ın günlük payıyla on beş kademeyi yenebilen bunu yaklaşık 33 günde (hedef 34), V. yansımaya kadar gelebilen 41 günde toplar.
- **Uzun yol.** İlk altı kademenin perdesi (`DUEL.opens`) yol uzasa da değişmez. Sonra her on perdede bir kademe açılır (`tierCount`, `tierOpensAt`): Gerçek Ayna'nın dokuz yansıması. Yansıma güçten çok akılla zorlaşır (`DEEP`, `mindAt`): biraz daha erken görür, az bekler, hakkı çabuk dolar.
  Üstüne sırayla bir huy taşır (`HABITS`): avcı boşa giden hamlenin üstüne gelir, sabırlı yemler, hırçın kesiklerini durmadan bağlar. Gözü 0,165 sn'den, atılış hakkı 2'den ileri gitmez: insanın yapamayacağını yapmaz.
- **Güce sayılanlar** (`DUEL.gear`). Damga, kural, rün, tılsım, ulti, kostüm, kırılım, uyanış ve kahraman pasifi Ayna'nın gücüne işler.
- **Ayar.** Ayna'nın sayısı değişince dört botla ölçülür: VUR basılı tutan, yeni başlayan, ortalama, iyi (kademe başına 200 düello). Basılı tutan Acemi'yi %10, Çırak'ı %4, Gerçek Ayna'yı hiç yenemez; iyi bot onuncu yansımada yaklaşık %51 kazanır. Hiçbir kademe öncekinden %10'dan fazla yumuşak olamaz (testte).

## Görünüş

- **Tek beden, tek motor.** Kahraman, rakip, boss, Ayna, sahnedeki ortak ve menüdeki kişi aynı iskeleti ve aynı parçaları kullanır; ikinci bir "önizleme çizimi" yazılmaz.
- **Katman sırası** (`rig.js` → `figure`): yer gölgesi, arka kumaş, arka bacak ve kol, gövde ve kemer, omuzluk, baş, ön kol ve silah, süs. Kumaş çok noktalı bir zincirdir, koşuya ve savuruşa ağırlığıyla uyar.
- **Hareket kuraldan okunur.** Gerilme, atılma, savrulma ve toparlanma `kit` ve rakip evresinin süresidir; `motion.js` yalnızca aralarını yumuşatır. Bu yüzden görünen vuruş ile vuruş anı ayrılmaz.
- **İz menzilin kendisidir.** Dış kenarı `reach`, açısı `arc`'tır (Alaz 140°, Sera 95°); süs hep içeride kalır. Birim testi çizilen yayı motorun sayısıyla ölçer.
- **Kostüm renk değildir.** `garb.js` satırı başlığını, omuzluğunu, göğsünü, kemerini, kolunu, bacağını ve kumaş kesimini taşır; test her ikisinin şeklini karşılaştırır. Uyanış her kademede yeni bir ışık ekler.
- **Kılıç hikâyeyi izler** (`story.js` → `bladeOf`): 500'e dek damgalı çelik, ihanetten sonra obsidyen, affedince altın kenetli, mühürleyince zincirli eski kılıç.
- **Renk anlamı.** Kırmızı uyarınındır, mor Ayna'nın. Işıma `glow` ve `halo` ile gelir; `shadowBlur`, süzgeç ve kare başına geçişli renk yoktur.
- **Düşük seviye** ekran kartı kullanamayan cihaz içindir: yürüyen ve hazırlanan rakibin bedeni iki karede bir boyanır, arada kopyası basılır (`thrift.js`). Yeri, vuruşu ve uyarısı her karededir.

## Canlı Sığınak

- **Her sekme bir yerdir** (`sanctuary.js` → `PLACES`): kamera, ışık, eşya ve kişilerin tavrı ona göredir. Eşya bir kez boyanır (`rooms.js`), hareket eden her şey karede çizilir. Sahneyi `refuge.js` → `refugeOf` kayıttan tarif eder.
- **Altı hâl** `lobiDurumu`'ndan gelir (`rooms.js` → `MOODS`). Ortak yalnızca Birinci Kitap'ta oradadır (`story.js` → `atHome`): 500'den sonra boş sığınakta, sahnesi borç kalmış kayıtta ve dört finalin hiçbirinde sığınakta da ocakta da görünmez. Affedilen ortağın sözleri duyulur, kendisi çizilmez; yemin sahnesindeki gölge ultinin parçasıdır.
- **Demirci** (`story.js` → `smithOf`): `sicak` hâlde çekiç ortağındır, ötekilerde oyuncunun. Elde tutulan alet (`rig.js` → `p.tool`) kolun, omuzluğun ve gövdenin önünde çizilir, parmaklar sapın üstünde kalır. Kabul edilen her güçlendirme bir vuruştur (`act('dov')`): hızlı basınca sıraya girer, ses ve kıvılcım çekicin değdiği karede doğar.
- **Kostüm deneme.** Dokunulan kostüm kaydı değiştirmeden sahnede giyilir; giysi değişince veya kuşanınca kılıç çevirme bir kez oynar (`savur`). Son Mühür rafında ışık o finalindir, seçilmeyen yol silüettir.
- **Geçiş** 0,3 sn'dir (`veil.js`): eski sahnenin son karesi yenisinin üstünde erir. Hareketi azaltan cihazda oynamaz.
- **Hız.** Sahne menü hızında döner; çekiç, gösteri veya geçiş sürerken tam hıza çıkar. Yeni sekme `PLACES`'e bir satır, `rooms.js`'e eşyasıyla gelir.
- **Kimse kesilmez.** Her yerin çerçevesi (`PLACES` → `w`, `h`) kişileri başından kılıcının ucuna alır; birim testi `room.framing()` ile her sekmeyi, iki kahramanı, kısa ve uzun kılıcı ölçer. Ölçüyü `actor.js` → `extentOf` verir: tavır veya yer eklenince elle bakılmaz, test söyler.
- **Kılıç hep görünür.** Elde olmadığında sırtta asılıdır (`SLUNG`); yalnızca Demirci'de oyuncununki örsün üstündedir.
- **Saç tek parçadır** (`heroes.js` → `HAIR`, `NAPE`): savaş, sığınak, seçim kartı ve sahneler onu çizer. `GARB.hair` `'alt'` ise yalnızca başlığın altından görünen kısa saç, `false` ise hiç saç çizilir.

## Kostümler

Altı kostüm eşit güçtedir; her biri tek bir oynayışı ödüllendirir. Sayıları `GUISE` tablosundadır, metin oradan üretilir.

| Kostüm | Oynayış | İşi |
|---|---|---|
| Kızıl Pelerin | Son savuruş | Değince önündeki sırayı kesen yarım ay |
| Gece Kuşağı | Kusursuz kaçınma | Aralığı genişler; kaçınca kesikler ikinci bıçakla gelir |
| Dağ Kürkü | Denge kırma | Denge çabuk bozulur; sersemleyen rakip çevresini ezer |
| Simya Önlüğü | Tuzak ve tepkime | Her beşinci isabet element bulaştırır; rünsüz de işler |
| Yel Kaftanı | DÖN ritmi | İsabet DÖN'ü yaklaştırır; DÖN ikinci kez keser |
| Sur Zırhı | Kalkan ve karşı darbe | İsabet kalkan örer; kalkan darbe yiyince geri patlar |

- **Bedel ve sıra.** İlki baştan senindir; ötekileri 2, 4, 6, 8 ve 10. perdenin bossu sırayla açar. Eski kayıttaki kostüm geri alınmaz. Açmak 3, sonraki dört basamak 4, 5, 6 ve 8 Kırık'tır; altısında da aynıdır. Dördüncü basamak 20., beşincisi 35. perdeyi bekler. Basamak yalnızca kostümün kendi darbesini büyütür.
- **Sınırlar.** Kostüm yürüyüş hızına dokunmaz; can ve kalkan `heal` ve `guardUp`'tan geçer. Darbesi kritik, rün ve ulti dolumu tetiklemez.
- **İki yuva.** Güç kostümü (`kostum.secili`) ile kozmetik kostüm (`kostum.gorunum.giyili`) aynı anda giyilir. Hamle, basamak ve uyanış güç kostümünündür; kozmetik takıma yalnızca `style.giysi` olarak girer. Birim testi iki takımın bütün savaş sayılarını karşılaştırır.
- **Hangisi görünür** (`outfits.js` → `visibleLook`): sabitlenen → en son giyilen → güç kostümünün kendisi. "Görünüm olarak kullan" sahip olunan her görünüşü, başka bir güç kostümünü de sabitler; ikinci dokunuş çözer. Savaş, sığınak, ana menü rozeti, profil ve Ayna aynı `garbOf`'u okur.
- **Kozmetikler.** Üçü Mağaza'nın seti, üçü başarımın (Dokunulmayan, Kırık Yansıma, Dev Avcısı), dördü Son Mühür zırhıdır. Son Mühür rafı seçimden önce hiç yoktur; seçilen finalin zırhı giyilir, öteki üçü silüettir. Yenisi `OUTFITS` satırı, `garb.js` kalıbı (`prestij: true`) ve `heroes.js` rengiyle gelir.
- **Birini değiştirince altısı birlikte ölçülür.** Yenisi `practice.js` → `GUISES` sahnesi, `garb.js` giysisi ve `effects.js` → `GUISED` efektiyle gelir.

## Günlük Görevler

- **Gün** cihazın takvimidir, sunucu yoktur. Yalnızca ileri gider (`day.js`): saati geri almak görevi yenilemez, kazara ileri alınıp düzeltilen saat oyuncuyu kilitlemez. İki gün dönüşü arasında en az 18 saat gerçek zaman geçer (`SHORTEST`).
- **Üç görev:** biri yoldan, biri hünerden, biri araçlardan. O gün yapılamayacak görev (rünü olmayana tepkime gibi) verilmez; ardışık iki gün aynısı gelmez. İkinci Kitap'ta sayfanın adı "Takip İzleri"dir ve kırılım ile Uyanış görevleri de çıkar.
- **Sayaç** savaşın haberlerinden artar (`joinDaily`). Yolda ve düelloda sayılır, antrenmanda sayılmaz. Hedefe varınca savaşın üstünde bildirim çıkar.
- **Ödül** ulaşılan perdenin altınından paydır: görev başına %10, üçü bitince %20 daha. Yol uzayınca kendiliğinden ölçeklenir. Kırık vermez.
- **Toplama** ana menüde tek dokunuştur. Toplanmadan kalan ödül yanmaz, gün dönünce altına eklenir.

## Vitrin

- **Görünüş sayıya dokunmaz.** Dört raf vardır: kılıç izi, parıltı, amblem, unvan. Dördü de takımda `kit.style` olarak taşınır ve yalnızca `view/` okur. Birim testi aynı tohumlu savaşı her parçayla oynatır, sonuç bire bir aynı çıkmalıdır.
- **Bonus görünüşten ayrıdır.** Her parçanın `bonus` alanı yüzdedir (hasar, kritik, can, ulti dolumu, yol altını). Takılı dört parçanınki toplanır ve `PERK_TOP`'ta kesilir: hasar 10, kritik 6, can 10, ulti dolumu 12, yol altını 15.
  Takıma tek kapıdan girer: `gearOf` en sonda `perked` çağırır. Yolda, Ayna Düellosu'nda ve Sonsuz Çember'de işler; Ayna bonusuna göre de güçlenir. Antrenmanda işlemez.
- **Merkezi tavanlara dokunmaz.** Oda içi iyileşme (%25), anlık kalkan (%20) ve koşu hızı (240) için bonus yoktur ve eklenmez; birim testi en güçlü premium takımla bu üç tavanı ölçer.
- **Nadirlik** beş basamaktır (`RARITIES`): kartın çerçevesi, savaştaki süs ve bonus birlikte artar. Renkler `styles.js` → `RARITY` ile `menu.css` → `.rar-N`'dedir.
- **Açılış.** Her parçanın tek koşulu vardır: altın, geçilen perde, yenilen Ayna kademesi, biten görev sayısı, başarım, final veya Mağaza ürünü. Koşullu parça altınla satılmaz; premium parça altınla veya ilerlemeyle açılmaz.
- **Savaşta görünen.** İz: `lustre.js` savuruşun üstüne katman ve tane bindirir, yerini `trails.js` → `cutOf`'tan okur ve menzilin dışına taşmaz. Parıltı: `effects.js` → `glitter` tanenin biçimini ve sayısını nadirliğe göre seçer.
  Amblem: `crest.js` zemindeki işareti ışıtır, premium olanı kahramanın ayağının altında da taşır. Unvan: savaşın ve boss odasının girişinde, bir de zaferde 2,6 saniyelik kuşaktır.
- **Kurucu.** Kayıttaki `kurucu` bayrağı ana menüde ve Unvan rafında taçlı rozettir, "Kurucu" unvanını da açar. Satılmaz.
- **Okunurluk.** İzler uyarının kırmızısına ve Ayna'nın moruna benzemez. Amblemin ışığı bütün uyarıların altına çizilir ve soluk kalır; Düşük kalitede ışıma ve taneler azalır.
- **Yeni parça** `SHELVES`'e bir satır (nadirlik, koşul, bonus), `view/styles.js`'e rengi, süsü (`SHEEN` / `SPARK` / `CREST`) ve çizimiyle gelir. Premium parça ayrıca `goods.js`'e ürün olarak yazılır.

## Mağaza ve Online

- **Etkin değildir.** Satın alma düğmeleri sönüktür ve "Yakında" der; dokunmak yalnızca bilgi penceresi açar (`ui.js` → `tell`). Ödeme, ağ ve kayıt yazımı yoktur; `STORE_OPEN` ödeme kurulmadan açılmaz.
- **Satılan tek güç Vitrin Premium'un tavanlı bonusudur.** Dört raf vardır (`SHOP`: paketler ve konfor, Vitrin Premium, zırh ve silah, sığınak ve profil); ötekiler görünüş ve kolaylıktır. Ürün satırında bedel veya bonus alanı yoktur, bonus Vitrin'in satırından okunur. Dizilim yuvaları yeni bir özellik eklemez, sahip olduklarını saklar.
- **Sahiplik hazırdır.** Alınan ürünün kimliği kayıttaki `magaza` listesine girer (`giveGood`); Vitrin'in premium parçaları, çerçeveler ve Reklamları Kaldır yalnızca `ownsGood`'a bakar. Ödeme bağlanınca çağrılacak tek işlev odur, bugün yalnızca Admin'in "Mağaza'nın hepsi bende" denemesi çağırır. Baştan başlatmak satın alınanı silmez.
- **Canlı Önizle çalışır.** Zırh ve silah kahramanın üstünde, iz ve son vuruş gerçek motorun savaşında, tema sığınağın kendisinde, çerçeve profil kartında görünür. Görünüş `fitting.js`'te, yalnızca bellektedir; sayfadan çıkınca biter. Admin'in anahtarı açıksa oyun yenilenene kadar sürer.
- **Vitrin Premium iki yerden görünür:** Vitrin'in kendi rafında kilitli durur, Mağaza'da ürün olarak. Adı ikinci yarıyı söyleyen parça (`kitap: 2`) Vitrin'de ancak İkinci Kitap açılınca veya alınınca görünür. İkisinde de **Savaşta Göster** çalışır. Son vuruş ışıkları (`STORE_SPARK`) yalnızca Mağaza'dadır, Vitrin'in rafına girmez.
- **Online** 100. bölüm geçilince (`enBolum >= 100`) kilitten "Yakında"ya döner. Kilit her menü çiziminde kayıttan okunur, ayrı bir alan tutulmaz: Admin yolu değiştirince düğme de anında değişir.

## Oyuncu Profili, Bilek Karnesi ve başarımlar

- **Profil** ana menünün sol üstündeki karakter rozetinden açılır. Sayıları `profile.js` → `buildPlayerProfile` toplar; Online açılınca gidecek sade paket `exportOnlineProfilePayload`'dır. Pakette altın, Kırık, ayar ve cihaz bilgisi yoktur; şu an hiçbir yere gönderilmez.
- **Kimlik kartı** tek karttır: çerçeveli sahnede görünüş, kılıç izi, parıltı ve amblem; altında ad, unvan ve dört rozet. **Kartı Düzenle** masası rozet, unvan, çerçeve ve görünüşü aynı sayfada değiştirir; kilitli olan nedenini yazar. Görünüşü `outfits.js` → `pinLook` sabitler, güç kostümüne dokunmaz.
- **Rozet** kazanılmış başarımdır, `sicil.rozet`'te dört yuvadır (`feats.js` → `setBadge`, `fillBadges`). Güç vermez; madeni (tunç, gümüş, altın, tutulma) başarımın puanındandır. Başarımı düşen rozetin yuvası boşalır.
- **Rakip Gözüyle** `rivalCard`'tır: kart yalnızca Online paketinden kurulur (`cardOf`), sahnedeki kahraman da. Pakette olmayan bir sayı rakip kartına yazılamaz. Tanınmayan kimlik sade hâline düşer.
- **Görünürlük tek yerden sorulur:** `getVisibleProgressionCap`. 500 geçilmeden tavan `X / 500`'dür, İkinci Kitap, Anı Kırığı, final rozeti ve Sonsuz Çember satırları pakette bile bulunmaz.
- **Bilek Karnesi** (`wrist.js`) sekiz alışkanlığı radar ve çubukla gösterir. Tarz, alışkanlığın 0,5'ten değil sıradan bir oyuncudan ne kadar saptığına bakar; belirgin bir eğilim yoksa *Dengeli Düellocu*'dur. İlk beş oda kalibrasyondur. Yalnızca okur, güç vermez.
- **Sicil** (`record.js`) oda, yenilgi, düello ve dalga kapanınca savaşın kendi sayaçlarından toplanır. Savaş döngüsünde yeni iş yoktur.
- **Başarımlar** (`feats.js`) kayıttan okunur: her biri bir sayı ve hedefidir. `main.js` → `persist` kayıttan hemen önce sorar, açılanlar bantta görünür. İkinci Kitap'ın ve Çember'in başarımları aşaması gelmeden ne kazanılır ne adını söyler (`???`); gizli olanlar kazanılana kadar saklıdır.
- **Unvanlar** Vitrin'in unvan rafındadır; başarımdan gelenler `FEAT_TITLES` ile aynı rafa eklenir. Takılı unvan menüde, profilde ve Online paketindedir.
- **Bant** 2,8 sn süzülür, dokunuşu tutmaz ve savaşı durdurmaz; sahne sürerken sırasını bekler.

## Ödüllü reklam

- **Yalnızca isteğe bağlıdır.** Geçiş reklamı, banner ve kendiliğinden açılan pencere yoktur ve eklenmez: `watchAd` yalnızca bir düğmenin `run`'ından çağrılır. Hiç basmayan oyuncunun altını, Kırığı ve savaşı aynıdır; `tests/v2.profil.test.mjs` bunu ölçer.
- **Gerçek reklam ağı bağlı değildir.** `shell/ad-screen.js` → `previewAd` dört saniyelik Test Modu penceresidir. Ağ gelince yalnızca `main.js`'in `createLobby`'ye verdiği `playAd` değişir; o gün `privacy.html`, `terms.html` ve CSP de aynı PR'da güncellenir.
- **Yedi ödül:** zafer kartında altının %35'i ve ilk kez yenilen büyük bosstan 1 Kırık; yenilgi kartında **İkinci Şans** (perde denemesi başına bir); görev yenileme (günde 2); Günlük Ocak Desteği, ulaşılan perdenin altınının %12'si (günde 2); Kırık Kıvılcımı, ilk kitapta 1, ikincisinde 2 (günde 1); Mağaza'nın iki **günlük zinciri**.
- **Günlük zincirler** (Mağaza'nın ilk rafı) günde bir kez, peş peşe izlenir: Altın Zinciri 10 adım, Kırık Zinciri 3 adım. Altında her adım öncekinin 1,2 katıdır, 5. ve 10. adım 2 katına sıçrar; on adımın toplamı ulaşılan perdenin altınıdır (`core/ads.js` → `chainPrizes`). Kırık Zinciri ilk kitapta 1+1+2, ikincisinde 1+2+3 verir ve Ayna'nın günlük payından düşmez.
  Adım sayısı günlük haktır (`reklam.sayac`): çıkıp dönen aynı gün kaldığı adımdan sürer, yalnızca `day.js`'in yeni günü sıfırlar. *Reklamları Kaldır* sahibi kalanın hepsini tek dokunuşta toplar.
- **İkinci Şans savaşı kaldığı yerden sürdürür** (`battle.js` → `revive`): aynı oda, rakiplerin kalan canı, boss'un fazı ve dalga yerindedir; kahraman %50 canla kalkar ve 1,8 sn dokunulmazdır. Havadaki mermi ve tehlike silinir. Savaş kapanıp yeniden açılırsa koşu yarım canla bölümün başındadır.
- **İkinci şansın kapalı olduğu yerler:** Ayna Düellosu, 500. bölüm, Sonsuz Çember ve antrenman (`chanceOpen`). Orada düğme hiç yoktur.
- **Erken kapanan reklam ödül vermez;** ödül reklam bittiği andaki kayda işlenir. *Reklamları Kaldır* veya Kurucu hesabı beklemeden alır, günlük haklar aynı kalır.

## Altın ve Demirci

- **Altın** temizlenen odadan ve günlük görevden gelir. Odada düşen altın yerde durur, oda bitince toplanır. Geçilmiş bölüm yarısını verir. Bir perde `240 + 120 × perde` altındır. Tek çarpanı Vitrin'in en çok %15'lik yol altını payıdır (`roadGold`); görev, reklam ve günlük zincir altını büyümez.
- **Parçalar.** Namlu hasar, Ağız kritik, Kabza savuruş hızı, Balçak denge kırma, Zırh can verir. Her parça 110 seviyedir. İlk yirmisi ilk çağındır (perde başına iki, bedel `16 + 6 × seviye`); sonra perde başına bir seviye gelir, payı yaklaşık üçte bire iner (`gainOf`), bedeli `420 + 36 × (seviye − 20)` olur. 500'den sonra (61. seviyeden başlayarak) her seviye bir öncekinin %97'si kadar güç verir, bedeli `1850 + 6 × (seviye − 60)` olur; 70, 80, 90, 100 ve 110. seviyeye çıkmak Kırık da ister (`SHARD_STEPS`). Son seviye 991'de açılır. İlk geçişin altını, o dilimde açılan her şeyin bedelinin 1–100'de %61'i, 101–500'de %70'i, 501–1000'de %64'üdür (toplam %66): hepsi birden alınmaz, seçilir; kalanını tekrar ve günlük görev kapatır (`tests/v2.ekonomi.test.mjs`). Can bu yüzden 60. seviyeden sonra ondalıklı büyür: her seviye bir şey verir. Seviye sınırı yolla açılır (`capOf`); ekran hangi bölümde açılacağını yazar, güç gizlice kırpılmaz.
- **Damga.** 5. seviyede iki seçenekten biri. Güçte denktirler, oynayışı değiştirirler; değiştirmek bedavadır. Yeni damga eklenince ötekilerle birlikte ölçülür.
- **Ağırlık** bedavadır ve güç satmaz: hafif hızlı, ağır sersemletici. Üçünün saniyedeki hasarı en çok %5 ayrışır; isabet başına işleyen kurallar `kit.pay` ile süreye göre ödenir.
- **Sökme** harcanan altının ve Kırık'ın tamamını verir. Ödenen altın parça parça kayıttadır (`odenen`): fiyat değişse de iade değişmez. Denemek cezalandırılmaz.
- **Takım.** Savaş seviyeleri değil takımı okur: `gearOf(kayıt)`; kılıcın rengi, boyu ve eni de oradan gelir. `HERO` tabloları temel değerdir, savaşta `h.kit` okunur.
- **Antrenman** takımı, ustalığı ve altını saymaz: herkes aynı güçle oynar.

## Yasak Ocak

- 500. bölüm geçilince Demirci'nin adı değişir ve her parçanın altında **Kırılım** açılır (`emberOpen`). Beş parça, ikişer seçenek, üçer kademe. Kırılım düz güç değildir: bir durumu ödüllendirir
  (İnfaz, Çelik Yankısı, Kızgın Ağız, Sıçrayan Kesik, Kor Akışı, Derin Soluk, Çatlak Zemin, Örs Darbesi, Son Köz, Kül Kabuğu). Sayıların hepsi `EMBER`'dedir, cümleler oradan üretilir.
- **Çatlak Özü** kayda yazılmaz, `enBolum`'dan hesaplanır (`shardsOf`): 501'den sonra her perde bossu bir, her büyük boss iki öz, 750'nin hesaplaşması iki öz daha. 1000'e kadar 62 öz eder; 15 kademenin bedeli (1, 3, 8) 60 özdür, son kademe yol bitmeden kırılır.
- Kademe altın (3.000, 6.500, 11.000) ve ikinciden sonra Kırık (10, 20) da ister; geri alınmaz. Seçim bedava değişir. Özü yetmeyen bozuk kayıtta yalnızca fazla kademe, en yükseğinden başlayarak ve bedeli iade edilerek düşer. Parçaları Sök kırılıma dokunmaz.
- Darbesi `kind: 'kirilim'`'dir: kritik, rün, kostüm ve ulti dolumu tetiklemez. Can ve kalkan yalnızca `heal` / `guardUp`'tan geçer. Kor Akışı savuruşu hızlandırır, yürüyüşü değil: hız tavanı 240 kalır.
- **Yeni kırılım:** `EMBERS`, `EMBER`, `HOOKS` ve `reactions.js` → `FORGE` birlikte gelir; `tests/v2.ocak.test.mjs` denetler.
- Perde kartı ve hava kuralı yoktur: çağlar yalnızca renk ve ortamla ayrılır. Eklenirse davranış değiştirir, sayı büyütmez.

## Uyanış Katmanı

500 zaferiyle açılan, 1000'e kadar süren gelişme. Dördüncü sütunu Demirci'nin kendisidir (yukarıda); öteki üçü `core/awaken.js`'tedir.

| Sütun | Kayıt | İşi |
|---|---|---|
| Kostüm Uyanışı | `kostum.uyanis` | Kızıl Pelerin: açık rakibe bitirici bir kez daha keser • Gece Kuşağı: ATIL daha çabuk toparlanır • Dağ Kürkü: tuzak direnci • Simya Önlüğü: iki tepkimenin arası kısalır • Yel Kaftanı: DÖN'den çabuk toparlanma ve pasif desteği • Sur Zırhı: darbeden sonraki dokunulmazlık uzar |
| Rün Aşımı | `runler.asim` | Her kademede iz derinleşir; ikinciden sonra koşullu tetik (yanarken düşen izi sıçratır, son savuruş üşüyeni dondurur…) |
| Kırık Yemin | `ulti.yemin` | 1: ulti çabuk dolar • 2: vurduğu rakibin zırhı parçalanır • 3: ultinin ardından kalan etki |

- **Üçer kademe**, 500, 650 ve 800 geçilince açılır (`RANK_AT`); her biri altın ve Kırık'ı birlikte ister. Yalnızca takılı olan savaşa girer.
- **Ham güç vermez.** `awakened(kit, save)` can, darbe, kritik ve DÖN'ün gücünü değiştirmez; birim testi denetler. Darbesi `kind: 'uyanis'`'tir: kritik, rün, kostüm ve ulti dolumu tetiklemez.
- **Tılsımlar bu katmanda yoktur:** basamağı olmayan sabit pasiflerdir.
- **Sayılar** `WAKE` ve `WAKES`'tedir, cümleler oradan üretilir. Yeni bir satır `HOOKS`, `reactions.js` → `WAKEN` ve testle birlikte gelir (`tests/v2.uyanis.test.mjs`).

## Ustalık

- **Puan** yalnızca perde bossundan gelir: ilk on perde birer puan, sonra dokuz perdede bir puan (`pointsOf`); on beşincisi ve sonuncusu 550'dedir. Kazanılan puan kayda yazılmaz, `enBolum`'dan hesaplanır; tekrar geçmek puan vermez.
- **Dallar.** VUR, ATIL ve DÖN'ün beşer puanı vardır. 1, 3 ve 5. puanda iki kuraldan biri seçilir (`GATES`). İlk çağın 10 puanı iki dalı bitirir; üçü birden ancak 550'de tamamlanır.
- **Kurallar** `RULES` sayılarını ve `kit.has` bayraklarını kullanır. Bir kattaki iki kural güçte denktir; biri değişince ötekiyle birlikte ölçülür. Metin aynı sabitten üretilir.
- **Bedava.** Kuralı değiştirmek ve puanları geri almak bedavadır; geri alınca seçimler unutulmaz.
- **Gösterim.** Her kuralın `practice.js` → `DEMOS`'ta bir sahnesi vardır: önce kuralsız, sonra kurallı oynar. Kilitli kural da izlenir. Birim testi iki hâlin gerçekten ayrıştığını denetler; yeni kural sahnesiyle gelir.
- **Savaşta görünenler.** Ritim kahramanın altında altın yay, hazır Karşılık ince parlak halka, Çift Adım'ın kalan hakkı ATIL düğmesinde sayıdır.

## Arayüz

- **Ana ekran** tek büyük düğmelidir: kaldığın yerden devam. Bölümler, Demirci, Ustalık, Rünler, Tılsım ve Ulti, Kostümler, Ayna Düellosu, Vitrin, Antrenman kapılardır; Mağaza ve Online savaş düğmesinin altında (yatay telefonda yanında) ayrı durur; günlük görevler tek satırlık şerittir. Yapılacak iş varsa kapıda işaret durur.
- **Menü sahneleri** kaydı her karede okumaz: kayıt yazılınca artan sayaca bakar (`practice.js` → `renew`, `watchKit`). Zemin önbelleği 8, tuval 6 milyon pikseli aşmaz.
- **Hikâye anları** (`scenes.js`): menüden önce, boss odasından önce, bossun canı eşiğe inince ve zaferden sonra. Sahne açılmadan altın ve ilerleme çoktan yazılmıştır; sahneye giden savaşta kontroller kilitlidir (`fight.js` → `cut`).
- **Kısa etki, tam kural.** Damga, kırılım, ustalık kuralı, tepkime, tılsım, ulti, kostüm ve uyanışın iki metni vardır: `ne` bir satırlık etkidir (`Kritik → 3 sn kanama`), `tam` kuralın kendisidir. Ekranda `ne` yazar; `tam` başlığın yanındaki `?` düğmesindedir (`ui.js` → `hint`, `explain`). Kural değişince ikisi birlikte değişir. `v2.cephanelik.test.mjs` her `tam` metnin o pencerede bulunduğunu denetler. "Güç" sözü ortak ölçüdür (`base`), pencere bunu da söyler.
- **Tek altın düğme.** Sayfada altın dolgu yalnızca bir düğmededir: o an yapılabilen ilk iş (`rune-screen.js` → `leadOf`), yoksa savaş düğmesi (`ui.js` → `battle`). Seçili olan altın çerçeve taşır, dolgu taşımaz. Aynı test her kayıtta, her basıştan sonra sayar.
- **Kesedeki +.** Başlıktaki her para basılır (`ui.js` → `stock`): altın, Kırık, Çatlak Özü, ustalık puanı, Hiçlik Özü, Kül Mührü. Pencere kaynakları ve o anki kazancı yazar (`core/sources.js` → `sourcesOf`), satır o ekranı açar ve basılacak düğmeyi parlatır (`beckon`). Sayılar sahibi olan kuraldan okunur; `v2.kaynak.test.mjs` yazanın gerçekten geldiğini denetler. Yeni kazanç yolu oraya da eklenir. Ayrı bir para mağazası yoktur; savaşta ve dalga arasında + yoktur.
- **Yasak Ocak'ın satırları.** Beş parça birer satırdır ve satırından dövülür; şerit, damga ve kırılım yalnızca açık parçada durur. Açılışta seçim bekleyen parça açıktır.
- **Dar ekran.** `deep` sayfada paralar başlığın altındaki satıra iner (`--bar` yapışkan sahnenin yerini taşır), `brief` sayfada fısıltı `?` penceresine geçer.
- **Sayfalar.** Hepsi `ui.js` → `page` ile kurulur: solda geri düğmesi, sağda o sayfanın parası (`corner`). Esc ve telefonun geri tuşu aynı yolu izler: soru → sayfa → menü; savaşta önce duraklatır.
- **Tanıtım.** Yeni rakip ilk çıktığında savaş durur, `practice.js` → `MEET` sahnesi saldırısını ve doğru cevabını oynatır. Yeni rakip `lore.js` metni ve `MEET` sahnesiyle gelir; birim testi sahnede darbe yenmediğini ve karşılık verildiğini denetler.
- **Sonuç kartı** ilk 450 ms basış almaz: basılı kalan parmak veya tuş kartı atlatmaz. İlk düğme en yararlı adımdır (yeni puan varsa Ustalık, altın yetiyorsa Demirci).
- **Görünüm.** Renkler ve ölçüler `shell.css` başındadır. Köşesi kesik levha tek biçimdir (`--edge`, `--fill`, `--c`, `--w`). Basılan her öğe en az 44 px'dir. Canlı tuvalin üstünde `backdrop-filter` yoktur.
- **Yazı.** Başlıklar Grenze ve Grenze Gotisch'tir (`fonts/`, SIL OFL 1.1), yalnızca Türkçe ve Latin harfleri taşır; İngilizceye de yeter. Yeni harf gerekirse dosya yeniden üretilir.
- **Ayarlar cihazındır** (`kua2_ayar`): `gfx`, `ses`, `sarsinti`, `titresim`, son seçilen antrenman. İlerleme sıfırlanınca kalır. Hareketi azaltan cihazda sarsıntı kapalı başlar, menü sahnesi durur.

## Motor Odası

Ayarlar'dan açılan, admine v2'nin içini gösteren bölümdür. v2 her girişte oyunla açılır; oda seçimi saklanmaz.

- **Beş bölüm.** *Bağlar*: 37 parçanın haritası, motorun tek adımı, olaylar. *Düğmeler*: her ekranın düğmesi ve çalıştırdığı işlevler. *Zorluk*: yolun eğrisi, baskının sekiz ayarı,
  senin gücün. *Hesaplar*: ayarları çevrilen formüller. *İşlevler*: bütün işlevler, arama ve çağrı zinciri.
- **Koddan ayrılamaz.** Sayılar çekirdekten okunur veya `lab.js` ile gerçek motorda ölçülür. Otuz sekiz hesap formülün sonucunu motorun ölçtüğüyle yan yana gösterir; birim testi binlerce ayarda ikisini karşılaştırır.
- **Yalnızca okur.** Kayda, ayara ve ağa dokunmaz; denemeler kaydın kopyasında yapılır.
- **Denenen kahraman.** Düğmeler ve Zorluk'un üstündeki anahtar iki kahramanın kitini kaydın kopyasında takar; Yemin bozulmaz. Zorluk'ta bölümü 750 veya 1000'e çekmek Sevgili'yi karşıt kitle gösterir.
- **Altının yettiği takım.** Terazi dört takımı tartar: yükseltmesiz, senin, yalnızca ilk geçişte kazandığını harcayanın (`journey.js`) ve sınırdaki.
- **Ayrı yüklenir.** `atlas-room.js` `import()` ile, biçimi (`css/atlas.css`) onunla birlikte gelir: inmezse oyun etkilenmez, Ayarlar açık kalır. Odayı `main.js`'ten başka hiçbir dosya tanımaz.
- **İşlev ekler, siler veya adını değiştirirsen** `node tests/v2.source.mjs > v2/js/atlas/calls.js` çalıştır ve `functions.js`'e bir cümle yaz. Yeni düğme `buttons.js`'e, yeni olay `systems.js` → `EVENTS`'e,
  yeni formül `machines.js`'e gelir. Eksik kalırsa `tests/v2.motor.test.mjs` hata verir.

## Admin Modu

Test sürümünde (`shell/config.js` → `ADMIN_MODE`) Ayarlar'daki **Admin Paneli** düğmesiyle açılan çekmecedir. Süren savaşa karışabilmek için aynı düğme duraklatma kartında da vardır; oyun ekranlarının kenarında hiçbir şey durmaz.

- **On sekme.** *Kayıt*: yedek, geri dönüş, dışa ve içe aktarma, temiz sıfırlama. *Kahraman*: Alaz ve Sera, ad, Savaş DNA'sı. *Yol*: ışınlanma, 500/750/1000'in ilk veya tekrar hâli, hikâye bayrakları.
  *Güç*: para, bütün yükseltmeler, iki hazır profil. *Savaş*: ölümsüzlük, tek vuruş, boss canı, ulti, pasif, odayı kazanma ve kaybetme. *Sicil ve Mağaza*: Bilek Karnesi, başarım aç-kapa ve bant denemesi, Reklamları Kaldır Simülasyonu, günlük hakların sıfırlanması, Mağaza provası anahtarı. *Sahne*: sahneler, anı kırıkları, bantlar, sözler, sesler, müzik dosyaları.
  *Çağ ve Çember*: görünen tavanın üç hâli, on çağın arenası, tehlikesi ve ortam sesi; Çember'de dalgaya ışınlanma, öz ve mühür, Mühür Taşı'nın canlı hâli, ölüm denemesi.
  *Görsel*: bütün sekmeler, dövme, kostümler, rakipler, bosslar ve hamleler; her biri tek dokunuşta canlı oynar. *Hikâye*: kanon özeti (`data/story/kanon.js`), baştan sona tek sayfa; oyunun replik dökümü değildir. Son başlığı oyunun belgeden ayrıldığı yerleri sayar.
- **Asıl kayıt yitmez.** İlk değişiklikten hemen önce kayıt `kua2_yedek`'e kendiliğinden yazılır (`oto`); elle alınan yedek (`elle`) ayrı durur. Aynı deneme sürdükçe otomatik yedek yenilenmez: yerini denenmiş kayıt alırdı. Dönülen yedek yerinde kalır.
- **Her kayıt onarımdan geçer.** `atlas/admin.js` kaydın kopyasını değiştirir ve `openSave`'den geçirir: panelin verdiği, yenilenen sayfanın açacağıyla aynıdır. Bu yüzden bayraklar tek tek değil, onları doğuran yolla birlikte yazılır;
  bir yükseltmenin tavanı da yolun izin verdiği yerdir. Yol geri gidince kırpılan takım rafta bekler, ilerleyince geri gelir.
- **Motorun kuralı değişmez.** Savaşa her adımın iki yanından dokunulur (`fight.js` → `probe`). Kazanılan oda, kaçan boss ve ikinci yüz motorun kendi yolundan geçer; hiçbir hile açık değilken savaş bayt bayt aynıdır.
- **Çekmece açıkken** savaş durur. Oynayan sahnenin üstünde açılmaz. Geri tuşu ve Esc önce çekmeceyi kapatır; yazılan harf savaşa gitmez.
- **Önizleme iz bırakmaz.** Sahne, bant ve sözler kaydın kopyasıyla oynar; anı kırıklarının açılması yalnızca o oturumluktur. "İlk izleyiş" seçilince "Atla" gizlidir, sözler dokunarak geçilir.
- **Yalnızca bu cihaz.** v2'nin sunucuya yazdığı hiçbir şey yoktur, Admin de eklemez. Test Modu açıkken değişiklikler onun kopyasında kalır, yedek yine asıl kayıttan alınır.
- **Ayrı yüklenir.** İnmezse oyun aynen sürer, yalnızca günlüğe yazılır.

## Kayıt: `kua2_save`

Cihazda `{ damga, veri }` zarfıyla durur; zarf kabuğun, veri çekirdeğindir.

```
v          şema sürümü (14)
basladi    kaydın açıldığı an
kurucu     true / false: v1 oyuncusunun kozmetik rozeti (Vitrin); hiçbir güce bağlanmaz, sıfırlamada korunur
altin      eldeki altın
enBolum    geçilen en ileri bölüm (0–1000)
kosu       null veya { bolum, can }   yarıda kalan perde: girilecek oda ve canın payı
demirci    { seviye: { parça: 0–110 }, damga: { parça: kimlik veya '' }, agirlik, odenen: { parça: altın } }
ustalik    { puan: { dal: 0–5 }, secim: { dal: [kural, kural, kural] } }   seçilmemiş kat ''
runler     { acik: [altınla alınan elementler], yuva: [element, element, element], asim: { element: 0–3 } }   boş yuva ''
tilsim     { acik: [altınla alınan tılsımlar], yuva: [tılsım, tılsım] }
ulti       { acik: [altınla alınan ultiler], secili: ulti veya '', altin: { ulti: 0–3 }, kirik: { ulti: 0–5 }, yemin: { ulti: 0–3 } }
kirik      eldeki Kırık
ayna       { gecti: 0–15, gun, bugun: [ödülü alınan kademeler], kac }
kostum     { secili, seviye: { kostüm: 0–5 }, uyanis: { kostüm: 0–3 },   0: senin değil
             gorunum: { giyili, onde, sabit } }   kozmetik yuvası • onde: güç kostümünden sonra giyildi • sabit: sabitlenen görünüş
gunluk     { gun, gorev: [üç ad], sayac: [üç sayı], alindi: [üç işaret], toplam }
vitrin     { secili: { raf: parça }, acik: { raf: [altınla alınan parçalar] } }
magaza     [Mağaza'dan alınan ürünlerin kimliği]   ödeme bağlanana dek yalnızca Admin yazar; sıfırlamada korunur
sicil      { zafer, yenilgi, seri, enSeri, lekesiz, buyuk, buyukLekesiz, bitirici, kacis, siyrilma, pasif, ayna, sure, acik: [kazanılan başarımlar], cerceve, rozet: [4 başarım, boş yuva ''] }   sayaçların anlamı record.js'te
reklam     { gun, an, sayac: { gorev, ocak, kivilcim, altinZinciri, kirikZinciri }, sans, kaldir }   sayac: bugün kullanılan hak; sans: ikinci şansını kullanan perde, 0: yok; kaldir: Reklamları Kaldır
hikaye     { seciliKarakter, oyuncuAdi, oyuncuAdiKilitli, kitap, lobiDurumu, acilanAnilar, finalSecimi, kopru, ihanetGecildi, ilkYuzlesmeGecildi, sahne, sohbet, yalnizUlti, dna }   alanları STORY.md'de
kirilim    { kademe: { parça: 0–3 }, secim: { parça: kural kimliği } }   Çatlak Özü yazılmaz, enBolum'dan hesaplanır
sonsuz     { kosu, tas, sonsuzEnYuksekDalga, sonsuzBoss, muhurTasiCakmadanEnYuksekDalga }   kosu: null veya { dalga, guc: { güç: seviye }, oz, kul, can, an }; an: yarıda kalan dalganın kopyası veya null (moment.js); tas: Mühür Taşı, koşunun can'sız ve an'sız kopyası
tanidik    tanıtılmış rakipler, tuzaklar, tehlikeler ve nitelikler; kart "Savaşa Başla" ile kapanınca yazılır
dilTercihi 'en' veya 'tr'; yalnızca oyuncu dili elle seçtiyse vardır, sıfırlamada korunur. Şemayı değiştirmez
deneme     { "<deneme>_<zorluk>": { oda, sure, kac } }   en iyi oda, en iyi süre (ms, 0 = bitmedi), kaç kez denendi
```

- **İleri kayıt açılmaz.** Kaydı daha yeni bir sürüm yazdıysa ne yorumlanır ne ezilir; ekranda yazar.
- **Bozuk alan yalnızca kendisi onarılır** ve günlüğe yazılır.
- **Hikâye.** Kahraman, on üç sahnenin bayrağı, anılar ve 1000'deki dört final kayıtta durur. İkinci Kitap'ı 500 zaferi açar (`story.js` → `advanceStory`): Yasak Ocak ve Uyanış Katmanı da onunla yanar.
- **Açılamayan kayıt silinmez.** En yeni kopya bozuksa sıradaki sağlam kopya açılır. Hiçbiri açılmazsa ham hâli `kua2_bozuk`'ta saklanır ve oyuncuya sorulur; `load` yalnızca okur, hiçbir kopyanın üstüne yazmaz.
- Şema 13'te Çember'in yarıda kalan ânı yoktu: dalga baştan başlar, başka bir şey değişmez.
- Şema 13'te `magaza` da yoktu: boş liste gelir. `sicil.rozet` boş gelir. `kostum.gorunum` da yoktu: boş gelir; o kayıtta Son Mühür zırhı giyilmişse (`vitrin.giysi`) sabitlenmiş görünüş olarak taşınır.
- Şema 12'de sicil, reklam hakları ve yeni dört alışkanlık yoktu: her şey aynen taşınır. Zafer, büyük boss ve Ayna sayaçları yoldan bilinen kadarıyla dolar, hak edilmiş başarımlar sessizce açılır; ölçülmemiş hünerler sıfırdan, yeni alışkanlıklar nötrden başlar. Eski dört alışkanlık ve örnek sayısı korunur.
- Şema 11'de Sonsuz Çember yoktu: her şey aynen taşınır, Çember boş başlar.
- Şema 9'da ödenen altın yazılmıyordu: ilk açılışta o günkü bedelden doldurulur.
- Şema 8'de uyanış kademeleri, 500 ve 750 bayrakları ve bugünkü `dna` yoktu: ilerleme, altın, Kırık ve bütün yükseltmeler aynen taşınır; bayraklar yoldan hesaplanır, kademeler sıfırdan, alışkanlıklar nötrden başlar.
- Şema 7 yolu 100 bölümde bitiriyordu: ilerleme aynen taşınır, geçilmiş Ayna kademeleri korunur. O sürüm yeni kaydı açmaz, yoksa 100'den ilerisini kırpardı.
- Şema 6'da hikâye yoktu: ilerlemiş ama kahramansız kayıt saklanır (`kua2_bozuk`) ve yol baştan başlar; hiç oynanmamış kayıt açılışı görür.
- Şema 5'te Ayna, kostüm, görev ve Vitrin yoktu: ilerleme ve varsa Kırık aynen taşınır, yeni alanlar baştan başlar. Senin olmayan kostüm ve parça ilkine döner.
- Şema 4'te rün, tılsım, ulti ve Kırık yoktu: ilerleme aynen taşınır, yuvalar boş gelir. Perdesi geçilmemiş yuva, alınmamış element, tılsım ve ulti boşalır; senin olmayan ultinin basamağı sıfırlanır.
- Şema 3'te Ustalık yoktu: ilerleme aynen taşınır, geçilen perdelerin puanı hazır bekler. Kazanılandan çok puan yazan kayıtta puanlar sıfırlanır, seçimler kalır.
- Şema 2'de yalnızca antrenman sonuçları vardı, taşınır. Şema 1 boş iskeletti: açılınca yenilenir, yalnızca `kurucu` taşınır.
- Kayıt oda temizlenince, duraklatınca, yenilince ve Demirci'de yazılır; dövüşün içinde yazma yoktur. Oda altını, ilerleme ve kaldığın yer tek yazmada gider: biri olmadan öteki kalmaz.

## Kabuğun sözleri

- **Depolama.** `localStorage` anahtarları `kua2_`, önbellek adları `kua2-cache-` ile başlar. Veritabanı `kua2_db`'dir (kayıt yedeği ve günlük).
  v2'nin `localStorage` payı 96 KB, günlük 500 satırdır: v1 ile paylaşılan kota korunur.
- **Çıkış.** Safari, çıkılan sayfayı geri tuşu için dondurup saklar; yarım kalan veritabanı işlemi de donar ve veritabanını yeni sayfaya kilitler. Bu yüzden `pagehide`'da
  veritabanına yazılmaz: kayıt `localStorage`'a yazılır, süren işlem bırakılır, bağlantı kapatılır. Bellekten dönen sayfa baştan yüklenir.
- **Bekleme.** Açılış yolundaki hiçbir tarayıcı veya ağ isteği süresiz beklenmez (`shell/wait.js`). Veritabanı geç yanıt verirse açılış `localStorage` kopyasıyla sürer, daha yeni yedek sonra alınır.
- **Oturum.** Kapı v1'in oturumunu yalnızca okur ve iki GET isteğiyle rolü sorar. Oturum kütüphanesi yüklenmez, anahtar yenilenmez. Süresi dolmuşsa v1'e gönderir.
- **Kapı arayüzdür, güvenlik sınırı değildir.** Kod herkese açıktır. v2'nin sunucuda yazabildiği hiçbir şey yoktur.
- **Service worker.** Kapsamı yalnızca bu klasördür, önce ağa bakar, admin doğrulandıktan sonra kaydolur.
- **Baştan başlatma ve kaldırma.** "İlerlemeyi Sıfırla" yalnızca kaydı başa döndürür, ayarlar kalır. "v2'yi Bu Cihazdan Kaldır" v2'nin cihazdaki her şeyini siler:
  yalnızca bu önekleri ve kapsamı tam olarak bu klasör olan service worker'ı.
