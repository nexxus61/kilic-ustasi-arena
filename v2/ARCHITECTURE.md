# Kılıç Ustası: Arena v2 — ortak mimari kontratı

Bu belge 12 sistemin birbirini bozmadan aynı savaşa nasıl takılacağını tanımlar. Kontratın tek kaynağı
[`js/core/contract.js`](js/core/contract.js)'tir; aşağıdaki tablolar oradan üretilir (`node tests/v2.tables.mjs`) ve birim testi
belge ile kodun aynı olduğunu denetler. **Kontrat bir izin listesidir: yazmayan her şey yasaktır.**

Durum: `v2.0.0-alpha`, Faz A. Kabuk ve kontrat çalışır; 12 sistem boş iskelet olarak takılıdır. Dövüş, arena ve düşman yoktur (Faz B).

---

## 0. Kilitli kararlar

| Karar | Kural |
|---|---|
| Bölüm yapısı | 1000 bölüm = 100 perde × 10 oda. Oda yaklaşık 15–20 sn. Her 10. oda ara boss, her 50. oda büyük boss: 80 ara + 20 büyük |
| Yenilgi | Perdenin ilk odasına döndürür. Örnek: 547'de yenilen 541'den başlar |
| Ana final | 500. bölüm. 501–1000 arası "Usta Yolu"dur |
| Güç tavanı | Kalıcı güç 550'de tavana oturur. 551–1000 yalnızca beceri sınamasıdır |
| Ekran yönü | Dikey ve yatay desteklenir. Denge, görüş alanı ve uyarı mesafesi dikeye göre kurulur; yatayda fazladan görünen alan avantaj sayılmaz |
| Test kapsamı | Yalnızca admin. Veritabanına yeni rol veya tablo eklenmez |
| Kayıt | v2 sıfırdan başlar. v1 kaydı silinmez ve değiştirilmez. Eski oyuncu final geçişinde yalnızca kozmetik "Kurucu" rozetini alır |

Bunların dışındaki sayılar (paylar, iyileşme oranları, dünya sınırları) **başlangıç değeridir**. Faz B ve E'de ölçülerek değişebilir; değişse de
yapı aynı kalır.

### Zorluk ve güç eğrisi

```
x = bölüm / 1000
Zorluk             Z = 1 + 1,2*x + 1,8*x*x
Kalıcı güç tavanı  G = 1 + 0,6 * min(1, bölüm / 550)
İstenen beceri       = Z / G
```

<!-- tablo:egri -->
| Bölüm | Zorluk Z | Kalıcı güç tavanı G | Tam yatırımın gerçek gücü | İstenen beceri Z / G |
|---|---|---|---|---|
| 1 | 1,00 | 1,00 | 1,00 | 1,00 |
| 50 | 1,06 | 1,05 | 1,05 | 1,01 |
| 100 | 1,14 | 1,11 | 1,09 | 1,03 |
| 200 | 1,31 | 1,22 | 1,20 | 1,08 |
| 400 | 1,77 | 1,44 | 1,41 | 1,23 |
| 500 | 2,05 | 1,55 | 1,53 | 1,33 |
| 550 | 2,20 | 1,60 | 1,59 | 1,38 |
| 700 | 2,72 | 1,60 | 1,59 | 1,70 |
| 850 | 3,32 | 1,60 | 1,59 | 2,08 |
| 1000 | 4,00 | 1,60 | 1,59 | 2,50 |
<!-- /tablo -->

Bölüm listesi tutulmaz: perde, oda, boss türü ve zorluk bölüm numarasından türer ([`progression.js`](js/core/progression.js)).

---

## 1. Tek sorumluluk ve stat sınırları

