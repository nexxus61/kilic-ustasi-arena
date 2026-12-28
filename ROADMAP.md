# Yol haritası

| Faz | Konu | Durum |
|---|---|---|
| 0 | Modüler PWA | ✅ Tamamlandı |
| 0.5 | Denetim ve hata düzeltmeleri | ✅ Tamamlandı |
| 1 | Yasal sayfalar | ✅ Tamamlandı |
| 2 | Hesap, bulut kayıt, admin modu | ✅ Tamamlandı |
| 2.5 | v1.0.x cilası: güncelleme düğmesi, admin girişi, platform uyumu | ✅ Tamamlandı |
| 3A | v1.1.0: kostüm yetenekleri ve yükseltme, yeni çizimler, tanıtım kartları, vuruş hissi | ✅ Tamamlandı |
| 3B-1 | v1.2.0: 200 bölüm dengesi, 5 ara boss, Kararlılık, Demirci molası, dokunmatik saldırı | ✅ Tamamlandı |
| 3B-2 | v1.3.0: Akıllı Ayna AI, Kılıç Çarpışması (Clash), 5 Arena Teması, Prosedürel Ses | ✅ Tamamlandı |
| 3B-3 | v1.3.1: güvenlik ve kayıt sertleştirmesi, zafer nefesi, titreşme düğmesi, teknik temizlik | ✅ Tamamlandı |
| 3B-4 | v1.3.2: ekonomi, kostüm ve boss dengesi, yeni ustalıklar, kalıcı koşu kaydı | ✅ Tamamlandı |
| 3B-5 | v1.3.3: sunucu sertleştirmesi, sunucu günü RPC'si ve Faz 4 kapısı | ✅ Tamamlandı |
| 3.5 | v1.3.4: performans, üçlü grafik kalitesi, Otomatik Kalite Koruması ve hata onarımı | ✅ Tamamlandı |
| 4 | Liderlik Tablosu ve Online/Asenkron PvP | ⏭️ Sıradaki |
| 5 | Google Play sürümü | 📋 Planlandı |

## Faz 0 — Modüler PWA ✅
- Tek dosyalık oyun ES modüllerine ayrıldı; GitHub Pages, ana ekrana ekleme, çevrimdışı oynama.

## Faz 0.5 — Denetim ✅
- Kayıt, kontrol, ses, HUD ve metin hataları; kart sınırları, Ayna etkileri ve donma kuralları.

## Faz 1 — Yasal sayfalar ✅
- Gizlilik Politikası, Kullanım Koşulları ve veri silme adresi (`privacy.html#veri-silme`).

## Faz 2 — Hesap, bulut kayıt, admin modu ✅
- Misafir, e-posta ve Google hesabı; misafirden kalıcı hesaba geçiş; hesap silme.
- Offline-first bulut kayıt ve çakışma penceresi.
- Rol tabanlı admin paneli: Sandbox ve Hesap Düzenleyici.
- Faz 1 devri: donmuş mermi düzeltmesi, güncel yasal sayfalar, şema dokümanı.

Açık kalanlar:
- [ ] `supabase/001_initial_schema.sql` dosyasını canlı şemayla karşılaştır (sorgular dosyanın sonunda).
- [ ] Uzun süredir kullanılmayan misafir hesaplarının sunucuda temizlenmesi.
- [ ] Gerçek iOS ve Android cihazda, Safari ve Firefox'ta, gerçek Google hesabıyla deneme.

## Faz 2.5 — v1.0.x cilası ✅
- Resmî sürüm `1.0.0`; lobide ve Ayarlar'da görünür. Ayarlar'da "Güncellemeleri Kontrol Et", arka planda inen sürüm için bildirim.
- Admin paneli lobiden kalktı. `1.0.1`: gizli kısayolların yerine, yalnızca sunucuda admin olan hesapta Ayarlar ve Hesap'ta tek düğme.
- Kalıcı Hesap Düzenleyici: her alanda ekleme ve geri alma, değişiklik öncesi yedeğe dönme.
- Telefon, tablet, iPad ve masaüstü ekran denetimi; dokunma alanları büyütüldü. `1.0.1`: lobi altındaki sürüm yazısı ve yasal bağlantılar ayrıldı.

