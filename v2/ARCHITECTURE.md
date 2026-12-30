# Kılıç Ustası: Arena v2 — mimari

v2'nin motoru sıfırdan ve **parça parça** yazılıyor. Bir parça bitince oynanır, onaylanmadan sonrakine geçilmez. Sayılar botlara göre değil,
gerçek oyuncunun oynayışına göre ayarlanır. Bu belge yalnızca **yazılmış olanı** anlatır; gelecek sistemin kuralı, o sistemle birlikte gelir.

| Parça | İçerik | Durum |
|---|---|---|
| 1 | Hareket, VUR, ATIL, Hamleci | Yazıldı, oynanmayı bekliyor |
| 2 | DÖN, Okçu, Kalkanlı | Yazıldı, oynanmayı bekliyor |
| 3 | Bölüm akışı ve ilk boss | Sırada |
| 4 | Altın ve Demirci | |
| 5 | Kalan sistemler, her seferinde bir tane: Tılsımlar, Rünler, Kostümler, Ustalık, Ulti, Ayna Düellosu, Tuzaklar, Günlük Görevler, Vitrin | |

## Kilitli kararlar

| Karar | Kural |
|---|---|
| Bölüm yapısı | 1000 bölüm = 100 perde × 10 oda. Oda yaklaşık 15–20 sn. Her 10. oda ara boss, her 50. oda büyük boss: 80 ara + 20 büyük |
| Yenilgi | Perdenin ilk odasına döndürür. Örnek: 547'de yenilen 541'den başlar |
| Ana final | 500. bölüm. 501–1000 arası "Usta Yolu"dur |
| Güç tavanı | Kalıcı güç 550'de tavana oturur. 551–1000 yalnızca beceri sınamasıdır |
| Zorluk | Rakip canı şişirilerek veya kaçılamaz tek darbeyle artmaz. Hep aynı yöne koşarak vurmak kazandırmaz |
| Ekran yönü | Dikey ve yatay desteklenir. Denge, görüş alanı ve uyarı mesafesi dikeye göre kurulur |
| Test kapsamı | Yalnızca admin. Veritabanına yeni rol veya tablo eklenmez |
| Kayıt | v2 sıfırdan başlar. v1 kaydı silinmez ve değiştirilmez. Eski oyuncu final geçişinde yalnızca kozmetik "Kurucu" rozetini alır |

## Katmanlar

```
js/core/*     kurallar. Tarayıcıya ait hiçbir ada dokunmaz (document, window, Date, Math.random …)
js/view/*     çizim. Çekirdeği yalnızca okur; hiçbir kuralı değiştirmez, kabuğu tanımaz
js/shell/*    tarayıcı: ses, kalite, girdi, kayıt, kapı, ekran. Çekirdeği ve çizimi tanımaz
js/fight.js   savaş oturumu: kare döngüsü. Çekirdeği, çizimi ve kabuğu birbirine bağlar
js/main.js    giriş: kapı, kayıt, menü, savaşın açılıp kapanması
```

Bu sınırları `tests/v2.isolation.test.mjs` denetler.

| Dosya | Görevi |
|---|---|
| `core/tuning.js` | Savaşın **bütün sayıları**. Başka yere ikinci kez sayı yazılmaz; çizim de uyarı boyunu buradan okur |
| `core/battle.js` | Dünya, oda ve dalga akışı, tek adım: `createBattle({ trial, level, seed })`, `step(w, input)`, `isOver(w)` |
| `core/hero.js` | Yürüme, VUR zinciri, ATIL, DÖN, hedef seçimi |
| `core/enemies.js` | Yaklaşma, saldırı sırası, uyarı, vuruş, oklar |
| `core/combat.js` | Darbenin sonucu: hasar, denge, kalkan, itilme, sersemleme, kusursuz kaçınma |
| `core/save.js` | Kayıt şeması, onarım, en iyi sonuç |
| `view/scene.js` | Bir kareyi çizer; diğer `view/` dosyaları onun parçalarıdır |

## Motorun sözleri

- **Sabit adım.** Motor her zaman 1/60 sn'lik adımla yürür. Ekran 60, 90 veya 120 Hz olsa da savaş aynı hızdadır; çizim iki adımın arasını doldurur.
- **Aynı tohum, aynı girdi, aynı savaş.** Rastgelelik yalnızca `w.random()`'dan gelir. Botlar ve birim testleri oyunun kendi kodunu koşturur; bot dosyaları repoya girmez.
- **Girdi kullanılınca tüketilir.** `input`: `move()`, `held(hamle)`, `consume(hamle, ms)`. Erken basış kabukta saklanır, sırası gelince işler; motor basış yutmaz.
- **Olaylar yalnızca ses ve efekt içindir.** `w.events`'i `tell()` doldurur, `fight.js` okuyup boşaltır. Hiçbir kural olaya bakmaz.
- **Kalite kuralı değiştirmez.** Grafik seviyesini yalnızca çizim okur; uyarılar, can çubukları ve görüş alanı her seviyede aynıdır.

## Dövüşün kuralları

