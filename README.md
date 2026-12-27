# kilic-ustasi-arena
⚔️ Kılıç Ustası: Arena — 200 bölümlük, çevrimdışı oynanabilen 2D arena aksiyon PWA oyunu. 10 kostüm, rünler, demirci yükseltmeleri ve 1v1 Ayna Düellosu; mobil ve masaüstü uyumlu.

**Oyna:** https://nexxus61.github.io/kilic-ustasi-arena/

## Yapı

Derleme adımı yoktur; saf HTML, CSS ve ES modülleri doğrudan GitHub Pages'ten sunulur.

| Dosya | Görevi | Import ettiği |
|---|---|---|
| `index.html` | DOM iskeleti, PWA meta etiketleri, `sw.js` kaydı | `js/ui.js` |
| `css/style.css` | Oyunun tüm stilleri, güvenli alan (çentik) payları | – |
| `privacy.html`, `terms.html` | Gizlilik Politikası ve Kullanım Koşulları (statik) | `css/legal.css` |
| `js/data.js` | Değişmeyen veri: kostüm, demirci, rün, düşman, tuzak, paket | – |
| `js/state.js` | Kayıt/yükleme ve anlık oyun durumu | data |
| `js/audio.js` | Web Audio müzik ve efektler | state |
| `js/renderer.js` | Canvas çizimleri | data, state |
| `js/game.js` | Oyun döngüsü, dövüş, yapay zekâ, tuzaklar, kontroller | data, state, audio, renderer |
| `js/ui.js` | Giriş noktası: lobi, alt ekranlar, HUD, yaşam döngüsü | hepsi |
| `sw.js` | Cache-first çevrimdışı önbellek | – |

`game.js` arayüzü import etmez; `ui.js` geri çağrılarını `bindUi()` ile kaydeder. Döngüsel bağımlılık böyle önlenir.

## Yerelde çalıştırma

ES modülleri `file://` üzerinden açılmaz, bir yerel sunucu gerekir:

```sh
python3 -m http.server 8000
# http://localhost:8000
```

## Yeni sürüm yayınlama

1. Yeni dosya eklediysen `sw.js` içindeki `ASSETS` listesine yaz.
2. Herhangi bir dosya değiştiyse `sw.js` içindeki `VERSION` değerinin sonundaki sayıyı bir artır. Artırmazsan oyuncular eski önbelleği görmeye devam eder.