## Faz 3A — v1.1.0 ✅
- 10 kostümün her birine özgün görünüm, savaş efekti ve yetenek; Sv. 1–5 yükseltme; canlı vitrinli mağaza.
- 24 rakip ve boss için ayrı siluet, saldırı uyarısı, darbe tepkisi, parçalanma ve boss öfkesi.
- İlk kez karşılaşılan rakip, boss ve tuzak için bölüm başı tanıtım kartı.
- Hit-stop, kapatılabilen ekran titreşimi ve mobil titreşim; parçacık havuzu ve otomatik kare hızı koruması.

Açık kalanlar:
- [ ] Gerçek düşük segment Android telefonda ve iPhone'da kare hızı ölçümü.

## Faz 3B-1 — v1.2.0: Denge ve ara bosslar ✅
- 1–200 can, hasar ve hız eğrileri; ana boss can çarpanları; %50'nin altında gerçekten hızlanan boss; 80. bölüm sarsıntısına +0,12 sn.
- 40, 60, 120, 140 ve 180. bölümlerde kendi çizimi, saldırı düzeni ve tanıtım kartı olan 5 ara boss: her 20 bölümde bir boss.
- Demirci, kostüm ve yükseltme bedelleri; 8 kostümün güç değerleri; Kan Kılıcı ve Geniş Yay tavanları; Çekim Kasırgası, Demir İrade ve Kıyamet Meteoru.
- Kararlılık: art arda yenilgide alınan hasar azalır (yalnızca bellekte; Ayna ve Sandbox'ta kapalı).
- 40/80/120/160. bölüm sonunda koşu kartları korunarak Demirci molası.
- VUR ve sol tık basılı tutulabilir, 120 ms giriş tamponu; Savaş DNA'sı boşa sallanan kılıcı saymaz.

Açık kalanlar:
- [ ] Denge, gerçek oyuncu verisiyle bir kez daha gözden geçirilsin (şimdilik bot simülasyonuna dayanır).

## Faz 3B-2 — v1.3.0: Akıllı Ayna, Clash, temalar ve ses ✅
- Akıllı Ayna AI (`js/mirror.js`): mesafe koruma ve çevrede dönme, uyarılı kombo, ATIL, DÖN ve ulti; 6 kademe. Savaş DNA'sı mesafeyi, peşinden
  atılmayı ve kaçınma sıklığını belirler. Rakip, kuşanılan kostümün gölgesiyle ve zayıflatılmış yeteneğiyle dövüşür.
- Kılıç Çarpışması: aynanın kesiği inmeden hemen önce vurulursa iki taraf da hasar almaz, ayna sersemler. Zaman Çarpıtma: aynanın kilitlemeyen, yavaşlatan ultisi.
- Zaferden sonra "Sonraki Kademe"; rakibin ATIL / DÖN / ULTİ göstergeleri can çubuğunun altında, tuvalde.
- 5 Arena Teması (Taş Avlu, Buzul Tapınak, Kızıl Hisar, Gölge Mahzen, Altın Zirve; 40'ar bölüm) ve Ayna Arenası; her zeminde okunan ortak saldırı uyarısı.
- Prosedürel ses motoru: sınırlayıcı, 24 ses tavanı; çarpışma, kritik, ulti uyarısı ve 10 kostüme özgü tınılar.
- Admin Sandbox'ta Ayna Kostümü, Ayna Ultisi ve tek dokunuşluk tema düğmeleri.

Açık kalanlar:
- [ ] Ayna kademelerinin kazanma oranları gerçek oyuncu verisiyle gözden geçirilsin (şimdilik bot simülasyonuna dayanır).
- [ ] Kılıç Çarpışması penceresinin ve ses dengesinin gerçek telefonda denenmesi.

## Faz 3B-3 — v1.3.1: Sertleştirme ve temizlik ✅
- Güvenlik: başka siteden kayıt sokulabilen `window.name` yedeği kalktı; dar içerik güvenlik politikası (CSP); Supabase kütüphanesi
  sabit sürümle depoda.
- Bulut: son eşitlemeden beri ilerlemeyen cihazda sahte çakışma penceresi açılmaz; buluttan gelen kayıt cihazın ses, grafik ve titreşme
  ayarını değiştirmez; daha yeni sürümün kaydı ezilmez.
- Kayıt: uçuk tarih, altın ve görüntü değerleri kırpılır; tanınmayan içerik korunur; saat geri alınarak günlük ödül yenilenemez; kod yükleme
  ve sıfırlama öncesi karşılaştırma, yedek ve "Son İşlemi Geri Al".
- Zafer nefesi: ödül son vuruşta kaydedilir, sonuç ekranı 0,75–1,05 sn sonra açılır; aynı karede ölen oyuncu kazanır.
- Savaş DNA'sı uyarı süresini uzatmaz ve boşa atılan ATIL/DÖN'ü saymaz. Saldırı hızı 30, 60 ve 120 Hz'de aynıdır.
- Uyarı alanları hasar alanlarıyla birebir; büyük retina ekranda "Yüksek" kalite arena süslerini korur.
- Titreşme / sarsıntı düğmesi, koşu kartı uyarısı, satır içi SVG simgeler, erişilebilir adlar, "hareketi azalt" tercihi.

Açık kalanlar:
- [ ] Boş kutu görünen simgelerin eski bir Android telefonda, arena süslerinin gerçek iPad'de gözle doğrulanması.

## Faz 3B-4 — v1.3.2: Ekonomi, kostüm ve boss dengesi ✅
- Ekonomi: Midas Mührü ve Altın Ustalığı ayrı ×1,25 çarpan; Altın Bereketi 21–25 kendini 40–65 bölümde çıkarır; 10 bossa tek seferlik İlk Kesim
  Ödülü, karşılığında ilk üç Ayna kademesinin altını azaldı; günlük ödül ve görevler ilerledikçe büyür; reklam önizlemesine günlük hak (3 bonus, 2 canlanma).
- Kostüm merdiveni fiyat sırasına oturdu: delip geçen ve mermi kesen yapraklar, sersemleten zincir şimşek, geniş ve çabuk Gölge Adımı. Son üç
  kostümün bedeli %27–29 indi.
- Ayna: Gerçek Ayna yumuşadı, Kalfa ve Usta sıkılaştı; Zaman Çarpıtma vurur, Cehennem gölgesinin tutuşma darbesi vardır.
- 60–199. bölümlerde rakip hasarı %10 kadar arttı. 180. bölümden sonra Kararlılık tavanı %60; son bossun canı −%18, hasarı −%4.
- Okçu ve büyücü ekran dışından ateş etmez; dışarıdan gelen mermiyi kenarda kırmızı ok gösterir.
- 10 ustalık, 6 hak, ücretsiz sıfırlama.
- "Koşuya Devam Et": kartlar sekme kapanınca ve lobiye dönünce saklanır; lobiden alışveriş veya başka savaş, sorarak sıfırlar.

Açık kalanlar:
- [ ] Yeni denge gerçek oyuncu verisiyle gözden geçirilsin (bot simülasyonunda kariyer yenilgisi: Ortalama yaklaşık 6, Acemi yaklaşık 300).

## Faz 3B-5 — v1.3.3: Sunucu sertleştirmesi ve Faz 4 kapısı ✅
- Veritabanı sertleştirmesi (`supabase/002_hardening.sql`): `profiles` üzerinde sütun bazlı `UPDATE` yetkisi (yalnızca `display_name`), 2–20 karakter + yasak karakter (satır sonu/kontrol/görünmez/BiDi) `CHECK` ve tetikleyici doğrulaması, varsayılan `Savaşçı` hariç Türkçe büyük/küçük harfe duyarsız benzersiz ad (`KILIÇ` = `kılıç`). Kural dışı eski adlar misafir yükseltmeyi veya yeni kaydı kırmaz, onarılır.
- Bulut kaydı koruması: `player_saves` için 64 KB boyut kısıtı (`pg_column_size` + `octet_length`), `gold`/`max_stage`/`snapshots` (`dmgLv`, `hpLv` ≤ 30) sunucu kırpması, `pvpUnlocked` alanının yalnızca `mirrorCleared['200_4'] = true` koşuluna bağlanması ve sunucu `updated_at = now()`.
- Sunucu günü RPC'si (`get_server_day()`, `Europe/Istanbul`): çevrimiçi oturumda günlük ödül ve görevler sunucu gününü baz alır; çevrimdışıyken veya `002` canlıda değilken yerel ileri-tarih koruması sürer. İstemci bunu profildeki `db_version`'dan okur, olmayan RPC'yi hiç çağırmaz.
- Faz 4 hazırlık katmanı: istemciye salt okunur `leaderboard_entries` tablosu ve oyun motorunda `rankedMode` kancası (Kararlılık 0, reklam kapalı, koşu kartı tavanı 10).
- İstemci hata yönetimi ve kılavuz: NFC normalleştirmeli görünen ad doğrulaması, benzersiz/kısıt ve >64 KB kayıt hataları için anlaşılır Türkçe uyarılar; canlı geçiş, Turnstile ve özel alan adı kontrol listesi [supabase/README.md](supabase/README.md) dosyasında.

Açık kalanlar:
- [ ] Canlı Supabase'de `supabase/002_hardening.sql` geçişini uygula ve `supabase/README.md` içindeki doğrulama + `VALIDATE CONSTRAINT` adımlarını çalıştır.
- [ ] Anonim kayıtlar için Cloudflare Turnstile widget + CSP + `privacy.html` güncellemesiyle birlikte Supabase Auth CAPTCHA korumasını aç.

## Faz 3.5 — v1.3.4: Performans ve grafik kalitesi ✅
- Çizim hattı: opak tuval, ekrandaki boyutunda hazırlanan ışımalar, hazır mermi görüntüleri, dolguyla çizilen şimşek, ekran dışı eleme, savaş öncesi görüntü ısınması; menülerde ve duraklatmada düşük hızda arka plan.
- HUD yalnızca görünen değer değişince yazar; canlı tuval üstündeki bulanıklık kalktı; savaş içi kayıt dalga arasına taşındı.
- Düşük / Orta / Yüksek seviyeleri `js/quality.js` içinde tek tabloda. Düşük'te bütün uyarılar, mermiler, kalkan, Clash ve can çubukları aynen kalır.
- **Otomatik Kalite Koruması** ayrı anahtar: savaşta yalnızca efektleri indirir, çözünürlüğü güvenli anda değiştirir, akıcı olunca geri verir. Kapalıyken seçilen seviye hiç değişmez.
- Yeni cihazda ilk seviye donanım ipuçlarından önerilir. Tercih yalnızca cihazdadır; oyun kaydına ve buluta girmez.
- Oynanış matematiği v1.3.3 ile kare kare aynıdır (sabit tohumlu 18 savaş izi).

Açık kalanlar:
- [ ] Süreler ekran kartsız tarayıcıda, yavaşlatılmış işlemciyle ölçüldü. Gerçek zayıf Android ve iPhone'da da ölçülsün.

## Faz 4 — Liderlik Tablosu ve Online/Asenkron PvP 📋
- [ ] Liderlik tablosu. Admin hesapları ve Sandbox sonuçları listeye girmez.
- [ ] Online PvP mimari kararı. Öncelikli aday: asenkron **"Gölge Arena"** — oyuncu, Supabase profilinden okunan başka bir
  oyuncunun gölgesiyle (donanım + Savaş DNA'sı) dövüşür; gerçek zamanlı sunucu gerekmez.
- Ön koşul: kayıt istemcide değiştirilebilir. Sıralama, eşleşme, sonuç ve ödül sunucuda doğrulanmalı (RLS ve veritabanı fonksiyonu).
- Ön koşul: başka oyunculara görünecek veriler (görünen ad, sonuç) yayından önce Gizlilik Politikası'na eklenmeli.

## Faz 5 — Google Play sürümü 📋
- [ ] Capacitor ile oyun dosyalarını içinde taşıyan, çevrimdışı çalışan `.aab` paketi. Web sürümü derlemesiz kalır; paketleme ayrı
  bir klasörde veya depoda durur.
- [ ] Play Store politika uyumu:
  - Paket Vitrini kararı: Play Billing ile gerçek satış ya da vitrinin mağaza sürümünden çıkarılması.
  - Android geri tuşu, native Google girişi.
  - E-posta doğrulaması ve "Şifremi unuttum" akışı. Doğrulama kapalı olduğu için yanlış yazılan adres şu an fark edilmez.
- [ ] 14 günlük kapalı test, ardından yayın.