<!-- tablo:sistemler -->
| # | Sistem | Tek görevi | Katman | Dokunabildiği statlar (en çok katkı) | Dünya değerleri | İyileşme payı | Altın | Özel yasağı |
|---|---|---|---|---|---|---|---|---|
| 1 | **Bölümler** `bolumler` | Perde ve oda akışı, zorluk eğrisi, perde kartları, oda ödülü | Geçici | `hasar` 0,2, `saldiri_hizi` 0,05, `kritik_sans` 0,08, `menzil` 0,15, `yan_hasar` 0,1, `max_can` 0,15, `hasar_azaltma` 0,03, `kalkan` 0,08, `hareket_hizi` 20, `atilma_beklemesi` 0,15, `yetenek_beklemesi` 0,15, `altin` 0,25 | `zorluk` | %12 | kazanır | Kalıcı güç vermez. Kart perde sonunda silinir. |
| 2 | **Rakipler** `rakipler` | Rakip rolleri, nitelikler, saldırı sırası ve kuşatma | – | **hiçbiri** | `rakip_sayisi`, `saldiran_sayisi`, `mermi_hizi`, `uyari_suresi` | **yok** | – | Bölüme göre ikinci bir can veya hasar çarpanı yazamaz; tek kaynak zorluk eğrisidir. |
| 3 | **Tuzaklar** `tuzaklar` | Yer tehlikeleri ve zamanlaması | – | **hiçbiri** | `yer_tehlikesi`, `uyari_suresi` | **yok** | – | Uyarısız hasar veremez, oyuncuyu tam kilitleyemez, VUR düğmelerinin altına kurulamaz. |
| 4 | **Ayna Düellosu** `ayna` | Ayna rakibinin aklı, kademeler ve düello ödülü | – | **hiçbiri** | `ayna_algisi`, `uyari_suresi` | **yok** | kazanır | Oyuncunun statını artıramaz veya azaltamaz. Tuşu doğrudan okuyamaz, yalnızca gecikmeli algılar. |
| 5 | **Demirci** `demirci` | Ham sayılar: hasar, can, kritik, altın | Kalıcı | `hasar` 0,3, `kritik_sans` 0,06, `max_can` 0,12, `hareket_hizi` 30, `yetenek_beklemesi` 0,05, `altin` 0,25 | – | %6 | harcar | Yeni davranış, alan etkisi veya element ekleyemez. |
| 6 | **Tılsımlar** `tilsimlar` | Savunma ve fayda | Kalıcı | `max_can` 0,08, `hasar_azaltma` 0,06, `kalkan` 0,05, `hareket_hizi` 20, `altin` 0,15 | – | %6 | harcar | Hasar, kritik, saldırı hızı ve menzil veremez. |
| 7 | **Rünler** `runler` | Kılıcın vuruşuna element: yanma, yavaşlatma, zincir | Kalıcı | `yan_hasar` 0,08, `kritik_sans` 0,06 | – | %6 | harcar | Kılıç hasarını artıramaz. Verdiği yan hasar kritik, kombo veya başka bir rün tetiklemez. |
| 8 | **Kostümler** `kostumler` | Görünüm ve tek bir imza yetenek | Kalıcı | `yan_hasar` 0,08, `kalkan` 0,03, `atilma_beklemesi` 0,05 | – | %6 | harcar | Kılıç hasarını, canı ve altını artıramaz. Aynı anda tek kostüm işler. |
| 9 | **Ustalık** `ustalik` | VUR, ATIL ve DÖN hamlelerinin davranışı | Kalıcı | `saldiri_hizi` 0,1, `menzil` 0,1, `atilma_beklemesi` 0,1, `yetenek_beklemesi` 0,1 | – | %6 | – | Kılıç hasarı, can veya altın veremez. Altınla alınmaz; bölüm ilerledikçe hak açılır. |
| 10 | **Ulti** `ulti` | Tek bir büyük yetenek ve dolumu | Geçici | `saldiri_hizi` 0,05, `hasar_azaltma` 0,03 | – | **yok** | harcar | Kalıcı güç vermez, iyileştirmez. Etkisi süresi bitince tamamen kalkar. |
| 11 | **Günlük Görevler** `gunluk` | Günlük hedefler ve altın ödülü | – | **hiçbiri** | – | **yok** | kazanır | Stat, iyileşme veya savaş etkisi veremez. Savaşı yalnızca olaylardan izler. |
| 12 | **Vitrin** `vitrin` | Kozmetikler, rozetler ve paketler | – | **hiçbiri** | – | **yok** | kazanır ve harcar | Stat, iyileşme veya savaş etkisi satamaz. Savaş sırasında hiçbir olay dinlemez. |
<!-- /tablo -->

