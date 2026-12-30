# Kırık Yemin: Kırk Yedinci Döngü — teknik anlatı şartnamesi

Ana hikâye belgesinin koda yön veren özetidir. Bu dosya kuralı söyler; adlar ve tetikler `js/core/story.js`'te, dövüş stilleri `js/core/fighter-kits.js`'te, metinler `data/story/`'dedir.
**Yazılan:** iskelet (Dilim 0) ve mekanik çekirdek: iki dövüş kiti, 500 → 501 kırılımı, Uyanış Katmanı, Savaş DNA'sı, 750 ve 1000'in düelloları. **Yazılmayan:** seçim ekranı, sığınak konuşmaları, sahneler ve
karakterlerin yeni görünüşü. Katsayılar kalibrasyon öncesidir; bot ölçümüyle ayarlanır.

## Kahramanlar

| | Alaz | Sera |
|---|---|---|
| Kimlik | `alaz`, erkek savaşçı (`cinsiyet: 'erkek'`) | `sera`, kadın savaşçı (`cinsiyet: 'kadin'`) |
| Stil | Kor Kesimi: ağır, geniş, kırıcı | Gümüş Akış: seri, uzun, akışkan |
| Simge | **Kor Kırığı**: dört köşeli kırık yıldız, yalnızca düz çizgi, kor altını ve koyu kızıl | **Gümüş Girdap**: çift sarmal halka, yalnızca kavis, ay gümüşü ve buz camgöbeği |

- **Seçilmeyen kahraman Sevgili'dir** (`HEROES[id].es`): sığınaktaki ortak, 500'deki ihanet, 750 ve 1000'deki rakip. Dövüşürken kendi stilini kullanır.
- **Ad.** Varsayılan adların tek yeri `HEROES`'tur. Oyuncu yalnızca kendi kahramanına, yalnızca seçerken ad yazabilir (2–20 karakter). `chooseHero` seçimi ve adı birlikte kilitler; adsız başlayan da
  sonradan yazamaz. Sevgili'nin adı hep varsayılandır. Ekranda ad `namesOf` ile okunur ve yalnızca `textContent` ile basılır.
- **Mühür.** İki simge aynı merkezde üst üste gelince tek çizgi eksilmeden **Tam Tutulma Mührü** olur: yıldız, girdabın boş ortasını tam doldurur. İkisi ayrı ayrı ve birleşik olarak aynı çizim verisinden
  çizilir; birleşik hâl için üçüncü bir çizim yapılmaz. 400'den sonra mühürde kızıl çatlak yanar, 500'de ikiye yarılır, 501'den sonra eksik yarının yeri karanlık kalır.

## Ortak denge çerçevesi

`SHARED` tavanları `tuning.js` → `HERO`'dan okur; iki stil de aşamaz. Birim testi eşitliği denetler.

| Aynı olan | Farklı olan |
|---|---|
| Can, yürüyüş hızı, ATIL'ın tamamı, iyileşme ve kalkan tavanı, kritik | Vuruş sayısı (2 / 3), yay (140° / 95°), erişim, itiş |
| Kesintisiz VUR'un saniyedeki hasarı ve denge kırışı | Bütçenin vuruşlara dağılımı (`pay`, `sars`) |
| DÖN'ün toplam hasarı, bekleyişi ve menzili | Alaz tek tur ve iter; Sera iki tur, itmez (`tur`) |
| Üç seçmeli ulti, hazırlığı ve yükseltmeleri | Pasif, ultinin üst kimliği (Yemin), kılıç, iz, ses |

- **Savaşa giriş.** Seçilen kahramanın kontratını `gear.js` → `kitOf` takıma çevirir. Kahraman seçilmemişse ortak kit kullanılır ve hiçbir sayı değişmez. Seçim ekranı gelene kadar iki kit
  Motor Odası'nın **test anahtarıyla** (Düğmeler ve Zorluk) denenir; anahtar kaydın kopyasını değiştirir, kayda yazmaz.
- **Ortak ölçü.** Ulti, rün, tılsım, kostüm, kırılım, uyanış ve pasif darbeleri `kit.base` ile büyür; kahramanın kendi ilk savuruşuyla değil. `base` iki kahramanda da aynıdır.
- **Bitirici.** "Üçüncü savuruş" diye bir kural yoktur: `isComboFinisher(kit, adım)` Alaz'da ikinci, Sera'da üçüncü savuruşu söyler. İsabet veya bitirici başına işleyen her şey `kit.pay` ile çarpılır,
  seri vuran da ağır vuran da saniyede aynı karşılığı alır.

