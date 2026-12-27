# kilic-ustasi-arena
⚔️ Kılıç Ustası: Arena — 200 bölümlük, çevrimdışı oynanabilen 2D arena aksiyon PWA oyunu. 10 kostüm, rünler, demirci yükseltmeleri ve 1v1 Ayna Düellosu; mobil ve masaüstü uyumlu.

**Oyna:** https://nexxus61.github.io/kilic-ustasi-arena/

Sürüm **1.0.1** • Geliştirici: Hüseyin Kadıoğlu • İletişim: sametkadioglu1504@gmail.com

## Yapı

Derleme adımı yoktur; saf HTML, CSS ve ES modülleri doğrudan GitHub Pages'ten sunulur.

| Dosya | Görevi | Import ettiği |
|---|---|---|
| `index.html` | DOM iskeleti, PWA meta etiketleri, `sw.js` kaydı | `js/ui.js` |
| `css/style.css` | Oyunun tüm stilleri, güvenli alan (çentik) payları | – |
| `privacy.html`, `terms.html` | Gizlilik Politikası ve Kullanım Koşulları (statik) | `css/legal.css` |
| `js/config.js` | Oyunun sürümü (`APP_VERSION`), Supabase adresi ve herkese açık (publishable) anahtar; bağlantı boş bırakılırsa bulut kapanır | – |
| `js/update.js` | Yeni sürüm denetimi ve oyuncunun isteğiyle güncelleme; DOM'a ve kayda dokunmaz | – |
| `js/data.js` | Değişmeyen veri: kostüm, demirci, rün, düşman, tuzak, paket | – |
| `js/state.js` | Kayıt/yükleme, sandbox kilidi ve anlık oyun durumu | data |
| `js/audio.js` | Web Audio müzik ve efektler | state |
| `js/renderer.js` | Canvas çizimleri | data, state |
| `js/game.js` | Oyun döngüsü, dövüş, yapay zekâ, tuzaklar, kontroller | data, state, audio, renderer |
| `js/cloud.js` | Supabase oturumu ve offline-first bulut kayıt; DOM'a dokunmaz | config, state |
| `js/account.js` | Hesap penceresi, lobideki bulut durumu, kayıt çakışması penceresi | state, cloud |
| `js/admin.js` | Admin paneli ve giriş düğmeleri: geçici Sandbox ve Kalıcı Hesap Düzenleyici | data, state, game, cloud |
| `js/ui.js` | Giriş noktası: lobi, alt ekranlar, HUD, yaşam döngüsü | hepsi |
| `sw.js` | Yerel dosyalar için cache-first çevrimdışı önbellek; dış istekler hep ağdan | – |
| `supabase/001_initial_schema.sql` | Veritabanı şeması (referans doküman) | – |

Hiçbir modül `ui.js`'i import etmez; `ui.js` geri çağrılarını `bindUi()`, `bindCloud()`, `initAccount()`, `initAdmin()` ve `initUpdate()` ile kaydeder. Döngüsel bağımlılık böyle önlenir.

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
