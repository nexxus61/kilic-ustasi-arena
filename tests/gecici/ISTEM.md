# Kılıç Ustası: Arena v2 — Faz 4A İstemi: Kimlik, Sığınak, Simgeler ve Metin Havuzları

Mekanik temel (Faz 1–2) ve matematik kalibrasyonu (Faz 3) tamamlandı. Şimdi **Faz 4A — Hikâye Sunumu: Kimlik, Sığınak, Simgeler, Metin Havuzları ve Admin Önizleme** dilimini uygula.

Ekli paketteki tüm Türkçe metin dosyaları (`data/story/*.json`) ve vektörel simge referansları (`assets/emblems/*.svg`) kesinleşmiş kanondur. **Kendi kendine Türkçe diyalog veya hikâye metni uydurma**; yalnızca paketteki metinleri kullan.

## KESİN SINIRLAR (BU PR'DA YAPILMAYACAKLAR)
- `v1.3.4` dosyalarına KESİNLİKLE dokunma.
- Savaş matematiğini, DPS dengesini, 501+ maliyet/stat eğrilerini ve Faz 3 kalibrasyon katsayılarını DEĞİŞTİRME.
- Karakter/düşman/boss savaş alanı çizim yenilemesini (Faz 3.5) bu PR'da YAPMA.
- Sahne Yönetmeni zaman çizelgesi, 500/501/750/1000 sinematik animasyonları, 4 kalıcı final ekranı ve 500/1000 ses oynatıcısı **Faz 4B**'ye bırakıldı; bu PR'da yalnızca Faz 4A kapsamı kurulacak.

---

## YAPILACAKLAR

### 1. Türkçe Metin Havuzlarının Repo İçine Yerleştirilmesi
Ekli JSON dosyalarını `v2/data/story/` altına yerleştir ve mevcut `core/story.js` şemasına temiz biçimde bağla (mevcut `v2/STORY.md` veya `core/story.js` anı eşikleri farklıysa mevcut testlerle çelişmeden eşleştir):
- `lobby-banter.json`
- `boss-lines.json`
- `memories.json`
- `ui-and-systems.json`
- (`scenes.json` dosyasını da şimdiden `v2/data/story/scenes.json` olarak ekle ki Faz 4B doğrudan okuyabilsin.)
- Dinamik yer tutucu çözümleyici (`{OYUNCU}`, `{ORTAK}`) tüm metinlerde eksiksiz çalışsın.

### 2. Saf Vektörel Simge Bileşenleri (SVG / Canvas)
Ekli `assets/emblems/*.svg` dosyalarını referans alarak **5 simge durumunu** saf vektörel SVG/Canvas bileşeni olarak kodla (harici PNG/JPG kullanma):
1. `kor-kirigi` (Alaz — köşeli, kor altın + koyu kızıl)
2. `gumus-girdap` (Sera — kıvrımlı ikiz spiral halka, ay gümüşü + buz camgöbeği)
3. `tam-tutulma` (1–499 İkili Yemin — simetrik iç içe geçmiş hâli)
4. `kirik-yemin` (501–1000 & infaz/mühürle/reddet — ortadan ikiye ayrılmış çatlak hâli)
5. `onarilmis-yemin` (Affet finali — altın kintsugi çatlak iziyle yeniden birleşmiş hâli)
- Simgeler karakter seçimi, sığınak, ulti rozeti ve ileride Faz 4B sahnelerinde ortak bileşenden çağrılacak şekilde modüler olsun.

### 3. Karakter Seçim Ekranı, Eski Kayıt Temizliği ve Tek Seferlik Kilit
- **Eski Kayıt Kuralı:** `seciliKarakter` seçilmemiş eski/uyumsuz kayıtlar yarım taşınmaz; temiz sıfırlanıp baştan başlar.
- **Açılış & Seçim Ekranı (`ui-and-systems.json` metinleriyle):**
  - Zifiri siyah (`#000000`) açılış atmosferinde kısa prolog + Alaz (*Kor Kesimi* / *Kor Kırığı*) ve Sera (*Gümüş Akış* / *Gümüş Girdap*) kartları.
  - Opsiyonel tek seferlik `oyuncuAdi` girişi + isim çakışması doğrulaması (Alaz seçen `Sera`, Sera seçen `Alaz` yazamaz — büyük/küçük harf, boşluk ve Türkçe karakter duyarsız).
  - Onaylandığında `seciliKarakter` ve `oyuncuAdiKilitli = true` kaydedilir; **oyun yeniden açıldığında bir daha asla karakter seçimi sorulmaz.**
- **Ayarlar — Çift Onaylı Sıfırlama:** Ayarlar ekranına `resetCycleModal` metinleriyle 2 adımlı **"Yeni Döngü Başlat (Kaydı Sıfırla)"** akışını ekle (çoklu kayıt yuvası YOK).

