# Kırık Yemin: Kırk Yedinci Döngü — teknik anlatı şartnamesi

Ana hikâye belgesinin koda yön veren özetidir. Bu dosya kuralı söyler; adlar ve tetikler `js/core/story.js`'te, dövüş stilleri `js/core/fighter-kits.js`'te, metinler `data/story/`'dedir.
**Yazılan:** iskelet, iki dövüş kiti, 500 → 501 kırılımı, Uyanış Katmanı, Savaş DNA'sı, 750 ve 1000'in düelloları, siyah açılış ve kahraman seçimi, altı hâlli sığınak ve konuşmaları, boss bantları, fısıltılar, Yemin'in ulti üstündeki görünüşü, Kayıp Döngüler, Son Mühür rafı, Sahne Yönetmeni ile 500, 501, 750 ve 1000'in sahneleri, dört kalıcı final ve müzik kancaları.
**Yazılmayan:** savaş çizimlerinin yenilenmesi (Faz 3.5; sahneler onu kendiliğinden kullanır), final giysilerinin üstte görünmesi ve iki müzik dosyasının kendisi.

## Kahramanlar

| | Alaz | Sera |
|---|---|---|
| Kimlik | `alaz`, erkek savaşçı (`cinsiyet: 'erkek'`) | `sera`, kadın savaşçı (`cinsiyet: 'kadin'`) |
| Stil | Kor Kesimi: ağır, geniş, kırıcı | Gümüş Akış: seri, uzun, akışkan |
| Simge | **Kor Kırığı**: dört köşeli kırık yıldız, yalnızca düz çizgi, kor altını ve koyu kızıl | **Gümüş Girdap**: çift sarmal halka, yalnızca kavis, ay gümüşü ve buz camgöbeği |

- **Seçilmeyen kahraman Sevgili'dir** (`HEROES[id].es`): sığınaktaki ortak, 500'deki ihanet, 750 ve 1000'deki rakip. Dövüşürken kendi stilini kullanır.
- **Ad.** Varsayılan adların tek yeri `HEROES`'tur. Oyuncu yalnızca kendi kahramanına, yalnızca seçerken ad yazabilir (2–20 karakter). `chooseHero` seçimi ve adı birlikte kilitler; adsız başlayan da
  sonradan yazamaz. Sevgili'nin adı hep varsayılandır. Ekranda ad `namesOf` ile okunur ve yalnızca `textContent` ile basılır.
- **Beş simge** (`EMBLEMS`, dosyaları `assets/emblems/`): kahramanların kendi simgeleri `kor-kirigi` ve `gumus-girdap`; yeminin üç hâli `tam-tutulma`, `kirik-yemin`, `onarilmis-yemin`. Sayfa, tuval, sahne ve ulti aynı
  dosyayı `shell/emblem.js`'ten alır; hangi hâlin görüneceğini `oathState` söyler. İhanet izlenmeden simge kırılmaz.
- **Ortağının adı alınamaz** (`nameClash`): büyük küçük harf ve boşluk farkı kaçış yolu değildir. Kendi kahramanının adı yazılabilir.

## Ortak denge çerçevesi

`SHARED` tavanları `tuning.js` → `HERO`'dan okur; iki stil de aşamaz. Birim testi eşitliği denetler.

| Aynı olan | Farklı olan |
|---|---|
| Can, yürüyüş hızı, ATIL'ın tamamı, iyileşme ve kalkan tavanı, kritik | Vuruş sayısı (2 / 3), yay (140° / 95°), erişim, itiş |
| Kesintisiz VUR'un saniyedeki hasarı ve denge kırışı | Bütçenin vuruşlara dağılımı (`pay`, `sars`) |
| DÖN'ün toplam hasarı, bekleyişi ve menzili | Alaz tek tur ve iter; Sera iki tur, itmez (`tur`) |
| Üç seçmeli ulti, hazırlığı ve yükseltmeleri | Pasif, ultinin üst kimliği (Yemin), kılıç, iz, ses |