| | Alaz — Kor Kesimi | Sera — Gümüş Akış |
|---|---|---|
| Zincir | Geniş yatay süpürme → ağır dikey yarık | Hızlı kesik → ters kesik → ileri delici saplama |
| Yay ve erişim | ~140°, standart | ~95°, ucu %15–20 daha uzun |
| DÖN | Tek ağır 360° darbe, hafif iter | Çift hızlı 360° kesik, itmez |
| Pasif | **Kızgın Uç:** menzilin dış %30'uyla veya hazırlanan rakibe vurunca kılıç ısınır; sıradaki vuruş kalkanı kırar ve ek darbe vurur. İç beklemesi vardır | **Akış:** darbe yemeden bitirici veya kusursuz ATIL bir yük verir (en çok 3). Dolunca sıradaki bitirici veya DÖN 3 saniyelik Gümüş Kanama bırakır ve yükü harcar; darbe yükü siler |

- **Pasif bütçenin dışındadır** (`core/instinct.js`, sayıları `pasif.olcu`): ikisinin katkısı birbirine yakındır, birim testi motorda ölçer.

## Yemin: ultinin üst kimliği (kilitli)

Oyuncu üç ultiden (Kılıç Fırtınası, Yargı, Sığınak) birini seçer; Yemin onun **üstüne** ad, renk ve görüntü giydirir. Ultinin işi, dolumu, altın ve Kırık basamakları iki kitapta da bire bir aynıdır.

| | Birinci Kitap: İkili Yemin | İkinci Kitap: Kırık Yemin |
|---|---|---|
| Mühür | Tam Tutulma Mührü yanar | Kırık çizilir, eksik yarının yeri karanlıktır |
| Gölge | Hamleyi Sevgili tamamlar: Alaz'a Sera'nın gümüş kesikleri, Sera'ya Alaz'ın kor darbesi | Yoktur, yanında kimse belirmez |
| Ad (Alaz / Sera) | Tutulma Yarığı / Gümüş Kafes | Yalnız Kor / Çatlak Hilal |
| Renk | İki simgenin rengi birlikte | Karanlık kor / soğuk mavi-gümüş |

- **`oathOf(kahraman, kitap, ulti)`** ekranın okuyacağı her şeyi verir. Yemin'in adı üstte, seçilen ultinin adı altta görünür.
- **Gölge görüntüdür:** vurmaz, süreyi uzatmaz, uyarıları örtmez. Kaybolması gücü düşürmez, yalnızlığı gösterir.
- **501'de ilk ulti** açıklanmaz: bildirim ve ipucu metni çıkmaz, yanında kimsenin olmadığını oyuncu kendisi görür.
- **Kitaba bağlıdır**, oynanan bölüme değil: ihanetten sonra eski bir bölüm yeniden oynanınca da Kırık Yemin'dir.

## Yol: iki kitap, on çağ

| Kitap | Çağlar | Ulti | Sığınak |
|---|---|---|---|
| 1 — Yemin ve Küller, 1–500 | Pas ve Kül Çukuru, Sırça Galerisi, Kızıl Ocaklar, Sessiz Zirve, Büyük Kapı Eşiği | İkili Yemin | `sicak` |
| 2 — Kırık Yemin, 501–1000 | Kırık Eşik, Unutulmuş Döngüler, Kanlı Ay Çemberi, Dilsiz Boşluk, Bininci Kılıç | Kırık Yemin | `bos` |

- **Büyük bosslar** her çağın 50. ve 100. odasındadır (`bossAt`). Aradaki perde bossları şimdiki gibi kalır.
- **Kitabı 500 zaferi açar.** Oda temizlenince `kitap` 2, `lobiDurumu` `bos` ve `ihanetGecildi` aynı kayıt yazmasında döner (`save.js` → `clearRoom` → `story.js` → `advanceStory`). Hiçbir altın, Kırık veya yükseltme
  silinmez. Sonuç kartı şimdilik tek satırla haber verir: teknik yer tutucudur.
- **Köprü.** İhanet sahnesi henüz yazılmadı; 500'ü geçen kayıtta `kopru` yanar, sahne borçtur. Sahne geldiğinde `dueScene` onu 640'a varmış oyuncuya da sorar, `seeScene` borcu kapatır.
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

