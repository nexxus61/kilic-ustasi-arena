v2'nin motoru sıfırdan ve parça parça yazılıyor. Bu PR ilk beş parça (dövüş, 100 bölümlük yol ve ilk boss, altın ve Demirci, Ustalık) ile bunların bitmiş arayüzüdür.

**Taslaktır: telefonda oynanıp beğenilmeden birleştirilmemeli.**

## Ne değişti
- Faz A'nın boş çekirdeği (`v2/js/core/`) ve 12 sistem kontratı silindi. Kabuk (kapı, kayıt, kalite, ses, girdi) duruyor.
- `v2/js/core/`: sabit adımlı, tohumlu savaş motoru.
  - `road.js`: bölüm numarasından oda, baskı, rakip gücü ve altın.
  - `forge.js`: Demirci'nin beş parçası, on damgası, kılıç ağırlığı ve bunlardan çıkan savaş takımı.
  - `mastery.js`: Ustalık. Geçilen her perde bir puan verir; VUR, ATIL ve DÖN dallarında 1, 3 ve 5. puanda iki kuraldan biri seçilir (18 kural).
  - Zindan Bekçisi: savurma, atlama, 2. perdede halka, 3. perdede yarık; öfke ve yardım çağırma.
- `v2/js/view/`: arena, karakterler, uyarılar, efektler, kamera.
- `v2/js/fight.js` savaş oturumu, `v2/js/lobby.js` menü ve yol, `v2/js/workshop.js` Demirci ve Ustalık, `v2/js/settings.js` ayarlar, `v2/js/practice.js` menüdeki canlı sahneler, `v2/js/lore.js` metinler.
- Arayüz (yeni kural yok):
  - Canlı sahneli ana ekran ve ayrı sayfalar: Bölümler, Demirci, Ustalık, Antrenman, Nasıl Oynanır, Ayarlar.
  - Yeni rakip ve boss ilk çıktığında saldırısını ve doğru cevabını oynatan kart; yenilenen can, bölüm ve boss göstergeleri, duraklatma, zafer ve yenilgi kartları.
  - Ses, ekran sarsıntısı ve titreşim anahtarları; telefonun geri tuşu.
  - Kendi ikon takımı ve iki yazı karakteri (Grenze, SIL OFL 1.1, toplam 15 KB; `v2/fonts/`). CSP'ye yalnızca v2'de `font-src 'self'` eklendi.
- Kayıt şeması 4. Şema 2 ve 3'teki ilerleme taşınır; daha önce geçilen perdelerin puanı hazır bekler.
- `v2/ARCHITECTURE.md` yeniden yazıldı.

## Canlı oyuna etkisi
v1'in hiçbir dosyası değişmedi, bu yüzden `sw.js` → `VERSION` artmadı. v2'ye yalnızca admin girebilir.

## Denenenler
- `node --test`: 117/117
- Tarayıcıda (Supabase taklit): yol, boss, yenilgi, yarıda kalan odaya aynı canla dönüş, altının bir kez verilmesi, Demirci alışverişi ve sökme, boss puanından savaşta işleyen kurala kadar Ustalık akışı, iki sekme, eski kaydın taşınması, tanıtım kartları, geri tuşu, ayarların saklanması, hareketi azaltma, dokunmatik, klavye, çevrimdışı kapı, kaldırma; 320×568'den 1920×1080'e taşma ve basılamayan düğme yok, savaş kartları 26 ekran boyunda kaydırmadan sığıyor, konsolda hata yok
- Botlarla baştan sona denge ölçümü (Ustalık'la birlikte; arayüz değişikliğinde sayılar değişmedi)

## Denenmeyenler
- Gerçek telefon ve gerçek hesapla giriş
- Sayılar bota göre ayarlı; oyuncunun oynayışına göre değişecek

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01F51kVLiU7e5N6g2MZ2A2AA