- **Savaşa giriş.** Seçilen kahramanın kontratını `gear.js` → `kitOf` takıma çevirir. Kahraman seçilmemişse ortak kit kullanılır ve hiçbir sayı değişmez. Seçim oyunun ilk ekranında, siyah açılıştan sonra bir kez
  sorulur (`scenes.js` → `choose`) ve kilidi ekranın kendisi söyler. Hikâyeden önceki sürümden kalan, ilerlemiş ama kahramansız kayıt (`stranded`) saklanır ve yol baştan başlar. Motor Odası'ndaki anahtar yalnızca kaydın kopyasında dener.
- **Ortak ölçü.** Ulti, rün, tılsım, kostüm, kırılım, uyanış ve pasif darbeleri `kit.base` ile büyür; kahramanın kendi ilk savuruşuyla değil. `base` iki kahramanda da aynıdır.
- **Bitirici.** "Üçüncü savuruş" diye bir kural yoktur: `isComboFinisher(kit, adım)` Alaz'da ikinci, Sera'da üçüncü savuruşu söyler. İsabet veya bitirici başına işleyen her şey `kit.pay` ile çarpılır,
  seri vuran da ağır vuran da saniyede aynı karşılığı alır.

| | Alaz — Kor Kesimi | Sera — Gümüş Akış |
|---|---|---|
| Zincir | Geniş yatay süpürme → ağır dikey yarık | Hızlı kesik → ters kesik → ileri delici saplama |
| Yay ve erişim | ~140°, standart | ~95°, ucu %7–8 daha uzun |
| DÖN | Tek ağır 360° darbe, hafif iter | Çift hızlı 360° kesik, itmez |
| Pasif | **Kızgın Uç:** menzilin dış %15'iyle veya hazırlanan rakibe vurunca kılıç ısınır; sıradaki vuruş kalkanı kırar ve ek darbe vurur. İç beklemesi vardır | **Akış:** darbe yemeden bitirici veya kusursuz ATIL bir yük verir (en çok 3). Dolunca sıradaki bitirici veya DÖN 3 saniyelik Gümüş Kanama bırakır ve yükü harcar; darbe yükü siler |

- **Pasif bütçenin dışındadır** (`core/instinct.js`, sayıları `pasif.olcu`): ikisinin katkısı birbirine yakındır, birim testi motorda ölçer.

## Yemin: ultinin üst kimliği (kilitli)

Oyuncu üç ultiden (Kılıç Fırtınası, Yargı, Sığınak) birini seçer; Yemin onun **üstüne** ad, renk ve görüntü giydirir. Ultinin işi, dolumu, altın ve Kırık basamakları iki kitapta da bire bir aynıdır.

| | Birinci Kitap: İkili Yemin | İkinci Kitap: Kırık Yemin |
|---|---|---|
| Mühür | Tam Tutulma Mührü yanar | Kırık çizilir, eksik yarının yeri karanlıktır |
| Gölge | Hamleyi Sevgili tamamlar: Alaz'a Sera'nın gümüş kesikleri, Sera'ya Alaz'ın kor darbesi | Yoktur, yanında kimse belirmez |
| Ad (Alaz / Sera) | Tutulma Yarığı / Gümüş Kafes | Yalnız Kor / Çatlak Hilal |
| Renk | İki simgenin rengi birlikte | Karanlık kor / soğuk mavi-gümüş |

- **`oathOf(kahraman, kitap, ulti, durum)`** kimliği, `lines.js` → `oathText` ekranın sözünü ve simgesini verir. Paketteki üç giysi üç ultiye oturur. Yemin affedilince **Onarılmış Yemin** olur ve gölge geri döner.
- **Gölge görüntüdür:** vurmaz, süreyi uzatmaz, uyarıları örtmez. Kaybolması gücü düşürmez, yalnızlığı gösterir.
- **501'de ilk ulti** açıklanmaz: bildirim ve ipucu metni çıkmaz, yanında kimsenin olmadığını oyuncu kendisi görür. `yalnizUlti` bunu bir kez yazar; sonraki ultiler adıyla anılır.
- **Kitaba bağlıdır**, oynanan bölüme değil: ihanetten sonra eski bir bölüm yeniden oynanınca da Kırık Yemin'dir.