Canvas 2D ve CSS; her sahne kısa, **atlanabilir**, yeniden izlenebilir ve bir kez kendiliğinden oynar. Tetikler `SCENES` tablosundadır:

| Sahne | Sorulduğu an (`an`) | Bölüm |
|---|---|---|
| `acilis` | `secim`: ilk savaştan önce | – |
| `cag2`–`cag5`, `cag7`–`cag10` | `temiz`: oda temizlenince | 100, 200, 300, 400, 600, 700, 800, 900 |
| `ihanet500` (kendi müziği) | `temiz` | 500 |
| `lobi501` | `lobi`: ana menü açılınca | 500 geçilip ihanet görülünce |
| `yuzlesme750` | `oda`: odaya girerken | 750 |
| `final1000` (müziği odaya girince başlar) | `temiz` | 1000 |

- **Kullanım.** `dueScene(kayıt, an, bölüm)` sıradaki sahneyi söyler; bitince veya atlanınca `seeScene` yazar ve kayıt saklanır.
- **Önce kayıt, sonra sahne.** Oda altını ve ilerleme sahne başlamadan yazılır. Yarıda kalan sahne kaybolmasın diye menü açılırken önce `dueScene(kayıt, 'temiz')`, sonra `'lobi'` sorulur.
- **500'de sessizlik.** Zafer sesi, altın ve sonuç kartı çıkmaz. Bugün bunları `temiz` olayı başlatır (`view/reactions.js`, `lobby.js`); sahne, olay ekrana ulaşmadan araya girer. Altın yine kazanılır.
- **`ihanet500` akışı.** Savaş ekranından çıkılmaz: son darbe → HUD kararır, zaman ağırlaşır, müzik girer → kapı aralanır, Çember Anahtarı düşer → Sevgili güneyden girer → sağ kolundaki sargı düşer, kırık yoktur → hançer
  (`hit-stop`) → Yemin Kılıcı'nı ve Anahtar'ı alır, mühür ikiye yarılır → öldürücü darbe, dipsize düşüş → 501, yanında Obsidyen Kılıç Kırığı, hafıza silinmemiş.
- **`lobi501` akışı.** Eski sıcak ocak bir saniye görünür → ateş söner → Sevgili'nin yerinde kanlı sargı kalır → palet soğur → görev notları kül olur.
- **Hareketi azaltan cihazda** sahne titreşimsiz ve kısa oynar, sözleri eksilmez.

**Anılar** (`MEMORIES`) çağın büyük bossundan sonra açılır: 550 kendi el yazın, 650 Döngü 1, 700 Döngü 14, 850 Döngü 32, 900 Döngü 41. Belge Döngüler için yalnızca çağı söyler; bölümler öneridir.
Aynı bölümde hem anı hem çağ geçişi varsa önce anı oynar.

**Sığınağın evreleri** (`phaseOf`): 1–150 flört, 151–350 dil sürçmeleri, 351–500 gizli veda, ihanetten sonra boş sığınak ve yankılar.

## Final

İki yüzleşmenin bossu da **oyuncunun seçmediği kahramandır** ve onun kitiyle dövüşür (`core/lover.js`): Alaz'ın karşısında Sera'nın üçlü zinciri ve çift DÖN'ü, Sera'nın karşısında Alaz'ın ikili ağır zinciri. Her
vuruşu öteki bosslar gibi önce uyarır; yardımcı çağırmaz.

| | 750 — İlk Yüzleşme | 1000 — Taçlı Sevgilin |
|---|---|---|
| Faz | Tek | İki |
| Stil | Karşıt kit | Karşıt kitin tam ustalığı: daha geniş yay ve çember, bir de Yemin hamlesi |
| Savaş DNA'sı | En baskın 1 alışkanlık, hamle ağırlığı en çok %15 | En baskın 2 alışkanlık, en çok %12 |
| Eşik | Can %30: savaş anında kesilir, **kaçar, ölmez** | Can %50: can yenilenmez, 1,2 sn dokunulmazlık ve hafif itme |
| Sonrası | Tam zafer ve ödül, 751 açılır, `ilkYuzlesmeGecildi` yazılır | Artan tempo ve yerde uyarı çizgisiyle beliren **Bozuk Tutulma mühürleri** |

