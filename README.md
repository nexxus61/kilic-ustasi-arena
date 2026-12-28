# kilic-ustasi-arena
⚔️ Kılıç Ustası: Arena — 200 bölümlük, çevrimdışı oynanabilen 2D arena aksiyon PWA oyunu. Özel yetenekli ve yükseltilebilir 10 kostüm, 29 rakip ve boss, 12 tuzak, 5 arena teması, rünler, demirci yükseltmeleri ve seni taklit eden akıllı rakiple 1v1 Ayna Düellosu; mobil ve masaüstü uyumlu.

**Oyna:** https://nexxus61.github.io/kilic-ustasi-arena/

Sürüm **1.3.4** • Geliştirici: Hüseyin Kadıoğlu • İletişim: sametkadioglu1504@gmail.com

## Yapı

Derleme adımı yoktur; saf HTML, CSS ve ES modülleri doğrudan GitHub Pages'ten sunulur.

| Dosya | Görevi | Import ettiği |
|---|---|---|
| `index.html` | DOM iskeleti, içerik güvenlik politikası (CSP), PWA meta etiketleri, `sw.js` kaydı | `js/ui.js` |
| `css/style.css` | Oyunun tüm stilleri, güvenli alan (çentik) payları | – |
| `privacy.html`, `terms.html` | Gizlilik Politikası ve Kullanım Koşulları (statik) | `css/legal.css` |
| `js/config.js` | Oyunun sürümü (`APP_VERSION`), Supabase adresi ve herkese açık (publishable) anahtar; bağlantı boş bırakılırsa bulut kapanır | – |
| `js/update.js` | Yeni sürüm denetimi ve oyuncunun isteğiyle güncelleme; DOM'a ve kayda dokunmaz | – |
| `js/icons.js` | Satır içi SVG simgeler (altın, ayna, damla, tam ekran, titreşme) ve metindeki riskli emojileri onlara çeviren yardımcılar | – |
| `js/data.js` | Değişmeyen veri: kostüm, demirci, rün, düşman, tuzak, paket; bölüm zorluk eğrileri, ayna kademeleri ve denge sabitleri | – |
| `js/costumes.js` | Kostüm yetenekleri, Sv. 1–5 değerleri ve yükseltme bedelleri (tek kaynak) | data |
| `js/intros.js` | Rakip, boss ve tuzak tanıtımları; her birinin ilk çıktığı bölüm | data |
| `js/hazards.js` | Tuzakların kurulması ve hareketi (savaş ile tanıtım ortak) | data |
| `js/draw-kit.js` | Çizim araçları: önceden hazırlanan parça ve ışıma görüntüleri, savaş öncesi ısınma sırası | – |
| `js/fx.js` | Sabit kapasiteli parçacık havuzu ve kostüm efektleri | data, draw-kit |
| `js/draw-hero.js`, `js/draw-enemy.js`, `js/draw-hazard.js` | Kostüm, rakip/boss ve tuzak/mermi çizimleri | data, draw-kit; draw-enemy ayrıca draw-hero |
| `js/draw-arena.js` | 5 arena teması ve Ayna arenası; bire bir kopyalanan, 32 MB ile sınırlı zemin önbelleği | data, draw-kit |
| `js/draw-mirror.js` | Ayna rakibinin saldırı uyarıları, gölge işaretleri ve yetenek göstergeleri | data, draw-kit, draw-enemy |
| `js/state.js` | Kayıt/yükleme ve doğrulama, geri alma yedeği, süren koşunun kaydı, sandbox kilidi, sunucu günü önbelleği ve anlık oyun durumu (`rankedMode` dahil) | data, costumes, intros, fx |
| `js/quality.js` | Grafik kalitesi (Düşük / Orta / Yüksek), bu cihazın tercihi, ilk açılış önerisi ve Otomatik Kalite Koruması | state |
| `js/audio.js` | Prosedürel Web Audio: müzik, efektler, sınırlayıcı ve 24 seslik havuz; mobil titreşim | state |
| `js/passives.js` | Kostüm yeteneklerinin savaştaki işleyişi | data, costumes, state, fx |
| `js/mirror.js` | Ayna rakibinin aklı: mesafe, kombo, ATIL, DÖN, ulti, gölge yeteneği, Savaş DNA'sı ve Kılıç Çarpışması | data, costumes, state, fx |
| `js/renderer.js` | Savaş sahnesinin çizim döngüsü, ekran dışından gelen merminin yön oku | data, costumes, state, quality, draw-*, fx |
| `js/preview.js` | Mağaza ve tanıtım ekranının canlı küçük sahneleri | data, costumes, hazards, quality, draw-*, fx |
| `js/game.js` | Oyun döngüsü, dövüş, yapay zekâ, tuzaklar, zafer nefesi, kontroller | data, intros, hazards, draw-*, fx, state, quality, audio, passives, mirror, renderer |
| `js/wardrobe.js` | Kostüm mağazası: vitrin, satın alma, yükseltme | data, costumes, icons, draw-kit, state, audio, preview |
| `js/encounter.js` | Bölüm başı tanıtım ekranı | draw-kit, state, preview |
| `js/cloud.js` | Supabase oturumu, sunucu günü RPC'si ve offline-first bulut kayıt; DOM'a dokunmaz | config, state; internet varken `js/vendor/` |
| `js/account.js` | Hesap penceresi, lobideki bulut durumu, kayıt çakışması penceresi | icons, state, cloud |
| `js/admin.js` | Admin paneli ve giriş düğmeleri: geçici Sandbox ve Kalıcı Hesap Düzenleyici | data, costumes, intros, icons, state, mirror, game, cloud |
| `js/ui.js` | Giriş noktası: lobi, alt ekranlar, HUD, onay penceresi, kayıtlı koşu, yaşam döngüsü | hepsi |
| `js/vendor/supabase-js-2.121.0.js` | `@supabase/supabase-js` 2.121.0'ın tek dosyalık kopyası (MIT); yeniden üretme adımları dosyanın başında | – |
| `sw.js` | Yerel dosyalar için cache-first çevrimdışı önbellek; dış istekler hep ağdan | – |
| `supabase/001_initial_schema.sql` | Başlangıç veritabanı şeması (referans doküman) | – |
| `supabase/002_hardening.sql` | v1.3.3 sunucu sertleştirmesi, `get_server_day()` RPC ve Faz 4 sıralama hazırlık tablosu | – |
| `supabase/README.md` | Canlı geçiş, doğrulama, Cloudflare Turnstile ve özel alan adı kontrol listesi | – |
| `tests/` | Sıfır bağımlılıklı birim testleri: `node --test`. Yayınlanan oyunun parçası değildir, `sw.js`'e yazılmaz | – |