## Yol: iki kitap, on çağ

| Kitap | Çağlar | Ulti | Sığınak |
|---|---|---|---|
| 1 — Yemin ve Küller, 1–500 | Pas ve Kül Çukuru, Sırça Galerisi, Kızıl Ocaklar, Sessiz Zirve, Büyük Kapı Eşiği | İkili Yemin | `sicak` |
| 2 — Kırık Yemin, 501–1000 | Kırık Eşik, Unutulmuş Döngüler, Kanlı Ay Çemberi, Dilsiz Boşluk, Bininci Kılıç | Kırık Yemin | `bos` |

- **Büyük bosslar** her çağın 50. ve 100. odasındadır (`bossAt`). Aradaki perde bossları şimdiki gibi kalır.
- **Kitabı 500 zaferi açar.** Oda temizlenince `kitap` 2, `lobiDurumu` `bos` ve `ihanetGecildi` aynı kayıt yazmasında döner (`save.js` → `clearRoom` → `story.js` → `advanceStory`). Hiçbir altın, Kırık veya yükseltme
  silinmez. Zafer kartı çıkmaz, ihanet sahnesi oynar.
- **Köprü.** 500'ü sahne yazılmadan geçmiş kayıtta `kopru` yanar, sahne borçtur: menü açılınca sorulur, `seeScene` borcu kapatır. Borç varken Sevgili'nin adı hiçbir yerde görünmez; 1000'e öyle varan karşısında "Taçlı Gölge"yi bulur.
- **Yolun sonu söylenmez.** İhanet sahnesi izlenene kadar oyunun görünen sonu 500'dür; İkinci Kitap'ın çağları ve 1000 ancak ondan sonra, Sonsuz Çember ancak final seçilince görünür (`getVisibleProgressionCap`).
- **Geçilmiş bölümü yeniden oynamak** hikâyeyi geri almaz: sahne bir kez oynar, kitap değişmez.
- **Yenilgi** iki kitapta da perdenin ilk odasına döndürür; değişen, seni kimin çektiğidir (`BOOKS` → `ceken`). Birinci Kitap'ta Sevgili'nin elidir. İkinci Kitap'ta bir insan değil, göğsündeki **Kırık Yemin Mührü**'dür:
  Çember yarım kalmış yeminin sahibini, hesap kapanmadan ölüme bırakmaz. Oyuncu boş sığınağın soğuk taşında, kül öksürerek tek başına uyanır; sıcak karşılama ve teselli sözü yoktur.
- **Çalınan kılıç güç götürmez (kilitli).** İhanet hiçbir altını, Demirci seviyesini, damgayı veya yükseltmeyi silmez, düşürmez. Obsidyen kırığına 500 odalık bilek ustalığı işler; eski kılıçtaki gizli aktarım damgası da kalktığı için
  çalınan pay ilk kez bütünüyle sana akar. Değişen yalnızca kimliktir: Demirci'nin adı ve yüzü **Yasak Ocak** olur (`BOOKS` → `ocak`). Sahnede birikimin Sevgili'ye akması görüntüdür, sayıya dokunmaz.

## Uyanış Katmanı: 501–1000

Oyun 1000'e kadar her yönden gelişir ama bedel ve rakip sertleşir. Dört sütun vardır; hepsi 500 zaferiyle açılır, hiçbiri 1–500'ün yatırımını silmez:

| Sütun | Ne verir | Bedel |
|---|---|---|
| **Yasak Ocak** (Demirci) | Seviye 61–110; son seviye 991'de. Her seviye bir öncekinden az güç verir | Altın; 70, 80, 90, 100 ve 110. seviyede Kırık da |
| **Kostüm Uyanışı** | Her kostümün ikinci, taktiksel özelliği: ATIL toparlanması, tuzak direnci, bitirici, pasif desteği… | Altın ve Kırık |
| **Rün Aşımı** | İzin etkisi derinleşir; ikinci kademede koşullu ek tetik | Altın ve Kırık |
| **Kırık Yemin Evrimi** | Üç ultinin her birine üç iş: dolum temposu, zırh parçalama, kullandıktan sonra kalan etki | Altın ve Kırık |

- Son üçünün üçer kademesi vardır; 500, 650 ve 800 geçilince açılırlar. Ham can, darbe veya kritik vermezler.
- **Tılsımlar yükseltilmez:** v2'de basamağı olmayan sabit pasiflerdir ve öyle kalır. Ustalık'ın puanı da 550'de biter.
- Yasak Ocak'ın **kırılımları** (`core/embers.js`) ayrı durur ve sürer.
- Usta oyuncu az kaynakla çıkar, sabırlı ortalama oyuncu da doğru yapıyla 1000'i bitirebilir. Hiçbir bölüm yalnızca kaynakla veya yalnızca bilekle geçilen bir duvar olmaz.

## Sahne Yönetmeni

Büyük sahnelerin adımları, süreleri ve sözleri `data/story/scenes.json`'dadır; koda metin ve süre yazılmaz. `js/director.js` onları savaştan veya sığınaktan çıkmadan, üstüne binen bir katmanda oynatır. Tetikler
`SCENES` tablosundadır, oyuna `js/scenes.js` bağlar:

| Sahne | Sorulduğu an (`an`) | Bölüm | `scenes.json` |
|---|---|---|---|
| `acilis` | `secim`: ilk savaştan önce | – | – |
| `cag2`–`cag5`, `cag7`–`cag10` | `temiz`: oda temizlenince | 100, 200, 300, 400, 600, 700, 800, 900 | – |
| `ihanet500` (kendi müziği) | `temiz` | 500 | `scene_500_betrayal` |
| `lobi501` | `lobi`: ana menü açılınca | 500 geçilip ihanet görülünce | `scene_501_sanctuary_shift` |
| `yuzlesme750` | `oda`: odaya girerken | 750 | `scene_750_intro` |
| `kacis750` | `esik`: ortağın canı %30'a inince | 750 | `scene_750_escape` |
| `giris1000` (müzik burada başlar) | `oda` | 1000 | `scene_1000_intro` |
| `faz1000` | `esik`: can %50'ye inince | 1000 | `scene_1000_phase2` |
| `final1000` | `temiz` | 1000 | `scene_1000_choice`, seçilince o yolun kapanışı |