- **Eşik delinmez.** Rakibin canı yalnızca `combat.js` → `wound`'dan azalır; ulti, kanama, iz, pasif ve İnfaz dahil hiçbir yol eşiğin altına inemez.
- **Uyarlanma yalnızca sıklıktır:** hangi hamlenin geleceğini biraz değiştirir; uyarı süresini, darbeyi ve hızı değiştirmez.
- Elindeki, 500'de çaldığı Yemin Kılıcı'dır. Kaçış, faz geçişi ve final seçimi şimdilik kısa teknik yer tutuculardır; sahneleri sonra gelir.

1000 temizlenince seçim sorulur (sonuç kartı ve ana menü → **Son Mühür**); seçmeden çıkana menü yeniden sorar. `chooseEnding` bir kez yazar, geri alınmaz. Yalnızca ilerlemeyi sıfırlayan başka final görür.

| Kimlik | Final | Unvan | Giysi |
|---|---|---|---|
| `affet` | Kırk Sekizinci Şafak | Merhametli Çelik | Şafak Yemini |
| `infaz` | Kısas | Yalnız Hükümdar | Kısas Tacı |
| `muhurle` | Tersine Döngü | Soğuk Adalet | Çember Gardiyanı |
| `reddet` | Mühür Kıran | Mühür Kıran | Özgür Kılıç |

**Son Mühür rafı (kilitli).** Ödüller Vitrin'de, standart parçalardan ayrı ve en altta duran tek bir prestij rafındadır: **"Kırk Yedinci Döngü — Son Mühür"** (`LAST_SEAL`). `endingShelf(kayıt)` dört satırı verir:

- Seçilen yolun giysisi ve unvanı açılır, **"Mühürlendi"** damgasıyla parlar (`muhurlendi`).
- Öteki üçü siluet olarak, **"Seçilmeyen Yol"** adıyla kalıcı kilitlidir (`secilmeyen`). Altınla, Kırık'la veya görevle açılmaz.
- Seçimden önce raf görünmez: finalleri önceden ele vermez.
- Ödüller yalnızca görünüştür, güç vermez.

## On iki ipucu

Her sistem 500'e kadar sıcak görünür, sonra anlamı döner. Eşikleri ve izledikleri kayıt alanı `data/story/ipuclari.js`'tedir. Belgenin sayı vermediği eşikler (Demirci 10. seviye, Ayna 4. kademe,
rün için 10 ve Ustalık için 6 puan) öneridir. Rünlerin kendi ustalığı yoktur; rün yazıları harcanan Ustalık puanıyla çözülür.

## Savaş DNA'sı

`core/dna.js` her bölümün sonunda dört alışkanlığı ölçer ve kayan ortalamaya katar (yeni bölümün payı beşte bir; ilk bölümler düz ortalamadır). Hepsi 0–1'dir, 0,5 nötrdür:

| Ölçüt | Neyi ölçer | 0 | 1 |
|---|---|---|---|
| `atilSikligi` | Saniyedeki ATIL | az kaçar | sık kaçar |
| `donOrani` | Dolabilen DÖN'lerin kaçının kullanıldığı | DÖN'ü saklar | doldukça döner |
| `mesafeTercihi` | En yakın rakibe ortalama uzaklık | dibine girer | uzak durur |
| `ultiZamanlamasi` | Dolu ultinin bekleyişi | dolunca basar | bekletir |

- **Deterministiktir:** aynı savaş hep aynı ölçümü verir. Üç saniyeden kısa bölüm ölçülmez; ulti hiç dolmadıysa o ölçüt ortalamaya katılmaz.
- Ölçüm bölümün ilerlemesiyle aynı yazmada kayda girer. Yalnızca yol yazar; antrenman ve Ayna Düellosu yazmaz, Ayna'nın aklı ve gücü ondan etkilenmez.
- **Baskın alışkanlık** nötrden en uzak olandır (`habitsOf`); 750 ve 1000 onu okur.

## Kayıt: `hikaye`