Hiçbir modül `ui.js`'i import etmez; `game.js` hasar ve sesi alt modüllere `bindPassives()` ile `bindMirror()`, `ui.js` kendi geri çağrılarını `bindUi()`, `bindCloud()`, `initAccount()`, `initAdmin()`, `initWardrobe()` ve `initUpdate()` ile kaydeder. Döngüsel bağımlılık böyle önlenir.

Geliştirme kuralları [CLAUDE.md](CLAUDE.md), yol haritası [ROADMAP.md](ROADMAP.md) dosyasındadır.

## Yerelde çalıştırma

ES modülleri `file://` üzerinden açılmaz, bir yerel sunucu gerekir:

```sh
python3 -m http.server 8000
# http://localhost:8000
```

Bulut kayıt yerelde de canlı Supabase projesine bağlanır ve bir misafir hesabı açar. İstemiyorsan `js/config.js` içindeki değerleri geçici olarak boşalt; commit etme.

## Yeni sürüm yayınlama

1. Yeni dosya eklediysen `sw.js` içindeki `ASSETS` listesine yaz.
2. Herhangi bir dosya değiştiyse `sw.js` içindeki `VERSION` değerinin sonundaki sayıyı bir artır. Artırmazsan oyuncular eski önbelleği görmeye devam eder.
3. Oyuncunun gördüğü sürüm değişecekse `js/config.js` içindeki `APP_VERSION`'ı ve bu dosyadaki sürüm satırını güncelle.

Yeni sürüm oyuncunun cihazına arka planda iner ve bekler. Lobide ve Ayarlar'da "Yeni sürüm hazır" bildirimi çıkar; oyuncu dokununca ya da oyunu tamamen kapatıp açınca devreye girer. Güncelleme yalnızca oyun dosyalarını değiştirir, kayda dokunmaz.