**Saldırı düzeni.** Her rakip aynı yolu izler: izle → kilitlen → vur → açık kal. Uyarının çizildiği alan, vurulan alanın kendisidir. Kilitlenince (beyaz kenar) alan artık
seni izlemez; kaçış süren budur ve hiçbir baskıda 0,24 sn'nin altına inmez.

| Rakip | Saldırısı | Cevabı |
|---|---|---|
| Hamleci | Çizgi boyunca atılır. Duvara çarparsa sersemler | Yana çekil; atılınca açık kalır |
| Okçu | Ok atar. Önü kapalıysa bekler ve yer değiştirir | Yana kay, DÖN ile oku düşür veya araya rakip al |
| Kalkanlı | Önüne vurur. Önden gelen VUR'un onda biri geçer | Arkasına ATIL, DÖN ile kalkanını kır veya vurduktan sonra saldır |

- **Adil mesafe.** Rakip `FAIR` mesafesinden uzakta saldırıya başlamaz. Bu mesafe her ekranın kısa kenarına sığar: ekran dışından vurulmazsın.
- **Saldırı sırası.** Aynı anda yalnızca izin verilen kadarı saldırır, iki uyarı arasında boşluk olur. En çok bekleyen önce gelir.
- **Önünü kesme.** Bazı saldırılar koştuğun yerin önüne kurulur. Hep aynı yöne koşan vurulur, yön değiştiren kurtulur.
- **Dost ateşi.** Hamle, ok ve kalkanlının darbesi yoldaşına da değer. Yerini iyi seçen oyuncu rakipleri birbirine vurdurur.
- **Denge.** Her darbe dengeyi düşürür; bitince rakip sersemler ve daha çok hasar alır. Her sersemlemede denge büyür, sonsuz kilit olmaz.
- **Kusursuz kaçınma.** Darbeden hemen önceki ATIL rakipleri yavaşlatır ve ATIL'ı geri verir.

**Baskı.** Zorluğun tek girdisi 0–1 arası baskıdır (`axesAt`). Saldıran sayısını, bekleme ve boşluğu, izleme ve kilit süresini, darbeyi, hızı ve önünü kesme olasılığını
birlikte sıkıştırır. Rakip canı değişmez. Bölümler gelince baskı bölüm numarasından türeyecek; şimdilik Kolay, Orta ve Zor denemeleri verir.

## Kayıt: `kua2_save`

Cihazda `{ damga, veri }` zarfıyla durur; zarf kabuğun, veri çekirdeğindir.

```
v          şema sürümü (2)
basladi    kaydın açıldığı an
kurucu     true / false: v1 oyuncusunun kozmetik rozeti; hiçbir güce bağlanmaz, sıfırlamada korunur
deneme     { "<deneme>_<zorluk>": { oda, sure, kac } }   en iyi oda, en iyi süre (ms, 0 = bitmedi), kaç kez denendi
```

- **İleri kayıt açılmaz.** Kaydı daha yeni bir sürüm yazdıysa ne yorumlanır ne ezilir; ekranda yazar.
- **Bozuk alan yalnızca kendisi onarılır** ve günlüğe yazılır.
- Şema 1, içinde ilerleme olmayan boş iskeletti: açılınca yenilenir, yalnızca `kurucu` taşınır.
- Kayıt yalnızca savaş bitince yazılır; savaş içinde yazma yoktur.

## Kabuğun sözleri

- **Depolama.** `localStorage` anahtarları `kua2_`, önbellek adları `kua2-cache-` ile başlar. Veritabanı `kua2_db`'dir (kayıt yedeği ve günlük).
  v2'nin `localStorage` payı 96 KB, günlük 500 satırdır: v1 ile paylaşılan kota korunur.
- **Çıkış.** Safari, çıkılan sayfayı geri tuşu için dondurup saklar; yarım kalan veritabanı işlemi de donar ve veritabanını yeni sayfaya kilitler. Bu yüzden `pagehide`'da
  veritabanına yazılmaz: kayıt `localStorage`'a yazılır, süren işlem bırakılır, bağlantı kapatılır. Bellekten dönen sayfa baştan yüklenir.
- **Bekleme.** Açılış yolundaki hiçbir tarayıcı veya ağ isteği süresiz beklenmez (`shell/wait.js`). Veritabanı geç yanıt verirse açılış `localStorage` kopyasıyla sürer, daha yeni yedek sonra alınır.
- **Oturum.** Kapı v1'in oturumunu yalnızca okur ve iki GET isteğiyle rolü sorar. Oturum kütüphanesi yüklenmez, anahtar yenilenmez. Süresi dolmuşsa v1'e gönderir.
- **Kapı arayüzdür, güvenlik sınırı değildir.** Kod herkese açıktır. v2'nin sunucuda yazabildiği hiçbir şey yoktur.
- **Service worker.** Kapsamı yalnızca bu klasördür, önce ağa bakar, admin doğrulandıktan sonra kaydolur.
- **Baştan başlatma ve kaldırma.** "Testi Baştan Başlat" yalnızca kaydı başa döndürür, ayarlar kalır. "v2'yi Bu Cihazdan Kaldır" v2'nin cihazdaki her şeyini siler:
  yalnızca bu önekleri ve kapsamı tam olarak bu klasör olan service worker'ı.