- **Akış** (`core/timeline.js`). Adım süresi dolunca kendiliğinden, dokununca (veya Enter, boşluk) ilerler. Tempo `PACE`'tedir: hiçbir kare 2,2 sn'den kısa durmaz ve söz okunacak kadar (1,4 sn + 18 harfe 1 sn) ekranda kalır; dosyadaki süre yalnızca alt sınırdır. Her karenin ilk 0,8 sn'sinde dokunuş sayılmaz: savaştan taşan ya da çift basış söz yutmasın. Sonra sağ altta "Devam için dokun" belirir.
- **Geçiş.** Kareler birbirine 0,4 sn kararıp 0,4 sn açılarak bağlanır, dokunuş da kareyi kesmez, karartmayı başlatır. Zifirde başlayan iki kılıç kesiği (`blackout_…`) açılmayı beklemez: çizgi sesiyle aynı anda görünür. Karar sorulan son kare kararmaz. Süreler geçen gerçek zamandan sayılır; 60 ve 120 Hz ekranda sahne aynı sürer.
- **"Atla"** yalnızca yeniden izlerken (`isReplay`) ve Admin önizlemesinde (`isAdminPreview`) vardır. İlk izleyişte düğme hiç kurulmaz; Esc ve geri tuşu da sahneyi kapatmaz. Karar bekleyen sahnede "Atla" yalnızca sözleri geçer, kararı sorar.
- **Boss eşiği.** 750'nin %30'u ve 1000'in %50'si sahneye giderken savaş duraklatılamaz: menüye çıkan oyuncu kaçış sahnesini bir daha göremezdi.
- **Yarıda kesilen sahne** (`director.stop`, "Atla") çalan uzun seslerini de çeyrek saniyede söndürür (`audio.fade`); sesleri sığınağa taşmaz.
- **Kullanım.** `dueScene(kayıt, an, bölüm)` sıradaki sahneyi söyler; bitince `seeScene` yazar ve kayıt saklanır.
- **Önce kayıt, sonra sahne.** Oda altını ve ilerleme sahne başlamadan yazılır. Yarıda kalan sahne kaybolmasın diye menü açılırken önce `dueScene(kayıt, 'temiz')`, sonra `'lobi'` sorulur. Final kararı da kapanıştan önce yazılır;
  karar verilmeden kapanan sayfa açılınca sahne yeniden başlar. "Sonra Karar Ver" diyene o oturumda kendiliğinden sorulmaz, Son Mühür kapısı bekler.
- **Bir kez.** Bölüm geçilince onun `oda` ve `esik` sahneleri de görülmüş sayılır (`advanceStory`). 500, 750 ve 1000 yeniden oynanınca hiçbir sahne ve seçim açılmaz; 750 yine %30'da zaferle biter.
- **Sessiz zafer.** 500'ün ve 1000'in ilk zaferinde ses, altın ve sonuç kartı çıkmaz: kontroller kilitlenir, HUD solar, sahne başlar (`scenes.js` → `hushed`). Kart sahneden sonra gelir.
- **Görüntü** (`view/stage.js`). Zemini, kişileri, kılıçları ve sığınağı savaşın kendi çizim dosyaları çizer; sahne yalnızca kimin nerede durduğunu, ışığı ve parçacıkları bilir. Savaşın çizimi yenilenince sahneler değişmeden yenilenir.
- **Ses.** Her `sfx` anahtarının tarifi `shell/scene-sfx.js`'tedir. Büyük kesikten sonra bütün ses 0,8 sn tamamen susar. `music_500_…` anahtarları, müzik dosyası yokken onun yerini tutan alçak seslerdir.
- **Hareketi azaltan cihazda** sarsıntı ve ani ışık yoktur, sözler ve süreler eksilmez.

**Anılar** (`MEMORIES`) çağın büyük bossundan sonra açılır: 550 kendi el yazın, 650 Döngü 1, 700 Döngü 14, 850 Döngü 32, 900 Döngü 41. Belge Döngüler için yalnızca çağı söyler; bölümler öneridir.
Aynı bölümde hem anı hem çağ geçişi varsa önce anı oynar.

**Sığınak** ana menünün kendisidir (`refuge.js`, `view/sanctuary.js`). Altı hâli vardır (`LOBBIES`): `sicak`, `bos` ve finalle gelen `final_affet`, `final_infaz`, `final_muhurle`, `final_reddet`. **Sevgili 500'den sonra sığınakta ve ocakta görünmez**, affedilse bile: o yolda ocak yeniden sıcaktır ve sesi duyulur.