### Statlar ve tavanlar

K: kalıcı sistemlerin toplam katkısı. G: geçici katkıların toplamı.

<!-- tablo:statlar -->
| Stat | Anlamı | Taban | Birleşme | Kalıcı tavan | Geçici tavan | Sert tavan | Kalıcı pay sahipleri | Geçici pay sahipleri |
|---|---|---|---|---|---|---|---|---|
| `hasar` | Kılıç hasarı | 1 | taban × (1+K) × (1+G) | 0,3 | 0,2 | **1,56** | Demirci 0,3 | Bölümler 0,2 |
| `saldiri_hizi` | Saldırı hızı | 1 | taban × (1+K) × (1+G) | 0,1 | 0,1 | **1,21** | Ustalık 0,1 | Bölümler 0,05, Ulti 0,05 |
| `kritik_sans` | Kritik şansı | 0,08 | taban + K + G | 0,12 | 0,08 | **0,28** | Demirci 0,06, Rünler 0,06 | Bölümler 0,08 |
| `kritik_hasar` | Kritik çarpanı (kilitli) | 2 | taban × (1+K) × (1+G) | 0 | 0 | **2** | – | – |
| `menzil` | Kılıç menzili | 1 | taban × (1+K) × (1+G) | 0,1 | 0,15 | **1,265** | Ustalık 0,1 | Bölümler 0,15 |
| `yan_hasar` | Yan hasar (kılıç hasarına oranı) | 0 | taban + K + G | 0,16 | 0,1 | **0,26** | Rünler 0,08, Kostümler 0,08 | Bölümler 0,1 |
| `max_can` | Maksimum can | 1 | taban × (1+K) × (1+G) | 0,2 | 0,15 | **1,38** | Demirci 0,12, Tılsımlar 0,08 | Bölümler 0,15 |
| `hasar_azaltma` | Hasar azaltma | 0 | taban + K + G | 0,06 | 0,06 | **0,12** | Tılsımlar 0,06 | Bölümler 0,03, Ulti 0,03 |
| `kalkan` | Oda başına kalkan (maks. cana oranı) | 0 | taban + K + G | 0,08 | 0,08 | **0,16** | Tılsımlar 0,05, Kostümler 0,03 | Bölümler 0,08 |
| `hareket_hizi` | Hareket hızı (birim/sn) | 250 | taban + K + G | 50 | 20 | **320** | Demirci 30, Tılsımlar 20 | Bölümler 20 |
| `atilma_beklemesi` | ATIL beklemesi azalması | 0 | taban + K + G | 0,15 | 0,15 | **0,3** | Kostümler 0,05, Ustalık 0,1 | Bölümler 0,15 |
| `yetenek_beklemesi` | DÖN ve ULTİ beklemesi azalması | 0 | taban + K + G | 0,15 | 0,15 | **0,3** | Demirci 0,05, Ustalık 0,1 | Bölümler 0,15 |
| `altin` | Altın kazancı | 1 | taban × (1+K) × (1+G) | 0,4 | 0,25 | **1,75** | Demirci 0,25, Tılsımlar 0,15 | Bölümler 0,25 |
<!-- /tablo -->

**Çarpan patlamasını önleyen dört kural** ([`stats.js`](js/core/stats.js)):