```
seciliKarakter    null | 'alaz' | 'sera'      null: henüz seçilmedi
oyuncuAdi         '' veya 2–20 karakter       '': varsayılan ad
oyuncuAdiKilitli  true: seçim ve ad artık değişmez
kitap             1 | 2
lobiDurumu        'sicak' | 'bos'             her zaman kitapla birlikte değişir
acilanAnilar      [açılan anılar]
finalSecimi       null | 'affet' | 'infaz' | 'muhurle' | 'reddet'
kopru             true: 501'e ihanet sahnesi izlenmeden geçildi, sahne borçtur
ihanetGecildi     true: 500 zaferi kazanıldı, İkinci Kitap açık
ilkYuzlesmeGecildi  true: 750 zaferi kazanıldı
sahne             { sahne: görüldü mü }       ihanet500: 500/501 geçişi • lobi501: sığınağın ilk dönüşümü
dna               { ornek, atilSikligi, donOrani, mesafeTercihi, ultiZamanlamasi }   hepsi 0…1, ornek: ölçülen bölüm sayısı
```

- Şema 6 ve öncesi hikâyesiz gelir: ilerleme aynen kalır, kahraman ilk savaştan önce sorulur.
- Yolun yetişmediği kitap, sahne, anı ve final onarımda düşer. 500'ü geçmiş her kayıt İkinci Kitap'tadır; ihaneti görmemiş olanda `kopru` yanar.
- **Cinsiyet ayrı alan değildir:** seçilen kahramandan okunur (`HEROES[id].cinsiyet`), kayıtta ikisi ayrışamaz.
- **Admin önizlemesi.** `previewStory(kayıt, bölüm, kahraman)` o bölüme gelinmiş gibi bir kopya kurar: öncekiler görülmüş, o bölümün sahnesi bekler. `storyOf(kayıt)` Hikâye Durumu ekranının özetidir. Kopya hiçbir zaman saklanmaz.

## Metin ve müzik

- **Metin** `data/story/` altında, biçimi `sema.js`'te. Çekirdeğe metin yazılmaz, metin dosyası kod taşımaz. Sistem ile ipucu aynı kimliği kullanır.
- **Müzik** yalnızca iki andır (`MUSIC`); kuralları `assets/audio/README.md`'dedir.

## Dilimler

| Dilim | İş |
|---|---|
| 0 | Bu belge, kayıt alanları, dövüş kontratı, metin ve müzik klasörleri |
| 1 | Tek stille savaş çekirdeği, kiting çözümü, yeni Ayna |
| 2 | Karakter seçimi, ikinci stil, iki simge |
| 3 | Sığınak konuşmaları ve on iki ipucu |
| 4 | 500, 501 ve Yasak Ocak |
| 5 | Anılar, 750, 1000, dört final ve ödülleri |

## Sonraki dilimlerin çözeceği düğümler

Bugünkü kod ile belgenin buluştuğu yerler. Her biri kendi diliminde kapanır ve buradan silinir.

**Dilim 2 — ikinci stil** (mekaniği çözüldü; seçim ekranı, iki simge ve görünüşler kaldı)
- Kızgın Uç ile Uzun Namlu (ucuyla vurma), Akış ile Ritim Tut ve Testere Ağız benzer iş yapar; bot kalibrasyonunda birlikte ölçülür.
- Yarıda kalan her "savuruş" metni iki kahramana da uymalıdır; Motor Odası'nın hesap makineleri ortak kiti anlatır.

**Yol 1000'e açıldı** (çözüldü, ayrıntısı ARCHITECTURE.md → Yol ve boss)
- Eğriler `PILOT`'a sabittir: ilk 100 bölümün sayıları değişmedi. Ayna'nın ilk altı kademesi eski perdelerinde kaldı; geçilmiş kademe ve açtığı görünüş korunur.
- Ustalık 550'de biter; Demirci ve öteki üç sütun Uyanış Katmanı'yla 1000'e kadar sürer. **500 sonrası rakip eğrisi bu yeni güce göre henüz ayarlanmadı:** bot kalibrasyonunun işidir.

**Dilim 4 — ihanet**
- Yasak Ocak kuruldu: kırılımlar `kirilim` alanında durur, Çatlak Özü `enBolum`'dan hesaplanır, `demirci` alanı aynen sürer (ARCHITECTURE.md → Yasak Ocak).
- Günlük görevlerin sözü Takip İzleri'ne döner; ödülü ve sayaçları kalır, yoksa altın akışı kesilir.

**Dilim 5 — final**
- Vitrin'de giysi yuvası yoktur; Son Mühür rafı `vitrin` kaydına kuşanılan giysi için bir alan ve çizim ister. Final giysisi, güç veren altı kostümün üstüne giyilen görünüştür; onların yerini almaz.
