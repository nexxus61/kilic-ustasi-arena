# Kırık Yemin: Kırk Yedinci Döngü — teknik anlatı şartnamesi

Ana hikâye belgesinin koda yön veren özetidir. Bu dosya kuralı söyler; adlar ve tetikler `js/core/story.js`'te, dövüş stilleri `js/core/fighter-kits.js`'te, metinler `data/story/`'dedir.
**Yazılan:** yalnızca iskelet (Dilim 0). Oyunda görünen hiçbir şey değişmedi: seçim ekranı, sığınak konuşmaları, sahneler ve ikinci stil kendi dilimlerinde gelir.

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

- **Pasif bütçenin dışındadır.** Kızgın Uç ve Akış'ın gücü belgede sayı olarak yoktur; ikinci stil yazılırken birlikte ölçülür.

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
- **Kitabı bölüm sayısı değil sahne açar.** 500 temizlenir, ihanet sahnesi biter, `kitap` 2 ve `lobiDurumu` `bos` olur. 500'ü yenip oyunu kapatan sahneyi dönünce görür; görmeden 501'e giremez.
- **Köprü.** İhanet sahnesi henüz yazılmadı. O gelene kadar 501'e `crossGate` geçirir: menü bir kez "Büyük Kapı açıldı" diye sorar, ihanetten söz etmez. Kitap 2 olur, `kopru` yanar. Sahne geldiğinde
  `dueScene` onu 640'a varmış oyuncuya da sorar; `seeScene` borcu kapatır. Sahnenin dalında kapı sorusu kalkar, `kopru` alanı eski kayıtlar için durur.
- **Geçilmiş bölümü yeniden oynamak** hikâyeyi geri almaz: sahne bir kez oynar, kitap değişmez.
- **Yenilgi** iki kitapta da perdenin ilk odasına döndürür; değişen, seni kimin çektiğidir (`BOOKS` → `ceken`). Birinci Kitap'ta Sevgili'nin elidir. İkinci Kitap'ta bir insan değil, göğsündeki **Kırık Yemin Mührü**'dür:
  Çember yarım kalmış yeminin sahibini, hesap kapanmadan ölüme bırakmaz. Oyuncu boş sığınağın soğuk taşında, kül öksürerek tek başına uyanır; sıcak karşılama ve teselli sözü yoktur.
- **Çalınan kılıç güç götürmez (kilitli).** İhanet hiçbir altını, Demirci seviyesini, damgayı veya yükseltmeyi silmez, düşürmez. Obsidyen kırığına 500 odalık bilek ustalığı işler; eski kılıçtaki gizli aktarım damgası da kalktığı için
  çalınan pay ilk kez bütünüyle sana akar. Değişen yalnızca kimliktir: Demirci'nin adı ve yüzü **Yasak Ocak** olur (`BOOKS` → `ocak`). Sahnede birikimin Sevgili'ye akması görüntüdür, sayıya dokunmaz.

**550'den sonra ilerleme.** Kalıcı güç 550'de biter: ocağın son közü. Sonrası yataydır: Yasak Ocak'ın mekanik kırılımları (`core/embers.js`) yeni yapı verir, düz çarpan vermez. Çatlak Rünler ve uyanmış tılsımlar hikâye dalına kalır.
Usta oyuncu az kaynakla çıkar, sabırlı ortalama oyuncu da doğru yapıyla 1000'i bitirebilir. Hiçbir bölüm yalnızca kaynakla veya yalnızca bilekle geçilen bir duvar olmaz.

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

1000'in düellosu iki fazdır: önce senin Birinci Kitap'taki DNA'nla, sonra Sevgili'nin kendi stili ve Taht'ın gücüyle. Elindeki, 500'de çaldığı Yemin Kılıcı'dır. 750 aynı rakibin yarım kalan düellosudur; kaçar, ölmez.

1000 temizlenince seçim sorulur; `chooseEnding` bir kez yazar, geri alınmaz. Yalnızca ilerlemeyi sıfırlayan başka final görür.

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

**Savaş DNA'sı.** Belgede 1000'in ilk fazı, Sırça'nın 1–500 arasında kaydettiği alışkanlıklarla dövüşür. Şimdiki Ayna yalnızca o anki savaşa bakar, hiçbir şey saklamaz. Kayıttaki `dna` bunun yeridir
(kaçış yönü, ritim, tereddüt). Kaydı Ayna Düellosu yazar, yalnızca Birinci Kitap'ta; ihanetten sonra donar. Ayna'nın bugünkü aklını ve gücünü değiştirmez.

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
sahne             { sahne: görüldü mü }       ihanet500: 500/501 geçişi • lobi501: sığınağın ilk dönüşümü
dna               { ornek, kacis: −1…1, ritim: 0…1, tereddut: 0…1 }
```

- Şema 6 ve öncesi hikâyesiz gelir: ilerleme aynen kalır, kahraman ilk savaştan önce sorulur.
- Yolun yetişmediği kitap, sahne, anı ve final onarımda düşer. 501 ve sonrası her zaman İkinci Kitap'tır; ihaneti görmemiş kayıtta `kopru` yanar.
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

**Dilim 2 — ikinci stil**
- Üç savuruş koda yazılıdır: `mastery.js` (`swing[2]`; iki savuruşta Geniş Yay, Saplama ve Bel Kır hata verir), `costumes.js` (Kızıl Pelerin), `hero.js` ve `view/reactions.js` (ağır vuruş), `view/figures.js`, `practice.js`,
  Motor Odası. Hepsi "zincirin son savuruşu" olmalıdır. Rün yuvaları kontrattadır (`yuva`): Alaz'da üçüncü yuvayı yalnızca DÖN taşır.
- Ulti, rün, kostüm ve bazı Ustalık kuralları gücünü `swing[0].dmg`'den alır. Ağır vuran Alaz'da bunlar kendiliğinden 1,65 kat, Sera'da 0,84 kat olurdu: ölçü `SHARED.birim` olmalıdır.
- İsabet başına dolan her şey (ulti, Tel Kabza, Yel Kaftanı, Sur Zırhı, Simya) `kit.isabet` ile çarpılır; DÖN'ün payı da `tur`'a bölünür. Yoksa Sera, Alaz'dan iki kat hızlı doldurur.
- Kızgın Uç ile Uzun Namlu (ucuyla vurma), Akış ile Ritim Tut ve Testere Ağız benzer iş yapar; birlikte ölçülür.

**Yol 1000'e açıldı** (çözüldü, ayrıntısı ARCHITECTURE.md → Yol ve boss)
- Eğriler `PILOT`'a sabittir: ilk 100 bölümün sayıları değişmedi. Ayna'nın ilk altı kademesi eski perdelerinde kaldı; geçilmiş kademe ve açtığı görünüş korunur.
- Demirci 541. bölümde, Ustalık 550'de sona varır; sonrası Yasak Ocak'tır.

**Dilim 4 — ihanet**
- Yasak Ocak kuruldu: kırılımlar `kirilim` alanında durur, Çatlak Özü `enBolum`'dan hesaplanır, `demirci` alanı aynen sürer (ARCHITECTURE.md → Yasak Ocak).
- Günlük görevlerin sözü Takip İzleri'ne döner; ödülü ve sayaçları kalır, yoksa altın akışı kesilir.

**Dilim 5 — final**
- Vitrin'de giysi yuvası yoktur; Son Mühür rafı `vitrin` kaydına kuşanılan giysi için bir alan ve çizim ister. Final giysisi, güç veren altı kostümün üstüne giyilen görünüştür; onların yerini almaz.