1. **Aynı katmanda toplanır.** İki kalıcı sistem aynı stata yazarsa katkıları toplanır, birbiriyle çarpılmaz. Bütün oyunda bir stat en çok bir kez K, bir kez G ile çarpılır.
2. **Herkesin payı bellidir.** Payların toplamı stat tavanına eşittir. Bir sisteme pay vermek için başka bir sistemin payını düşürmek gerekir.
3. **Kalıcı pay bölümle açılır.** `kullanılabilir pay = pay * min(1, ulaşılan en yüksek bölüm / 550)`. Altın biriktiren oyuncu erken tavana çıkamaz, 550'den sonra da güç satın alamaz.
4. **Fazlası sessizce kırpılır, izinsizi hata verir.** Hatalı bir sistem savaşta tavanı delemez; izni olmayan stata yazmak ise daha geliştirirken patlar.

**Güç endeksi.** "Kalıcı güç" tek sayıyla ölçülür; çıplak oyuncu 1'dir:

```
saldırı     = hasar * saldırı hızı * (1 + kritik şansı * (kritik çarpanı - 1)) * (1 + yan hasar)
dayanıklılık = maks. can * (1 + kalkan) / (1 - hasar azaltma)
güç endeksi = karekök( saldırı oranı * dayanıklılık oranı )
```

