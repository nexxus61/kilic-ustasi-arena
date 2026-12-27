# Kılıç Ustası: Arena — geliştirme kuralları

Türkçe arayüzlü, çevrimdışı oynanabilen 2D arena oyunu (PWA). `main` doğrudan GitHub Pages'ten
`https://nexxus61.github.io/kilic-ustasi-arena/` adresinde yayınlanır: **`main`'e giren her şey canlıdır.**
Dosyaların görevleri ve import yönleri için [README.md](README.md), sıradaki işler için [ROADMAP.md](ROADMAP.md).

## Değişmez kurallar

1. **Derleme yok.** Vite, Webpack, npm paketi veya TypeScript ekleme. Saf HTML, CSS ve `type="module"`.
   Tek dış bağımlılık, `js/cloud.js`'in çalışma anında `import()` ettiği `@supabase/supabase-js@2` (esm.sh).
2. **Adresler göreli.** Site bir alt dizinde yaşar; `/js/...` gibi kökten başlayan yol kullanma.
3. **Import yönü tek yönlü:** `config, data → state → audio, renderer → game → cloud, account, admin → ui`.
   Hiçbir modül `ui.js`'i import etmez; ihtiyacı olanı `bindUi` / `bindCloud` / `initAccount` / `initAdmin` ile alır.
4. **Oyun dengesi** (hasar, can, altın, süreler) yalnızca açıkça istendiğinde değişir.
5. **Savaş döngüsü 60 FPS kalır.** Kare başına ağ, `localStorage` taraması veya büyük nesne üretimi yapma.
6. Kod ve yorumlar mevcut üsluba uyar: Türkçe, kısa, "ne" değil "neden".

## `sw.js`: her sürümde

- Yeni yerel dosya eklediysen `ASSETS` listesine yaz. Listede olmayan dosya çevrimdışı oyunu bozar.
- **Herhangi bir** yayınlanan dosya değiştiyse `VERSION`'ı bir artır (`kilic-ustasi-v6` → `v7`).
  Artırmazsan oyuncular eski sürümde kalır.
- Yalnızca oyunun kendi dosyaları önbellekten sunulur. `supabase.co`, `esm.sh`, Google ve tüm dış kökenler
  service worker'dan geçmez; çalışma anında önbelleğe hiçbir yanıt yazılmaz.
- `ignoreSearch: true` kalmalı: Google dönüşündeki `?code=…` aynı sayfayı bulmalı.

## Kayıt geri uyumluluğu

- Anahtar `kilic_ustasi_final_v1` ve IndexedDB `KilicUstasiArenaDB / saves / main` değişmez.
- Yeni alan eklerken `defaultSave()` + `normalizeSave()` birlikte güncellenir; eski kayıt hatasız açılmalı.
  Alan silme veya anlamını değiştirme.
- İlerleme sayılan yeni bir alan `progressOf()` içine de eklenir; yoksa çakışma penceresi farkı görmez.
  Admin'in düzenleyeceği bir alansa `js/admin.js` → `EDIT_KEYS` ve `describeChanges` de güncellenir.
- `save` canlı bağdır: başka modülde kopyasını saklama. Tamamlanan oyuncu işlemi `persist(true)`, savaş içi
  biriken değer `persistThrottled()` ile yazılır.
- İçeriği değişmeyen kayda yeni `updatedAt` verilmez. Sandbox'ın "bayt bayt aynı" garantisi buna dayanır.

## Offline-first ve bulut

- Oyun her zaman yerel kayıttan açılır; **hiçbir bulut hatası oyunu durduramaz, bekletemez veya konsola hata basamaz.**
  İnternet yokken ve `js/config.js` boşken her şey çalışmalı.
- Buluta yazma yalnızca güvenli anlarda ve gecikmeli olur: `persist(true)`, yenilgi, lobiye dönüş, sayfadan çıkış,
  `online` olayı. Savaş içinden bulut çağrısı ekleme.
- **Farklı bir bulut kaydı sessizce ezilmez.** Bulut hâlâ bu cihazın son eşitlediği kopyaysa yazılır; değilse ve
  ilerleme farklıysa seçim oyuncuya sorulur. Yazma `client_updated_at` damgasıyla koşulludur.
- Kalıcı hesaptan çıkınca veya hesap silinince kendiliğinden misafir hesabı açılmaz.

## Admin ve güvenlik

- Yetkinin tek kaynağı sunucudaki `profiles.role`'dür. Rol hiçbir yere kaydedilmez; URL, `localStorage` veya
  dışa aktarılan bir fonksiyonla verilemez. Panel DOM'u yetki yokken hiç kurulmaz.
- İstemci kodu değiştirilebilir. Bu yüzden tarayıcıdaki denetim yalnızca arayüzdür; **sunucuda korunması gereken
  her şey RLS veya veritabanı fonksiyonuyla korunur.** Oyuncu kendi kaydındaki altını değiştirebilir: çevrimiçi
  yarışma eklenirse sonuçlar sunucuda doğrulanmalı.
- Yalnızca *publishable* anahtar repoya girer. `service_role` / *secret* anahtar asla.
- Sandbox açıkken `localStorage`, IndexedDB, `window.name` ve buluta oyun kaydı yazılmaz. Kaydı yazan yeni bir yol
  eklersen `isSandbox()` denetimini de ekle.
- Oyuncunun yazdığı metin (görünen ad, e-posta) yalnızca `textContent` ile gösterilir, `innerHTML` ile değil.
- Veritabanı değişikliği yeni bir `supabase/00N_*.sql` dosyasıyla gelir.

## Yasal sayfalar

Toplanan veri, hizmet sağlayıcı, reklam veya ödeme değişirse `privacy.html` ve `terms.html` **aynı PR'da** güncellenir.
Geliştiriciler (Hüseyin Kadıoğlu ve Samet Kadıoğlu) ve `privacy.html#veri-silme` adresi korunur.

## Test yaklaşımı

Repoda otomatik test paketi yoktur. Her değişiklikten sonra oyunu tarayıcıda **alt dizinden** sun ve dene
(repo klasörünün bir üstünde `python3 -m http.server 8000` → `http://localhost:8000/kilic-ustasi-arena/`).
Tarayıcı otomasyonu kullanırsan Supabase ve esm.sh isteklerini taklit et: test, canlı veritabanında hesap açmasın.

Yayından önce en az şunlar geçmeli, konsolda hata olmamalı:

- Çevrimdışı açılış ve bir bölümün oynanması; eski sürümden yeni `VERSION`'a geçiş; `?code=…` ile açılış.
- Eski ve bozuk kayıtla açılış; yenileme sonrası ilerlemenin durması; iki sekme.
- Misafir → e-posta/Google bağlama (kimlik ve kayıt aynı), giriş, çakışma penceresinin iki seçeneği, çıkış, silme.
- `player` rolünde admin panelinin DOM'da olmaması; Sandbox'ta her şeyi değiştirip çıkınca kaydın bayt bayt aynı kalması.
- 320×568'den 1920×1080'e dikey, yatay ve çentikli ekranlarda taşma, çakışma veya basılamayan düğme olmaması.