- **Evreler** (`phaseOf`): 1–150 flört, 151–350 dil sürçmeleri, 351–500 gizli veda, ihanetten sonra boş sığınak ve yankılar.
- **Konuşma** (`lines.js` → `speak`): Demirci, kostüm, yenilgi ve Ayna'dan dönünce o anın sözü; yoksa 3–5 odada bir boşta söz. Havuz bitmeden aynı söz gelmez (`sohbet`).
- **Boss bantları.** On yedi büyük boss girişte ve düşerken ince bir bantta konuşur, savaş durmaz. 500, 750 ve 1000 bantsızdır: onlar sahnelidir.
- **Fısıltılar.** On iki sistemin her sayfasında, başlığın altında tek ince satır: 300'den önce, 300–500 ve 501'den sonra başka söyler.
- **Kayıp Döngüler.** Başlıktaki düğme; on anı kırığı (`SHARDS`, eşikleri 550–960) ve bir kez izlenmiş sahneler. Kilitli kırık yalnızca eşiğini gösterir. Yeniden izlenen sahnede "Atla" vardır; sahne sormaz ve kayda yazmaz. Seçilen finalin kapanışı ayrı satırdır.

## Final

İki yüzleşmenin bossu da **oyuncunun seçmediği kahramandır** ve onun kitiyle dövüşür (`core/lover.js`): Alaz'ın karşısında Sera'nın üçlü zinciri ve çift DÖN'ü, Sera'nın karşısında Alaz'ın ikili ağır zinciri. Her
vuruşu öteki bosslar gibi önce uyarır; yardımcı çağırmaz.

| | 750 — İlk Yüzleşme | 1000 — Taçlı Sevgilin |
|---|---|---|
| Faz | Tek | İki |
| Stil | Karşıt kit | Karşıt kitin tam ustalığı: daha geniş yay ve çember, bir de Yemin hamlesi |
| Duruş | Açık | **Karşılama:** çelik halka yanarken kılıcını karşılar, DÖN ve ulti geçer; hamlesi çıkınca halka söner |
| Savaş DNA'sı | En baskın 1 alışkanlık, hamle ağırlığı en çok %50 | En baskın 2 alışkanlık, en çok %50 |
| Eşik | Can %30: savaş anında kesilir, **kaçar, ölmez** | Can %50: can yenilenmez, 1,2 sn dokunulmazlık ve hafif itme |
| Sonrası | Tam zafer ve ödül, 751 açılır, `ilkYuzlesmeGecildi` yazılır | Artan tempo ve yerde uyarı çizgisiyle beliren **Bozuk Tutulma mühürleri** |

- **Eşik delinmez.** Rakibin canı yalnızca `combat.js` → `wound`'dan azalır; ulti, kanama, iz, pasif ve İnfaz dahil hiçbir yol eşiğin altına inemez.
- **Uyarlanma yalnızca sıklıktır:** hangi hamlenin geleceğini biraz değiştirir; uyarı süresini, darbeyi ve hızı değiştirmez. Okunan alışkanlık oda başında tek cümleyle söylenir, aynı hamle en çok iki kez üst üste gelir.
- Elindeki, 500'de çaldığı Yemin Kılıcı'dır. Kaçışın sözü zafer kartında okunur, final seçimi `final1000` sahnesinin sonunda sorulur.

1000 temizlenince seçim sorulur (sonuç kartı ve ana menü → **Son Mühür**); seçmeden çıkana menü yeniden sorar. `chooseEnding` bir kez yazar, geri alınmaz. Yalnızca ilerlemeyi sıfırlayan başka final görür.

| Kimlik | Final | Unvan | Giysi |
|---|---|---|---|
| `affet` | Kırk Sekizinci Şafak | Merhametli Çelik | Altın Çatlak Zırhı |
| `infaz` | Kısas | Yalnız Hükümdar | Kızıl İnfaz Pelerini |
| `muhurle` | Tersine Döngü | Soğuk Adalet | Obsidyen Gardiyan Zırhı |
| `reddet` | Mühür Kıran | Mühür Kıran | Kül ve Hiçlik Örtüsü |

**Son Mühür rafı (kilitli).** Ödüller Vitrin'de, standart parçalardan ayrı ve en altta duran tek bir prestij rafındadır: **"Kırk Yedinci Döngü — Son Mühür"** (`LAST_SEAL`). `endingShelf(kayıt)` dört satırı verir:

- Seçilen yolun giysisi ve unvanı açılır, **"Mühürlendi"** damgasıyla parlar (`muhurlendi`).
- Öteki üçü siluet olarak, **"Seçilmeyen Yol"** adıyla kalıcı kilitlidir (`secilmeyen`). Altınla, Kırık'la veya görevle açılmaz.
- Seçimden önce raf görünmez: finalleri önceden ele vermez.
- Ödüller yalnızca görünüştür, güç vermez. Unvan Vitrin'e gelir (`SHELVES.unvan`, `final` koşuluyla); giysi rafta durur, üstte görünüşü henüz yazılmadı.

## On iki ipucu

Her sistem 500'e kadar sıcak görünür, sonra anlamı döner. Eşikleri ve izledikleri kayıt alanı `data/story/ipuclari.js`'tedir. Belgenin sayı vermediği eşikler (Demirci 10. seviye, Ayna 4. kademe,
rün için 10 ve Ustalık için 6 puan) öneridir. Rünlerin kendi ustalığı yoktur; rün yazıları harcanan Ustalık puanıyla çözülür.

## Savaş DNA'sı

`core/dna.js` her bölümün sonunda sekiz alışkanlığı ölçer ve kayan ortalamaya katar (yeni bölümün payı beşte bir; ilk bölümler düz ortalamadır). Hepsi 0–1'dir, 0,5 nötrdür:

| Ölçüt | Neyi ölçer | 0 | 1 |
|---|---|---|---|
| `atilSikligi` | Saniyedeki ATIL | az kaçar | sık kaçar |
| `donOrani` | Dolabilen DÖN'lerin kaçının kullanıldığı | DÖN'ü saklar | doldukça döner |
| `mesafeTercihi` | En yakın rakibe ortalama uzaklık | dibine girer | uzak durur |
| `ultiZamanlamasi` | Dolu ultinin bekleyişi | dolunca basar | bekletir |
| `komboDisiplini` | Başlanan zincirlerin kaçının son vuruşa vardığı | vurup çekilir | zinciri bitirir |
| `agresiflikBaskisi` | Dövüşün ne kadarının saldırıyla geçtiği | bekleyip karşılar | hiç durmaz |
| `pasifUstaligi` | Kızgın Uç'un veya Akış'ın işleme sıklığı | pasifini unutur | pasifini işletir |
| `tehlikeRefleksi` | Arena tehlikesinden sıyrılma, düşük canda kaçış, darbesiz seri | tehlikeye yakalanır | soğukkanlı sıyrılır |

- **Deterministiktir:** aynı savaş hep aynı ölçümü verir. Üç saniyeden kısa bölüm ölçülmez; yaşanmamış ölçüt (dolmayan ulti, başlanmayan zincir) ortalamaya katılmaz.
- Ölçüm bölümün ilerlemesiyle aynı yazmada kayda girer. Yalnızca yol yazar; antrenman ve Ayna Düellosu yazmaz, Ayna'nın aklı ve gücü ondan etkilenmez.
- **Baskın alışkanlık** nötrden en uzak olandır (`habitsOf`); 750 birini, 1000 ikisini okur. Ağırlık en çok %50 artar: bir hamlenin seçilme payı böylece en çok 10 puan kadar kayar, uyarı ve hasar değişmez.
- Oyuncu aynı ölçümü profilindeki Bilek Karnesi'nde görür (`core/wrist.js`).

## Kayıt: `hikaye`