Beş kalıcı sistemin hepsi sonuna kadar yükseltildiğinde endeks 1,59'dur ve hiçbir bölümde G'yi aşmaz (birim testi 1–1000'i tek tek dener).
Hız, menzil ve beklemeler endekse girmez; onları kendi sert tavanları sınırlar.

**Hız.** Taban 250. Kalıcı en çok 300, kartlarla en çok 320 birim/sn. Bunun üstü için yol yoktur: kaçış gücü hızla değil ATIL ile gelir.

**Yan hasar.** Yanma, zincir, yankı ve patlama gibi kılıçtan gelmeyen her hasar `yan_hasar` bütçesindendir: kılıcın verdiği hasarın bu oranını aşamaz.
Yan hasar kritik, kombo, rün veya başka bir yetenek tetiklemez.

### Dünya sınırları

Rakip, tuzak ve ayna değerleri. Yalnızca belirleyebilen sistem yazar, sonuç her zaman aralığa kırpılır.

<!-- tablo:dunya -->
| Değer | Anlamı | En az | En çok | Belirleyebilen |
|---|---|---|---|---|
| `zorluk` | Bölüm zorluğu Z | 1 | 4 | Bölümler |
| `rakip_sayisi` | Aynı anda canlı rakip | 0 | 14 | Rakipler |
| `saldiran_sayisi` | Aynı anda saldıran rakip | 1 | 5 | Rakipler |
| `mermi_hizi` | Rakip mermisi (birim/sn) | 420 | 520 | Rakipler |
| `yer_tehlikesi` | Aynı anda yer tehlikesi | 0 | 3 | Tuzaklar |
| `uyari_suresi` | Saldırı uyarısı (sn) | 0,45 | 2 | Rakipler, Tuzaklar, Ayna Düellosu |
| `ayna_algisi` | Aynanın tepki gecikmesi (sn) | 0,2 | 0,45 | Ayna Düellosu |
<!-- /tablo -->

Bölüme göre büyüyen tek sayı Z'dir. Rakipler ve Ayna kendi bölüm çarpanını yazamaz; yoksa zorluk iki kez katlanır.

---

## 2. Ortak iyileşme bütçesi

Canı artıran **her şey** tek kapıdan geçer: [`healing-budget.js`](js/core/healing-budget.js). Demirci yenilemesi, can çalma, tılsım, kostüm, ustalık,
kart, oda sonu iyileşmesi ve "ölümden dönme" aynı havuzdan içer.

```
Havuz     maks. canın %8'i     oda başında dolu
Dolum     saniyede %1,2        havuz dolana kadar
Tavan     oda türüne göre      odadaki bütün iyileşmenin toplamı

verilen = en küçüğü( istenen, eksik can, havuzda kalan, oda tavanında kalan, kaynağın kendi payında kalan )
```

<!-- tablo:iyilesme -->
| Oda türü | Bütün kaynakların toplam tavanı (maks. canın oranı) |
|---|---|
| `oda` | %25 |
| `ara_boss` | %30 |
| `buyuk_boss` | %35 |
| `ayna` | %15 |
<!-- /tablo -->

- **Kaynak payı** birinci tablodaki "İyileşme payı" sütunudur: tek bir kaynak havuzun tamamını alamaz.
- **Payların toplamı bilerek tavandan büyüktür** (%42'ye karşı %25). Hepsini takmak daha çok can değil, daha çabuk dolum verir.
- **Karşılanmayan istek yanar**, birikmez. Can doluyken gelen istek bütçeden düşmez.
- **Kalkan iyileşme değildir** ama kaçış yolu da değildir: oda başına toplam kalkan `kalkan` statının sert tavanını aşamaz.
- **Maksimum can artınca mevcut can artmaz.** Kart alıp can doldurmak mümkün değildir.
- **Perde başında can doludur.** Bu bir iyileşme değil, yeni perdenin başlangıç hâlidir; perde ortasında kullanılamaz.
- İyileşme olay yayınlamaz: sürekli yenileme her karede olay üretirdi. Savaş motoru verilen miktarı dönüş değerinden okur.

Karşılaştırma: v1'de üç kaynağın toplamı saniyede maksimum canın yaklaşık %10'una ulaşıyordu. Burada sürekli hız %1,2'dir.

---

## 3. Olay veriyolu

Sistemler birbirini import etmez, [`event-bus.js`](js/core/event-bus.js) üzerinden haberleşir. "Çekirdek", savaş motoru ve cüzdandır.

<!-- tablo:olaylar -->
| Olay | Ne zaman | Yükü | Yayınlayan | Dinleyebilen sistemler | Kayıt anı |
|---|---|---|---|---|---|
| `oda_basladi` | Oda veya düello başladı; iyileşme bütçesi yenilenir | `bolum`, `perde`, `oda`, `tur` | Bölümler, Ayna Düellosu | Rakipler, Tuzaklar, Tılsımlar, Ulti |  |
| `oda_bitti` | Oda veya düello kazanıldı | `bolum`, `sure`, `hasarsiz` | Bölümler, Ayna Düellosu | Rakipler, Tuzaklar, Günlük Görevler | evet |
| `kart_secildi` | Perde kartı alındı | `kart` | Bölümler | – |  |
| `perde_tamamlandi` | Perdenin 10. odası geçildi; kartlar sıfırlanır | `perde`, `sure` | Bölümler | Günlük Görevler | evet |
| `vurus_isabet` | KILIÇ rakibe değdi. Yan hasar bu olayı yayınlamaz | `hamle`, `hasar`, `kritik`, `x`, `y` | Çekirdek | Ayna Düellosu, Rünler, Kostümler, Ustalık, Ulti |  |
| `atilma_yapildi` | ATIL kullanıldı | `x`, `y`, `dx`, `dy` | Çekirdek | Ayna Düellosu, Kostümler, Ustalık |  |
| `kusursuz_kacinma` | Uyarılı saldırıdan son anda kaçıldı | `kaynak` | Çekirdek | Ayna Düellosu, Tılsımlar, Kostümler, Ulti, Günlük Görevler |  |
| `clash` | Kılıç Çarpışması | `kaynak` | Çekirdek | Ayna Düellosu, Ustalık, Günlük Görevler |  |
| `hasar_alindi` | Oyuncunun canı veya kalkanı azaldı | `miktar`, `kaynak`, `kalan` | Çekirdek | Tılsımlar |  |
| `rakip_kesildi` | Rakip düştü | `rakip`, `x`, `y` | Çekirdek | Bölümler, Rünler, Kostümler, Ustalık, Günlük Görevler |  |
| `boss_gecildi` | Ara veya büyük boss düştü | `bolum`, `tur`, `ilk` | Çekirdek | Bölümler, Günlük Görevler |  |
| `yenilgi` | Oyuncu düştü; perde başına dönülür | `bolum`, `perde`, `neden` | Çekirdek | Bölümler, Rakipler, Tuzaklar, Ayna Düellosu | evet |
| `altin_kazanildi` | Altın cüzdana İŞLENDİ | `miktar`, `kaynak` | Çekirdek | – |  |
| `ulti_kullanildi` | Ulti başladı | `ulti` | Ulti | Ayna Düellosu, Günlük Görevler |  |
| `ayna_yenildi` | Ayna kademesi geçildi | `perde`, `kademe`, `ilk` | Ayna Düellosu | Günlük Görevler | evet |
| `gorev_tamamlandi` | Günlük görev hedefe ulaştı | `gorev` | Günlük Görevler | – | evet |
| `kusanma_degisti` | Satın alma, yükseltme veya kuşanma; statlar yeniden hesaplandı | `sistem` | Demirci, Tılsımlar, Rünler, Kostümler, Ustalık, Ulti, Vitrin | – | evet |
<!-- /tablo -->

**Kurallar:**

1. **Olay, olmuş bir şeyin haberidir; emir değildir.** `altin_kazanildi` yayınlandığında altın cüzdana işlenmiştir. Dinleyen onu yeniden eklemez.
2. **Teslim sırası sabittir:** önce çekirdek, sonra birinci tablodaki sıra, en son kabuk. Bağlanma sırası sonucu değiştirmez.
3. **İç içe yayın sıraya girer.** Dinleyicinin yayınladığı olay, süren olay herkese ulaştıktan sonra dağıtılır.
4. **Sonsuz döngü kurulamaz.** Bir olay en çok 64 adımlık zincir doğurur, gerisi kesilir ve günlüğe yazılır.
5. **Hata bulaşmaz.** Bir dinleyicinin hatası günlüğe yazılır, diğerleri çalışmayı sürdürür. Yük dondurulmuştur, dinleyen değiştiremez.
6. **İzinsiz dinleme bağlanırken hata verir.** İzinsiz veya eksik yayın ise dağıtılmaz ve günlüğe yazılır; savaş düşmez.
7. **Kare başına olay yayınlanmaz.** Olay anlar içindir (vuruş, ölüm, oda sonu). Sürekli değişen değer doğrudan okunur.
8. **Kabuk her olayı dinleyebilir, hiçbirini yayınlayamaz.** Ses ve kayıt anları böyle bağlanır.

---

## 4. Kayıt şeması: `kua2_save`

Tanımı [`save-schema.js`](js/core/save-schema.js)'tedir. Cihazda `{ damga, veri }` zarfıyla durur; zarf kabuğun, veri çekirdeğindir.

```
v          kök düzenin sürümü
basladi    kaydın açıldığı an
kurucu     true / false: v1 oyuncusunun kozmetik rozeti
cuzdan     { altin }

bolumler   { v, enBolum, perde[100], kosu }          kosu: süren perde { perde, oda, can, tohum, kartlar } veya null
rakipler   { v, gorulen[], kesilen }
tuzaklar   { v, gorulen[] }
ayna       { v, kademe[100], dna { vur, atil, don } }
demirci    { v, seviye { kimlik: sayı } }
tilsimlar  { v, sahip[], takili[en çok 2] }
runler     { v, sahip[], takili[en çok 3] }
kostumler  { v, sahip[], takili, seviye { kimlik: 1–5 } }
ustalik    { v, secili[en çok 6] }
ulti       { v, sahip[], takili }
gunluk     { v, gun, ilerleme, alinan[], odulGunu, odulSayisi }
vitrin     { v, sahip[], takili[] }
```

- **1000 bölüm bayrak listesi değildir.** `bolumler.perde` ve `ayna.kademe` her zaman 100 sayıdır; her sayının bitleri o perdenin işaretleridir
  (boss ödülü alındı, 1–6. ayna kademesi geçildi). 100 perde × 6 kademe = 600 zafer aynı yere sığar, 500 kayıt sınırı kalkar. Dolu kayıt 4 KB'ın altındadır.
- **Türetilebilen saklanmaz.** Geçilen bölümler ve finaller `enBolum`'dan okunur. 1000. bölümün bitişi, 100. perdenin boss işaretidir.
- **Her çekmecenin kendi sürümü vardır.** Alan ekleyen veya anlamını değiştiren değişiklik o çekmecenin `v` değerini artırır ve bir yükseltme adımı getirir.
- **İleri kayıt açılmaz.** Kaydı daha yeni bir sürüm yazdıysa ne yorumlanır ne ezilir; ekranda yazar.
- **Bozuk alan yalnızca kendisi onarılır.** Doğrulama ve onarım tek tanımdan gelir, bulgular yoluyla (`ayna.kademe.3`) günlüğe yazılır.
- **`kurucu` hiçbir stata bağlanmaz**, sıfırlamada korunur. Gerçek değeri final geçişinde verilecektir; istemcideki bayrak kanıt sayılmaz.
- **Gün yalnızca ileri gider.** Günlük çekmecesi tarih eşitliğiyle değil "sonra mı" diye bakar.
- **Bir sistem yalnızca kendi çekmecesini görür.** Altına yalnızca `earn` ve `spend` ile dokunur.

---

## 5. Kabuk → çekirdek sınırı

```
js/main.js      ikisini tanıyan TEK dosya
js/shell/*      tarayıcı: ses, kalite, girdi, kayıt, kapı, ekran. Çekirdeği import etmez
js/core/*       kurallar: tarayıcıya ait hiçbir ada dokunmaz (document, window, Date, Math.random …). Kabuğu import etmez
```

Çekirdek kabuktan yalnızca şu dört arayüzü ister ([`ports.js`](js/core/ports.js)); eksik olan açılışta hata verir:

| Arayüz | İşlev | Sözü |
|---|---|---|
| `audio` | `play(ad)` | Sesi çalar. Ses kapalı veya ad tanınmıyorsa sessizce geçer, savaşı bekletmez |
| `input` | `consume(hamle)`, `held(hamle)`, `move()` | `consume`: son 120 ms içindeki basışı bir kez verir. `hamle`: `vur`, `atil`, `don`, `ulti`. `move`: uzunluğu en çok 1 olan yön |
| `store` | `save(kayıt)` | Kapalı paketi cihaza ve yedeğe yazar. Yazıldıysa `true` |
| `log` | `write(tür, metin)` | Sınırlı günlüğe satır ekler |

- **Grafik kalitesi çekirdeğe verilmez.** Onu yalnızca çizim katmanı okur (`quality.profile()`, `quality.pixelRatio()`); hiçbir kural kaliteye göre değişemez.
- Çekirdek tarayıcısız çalışır: denge simülasyonu ve birim testi `silentPorts()` ile aynı kodu koşturur. Rastgelelik koşunun tohumundan gelir.
- Kayıt yalnızca güvenli anlarda yazılır (üçüncü tablodaki "Kayıt anı") ve sayfa arka plana giderken yedeklenir.

### Kabuğun kendi sözleri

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

---

## 6. Yeni sistem nasıl takılır

Her sistem `js/core/` altında kendi dosyasıyla gelir ve oyuna yalnızca `ctx` ile dokunur. İzni olmayan yetenek `ctx`'te hiç bulunmaz.

```js
export const runler = {
  id: 'runler',
  start(ctx) {
    this.ctx = ctx;
    ctx.on('vurus_isabet', e => { if (e.kritik) ctx.heal(4); }); // verilen miktarı döner, istenenden az olabilir
  },
  load() { this.ctx.contribute({ yan_hasar: 0.05 }); },          // çekmeceden hesaplanır, kayıt değişince yeniden çağrılır
  update(dt) {}
};
```

`ctx`: `on`, `emit`, `contribute`, `world`, `heal`, `earn`, `spend`, `drawer`, `stage`, `touch`.

Kontratı değiştirmek için: `contract.js`'i düzenle, `node tests/v2.tables.mjs` ile bu belgeyi yenile, `node --test` ile tutarlılığı denetle.