### 4. Canlı Sığınak (6 Lobi Durumu + Stilize Ortak Silueti/Portresi) ve Flört Balonları
- `lobiDurumu` değerine göre (`sicak`, `bos`, `final_affet`, `final_infaz`, `final_muhurle`, `final_reddet`) sığınak görsel atmosferini ve arka plan ışığını dinamik değiştir:
  - **`sicak` (1–499):** Sıcak ocak ateşi + **ocağın yanında ortağın stilize karanlık-fantastik silueti/portresi** (sağ kolundaki beyaz sargı ince görsel detay olarak seçilir) + `tam-tutulma` simgesi.
  - **`bos` (501–1000):** Soğuk obsidyen grisi, sönük köz, taş zeminde beyaz sargı şeridi, ortağın silueti yok, örs üstünde **Yasak Ocak** + kırık obsidyen kılıç.
  - **`final_affet`:** Yeniden ısınan ocak, çatlaklardan sızan gün ışığı, sargısız dönen ortak silueti ve `onarilmis-yemin` (altın çatlak) simgesi.
  - **`final_infaz` / `final_muhurle` / `final_reddet`:** `ui-and-systems.json` içindeki atmosfer tariflerine uygun, sade ve karanlık sığınak varyantları.
- **Lobi Konuşma Balonu Kuralı (`lobby-banter.json`):**
  - 1–499 arasında balonlar yalnızca ana tetikleyicilerde (`demirci`, `kostum`, `yenilgi`, `ayna`) VEYA en az **3–5 oda aralığıyla** çıkar; havuz bitene kadar aynı replik tekrar etmez.
  - 501–1000 arasında ortağın balonu yoktur; yalnızca oyuncunun iç sesi ve taş duvar yankıları (`evre_4_bos_siginak`) ile 501+ yenilgide `defeatWakeup_501Plus` soğuk taşta uyanış satırları görünür.
  - 1000 sonrası seçilen finale göre `postEndingLobbyLines` satırları kullanılır.

### 5. 17 Büyük Boss Minimal Bant Replikleri + 12 Sistem Fısıltıları + Ulti Yemin Giydirmesi
- **17 Büyük Boss (`boss-lines.json`, `mode: "banner"`):** 500, 750 ve 1000 dışındaki 17 büyük boss'un giriş ve yenilgi replikleri **savaşı durdurmadan** ekranın üst/altında **2.5–3 saniye** süzülen minimal bir bant olarak aksın. (500, 750 ve 1000 bant yerine Faz 4B'de Sahne Yönetmeni'ne bağlanacak.)
- **12 Sistemin Çift Anlamlı Fısıltıları (`twelveSystemsDualWhispers`):** İlgili sistem panellerinde (`<300`, `300–500`, `501+`) ince alt satır fısıltısı olarak görünsün.
- **Yemin Ulti Görsel Giydirmesi (`oathUltiOverlays`):** Mevcut 3 seçmeli ultinin koddaki gerçek kimliklerini okuyarak `oathOf` üst başlık, lezzet satırı, simge (`tam-tutulma` / `kirik-yemin` / `onarilmis-yemin`) ve yalnızca görsel ortak gölgesi katmanını bağla. **501'deki ilk ultide hiçbir bildirim/uyarı penceresi çıkmasın.**

### 6. "Kayıp Döngüler" Penceresi (2 Sekme) + "Son Mühür" Rafı + Admin Önizleme Paneli
- **Kayıp Döngüler Penceresi (`lostLoopsWindow`):** Sığınaktan açılan tek sade pencere:
  - *Sekme 1 — Anı Kırıkları:* `memories.json` içindeki açılmış anı parçalarını okuma arşivi (kilitli olanlar yalnızca bölüm eşiğiyle gizli kart olarak görünür).
  - *Sekme 2 — Sahne Tekrarı:* Açılan 500/501/750/1000 sahnelerinin listesi (Faz 4B geldiğinde doğrudan Sahne Yönetmeni'ni `isReplay: true` ile tetikleyecek kancayla hazır).
- **Son Mühür Vitrin Rafı (`sonMuhurShelf`):** `finalSecimi === null` iken Vitrin'de **tamamen gizli**; final seçilince yalnızca seçilen ödül `"Mühürlendi"` olarak açık, diğer 3'ü `"Seçilmeyen Yol"` siluetiyle kalıcı kilitli görünür.
- **Admin / Motor Odası Hikâye Önizleme Ekranı:** `previewStory` ve `storyOf` kancalarına bağlı panel — 6 lobi durumunu, 5 vektörel simgeyi, karakter seçimini, tüm anı parçalarını, 17 boss bandını ve lobi balon evrelerini 1000 bölüm oynamadan tek tıkla canlı önizleme imkânı versin.

---

## DOĞRULAMA VE TESLİM
- Yeni eklenen tüm hikâye UI/metin/simge/filtre/kilit kuralları için birim testlerini yaz ve tüm test paketinin geçtiğini doğrula.
- Gerçek tarayıcıda temiz başlangıç (karakter seçimi → isim çakışması engeli → kilit → sayfa yenileyince tekrar sormaması), 6 lobi durumu önizlemesi, 17 boss bant akışı ve çift onaylı sıfırlama akışını doğrula (0 konsol hatası).
- `git status` ve `git diff` ile `v1.3.4` ve savaş matematiği dosyalarının bozulmadığını doğrula, commit + push yap ve en fazla 8 kısa maddede raporla.