```
seciliKarakter    null | 'alaz' | 'sera'      null: henüz seçilmedi
oyuncuAdi         '' veya 2–20 karakter       '': varsayılan ad
oyuncuAdiKilitli  true: seçim ve ad artık değişmez
kitap             1 | 2
lobiDurumu        'sicak' | 'bos' | 'final_…'  kitapla, sonra finalle değişir
acilanAnilar      [açılan anılar]
finalSecimi       null | 'affet' | 'infaz' | 'muhurle' | 'reddet'
kopru             true: 501'e ihanet sahnesi izlenmeden geçildi, sahne borçtur
ihanetGecildi     true: 500 zaferi kazanıldı, İkinci Kitap açık
lobiDonusumuGoruldu  true: 501'de sığınağın sönüşü izlendi
ilkYuzlesmeGecildi  true: 750 zaferi kazanıldı
sahne             { sahne: görüldü mü }       ihanet500: 500/501 geçişi • lobi501: sığınağın ilk dönüşümü
sohbet            { duyulan, kalan }            söylenmiş sözler • boşta söze kalan oda
yalnizUlti        true: Kırık Yemin'in ilk ultisi basıldı, artık adı anılır
dna               { ornek, atilSikligi, donOrani, mesafeTercihi, ultiZamanlamasi, komboDisiplini, agresiflikBaskisi, pasifUstaligi, tehlikeRefleksi }   hepsi 0…1, ornek: ölçülen bölüm sayısı
```

- Şema 6 ve öncesi hikâyesiz gelir. İlerlemişse kahramansız kalamaz: kayıt saklanır, yol baştan başlar (`main.js`).
- Yolun yetişmediği kitap, sahne, anı ve final onarımda düşer. 500'ü geçmiş her kayıt İkinci Kitap'tadır; ihaneti görmemiş olanda `kopru` yanar.
- **Cinsiyet ayrı alan değildir:** seçilen kahramandan okunur (`HEROES[id].cinsiyet`), kayıtta ikisi ayrışamaz.
- **Admin önizlemesi.** `previewStory(kayıt, bölüm, kahraman)` o bölüme gelinmiş gibi bir kopya kurar: öncekiler görülmüş, o bölümün sahnesi bekler. `storyOf(kayıt)` Hikâye Durumu ekranının özetidir. Kopya hiçbir zaman saklanmaz.

## Metin ve müzik

- **Metin** `data/story/` altındadır; çekirdeğe metin yazılmaz, metin dosyası kod taşımaz. Hikâye paketinin beş JSON'u kaynaktır, oyun ondan üretilen `paket.js`'i okur: `node tests/v2.paket.mjs`. İngilizcesi `data/story/en/`'dedir: aynı şema, aynı yer tutucular; biri değişince öteki de değişir (`tests/v2.dil.test.mjs`).
  Paketi yalnızca `lines.js` okur. Eski havuzların biçimi `sema.js`'tedir.
- **Müzik** yalnızca iki andır (`MUSIC`); kuralları `assets/audio/README.md`'dedir.

## Dilimler

| Dilim | İş | Durum |
|---|---|---|
| 0 | Bu belge, kayıt alanları, dövüş kontratı, metin ve müzik klasörleri | Bitti |
| 1 | Tek stille savaş çekirdeği, kiting çözümü, yeni Ayna | Bitti |
| 2 | Karakter seçimi, ikinci stil, beş simge | Bitti |
| 3 | Sığınak, konuşmalar, bantlar, fısıltılar, Yemin, Kayıp Döngüler | Bitti |
| 4 | 500, 501, Yasak Ocak ve Takip İzleri | Bitti; müzik dosyası bekleniyor |
| 5 | Anılar, 750, 1000, dört final ve Son Mühür rafı | Bitti; giysinin üstte görünmesi kaldı |

## Açık düğümler

- Vitrin'de giysi yuvası yoktur; Son Mühür rafı `vitrin` kaydına kuşanılan giysi için bir alan ve çizim ister. Final giysisi, güç veren altı kostümün üstüne giyilen görünüştür; onların yerini almaz.
- Yeni metin `data/story/` biçimine uyar ve `tests/v2.hikaye.test.mjs`'ten geçer: sorulan her an için bir metin vardır.
